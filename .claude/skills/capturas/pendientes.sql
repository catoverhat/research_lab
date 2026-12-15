-- What the agent processes (pending), and what is lost: captures stuck uploading for more than an
-- hour and bucket folders without a row. Read-only; run with --read-only --remote.
select json_build_object(
  'captures', (
    select coalesce(json_agg(json_build_object(
      'id', c.id, 'owner_id', c.owner_id, 'number', c.number, 'status', c.status,
      'name', c.name, 'supplier', c.supplier, 'notes', c.notes, 'outcome_note', c.outcome_note,
      'photos', c.photo_count,
      'files', (select count(*) from storage.objects o
                where o.bucket_id = 'product-captures' and o.name like c.owner_id || '/' || c.id || '/%'),
      'captured_on', (c.created_at at time zone 'America/Santo_Domingo')::date
    ) order by c.number), '[]'::json)
    from public.product_captures c
    where c.status in ('pending', 'needs_review')
      or (c.status = 'uploading' and c.created_at < now() - interval '1 hour')
  ),
  'folders_without_row', (
    select coalesce(json_agg(distinct split_part(o.name, '/', 1) || '/' || split_part(o.name, '/', 2)), '[]'::json)
    from storage.objects o
    where o.bucket_id = 'product-captures'
      and not exists (
        select 1 from public.product_captures c where c.id::text = split_part(o.name, '/', 2)
      )
  )
) as r;
