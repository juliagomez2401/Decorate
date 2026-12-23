-- Decora.te · paso 33: la web puede leer el nombre de cada cuero (además de si se ofrece), para que los cueros nuevos
-- que se tildan en el panel aparezcan en «Armá el tuyo» con su nombre. Cantidades, precios y proveedores siguen privados.
-- Supabase > SQL Editor > New query > pegar > Run. Se puede correr más de una vez.
revoke select on public.cueros from anon;
grant select (id, en_web, nombre) on public.cueros to anon;
