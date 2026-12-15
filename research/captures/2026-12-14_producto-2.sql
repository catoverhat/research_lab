-- Capture «Producto 2» (14/12/2026), processed: Lumijor Pan 100% Integral con Masa Madre, 550 g, at
-- Supermercados Nacional (docs/product-capture.md, «Cómo se procesa»). Decided by the user on
-- 14/12/2026: supplier Nacional; the price date is the capture's (the shelf label's, in notes);
-- ingredient «Pan integral con masa madre»; the shelf label's barcode is this product's.
-- Run as the owner with research/run-as-owner.mjs, first with --dry-run.
declare
  capture constant uuid := 'b750579e-244d-4874-8f95-63eba1ec5bd5';
  ingredient uuid;
  product uuid;
  label uuid;
begin
  insert into public.ingredients (name) values ('Pan integral con masa madre')
  on conflict (owner_id, name) do nothing;
  select id into strict ingredient from public.ingredients where name = 'Pan integral con masa madre';

  insert into public.products (ingredient_id, brand, name, package_size, unit, barcode, notes)
  values (
    ingredient, 'Lumijor', 'Pan 100% Integral con Masa Madre', 550, 'g', '0046750280002',
    'Rebanada de 31 g, 18 por paquete.'
  )
  returning id into product;

  perform public.add_product_price(
    p_product_id => product,
    p_price => 169.95,
    p_observed_on => '2026-12-14',
    p_supplier => 'Supermercados Nacional',
    p_in_stock => true,
    p_notes => 'Etiqueta de la góndola con fecha 07/09/2026.'
  );

  insert into public.sources (kind, title, citation, accessed_on, notes)
  values (
    'label',
    'Lumijor: Pan 100% Integral con Masa Madre, Datos de Nutrición',
    'Por 1 rebanada (31 g): 75 kcal, grasa 1 g, saturada 0 g, trans 0 g, colesterol 0 g, sodio 150 mg, carbohidratos 14 g, fibra 2 g, azúcares 1 g (0.5 g añadidos), proteína 3 g.',
    '2026-12-14',
    'Etiqueta del paquete, foto de la captura Producto 2.'
  )
  returning id into label;

  insert into public.product_nutrition (
    product_id, basis_quantity, energy_kcal, fat_g, saturated_fat_g,
    carbohydrates_g, sugars_g, fiber_g, protein_g, sodium_mg, source_id
  )
  values (product, 31, 75, 1, 0, 14, 1, 2, 3, 150, label);

  -- Only a capture still pending: a second run finds nothing and saves nothing.
  update public.product_captures
  set status = 'processed', product_id = product
  where id = capture and status = 'pending';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'la captura % no está pendiente: no se guarda nada', capture;
  end if;
end;
