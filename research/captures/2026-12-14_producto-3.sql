-- Capture «Producto 3» (14/12/2026), processed: La Famosa Tomaticos Pelados y Picados en su Jugo,
-- 425 g, at Supermercados Nacional (docs/product-capture.md, «Cómo se procesa»). The barcode is the
-- can's; the shelf label carries another one, kept in the price notes as printed.
-- Run as the owner with research/run-as-owner.mjs, first with --dry-run.
declare
  capture constant uuid := 'a3c015bd-4b0b-4388-92b3-2d5e2c9e1317';
  ingredient uuid;
  product uuid;
  label uuid;
begin
  insert into public.ingredients (name) values ('Tomate pelado y picado')
  on conflict (owner_id, name) do nothing;
  select id into strict ingredient from public.ingredients where name = 'Tomate pelado y picado';

  insert into public.products (ingredient_id, brand, name, package_size, unit, barcode, notes)
  values (
    ingredient, 'La Famosa', 'Tomaticos Pelados y Picados en su Jugo', 425, 'g', '0760593022123',
    'Lata de 15 oz. Ración de 1/2 taza (130 g), 3.5 por lata.'
  )
  returning id into product;

  perform public.add_product_price(
    p_product_id => product,
    p_price => 84.95,
    p_observed_on => '2026-12-14',
    p_supplier => 'Supermercados Nacional',
    p_in_stock => true,
    p_notes => 'Etiqueta de la góndola «LA FAMOSA TOMATE PELADO 15 O», con fecha 29/08/2026 y código 0760593020136.'
  );

  insert into public.sources (kind, title, citation, accessed_on, notes)
  values (
    'label',
    'La Famosa: Tomaticos Pelados y Picados en su Jugo, Datos de Nutrición',
    'Por 1/2 taza (130 g): 30 kcal, grasa 0 g, saturada 0 g, trans 0 g, colesterol 0 mg, sodio 230 mg, carbohidratos 6 g, fibra 1 g, azúcares 5 g (0 g añadidos), proteína 2 g.',
    '2026-12-14',
    'Etiqueta de la lata, foto de la captura Producto 3.'
  )
  returning id into label;

  insert into public.product_nutrition (
    product_id, basis_quantity, energy_kcal, fat_g, saturated_fat_g,
    carbohydrates_g, sugars_g, fiber_g, protein_g, sodium_mg, source_id
  )
  values (product, 130, 30, 0, 0, 6, 5, 1, 2, 230, label);

  -- Only a capture still pending: a second run finds nothing and saves nothing.
  update public.product_captures
  set status = 'processed', product_id = product
  where id = capture and status = 'pending';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'la captura % no está pendiente: no se guarda nada', capture;
  end if;
end;
