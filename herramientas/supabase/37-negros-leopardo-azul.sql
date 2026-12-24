-- Decora.te · paso 37: Negro charol y Negro charol duro quedan juntos, Leopardo claro pasa a «Leopardo B&W»,
-- se borra «Azul», y se devuelve lo contado de tres cueros que el paso 35 borró antes de juntarlos.
-- Supabase > SQL Editor > New query > pegar > Run. Se puede correr más de una vez.

begin;

-- 1) negro charol duro se junta con negro charol
insert into public.movimientos (fecha, item, cantidad, tipo, nota)
select current_date, 'cuero:negro-charol', cantidad, 'ajuste', 'Se juntó con negro charol duro'
from public.cueros where id = 'negro-charol-duro' and coalesce(cantidad, 0) > 0
  and exists (select 1 from public.cueros where id = 'negro-charol')
union all
select current_date, 'retazo:negro-charol', gramos, 'ajuste', 'Se juntó con negro charol duro'
from public.cueros where id = 'negro-charol-duro' and coalesce(gramos, 0) > 0
  and exists (select 1 from public.cueros where id = 'negro-charol');

delete from public.cueros where id in ('negro-charol-duro', 'azul');

update public.cueros set nombre = 'Leopardo B&W' where id = 'leopardo-claro';

-- 2) lo que se perdió al borrar (según la libreta del 21/12) pasa al cuero que corresponde
insert into public.movimientos (fecha, item, cantidad, tipo, nota)
select current_date, x.item, x.cant, 'ajuste', x.nota
from (values
  ('cuero:verde-petroleo',  0.17, 'Era el «Verde» de la libreta'),
  ('cuero:marron-oscuro',   1.20, 'Era el «Chocolate» de la libreta'),
  ('retazo:croco-suela',    30,   'Era el «Croco crema sintético» de la libreta')
) as x(item, cant, nota)
where exists (select 1 from public.cueros c where c.id = split_part(x.item, ':', 2))
  and not exists (select 1 from public.movimientos m where m.item = x.item and m.nota = x.nota);

commit;
