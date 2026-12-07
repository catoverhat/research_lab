-- Capture «Producto 1» (06/12/2026), processed: Don Bernardo Queso Manchego Semi Curado Bronce, sold by
-- the pound at Supermercados Nacional (docs/product-capture.md, «Cómo se procesa»). Decided by the user
-- on 06/12/2026: ingredient «Queso manchego»; the sale goes in the price notes; the nutrition is
-- Président's US label of the same cheese (brand and curing) as published, per 28 g, without energy.
-- Run as the owner with research/run-as-owner.mjs, first with --dry-run.
declare
  capture constant uuid := 'b1b473d5-cadf-4315-8696-f4efd4620a40';
  ingredient uuid;
  product uuid;
  label uuid;
begin
  insert into public.ingredients (name) values ('Queso manchego')
  on conflict (owner_id, name) do nothing;
  select id into strict ingredient from public.ingredients where name = 'Queso manchego';

  insert into public.products (ingredient_id, brand, name, package_size, unit, notes)
  values (
    ingredient, 'Don Bernardo', 'Queso Manchego Semi Curado Bronce', 453.6, 'g',
    'Observación: se vende al corte; el precio es por libra (453.6 g). Queso Manchego D.O.P. semicurado, 100% oveja, de la rueda de 3 kg (Lactalis, código 52974, curación mínima de 2 meses).'
  )
  returning id into product;

  perform public.add_product_price(
    p_product_id => product,
    p_price => 1099.95,
    p_observed_on => '2026-12-06',
    p_supplier => 'Supermercados Nacional',
    p_in_stock => true,
    p_notes => 'Paquete: 0.33 lb por RD$362.98, empacado el 06/12/2026. Precio especial: RD$549.95/lb del 04/12 al 11/12/2026 (rebaja, ahorra RD$550.00), según la etiqueta de la góndola.'
  );

  insert into public.sources (kind, title, citation, accessed_on, notes)
  values (
    'label',
    'Président (Lactalis USA): Don Bernardo Manchego Semi-Curado, Nutrition Facts',
    'Por 1 oz (28 g): grasa 10 g, saturada 7 g, carbohidratos 0 g, fibra 0 g, azúcares 0 g, proteína 7 g, sodio 115 mg.',
    '2026-12-06',
    'Referencia: la etiqueta de EE. UU. del mismo queso (marca y curación); la rueda que se vende en la República Dominicana no publica la suya. La energía no se pudo leer: queda sin dato.'
  )
  returning id into label;

  insert into public.product_nutrition (
    product_id, basis_quantity, energy_kcal, fat_g, saturated_fat_g,
    carbohydrates_g, sugars_g, fiber_g, protein_g, sodium_mg, source_id
  )
  values (product, 28, null, 10, 7, 0, 0, 0, 7, 115, label);

  -- Only a capture still pending: a second run finds nothing and saves nothing.
  update public.product_captures
  set status = 'processed', product_id = product
  where id = capture and status = 'pending';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'la captura % no está pendiente: no se guarda nada', capture;
  end if;
end;
