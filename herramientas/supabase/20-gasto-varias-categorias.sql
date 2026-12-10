-- Decora.te · paso 20: un gasto puede ser de varias cosas a la vez (por ejemplo cuero y hebillas en el mismo ticket).
-- Se guardan separadas por coma: «cuero,hebillas». En Finanzas el monto se reparte en partes iguales entre las que se marcaron.
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run. Se puede correr de nuevo sin problema.

alter table public.gastos drop constraint if exists gastos_categoria_check;
alter table public.gastos add constraint gastos_categoria_check check (
  categoria <> '' and string_to_array(categoria, ',') <@ array['cuero', 'hebillas', 'herrajes', 'hilos', 'herramientas', 'anuncios', 'envios', 'otro']
);
