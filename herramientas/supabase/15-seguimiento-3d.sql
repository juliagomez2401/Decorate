-- Decora.te · paso 15: en «Seguí tu pedido» el cliente ve su pieza en 3D.
-- Agrega el armado (las opciones que eligió en el armador) a lo que devuelve ver_pedido. Nada más cambia:
-- sigue sin mostrar teléfono, notas ni nada del panel.
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run. Se puede correr de nuevo sin problema.

create or replace function public.ver_pedido(c text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'codigo', 'DT-' || lpad(x.id::text, 4, '0'),
    'nombre', split_part(trim(x.nombre), ' ', 1),
    'estado', x.estado, 'entrega', x.entrega, 'creado', x.creado,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('nombre', i -> 'nombre', 'cantidad', i -> 'cantidad', 'detalle', i -> 'detalle', 'foto', i -> 'foto', 'armado', i -> 'armado')), '[]'::jsonb)
              from jsonb_array_elements(x.items) i),
    'total_min', x.total_min, 'total_max', x.total_max, 'precio_final', x.precio_final, 'cobrado', x.cobrado)
  from public.pedidos x
  where c ~ '^[a-f0-9]{32}$' and x.seguimiento = c
$$;
revoke all on function public.ver_pedido(text) from public;
grant execute on function public.ver_pedido(text) to anon, authenticated;
