-- Decora.te · paso 23: cada gasto dice quién lo pagó.
-- Vacío = plata del negocio. Si dice «Julia» o «Santiago», el reparto de la ganancia se lo devuelve antes de repartir.
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run. Se puede correr de nuevo sin problema.

alter table public.gastos add column if not exists pago text check (char_length(pago) <= 40);
