-- Decora.te · paso 18: pieza única, pieza por pieza.
-- Hasta ahora se decidía por categoría (cintos, tarjeteros y estuches, únicos; pulseras, collares, llaveros y portafuegos, no).
-- Ahora cada pieza dice si se puede volver a hacer. Las que sí: dejan de decir «Pieza única», se pueden pedir
-- de a varias y, si son cintos o fajas, el cliente elige su talle. Un pedido solo reserva las únicas.
-- Después se cambia desde el panel (Tienda > la pieza > «Pieza única»).
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run.

alter table public.stock add column if not exists unica boolean not null default true;

-- lo que ya no era único por categoría
update public.stock set unica = false where cat in ('pulseras', 'collares', 'llaveros', 'portafuegos');

-- lo que marcó Julia el 9/12 (tick verde: se puede volver a hacer)
update public.stock set unica = false where id in (
  't2',   -- Tarjetero serpiente con plateado
  't10',  -- Tarjetero marrón con franja azul
  'p4',   -- Estuche de lentes croco rojo
  'p6',   -- Estuche de lentes cebra
  'p8',   -- Estuche de lentes celeste
  'p9',   -- Estuche de lentes azul y plateado
  'd1',   -- Faja plateada
  'd5',   -- Faja azul y cebra
  'd6',   -- Faja roja y cebra
  'f1',   -- Cinto negro con tachas
  'f2'    -- Cinto turquesa y chocolate
);
-- (cruz: no se puede volver a hacer, siguen únicas) t1, t5, t14, t15, p2, p3, p5, p7, d2, d4, f3, f4

-- la web la puede leer
grant select (unica) on public.stock to anon;

-- igual que en el paso 16, pero reserva solo las piezas únicas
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
  where s.estado = 'disponible' and s.unica
    and s.id in (select i ->> 'id' from jsonb_array_elements(p -> 'items') i where i ->> 'tipo' = 'stock');
  return 'DT-' || lpad(n::text, 4, '0');
end $$;
revoke all on function public.crear_pedido(jsonb) from public;
grant execute on function public.crear_pedido(jsonb) to anon, authenticated;
