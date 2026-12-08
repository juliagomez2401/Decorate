// Decora.te · mail automático cuando entra un pedido: «Recibimos tu pedido» con el link de seguimiento.
// Va en Supabase como Edge Function «mail-pedido». La llama un Database Webhook cada vez que se inserta un pedido.
//
// Seguridad: del aviso solo se usa el número de pedido. El mail, el nombre y lo que pidió se leen de la base,
// y solo sale si el pedido entró hace menos de 15 minutos, tiene mail y todavía no se le mandó (mail_enviado).
// Así nadie puede usar esta función para mandar mails a quien quiera ni repetirlos.
//
// Secretos (Supabase > Edge Functions > Secrets): RESEND_API_KEY (obligatorio) y RESPONDER_A (opcional:
// el mail al que llegan las respuestas del cliente). SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los pone Supabase solo.

const DE = 'Decora.te <pedidos@decorate.com.uy>';
const WEB = 'https://decorate.com.uy';
const WA = '59891961489';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const plata = (n: number) => '$' + Math.round(n).toLocaleString('es-UY');
const dia = (s: string) => new Date(s + 'T12:00:00').toLocaleDateString('es-UY', { weekday: 'long', day: 'numeric', month: 'long' });

function armar(p: any) {
  const pila = String(p.nombre || '').trim().split(/\s+/)[0] || '';
  const cod = 'DT-' + String(p.id).padStart(4, '0');
  const total = p.precio_final ?? p.total_max;
  const segui = `${WEB}/seguimiento?c=${p.seguimiento}`;
  const wa = `https://wa.me/${WA}?text=${encodeURIComponent(`Hola, les escribo por mi pedido ${cod}.`)}`;
  const items = (Array.isArray(p.items) ? p.items : []).map((i: any) => `
      <tr><td style="padding:14px 0;border-bottom:1px solid #d6c4a8;">
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:19px;color:#1c1410;">${i.cantidad > 1 ? esc(i.cantidad) + ' × ' : ''}${esc(i.nombre)}</div>
        ${(Array.isArray(i.detalle) ? i.detalle : []).map((d: string) => `<div style="font-size:14px;line-height:1.5;color:#5d5048;">${esc(d)}</div>`).join('')}
      </td></tr>`).join('');
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#ece0ce;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ece0ce;"><tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#f5eee3;font-family:Helvetica,Arial,sans-serif;color:#1c1410;">
    <tr><td align="center" style="background:#3d2619;padding:22px;"><img src="${WEB}/img/logo-claro.png" width="180" alt="Decora.te" style="display:block;border:0;width:180px;height:auto;"></td></tr>
    <tr><td style="padding:32px 28px 8px;">
      <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#8f6440;font-weight:bold;">Pedido ${cod}</div>
      <h1 style="margin:10px 0 0;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:30px;line-height:1.15;">Recibimos tu pedido${pila ? ', ' + esc(pila) : ''}</h1>
      <p style="margin:14px 0 0;font-size:15px;line-height:1.55;color:#5d5048;">Gracias por elegirnos. Te escribimos por WhatsApp para confirmar los detalles y la seña.${p.entrega ? ` La entrega es el <b style="color:#1c1410;">${esc(dia(p.entrega))}</b>.` : ''}</p>
    </td></tr>
    <tr><td style="padding:24px 28px 0;">
      <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#5d5048;font-weight:bold;padding-bottom:4px;border-bottom:1px solid #d6c4a8;">Lo que pediste</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}
        ${total != null ? `<tr><td style="padding:14px 0;"><table role="presentation" width="100%"><tr><td style="font-size:15px;color:#5d5048;">Total</td><td align="right" style="font-family:Georgia,serif;font-size:22px;">${plata(total)}</td></tr></table></td></tr>` : ''}
      </table>
    </td></tr>
    <tr><td style="padding:20px 28px 8px;">
      <p style="margin:0 0 16px;font-size:15px;line-height:1.55;color:#5d5048;">En este link ves en qué etapa está tu pedido, la fecha de entrega y tu pieza en 3D. Guardalo:</p>
      <a href="${segui}" style="display:block;background:#1c1410;color:#efe7da;text-align:center;text-decoration:none;font-size:13px;letter-spacing:3px;text-transform:uppercase;font-weight:bold;padding:17px 10px;">Seguí tu pedido</a>
      <a href="${wa}" style="display:block;margin-top:10px;border:1px solid #1c1410;color:#1c1410;text-align:center;text-decoration:none;font-size:13px;letter-spacing:3px;text-transform:uppercase;font-weight:bold;padding:16px 10px;">Escribinos por WhatsApp</a>
    </td></tr>
    <tr><td style="padding:28px;font-size:12px;line-height:1.6;color:#8a7b70;">Decora.te · Accesorios de cuero hechos a mano en Uruguay<br><a href="${WEB}" style="color:#8a7b70;">decorate.com.uy</a> · <a href="https://www.instagram.com/decora___te/" style="color:#8a7b70;">Instagram</a></td></tr>
  </table>
</td></tr></table></body></html>`;
  const texto = [`Recibimos tu pedido${pila ? ', ' + pila : ''}.`, `Pedido ${cod}`, '',
    'Te escribimos por WhatsApp para confirmar los detalles y la seña.' + (p.entrega ? ` La entrega es el ${dia(p.entrega)}.` : ''), '',
    'Lo que pediste:', ...(Array.isArray(p.items) ? p.items : []).map((i: any) => `- ${i.cantidad > 1 ? i.cantidad + ' × ' : ''}${i.nombre}${(i.detalle || []).length ? ' (' + i.detalle.join(', ') + ')' : ''}`),
    total != null ? `Total: ${plata(total)}` : '', '', `Seguí tu pedido: ${segui}`, `WhatsApp: ${wa}`, '', 'Decora.te · decorate.com.uy'].join('\n');
  return { asunto: `Recibimos tu pedido ${cod} · Decora.te`, html, texto };
}

Deno.serve(async (req) => {
  const SUPA = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, RESEND = Deno.env.get('RESEND_API_KEY');
  if (!RESEND) return new Response('falta RESEND_API_KEY', { status: 500 });
  const body = await req.json().catch(() => null);
  const id = Number(body?.record?.id);
  if (!Number.isInteger(id) || id <= 0) return new Response('sin pedido', { status: 400 });
  const h = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
  const hace15 = new Date(Date.now() - 15 * 60 * 1000).toISOString();

  // se "reserva" el envío: solo si es nuevo, tiene mail y no se mandó (si llegan dos avisos, sale uno solo)
  const r = await fetch(`${SUPA}/rest/v1/pedidos?id=eq.${id}&mail_enviado=is.null&email=not.is.null&creado=gt.${encodeURIComponent(hace15)}`
    + '&select=id,nombre,email,items,total_max,precio_final,seguimiento,entrega', {
    method: 'PATCH', headers: { ...h, Prefer: 'return=representation' }, body: JSON.stringify({ mail_enviado: new Date().toISOString() }) });
  const [p] = r.ok ? await r.json() : [];
  if (!p) return new Response('nada para mandar', { status: 200 });

  const m = armar(p), responder = Deno.env.get('RESPONDER_A');
  const envio = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: DE, to: [p.email], subject: m.asunto, html: m.html, text: m.texto, ...(responder ? { reply_to: responder } : {}) }),
  });
  if (!envio.ok) {
    // si Resend falla, se libera para poder reintentar a mano
    await fetch(`${SUPA}/rest/v1/pedidos?id=eq.${id}`, { method: 'PATCH', headers: h, body: JSON.stringify({ mail_enviado: null }) });
    return new Response('Resend: ' + (await envio.text()), { status: 502 });
  }
  return new Response('mail enviado', { status: 200 });
});
