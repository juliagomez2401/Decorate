// Decora.te · a cada página le agrega su «versión canónica» (<link rel="canonical">) antes de mandarla.
// Así Google sabe cuál es la dirección buena y no la marca como «duplicada» cuando la misma página
// llega con .html, con www o con agregados de Instagram/Facebook (?fbclid=…, ?utm_…).
// Solo se dejan los parámetros que cambian lo que se ve: la categoría, la pieza y lo que se arma.
const BASE = 'https://decorate.com.uy';
const CATEGORIAS = ['cintos', 'tarjeteros', 'porta-lentes', 'portafuegos', 'llaveros', 'pulseras', 'collares'];
const ARMADOR = ['cinto', 'tarjetero', 'porta-lentes', 'portafuego', 'llavero', 'pulsera', 'collar'];
const PAGINAS = ['/', '/tienda', '/producto', '/arma', '/como-comprar', '/cambios-y-devoluciones'];

function canonica(u) {
  let ruta = u.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  if (ruta.length > 1) ruta = ruta.replace(/\/$/, '');
  if (!PAGINAS.includes(ruta)) return null;
  const q = u.searchParams;
  if (ruta === '/tienda' && CATEGORIAS.includes(q.get('c'))) return `${BASE}/tienda?c=${q.get('c')}`;
  if (ruta === '/arma' && ARMADOR.includes(q.get('p'))) return `${BASE}/arma?p=${q.get('p')}`;
  if (ruta === '/producto') return /^[a-z0-9-]{1,30}$/i.test(q.get('id') || '') ? `${BASE}/producto?id=${q.get('id')}` : null;
  return BASE + ruta;
}

export async function onRequest(ctx) {
  const res = await ctx.next();
  try {
    const u = new URL(ctx.request.url);
    if (res.status !== 200 || !/^(www\.)?decorate\.com\.uy$/.test(u.hostname)) return res;
    if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
    const c = canonica(u);
    if (!c) return res;
    return new HTMLRewriter().on('head', {
      element(e) { e.append(`<link rel="canonical" href="${c.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">`, { html: true }); },
    }).transform(res);
  } catch (e) { return res; }
}
