-- Decora.te · paso 36: los rojos según Julia (24/12).
-- Rollo: Bordó, Rojo y Rojo metalizado. Retazos: Rojo y Rojo charol.
-- «Coral» pasa a ser el Rojo: se junta con el Rojo de retazos, así hay un solo «Rojo» con rollo y retazos.
-- Supabase > SQL Editor > New query > pegar > Run. Se puede correr más de una vez.

begin;

insert into public.movimientos (fecha, item, cantidad, tipo, nota)
select current_date, 'cuero:rojo', cantidad, 'ajuste', 'Se juntó con coral'
from public.cueros where id = 'coral' and coalesce(cantidad, 0) > 0
union all
select current_date, 'retazo:rojo', gramos, 'ajuste', 'Se juntó con coral'
from public.cueros where id = 'coral' and coalesce(gramos, 0) > 0;

delete from public.cueros where id = 'coral';

update public.cueros set nombre = 'Bordó'           where id = 'bordo';
update public.cueros set nombre = 'Rojo'            where id = 'rojo';
update public.cueros set nombre = 'Rojo metalizado' where id = 'rojo-brillo';
update public.cueros set nombre = 'Rojo charol'     where id = 'rojo-charol';

commit;
