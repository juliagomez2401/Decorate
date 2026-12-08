-- Decora.te · paso 17: cada pedido nuevo llama a la función «mail-pedido» (el mail con el link de seguimiento).
-- Hace lo mismo que un Database Webhook, pero sin buscarlo en el menú.
-- Solo le pasa el número de pedido: la función lee el resto de la base y decide si manda el mail.
-- Si algo falla, el pedido se guarda igual (el mail nunca frena una compra).
-- Correr una vez en Supabase: SQL Editor > New query > pegar todo > Run. Se puede correr de nuevo sin problema.

create extension if not exists pg_net with schema extensions;

create or replace function public.aviso_mail_pedido()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  begin
    perform net.http_post(
      url := 'https://tptuqviwbztmqsymgvgm.supabase.co/functions/v1/mail-pedido',
      body := jsonb_build_object('record', jsonb_build_object('id', new.id)),
      headers := '{"Content-Type": "application/json"}'::jsonb,
      timeout_milliseconds := 10000
    );
  exception when others then
    null;
  end;
  return new;
end $$;

drop trigger if exists aviso_mail_pedido on public.pedidos;
create trigger aviso_mail_pedido after insert on public.pedidos
for each row when (new.email is not null) execute function public.aviso_mail_pedido();
