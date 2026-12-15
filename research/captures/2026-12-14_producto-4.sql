-- Capture «Producto 4» (14/12/2026), processed: Goya Habichuelas Pintas, 439 g, at Supermercados
-- Nacional (docs/product-capture.md, «Cómo se procesa»).
-- Run as the owner with research/run-as-owner.mjs, first with --dry-run.
declare
  capture constant uuid := '9f504722-63d6-49f4-9e12-a0d2e990e424';
  ingredient uuid;
  product uuid;
  label uuid;
begin
  insert into public.ingredients (name) values ('Habichuelas pintas')
  on conflict (owner_id, name) do nothing;
  select id into strict ingredient from public.ingredients where name = 'Habichuelas pintas';

  insert into public.products (ingredient_id, brand, name, package_size, unit, barcode, notes)
  values (
    ingredient, 'Goya', 'Habichuelas Pintas', 439, 'g', '0041331124379',
    'Línea Prime Premium. Lata de 15.5 oz; peso escurrido 241 g (8.5 oz). Ración de 1/2 taza (126 g), unas 3.5 por lata.'
  )
  returning id into product;

  perform public.add_product_price(
    p_product_id => product,
    p_price => 87.95,
    p_observed_on => '2026-12-14',
    p_supplier => 'Supermercados Nacional',
    p_in_stock => true,
    p_notes => 'Etiqueta de la góndola con fecha 29/10/2026.'
  );

  insert into public.sources (kind, title, citation, accessed_on, notes)
  values (
    'label',
    'Goya: Habichuelas Pintas, Datos de Nutrición',
    'Por 1/2 taza (126 g): 120 kcal, grasa 0 g, saturada 0 g, trans 0 g, colesterol 0 mg, sodio 340 mg, carbohidratos 21 g, fibra 5 g, azúcares 1 g (0 g añadidos), proteína 7 g.',
    '2026-12-14',
    'Etiqueta de la lata, foto de la captura Producto 4.'
  )
  returning id into label;

  insert into public.product_nutrition (
    product_id, basis_quantity, energy_kcal, fat_g, saturated_fat_g,
    carbohydrates_g, sugars_g, fiber_g, protein_g, sodium_mg, source_id
  )
  values (product, 126, 120, 0, 0, 21, 1, 5, 7, 340, label);

  -- Only a capture still pending: a second run finds nothing and saves nothing.
  update public.product_captures
  set status = 'processed', product_id = product
  where id = capture and status = 'pending';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'la captura % no está pendiente: no se guarda nada', capture;
  end if;
end;
