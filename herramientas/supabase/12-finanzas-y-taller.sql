-- Decora.te · paso 12: finanzas, pagos en partes y materiales del taller
-- 1) Gastos (cuero, hebillas, anuncios…) con la foto del ticket. Las fotos van a una carpeta PRIVADA:
--    solo las ven las cuentas del panel (admins), nunca la web.
-- 2) Cada pedido guarda la lista de pagos (seña, resto…). "cobrado" sigue siendo la suma, así el seguimiento del cliente no cambia.
-- 3) Materiales y cueros: cuánto hay en el taller y con cuánto avisar que se está terminando.
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run. Se puede correr de nuevo sin problema.

-- 1) gastos
create table if not exists public.gastos (
  id        bigint generated always as identity primary key,
  fecha     date not null default current_date,
  monto     integer not null check (monto >= 0),
  categoria text not null default 'otro'
            check (categoria in ('cuero', 'hebillas', 'herrajes', 'hilos', 'herramientas', 'anuncios', 'envios', 'otro')),
  detalle   text check (char_length(detalle) <= 300),
  ticket    text check (char_length(ticket) <= 300),      -- ruta de la foto en la carpeta "tickets"
  creado    timestamptz not null default now()
);
alter table public.gastos enable row level security;
drop policy if exists "admin gastos" on public.gastos;
create policy "admin gastos" on public.gastos for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.gastos to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tickets', 'tickets', false, 4000000, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false;
drop policy if exists "admin ve tickets" on storage.objects;
create policy "admin ve tickets" on storage.objects for select to authenticated using (bucket_id = 'tickets' and public.es_admin());
drop policy if exists "admin sube tickets" on storage.objects;
create policy "admin sube tickets" on storage.objects for insert to authenticated with check (bucket_id = 'tickets' and public.es_admin());
drop policy if exists "admin borra tickets" on storage.objects;
create policy "admin borra tickets" on storage.objects for delete to authenticated using (bucket_id = 'tickets' and public.es_admin());

-- 2) pagos en partes: [{"monto": 450, "fecha": "2026-12-01", "medio": "transferencia"}, …]
alter table public.pedidos add column if not exists pagos jsonb not null default '[]';
update public.pedidos
set pagos = jsonb_build_array(jsonb_build_object('monto', cobrado, 'fecha', coalesce(cobrado_el, creado::date), 'medio', coalesce(cobro_medio, 'otro')))
where cobrado > 0 and pagos = '[]'::jsonb;

-- la medida o el talle que se confirmó por WhatsApp (cuando el cliente eligió «No sé mi medida»)
alter table public.pedidos add column if not exists medida_ok text check (char_length(medida_ok) <= 60);

-- 3) lo que hay en el taller
alter table public.materiales add column if not exists cantidad numeric check (cantidad >= 0);
alter table public.materiales add column if not exists minimo   numeric check (minimo >= 0);
alter table public.cueros     add column if not exists cantidad numeric check (cantidad >= 0);
alter table public.cueros     add column if not exists minimo   numeric check (minimo >= 0);
