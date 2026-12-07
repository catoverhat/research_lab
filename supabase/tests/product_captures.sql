-- Product captures (docs/product-capture.md): the product_captures table, where the state lives,
-- and the private product-captures bucket, where the photos live.
begin;

select plan(50);

insert into auth.users (id, raw_app_meta_data, raw_user_meta_data) values
  ('10000000-0000-0000-0000-00000000000a', '{}', '{}'),
  ('10000000-0000-0000-0000-00000000000b', '{}', '{}');

-- Bucket and functions -----------------------------------------------------------------------------

select ok(
  (select not public from storage.buckets where id = 'product-captures'),
  'the captures bucket exists and is private'
);

select is(
  (select file_size_limit from storage.buckets where id = 'product-captures'),
  10485760::bigint,
  'a photo is at most 10 MB'
);

select is(
  (select allowed_mime_types from storage.buckets where id = 'product-captures'),
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'],
  'only photos, also the iPhone''s HEIC'
);

select is(
  (select array_agg(cmd::text order by cmd::text) from pg_policies
   where schemaname = 'storage' and tablename = 'objects'
     and 'authenticated' = any (roles)
     and (qual like '%product-captures%' or with_check like '%product-captures%')),
  array['DELETE', 'INSERT', 'SELECT', 'UPDATE'],
  'one storage policy per operation, for authenticated'
);

select ok(
  not has_function_privilege('authenticated', 'public.assign_capture_number()', 'execute')
  and not has_function_privilege('authenticated', 'public.guard_capture_status()', 'execute'),
  'the triggers cannot be called directly'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

insert into public.products (id, brand, name, package_size, unit) values
  ('d0000000-0000-0000-0000-000000000001', 'Mandul', 'Lemon Bites', 200, 'g'),
  ('d0000000-0000-0000-0000-000000000002', 'Don Bernardo', 'Manchego Bronce', 453.6, 'g');

-- Numbering ----------------------------------------------------------------------------------------

insert into public.product_captures (id) values ('c0000000-0000-0000-0000-000000000001');
insert into public.product_captures (id, number) values ('c0000000-0000-0000-0000-000000000002', 99);

select is(
  (select array_agg(number order by created_at, number) from public.product_captures),
  array[1, 2],
  'the base numbers captures per owner (Producto 1, Producto 2) and ignores a number sent by the client'
);

select is(
  (select status from public.product_captures where id = 'c0000000-0000-0000-0000-000000000001'),
  'uploading',
  'a new capture starts uploading'
);

select throws_ok(
  $$ update public.product_captures set number = 7 where id = 'c0000000-0000-0000-0000-000000000001' $$,
  '23514', null,
  'a capture keeps its number'
);

-- Born ---------------------------------------------------------------------------------------------

select throws_ok(
  $$ insert into public.product_captures (status) values ('processed') $$,
  '23514', null,
  'a capture is born uploading or pending, never already processed'
);

select throws_ok(
  $$ insert into public.product_captures (status) values ('perdida') $$,
  '23514', null,
  'a capture has one of the five states'
);

select throws_ok(
  $$ insert into public.product_captures (status) values ('pending') $$,
  '23514', null,
  'a capture born pending (photos uploaded by hand) has its photos'
);

select throws_ok(
  $$ insert into public.product_captures (status, photo_count, product_id)
     values ('pending', 1, 'd0000000-0000-0000-0000-000000000001') $$,
  '23514', null,
  'only a processed capture has a product'
);

-- Upload done --------------------------------------------------------------------------------------

select throws_ok(
  $$ update public.product_captures set status = 'pending' where id = 'c0000000-0000-0000-0000-000000000001' $$,
  '23514', null,
  'a pending capture has at least one photo'
);

select throws_ok(
  $$ update public.product_captures set status = 'pending', photo_count = 4
     where id = 'c0000000-0000-0000-0000-000000000001' $$,
  '23514', null,
  'a capture has at most 3 photos'
);

select lives_ok(
  $$ update public.product_captures set status = 'pending', photo_count = 2
     where id = 'c0000000-0000-0000-0000-000000000001' $$,
  'an uploaded capture becomes pending'
);

select throws_ok(
  $$ update public.product_captures set name = '  ' where id = 'c0000000-0000-0000-0000-000000000001' $$,
  '23514', null,
  'a name is not blank'
);

select throws_ok(
  $$ update public.product_captures set status = 'discarded', outcome_note = 'no subió'
     where id = 'c0000000-0000-0000-0000-000000000002' $$,
  '23514', null,
  'a capture still uploading is not discarded: it is deleted'
);

-- Processing ---------------------------------------------------------------------------------------

select throws_ok(
  $$ update public.product_captures set status = 'processed' where id = 'c0000000-0000-0000-0000-000000000001' $$,
  '23514', null,
  'a capture is processed into a product'
);

select throws_ok(
  $$ update public.product_captures set status = 'processed', product_id = 'd0000000-0000-0000-0000-000000000001'
     where id = 'c0000000-0000-0000-0000-000000000002' $$,
  '23514', null,
  'a capture still uploading cannot be processed'
);

-- The agent's save: only a capture still pending.
select lives_ok(
  $$ update public.product_captures set status = 'processed', product_id = 'd0000000-0000-0000-0000-000000000001'
     where id = 'c0000000-0000-0000-0000-000000000001' and status = 'pending' $$,
  'a pending capture is processed'
);

select ok(
  (select processed_at is not null from public.product_captures where id = 'c0000000-0000-0000-0000-000000000001'),
  'the base records when it was processed'
);

update public.product_captures set processed_at = '2000-01-01'
where id = 'c0000000-0000-0000-0000-000000000001';

select ok(
  (select processed_at > '2020-01-01' from public.product_captures where id = 'c0000000-0000-0000-0000-000000000001'),
  'the processing date cannot be faked'
);

-- The same save, run a second time (say, after an interrupted session): it finds nothing pending.
update public.product_captures set status = 'processed', product_id = 'd0000000-0000-0000-0000-000000000002'
where id = 'c0000000-0000-0000-0000-000000000001' and status = 'pending';

select is(
  (select product_id from public.product_captures where id = 'c0000000-0000-0000-0000-000000000001'),
  'd0000000-0000-0000-0000-000000000001'::uuid,
  'running the agent''s save again changes nothing: a capture is not processed twice'
);

select throws_ok(
  $$ update public.product_captures set status = 'pending' where id = 'c0000000-0000-0000-0000-000000000001' $$,
  '23514', null,
  'a processed capture does not go back to pending'
);

select throws_ok(
  $$ update public.product_captures set status = 'discarded', outcome_note = 'repetida'
     where id = 'c0000000-0000-0000-0000-000000000001' $$,
  '23514', null,
  'a processed capture is not discarded afterwards'
);

-- Review -------------------------------------------------------------------------------------------

insert into public.product_captures (id, status, photo_count) values ('c0000000-0000-0000-0000-000000000003', 'pending', 1);

select throws_ok(
  $$ update public.product_captures set status = 'needs_review' where id = 'c0000000-0000-0000-0000-000000000003' $$,
  '23514', null,
  'a capture to review says what is missing'
);

select lives_ok(
  $$ update public.product_captures set status = 'needs_review', outcome_note = 'la etiqueta sale borrosa'
     where id = 'c0000000-0000-0000-0000-000000000003' $$,
  'an unreadable capture goes to review, with what is missing'
);

select lives_ok(
  $$ update public.product_captures set status = 'processed', product_id = 'd0000000-0000-0000-0000-000000000002'
     where id = 'c0000000-0000-0000-0000-000000000003' $$,
  'a reviewed capture can be processed'
);

select ok(
  (select outcome_note is null and product_id = 'd0000000-0000-0000-0000-000000000002'
   from public.product_captures where id = 'c0000000-0000-0000-0000-000000000003'),
  'processed, it keeps its product and drops the old note'
);

insert into public.product_captures (id, status, photo_count) values ('c0000000-0000-0000-0000-000000000004', 'pending', 1);
update public.product_captures set status = 'needs_review', outcome_note = 'falta el precio'
where id = 'c0000000-0000-0000-0000-000000000004';

select lives_ok(
  $$ update public.product_captures set status = 'pending', photo_count = 3
     where id = 'c0000000-0000-0000-0000-000000000004' $$,
  'a reviewed capture can go back to pending, with new photos'
);

select ok(
  (select processed_at is null and outcome_note is null
   from public.product_captures where id = 'c0000000-0000-0000-0000-000000000004'),
  'back in pending, it has no processing date nor the old note'
);

-- Discard ------------------------------------------------------------------------------------------

select throws_ok(
  $$ update public.product_captures set status = 'discarded' where id = 'c0000000-0000-0000-0000-000000000004' $$,
  '23514', null,
  'a discarded capture says why'
);

select lives_ok(
  $$ update public.product_captures set status = 'discarded', outcome_note = 'repetida'
     where id = 'c0000000-0000-0000-0000-000000000004' $$,
  'a pending capture can be discarded, with the reason'
);

select throws_ok(
  $$ update public.product_captures set status = 'pending' where id = 'c0000000-0000-0000-0000-000000000004' $$,
  '23514', null,
  'a discarded capture does not go back to pending'
);

select throws_ok(
  $$ update public.product_captures set status = 'processed', product_id = 'd0000000-0000-0000-0000-000000000001'
     where id = 'c0000000-0000-0000-0000-000000000004' $$,
  '23514', null,
  'a discarded capture is not processed afterwards'
);

-- Deleting the product keeps the log ---------------------------------------------------------------

delete from public.products where id = 'd0000000-0000-0000-0000-000000000001';

select is(
  (select status || ' ' || coalesce(product_id::text, 'sin producto')
   from public.product_captures where id = 'c0000000-0000-0000-0000-000000000001'),
  'processed sin producto',
  'deleting the product keeps the capture as processed, without the link'
);

-- Storage ------------------------------------------------------------------------------------------

select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('product-captures', '10000000-0000-0000-0000-00000000000a/c0000000-0000-0000-0000-000000000001/foto-1.jpg') $$,
  'an owner can upload into their own folder'
);

select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('product-captures', '10000000-0000-0000-0000-00000000000b/c0000000-0000-0000-0000-000000000001/foto-1.jpg') $$,
  '42501', null,
  'an owner cannot upload into another user folder'
);

-- Another user -------------------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);

select is((select count(*) from public.product_captures), 0::bigint, 'another user cannot read the captures');

select is(
  (select count(*) from storage.objects where bucket_id = 'product-captures'),
  0::bigint,
  'another user cannot list the photos'
);

-- RLS skips the rows another user cannot see: no error, nothing changes (checked below as A).
-- storage.protect_delete blocks SQL deletes unless this is set, as the Storage API does.
select set_config('storage.allow_delete_query', 'true', true);

select lives_ok(
  $$ update public.product_captures set name = 'robada' $$,
  'another user trying to rename the captures...'
);

select lives_ok(
  $$ delete from public.product_captures $$,
  '...or to delete them...'
);

select lives_ok(
  $$ update storage.objects set name = '10000000-0000-0000-0000-00000000000b/robada/foto-1.jpg'
     where bucket_id = 'product-captures' $$,
  '...or to move the photos...'
);

select lives_ok(
  $$ delete from storage.objects where bucket_id = 'product-captures' $$,
  '...or to delete them changes nothing'
);

select throws_ok(
  $$ insert into public.product_captures (owner_id) values ('10000000-0000-0000-0000-00000000000a') $$,
  '42501', null,
  'another user cannot create a capture for the owner'
);

insert into public.product_captures default values;

select is(
  (select number from public.product_captures),
  1,
  'each user has their own numbering'
);

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

select is(
  (select count(*) from public.product_captures where name is distinct from 'robada'),
  4::bigint,
  'the owner still has all their captures, untouched'
);

select is(
  (select name from storage.objects where bucket_id = 'product-captures'),
  '10000000-0000-0000-0000-00000000000a/c0000000-0000-0000-0000-000000000001/foto-1.jpg',
  'the owner still has their photo, where they left it'
);

-- Anonymous API key --------------------------------------------------------------------------------

reset role;
set local role anon;

select throws_ok('select * from public.product_captures', '42501', null, 'anon cannot read the captures');
select throws_ok(
  $$ insert into public.product_captures default values $$,
  '42501', null,
  'anon cannot create captures'
);

select * from finish();
rollback;
