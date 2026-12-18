-- Decora.te · paso 24: cada gasto guarda sus renglones (qué se compró y cuánto salió cada cosa).
-- Ej.: [{"item":"cuero:cebra","cantidad":1.2,"monto":2400},{"cat":"anuncios","detalle":"Instagram, 3 días","monto":500}]
-- Lo que es material, además, suma al stock (eso ya lo hacían los movimientos del paso 13).
alter table public.gastos add column if not exists lineas jsonb;
