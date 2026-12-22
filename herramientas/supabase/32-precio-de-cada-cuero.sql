-- Decora.te · paso 32: cada cuero puede tener su propio precio por m² (se pone en la ficha del cuero, en el panel).
-- Si no tiene, sigue costando lo de su grupo. Los retazos cuestan todos lo mismo (el grupo «Cuero (retazos)»).
-- Supabase > SQL Editor > New query > pegar > Run. Se puede correr más de una vez.
alter table public.cueros add column if not exists costo numeric check (costo >= 0);
-- la web no lo ve: solo puede leer (id, en_web)
revoke select on public.cueros from anon;
grant select (id, en_web) on public.cueros to anon;
