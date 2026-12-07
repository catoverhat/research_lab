-- Product captures (docs/product-capture.md): 1 to 3 photos of a product taken in the shop, read
-- later by the agent, who creates the product and its price. The photos live in the private
-- 'product-captures' bucket under '<owner_id>/<capture id>/foto-N.<ext>'; the state lives here.
-- Tests: supabase/tests/product_captures.sql.

create table public.product_captures (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- «Producto N»: assigned by assign_capture_number; 0 is a placeholder so the API types don't
  -- require it on insert, and the check stops it from staying.
  number integer not null default 0 check (number > 0),
  name text check (name = btrim(name) and name <> ''),
  supplier text check (supplier = btrim(supplier) and supplier <> ''),
  notes text,
  photo_count smallint not null default 0 check (photo_count between 0 and 3),
  status text not null default 'uploading'
    check (status in ('uploading', 'pending', 'processed', 'needs_review', 'discarded')),
  product_id uuid references public.products (id) on delete set null,
  -- What is missing (needs_review) or why it was discarded.
  outcome_note text check (outcome_note = btrim(outcome_note) and outcome_note <> ''),
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (owner_id, number),
  check (status = 'uploading' or photo_count >= 1),
  -- Only a processed capture has a product (null again if the product is deleted).
  check (status = 'processed' or product_id is null),
  check ((status in ('needs_review', 'discarded')) = (outcome_note is not null)),
  check ((status in ('processed', 'needs_review', 'discarded')) = (processed_at is not null))
);

alter table public.product_captures enable row level security;
revoke all on table public.product_captures from anon, authenticated;
grant select, insert, update, delete on table public.product_captures to authenticated;

create index on public.product_captures (owner_id);
create index on public.product_captures (product_id);

create policy "Owners read their rows" on public.product_captures for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "Owners insert their rows" on public.product_captures for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "Owners update their rows" on public.product_captures for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Owners delete their rows" on public.product_captures for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- The number is assigned here: whatever the client sends is ignored. A capture is born uploading
-- (the app, before the photos) or pending (the agent, registering photos uploaded by hand).
create function public.assign_capture_number()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status not in ('uploading', 'pending') then
    raise exception 'una captura nace subiendo o pendiente'
      using errcode = 'check_violation';
  end if;
  select coalesce(max(number), 0) + 1 into new.number
  from public.product_captures
  where owner_id = new.owner_id;
  return new;
end;
$$;

-- The life of a capture. Processed and discarded are final, so the agent's save, which only
-- touches a capture still pending, cannot process it twice.
--   uploading    -> pending
--   pending      -> processed (with its product), needs_review, discarded
--   needs_review -> pending (new photos), processed, discarded
create function public.guard_capture_status()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.number <> old.number then
    raise exception 'una captura no cambia de número'
      using errcode = 'check_violation';
  end if;

  if new.status = old.status then
    -- The processing date is the base's, not the client's.
    new.processed_at := old.processed_at;
    return new;
  end if;

  if not (
    (old.status = 'uploading' and new.status = 'pending')
    or (old.status = 'pending' and new.status in ('processed', 'needs_review', 'discarded'))
    or (old.status = 'needs_review' and new.status in ('pending', 'processed', 'discarded'))
  ) then
    raise exception 'una captura no pasa de % a %', old.status, new.status
      using errcode = 'check_violation';
  end if;

  if new.status = 'processed' and new.product_id is null then
    raise exception 'una captura procesada lleva su producto'
      using errcode = 'check_violation';
  end if;

  new.processed_at := case when new.status in ('processed', 'needs_review', 'discarded') then now() end;
  -- The note says what is missing or why it was discarded: leaving those states drops it, so an
  -- old «what is missing» never passes for the reason of a later discard.
  if new.status not in ('needs_review', 'discarded') then
    new.outcome_note := null;
  end if;
  return new;
end;
$$;

revoke execute on function public.assign_capture_number() from public, anon, authenticated, service_role;
revoke execute on function public.guard_capture_status() from public, anon, authenticated, service_role;

create trigger assign_capture_number
before insert on public.product_captures
for each row execute function public.assign_capture_number();

create trigger guard_capture_status
before update on public.product_captures
for each row execute function public.guard_capture_status();

-- Photos: private bucket, each user only touches '<their uid>/...', like 'attachments'.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-captures',
  'product-captures',
  false,
  -- 10 MB: a phone photo is 3-6 MB before the browser reduces it.
  10485760,
  -- heic/heif: an iPhone photo that the browser could not reduce goes up as it is.
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
);

create policy "Owners read their capture files" on storage.objects
for select to authenticated
using (bucket_id = 'product-captures' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owners upload their capture files" on storage.objects
for insert to authenticated
with check (bucket_id = 'product-captures' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Update: uploading again the same photo («Reintentar») overwrites it.
create policy "Owners update their capture files" on storage.objects
for update to authenticated
using (bucket_id = 'product-captures' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'product-captures' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owners delete their capture files" on storage.objects
for delete to authenticated
using (bucket_id = 'product-captures' and (storage.foldername(name))[1] = (select auth.uid())::text);
