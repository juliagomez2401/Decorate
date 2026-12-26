-- Decora.te · paso 40: cuánto cuero lleva cada pieza armada (Precios › Qué lleva cada pieza).
-- Faja y cinto funcional quedan en 0,18 m² (medido con la suela el 24/12; si va en dos colores, la mitad de cada uno).
-- Tarjetero, estuche, portafuego y llavero son estimados: se ponen SOLO si están vacíos, así no se pisa lo que ya cargaron.
-- Pulsera y collar ya van por ancho (1,3 cm 0,006 · 3 cm 0,013 · 5 cm 0,022 · collar 0,012 y 0,024) y los flecos de la faja 0,06.
-- Los pedidos ya descontados no cambian. Pegar en Supabase > SQL Editor > Run. Se puede correr más de una vez.
begin;

insert into public.consumo (id, nombre, orden, m2) values
  ('faja', 'Faja', 10, 0.18),
  ('cinto-funcional', 'Cinto funcional', 20, 0.18)
on conflict (id) do update set m2 = excluded.m2, m2_segundo = null;

insert into public.consumo (id, nombre, orden, m2) values
  ('tarjetero', 'Tarjetero', 30, 0.03),
  ('porta-lentes', 'Estuche de lentes', 40, 0.06),
  ('llavero', 'Llavero', 70, 0.01),
  ('portafuego', 'Portafuego', 80, 0.03)
on conflict (id) do update set m2 = coalesce(public.consumo.m2, excluded.m2);

insert into public.cuanto_lleva (clave, cantidad) values ('portafuego:flecos', 0.03)
on conflict (clave) do nothing;

commit;
