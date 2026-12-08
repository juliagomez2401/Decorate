-- Decora.te · paso 16: el mail del cliente en cada pedido (la web ahora lo pide, junto al nombre y el celular).
-- Queda guardado para el mail automático con el link de seguimiento y, más adelante, para las cuentas.
-- No se muestra en «Seguí tu pedido»: solo lo ve el panel.
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run. Se puede correr de nuevo sin problema.

alter table public.pedidos add column if not exists email text;
-- cuándo se le mandó el mail con el link de seguimiento (así nunca sale dos veces)
alter table public.pedidos add column if not exists mail_enviado timestamptz;

-- igual que en el paso 11, más el mail (si viene uno con forma de mail)
create or replace function public.crear_pedido(p jsonb)
returns text language plpgsql security definer set search_path = ''
as $$
declare n bigint;
begin
  insert into public.pedidos (nombre, email, telefono, pago, comentarios, items, total_min, total_max, cliente, seguimiento)
  values (
    trim(p ->> 'nombre'),
    case when lower(trim(p ->> 'email')) ~ '^[^\s@]+@[^\s@]+\.[a-z]{2,}$' then left(lower(trim(p ->> 'email')), 120) end,
    trim(p ->> 'telefono'), p ->> 'pago',
    nullif(trim(coalesce(p ->> 'comentarios', '')), ''),
    p -> 'items', (p ->> 'total_min')::integer, (p ->> 'total_max')::integer, auth.uid(),
    coalesce(case when (p ->> 'seguimiento') ~ '^[a-f0-9]{32}$' then p ->> 'seguimiento' end, replace(gen_random_uuid()::text, '-', ''))
  )
  returning id into n;
  update public.stock s set estado = 'reservada', pedido_id = n
  where s.estado = 'disponible' and s.cat not in ('pulseras', 'collares', 'llaveros', 'portafuegos')
    and s.id in (select i ->> 'id' from jsonb_array_elements(p -> 'items') i where i ->> 'tipo' = 'stock');
  return 'DT-' || lpad(n::text, 4, '0');
end $$;
revoke all on function public.crear_pedido(jsonb) from public;
grant execute on function public.crear_pedido(jsonb) to anon, authenticated;
