-- Decora.te · paso 31: los retazos aparte del cuero en rollo.
-- El cuero en rollo se cuenta en m² (como hasta ahora); los retazos, en gramos (se pesan). Un mismo cuero puede tener las dos cosas.
-- Pegar en Supabase > SQL Editor > Run. Se puede correr más de una vez. No cambia nada de lo que ya está cargado.

-- 1) cuántos gramos de retazos hay de cada cuero, y con cuántos avisar
alter table public.cueros add column if not exists gramos   numeric check (gramos >= 0);
alter table public.cueros add column if not exists minimo_g numeric check (minimo_g >= 0);

-- en cada pedido se puede elegir de dónde sale cada cuero: {"cebra": "retazo", "negro": "rollo"}
alter table public.pedidos add column if not exists cuero_de jsonb;

-- 2) los movimientos de retazos son "retazo:<cuero>" y van en gramos
create or replace function public.movimiento_stock()
returns trigger language plpgsql set search_path = ''
as $$
declare r record; d numeric;
begin
  if tg_op = 'DELETE' then r := old; d := -old.cantidad; else r := new; d := new.cantidad; end if;
  if r.item like 'cuero:%' then
    update public.cueros set cantidad = greatest(0, coalesce(cantidad, 0) + d) where id = substr(r.item, 7);
  elsif r.item like 'retazo:%' then
    update public.cueros set gramos = greatest(0, coalesce(gramos, 0) + d) where id = substr(r.item, 8);
  else
    update public.materiales set cantidad = greatest(0, coalesce(cantidad, 0) + d) where id = r.item;
  end if;
  return null;
end $$;

-- 3) un cuero sale de la web cuando no queda ni rollo ni retazos (si no tiene nada anotado, se sigue ofreciendo)
create or replace function public.agotados()
returns setof text
language sql stable security definer set search_path = public
as $$
  select 'cuero:' || id from public.cueros
  where (cantidad is not null or gramos is not null) and coalesce(cantidad, 0) <= 0 and coalesce(gramos, 0) <= 0
  union all
  select id from public.materiales where grupo in ('hebilla', 'dije') and cantidad is not null and cantidad <= 0
$$;
revoke all on function public.agotados() from public;
grant execute on function public.agotados() to anon, authenticated;
