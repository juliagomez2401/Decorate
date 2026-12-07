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
    { t: 'Recibido', d: 'Te escribimos por WhatsApp para confirmar los detalles y la seña.' },
    { t: 'En el taller', d: 'Lo estamos haciendo a mano.' },
    { t: 'Listo', d: 'Ya está terminado. Coordinamos por WhatsApp la entrega.' },
    { t: 'Entregado', d: 'Ya es tuyo. Gracias por elegirnos.' },
  ];
  const ARRIBA = ['Recibimos tu pedido', 'Tu pedido está en el taller', 'Tu pedido está listo', 'Tu pedido ya es tuyo'];
  const etapa = (e) => ({ nuevo: 0, confirmado: 1, en_produccion: 1, listo: 2, entregado: 3 }[e] ?? -1);
  const PIEZAS_3D = ['cinto', 'tarjetero', 'porta-lentes', 'portafuego', 'llavero', 'pulsera', 'collar'];
  const LOCAL_ = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const ver3d = (a) => (a && PIEZAS_3D.includes(a.p) && a.st && typeof a.st === 'object'
    ? `${LOCAL_ ? 'arma.html' : '/arma'}?p=${encodeURIComponent(a.p)}&ver=${encodeURIComponent(JSON.stringify(a.st))}` : '');
  const diaCorto = (s) => new Date(String(s).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-UY', { day: 'numeric', month: 'long' });
  const faltanDias = (s) => { const h = new Date(); h.setHours(12, 0, 0, 0); return Math.round((new Date(s + 'T12:00:00') - h) / 864e5); };

  function pintar(p) {
    const i = etapa(p.estado), cancelado = p.estado === 'cancelado';
    const total = p.precio_final != null ? p.precio_final : p.total_max != null ? p.total_max : null, pagado = p.cobrado || 0;
    const falta = total != null ? Math.max(0, total - pagado) : null;
    const fd = p.entrega && i < 3 ? faltanDias(p.entrega) : null;
    const cuando = fd == null ? '' : fd < 0 ? 'Ya tendría que estar: escribinos' : fd === 0 ? 'Es hoy' : fd === 1 ? 'Es mañana' : `Faltan ${fd} días`;
    document.title = `Pedido ${p.codigo} · Decora.te`;
    const items = (p.items || []).map((it) => {
      const v = ver3d(it.armado), f = seguro(it.foto);
      return `<li class="segui__pieza${v ? ' con-3d' : ''}">
        <div class="segui__ver">${v ? `<iframe src="${esc(v)}" title="${esc(it.nombre)} en 3D" loading="lazy"></iframe><span class="segui__giro">Arrastrala para girarla</span>`
          : f ? `<img src="${esc(f)}" alt="" loading="lazy">` : ''}</div>
        <div class="segui__info">
          <h3>${it.cantidad > 1 ? it.cantidad + ' × ' : ''}${esc(it.nombre)}</h3>
          ${(it.detalle || []).length ? `<ul class="segui__det">${it.detalle.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
          ${v ? `<a class="segui__grande" href="${esc(v)}" target="_blank" rel="noopener">Verla en grande</a>` : ''}
        </div></li>`;
    }).join('');
    caja.innerHTML = `
      <p class="segui__cod">Pedido ${esc(p.codigo)}${p.creado ? ` · hecho el ${diaCorto(p.creado)}` : ''}</p>
      <h1 class="segui__t">${cancelado ? 'Este pedido se canceló' : ARRIBA[i]}${p.nombre ? `, <em>${esc(p.nombre)}</em>` : ''}</h1>
      ${cancelado ? '<p class="segui__sub">Si fue un error, escribinos y lo vemos.</p>' : `
      <div class="segui__claves">
        ${p.entrega && i < 3 ? `<div><span>Entrega</span><b>${dia(p.entrega)}</b><small>${cuando}</small></div>` : i === 3 ? `<div><span>Entregado</span><b>Ya lo tenés</b><small>Gracias por elegirnos</small></div>` : `<div><span>Entrega</span><b>A confirmar</b><small>Te avisamos por WhatsApp</small></div>`}
        ${total != null ? `<div><span>Total</span><b>${money(total)}</b><small>${!falta ? 'Está todo pago' : pagado ? `Pagaste ${money(pagado)}` : 'Todavía sin pagar'}</small>${falta && pagado ? `<i class="segui__barra"><i style="width:${Math.min(100, Math.round(pagado / total * 100))}%"></i></i>` : ''}</div>` : ''}
        ${falta ? `<div><span>Falta pagar</span><b>${money(falta)}</b><small>${pagado ? 'El resto, al entregar' : i === 0 ? 'Con la seña arrancamos' : 'Al entregar'}</small></div>` : ''}
      </div>

      <ol class="segui__pasos" style="--k:${i}">${ETAPAS.map((e, n) => `
        <li class="${n < i ? 'hecho' : n === i ? 'actual' : ''}"${n === i ? ' aria-current="step"' : ''}>
          <b>${e.t}</b><span>${n === 0 && p.creado ? `El ${diaCorto(p.creado)}. ` : ''}${n <= i ? e.d : n === 3 && p.entrega ? 'El ' + dia(p.entrega) + '.' : ''}</span></li>`).join('')}</ol>`}

      <div class="segui__bloque">
        <h2>Lo que pediste</h2>
        <ul class="segui__piezas">${items}</ul>
      </div>

      <div class="segui__ayuda">
        <p>${i === 0 ? '¿Querés cambiar algo? Avisanos antes de que entre al taller.' : '¿Alguna duda con tu pedido?'}</p>
        <a class="btn" href="${wa(`Hola, les escribo por mi pedido ${p.codigo}.`)}" target="_blank" rel="noopener">Escribinos por WhatsApp</a>
        <p class="segui__nota">Esta página se actualiza sola: guardala y volvé cuando quieras.</p>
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
    41: { estado: 'nuevo', nombre: 'Lucía', precio_final: null, cobrado: 0, total_min: 1450, total_max: 1650, items: [{ nombre: 'Faja a medida', cantidad: 1, detalle: ['Faja cruzada', 'Cebra adelante y atrás, negro a los costados', 'Unión acordonada', 'Hebilla flor bronce', 'Talle 85'], foto: 'https://decorate.com.uy/img/stock/44-sm.jpg', armado: { p: 'cinto', st: { tipo: 'decorativo', forma: 'cruzada', cuero: 'cebra', combo: 'alternado', union: 'acordonada', cuero2: 'negro', cierre: 'hebilla', hebilla: 'flor-bronce', deco: 'no', talle: '85' } } }] },
    36: { estado: 'en_produccion', nombre: 'Valentina', precio_final: 1200, cobrado: 600, total_min: 1200, total_max: 1200, items: [{ nombre: 'Cinto funcional a medida', cantidad: 1, detalle: ['Cinto funcional', 'Croco chocolate', 'Hebilla ovalada labrada', 'Medida 92 cm'], foto: 'https://decorate.com.uy/img/stock/338-sm.jpg', armado: { p: 'cinto', st: { tipo: 'funcional', cuero: 'croco-chocolate', combo: 'solo', hebilla: 'oval-labrada', deco: 'no', medida: '92' } } }] },
    33: { estado: 'listo', nombre: 'Camila', precio_final: 550, cobrado: 550, total_min: 550, total_max: 550, items: [{ nombre: 'Estuche de lentes a medida', cantidad: 1, detalle: ['Con tapa', 'Croco verde'], foto: 'https://decorate.com.uy/img/stock/50-sm.jpg' }] },
  };

  async function cargar() {
    if (LOCAL && /^demo-\d+$/.test(c)) {
      const n = +c.slice(5), d = DEMO[n] || DEMO[36];
      return pintar({ codigo: 'DT-' + String(n).padStart(4, '0'), creado: new Date(Date.now() - 864e5).toISOString(), entrega: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10), ...d });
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
