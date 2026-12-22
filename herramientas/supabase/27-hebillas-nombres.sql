-- Decora.te · paso 27: las hebillas con el nombre que les da Julia, y las 6 nuevas
-- (Cuadrada dorada, Cuadrada plateada, Atardecer, Ojo azul, Flor celeste y Flor blanca).
-- Además, cada hebilla tiene una casilla en el panel (Materiales > Hebillas) para ofrecerla o no en «Armá el tuyo».
-- Quedan ofrecidas las que ya estaban en la web; las nuevas, Rosa bronce y Rectangular dorada, sin tildar.
-- Pegar en Supabase > SQL Editor > Run. Se puede correr más de una vez. Correrlo ANTES del conteo de stock.
begin;
-- la casilla: la primera vez, Rosa bronce y Rectangular dorada quedan sin tildar (no hay stock); después lo decide el panel
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'precios' and column_name = 'en_web') then
    alter table public.precios add column en_web boolean not null default true;
    update public.precios set en_web = false where id in ('hebilla:rosa-bronce', 'hebilla:rectangular-dorada');
  end if;
end $$;

-- las nuevas entran sin tildar; si ya estaban, se deja la casilla como esté
insert into public.precios (id, grupo, nombre, precio, precio_max, orden, en_web) values
('hebilla:oval-bronce', 'hebilla', 'Óvalo', 50, null, 30, true),
('hebilla:redonda-bronce', 'hebilla', 'Círculo dorado', 50, null, 40, true),
('hebilla:cuadrada-dorada', 'hebilla', 'Cuadrada dorada', 50, null, 45, false),
('hebilla:cuadrada-plateada', 'hebilla', 'Cuadrada plateada', 50, null, 47, false),
('hebilla:doble-plateada', 'hebilla', 'Rectángulo', 50, null, 60, true),
('hebilla:redonda-plateada-ancha', 'hebilla', 'Círculo grande', 50, null, 70, true),
('hebilla:redonda-plateada-fina', 'hebilla', 'Círculo plateado', 50, null, 80, true),
('hebilla:oval-labrada', 'hebilla', 'Óvalo floreado', 50, null, 90, true),
('hebilla:flor-bronce', 'hebilla', 'Flor', 150, null, 100, true),
('hebilla:redonda-guarda', 'hebilla', 'Sol', 150, null, 105, true),
('hebilla:atardecer', 'hebilla', 'Atardecer', 150, null, 107, false),
('hebilla:cuadrada-remaches', 'hebilla', 'Cuadrada rellena', 150, null, 120, true),
('hebilla:oval-repujada', 'hebilla', 'Óvalo relleno', 150, null, 140, true),
('hebilla:ojo-azul', 'hebilla', 'Ojo azul', 150, null, 142, false),
('hebilla:flor-celeste', 'hebilla', 'Flor celeste', 150, null, 144, false),
('hebilla:flor-blanca', 'hebilla', 'Flor blanca', 150, null, 146, false),
('hebilla:rosa-bronce', 'hebilla', 'Rosa bronce', 150, null, 160, true),
('hebilla:rectangular-dorada', 'hebilla', 'Rectangular dorada', 50, null, 165, true)
on conflict (id) do update set nombre = excluded.nombre, orden = excluded.orden;

insert into public.materiales (id, nombre, grupo, unidad, orden) values
('hebilla-oval-bronce', 'Hebilla óvalo', 'hebilla', 'unidad', 170),
('hebilla-redonda-bronce', 'Hebilla círculo dorado', 'hebilla', 'unidad', 175),
('hebilla-cuadrada-dorada', 'Hebilla cuadrada dorada', 'hebilla', 'unidad', 177),
('hebilla-cuadrada-plateada', 'Hebilla cuadrada plateada', 'hebilla', 'unidad', 178),
('hebilla-doble-plateada', 'Hebilla rectángulo', 'hebilla', 'unidad', 190),
('hebilla-redonda-plateada-ancha', 'Hebilla círculo grande', 'hebilla', 'unidad', 200),
('hebilla-redonda-plateada-fina', 'Hebilla círculo plateado', 'hebilla', 'unidad', 205),
('hebilla-oval-labrada', 'Hebilla óvalo floreado', 'hebilla', 'unidad', 207),
('hebilla-flor-bronce', 'Hebilla flor', 'hebilla', 'unidad', 220),
('hebilla-redonda-guarda', 'Hebilla sol', 'hebilla', 'unidad', 225),
('hebilla-atardecer', 'Hebilla atardecer', 'hebilla', 'unidad', 227),
('hebilla-cuadrada-remaches', 'Hebilla cuadrada rellena', 'hebilla', 'unidad', 240),
('hebilla-oval-repujada', 'Hebilla óvalo relleno', 'hebilla', 'unidad', 280),
('hebilla-ojo-azul', 'Hebilla ojo azul', 'hebilla', 'unidad', 282),
('hebilla-flor-celeste', 'Hebilla flor celeste', 'hebilla', 'unidad', 284),
('hebilla-flor-blanca', 'Hebilla flor blanca', 'hebilla', 'unidad', 286),
('hebilla-rosa-bronce', 'Hebilla rosa bronce', 'hebilla', 'unidad', 288),
('hebilla-rectangular-dorada', 'Hebilla rectangular dorada', 'hebilla', 'unidad', 289)
on conflict (id) do update set nombre = excluded.nombre, orden = excluded.orden;
commit;
