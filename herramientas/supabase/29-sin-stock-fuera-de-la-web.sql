-- Decora.te · paso 29: lo que se queda sin stock se baja solo de «Armá el tuyo» (cueros, hebillas y dijes).
-- La web no puede ver cuánto hay de cada cosa (eso es del panel): esta función le dice solo qué está en 0.
-- Lo que no tiene cantidad anotada se sigue ofreciendo. Cuando se carga más en el panel, vuelve a aparecer solo.
-- Pegar en Supabase > SQL Editor > Run. Se puede correr más de una vez.
create or replace function public.agotados()
returns setof text
language sql stable security definer set search_path = public
as $$
  select 'cuero:' || id from public.cueros where cantidad is not null and cantidad <= 0
  union all
  select id from public.materiales where grupo in ('hebilla', 'dije') and cantidad is not null and cantidad <= 0
$$;
revoke all on function public.agotados() from public;
grant execute on function public.agotados() to anon, authenticated;
