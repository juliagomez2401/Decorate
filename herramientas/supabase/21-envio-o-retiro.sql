-- Decora.te · paso 21: cómo recibe el cliente su pedido.
-- Al finalizar la compra elige «Envío» (a todo Montevideo, $200, con su dirección) o «Retiro gratis»
-- (en Parque Miramar, Malvín o Pocitos). El panel lo muestra en cada pedido.
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run. Se puede correr de nuevo sin problema.

alter table public.pedidos add column if not exists recibe text;          -- 'envio' o 'retiro'
alter table public.pedidos add column if not exists entrega_lugar text;   -- la dirección, o dónde retira
alter table public.pedidos add column if not exists envio integer not null default 0;  -- lo que se cobra de envío

-- igual que en el paso 19, más la forma de entrega
create or replace function public.crear_pedido(p jsonb)
returns text language plpgsql security definer set search_path = ''
as $$
declare n bigint;
begin
  insert into public.pedidos (nombre, email, telefono, pago, comentarios, items, total_min, total_max, cliente, seguimiento, conocio, recibe, entrega_lugar, envio)
  values (
    trim(p ->> 'nombre'),
    case when lower(trim(p ->> 'email')) ~ '^[^\s@]+@[^\s@]+\.[a-z]{2,}$' then left(lower(trim(p ->> 'email')), 120) end,
    trim(p ->> 'telefono'), p ->> 'pago',
    nullif(trim(coalesce(p ->> 'comentarios', '')), ''),
    p -> 'items', (p ->> 'total_min')::integer, (p ->> 'total_max')::integer, auth.uid(),
    coalesce(case when (p ->> 'seguimiento') ~ '^[a-f0-9]{32}$' then p ->> 'seguimiento' end, replace(gen_random_uuid()::text, '-', '')),
    case when p ->> 'conocio' in ('anuncio', 'instagram', 'google', 'recomendacion', 'ya-compre', 'otro') then p ->> 'conocio' end,
    case when p ->> 'recibe' in ('envio', 'retiro') then p ->> 'recibe' end,
    nullif(left(trim(coalesce(p ->> 'entrega_lugar', '')), 200), ''),
    case when p ->> 'recibe' = 'envio' then 200 else 0 end
  )
  returning id into n;
  update public.stock s set estado = 'reservada', pedido_id = n
  where s.estado = 'disponible' and s.unica
    and s.id in (select i ->> 'id' from jsonb_array_elements(p -> 'items') i where i ->> 'tipo' = 'stock');
  return 'DT-' || lpad(n::text, 4, '0');
end $$;
revoke all on function public.crear_pedido(jsonb) from public;
grant execute on function public.crear_pedido(jsonb) to anon, authenticated;
