// Decora.te · lista de productos para Google Merchant Center (Cloudflare Pages Function: responde en /productos.xml).
// Se arma en el momento con las piezas que están a la venta en Supabase, igual que el mapa del sitio:
// cuando Julia agrega, vende o cambia el precio de una pieza en el panel, Google lo toma en la próxima lectura.
// El precio es el mismo que ve el cliente en la web (el más alto, si la pieza tiene dos).
const BASE = 'https://decorate.com.uy';
const SUPA = 'https://tptuqviwbztmqsymgvgm.supabase.co';
const KEY = 'sb_publishable_7bzfhpKaQ5iBORWqX96Cfg_HpNDTeok';
const CATEGORIA = { cintos: 'Cintos', tarjeteros: 'Tarjeteros', 'porta-lentes': 'Estuches de lentes', portafuegos: 'Portafuegos', llaveros: 'Llaveros', pulseras: 'Pulseras', collares: 'Collares' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const foto = (n) => (/^https:\/\//.test(String(n)) ? String(n) : `${BASE}/img/stock/${n}.jpg`);

function item(s) {
  const fotos = (Array.isArray(s.fotos) ? s.fotos : []).map(String);
  const primera = s.portada ? String(s.portada) : fotos[0];
  if (!primera) return '';
  const otras = fotos.filter((f) => f !== primera).slice(0, 10);
  const precio = Math.max(Number(s.min) || 0, Number(s.max) || 0);
  if (!(precio > 0)) return '';
  return `    <item>
      <g:id>${esc(String(s.id).toUpperCase())}</g:id>
      <g:title>${esc(s.name)}</g:title>
      <g:description>${esc(`${s.name}. Pieza de cuero hecha a mano en Uruguay por Decora.te.`)}</g:description>
      <g:link>${BASE}/producto?id=${esc(s.id)}</g:link>
      <g:image_link>${esc(foto(primera))}</g:image_link>
${otras.map((f) => `      <g:additional_image_link>${esc(foto(f))}</g:additional_image_link>`).join('\n')}
      <g:availability>${s.estado === 'agotada' ? 'out_of_stock' : 'in_stock'}</g:availability>
      <g:price>${precio}.00 UYU</g:price>
      <g:condition>new</g:condition>
      <g:brand>Decora.te</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      <g:product_type>${esc(CATEGORIA[s.cat] || 'Accesorios de cuero')}</g:product_type>
    </item>`;
}

export async function onRequest() {
  let piezas = [];
  try {
    const r = await fetch(`${SUPA}/rest/v1/stock?select=id,cat,name,fotos,portada,min,max,estado&order=orden.asc`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
    if (r.ok) piezas = await r.json();
  } catch (e) { /* si Supabase no responde, la lista sale vacía y Google reintenta después */ }
  const items = (Array.isArray(piezas) ? piezas : []).filter((p) => /^[a-z0-9-]+$/i.test(p.id)).map(item).filter(Boolean);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Decora.te</title>
    <link>${BASE}</link>
    <description>Accesorios de cuero hechos a mano en Uruguay</description>
${items.join('\n')}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
