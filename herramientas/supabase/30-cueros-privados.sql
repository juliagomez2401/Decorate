-- Decora.te · paso 30: que desde la web no se pueda leer cuánto hay de cada cuero ni a quién se le compra.
-- La web solo necesita saber qué cueros se ofrecen (id y en_web); el panel, con la sesión de Julia, sigue viendo todo.
-- Pegar en Supabase > SQL Editor > Run. Se puede correr más de una vez.
revoke select on public.cueros from anon;
revoke select on public.cueros from public;
grant select (id, en_web) on public.cueros to anon;
grant select on public.cueros to authenticated;
