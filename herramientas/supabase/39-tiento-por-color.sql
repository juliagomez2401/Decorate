-- Decora.te · paso 39: el tiento del trenzado, por color (24/12).
-- El trenzado de llaveros, pulseras y collares es tiento, que se compra aparte: no descuenta cuero.
-- Se cuenta en metros, un material por color. La cantidad y el precio los cargás en Materiales › Herrajes.
-- Supabase > SQL Editor > New query > pegar todo > Run. Se puede correr más de una vez.

insert into public.materiales (id, nombre, grupo, unidad, costo, nota, orden) values
  ('tiento-suela',  'Tiento suela',  'herraje', 'metro', 0, 'Para el trenzado', 130),
  ('tiento-negro',  'Tiento negro',  'herraje', 'metro', 0, 'Para el trenzado', 131),
  ('tiento-rojo',   'Tiento rojo',   'herraje', 'metro', 0, 'Para el trenzado', 132),
  ('tiento-verde',  'Tiento verde',  'herraje', 'metro', 0, 'Para el trenzado', 133),
  ('tiento-marron', 'Tiento marrón', 'herraje', 'metro', 0, 'Para el trenzado', 134),
  ('tiento-bordo',  'Tiento bordó',  'herraje', 'metro', 0, 'Para el trenzado', 135),
  ('tiento-dorado', 'Tiento dorado', 'herraje', 'metro', 0, 'Para el trenzado', 136)
on conflict (id) do nothing;
