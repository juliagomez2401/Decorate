-- Decora.te · paso 11: «Seguí tu pedido»
-- Cada pedido tiene un código largo y al azar. Con el link (decorate.com.uy/seguimiento?c=…) el cliente ve
-- en qué etapa está su pedido, la fecha de entrega, lo que pidió y lo pagado. Nunca el teléfono ni las notas.
-- Los pedidos que ya existen también reciben su código (el panel muestra el link para copiarlo).
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run.

alter table public.pedidos add column if not exists seguimiento text;
update public.pedidos set seguimiento = replace(gen_random_uuid()::text, '-', '') where seguimiento is null;
alter table public.pedidos alter column seguimiento set default replace(gen_random_uuid()::text, '-', '');
alter table public.pedidos alter column seguimiento set not null;
create unique index if not exists pedidos_seguimiento_idx on public.pedidos (seguimiento);

-- la web crea el pedido con el código que generó el navegador (así puede mostrar el link enseguida);
-- si no viene uno válido, la base pone uno. Lo demás, igual que en el paso 10.
create or replace function public.crear_pedido(p jsonb)
returns text language plpgsql security definer set search_path = ''
as $$
declare n bigint;
begin
  insert into public.pedidos (nombre, telefono, pago, comentarios, items, total_min, total_max, cliente, seguimiento)
  values (
    trim(p ->> 'nombre'), trim(p ->> 'telefono'), p ->> 'pago',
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

-- lo que ve el cliente con su código: solo lo necesario (nombre de pila, nada de teléfono ni notas)
create or replace function public.ver_pedido(c text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'codigo', 'DT-' || lpad(x.id::text, 4, '0'),
    'nombre', split_part(trim(x.nombre), ' ', 1),
    'estado', x.estado, 'entrega', x.entrega, 'creado', x.creado,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('nombre', i -> 'nombre', 'cantidad', i -> 'cantidad', 'detalle', i -> 'detalle', 'foto', i -> 'foto')), '[]'::jsonb)
              from jsonb_array_elements(x.items) i),
    'total_min', x.total_min, 'total_max', x.total_max, 'precio_final', x.precio_final, 'cobrado', x.cobrado)
  from public.pedidos x
  where c ~ '^[a-f0-9]{32}$' and x.seguimiento = c
$$;
revoke all on function public.ver_pedido(text) from public;
grant execute on function public.ver_pedido(text) to anon, authenticated;
