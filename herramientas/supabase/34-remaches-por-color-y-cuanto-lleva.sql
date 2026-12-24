-- Decora.te · paso 34
-- 1) Remaches y ojalillos se cuentan por color (plateados y dorados), sin importar el tamaño.
--    Se suman los remaches que estaban separados por tamaño y se borran esos y el «Remache» y «Ojalillo» generales.
-- 2) «Cuánto lleva»: lo que el panel todavía no sabe (por ejemplo, cuántas tachas lleva un cinto en zigzag) se anota
--    la primera vez que lo piden, y desde ahí se descuenta solo.
-- 3) En cada pedido se puede elegir si los remaches son plateados o dorados, cuando no se deduce del armador.
-- Supabase > SQL Editor > New query > pegar > Run. Se puede correr más de una vez.
begin;

insert into public.materiales (id, nombre, grupo, unidad, costo, orden) values
  ('remache-plata', 'Remaches plateados', 'herraje', 'unidad', 1, 895),
  ('remache-oro', 'Remaches dorados', 'herraje', 'unidad', 1, 896)
on conflict (id) do nothing;
update public.materiales set nombre = 'Ojalillos plateados' where id = 'ojalillo-plata';
update public.materiales set nombre = 'Ojalillos dorados' where id = 'ojalillo-oro';

-- lo que había en cada tamaño pasa al total de su color (una sola vez: solo si todavía existen los de tamaño)
insert into public.movimientos (fecha, item, cantidad, tipo, nota)
select current_date, t.item, t.cant, 'ajuste', 'Remaches juntados por color'
from (
  select 'remache-plata' as item, sum(coalesce(cantidad, 0)) as cant from public.materiales where id in ('remache-plata-9', 'remache-plata-6', 'remache-plata-7', 'remache-plata-doble')
  union all
  select 'remache-oro', sum(coalesce(cantidad, 0)) from public.materiales where id in ('remache-oro-9', 'remache-oro-6', 'remache-oro-7')
) t
where t.cant > 0;

delete from public.movimientos where item in ('remache-plata-9', 'remache-plata-6', 'remache-plata-7', 'remache-plata-doble', 'remache-oro-9', 'remache-oro-6', 'remache-oro-7') and pedido_id is null;
delete from public.materiales where id in ('remache-plata-9', 'remache-plata-6', 'remache-plata-7', 'remache-plata-doble', 'remache-oro-9', 'remache-oro-6', 'remache-oro-7', 'remache', 'ojalillo');

create table if not exists public.cuanto_lleva (
  clave      text primary key check (char_length(clave) <= 80),   -- "cinto:zigzag", "pulsera:tachas:3"…
  nombre     text check (char_length(nombre) <= 120),
  cantidad   numeric not null check (cantidad >= 0),
  actualizado timestamptz not null default now()
);
alter table public.cuanto_lleva enable row level security;
drop policy if exists "admin cuanto_lleva" on public.cuanto_lleva;
create policy "admin cuanto_lleva" on public.cuanto_lleva for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.cuanto_lleva to authenticated;

alter table public.pedidos add column if not exists metal_de text check (metal_de in ('plata', 'oro'));

commit;
