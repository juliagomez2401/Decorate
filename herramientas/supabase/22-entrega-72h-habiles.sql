-- Decora.te · paso 22: la fecha de entrega automática pasa a 72 horas HÁBILES (3 días de lunes a viernes).
-- Un pedido que entra un viernes queda para el miércoles; uno del sábado o domingo, también para el miércoles.
-- No cuenta feriados: si cae en uno, se cambia a mano en el panel.
-- Reemplaza la función del paso 14 (el disparador sigue siendo el mismo).
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run. Se puede correr de nuevo sin problema.

create or replace function public.entrega_72h()
returns trigger language plpgsql set search_path = ''
as $$
declare d date; n int := 0;
begin
  if new.entrega is null then
    d := (coalesce(new.creado, now()) at time zone 'America/Montevideo')::date;
    while n < 3 loop
      d := d + 1;
      if extract(isodow from d) < 6 then n := n + 1; end if;
    end loop;
    new.entrega := d;
  end if;
  return new;
end $$;
