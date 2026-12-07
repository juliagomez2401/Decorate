-- Decora.te · paso 14: cada pedido que entra queda con fecha de entrega a las 72 horas
-- (después se puede cambiar en el panel). Así aparece solo en «Por día de entrega».
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run. Se puede correr de nuevo sin problema.

create or replace function public.entrega_72h()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.entrega is null then
    new.entrega := ((coalesce(new.creado, now()) at time zone 'America/Montevideo') + interval '72 hours')::date;
  end if;
  return new;
end $$;

drop trigger if exists entrega_72h on public.pedidos;
create trigger entrega_72h before insert on public.pedidos for each row execute function public.entrega_72h();

-- los pedidos en curso que todavía no tienen fecha: 72 horas desde que entraron
update public.pedidos
set entrega = ((creado at time zone 'America/Montevideo') + interval '72 hours')::date
where entrega is null and estado not in ('entregado', 'cancelado');
