-- Decora.te · paso 35: cueros corregidos según la revisión de Julia (24/12).
-- Junta los repetidos (suma rollo y retazos al que queda), borra los que no van y cambia nombres.
-- Supabase > SQL Editor > New query > pegar > Run. Se puede correr más de una vez.

begin;

-- 1) juntar: lo que hay del repetido pasa al que queda (queda anotado en el historial)
with juntar(de, a) as (values
  ('croco-peltre', 'lagarto-plateado'),
  ('verde-gastado', 'verde-oliva'),
  ('peltre-oscuro', 'bronce'),
  ('print-bw',      'leopardo-claro'),
  ('croco-crema-sintetico', 'croco-suela'),   -- es el croco crema charol sintético
  ('chocolate',     'marron-oscuro')            -- el que queda se llama Chocolate
), hay as (
  select j.de, j.a, c.cantidad, c.gramos
  from juntar j join public.cueros c on c.id = j.de
  where exists (select 1 from public.cueros x where x.id = j.a)
)
insert into public.movimientos (fecha, item, cantidad, tipo, nota)
select current_date, 'cuero:' || a, cantidad, 'ajuste', 'Se juntó con ' || de from hay where coalesce(cantidad, 0) > 0
union all
select current_date, 'retazo:' || a, gramos, 'ajuste', 'Se juntó con ' || de from hay where coalesce(gramos, 0) > 0;

-- 2) borrar los repetidos y los que no van
delete from public.cueros where id in (
  'croco-peltre', 'verde-gastado', 'peltre-oscuro', 'print-bw',      -- ya juntados
  'croco-crema-sintetico', 'chocolate',                              -- ya juntados
  'negro-envejecido'                                                 -- no va
);

-- 3) nombres nuevos
update public.cueros set nombre = 'Chocolate'                       where id = 'marron-oscuro';
update public.cueros set nombre = 'Serpiente (sintético)'           where id = 'serpiente';
update public.cueros set nombre = 'Croco crema charol (sintético)' where id = 'croco-suela';

commit;
