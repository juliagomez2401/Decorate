/* Decora.te · «Seguí tu pedido» (seguimiento.html?c=…)
   El cliente recibe este link al mandar el pedido. El código es largo y al azar: sin él no se ve nada.
   La base devuelve solo lo necesario (nombre de pila, etapa, fecha, lo que pidió y lo pagado): nunca el teléfono ni las notas. */
(function () {
  'use strict';
  const URL_ = 'https://tptuqviwbztmqsymgvgm.supabase.co';
  const KEY = 'sb_publishable_7bzfhpKaQ5iBORWqX96Cfg_HpNDTeok';
  const D = window.DT || {};
  const caja = document.querySelector('[data-segui]');
  const c = new URLSearchParams(location.search).get('c') || '';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
  const money = (n) => '$' + Number(n).toLocaleString('es-UY');
  const seguro = (u) => (/^https:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : '');
  const wa = (t) => `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(t)}`;
  const dia = (s) => new Date(s + 'T12:00:00').toLocaleDateString('es-UY', { weekday: 'long', day: 'numeric', month: 'long' });

  const ETAPAS = [
    { t: 'Recibido', d: 'Te escribimos por WhatsApp para confirmar el precio y la fecha.' },
    { t: 'En el taller', d: 'Lo estamos haciendo a mano.' },
    { t: 'Listo para retirar', d: 'Coordinamos por WhatsApp para que lo retires.' },
    { t: 'Entregado', d: 'Gracias por elegirnos.' },
  ];
  const ARRIBA = ['Recibimos tu pedido', 'Tu pedido está en el taller', 'Tu pedido está listo', 'Tu pedido ya es tuyo'];
  const etapa = (e) => ({ nuevo: 0, confirmado: 1, en_produccion: 1, listo: 2, entregado: 3 }[e] ?? -1);

  function pintar(p) {
    const i = etapa(p.estado), cancelado = p.estado === 'cancelado';
    const total = p.precio_final != null ? p.precio_final : p.total_max != null ? p.total_max : null, pagado = p.cobrado || 0;
    document.title = `Pedido ${p.codigo} · Decora.te`;
    caja.innerHTML = `
      <p class="segui__cod">Pedido ${esc(p.codigo)}</p>
      <h1 class="segui__t">${cancelado ? 'Este pedido se canceló' : ARRIBA[i]}${p.nombre ? `, <em>${esc(p.nombre)}</em>` : ''}</h1>
      <p class="segui__sub">${cancelado ? 'Si fue un error, escribinos y lo vemos.' : ETAPAS[i].d}${!cancelado && p.entrega && i < 3 ? ` Fecha de entrega: <b>${dia(p.entrega)}</b>.` : ''}</p>

      ${cancelado ? '' : `<ol class="segui__pasos" style="--k:${i}">${ETAPAS.map((e, n) => `
        <li class="${n < i ? 'hecho' : n === i ? 'actual' : ''}"${n === i ? ' aria-current="step"' : ''}><b>${e.t}</b></li>`).join('')}</ol>`}

      <div class="segui__grid">
        <div class="segui__bloque">
          <h2>Lo que pediste</h2>
          <ul class="segui__items">${(p.items || []).map((it) => { const f = seguro(it.foto); return `
            <li>${f ? `<img src="${esc(f)}" alt="" loading="lazy">` : '<span></span>'}
              <div><b>${it.cantidad > 1 ? it.cantidad + ' × ' : ''}${esc(it.nombre)}</b>${(it.detalle || []).length ? `<small>${it.detalle.map(esc).join(' · ')}</small>` : ''}</div></li>`; }).join('')}</ul>
        </div>
        <div class="segui__bloque">
          <h2>Pago</h2>
          ${total != null ? `<dl class="segui__pago"><dt>Total</dt><dd>${money(total)}</dd><dt>Pagado</dt><dd>${money(pagado)}</dd>${total > pagado ? `<dt>Falta</dt><dd class="falta">${money(total - pagado)}</dd>` : ''}</dl>
            ${total <= pagado ? '<p class="segui__ok">Está todo pago.</p>' : ''}`
          : `<p class="segui__nota">Estimado en la web: ${p.total_min === p.total_max ? money(p.total_min) : money(p.total_min) + ' a ' + money(p.total_max)}. Te confirmamos el precio por WhatsApp.</p>`}
          <a class="btn segui__wa" href="${wa(`Hola, les escribo por mi pedido ${p.codigo}.`)}" target="_blank" rel="noopener">Escribinos por WhatsApp</a>
          <p class="segui__nota">Esta página se actualiza sola: volvé cuando quieras.</p>
        </div>
      </div>`;
    requestAnimationFrame(() => caja.classList.add('is-on'));
  }

  function noEsta() {
    caja.innerHTML = `<p class="segui__cod">Seguí tu pedido</p><h1 class="segui__t">No encontramos ese pedido</h1>
      <p class="segui__sub">Revisá que el link esté completo. Si no, escribinos al ${esc(D.whatsappVisible || '')} y te contamos cómo va.</p>
      <a class="btn" href="${wa('Hola, quería saber cómo va mi pedido.')}" target="_blank" rel="noopener">Escribinos por WhatsApp</a>`;
    caja.classList.add('is-on');
  }

  // datos de ejemplo para ver el diseño en la compu (seguimiento.html?c=demo-36)
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const DEMO = {
    41: { estado: 'nuevo', nombre: 'Lucía', entrega: null, precio_final: null, cobrado: 0, total_min: 1450, total_max: 1650, items: [{ nombre: 'Faja a medida', cantidad: 1, detalle: ['Faja asimétrica', 'Leopardo con leopardo claro', 'Hebilla flor', 'Talle 85'], foto: 'https://decorate.com.uy/img/stock/44-sm.jpg' }] },
    36: { estado: 'en_produccion', nombre: 'Valentina', precio_final: 1200, cobrado: 600, total_min: 1200, total_max: 1200, items: [{ nombre: 'Cinto funcional a medida', cantidad: 1, detalle: ['Chocolate', 'Hebilla ovalada', 'Medida 92 cm'], foto: 'https://decorate.com.uy/img/stock/338-sm.jpg' }] },
    33: { estado: 'listo', nombre: 'Camila', precio_final: 550, cobrado: 550, total_min: 550, total_max: 550, items: [{ nombre: 'Estuche de lentes a medida', cantidad: 1, detalle: ['Con tapa', 'Croco verde'], foto: 'https://decorate.com.uy/img/stock/50-sm.jpg' }] },
  };

  async function cargar() {
    if (LOCAL && /^demo-\d+$/.test(c)) {
      const n = +c.slice(5), d = DEMO[n] || DEMO[36];
      return pintar({ codigo: 'DT-' + String(n).padStart(4, '0'), entrega: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10), ...d });
    }
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(c)) return noEsta();
    try {
      const r = await fetch(`${URL_}/rest/v1/rpc/ver_pedido`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ c }) });
      const p = r.ok ? await r.json() : null;
      if (!p || !p.codigo) return noEsta();
      pintar(p);
    } catch (e) {
      caja.innerHTML = '<h1 class="segui__t">No pudimos cargar tu pedido</h1><p class="segui__sub">Revisá la conexión y recargá la página.</p>';
    }
  }
  cargar();
  // al volver a la página, se actualiza
  document.addEventListener('visibilitychange', () => { if (!document.hidden && caja.classList.contains('is-on')) cargar(); });
})();
