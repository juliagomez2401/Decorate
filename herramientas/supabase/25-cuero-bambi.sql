-- Decora.te · paso 25: el cuero bambi (pelo marrón con manchas blancas), para el panel (Materiales y precios).
-- Pegar en Supabase > SQL Editor > Run. Se puede correr más de una vez.
insert into public.cueros (id, nombre, grupo, orden)
values ('bambi', 'Bambi', 'cuero-retazo', 65)
on conflict (id) do nothing;
