-- Sensory scales (docs/scales.md, decided by the user on 2026-12-02): each score says its scale.
-- Liking uses the 9-point hedonic scale (1 = me disgusta muchísimo ... 9 = me gusta muchísimo);
-- adjustment uses the JAR scale (-2 = le falta mucho, 0 = justo como me gusta, +2 = se pasa mucho).
-- Whole points only: each point is a word. Replaces the 0-10 scale.
-- Tests: supabase/tests/sensory_scales.sql. No new tables: existing grants and RLS apply.

alter table public.sensory_evaluations add column scale text;

-- Existing scores were 0-10. Liking moves to 1-9 by a rule of three, rounded: an approximation the
-- user asked for and will re-score. Intensity has no JAR equivalent ("dulzor 7" does not say whether
-- it is too sweet), so those scores are deleted, as the user chose, rather than turned into
-- judgments nobody made. If an evaluator would lose every score, nothing is migrated.
do $$
begin
  if exists (
    select 1 from public.sensory_evaluations
    group by experiment_id, evaluator
    having bool_and(attribute not in ('overall', 'apariencia'))
  ) then
    raise exception 'an evaluator has no liking score and would lose the whole evaluation; review before migrating';
  end if;
end;
$$;

update public.sensory_evaluations
set scale = 'hedonic', score = round(1 + score * 0.8)
where attribute in ('overall', 'apariencia');

delete from public.sensory_evaluations where scale is null;

alter table public.sensory_evaluations
  alter column scale set not null,
  drop constraint sensory_evaluations_score_check,
  add constraint sensory_evaluations_scale_check check (scale in ('hedonic', 'jar')),
  add constraint sensory_evaluations_score_on_scale_check check (
    score = trunc(score)
    and case scale
      when 'hedonic' then score between 1 and 9
      when 'jar' then score between -2 and 2
    end
  ),
  -- One attribute, one scale: the liking attributes are hedonic and every other one is JAR, so the
  -- same attribute never carries two scales. The views read "overall" as the liking of the whole
  -- tasting. The app shows these definitions (src/modules/food/experiments/sensory.ts).
  add constraint sensory_evaluations_liking_attributes_check check (
    (attribute in ('overall', 'apariencia')) = (scale = 'hedonic')
  );

comment on table public.sensory_evaluations is
  'One score per evaluator and attribute, on its scale (docs/scales.md).';
comment on column public.sensory_evaluations.scale is
  'hedonic: liking, 1-9. jar: adjustment, -2 (le falta mucho) to +2 (se pasa mucho), 0 = justo.';

-- ---------------------------------------------------------------------------
-- Statistics keep the scale, so means of different scales never mix. JAR rows also count the
-- answers on each side of "justo" (null on hedonic rows: not counted, never 0).
-- New columns go last so the views can be replaced in place.
-- ---------------------------------------------------------------------------

create or replace view public.v_experiment_sensory with (security_invoker = true) as
select
  se.experiment_id,
  se.attribute,
  count(*) as evaluations,
  avg(se.score) as avg_score,
  min(se.score) as min_score,
  max(se.score) as max_score,
  stddev_samp(se.score) as stddev_score,
  se.scale,
  case when se.scale = 'jar' then count(*) filter (where se.score < 0) end as too_little,
  case when se.scale = 'jar' then count(*) filter (where se.score = 0) end as just_right,
  case when se.scale = 'jar' then count(*) filter (where se.score > 0) end as too_much
from public.sensory_evaluations se
group by se.experiment_id, se.attribute, se.scale;

create or replace view public.v_sensory_comparison with (security_invoker = true) as
select
  f.project_id,
  f.id as formulation_id,
  f.code,
  f.version,
  se.attribute,
  count(*) as evaluations,
  avg(se.score) as avg_score,
  se.scale
from public.sensory_evaluations se
join public.experiments e on e.id = se.experiment_id
join public.formulations f on f.id = e.formulation_id
where e.status = 'completed'
group by f.id, se.attribute, se.scale;

comment on column public.v_experiment_summary.overall_score is
  'Mean liking of the whole tasting, on the hedonic scale (1-9).';
