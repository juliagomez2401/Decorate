-- Decora.te · paso 13: stock con movimientos, ficha de cada cuero, consumo por pieza, arranque de las finanzas y plata del negocio
-- Nada de lo que ya está cambia: los cueros quedan como están (todos en la web) hasta que se los clasifique en el panel.
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run. Se puede correr de nuevo sin problema.

-- 1) ficha de cada cuero: cómo se consigue, dónde, y si se ofrece en «Armá el tuyo»
alter table public.cueros add column if not exists compra    text check (compra in ('metro', 'retazo'));   -- vacío = sin clasificar
alter table public.cueros add column if not exists proveedor text check (char_length(proveedor) <= 80);
alter table public.cueros add column if not exists en_web    boolean not null default true;
alter table public.cueros add column if not exists nota      text check (char_length(nota) <= 300);
-- la web solo puede ver qué cueros no se ofrecen (ni cantidades, ni costos, ni proveedor)
drop policy if exists "web ve que cueros se ofrecen" on public.cueros;
create policy "web ve que cueros se ofrecen" on public.cueros for select to anon using (true);
grant select (id, en_web) on public.cueros to anon;

-- 2) movimientos del stock: cada compra suma, cada pedido que pasa al taller resta, y los ajustes corrigen
create table if not exists public.movimientos (
  id        bigint generated always as identity primary key,
  fecha     date not null default current_date,
  item      text not null check (char_length(item) <= 80),     -- "cuero:cebra" o el id del material ("hebilla-flor-bronce")
  cantidad  numeric not null,                                   -- + entra, − sale (m² en los cueros, unidades en lo demás)
  tipo      text not null check (tipo in ('compra', 'uso', 'ajuste')),
  pedido_id bigint references public.pedidos (id) on delete set null,
  gasto_id  bigint references public.gastos (id) on delete cascade,
  nota      text check (char_length(nota) <= 200),
  creado    timestamptz not null default now()
);
create index if not exists movimientos_item_idx on public.movimientos (item);
create index if not exists movimientos_pedido_idx on public.movimientos (pedido_id);
alter table public.movimientos enable row level security;
drop policy if exists "admin movimientos" on public.movimientos;
create policy "admin movimientos" on public.movimientos for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.movimientos to authenticated;

-- cada movimiento cambia lo que hay (y borrarlo lo deshace)
create or replace function public.movimiento_stock()
returns trigger language plpgsql set search_path = ''
as $$
declare r record; d numeric;
begin
  if tg_op = 'DELETE' then r := old; d := -old.cantidad; else r := new; d := new.cantidad; end if;
  if r.item like 'cuero:%' then
    update public.cueros set cantidad = greatest(0, coalesce(cantidad, 0) + d) where id = substr(r.item, 7);
  else
    update public.materiales set cantidad = greatest(0, coalesce(cantidad, 0) + d) where id = r.item;
  end if;
  return null;
end $$;
drop trigger if exists movimiento_stock on public.movimientos;
create trigger movimiento_stock after insert or delete on public.movimientos for each row execute function public.movimiento_stock();

-- 3) cuánto cuero lleva cada pieza (m²). Vacío hasta que Julia lo cargue en el panel: sin dato, no se descuenta solo
create table if not exists public.consumo (
  id         text primary key,
  nombre     text not null,
  m2         numeric check (m2 >= 0),            -- el cuero principal
  m2_segundo numeric check (m2_segundo >= 0),    -- el segundo cuero, si lleva dos
  orden      integer not null default 0
);
alter table public.consumo enable row level security;
drop policy if exists "admin consumo" on public.consumo;
create policy "admin consumo" on public.consumo for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.consumo to authenticated;
insert into public.consumo (id, nombre, orden) values
  ('faja', 'Faja', 10), ('cinto-funcional', 'Cinto funcional', 20), ('tarjetero', 'Tarjetero', 30),
  ('porta-lentes', 'Estuche de lentes', 40), ('pulsera', 'Pulsera', 50), ('collar', 'Collar', 60),
  ('llavero', 'Llavero', 70), ('portafuego', 'Portafuego', 80)
on conflict (id) do nothing;

-- 4) ajustes del panel: desde cuándo cuentan las finanzas (lo anterior queda guardado, pero fuera de las cuentas)
create table if not exists public.ajustes (
  id    text primary key,
  valor text
);
alter table public.ajustes enable row level security;
drop policy if exists "admin ajustes" on public.ajustes;
create policy "admin ajustes" on public.ajustes for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.ajustes to authenticated;
insert into public.ajustes (id, valor) values ('finanzas_desde', current_date::text) on conflict (id) do nothing;

-- 5) plata del negocio: lo que cada uno pone (aporte) o saca (retiro)
create table if not exists public.caja (
  id     bigint generated always as identity primary key,
  fecha  date not null default current_date,
  tipo   text not null check (tipo in ('aporte', 'retiro')),
  quien  text not null check (char_length(quien) <= 40),
  monto  integer not null check (monto > 0),
  nota   text check (char_length(nota) <= 200),
  creado timestamptz not null default now()
);
alter table public.caja enable row level security;
drop policy if exists "admin caja" on public.caja;
create policy "admin caja" on public.caja for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.caja to authenticated;
