/* Decora.te · panel de Julia (admin.html)
   Entra con su mail y contraseña (Supabase Auth). Lo que puede ver y cambiar lo limitan las reglas de la base
   (herramientas/supabase/*.sql): solo una cuenta que esté en la tabla admins lee y cambia pedidos.
   La clave de acá es la "publishable" (pública a propósito). Nunca poner la secret / service_role. */
(function () {
  'use strict';
  const URL_ = 'https://tptuqviwbztmqsymgvgm.supabase.co';
  const KEY = 'sb_publishable_7bzfhpKaQ5iBORWqX96Cfg_HpNDTeok';
  const SES = 'decorate-panel-sesion';
  const AQUI = location.origin + location.pathname;
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

  const $ = (s, c = document) => c.querySelector(s);
  /* En el iPhone el teclado decimal pone coma: se pasa a punto mientras se escribe, así todo el panel la entiende. */
  document.addEventListener('input', (e) => { const t = e.target; if (!t.matches || !t.matches('input[inputmode="decimal"]')) return; const v = t.value.replace(/,/g, '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'); if (v !== t.value) t.value = v; }, true);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => (n == null || n === '' ? '—' : (Number(n) < 0 ? '−$' : '$') + Math.abs(Number(n)).toLocaleString('es-UY'));
  const rango = (a, b) => (a === b ? money(a) : `${money(a)} a ${money(b)}`);
  const codigo = (id) => 'DT-' + String(id).padStart(4, '0');
  const hoy = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const fecha = (s, conHora) => {
    if (!s) return '';
    const d = new Date(s.length === 10 ? s + 'T12:00:00' : s);
    const f = d.toLocaleDateString('es-UY', { day: 'numeric', month: 'short' });
    return conHora ? `${f}, ${d.toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit' })}` : f;
  };

  // links y fotos que vienen de un pedido (los manda el navegador del cliente): solo se usan si son https://
  const seguro = (u) => (/^https:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : '');

  const ESTADOS = [
    { id: 'nuevo', nombre: 'Nuevo' },
    { id: 'confirmado', nombre: 'Confirmado' },
    { id: 'en_produccion', nombre: 'En producción' },
    { id: 'listo', nombre: 'Listo' },
    { id: 'entregado', nombre: 'Entregado' },
    { id: 'cancelado', nombre: 'Cancelado' },
  ];
  const estadoNombre = (id) => (ESTADOS.find((e) => e.id === id) || {}).nombre || id;
  const ORIGENES = ['web', 'whatsapp', 'instagram', 'en persona', 'otro'];
  // lo que contestó el cliente en la web a «¿Cómo nos conociste?» (paso 19)
  const CONOCIO = { anuncio: 'Anuncio', instagram: 'Perfil de IG', google: 'Google', recomendacion: 'Recomendación', 'ya-compre': 'Ya compró', otro: 'Otro' };
  const MEDIOS = [['efectivo', 'Efectivo'], ['transferencia', 'Transferencia'], ['otro', 'Otro']];

  /* ---------------- sesión (Supabase Auth, sin librerías) ---------------- */
  let ses = null;
  try { ses = JSON.parse(localStorage.getItem(SES) || 'null'); } catch (e) { ses = null; }
  const guardar = (s) => {
    ses = s ? { access_token: s.access_token, refresh_token: s.refresh_token, vence: Date.now() + (s.expires_in || 3600) * 1000 - 60000 } : null;
    try { if (ses) localStorage.setItem(SES, JSON.stringify(ses)); else localStorage.removeItem(SES); } catch (e) { /* sin almacenamiento */ }
  };

  async function auth(path, body) {
    const r = await fetch(`${URL_}/auth/v1/${path}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error_description || j.msg || j.message || r.status), { status: r.status, codigo: j.error_code || j.error });
    return j;
  }
  async function token() {
    if (!ses) return null;
    if (Date.now() > ses.vence) {
      try { guardar(await auth('token?grant_type=refresh_token', { refresh_token: ses.refresh_token })); } catch (e) { guardar(null); return null; }
    }
    return ses.access_token;
  }

  // pedidos a la base, con la sesión de Julia
  async function api(path, opt = {}) {
    const t = await token();
    if (!t) { mostrar('entrar'); throw new Error('Se cerró la sesión. Entrá de nuevo.'); }
    const r = await fetch(`${URL_}/rest/v1/${path}`, {
      ...opt, headers: { apikey: KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', ...(opt.headers || {}) },
    });
    if (r.status === 401) { guardar(null); mostrar('entrar'); throw new Error('Se cerró la sesión. Entrá de nuevo.'); }
    const txt = await r.text();
    if (!r.ok) throw new Error(`No se pudo guardar (${r.status}). ${txt.slice(0, 160)}`);
    return txt ? JSON.parse(txt) : null;
  }

  /* ---------------- vistas ---------------- */
  const SECCIONES = ['pedidos', 'historial', 'finanzas', 'ventas', 'materiales', 'tienda', 'precios'];
  function mostrar(v) {
    $$('[data-vista]').forEach((el) => { el.hidden = el.dataset.vista !== v; });
    document.body.dataset.seccion = v;
    const adentro = SECCIONES.includes(v);
    $('.pn-hd [data-salir]').hidden = !(adentro || v === 'sin-permiso');
    $('[data-nav]').hidden = !adentro;
    $$('[data-ir]').forEach((b) => b.setAttribute('aria-current', b.dataset.ir === v ? 'page' : 'false'));
    if (adentro) requestAnimationFrame(moverMarca);
  }
  // la marca del menú se desliza hasta la sección elegida
  function moverMarca() {
    const b = $('[data-ir][aria-current="page"]'), m = $('[data-marca]'); if (!b || !m) return;
    m.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
    m.style.width = b.offsetWidth + 'px'; m.style.height = b.offsetHeight + 'px';
    requestAnimationFrame(() => m.classList.add('is-on'));
  }
  window.addEventListener('resize', moverMarca);
  $('[data-hoy]').textContent = new Date().toLocaleDateString('es-UY', { weekday: 'long', day: 'numeric', month: 'long' });
  // los números de arriba suben de 0 a su valor
  function contar(caja) {
    $$('[data-contar]', caja).forEach((el) => {
      const fin = +el.dataset.contar, din = !!el.dataset.dinero, t0 = performance.now(), dur = 900;
      if (!fin || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const paso = (t) => { const k = Math.min(1, (t - t0) / dur), v = Math.round(fin * (1 - Math.pow(1 - k, 3))); el.textContent = din ? money(v) : v; if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    });
  }
  const cifra = (n, t, s, mod, dinero) => `<div class="pn-cifra${mod ? ' pn-cifra--' + mod : ''}"><span class="pn-cifra__n" data-contar="${n}" data-dinero="${dinero ? 1 : ''}">${dinero ? money(n) : n}</span><span class="pn-cifra__t">${t}${s ? `<span class="pn-cifra__s">${s}</span>` : ''}</span></div>`;
  let avisoT;
  function aviso(txt, error) {
    const a = $('[data-aviso]'); a.textContent = txt; a.classList.toggle('es-error', !!error); a.classList.add('is-on');
    clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('is-on'), error ? 6000 : 2600);
  }
  const errorDe = (e) => {
    const m = String(e.message || e);
    if (/invalid login|invalid_credentials/i.test(m)) return 'El mail o la contraseña no coinciden.';
    if (/rate limit|too many|over_email_send_rate/i.test(m)) return 'Se mandaron demasiados mails seguidos. Esperá una hora y probá de nuevo.';
    if (/not confirmed/i.test(m)) return 'Esta cuenta todavía no está activada: abrí el link del mail de invitación.';
    if (/Failed to fetch|NetworkError/i.test(m)) return 'No hay conexión. Probá de nuevo.';
    return m;
  };

  // entrar
  $('[data-form-entrar]').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target, err = $('[data-err]', f), b = $('button[type=submit]', f);
    err.textContent = ''; b.disabled = true; b.textContent = 'Entrando…';
    try {
      guardar(await auth('token?grant_type=password', { email: f.email.value.trim(), password: f.pass.value }));
      f.pass.value = '';
      await arrancar();
    } catch (e) { err.textContent = errorDe(e); }
    b.disabled = false; b.textContent = 'Entrar';
  });
  // me olvidé: le llega un mail con un link para elegir otra
  $('[data-olvide]').addEventListener('click', async () => {
    const f = $('[data-form-entrar]'), err = $('[data-err]', f), mail = f.email.value.trim();
    if (!mail) { err.textContent = 'Escribí tu mail arriba y tocá de nuevo.'; f.email.focus(); return; }
    try {
      await auth(`recover?redirect_to=${encodeURIComponent(AQUI)}`, { email: mail });
      err.textContent = ''; aviso('Te mandamos un mail con un link para elegir otra contraseña.');
    } catch (e) { err.textContent = errorDe(e); }
  });
  // elegir contraseña
  $('[data-form-clave]').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target, err = $('[data-err]', f);
    if (f.pass.value !== f.pass2.value) { err.textContent = 'Las dos no son iguales.'; return; }
    try {
      const t = await token();
      const r = await fetch(`${URL_}/auth/v1/user`, { method: 'PUT', headers: { apikey: KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ password: f.pass.value }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.msg || j.message || r.status); }
      f.reset(); aviso('Listo, ya tenés tu contraseña.');
      await arrancar();
    } catch (e) { err.textContent = /should be different|same_password/i.test(String(e.message)) ? 'Tiene que ser distinta de la anterior.' : /weak|at least/i.test(String(e.message)) ? 'Es muy corta: usá al menos 8 letras o números.' : errorDe(e); }
  });
  $$('[data-salir]').forEach((b) => b.addEventListener('click', async () => {
    const t = ses && ses.access_token;
    guardar(null);
    if (t) fetch(`${URL_}/auth/v1/logout`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${t}` } }).catch(() => {});
    mostrar('entrar');
  }));


  /* =========================================================
     PEDIDOS
     ========================================================= */
  let pedidos = [], filtro = 'todos', busca = '', buscaH = '', animar = true;

  async function traerPedidos() { const [r] = await Promise.all([api('pedidos?select=*&order=creado.desc&limit=2000'), cargarNombres()]); pedidos = r; pedidos.forEach(completar); return pedidos; }
  // los pedidos de antes del 5/12 no guardaban lo que se eligió en el armador: se rearma desde los renglones del pedido
  const plano = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  function completar(p) { (p.items || []).forEach((i) => { if (!i.armado) { const a = rearmar(i); if (a) i.armado = a; } }); return p; }
  function rearmar(i) {
    const D = window.DT; if (!D || i.tipo === 'stock' || i.tipo === 'manual' || !/faja|cinto/.test(plano(i.nombre))) return null;
    const cu = {}; (D.cueros || []).forEach((c) => { cu[plano(c.name)] = c.id; });
    if (nombresVt) Object.keys(nombresVt).forEach((k) => { if (k.startsWith('cuero:')) cu[plano(nombresVt[k])] = k.slice(6); });
    const por = (lista, txt) => (lista || []).find((x) => plano(x.name) === txt || (x.antes && plano(x.antes) === txt));
    const st = {};
    (i.detalle || []).forEach((l) => {
      const s = plano(l); let m;
      if (s === 'cinto funcional') st.tipo = 'funcional';
      else if ((m = s.match(/^faja(?: (recta|asimetrica|mono|cruzada))?$/))) { st.tipo = 'decorativo'; if (m[1]) st.forma = m[1]; }
      else if ((m = s.match(/^hebilla (.+)$/)) && por(D.hebillas, m[1])) { st.hebilla = por(D.hebillas, m[1]).id; st.cierre = 'hebilla'; }
      else if ((m = s.match(/^union (.+)$/)) && por(D.uniones, m[1])) st.union = por(D.uniones, m[1]).id;
      else if ((m = s.match(/^metal (.+)$/)) && por(D.metales, m[1])) st.metal = por(D.metales, m[1]).id;
      else if ((m = s.match(/^cierra con broches al costado(?: \((.+)\))?/))) { st.cierre = 'broches'; if (m[1] && por(D.metales, m[1])) st.metalCierre = por(D.metales, m[1]).id; }
      else if ((m = s.match(/^talle (\d+)/))) st.talle = m[1];
      else if (/^talle a confirmar/.test(s)) st.talle = 'nose';
      else if ((m = s.match(/^medida (\d+)/))) st.medida = m[1];
      else if (/^medida a confirmar/.test(s)) st.medida = 'nose';
      else if ((m = (D.deco || []).find((x) => x.id !== 'no' && s.startsWith(plano(x.name))))) {
        st.deco = m.id;
        if (m.id === 'flecos') { if (/izquierda/.test(s)) st.lado = 'izquierda'; if (/derecha/.test(s)) st.lado = 'derecha'; if (/22 cm$/.test(s)) st.tramo = 'largo'; else if (/12 cm$/.test(s)) st.tramo = 'corto'; }
      }
      else if ((m = s.match(/^(.+?) adelante y atras, (.+) a los costados$/)) && cu[m[1]] && cu[m[2]]) Object.assign(st, { cuero: cu[m[1]], cuero2: cu[m[2]], combo: 'alternado' });
      else if ((m = s.match(/^(.+?) adelante, (.+) en el resto$/)) && cu[m[1]] && cu[m[2]]) Object.assign(st, { cuero: cu[m[1]], cuero2: cu[m[2]], combo: 'costados' });
      else if ((m = s.match(/^(.+?) alternado con (.+)$/)) && cu[m[1]] && cu[m[2]]) Object.assign(st, { cuero: cu[m[1]], cuero2: cu[m[2]], combo: 'alternado' });
      else if ((m = s.match(/^(.+?) con (.+)$/)) && cu[m[1]] && cu[m[2]]) Object.assign(st, { cuero: cu[m[1]], cuero2: cu[m[2]], combo: 'costados' });
      else if (cu[s] && !st.cuero) Object.assign(st, { cuero: cu[s], combo: 'solo' });
    });
    if (!st.tipo || !st.cuero) return null;
    if (!st.deco) st.deco = 'no';
    if (st.tipo === 'decorativo' && !st.cierre) st.cierre = 'hebilla';
    return { p: 'cinto', st, rearmado: true };
  }

  // lo que pidió, dicho claro para el taller: cada cosa con su nombre (solo los cintos del armador; lo demás, con sus renglones)
  const FORMA_N = { recta: 'recta', asimetrica: 'asimétrica', mono: 'moño', cruzada: 'cruzada' };
  function descripcion(i, p) {
    const a = i.armado, st = a && a.st, D = window.DT;
    if (!a || a.p !== 'cinto' || !st || !D) return null;
    const nm = (l, id) => ((l || []).find((x) => x.id === id) || {}).name || lindo(id), N = nombreCu;
    const R = [['Qué es', st.tipo === 'decorativo' ? 'Faja' + (st.forma ? ' ' + FORMA_N[st.forma] : '') : 'Cinto funcional']];
    if (st.cuero) R.push(['Cuero', !st.cuero2 ? `${N(st.cuero)}, todo del mismo color` : st.combo === 'alternado' ? `${N(st.cuero)} y ${N(st.cuero2).toLowerCase()}, alternados` : `${N(st.cuero)} y ${N(st.cuero2).toLowerCase()}`]);
    if (st.cuero2 && st.union && st.union !== 'ninguna') { const u = (D.uniones || []).find((x) => x.id === st.union); R.push(['Unión de los cueros', u ? `${u.name}: ${u.desc.replace(/^Los cueros se unen /, 'se unen ').replace(/\.$/, '').replace(/^./, (l) => l.toLowerCase())}` : lindo(st.union)]); }
    if (st.cierre === 'broches') R.push(['Cierre', 'Sin hebilla: cierra al costado con tres broches' + (st.metalCierre ? ` (${nm(D.metales, st.metalCierre).toLowerCase()})` : '')]);
    else if (st.hebilla) R.push(['Hebilla', nm(D.hebillas, st.hebilla), `img/hebilla-${st.hebilla}.png`]);
    R.push(['Decoración', !st.deco || st.deco === 'no' ? 'Ninguna' : st.deco === 'flecos'
      ? `Flecos de cuero de 40 cm${st.lado ? `, del lado ${st.lado} de quien la usa` : ''}${st.tramo ? `; ocupan ${st.tramo === 'largo' ? 22 : 12} cm desde donde se juntan los cueros` : ''}`
      : nm(D.deco, st.deco)]);
    if (st.metal) R.push(['Color del metal', `${nm(D.metales, st.metal)} (remaches y tachas)`]);
    if (st.tipo === 'funcional') R.push(['Medida', p && p.medida_ok ? `${p.medida_ok} (confirmada)` : st.medida === 'nose' || !st.medida ? 'No la sabe: hay que pedírsela' : `${st.medida} cm, de donde se engancha la hebilla al agujero que usa`]);
    else R.push(['Talle', p && p.medida_ok ? `${p.medida_ok} (confirmado)` : st.talle === 'nose' || !st.talle ? 'No lo sabe: hay que pedírselo' : `${st.talle} (cintura de ${Number(st.talle) + 15} cm)`]);
    return R;
  }
  const descHtml = (R) => `<dl class="pn-desc">${R.map(([t, v, img]) => `<div><dt>${esc(t)}</dt><dd>${img ? `<img src="${esc(img)}" alt="" onerror="this.remove()">` : ''}<span>${esc(v)}</span></dd></div>`).join('')}</dl>`;
  async function cargar() { await traerPedidos(); pintar(); }

  // pagos de un pedido (seña, resto…). Los de antes del paso 12 tienen un solo monto "cobrado"
  const pagosDe = (p) => (Array.isArray(p.pagos) && p.pagos.length ? p.pagos
    : p.cobrado > 0 ? [{ monto: p.cobrado, fecha: p.cobrado_el || String(p.creado).slice(0, 10), medio: p.cobro_medio || 'otro' }] : []);
  const cobradoDe = (p) => pagosDe(p).reduce((s, x) => s + (Number(x.monto) || 0), 0);
  const MEDIO = { efectivo: 'Efectivo', transferencia: 'Transferencia', otro: 'Otro' };
  // todo lo que entró: un renglón por pago
  const entradas = () => pedidos.filter((p) => p.estado !== 'cancelado').flatMap((p) => pagosDe(p).map((x) => ({ ...x, monto: Number(x.monto) || 0, p })));

  // lo que falta saber antes de hacerlo: la medida (si eligió «No sé»), el teléfono, el precio o la fecha
  function faltan(p) {
    const f = [];
    if (!p.medida_ok) (p.items || []).forEach((i) => {
      const st = (i.armado && i.armado.st) || {}, det = (i.detalle || []).join(' ');
      if (st.medida === 'nose' || /medida a confirmar/i.test(det)) f.push('la medida');
      else if (st.talle === 'nose' || /talle a confirmar/i.test(det)) f.push('el talle');
    });
    if (!p.telefono) f.push('el teléfono');
    if (activo(p) && p.estado !== 'nuevo') { if (precioFijo(p) == null) f.push('el precio'); if (!p.entrega) f.push('la fecha'); }
    return [...new Set(f)];
  }
  const pideMedida = (p) => faltan(p).some((x) => x === 'la medida' || x === 'el talle');
  const lista = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : a[0] || '');

  const activo = (p) => !['entregado', 'cancelado'].includes(p.estado);
  // el precio de un pedido: el acordado o, si todavía no se tocó, el que vio el cliente en la web (el más alto)
  const precioFijo = (p) => p.precio_final ?? p.total_max ?? null;
  const total = (p) => money(precioFijo(p));
  const debe = (p) => p.estado !== 'cancelado' && precioFijo(p) != null && cobradoDe(p) < precioFijo(p);
  const enSemana = (p) => p.entrega && p.entrega <= new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  // "hoy", "ayer" o la fecha
  const cuando = (s) => {
    if (!s) return '';
    const d = new Date(s), h = new Date(); h.setHours(0, 0, 0, 0);
    const dias = Math.round((h - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    return dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : fecha(s);
  };
  const diaEntrega = (s) => new Date(s + 'T12:00:00').toLocaleDateString('es-UY', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');

  const SIGUIENTE = { nuevo: 'en_produccion', confirmado: 'listo', en_produccion: 'listo', listo: 'entregado' };
  // las etapas como las ve el cliente en su seguimiento
  const ETAPAS = [['nuevo', 'Por confirmar', 'Recibido'], ['en_produccion', 'En el taller', 'En el taller'], ['listo', 'Para entregar', 'Listo para retirar'], ['entregado', 'Entregado', 'Entregado']];
  const etapa = (e) => ({ nuevo: 0, confirmado: 1, en_produccion: 1, listo: 2, entregado: 3 }[e] ?? -1);
  const diasHasta = (s) => Math.round((new Date(s + 'T12:00:00') - new Date(hoy() + 'T12:00:00')) / 864e5);
  const fotoPedido = (p) => (p.items || []).map((i) => seguro(i.foto)).find(Boolean);
  const quePidio = (p) => (p.items || []).map((i) => (i.cantidad > 1 ? i.cantidad + ' × ' : '') + i.nombre).join(' · ');
  const porEntrega = (a, b) => (a.entrega || '9999').localeCompare(b.entrega || '9999') || String(b.creado).localeCompare(String(a.creado));
  function chipEntrega(p) {
    if (!p.entrega) return '';
    const d = diasHasta(p.entrega);
    const txt = d < 0 ? 'Atrasado · ' + diaEntrega(p.entrega) : d === 0 ? 'Entrega hoy' : d === 1 ? 'Entrega mañana' : 'Entrega ' + diaEntrega(p.entrega);
    return `<span class="pn-chip${d <= 1 ? ' pn-chip--urge' : ''}">${txt}</span>`;
  }

  // cada pedido en curso es una fila: quién, qué, cuándo, en qué etapa, si pagó y cuánto
  const ESTADO_FILA = { nuevo: ['Por confirmar', 'nuevo'], confirmado: ['En el taller', 'taller'], en_produccion: ['En el taller', 'taller'], listo: ['Para entregar', 'listo'] };
  const MOVER = { nuevo: 'Pasar al taller', confirmado: 'Ya está listo', en_produccion: 'Ya está listo', listo: 'Entregado' };
  function entregaFila(p) {
    if (!p.entrega) return '<span class="pn-fila__sin">Sin fecha</span>';
    const d = diasHasta(p.entrega);
    return `<span class="${d <= 1 ? 'es-urge' : ''}">${d < 0 ? 'Atrasado · ' + diaEntrega(p.entrega) : d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : diaEntrega(p.entrega)}</span>`;
  }
  function filaPed(p, i) {
    const foto = fotoPedido(p), fl = faltan(p), [est, mod] = ESTADO_FILA[p.estado] || [estadoNombre(p.estado), ''];
    const precio = precioFijo(p), cob = cobradoDe(p);
    const cobro = !precio ? '<span class="pn-fila__sin">Sin precio</span>'
      : cob >= precio ? '<span class="es-ok">Cobrado</span>' : `<span class="es-debe">${cob ? 'Falta' : 'Debe'} ${money(precio - cob)}</span>`;
    return `<div class="pn-fila${p.estado === 'nuevo' ? ' es-nuevo' : ''}" style="--i:${i}" data-abrir="${p.id}">
      <span class="pn-fila__img">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">` : ''}</span>
      <span class="pn-fila__quien"><button type="button" class="pn-fila__n" data-abrir="${p.id}">${esc(p.nombre)}</button><small>${codigo(p.id)} · ${cuando(p.creado)}${p.origen !== 'web' ? ' · ' + esc(p.origen) : ''}</small></span>
      <span class="pn-fila__que">${esc(quePidio(p))}${fl.length ? `<em>Falta ${esc(lista(fl))}</em>` : ''}</span>
      <span class="pn-fila__ent">${entregaFila(p)}</span>
      <span class="pn-fila__est"><span class="pn-est pn-est--${mod}">${est}</span></span>
      <span class="pn-fila__cob">${cobro}</span>
      <span class="pn-fila__tot">${total(p)}</span>
      <span class="pn-fila__acc">${MOVER[p.estado] ? `<button class="pn-btn pn-btn--borde pn-btn--chico" type="button" data-mover="${p.id}">${MOVER[p.estado]}</button>` : ''}</span>
    </div>`;
  }

  // cinto de dos cueros: qué cuero va en cada parte (el cinto estirado, visto de frente)
  const nombreCu = (id) => { const c = cueros.find((x) => x.id === id); return c ? c.nombre : nombreCuero(id); };
  function mapaCueros(it) {
    const st = (it.armado && it.armado.st) || {}, pz = it.armado && it.armado.p, c = st.cuero, c2 = st.cuero2, c3 = st.cuero3;
    const otros = (Array.isArray(st.cueros) ? st.cueros : []).filter((x) => x && typeof x === 'string');
    if (!(c && typeof c === 'string') && !otros.length) return null;
    const N = nombreCu, heb = st.cierre === 'broches' ? '' : ', donde va la hebilla';
    let zonas = null, filas = [], frase;
    if (pz === 'cinto' && c) {
      if (c2 && st.combo === 'alternado') { zonas = [['Atrás', c, 1], ['Costado', c2, 1.3], ['Adelante', c, 1.6, 1], ['Costado', c2, 1.3], ['Atrás', c, 1]]; frase = `${N(c)}: adelante${heb}, y atrás. ${N(c2)}: los dos costados.`; }
      else if (c2 && st.combo === 'detalle' && c3) { zonas = [['Costado y atrás', c2, 1.8], ['Adelante', c, 1.6, 1], ['Detalle', c3, 0.9], ['Costado y atrás', c2, 1.6]]; frase = `${N(c)}: adelante${heb}. ${N(c3)}: el detalle al lado. ${N(c2)}: los costados y atrás.`; }
      else if (c2) { zonas = [['Costado y atrás', c2, 2], ['Adelante', c, 1.6, 1], ['Costado y atrás', c2, 2]]; frase = `${N(c)}: adelante${heb}. ${N(c2)}: los costados y atrás.`; }
      else { filas = [['Todo el cinto, un solo color', c]]; frase = `Todo en ${N(c)}, un solo color.`; }
    } else {
      const L = { tarjetero: ['Atrás y adelante', 'El del medio'], 'porta-lentes': ['Arriba', 'Abajo del corte en diagonal'], pulsera: ['La pulsera', 'El tiento'], collar: ['El collar', 'El tiento'], llavero: ['El llavero', 'El tiento'] }[pz] || ['Principal', 'Segundo cuero'];
      if (c) filas.push([c2 ? L[0] : 'Toda la pieza', c]);
      if (c2) filas.push([L[1], c2]);
      otros.forEach((x, i) => filas.push([otros.length > 1 ? `Cuero ${i + 1}` : 'Cuero', x]));
      frase = filas.map(([l, x]) => `${l}: ${N(x)}`).join('. ') + '.';
    }
    const sw = (x) => `<i style="background-image:url(img/cuero-${esc(x)}-sm.jpg)"></i>`;
    return { frase, html: `<div class="pn-mapa">
      <p class="pn-mapa__t">${zonas && zonas.length > 1 ? 'Dónde va cada color' : 'Color'}</p>
      ${zonas ? `<div class="pn-mapa__tira">${zonas.map(([n, x, w, fr]) => `<span class="pn-mapa__z${fr ? ' es-frente' : ''}" style="flex:${w}">${sw(x)}<small>${n}</small><b>${esc(N(x))}</b></span>`).join('')}</div>
      ${zonas.length > 1 ? `<p class="pn-mapa__f">${esc(frase)}</p>` : ''}`
      : `<ul class="pn-mapa__filas">${filas.map(([l, x]) => `<li>${sw(x)}<span>${esc(l)}</span><b>${esc(N(x))}</b></li>`).join('')}</ul>`}
    </div>` };
  }

  function filaHist(p) {
    const foto = fotoPedido(p);
    return `<button class="pn-fila-h" type="button" data-abrir="${p.id}">
      <span class="pn-fila-h__img">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">` : ''}</span>
      <span class="pn-fila-h__cod">${codigo(p.id)}</span>
      <span class="pn-fila-h__txt"><b>${esc(p.nombre)}</b><span>${codigo(p.id)} · ${esc(quePidio(p))}</span></span>
      <span class="pn-fila-h__que">${esc(quePidio(p))}</span>
      <span class="pn-fila-h__fecha">${fecha(p.estado === 'entregado' && p.entrega ? p.entrega : p.creado)}</span>
      <span class="pn-fila-h__der">${total(p)}<small class="${p.estado === 'cancelado' ? 'es-cancelado' : ''}">${etapa(p.estado) >= 0 ? ETAPAS[etapa(p.estado)][1] : estadoNombre(p.estado)}</small></span>
    </button>`;
  }

  let pedFiltro = 'curso';
  const FILTROS = [['curso', 'En curso', () => true], ['nuevo', 'Por confirmar', (p) => p.estado === 'nuevo'],
    ['taller', 'En el taller', (p) => ['confirmado', 'en_produccion'].includes(p.estado)], ['listo', 'Para entregar', (p) => p.estado === 'listo']];
  function pintar() {
    const act = pedidos.filter(activo);
    $('[data-nav-nuevos]').textContent = act.filter((p) => p.estado === 'nuevo').length || '';
    const q = busca.toLowerCase().replace(/\s+/g, '');
    const coincide = (p) => !q || `${codigo(p.id)}${p.nombre}${p.telefono}`.toLowerCase().replace(/\s+/g, '').includes(q);
    $('[data-ped-filtro]').innerHTML = FILTROS.map(([id, n, f]) => `<button type="button" role="tab" aria-selected="${pedFiltro === id}" data-filtro="${id}">${n}<small>${act.filter(f).length}</small></button>`).join('');
    const f = (FILTROS.find((x) => x[0] === pedFiltro) || FILTROS[0])[2];
    const ps = act.filter((p) => f(p) && coincide(p)).sort((a, b) => etapa(a.estado) - etapa(b.estado) || porEntrega(a, b));
    $('[data-tablero]').innerHTML = ps.length
      ? `<div class="pn-fila pn-fila--cab" aria-hidden="true"><span></span><span>Cliente</span><span>Pedido</span><span>Entrega</span><span>Etapa</span><span>Cobro</span><span>Total</span><span></span></div>${ps.map(filaPed).join('')}`
      : `<p class="pn-vacio">${q ? 'Nada con esa búsqueda.' : pedFiltro === 'curso' ? 'No hay pedidos en curso. Cuando entre uno, aparece acá.' : 'No hay pedidos en esta etapa.'}</p>`;
    pintarHist();
    pintarAgenda(act.filter(coincide), q);
  }
  $('[data-ped-filtro]').addEventListener('click', (e) => { const b = e.target.closest('[data-filtro]'); if (b) { pedFiltro = b.dataset.filtro; pintar(); } });

  /* ---- historial: todos los pedidos ---- */
  function pintarHist() {
    const q = buscaH.toLowerCase().replace(/\s+/g, '');
    const coincide = (p) => !q || `${codigo(p.id)}${p.nombre}${p.telefono}${quePidio(p)}`.toLowerCase().replace(/\s+/g, '').includes(q);
    const grupos = { todos: pedidos, curso: pedidos.filter(activo), entregados: pedidos.filter((p) => p.estado === 'entregado'), cancelados: pedidos.filter((p) => p.estado === 'cancelado') };
    $('[data-tabs]').innerHTML = [['todos', 'Todos'], ['curso', 'En curso'], ['entregados', 'Entregados'], ['cancelados', 'Cancelados']]
      .map(([id, n]) => `<button type="button" role="tab" aria-selected="${filtro === id}" data-tab="${id}">${n}<small>${grupos[id].length}</small></button>`).join('');
    const base = (grupos[filtro] || pedidos).filter(coincide);
    $('[data-historial]').innerHTML = base.length ? base.slice(0, 300).map(filaHist).join('') : `<p class="pn-vacio">${q ? 'No encontramos ese pedido.' : pedidos.length ? 'Nada acá todavía.' : 'Todavía no entró ningún pedido.'}</p>`;
  }

  /* ---- por día de entrega: los próximos 14 días, desde hoy ---- */
  let pedVista = 'tablero';
  function pintarAgenda(act, q) {
    const caja = $('[data-agenda]'); if (pedVista !== 'semana') return;
    const h = hoy(), d0 = new Date(h + 'T12:00:00');
    const dias = Array.from({ length: 14 }, (_, i) => { const d = new Date(d0); d.setDate(d.getDate() + i); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); });
    const ETQ = { nuevo: 'Por confirmar', confirmado: 'En el taller', en_produccion: 'En el taller', listo: 'Listo' };
    const mini = (p) => `<button class="pn-ag-p pn-ag-p--${p.estado === 'listo' ? 'listo' : p.estado === 'nuevo' ? 'nuevo' : 'taller'}" type="button" data-abrir="${p.id}">
        <b>${esc(p.nombre)}</b><span>${esc(quePidio(p))}</span><small>${codigo(p.id)} · ${ETQ[p.estado] || estadoNombre(p.estado)}${faltan(p).length ? ' · <em>falta ' + esc(lista(faltan(p))) + '</em>' : ''}</small></button>`;
    const atras = act.filter((p) => p.entrega && p.entrega < h && p.estado !== 'entregado').sort(porEntrega);
    const sin = act.filter((p) => !p.entrega && p.estado !== 'nuevo');
    const lejos = act.filter((p) => p.entrega && p.entrega > dias[13]).sort(porEntrega);
    const semana = (desde) => `<div class="pn-ag-sem">${dias.slice(desde, desde + 7).map((d) => {
      const ps = act.filter((p) => p.entrega === d), dt = new Date(d + 'T12:00:00');
      return `<div class="pn-ag-dia${d === h ? ' es-hoy' : ''}${d < h ? ' es-pasado' : ''}${ps.length ? '' : ' es-vacio'}">
        <div class="pn-ag-dia__t"><span>${dt.toLocaleDateString('es-UY', { weekday: 'short' }).replace('.', '')}</span><b>${dt.getDate()}</b>${d === h ? '<i>Hoy</i>' : ''}${ps.length > 1 ? `<small>${ps.length} pedidos</small>` : ''}</div>
        <div class="pn-ag-dia__l">${ps.map(mini).join('')}</div>
      </div>`;
    }).join('')}</div>${dias.slice(desde, desde + 7).some((d) => act.some((p) => p.entrega === d)) ? '' : '<p class="pn-ag-nada">No hay entregas para esos días.</p>'}`;
    const grupo = (t, ps, mod) => (ps.length ? `<div class="pn-ag-grupo${mod ? ' pn-ag-grupo--' + mod : ''}"><h3>${t} <small>${ps.length}</small></h3><div class="pn-ag-grupo__l">${ps.map(mini).join('')}</div></div>` : '');
    caja.innerHTML = grupo('Atrasados', atras, 'atras')
      + `<h3 class="pn-ag-h">Los próximos 7 días</h3>${semana(0)}<h3 class="pn-ag-h">Los 7 siguientes</h3>${semana(7)}`
      + grupo('Más adelante', lejos) + grupo('En el taller sin fecha de entrega', sin, 'sin')
      + (q && !act.length ? '<p class="pn-vacio">Nada con esa búsqueda.</p>' : '');
  }
  $('[data-ped-vistas]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ped-vista]'); if (!b) return;
    pedVista = b.dataset.pedVista;
    $$('[data-ped-vista]').forEach((x) => x.setAttribute('aria-selected', x === b));
    $('[data-tablero]').hidden = pedVista !== 'tablero'; $('[data-agenda]').hidden = pedVista !== 'semana';
    pintar();
  });

  $('[data-tabs]').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { filtro = b.dataset.tab; pintarHist(); } });
  $('[data-buscar-h]').addEventListener('input', (e) => { buscaH = e.target.value; pintarHist(); });
  $('[data-vista="historial"]').addEventListener('click', (e) => { const b = e.target.closest('[data-abrir]'); if (b) abrir(+b.dataset.abrir); });
  $('[data-ir-hist]').addEventListener('click', () => ir('historial'));
  $('[data-buscar]').addEventListener('input', (e) => { busca = e.target.value; pintar(); });
  $('[data-vista="pedidos"]').addEventListener('click', (e) => {
    const m = e.target.closest('[data-mover]');
    if (m) { const p = pedidos.find((x) => x.id === +m.dataset.mover); if (p) moverA(p, SIGUIENTE[p.estado]); return; }
    const b = e.target.closest('[data-abrir]'); if (b) abrir(+b.dataset.abrir);
  });
  $('[data-nuevo]').addEventListener('click', () => nuevo());

  // cambiar de etapa: lo ve el cliente en su seguimiento
  async function moverA(p, estado, datos = {}) {
    if (!estado) return false;
    if (['en_produccion', 'listo', 'entregado'].includes(estado) && !((datos.cobrado ?? cobradoDe(p)) > 0)
      && !confirm('Este pedido todavía no figura cobrado. ¿Lo pasás igual a «' + (ETAPAS[etapa(estado)] || [])[1] + '»?')) return false;
    try {
      const antes = p.estado;
      const [r] = await api(`pedidos?id=eq.${p.id}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ...datos, estado }) });
      Object.assign(p, r); completar(p); pintar();
      // el stock: al pasar al taller se descuenta lo que lleva; si vuelve atrás o se cancela, se devuelve
      const extra = etapa(estado) >= 1 && etapa(antes) < 1 ? await descontar(p) : etapa(estado) < 1 ? await devolver(p) : '';
      aviso(`${codigo(p.id)}: ${(ETAPAS[etapa(estado)] || [, estadoNombre(estado)])[1]}.${p.seguimiento ? ' Ya lo ve en su seguimiento.' : ''}${extra}`, /No se pudieron/.test(extra));
      return true;
    } catch (e) { aviso(errorDe(e), true); return false; }
  }

  /* ---------------- hoja (detalle) ---------------- */
  const hoja = $('[data-hoja]'), cuerpo = $('[data-hoja-cuerpo]');
  let cierreT, quieto = false;   // quieto: se vuelve a pintar la misma hoja sin animar (al guardar)
  function abrirHoja(html, ancha) { clearTimeout(cierreT); hoja.classList.toggle('pn-hoja--ancha', !!ancha); cuerpo.classList.toggle('quieto', quieto); quieto = false; hoja.classList.remove('is-saliendo'); cuerpo.innerHTML = html; sinGuardar = false; hoja.hidden = false; document.body.classList.add('sin-scroll'); if (!cuerpo.classList.contains('quieto')) hoja.querySelector('.pn-hoja__in').scrollTop = 0; }
  function cerrarHoja() {
    if (hoja.hidden) return;
    hoja.classList.add('is-saliendo'); document.body.classList.remove('sin-scroll');
    cierreT = setTimeout(() => { hoja.hidden = true; hoja.classList.remove('is-saliendo'); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280);
  }
  // lo que se está cargando (pedido o gasto nuevo) no se pierde por tocar afuera sin querer
  let sinGuardar = false;
  const cuidar = (e) => { if (e.target.closest('[data-form-nuevo], [data-form-gasto]')) sinGuardar = true; };
  cuerpo.addEventListener('input', cuidar); cuerpo.addEventListener('change', cuidar);
  function quiereCerrar(desdeAfuera) {
    const cargando = !!cuerpo.querySelector('[data-form-nuevo], [data-form-gasto]');
    if (!sinGuardar && !(desdeAfuera && cargando)) { cerrarHoja(); return; }
    if (desdeAfuera) { const i = hoja.querySelector('.pn-hoja__in'); i.classList.remove('pn-sacude'); void i.offsetWidth; i.classList.add('pn-sacude'); aviso(sinGuardar ? 'Para salir sin guardar, tocá la cruz.' : 'Para cerrar, tocá la cruz.'); return; }
    if (confirm('¿Salís sin guardar? Se pierde lo que cargaste.')) cerrarHoja();
  }
  $$('[data-cerrar]', hoja).forEach((b) => b.addEventListener('click', () => quiereCerrar(b.classList.contains('pn-hoja__velo'))));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !hoja.hidden) quiereCerrar(false); });

  // teléfono de Uruguay a WhatsApp: 091 961 489 → 59891961489
  const waNum = (t) => { let d = String(t || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = '598' + d.slice(1); else if (d.length === 8 && d.startsWith('9')) d = '598' + d; return d; };

  // la pieza que armó el cliente, en 3D: el armador en modo «ver» con su combinación (solo piezas que existen)
  const PIEZAS_3D = ['cinto', 'tarjetero', 'porta-lentes', 'portafuego', 'llavero', 'pulsera', 'collar'];
  const ver3d = (a) => (a && PIEZAS_3D.includes(a.p) && a.st && typeof a.st === 'object'
    ? `${LOCAL ? 'arma.html' : '/arma'}?p=${encodeURIComponent(a.p)}&ver=${encodeURIComponent(JSON.stringify(a.st))}` : '');
  // pedidos de antes del 5/12 (solo tienen la descripción): el armador busca la combinación que da esa descripción
  const PIEZA_NOMBRE = { 'tarjetero a medida': 'tarjetero', 'estuche de lentes a medida': 'porta-lentes', 'portafuego a medida': 'portafuego', 'llavero a medida': 'llavero', 'pulsera a medida': 'pulsera', 'collar a medida': 'collar' };
  const verDesde = (i) => { const pz = !i.armado && i.tipo !== 'stock' && i.tipo !== 'manual' && PIEZA_NOMBRE[String(i.nombre || '').trim().toLowerCase()];
    return pz && (i.detalle || []).length ? `${LOCAL ? 'arma.html' : '/arma'}?p=${pz}&desde=${encodeURIComponent(JSON.stringify(i.detalle))}` : ''; };
  // link para que el cliente siga su pedido (sale de la columna "seguimiento" del pedido)
  const linkSegui = (p) => (p.seguimiento ? `${LOCAL ? location.origin : 'https://decorate.com.uy'}/seguimiento${LOCAL ? '.html' : ''}?c=${encodeURIComponent(p.seguimiento)}` : '');

  const diaLargo = (s) => new Date(s + 'T12:00:00').toLocaleDateString('es-UY', { weekday: 'long', day: 'numeric', month: 'long' });
  // la hoja del pedido: arriba quién es y en qué etapa; lo principal, lo que pidió (con el 3D y dónde va cada cuero);
  // al costado, lo justo para manejarlo: precio, entrega, pagos y notas
  function abrir(id) {
    const p = pedidos.find((x) => x.id === id); if (!p) return;
    pedAbierto = p.id;
    const segui = linkSegui(p), idx = etapa(p.estado), fl = faltan(p);
    const pg = pagosDe(p).map((x) => ({ ...x }));
    const tieneMedida = p.medida_ok || (p.items || []).some((i) => { const st = (i.armado && i.armado.st) || {}; return st.medida === 'nose' || st.talle === 'nose' || /(medida|talle) a confirmar/i.test((i.detalle || []).join(' ')); });
    const TIPO_IT = { stock: 'Pieza de la tienda', manual: 'Cargado a mano' };
    const items = (p.items || []).map((i, k) => ({ ...i, k, foto: seguro(i.foto), link: seguro(i.link), ver: ver3d(i.armado) || verDesde(i), mapa: mapaCueros(i), dsc: descripcion(i, p) })).map((i) => `
      <li class="pn-pz${i.ver ? ' pn-pz--3d' : ' pn-pz--foto'}">
        <div class="pn-pz__ver">
          ${i.ver ? `<iframe src="${esc(i.ver)}" data-ver-k="${i.k}"${i.armado ? '' : ` data-desde-k="${i.k}"`} title="${esc(i.nombre)} en 3D" loading="lazy"></iframe><span class="pn-item__giro">Arrastrá para girarlo</span><a class="pn-item__grande" href="${esc(i.ver)}" target="_blank" rel="noopener">Ver en 3D grande</a>`
            : i.foto ? `<a href="${esc(i.foto)}" target="_blank" rel="noopener"><img src="${esc(i.foto)}" alt="${esc(i.nombre)}"></a>` : ''}
        </div>
        <div class="pn-pz__info">
          <p class="pn-pz__tipo">${TIPO_IT[i.tipo] || 'A medida'}${i.link ? ` · <a href="${esc(i.link)}" target="_blank" rel="noopener">ver en la web</a>` : ''}</p>
          <h3 class="pn-pz__n">${i.cantidad > 1 ? i.cantidad + ' × ' : ''}${esc(i.nombre)}</h3>
          ${i.dsc ? descHtml(i.dsc) : (i.detalle || []).length ? `<ul class="pn-pz__det">${i.detalle.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
          ${i.mapa && !(i.dsc && !/costado/.test(i.mapa.frase)) ? i.mapa.html : ''}
          <div class="pn-pz__acc" data-cambio="${i.k}">${i.dsc && window.DT ? `<button class="pn-link" type="button" data-cambiar="${i.k}">Se usó otro cuero u otra hebilla</button>` : ''}<button class="pn-link" type="button" data-armar="${i.k}">${i.ver ? 'Rearmarlo en 3D' : 'Armarlo en 3D'}</button></div>
        </div>
      </li>`).join('');
    abrirHoja(`<div class="pn-ped">
      <div class="pn-ped__cab">
        <p class="pn-hoja__cod">${codigo(p.id)} · entró ${fecha(p.creado, true)}${p.origen !== 'web' ? ` · por <select class="pn-origen" data-origen aria-label="Por dónde llegó">${ORIGENES.filter((o) => o !== 'web').map((o) => `<option value="${o}" ${p.origen === o ? 'selected' : ''}>${o}</option>`).join('')}</select>` : ''}${CONOCIO[p.conocio] ? ' · nos conoció por: ' + CONOCIO[p.conocio] : ''}</p>
        <h2 id="hoja-t">${esc(p.nombre)}</h2>
        <p class="pn-ped__datos"><span>${p.telefono ? esc(p.telefono) : 'Sin teléfono'}</span>${p.email ? `<span><a class="pn-link" href="mailto:${esc(p.email)}">${esc(p.email)}</a></span>` : ''}<span>Paga con ${esc(p.pago)}</span>${p.recibe === 'envio' ? `<span>Envío a domicilio ($${p.envio || 200}): ${esc(p.entrega_lugar || 'sin dirección')}</span>` : p.recibe === 'retiro' ? `<span>Retira gratis en ${esc(p.entrega_lugar || '—')}</span>` : ''}${segui ? `<span><a class="pn-link" href="${esc(segui)}" target="_blank" rel="noopener">Su seguimiento</a> · <button class="pn-link" type="button" data-copiar="${esc(segui)}">copiar el link</button></span>` : ''}</p>
        <div class="pn-etapas${p.estado === 'cancelado' ? ' es-cancelado' : ''}" data-estados>${ETAPAS.map(([id, n], i) => `<button type="button" data-estado="${id}" class="${i < idx ? 'hecho' : ''}${i === idx ? ' actual' : ''}" aria-pressed="${i === idx}">${n}</button>`).join('')}</div>
        ${p.estado === 'cancelado' ? '<p class="pn-cancelado">Este pedido está cancelado. Tocá una etapa para reactivarlo.</p>' : ''}
        ${fl.length && p.estado !== 'cancelado' ? `<p class="pn-falta"><b>Falta ${esc(lista(fl))}.</b>${pideMedida(p) ? ' Cuando lo tengas, anotalo en «Medida confirmada».' : ''}</p>` : ''}
      </div>
      <div class="pn-ped__cuerpo">
        <section class="pn-ped__pidio">
          <div class="pn-bloque__fila"><h3 class="pn-bloque__t">Lo que pidió</h3><button class="pn-link" type="button" data-taller>Hoja para el taller</button></div>
          <ul class="pn-pzs">${items}</ul>
          ${p.comentarios ? `<p class="pn-coment pn-coment--ped"><b>Comentario del cliente</b>${esc(p.comentarios)}</p>` : ''}
          <details class="pn-ped__mat"${etapa(p.estado) >= 1 ? ' open' : ''}><summary>Qué se usó</summary><div data-ped-mat><p class="pn-ayuda">Cargando…</p></div></details>
        </section>
        <form class="pn-ped__gestion" data-form-pedido>
          <div class="pn-campos">
            <label>Precio <input type="number" name="precio_final" min="0" step="1" inputmode="numeric" value="${precioFijo(p) ?? ''}"></label>
            <label>Pedido el <input type="date" name="hecho" max="${hoy()}" value="${diaDe(p.creado)}"></label>
            <label>Entrega <input type="date" name="entrega" value="${p.entrega || ''}"></label>
            ${tieneMedida && 'medida_ok' in p ? `<label class="pn-ancho">Medida confirmada <input name="medida_ok" maxlength="60" value="${esc(p.medida_ok || '')}" placeholder="Ej.: 92 cm, o talle 85"></label>` : ''}
          </div>
          <div class="pn-ped__pagos">
            <h3 class="pn-bloque__t">Pagos</h3>
            <div class="pn-cobro__estado" data-cobro-estado></div>
            <ul class="pn-pagos" data-pagos></ul>
            <button class="pn-link pn-pago-otro" type="button" data-pago-otro hidden>Anotar otro pago</button>
            <div class="pn-pago-nuevo" data-pago-nuevo>
              <label>Nuevo pago ($) <input type="number" name="pago_monto" min="0" step="1" inputmode="numeric"></label>
              <label>Cómo <select name="pago_medio">${MEDIOS.map(([v, n]) => `<option value="${v}" ${(p.pago === 'efectivo' ? 'efectivo' : 'transferencia') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
              <label>Cuándo <input type="date" name="pago_fecha" value="${hoy()}"></label>
              <button class="pn-btn pn-btn--borde pn-btn--chico" type="button" data-pago-mas>Anotar pago</button>
            </div>
          </div>
          <div class="pn-pie">
            <button class="pn-btn" type="submit">Guardar</button>
            <div class="pn-pie__links">
              ${p.estado !== 'cancelado' ? '<button class="pn-link" type="button" data-cancelar>Cancelar pedido</button>' : ''}
              <button class="pn-link pn-link--peligro" type="button" data-borrar>Borrar</button>
            </div>
          </div>
        </form>
      </div>
    </div>`, true);

    const f = $('[data-form-pedido]', cuerpo);
    // los pagos anotados y cuánto falta, al día con lo que se escribe
    let verPago = false;
    const estadoCobro = () => {
      const precio = num(f.precio_final.value), cob = pg.reduce((s, x) => s + (Number(x.monto) || 0), 0), caja = $('[data-cobro-estado]', cuerpo);
      // ya cobrado: lo de anotar un pago nuevo queda guardado detrás de un link
      const tapar = !!precio && cob >= precio && !verPago;
      $('[data-pago-nuevo]', cuerpo).hidden = tapar; $('[data-pago-otro]', cuerpo).hidden = !tapar;
      $('[data-pagos]', cuerpo).innerHTML = pg.map((x, i) => `<li><span class="pn-pagos__n">${pg.length > 1 && i === 0 ? 'Seña' : pg.length > 1 && i === pg.length - 1 && precio && cob >= precio ? 'Resto' : 'Pago'}</span><span>${fecha(x.fecha)} · ${MEDIO[x.medio] || esc(x.medio || '')}</span><b>${money(x.monto)}</b><button type="button" class="pn-mat__x" data-pago-quitar="${i}" aria-label="Quitar pago">×</button></li>`).join('');
      if (!precio) { caja.innerHTML = `<span>${cob ? `Pagado ${money(cob)}. ` : ''}Poné el precio para ver cuánto falta.</span>`; return; }
      const falta = precio - cob;
      caja.innerHTML = falta > 0
        ? `<span class="es-alerta">${cob ? `Pagó ${money(cob)} · falta ${money(falta)}` : `Falta cobrar ${money(falta)}`}</span><button class="pn-link" type="button" data-cobrar-todo>Pagó ${cob ? 'el resto' : 'todo'}, hoy</button>`
        : `<span class="es-ok">Cobrado${cob > precio ? ` (${money(cob - precio)} de más)` : ''}</span>`;
    };
    estadoCobro(); f.addEventListener('input', (e) => { if (!e.target.name.startsWith('pago_')) estadoCobro(); });
    const anotar = async (monto) => {
      if (!(monto > 0)) { aviso('Escribí cuánto pagó.', true); f.pago_monto.focus(); return; }
      pg.push({ monto, fecha: f.pago_fecha.value || hoy(), medio: f.pago_medio.value });
      await guardarPedido(p, datosDe(f, p, pg), 'Pago anotado.');
    };
    cuerpo.onclick = async (e) => {
      const cp = e.target.closest('[data-copiar]');
      if (cp) { const t = cp.dataset.copiar; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => aviso('Link copiado.'), () => prompt('Copialo:', t)); return; }
      if (e.target.closest('[data-taller]')) { imprimirTaller(p); return; }
      const ar = e.target.closest('[data-armar]');
      if (ar) { elegirArmar(p, +ar.dataset.armar); return; }
      const pz = e.target.closest('[data-armar-pieza]');
      if (pz) { abrirArmador(p, +pz.dataset.k, pz.dataset.armarPieza); return; }
      const cb = e.target.closest('[data-cambiar]');
      if (cb) { formCambio(p, +cb.dataset.cambiar); return; }
      const q = e.target.closest('[data-pago-quitar]');
      if (q) { if (!confirm('¿Borrar este pago?')) return; pg.splice(+q.dataset.pagoQuitar, 1); await guardarPedido(p, datosDe(f, p, pg), 'Pago borrado.'); return; }
      if (e.target.closest('[data-pago-otro]')) { verPago = true; estadoCobro(); f.pago_monto.focus(); return; }
      if (e.target.closest('[data-pago-mas]')) { await anotar(num(f.pago_monto.value)); return; }
      if (!e.target.closest('[data-cobrar-todo]')) return;
      const precio = num(f.precio_final.value) || precioFijo(p);
      if (!precio) { aviso('Primero poné el precio.', true); f.precio_final.focus(); return; }
      f.precio_final.value = precio; f.pago_fecha.value = hoy();
      await anotar(precio - pg.reduce((s, x) => s + (Number(x.monto) || 0), 0));
    };
    f.addEventListener('submit', async (ev) => { ev.preventDefault(); await guardarPedido(p, datosDe(f, p, pg)); });
    // por dónde llegó: se puede corregir en cualquier momento, aunque ya esté entregado
    const so = $('[data-origen]', cuerpo);
    if (so) so.addEventListener('change', async () => {
      try { await api(`pedidos?id=eq.${p.id}`, { method: 'PATCH', body: JSON.stringify({ origen: so.value }) }); p.origen = so.value; aviso(`Guardado: llegó por ${so.value}.`); pintar(); }
      catch (err) { so.value = p.origen; aviso(errorDe(err), true); }
    });
    $('[data-estados]', cuerpo).addEventListener('click', async (e) => {
      const b = e.target.closest('[data-estado]'); if (!b || (b.dataset.estado === p.estado) || (p.estado !== 'cancelado' && etapa(b.dataset.estado) === etapa(p.estado))) return;
      // se cobra antes de producir: moverA avisa si no hay ningún pago
      if (await moverA(p, b.dataset.estado, datosDe(f, p, pg))) abrir(p.id);
    });
    pintarMatPedido(p);
    portadas(p);
    const cancelar = $('[data-cancelar]', cuerpo);
    if (cancelar) cancelar.addEventListener('click', async () => { if (confirm('¿Cancelar este pedido?')) await guardarPedido(p, { ...datosDe(f, p, pg), estado: 'cancelado' }); });
    $('[data-borrar]', cuerpo).addEventListener('click', async () => {
      if (!confirm(`¿Borrar el pedido ${codigo(p.id)} de ${p.nombre}? No se puede deshacer. Si no se hace, mejor cancelalo.`)) return;
      try {
        await devolver(p);
        await api(`stock?pedido_id=eq.${p.id}&estado=eq.reservada`, { method: 'PATCH', body: JSON.stringify({ estado: 'disponible', pedido_id: null }) });
        await api(`pedidos?id=eq.${p.id}`, { method: 'DELETE' }); pedidos = pedidos.filter((x) => x.id !== p.id); cerrarHoja(); pintar(); aviso('Pedido borrado. Si tenía piezas de la tienda, volvieron a la venta.');
      }
      catch (e) { aviso(errorDe(e), true); }
    });
  }

  // hoja para el taller: limpia, para imprimir o guardar en PDF desde el celular
  function imprimirTaller(p) {
    const caja = $('[data-imprimir]');
    caja.innerHTML = `<div class="pt">
      <div class="pt__cab"><span>Decora.te · Hoja de taller</span><span>Impresa el ${fecha(hoy())}</span></div>
      <h1>${codigo(p.id)} · ${esc(p.nombre)}</h1>
      <p class="pt__meta">${[p.entrega ? 'Entrega: <b>' + esc(diaLargo(p.entrega)) + '</b>' : 'Sin fecha de entrega', p.telefono ? 'Tel. ' + esc(p.telefono) : '', p.medida_ok ? 'Medida confirmada: <b>' + esc(p.medida_ok) + '</b>' : ''].filter(Boolean).join(' · ')}</p>
      ${(p.items || []).map((i) => `<div class="pt__item">
        ${seguro(i.foto) ? `<img src="${esc(seguro(i.foto))}" alt="">` : '<span class="pt__sinfoto"></span>'}
        <div><h2>${i.cantidad > 1 ? i.cantidad + ' × ' : ''}${esc(i.nombre)}</h2>${descripcion(i, p) ? `<dl class="pt__desc">${descripcion(i, p).map(([t, v]) => `<dt>${esc(t)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : (i.detalle || []).length ? `<ul>${i.detalle.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}${mapaCueros(i) ? `<p class="pt__mapa"><b>Dónde va cada cuero.</b> ${esc(mapaCueros(i).frase)}</p>` : ''}</div>
      </div>`).join('')}
      ${p.comentarios ? `<div class="pt__nota"><b>Comentario del cliente</b>${esc(p.comentarios)}</div>` : ''}
      ${p.notas ? `<div class="pt__nota"><b>Notas</b>${esc(p.notas)}</div>` : ''}
      <div class="pt__tildes">${['Cuero cortado', 'Cosido', 'Herrajes y hebilla', 'Terminado y revisado'].map((t) => `<span><i></i>${t}</span>`).join('')}</div>
    </div>`;
    const imgs = $$('img', caja).map((im) => (im.complete ? null : new Promise((ok) => { im.onload = im.onerror = ok; }))).filter(Boolean);
    Promise.race([Promise.all(imgs), new Promise((ok) => setTimeout(ok, 2500))]).then(() => window.print());
  }

  const diaDe = (t) => (t ? new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Montevideo' }) : '');
  const num = (v) => (v === '' || v == null ? null : Math.round(Number(v)));
  // lo del formulario del pedido. "cobrado" es la suma de los pagos (es lo que ve el cliente en su seguimiento)
  function datosDe(f, p, pg) {
    const ult = pg[pg.length - 1], suma = pg.reduce((s, x) => s + (Number(x.monto) || 0), 0);
    const d = {
      precio_final: num(f.precio_final.value), entrega: f.entrega.value || null,
      cobrado: suma || null, cobrado_el: ult ? ult.fecha : null, cobro_medio: ult ? ult.medio : null,
    };
    if (f.hecho && f.hecho.value && f.hecho.value !== diaDe(p.creado)) d.creado = f.hecho.value + 'T12:00:00-03:00';
    if ('pagos' in p) d.pagos = pg;                     // sin el paso 12 todavía: solo el total
    if (f.medida_ok) d.medida_ok = f.medida_ok.value.trim() || null;
    if (f.notas) d.notas = f.notas.value.trim() || null;
    return d;
  }

  // cuando al final se hace con otro cuero u otra hebilla: se corrige en el pedido (lo ve el taller y el cliente en su seguimiento)
  function formCambio(p, k) {
    const D = window.DT, it = p.items[k], st = it.armado.st, caja = $(`[data-cambio="${k}"]`, cuerpo);
    const opts = (l, v, vacio) => (vacio ? `<option value="">${vacio}</option>` : '') + l.map((x) => `<option value="${esc(x.id)}" ${x.id === v ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    const conHeb = st.cierre !== 'broches';
    caja.innerHTML = `<div class="pn-cambio">
      <label>${st.combo === 'alternado' ? 'Adelante y atrás' : 'Adelante, donde va la hebilla'} <select name="c1">${opts(D.cueros, st.cuero)}</select></label>
      <label>${st.combo === 'alternado' ? 'Los costados' : 'Los costados y atrás'} <select name="c2">${opts(D.cueros, st.cuero2, 'El mismo: un solo color')}</select></label>
      ${conHeb ? `<label>Hebilla <select name="heb">${opts(D.hebillas, st.hebilla)}</select></label>` : ''}
      <div class="pn-cambio__pie"><button class="pn-btn pn-btn--chico" type="button" data-cambio-ok>Guardar el cambio</button><button class="pn-link" type="button" data-cambio-no>Cancelar</button></div>
    </div>`;
    $('[data-cambio-no]', caja).onclick = () => abrir(p.id);
    $('[data-cambio-ok]', caja).onclick = async () => {
      const c1 = $('[name=c1]', caja).value, c2v = $('[name=c2]', caja).value, c2 = c2v && c2v !== c1 ? c2v : null, heb = conHeb ? $('[name=heb]', caja).value : st.hebilla;
      const nombre = (l, id) => ((l || []).find((x) => x.id === id) || {}).name || lindo(id);
      const viejos = [st.cuero, st.cuero2].filter(Boolean).map((id) => plano(nombre(D.cueros, id)));
      const nst = { ...st, cuero: c1, hebilla: heb };
      if (c2) { nst.cuero2 = c2; if (!st.cuero2) nst.combo = 'costados'; } else { delete nst.cuero2; nst.combo = 'solo'; }
      const lineaCu = c2 ? (nst.combo === 'alternado' ? `${nombre(D.cueros, c1)} adelante y atrás, ${nombre(D.cueros, c2).toLowerCase()} a los costados` : `${nombre(D.cueros, c1)} adelante, ${nombre(D.cueros, c2).toLowerCase()} en el resto`) : nombre(D.cueros, c1);
      // el renglón que ve el cliente: el de los cueros y el de la hebilla, reescritos
      const det = (it.detalle || []).slice();
      const iCu = det.findIndex((l) => viejos.some((v) => plano(l).startsWith(v)));
      if (iCu > -1) det[iCu] = lineaCu; else det.splice(1, 0, lineaCu);
      if (conHeb && heb) { const iH = det.findIndex((l) => /^hebilla /i.test(l)); const lH = 'Hebilla ' + nombre(D.hebillas, heb).toLowerCase(); if (iH > -1) det[iH] = lH; else det.push(lH); }
      const nuevos = sinRearmar(p.items).map((x, j) => (j === k ? { ...x, detalle: det, armado: { p: 'cinto', st: nst, cambiado: hoy() } } : x));
      await guardarItems(p, nuevos, 'Cambio guardado.');
    };
  }
  // la portada del pedido: si la pieza se armó o se cambió en el panel, la foto se saca del 3D
  // (el armador, en el recuadro del pedido, la saca y la sube; acá se guarda en el pedido)
  let fotosPend = [], pedAbierto = null;
  const fotoVieja = (i) => i.armado && PIEZAS_3D.includes(i.armado.p) && !i.armado.foto_ok && (!seguro(i.foto) || i.armado.cambiado || i.armado.desde_panel);
  function portadas(p) {
    (p.items || []).forEach((i, k) => {
      if (!fotoVieja(i)) return;
      const fr = $(`iframe[data-ver-k="${k}"]`, cuerpo); if (!fr) return;
      fotosPend = fotosPend.filter((x) => !(x.id === p.id && x.k === k)).concat([{ id: p.id, k, fr }]);
    });
  }
  window.addEventListener('message', async (e) => {
    const d = e.data; if (e.origin !== location.origin || !d) return;
    // el 3D del pedido avisa que está listo: se le pide la foto
    if (d.tipo === 'decorate-ver-listo') { const x = fotosPend.find((y) => y.fr.contentWindow === e.source); if (x && !x.pedida) { x.pedida = true; e.source.postMessage({ tipo: 'decorate-foto', k: x.k }, location.origin); } return; }
    // el armador reconstruyó una pieza vieja: se guarda en el pedido; si no pudo, queda la foto
    if (d.tipo === 'decorate-reconstruido') {
      const fr = [...cuerpo.querySelectorAll('iframe[data-desde-k]')].find((f) => f.contentWindow === e.source); if (!fr) return;
      const k = +fr.dataset.desdeK, id = pedAbierto, p = pedidos.find((y) => y.id === id); if (!p || !p.items[k] || p.items[k].armado) return;
      const pz = PIEZA_NOMBRE[String(p.items[k].nombre || '').trim().toLowerCase()];
      if (!d.st || typeof d.st !== 'object' || !pz) { const foto = seguro(p.items[k].foto); fr.parentElement.innerHTML = foto ? `<a href="${esc(foto)}" target="_blank" rel="noopener"><img src="${esc(foto)}" alt=""></a>` : ''; return; }
      const nuevos = sinRearmar(p.items).map((it, j) => (j === k ? { ...it, armado: { p: pz, st: d.st, reconstruido: hoy() } } : it));
      try { const [r] = await api(`pedidos?id=eq.${p.id}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ items: nuevos }) }); Object.assign(p, r); completar(p); }
      catch (er) { /* se vuelve a intentar la próxima vez */ }
      return;
    }
    if (d.tipo !== 'decorate-foto-lista') return;
    const x = fotosPend.find((y) => y.pedida && y.fr.contentWindow === e.source && y.k === d.k); if (!x) return;
    fotosPend = fotosPend.filter((y) => y !== x);
    const url = seguro(d.url); if (!url || !url.startsWith(URL_ + '/storage/v1/object/public/pedidos/')) return;
    const p = pedidos.find((y) => y.id === x.id); if (!p || !p.items[x.k] || !fotoVieja(p.items[x.k])) return;
    const nuevos = sinRearmar(p.items).map((it, j) => (j === x.k ? { ...it, foto: url, armado: { ...p.items[x.k].armado, rearmado: undefined, foto_ok: true } } : it));
    try { const [r] = await api(`pedidos?id=eq.${p.id}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ items: nuevos }) }); Object.assign(p, r); completar(p); pintar(); }
    catch (er) { /* queda para la próxima vez que se abra */ }
  });

  // guardar las piezas de un pedido; si ya se descontaron los materiales, se rehace con lo nuevo
  async function guardarItems(p, nuevos, txt) {
    const yaDesc = etapa(p.estado) >= 1 && p.estado !== 'cancelado';
    if (yaDesc) await devolver(p);
    await guardarPedido(p, { items: nuevos }, txt + (p.seguimiento ? ' Ya lo ve en su seguimiento.' : ''));
    if (yaDesc) { const x = await descontar(p); if (x) aviso(txt + x.replace('Se descontaron', 'Se volvieron a descontar'), /No se pudieron/.test(x)); }
  }
  const sinRearmar = (items) => items.map((x) => { const y = { ...x }; if (y.armado && y.armado.rearmado) delete y.armado; return y; });

  // armar en 3D una pieza que llegó por otro lado (WhatsApp, Instagram, en persona): se abre el armador
  // en otra pestaña y, al terminar, la pieza vuelve a este pedido con su 3D y su descripción
  const PIEZAS_N = [['cinto', 'Cinto o faja'], ['tarjetero', 'Tarjetero'], ['porta-lentes', 'Estuche de lentes'], ['portafuego', 'Portafuego'], ['llavero', 'Llavero'], ['pulsera', 'Pulsera'], ['collar', 'Collar']];
  let armando = null;
  function elegirArmar(p, k) {
    const it = p.items[k], a = it.armado;
    if (a && PIEZAS_3D.includes(a.p)) { abrirArmador(p, k, a.p, a.st); return; }
    $(`[data-cambio="${k}"]`, cuerpo).innerHTML = `<div class="pn-cambio"><p class="pn-cambio__t">¿Qué pieza es?</p>
      <div class="pn-cambio__piezas">${PIEZAS_N.map(([id, n]) => `<button class="pn-btn pn-btn--borde pn-btn--chico" type="button" data-armar-pieza="${id}" data-k="${k}">${n}</button>`).join('')}</div>
      <div class="pn-cambio__pie"><button class="pn-link" type="button" data-cambio-no>Cancelar</button></div></div>`;
    $('[data-cambio-no]', cuerpo).onclick = () => abrir(p.id);
  }
  function abrirArmador(p, k, pieza, st) {
    armando = { id: p.id, k };
    const url = `${LOCAL ? 'arma.html' : '/arma'}?p=${encodeURIComponent(pieza)}&panel=1${st ? '&st=' + encodeURIComponent(JSON.stringify(st)) : ''}`;
    const w = window.open(url, '_blank');
    if (!w) { armando = null; aviso('El navegador no dejó abrir la pestaña del armador. Permití las ventanas emergentes para este sitio.', true); return; }
    aviso('Armalo en la otra pestaña y tocá «Usar en el pedido» al final.');
  }
  window.addEventListener('message', async (e) => {
    const d = e.data;
    if (e.origin !== location.origin || !armando || !d || d.tipo !== 'decorate-armado' || !PIEZAS_3D.includes(d.p) || !d.st || typeof d.st !== 'object') return;
    if (armando.form) { const fn = armando.form; armando = null; sinGuardar = true; fn(d); return; }   // una pieza del pedido que se está cargando
    const { id, k } = armando; armando = null;
    const p = pedidos.find((x) => x.id === id); if (!p || !p.items[k]) return;
    const detalle = (Array.isArray(d.detalle) ? d.detalle : []).filter((x) => typeof x === 'string').slice(0, 30).map((x) => x.slice(0, 200));
    const nuevos = sinRearmar(p.items).map((x, j) => (j === k ? { ...x, detalle, armado: { p: d.p, st: d.st, desde_panel: hoy() } } : x));
    await guardarItems(p, nuevos, 'Pieza armada en 3D.');
  });

  async function guardarPedido(p, datos, txt = 'Guardado.') {
    try {
      const [r] = await api(`pedidos?id=eq.${p.id}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(datos) });
      const caja = $('.pn-hoja__in', hoja), sc = caja.scrollTop;
      const extra = datos.estado === 'cancelado' ? await devolver(p) : '';
      Object.assign(p, r); completar(p); pintar(); quieto = true; abrir(p.id); caja.scrollTop = sc; aviso(txt + extra);
    } catch (e) { aviso(errorDe(e), true); }
  }

  /* ---------------- cargar un pedido a mano (los que llegan por WhatsApp, Instagram o en persona) ---------------- */
  const masDias = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  // elegir una pieza de la tienda: primero la categoría, después la pieza con su foto y su precio. "ya": las únicas que ya están en el pedido
  const TALLES_PZ = { cintos: ['75', '80', '85', '90', '95', '100', '105', '110', '115', '120'], pulseras: ['XS', 'S', 'M', 'L', 'XL', 'Regulable'] };   // los mismos que en la web
  const pideTalle = (x) => x.cat === 'pulseras' || (x.cat === 'cintos' && !unicaDe(x));
  function elegirDeTienda(ya, alElegir) {
    const hay = stock.filter((x) => x.estado === 'disponible' && !ya.includes(x.id));
    const cats = CATS.map(([id, n]) => [id, n, hay.filter((x) => x.cat === id)]).filter((c) => c[2].length);
    const foto = (x) => { const f = x.portada || (x.fotos || [])[0]; return `<i class="pn-cosa__f"${f ? ` style="background-image:url('${esc(fotoUrl(f))}')"` : ''}></i>`; };
    const item = (x) => `<button type="button" class="pn-pick__i" data-pk-pieza="${esc(x.id)}">${foto(x)}<b>${esc(x.name)}</b><small>${esc(String(x.id).toUpperCase())} · ${precioPieza(x)}</small></button>`;
    const z = document.createElement('div'); z.className = 'pn-pick'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'Elegí la pieza de la tienda');
    const cruz = '<button type="button" class="pn-pick__x" data-pk-cerrar aria-label="Cerrar">×</button>';
    z.innerHTML = `<div class="pn-pick__in"><div class="pn-pick__cab"><button type="button" class="pn-link" data-pk-volver hidden>Volver</button><h3 data-pk-t>¿Qué pieza de la tienda?</h3>${cruz}</div>
      <input class="pn-buscar pn-pick__buscar" type="search" placeholder="Buscar por nombre o código" data-pk-buscar aria-label="Buscar pieza"><div data-pk-cuerpo></div></div>`;
    const caja = $('[data-pk-cuerpo]', z), busca = $('[data-pk-buscar]', z);
    const mostrar = (cat) => {
      const c = cats.find((x) => x[0] === cat), q = plano(busca.value);
      $('[data-pk-volver]', z).hidden = !c; $('[data-pk-t]', z).textContent = c ? c[1] : '¿Qué pieza de la tienda?';
      const l = (c ? c[2] : hay).filter((x) => !q || plano(x.name + ' ' + x.id).includes(q));
      caja.innerHTML = !c && !q && cats.length ? `<div class="pn-pick__grupos">${cats.map(([id, n, xs]) => `<button type="button" class="pn-pick__g" data-pk-grupo="${id}">${foto(xs[0])}<span><b>${n}</b><small>${xs.length} ${xs.length === 1 ? 'pieza' : 'piezas'}</small></span></button>`).join('')}</div>`
        : l.length ? `<div class="pn-pick__items">${l.map(item).join('')}</div>` : '<p class="pn-vacio pn-vacio--chico">No hay piezas a la venta con ese nombre.</p>';
    };
    let cat = ''; mostrar(cat);
    const cerrar = () => { z.remove(); document.removeEventListener('keydown', tecla, true); };
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } };
    z.addEventListener('click', (e) => {
      if (e.target === z || e.target.closest('[data-pk-cerrar]')) { cerrar(); return; }
      if (e.target.closest('[data-pk-volver]')) { cat = ''; busca.value = ''; mostrar(cat); return; }
      const g = e.target.closest('[data-pk-grupo]'); if (g) { cat = g.dataset.pkGrupo; mostrar(cat); return; }
      const b = e.target.closest('[data-pk-pieza]'); if (b) { cerrar(); alElegir(stock.find((x) => x.id === b.dataset.pkPieza)); }
    });
    busca.addEventListener('input', () => mostrar(cat));
    document.addEventListener('keydown', tecla, true); document.body.appendChild(z);
  }
  // como la guarda la web al pedirla
  function itemDeTienda(x, talle) {
    const f = x.portada || (x.fotos || [])[0], u = f ? fotoUrl(f) : '';
    return { tipo: 'stock', id: x.id, nombre: x.name, cantidad: 1, min: x.min, max: x.max,
      detalle: [...(unicaDe(x) ? ['Pieza única'] : []), 'Código ' + String(x.id).toUpperCase(), ...(pideTalle(x) ? [talle ? 'Talle ' + talle : 'Talle a confirmar por WhatsApp'] : x.talle ? ['Talle ' + x.talle] : [])],
      foto: u ? (/^https?:/.test(u) ? u : 'https://decorate.com.uy/' + u) : null, link: 'https://decorate.com.uy/producto?id=' + encodeURIComponent(x.id) };
  }
  function nuevo() {
    abrirHoja(`
      <p class="pn-hoja__cod">Pedido nuevo</p>
      <h2 id="hoja-t">Cargar un pedido</h2>
      <p class="pn-hoja__sub">Para los que te llegan por WhatsApp, Instagram o en persona: así queda todo en un solo lugar.</p>
      <form data-form-nuevo>
        <div class="pn-bloque">
          <div class="pn-campos">
            <label class="pn-ancho">Nombre <input name="nombre" required maxlength="80"></label>
            <label>Teléfono <input name="telefono" inputmode="tel" maxlength="30" placeholder="09…"></label>
            <label>Mail (si lo tenés) <input name="email" type="email" maxlength="120" autocapitalize="off"></label>
            <label>Por dónde llegó <select name="origen">${ORIGENES.filter((o) => o !== 'web').map((o) => `<option value="${o}">${o[0].toUpperCase() + o.slice(1)}</option>`).join('')}</select></label>
          </div>
        </div>
        <div class="pn-bloque">
          <h3 class="pn-bloque__t">Qué pidió</h3>
          <div class="pn-np-lista" data-np-lista></div>
          <button class="pn-link" type="button" data-np-mas>Agregar otra pieza</button>
        </div>
        <div class="pn-bloque">
          <div class="pn-campos">
            <label>Precio acordado <input type="number" name="precio" min="0" step="1" inputmode="numeric" required></label>
            <label>Va a pagar con <select name="pago"><option value="transferencia">Transferencia</option><option value="efectivo">Efectivo</option></select></label>
            <label>Fecha del pedido <input type="date" name="hecho" required value="${hoy()}" max="${hoy()}"></label>
            <label>Fecha de entrega <input type="date" name="entrega" value="${masDias(hoy(), 3)}"></label>
            <label class="pn-ancho">Notas <textarea name="notas" rows="2"></textarea></label>
          </div>
        </div>
        <div class="pn-pie"><button class="pn-btn" type="submit">Guardar pedido</button></div>
      </form>`);
    // cada pieza: se elige cuál es y se arma en 3D (como en la web), o se escribe si es otra cosa
    const NOMBRE_PZ = { cinto: 'Cinto a medida', tarjetero: 'Tarjetero a medida', 'porta-lentes': 'Estuche de lentes a medida', portafuego: 'Portafuego a medida', llavero: 'Llavero a medida', pulsera: 'Pulsera a medida', collar: 'Collar a medida' };
    const filas = [{ pieza: 'cinto', nombre: '', armado: null }];
    const lista = $('[data-np-lista]', cuerpo), fN = $('[data-form-nuevo]', cuerpo);
    let entregaTocada = false; fN.entrega.addEventListener('input', () => { entregaTocada = true; });
    fN.hecho.addEventListener('change', () => { if (!entregaTocada && fN.hecho.value) fN.entrega.value = masDias(fN.hecho.value, 3); });
    let precioTocado = false;
    fN.precio.addEventListener('input', () => { precioTocado = true; });
    const pintarNp = () => {
      lista.innerHTML = filas.map((x, i) => `<div class="pn-np" data-np="${i}">
        <label class="pn-np__pz">Pieza <select data-np-pieza>${PIEZAS_N.map(([id, n]) => `<option value="${id}" ${x.pieza === id ? 'selected' : ''}>${n}</option>`).join('')}<option value="tienda" ${x.pieza === 'tienda' ? 'selected' : ''}>Una pieza de la tienda</option><option value="otra" ${x.pieza === 'otra' ? 'selected' : ''}>Otra cosa</option></select></label>
        ${x.pieza === 'tienda' ? `<div class="pn-np__tienda"><button type="button" class="pn-elegir" data-np-tienda>${x.st ? `<i class="pn-cosa__f" style="background-image:url('${esc(fotoUrl(x.st.portada || (x.st.fotos || [])[0]))}')"></i><span>${esc(x.st.name)} · ${precioPieza(x.st)}</span><small>Cambiar</small>` : '<span class="es-vacio">Elegí la pieza</span>'}</button>
            ${x.st && pideTalle(x.st) ? `<label>Talle <select data-np-talle><option value="">A confirmar</option>${TALLES_PZ[x.st.cat].map((t) => `<option ${x.talle === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}</div>`
          : x.pieza === 'otra' ? `<label class="pn-np__n">Qué es <input data-np-nombre maxlength="120" value="${esc(x.nombre)}" placeholder="Ej.: arreglo de un cinto"></label>`
          : x.armado ? `<div class="pn-np__ok"><b>Armado en 3D</b><span>${esc((x.armado.detalle || []).slice(0, 3).join(' · '))}</span><button class="pn-link" type="button" data-np-armar>Cambiar</button></div>`
          : `<div class="pn-np__ok"><button class="pn-btn pn-btn--borde pn-btn--chico" type="button" data-np-armar>Armar en 3D</button><span>Se abre el armador; al terminar vuelve acá.</span></div>`}
        ${filas.length > 1 ? '<button type="button" class="pn-mat__x" data-np-quitar aria-label="Quitar pieza">×</button>' : ''}
      </div>`).join('');
    };
    pintarNp();
    // el precio se completa con lo que suman las piezas, salvo que ya lo hayan escrito
    const sumarNp = () => { if (precioTocado) return; const t = filas.reduce((a, y) => a + (y.st ? Number(y.st.min) || 0 : (y.armado && y.armado.min) || 0), 0); fN.precio.value = t || ''; };
    const abrirTienda = async (x) => {
      try { await cargarStock(); } catch (e) { aviso(errorDe(e), true); return; }
      if (!fN.isConnected) return;
      elegirDeTienda(filas.filter((y) => y !== x && y.st && unicaDe(y.st)).map((y) => y.st.id), (st) => { x.st = st; x.talle = ''; sinGuardar = true; pintarNp(); sumarNp(); });
    };
    lista.addEventListener('input', (e) => { const r = e.target.closest('[data-np]'); if (r && e.target.matches('[data-np-nombre]')) filas[+r.dataset.np].nombre = e.target.value; });
    lista.addEventListener('change', (e) => { const r = e.target.closest('[data-np]'); if (r && e.target.matches('[data-np-pieza]')) { const x = filas[+r.dataset.np]; if (x.pieza !== e.target.value) { x.pieza = e.target.value; x.armado = null; x.st = null; x.talle = ''; } pintarNp(); sumarNp(); if (x.pieza === 'tienda') abrirTienda(x); }
      else if (r && e.target.matches('[data-np-talle]')) filas[+r.dataset.np].talle = e.target.value; });
    lista.addEventListener('click', (e) => {
      const r = e.target.closest('[data-np]'); if (!r) return; const i = +r.dataset.np, x = filas[i];
      if (e.target.closest('[data-np-quitar]')) { filas.splice(i, 1); pintarNp(); sumarNp(); return; }
      if (e.target.closest('[data-np-tienda]')) { abrirTienda(x); return; }
      if (!e.target.closest('[data-np-armar]')) return;
      const url = `${LOCAL ? 'arma.html' : '/arma'}?p=${encodeURIComponent(x.pieza)}&panel=1${x.armado ? '&st=' + encodeURIComponent(JSON.stringify(x.armado.st)) : ''}`;
      armando = { form: (d) => {
        if (d.p !== x.pieza) return;
        x.armado = { st: d.st, detalle: (Array.isArray(d.detalle) ? d.detalle : []).filter((t) => typeof t === 'string').slice(0, 30).map((t) => t.slice(0, 200)), min: Number(d.min) || 0 };
        pintarNp();
        sumarNp();
        aviso('Pieza armada. Seguí con el pedido.');
      } };
      if (!window.open(url, '_blank')) { armando = null; aviso('El navegador no dejó abrir la pestaña del armador. Permití las ventanas emergentes para este sitio.', true); return; }
      aviso('Armalo en la otra pestaña y tocá «Usar en el pedido» al final.');
    });
    $('[data-np-mas]', cuerpo).addEventListener('click', () => { filas.push({ pieza: 'cinto', nombre: '', armado: null }); pintarNp(); });
    fN.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target, precio = num(f.precio.value);
      if (filas.some((x) => x.pieza === 'tienda' && !x.st)) { aviso('Elegí la pieza de la tienda.', true); $$('[data-np-tienda]', lista).find((b) => $('.es-vacio', b)).focus(); return; }
      const items = filas.filter((x) => (x.pieza === 'otra' ? x.nombre.trim() : true)).map((x) => (x.pieza === 'tienda' ? itemDeTienda(x.st, x.talle) : x.pieza === 'otra'
        ? { tipo: 'manual', nombre: x.nombre.trim(), cantidad: 1, detalle: [] }
        : { tipo: 'manual', nombre: NOMBRE_PZ[x.pieza], cantidad: 1, detalle: x.armado ? x.armado.detalle : [], ...(x.armado ? { armado: { p: x.pieza, st: x.armado.st, desde_panel: hoy() } } : {}) }));
      if (!items.length) { aviso('Agregá qué pidió.', true); return; }
      if (filas.some((x) => !['otra', 'tienda'].includes(x.pieza) && !x.armado) && !confirm('Hay piezas sin armar en 3D. ¿Guardás igual? Las podés armar después, desde el pedido.')) return;
      try {
        const [r] = await api('pedidos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({
          nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), ...(f.email.value.trim() ? { email: f.email.value.trim().toLowerCase() } : {}), origen: f.origen.value, pago: f.pago.value,
          items, total_min: precio, total_max: precio, precio_final: precio, estado: filas.every((x) => x.st && unicaDe(x.st)) ? 'listo' : 'nuevo',   // si son todas piezas únicas ya están hechas; si hay que hacer algo, queda por confirmar
          entrega: f.entrega.value || null, notas: f.notas.value.trim() || null,
          ...(f.hecho.value && f.hecho.value !== hoy() ? { creado: f.hecho.value + 'T12:00:00-03:00' } : {}),
        }) });
        pedidos.unshift(completar(r)); let ex = etapa(r.estado) >= 1 && r.items.some((i) => i.armado || rehacerDe(i)) ? await descontar(r) : '';
        // las únicas quedan reservadas y salen de la web, igual que si las pidieran ahí (al entregar pasan a vendidas)
        const unicas = filas.filter((x) => x.st && unicaDe(x.st)).map((x) => x.st), libres = [];
        for (const u of unicas) {
          const ok = await api(`stock?id=eq.${encodeURIComponent(u.id)}&estado=eq.disponible`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ estado: 'reservada', pedido_id: r.id }) }).catch(() => null);
          if (ok && ok.length) Object.assign(stock.find((y) => y.id === u.id) || {}, ok[0]); else libres.push(u.name);
        }
        if (unicas.length > libres.length) ex += ' Lo de la tienda quedó reservado y ya no se ve en la web.';
        if (libres.length) ex += ` Ojo: no se pudo reservar ${libres.join(' y ')}; revisalo en Tienda.`;
        pintar(); abrir(r.id); aviso('Pedido cargado: ' + codigo(r.id) + '.' + ex);
      } catch (e) { aviso(errorDe(e), true); }
    });
  }

  /* =========================================================
     TIENDA: piezas únicas. Costo de cada pieza = materiales × su precio + otros gastos
     ========================================================= */
  const CATS = [['cintos', 'Cintos'], ['tarjeteros', 'Tarjeteros'], ['porta-lentes', 'Estuches de lentes'], ['portafuegos', 'Portafuegos'], ['llaveros', 'Llaveros'], ['pulseras', 'Pulseras'], ['collares', 'Collares']];
  const SUBS = { cintos: [['decorativos', 'Decorativos'], ['funcionales', 'Funcionales']], pulseras: [['anchas', 'Anchas'], ['finas', 'Finas']] };
  const PREFIJO = { cintos: 'c', tarjeteros: 't', 'porta-lentes': 'p', portafuegos: 'pf', llaveros: 'l', pulseras: 'pu', collares: 'co' };
  const ESTADOS_ST = [['disponible', 'A la venta'], ['agotada', 'Agotada'], ['reservada', 'Reservada'], ['vendida', 'Vendida'], ['oculta', 'Oculta']];
  const GRUPOS = [['cuero', 'Cuero'], ['hebilla', 'Hebillas'], ['herraje', 'Herrajes'], ['dije', 'Dijes'], ['otro', 'Otros']];
  const catNombre = (id) => (CATS.find((c) => c[0] === id) || [, id])[1];
  const estadoSt = (id) => (ESTADOS_ST.find((e) => e[0] === id) || [, id])[1];
  const fotoUrl = (f, sm = true) => (/^https?:/.test(String(f)) ? f : `img/stock/${f}${sm ? '-sm' : ''}.jpg`);
  const pesos = (n) => money(Math.round(n));
  const precioPieza = (p) => `${p.desde ? 'desde ' : ''}${money(p.min)}${p.max > p.min ? '–' + money(p.max).slice(1) : ''}`;

  let stock = [], materiales = [], cueros = [], fSt = 'disponible', fCat = '', animarSt = true;
  // cada cuero puede tener rollo (m², en «cantidad») y retazos (gramos, en «gramos»): son dos stocks aparte
  const G_M2 = 1200;   // un m² de retazo pesa ~1,2 kg
  const esCuero = (k) => /^(cuero|retazo):/.test(String(k));
  const esRetazo = (k) => String(k).startsWith('retazo:');
  const idCu = (k) => String(k).replace(/^(cuero|retazo):/, '');
  const retazoDe = (c) => (c ? { ...c, cantidad: c.gramos ?? null, minimo: c.minimo_g ?? null, _ret: true } : null);
  const enRollo = (c) => c.compra === 'metro' || Number(c.cantidad) > 0 || (!c.compra && c.gramos == null);
  const enRetazo = (c) => c.compra === 'retazo' || Number(c.gramos) > 0;
  const sinNada = (c) => (c.cantidad != null || c.gramos != null) && !(Number(c.cantidad) > 0) && !(Number(c.gramos) > 0);
  // "cuero:cebra" = el cuero por su nombre: cuesta lo que su grupo (retazo, intermedio…)
  const mat = (id) => {
    if (String(id).startsWith('cuero:')) { const c = cueros.find((x) => 'cuero:' + x.id === id); if (!c) return null; const g = grupoCuero(c); return g ? { grupo: 'cuero', unidad: 'm²', ...g, id, nombre: c.nombre } : null; }
    return materiales.find((m) => m.id === id);
  };
  const costoDe = (p) => (p.materiales || []).reduce((s, x) => s + (mat(x.m) ? Number(mat(x.m).costo) * Number(x.c) : 0), 0) + (p.costo_extra || 0);

  async function cargarStock() {
    [stock, materiales, cueros] = await Promise.all([api('stock?select=*&order=orden.asc'), api('materiales?select=*&order=orden.asc'),
      api('cueros?select=*&order=orden.asc').catch(() => [])]);   // sin el SQL del paso 5 todavía: sin lista de cueros
  }

  function pintarStock() {
    const cuenta = (id) => (id === 'todas' ? stock.length : stock.filter((p) => p.estado === id).length);
    const caja = $('[data-st-cifras]');
    caja.innerHTML = [...ESTADOS_ST.map(([id, n]) => [id, n === 'A la venta' ? n : n + 's']), ['todas', 'Todas']].map(([id, n]) => `<button class="pn-cifra" type="button" role="tab" aria-selected="${fSt === id}" data-st-estado="${id}"><span class="pn-cifra__n" data-contar="${cuenta(id)}">${cuenta(id)}</span><span class="pn-cifra__t">${n}</span></button>`).join('');
    if (animarSt) { contar(caja); animarSt = false; }
    const enEstado = stock.filter((p) => fSt === 'todas' || p.estado === fSt);
    $('[data-st-cats]').innerHTML = [['', 'Todas'], ...CATS].map(([id, n]) => {
      const c = enEstado.filter((p) => !id || p.cat === id).length;
      return c || !id || fCat === id ? `<button type="button" aria-current="${fCat === id}" data-st-cat="${id}">${n}<small>${c}</small></button>` : '';
    }).join('');
    const lista = enEstado.filter((p) => !fCat || p.cat === fCat);
    $('[data-st-lista]').innerHTML = lista.length ? lista.map((p, i) => `
      <${ordenando ? 'div' : 'button type="button"'} style="--i:${Math.min(i, 20)}" class="pn-pieza${['vendida', 'oculta', 'agotada'].includes(p.estado) ? ' pn-pieza--apagada' : ''}" data-pieza="${esc(p.id)}"${ordenando ? ' draggable="true"' : ''}>
        ${ordenando ? `<span class="pn-pieza__orden"><button type="button" data-antes="${i}" ${i ? '' : 'disabled'}>Antes</button><b>${i + 1}</b><button type="button" data-despues="${i}" ${i < lista.length - 1 ? '' : 'disabled'}>Después</button></span>` : ''}
        <span class="pn-pieza__img">${p.fotos && p.fotos.length ? `<img src="${esc(fotoUrl(p.portada || p.fotos[0]))}" alt="" loading="lazy">` : ''}${p.estado !== 'disponible' ? `<span class="pn-pieza__estado pn-pieza__estado--${p.estado}">${estadoSt(p.estado)}</span>` : ''}</span>
        <span class="pn-pieza__n">${esc(p.name)}</span>
        <span class="pn-pieza__p">${precioPieza(p)}<small>${esc(p.id.toUpperCase())}</small></span>
      </${ordenando ? 'div' : 'button'}>`).join('') : '<p class="pn-vacio" style="grid-column:1/-1">No hay piezas acá.</p>';
  }
  $('[data-st-cats]').addEventListener('click', (e) => { const b = e.target.closest('[data-st-cat]'); if (b) { fCat = b.dataset.stCat; pintarStock(); } });
  $('[data-st-cifras]').addEventListener('click', (e) => { const b = e.target.closest('[data-st-estado]'); if (b) { fSt = b.dataset.stEstado; pintarStock(); } });
  $('[data-st-lista]').addEventListener('click', (e) => {
    const an = e.target.closest('[data-antes]'), de = e.target.closest('[data-despues]');
    if (an) { mover(visibles(), +an.dataset.antes, +an.dataset.antes - 1); return; }
    if (de) { mover(visibles(), +de.dataset.despues, +de.dataset.despues + 1); return; }
    const b = e.target.closest('[data-pieza]'); if (b && !ordenando) abrirPieza(stock.find((p) => p.id === b.dataset.pieza));
  });
  $('[data-pieza-nueva]').addEventListener('click', () => abrirPieza(null));

  // ---- ficha de una pieza (o una nueva)
  function opcionesMat(sel) {
    const porNombre = cueros.length ? `<optgroup label="Cuero, por nombre">${cueros.map((c) => { const m = mat('cuero:' + c.id); return `<option value="cuero:${esc(c.id)}" ${'cuero:' + c.id === sel ? 'selected' : ''}>${esc(c.nombre)}${m ? ` (${money(m.costo)} / m²)` : ' (sin grupo)'}</option>`; }).join('')}</optgroup>` : '';
    return porNombre + GRUPOS.map(([g, n]) => `<optgroup label="${n}">${materiales.filter((m) => m.grupo === g).map((m) => `<option value="${esc(m.id)}" ${m.id === sel ? 'selected' : ''}>${esc(m.nombre)} (${esRet(m.id) ? money(Math.round(m.costo * 1000 / G_M2)) + ' / kg' : money(m.costo) + ' / ' + esc(m.unidad)})</option>`).join('')}</optgroup>`).join('');
  }
  // los retazos se cargan en gramos (y cuestan por kg); se guardan en m² como siempre
  const esRet = (id) => id === 'cuero-retazo';
  const uMat = (id) => { if (esRet(id)) return 'g'; const m = mat(id); return !m ? '' : m.unidad === 'unidad' ? 'u.' : m.unidad; };
  const filaMat = (x = { m: 'cuero-retazo', c: '' }) => `<div class="pn-mat" data-mat-fila>
      <select name="m" aria-label="Material">${opcionesMat(x.m)}</select>
      <span class="pn-mat__c"><input name="c" type="text" step="any" min="0" inputmode="decimal" value="${x.c !== '' && esRet(x.m) ? Math.round(Number(x.c) * G_M2) : x.c}" aria-label="Cantidad"><i data-u>${uMat(x.m)}</i></span>
      <span class="pn-mat__sub" data-sub></span>
      <button type="button" class="pn-mat__x" data-quitar aria-label="Quitar">×</button>
    </div>`;

  // pieza única (paso 18): si la base todavía no tiene la columna, no se muestra la casilla
  const hayUnica = () => stock.some((x) => 'unica' in x);
  const unicaDe = (p) => (typeof p.unica === 'boolean' ? p.unica : !['pulseras', 'collares', 'llaveros', 'portafuegos'].includes(p.cat));
  function abrirPieza(p) {
    const nueva = !p;
    p = p || { id: '', cat: fCat || 'cintos', sub: null, name: '', fotos: [], portada: null, min: '', max: '', desde: false, confirmar: false, largo: null, talle: null, estado: 'disponible', materiales: [], costo_extra: 0, notas: '' };
    const fotos = [...(p.fotos || [])];
    abrirHoja(`
      <p class="pn-hoja__cod">${nueva ? 'Pieza nueva' : esc(p.id.toUpperCase()) + ' · ' + catNombre(p.cat)}</p>
      <h2 id="hoja-t">${nueva ? 'Agregar una pieza' : esc(p.name)}</h2>
      <div class="pn-bloque">
        <div class="pn-fotos" data-fotos></div>
        <p class="pn-ayuda">La primera es la portada de la tienda. Tocá otra foto para ponerla primera.</p>
      </div>
      <form data-form-pieza>
        <div class="pn-bloque">
          <div class="pn-campos">
            <label class="pn-ancho">Nombre <input name="name" required maxlength="90" value="${esc(p.name)}"></label>
            <label>Categoría <select name="cat">${CATS.map(([id, n]) => `<option value="${id}" ${p.cat === id ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <label>Tipo <select name="sub" data-sub-sel></select></label>
            <label data-solo-cinto>Largo (cm) <input name="largo" type="number" min="0" step="1" inputmode="numeric" value="${p.largo ?? ''}"></label>
            <label data-solo-cinto>Talle <input name="talle" type="number" readonly value="${p.cat === 'cintos' ? p.talle ?? '' : ''}" tabindex="-1" placeholder="sale del largo"></label>
          </div>
        </div>
        <div class="pn-bloque">
          <h3 class="pn-bloque__t">Precio</h3>
          <div class="pn-campos">
            <label>Precio <input name="min" type="number" min="0" step="1" inputmode="numeric" required value="${p.min}"></label>
            <label>Hasta (si es un rango) <input name="max" type="number" min="0" step="1" inputmode="numeric" value="${p.max > p.min ? p.max : ''}"></label>
            <label class="pn-check pn-ancho"><input type="checkbox" name="desde" ${p.desde ? 'checked' : ''}> Mostrar «desde» antes del precio</label>
            <label class="pn-check pn-ancho"><input type="checkbox" name="confirmar" ${p.confirmar ? 'checked' : ''}> Precio a confirmar por WhatsApp</label>
          </div>
        </div>
        <div class="pn-bloque">
          <h3 class="pn-bloque__t">Estado</h3>
          <div class="pn-seg" role="radiogroup">${ESTADOS_ST.map(([id, n]) => `<label><input type="radio" name="estado" value="${id}" ${p.estado === id ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
          ${hayUnica() ? `<label class="pn-check pn-ancho pn-unica"><input type="checkbox" name="unica" ${unicaDe(p) ? 'checked' : ''}> Pieza única: no se puede volver a hacer</label>
          <p class="pn-ayuda">Si se puede volver a hacer, la web no dice «Pieza única», se puede pedir más de una y, en cintos y fajas, el cliente elige su talle.</p>` : ''}
        </div>
        <details class="pn-costos" data-costos>
          <summary><h3 class="pn-bloque__t">Costo y ganancia</h3><span class="pn-costos__res" data-costo></span></summary>
          <div class="pn-costos__in">
            <div class="pn-mat__cab"><span>Material</span><span>Cantidad</span><span style="text-align:right">Costo</span><span></span></div>
            <div data-mats>${(p.materiales || []).map(filaMat).join('')}</div>
            <div class="pn-costos__fila">
              <button class="pn-link" type="button" data-mat-mas>Agregar material</button>
              <label>Otros gastos ($) <input name="costo_extra" type="number" min="0" step="1" inputmode="numeric" value="${p.costo_extra || 0}"></label>
            </div>
          </div>
        </details>
        <div class="pn-bloque">
          <label>Notas (solo las ves vos) <textarea name="notas" rows="2">${esc(p.notas || '')}</textarea></label>
        </div>
        <div class="pn-pie">
          <button class="pn-btn" type="submit">${nueva ? 'Agregar a la tienda' : 'Guardar'}</button>
          ${nueva ? '' : '<div class="pn-pie__links"><button class="pn-link pn-link--peligro" type="button" data-borrar-pieza>Borrar pieza</button></div>'}
        </div>
      </form>`);
    const f = $('[data-form-pieza]', cuerpo);
    const subSel = () => {
      const subs = SUBS[f.cat.value] || [];
      f.sub.innerHTML = subs.length ? subs.map(([id, n]) => `<option value="${id}" ${p.sub === id ? 'selected' : ''}>${n}</option>`).join('') : '<option value="">—</option>';
      f.sub.closest('label').hidden = !subs.length;
      $$('[data-solo-cinto]', f).forEach((el) => { el.hidden = f.cat.value !== 'cintos'; });
    };
    subSel(); f.cat.addEventListener('change', subSel);
    f.largo.addEventListener('input', () => { f.talle.value = f.largo.value ? 5 * Math.round(f.largo.value / 5) : ''; });

    const cantMat = (r) => { const m = r.querySelector('[name=m]').value, v = Number(r.querySelector('[name=c]').value) || 0; return esRet(m) ? Number((v / G_M2).toFixed(5)) : v; };
    const leerMats = () => $$('[data-mat-fila]', f).map((r) => ({ m: r.querySelector('[name=m]').value, c: cantMat(r) })).filter((x) => x.c > 0);
    const recalcular = () => {
      $$('[data-mat-fila]', f).forEach((r) => {
        const m = mat(r.querySelector('[name=m]').value), c = cantMat(r);
        r.querySelector('[data-u]').textContent = uMat(r.querySelector('[name=m]').value);
        r.querySelector('[data-sub]').textContent = m && c ? pesos(m.costo * c) : '';
      });
      const mats = leerMats(), costo = costoDe({ materiales: mats, costo_extra: Number(f.costo_extra.value) || 0 }), precio = Number(f.min.value) || 0;
      $('[data-costo]', f).innerHTML = !mats.length && !costo ? '<span class="pn-sin">Sin materiales cargados</span>'
        : `Costo <b>${pesos(costo)}</b>${precio ? ` · ganás <b>${pesos(precio - costo)}</b> (${Math.round((precio - costo) / precio * 100)}%)` : ''}`;
    };
    f.addEventListener('input', recalcular); f.addEventListener('change', recalcular);
    $('[data-mat-mas]', f).addEventListener('click', () => { $('[data-mats]', f).insertAdjacentHTML('beforeend', filaMat()); recalcular(); });
    $('[data-mats]', f).addEventListener('click', (e) => { if (e.target.closest('[data-quitar]')) { e.target.closest('[data-mat-fila]').remove(); recalcular(); } });
    recalcular();

    // fotos: subir (se achican a 1600 px), elegir la primera, quitar
    const pintarFotos = () => {
      $('[data-fotos]', cuerpo).innerHTML = fotos.map((x, i) => `<div class="pn-foto${i ? '' : ' es-primera'}"><button type="button" data-primera="${i}" aria-label="Poner primera"><img src="${esc(fotoUrl(x))}" alt=""></button><button type="button" class="pn-foto__x" data-quitar-foto="${i}" aria-label="Quitar foto">×</button></div>`).join('')
        + '<label class="pn-subir">Subir fotos<input type="file" accept="image/*" multiple data-subir hidden></label>';
    };
    pintarFotos();
    $('[data-fotos]', cuerpo).addEventListener('click', (e) => {
      const a = e.target.closest('[data-primera]'), q = e.target.closest('[data-quitar-foto]');
      if (q) { fotos.splice(+q.dataset.quitarFoto, 1); pintarFotos(); }
      else if (a) { const [x] = fotos.splice(+a.dataset.primera, 1); fotos.unshift(x); pintarFotos(); }
    });
    $('[data-fotos]', cuerpo).addEventListener('change', async (e) => {
      if (!e.target.matches('[data-subir]')) return;
      const files = Array.from(e.target.files || []); e.target.value = '';
      for (const file of files) {
        try { aviso('Subiendo foto…'); fotos.push(await subirFotoStock(file)); pintarFotos(); aviso('Foto subida.'); }
        catch (err) { aviso('No se pudo subir la foto. ' + errorDe(err), true); }
      }
    });

    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const min = num(f.min.value), max = Math.max(min, num(f.max.value) || 0);
      if (!fotos.length && !confirm('La pieza no tiene fotos. ¿Guardar igual?')) return;
      const datos = {
        name: f.name.value.trim(), cat: f.cat.value, sub: (SUBS[f.cat.value] ? f.sub.value : null) || null,
        min, max, desde: f.desde.checked, confirmar: f.confirmar.checked,
        largo: f.cat.value === 'cintos' ? num(f.largo.value) : null, talle: f.cat.value === 'cintos' ? (num(f.talle.value) ? String(num(f.talle.value)) : null) : null,   // las pulseras se hacen en todos los talles: el cliente lo elige en la web
        estado: f.unica && !f.unica.checked && f.estado.value === 'reservada' ? 'disponible' : f.estado.value, ...(f.unica && !f.unica.checked && f.estado.value === 'reservada' ? { pedido_id: null } : {}), ...(f.unica ? { unica: f.unica.checked } : {}), materiales: leerMats(), costo_extra: num(f.costo_extra.value) || 0, notas: f.notas.value.trim() || null,   // si deja de ser única, vuelve a la ventamateriales: leerMats(), costo_extra: num(f.costo_extra.value) || 0, notas: f.notas.value.trim() || null,
        fotos: fotos.map(String), portada: fotos.length ? String(fotos[0]) : null, hover: fotos.length > 1 && p.hover && fotos.map(String).includes(String(p.hover)) ? String(p.hover) : null,
      };
      try {
        if (nueva) {
          const pre = PREFIJO[datos.cat] || 'x';
          const usados = stock.filter((x) => x.id.startsWith(pre) && /^\d+$/.test(x.id.slice(pre.length))).map((x) => +x.id.slice(pre.length));
          datos.id = pre + (Math.max(0, ...usados) + 1);
          datos.orden = Math.max(0, ...stock.map((x) => x.orden || 0)) + 10;
          const [r] = await api('stock', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(datos) });
          stock.push(r); aviso('Pieza agregada: ' + r.id.toUpperCase() + '. Ya está en la tienda.');
          abrirPieza(r);
        } else {
          const [r] = await api(`stock?id=eq.${encodeURIComponent(p.id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(datos) });
          Object.assign(p, r); aviso('Guardado.'); abrirPieza(p);
        }
        pintarStock();
      } catch (err) { aviso(errorDe(err), true); }
    });
    const borrar = $('[data-borrar-pieza]', cuerpo);
    if (borrar) borrar.addEventListener('click', async () => {
      if (!confirm(`¿Borrar «${p.name}»? No se puede deshacer. Si se vendió, mejor marcala «Vendida» (así queda para las cuentas).`)) return;
      try { await api(`stock?id=eq.${encodeURIComponent(p.id)}`, { method: 'DELETE' }); stock = stock.filter((x) => x.id !== p.id); cerrarHoja(); pintarStock(); aviso('Pieza borrada.'); }
      catch (err) { aviso(errorDe(err), true); }
    });
  }

  // achica la foto en el celular (1600 px, jpeg) y la sube a la carpeta "stock" de Supabase
  async function subirFotoStock(file) {
    const img = await new Promise((ok, mal) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = u; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.85));
    const path = `${new Date().toISOString().slice(0, 7)}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.jpg`;
    const t = await token();
    const r = await fetch(`${URL_}/storage/v1/object/stock/${path}`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'image/jpeg' }, body: blob });
    if (!r.ok) throw new Error(`(${r.status}) ${(await r.text()).slice(0, 120)}`);
    return `${URL_}/storage/v1/object/public/stock/${path}`;
  }

  /* =========================================================
     PRECIOS Y COSTOS: lo que cobrás (armador) y lo que te cuesta (materiales). Se guarda solo al cambiar.
     ========================================================= */
  const GRUPOS_PR = [['cinto', 'Cintos a medida', 'El precio base. Lo de abajo (hebilla, unión, decoración) se suma.'], ['hebilla', 'Hebillas', 'Lo que se suma al cinto según la hebilla.'],
    ['union', 'Uniones', 'Cuando el cinto lleva dos cueros.'], ['deco', 'Decoración del cinto', ''], ['pieza', 'Las demás piezas', 'El «desde» de cada categoría en la web se calcula solo, con el más barato.']];
  let precios = [];
  async function cargarPrecios() { [precios] = await Promise.all([api('precios?select=*&order=orden.asc'), cargarStock()]); }

  const marcar = (fila) => { fila.classList.remove('guardado'); void fila.offsetWidth; fila.classList.add('guardado'); };

  // foto de una hebilla o un dije a partir de su id (hebilla:flor-bronce, hebilla-flor-bronce, dije-ala…)
  const fotoDe = (id) => { const m = String(id).match(/^(hebilla|dije)[:-](.+)$/); return m ? `img/${m[1]}-${m[2]}.png?v=9` : ''; };
  const imgDe = (id) => { const f = fotoDe(id); return f ? `<span class="pn-mini"><img src="${f}" alt="" loading="lazy" onerror="this.parentNode.remove()"></span>` : ''; };

  // pestañas de Precios: cada una con sus fichas, como Materiales
  const PR_TABS = [['cinto', 'Cintos', ['cinto', 'union', 'deco']], ['hebilla', 'Hebillas', ['hebilla']], ['pieza', 'Otras piezas', ['pieza']], ['lleva', 'Qué lleva cada pieza', null]];
  const PR_AYUDA = {
    lleva: 'El cuero y los herrajes de cada pieza del armador. Con esto, al pasar un pedido al taller se descuenta solo lo que se usó. Lo que dice «Falta» se pregunta en el pedido la primera vez que lo piden. Se guarda solo.',
    cinto: 'El precio base del cinto, y lo que se le suma por la unión de dos cueros y la decoración. Se guarda solo y se ve enseguida en la web.',
    hebilla: 'Lo que se le suma al cinto según la hebilla que elige el cliente. Se guarda solo y se ve enseguida en la web.',
    pieza: 'El precio de cada pieza a medida. El «desde» de cada categoría en la web se calcula solo, con el más barato. Las piezas de la tienda tienen su precio en Tienda.',
    cuero: 'Cuántos m² de cuero lleva cada pieza. Con esto se descuenta solo al pasar un pedido al taller, y se calcula para cuántas piezas alcanza cada cuero.',
  };
  const PR_SUB = { cinto: 'Precio base', union: 'Unión de dos cueros · se suma', deco: 'Decoración · se suma', hebilla: 'Se suma al cinto', pieza: 'A medida' };
  let prTab = 'cinto';
  // foto de cada precio: las hebillas con su png; lo demás, una foto real de la pieza
  const FOTO_PR = [[/funcional/, 'cinto-chocolate-sm.jpg'], [/decorativo|faja/, 'cinto-faja-leopardo-sm.jpg'], [/tacha/, 'cinto-suela-tachas-sm.jpg'], [/tarjet/, 'tarjeteros-varios-sm.jpg'],
    [/llaver/, 'llaveros-estrella-sm.jpg'], [/pulsera/, 'pulsera-sm.jpg'], [/collar/, 'collar-sm.jpg'], [/lentes/, 'portalentes-par-sm.jpg'], [/portafuego/, 'inicio-portafuego-sm.jpg']];
  const fotoPr = (id) => { if (fotoDe(id)) return `<span class="pn-mf__img"><img src="${fotoDe(id)}" alt="" loading="lazy" onerror="this.remove()"></span>`;
    const f = FOTO_PR.find(([r]) => r.test(id)); return `<span class="pn-mf__img pn-mf__img--cuero${f ? '' : ' pn-mf__img--liso'}"${f ? ` style="background-image:url(img/${f[1]})"` : ''}></span>`; };

  function pintarPrecios() {
    const cuenta = (t) => (t[0] === 'lleva' ? PZ_LL.length : precios.filter((x) => t[2].includes(x.grupo)).length);
    const faltaCu = faltanLleva();
    $('[data-pr-tabs]').innerHTML = PR_TABS.filter((t) => t[0] !== 'lleva' || (!falta13 && consumo.length)).map((t) => `<button type="button" role="tab" aria-selected="${t[0] === prTab}" data-pr-tab="${t[0]}">${t[1]}<small>${cuenta(t)}</small>${t[0] === 'lleva' && faltaCu ? `<i class="pn-mt__poco">faltan ${faltaCu}</i>` : ''}</button>`).join('');
    if ((prTab === 'cuero' || prTab === 'lleva') && (falta13 || !consumo.length)) prTab = 'cinto';
    if (prTab === 'cuero') prTab = 'lleva';
    $('[data-pr-ayuda]').textContent = PR_AYUDA[prTab];
    const ll = prTab === 'lleva';
    $('[data-pr-lista]').hidden = ll; $('[data-consumo]').hidden = true; $('[data-lleva]').hidden = !ll;
    if (ll) { pintarLleva(); return; }
    const grupos = PR_TABS.find((t) => t[0] === prTab)[2];
    const ps = precios.filter((x) => grupos.includes(x.grupo)).sort((a, b) => grupos.indexOf(a.grupo) - grupos.indexOf(b.grupo));
    $('[data-pr-lista]').innerHTML = ps.length ? `<div class="pn-mfs">${ps.map((x, i) => `
      <article class="pn-mf pn-mf--pr" style="--i:${i}" data-pr="${esc(x.id)}">
        <div class="pn-mf__foto">${fotoPr(x.id)}</div>
        <div class="pn-mf__cuerpo">
          <h3 class="pn-mf__n">${esc(x.nombre)}</h3>
          <p class="pn-mf__info">${PR_SUB[x.grupo] || ''}</p>
          <div class="pn-mf__campos${x.precio_max != null ? '' : ' pn-mf__campos--uno'}">
            <label><span>${x.precio_max != null ? 'Desde' : x.grupo === 'cinto' || x.grupo === 'pieza' ? 'Cobrás' : 'Se suma'}</span><span class="pn-mf__in"><small>$</small><input name="precio" type="number" step="1" min="0" inputmode="numeric" value="${x.precio}" aria-label="Precio de ${esc(x.nombre)}"></span></label>
            ${x.precio_max != null ? `<label><span>Hasta</span><span class="pn-mf__in"><small>$</small><input name="precio_max" type="number" step="1" min="0" inputmode="numeric" value="${x.precio_max}" aria-label="Precio máximo de ${esc(x.nombre)}"></span></label>` : ''}
          </div>
        </div>
      </article>`).join('')}</div>` : '<p class="pn-vacio">No hay precios cargados acá.</p>';
  }
  $('[data-pr-tabs]').addEventListener('click', (e) => { const t = e.target.closest('[data-pr-tab]'); if (t) { prTab = t.dataset.prTab; pintarPrecios(); } });
  $('[data-pr-lista]').addEventListener('change', async (e) => {
    const fila = e.target.closest('[data-pr]'); if (!fila) return;
    const x = precios.find((r) => r.id === fila.dataset.pr), pr = $('[name=precio]', fila), mx = $('[name=precio_max]', fila);
    if (pr.value === '') { pr.value = x.precio; return; }
    const datos = { precio: Math.round(Number(pr.value)) || 0 };
    if (mx) datos.precio_max = Math.max(datos.precio, Math.round(Number(mx.value)) || datos.precio);
    try {
      const [r] = await api(`precios?id=eq.${encodeURIComponent(x.id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(datos) });
      Object.assign(x, r); if (mx) mx.value = x.precio_max; marcar(fila);
      aviso(`${x.nombre}: ${x.precio_max != null && x.precio_max !== x.precio ? rango(x.precio, x.precio_max) : money(x.precio)}. Ya se ve en la web.`);
    } catch (err) { aviso(errorDe(err), true); }
  });

  $('[data-mat-nuevo]').addEventListener('click', () => {
    abrirHoja(`<p class="pn-hoja__cod">Materiales</p><h2 id="hoja-t">Agregar material</h2>
      <form data-form-mat>
        <div class="pn-bloque">
          <div class="pn-campos">
            <label class="pn-ancho">Nombre <input name="nombre" required placeholder="Ej.: Hebilla ovalada chica"></label>
            <label>Tipo <select name="grupo">${GRUPOS.map(([g, n]) => `<option value="${g}" ${g === mtGrupo ? 'selected' : ''}>${g === 'cuero' ? 'Grupo de precio de cuero' : n}</option>`).join('')}</select></label>
            <label>Se cuenta por <select name="unidad"><option value="unidad">unidad</option><option value="m²">m²</option><option value="metro">metro</option><option value="kg">kg</option></select></label>
            <label>Costo ($) <input name="costo" type="number" step="any" min="0" required></label>
            <label>Nota <input name="nota" placeholder="Opcional"></label>
          </div>
        </div>
        <div class="pn-pie"><button class="pn-btn" type="submit">Agregar</button></div>
      </form>`);
    $('[data-form-mat]', cuerpo).addEventListener('submit', async (ev) => {
      ev.preventDefault(); const f = ev.target;
      const id = f.grupo.value + '-' + f.nombre.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
      try {
        const [r] = await api('materiales', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ id, nombre: f.nombre.value.trim(), grupo: f.grupo.value, unidad: f.unidad.value, costo: Number(f.costo.value) || 0, nota: f.nota.value.trim() || null, orden: 1000 }) });
        materiales.push(r); if (r.grupo !== 'cuero') mtGrupo = r.grupo; cerrarHoja(); pintarMat(); aviso('Material agregado.');
      } catch (err) { aviso(errorDe(err), true); }
    });
  });

  /* =========================================================
     FINANZAS: lo que entró (los pagos de los pedidos) y lo que se gastó (con la foto del ticket)
     ========================================================= */
  const CATS_G = [['cuero', 'Cuero'], ['hebillas', 'Hebillas'], ['herrajes', 'Herrajes y dijes'], ['hilos', 'Hilos y pegamento'], ['herramientas', 'Herramientas'], ['anuncios', 'Anuncios'], ['envios', 'Envíos'], ['otro', 'Otro']];
  const catsDe = (g) => String(g.categoria || 'otro').split(',').filter(Boolean);
  const catG = (id) => String(id || 'otro').split(',').map((x) => (CATS_G.find((c) => c[0] === x) || [, 'Otro'])[1]).join(' y ');
  const nombreMes = (ym, corto) => new Date(ym + '-15T12:00:00').toLocaleDateString('es-UY', corto ? { month: 'short' } : { month: 'long', year: 'numeric' }).replace('.', '').replace(' de ', ' ').replace(/^./, (l) => l.toUpperCase());
  const mesAntes = (ym, n) => { const d = new Date(ym + '-15T12:00:00'); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 7); };
  let gastos = [], finMes = hoy().slice(0, 7), sinGastos = false, finDesde = null, cajaMovs = [], sinCaja = false;

  async function cargarFin() {
    const [, g, aj, cj] = await Promise.all([traerPedidos(), api('gastos?select=*&order=fecha.desc,id.desc&limit=3000').catch((e) => { if (/42P01|does not exist|404|PGRST205/.test(String(e.message))) return null; throw e; }),
      api('ajustes?select=*').catch(() => null), api('caja?select=*&order=fecha.desc,id.desc&limit=2000').catch(() => null)]);
    sinGastos = g === null; gastos = g || [];
    finDesde = aj ? ((aj.find((x) => x.id === 'finanzas_desde') || {}).valor || null) : null;
    sinCaja = cj === null; cajaMovs = cj || [];
    try { await cargarTaller(); } catch (e) { /* sin el paso 13: los gastos no suman al stock */ }
  }
  const fechaLarga = (s) => new Date(s + 'T12:00:00').toLocaleDateString('es-UY', { day: 'numeric', month: 'long', year: 'numeric' });

  // la foto del ticket está en una carpeta privada: se baja con la sesión y se muestra desde la memoria
  const tickets = {};
  async function verTicket(ruta) {
    if (/^https:/.test(ruta)) return ruta;
    if (tickets[ruta]) return tickets[ruta];
    const r = await fetch(`${URL_}/storage/v1/object/authenticated/tickets/${ruta.split('/').map(encodeURIComponent).join('/')}`, { headers: { apikey: KEY, Authorization: `Bearer ${await token()}` } });
    if (!r.ok) throw new Error('No se pudo abrir el ticket (' + r.status + ')');
    return (tickets[ruta] = URL.createObjectURL(await r.blob()));
  }
  // una foto en grande, sobre todo; se cierra tocando o con Escape
  function verGrande(src) {
    const z = document.createElement('div'); z.className = 'pn-zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'Foto en grande');
    z.innerHTML = `<img src="${esc(src)}" alt=""><button type="button" class="pn-zoom__x" aria-label="Cerrar">×</button><a class="pn-zoom__abrir" href="${esc(src)}" target="_blank" rel="noopener">Abrir en otra pestaña</a>`;
    const cerrar = () => { z.remove(); document.removeEventListener('keydown', tecla, true); };
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } };
    z.addEventListener('click', (e) => { if (!e.target.closest('.pn-zoom__abrir')) cerrar(); });
    document.addEventListener('keydown', tecla, true); document.body.appendChild(z);
  }
  const pintarTickets = (caja) => $$('img[data-ticket]', caja).forEach((im) => verTicket(im.dataset.ticket).then((u) => { im.src = u; }, () => im.remove()));

  async function achicar(file, lado = 1600) {
    const img = await new Promise((ok, mal) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = u; });
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.85));
  }
  async function subirTicket(file) {
    const ruta = `${hoy().slice(0, 7)}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.jpg`;
    const r = await fetch(`${URL_}/storage/v1/object/tickets/${ruta}`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${await token()}`, 'Content-Type': 'image/jpeg' }, body: await achicar(file) });
    if (!r.ok) throw new Error(`(${r.status}) ${(await r.text()).slice(0, 120)}`);
    return ruta;
  }

  function pintarFin() {
    // las cuentas arrancan en la fecha de arranque: lo anterior queda guardado pero no cuenta
    const dsd = finDesde || '0000-00-00', ent = entradas().filter((x) => String(x.fecha) >= dsd), gas = gastos.filter((g) => String(g.fecha) >= dsd);
    const del = (ym) => (x) => String(x.fecha || '').startsWith(ym);
    $('[data-fin-desde]').innerHTML = finDesde ? `Desde el ${fechaLarga(finDesde)} · <button class="pn-link" type="button" data-fin-arranque>Cambiar</button>` : 'Lo que entra y lo que sale';
    const meses = [...new Set([hoy().slice(0, 7), ...ent.map((x) => String(x.fecha).slice(0, 7)), ...gas.map((g) => String(g.fecha).slice(0, 7))])].filter((m) => /^\d{4}-\d{2}$/.test(m)).sort().reverse();
    if (!meses.includes(finMes)) finMes = meses[0];
    $('[data-fin-mes]').innerHTML = meses.map((m) => `<option value="${m}" ${m === finMes ? 'selected' : ''}>${nombreMes(m)}</option>`).join('');
    const entMes = ent.filter(del(finMes)), gasMes = gas.filter(del(finMes));
    const entro = entMes.reduce((s, x) => s + x.monto, 0), gasto = gasMes.reduce((s, g) => s + g.monto, 0);
    const deben = pedidos.filter(debe), porCobrar = deben.reduce((s, p) => s + precioFijo(p) - cobradoDe(p), 0);
    const boton = (id, n, t, sub, mod) => `<button type="button" class="pn-cifra pn-cifra--ver${mod ? ' pn-cifra--' + mod : ''}" data-fin-ver="${id}"><span class="pn-cifra__n" data-contar="${n}" data-dinero="1">${money(n)}</span><span class="pn-cifra__t">${t}<span class="pn-cifra__s">${sub}</span></span><span class="pn-cifra__ver">Ver detalle</span></button>`;
    $('[data-fin-cifras]').innerHTML = boton('entro', entro, 'Entró', `${entMes.length} ${entMes.length === 1 ? 'pago' : 'pagos'} de pedidos`)
      + boton('gasto', gasto, 'Se gastó', `${gasMes.length} ${gasMes.length === 1 ? 'gasto' : 'gastos'}`)
      + cifra(entro - gasto, entro - gasto < 0 ? 'Perdimos' : 'Ganamos', 'Lo que entró menos lo gastado', entro - gasto < 0 ? 'alerta' : 'oscura', true)
      + boton('cobrar', porCobrar, 'Falta cobrar', `${deben.length} ${deben.length === 1 ? 'pedido' : 'pedidos'}`);

    finDatos = { entMes, gasMes, entro, gasto, deben, porCobrar };

    pintarCaja(ent, gas);

    // mes a mes: lo que entró y lo que se gastó, el último año
    const doce = Array.from({ length: 12 }, (_, i) => mesAntes(finMes, 11 - i)).map((m) => ({ m, e: ent.filter(del(m)).reduce((t, x) => t + x.monto, 0), g: gas.filter(del(m)).reduce((t, x) => t + x.monto, 0) }));
    const tope = Math.max(1, ...doce.flatMap((x) => [x.e, x.g]));
    $('[data-fin-ley]').innerHTML = '<span><i class="pn-ley__e"></i>Entró</span><span><i class="pn-ley__g"></i>Se gastó</span>';
    $('[data-fin-meses]').innerHTML = `<div class="pn-barras pn-barras--doce">${doce.map((x) => `
      <button type="button" class="pn-barras__mes${x.m === finMes ? ' es-actual' : ''}" data-ir-mes="${x.m}" aria-label="${nombreMes(x.m)}: entró ${money(x.e)}, se gastó ${money(x.g)}">
        <span class="pn-barras__tip">Entró ${money(x.e)}<br>Se gastó ${money(x.g)}</span>
        <span class="pn-barras__par"><i class="pn-barras__e" style="height:${x.e / tope * 100}%"></i><i class="pn-barras__g" style="height:${x.g / tope * 100}%"></i></span>
        <span class="pn-barras__t">${nombreMes(x.m, true)}</span><span class="pn-barras__q${x.e - x.g < 0 ? ' es-neg' : ''}">${x.e || x.g ? money(x.e - x.g) : '—'}</span>
      </button>`).join('')}</div><p class="pn-barras__ayuda">Abajo de cada mes, lo que quedó. Tocá un mes para verlo.</p>`;
    const bd = $('.pn-barras--doce'); if (bd) bd.scrollLeft = bd.scrollWidth;   // en el celular, que arranque en el mes elegido
    if (animar) { contar($('[data-fin-cifras]')); animar = false; }
  }
  // el detalle de una cifra, en un panel aparte: arriba el total y en qué se reparte, abajo cada movimiento
  let finDatos = {};
  function abrirDetalleFin(ver) {
    const { entMes = [], gasMes = [], entro = 0, gasto = 0, deben = [], porCobrar = 0 } = finDatos, mes = nombreMes(finMes).toLowerCase();
    const resumen = (filas, tot) => (filas.length > 1 ? `<div class="pn-fres">${filas.map(([n, v]) => `<div class="pn-fres__f"><span>${esc(n)}</span><i><b style="width:${tot ? v / tot * 100 : 0}%"></b></i><strong>${money(v)}</strong></div>`).join('')}</div>` : '');
    const fila = (attr, dia, t, sub, v, mod = '') => `<button type="button" class="pn-flin" ${attr}><span class="pn-flin__d">${dia}</span><span class="pn-flin__t"><b>${t}</b><small>${sub}</small></span><span class="pn-flin__v${mod}">${v}</span></button>`;
    const diaCorto = (f) => new Date(String(f).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-UY', { day: 'numeric', month: 'short' }).replace('.', '');
    let t, tot, cuerpoH;
    if (ver === 'entro') {
      t = 'Lo que entró'; tot = entro;
      const porMedio = Object.entries(entMes.reduce((o, x) => { const n = MEDIO[x.medio] || 'Otro'; o[n] = (o[n] || 0) + x.monto; return o; }, {})).sort((x, y) => y[1] - x[1]);
      cuerpoH = resumen(porMedio, entro) + (entMes.length ? `<div class="pn-flista">${entMes.slice().sort((x, y) => String(y.fecha).localeCompare(String(x.fecha))).map((x) => fila(`data-abrir="${x.p.id}"`, diaCorto(x.fecha), esc(x.p.nombre), `${codigo(x.p.id)} · ${MEDIO[x.medio] || esc(x.medio || '')}${pagosDe(x.p).length > 1 ? ' · uno de sus pagos' : ''}`, money(x.monto), ' es-mas')).join('')}</div>`
        : '<p class="pn-vacio pn-vacio--chico">No entraron pagos en este mes. Los pagos se anotan en cada pedido.</p>');
    } else if (ver === 'gasto') {
      t = 'Lo que se gastó'; tot = gasto;
      const porCat = CATS_G.map(([id, n]) => [n, Math.round(gasMes.reduce((u, g) => u + montosDe(g).filter(([c]) => c === id).reduce((w, [, v]) => w + v, 0), 0))]).filter((x) => x[1]).sort((x, y) => y[1] - x[1]);
      cuerpoH = resumen(porCat, gasto) + (gasMes.length ? `<div class="pn-flista">${gasMes.map((g) => fila(`data-gasto="${g.id}"`, diaCorto(g.fecha), esc(g.detalle || catG(g.categoria)), `${catG(g.categoria)} · ${g.pago ? 'pagó ' + esc(g.pago) : 'plata del negocio'}${g.ticket ? ' · con ticket' : ''}`, money(g.monto))).join('')}</div>`
        : `<p class="pn-vacio pn-vacio--chico">${sinGastos ? 'Falta el paso 12 en Supabase.' : 'Nada cargado en este mes.'}</p>`)
        + `<div class="pn-fdet__acc"><button class="pn-btn pn-btn--borde" type="button" data-gasto-nuevo-h>Cargar gasto</button></div>`;
    } else {
      t = 'Lo que falta cobrar'; tot = porCobrar;
      cuerpoH = deben.length ? `<div class="pn-flista">${deben.map((q) => fila(`data-abrir="${q.id}"`, codigo(q.id).replace('DT-', ''), esc(q.nombre), `precio ${money(precioFijo(q))}${cobradoDe(q) ? ' · pagó ' + money(cobradoDe(q)) : ' · no pagó nada'}${q.estado === 'entregado' ? ' · ya entregado' : ''}`, money(precioFijo(q) - cobradoDe(q)), ' es-debe')).join('')}</div>`
        : '<p class="pn-vacio pn-vacio--chico">No hay pedidos con plata pendiente.</p>';
    }
    abrirHoja(`<p class="pn-hoja__cod">${ver === 'cobrar' ? 'En curso y entregados' : 'Finanzas · ' + mes}</p>
      <div class="pn-fdet__cab"><h2 id="hoja-t">${t}</h2><b class="pn-fdet__tot">${money(tot)}</b></div>${cuerpoH}`);
    cuerpo.onclick = (e) => {
      const g = e.target.closest('[data-gasto]'); if (g) { abrirGasto(gastos.find((x) => x.id === +g.dataset.gasto), ver); return; }
      if (e.target.closest('[data-gasto-nuevo-h]')) { abrirGasto(null, ver); return; }
      const a = e.target.closest('[data-abrir]'); if (a) abrir(+a.dataset.abrir);
    };
  }
  $('[data-fin-mes]').addEventListener('change', (e) => { finMes = e.target.value; pintarFin(); });
  $('[data-vista="finanzas"]').addEventListener('click', (e) => {
    const m = e.target.closest('[data-ir-mes]'); if (m) { finMes = m.dataset.irMes; pintarFin(); return; }
    const v = e.target.closest('[data-fin-ver]'); if (v) { abrirDetalleFin(v.dataset.finVer); return; }
    const g = e.target.closest('[data-gasto]'); if (g) { abrirGasto(gastos.find((x) => x.id === +g.dataset.gasto)); return; }
    if (e.target.closest('[data-fin-arranque]')) { cambiarArranque(); return; }
    const a = e.target.closest('[data-abrir]'); if (a) abrir(+a.dataset.abrir);
  });
  $('[data-gasto-nuevo]').addEventListener('click', () => { if (sinGastos) aviso('Falta correr en Supabase el SQL del paso 12 (12-finanzas-y-taller.sql).', true); else abrirGasto(null); });

  // El reparto va mes a mes, desde la fecha de arranque:
  // - lo que entra queda junto, y de ahí salen los gastos pagados con plata del negocio;
  // - lo que alguno pagó de su bolsillo queda anotado como algo que el negocio le debe;
  // - mientras lo que hay no alcance para devolver todo eso, se está en pérdida: no se devuelve ni se reparte nada,
  //   y todo pasa al mes siguiente;
  // - cuando alcanza: primero se devuelve a cada uno lo que puso, y lo que sobra se reparte 70% Julia y 30% Santiago.
  const REPARTO = [['Julia', 0.7], ['Santiago', 0.3]];
  function reparto(ent, gas, hasta) {
    const ym = (x) => String(x.fecha || '').slice(0, 7);
    const meses = [...new Set([...ent.map(ym), ...gas.map(ym)])].filter((m) => /^\d{4}-\d{2}$/.test(m) && m <= hasta).sort();
    let caja = 0, debe = {}, R = null;
    for (const m of [...meses, ...(meses.includes(hasta) ? [] : [hasta])].sort()) {
      const eM = ent.filter((x) => ym(x) === m), gM = gas.filter((x) => ym(x) === m);
      const e = eM.reduce((t, x) => t + x.monto, 0), g = gM.reduce((t, x) => t + (Number(x.monto) || 0), 0);
      const cajaAntes = caja, debeAntes = { ...debe };
      caja += e - gM.filter((x) => !x.pago).reduce((t, x) => t + (Number(x.monto) || 0), 0);
      const pusoMes = {};
      gM.filter((x) => x.pago).forEach((x) => { pusoMes[x.pago] = (pusoMes[x.pago] || 0) + (Number(x.monto) || 0); debe[x.pago] = (debe[x.pago] || 0) + (Number(x.monto) || 0); });
      const totDebe = Object.values(debe).reduce((t, v) => t + v, 0), sobra = caja - totDebe;
      const nombres = [...new Set([...REPARTO.map(([n]) => n), ...Object.keys(debe)])];
      let gente = [], ganancia = 0;
      if (sobra > 0) {
        ganancia = sobra; let resto = sobra;
        gente = nombres.map((q, i) => {
          const pct = (REPARTO.find(([n]) => n === q) || [q, 0])[1];
          const parte = i === REPARTO.length - 1 ? resto : Math.round(sobra * pct); resto -= parte;
          return { q, pct, devuelve: debe[q] || 0, parte, recibe: (debe[q] || 0) + parte };
        }).filter((x) => x.pct || x.devuelve);
        caja = 0; debe = {};
      }
      R = { e, g, cajaAntes, debeAntes, caja, debe: { ...debe }, pusoMes, falta: sobra < 0 ? -sobra : 0, ganancia, gente, reparte: sobra > 0 };
    }
    return R;
  }
  function pintarCaja(ent, gas) {
    const c = $('[data-fin-caja]'), R = reparto(ent, gas, finMes), mes = nombreMes(finMes).toLowerCase();
    const pendAntes = Object.values(R.debeAntes).reduce((t, v) => t + v, 0) - R.cajaAntes;
    const fila = (t, v, mod = '') => `<div${mod ? ` class="${mod}"` : ''}><span>${t}</span><b>${v}</b></div>`;
    const cuenta = `<div class="pn-cuenta">
          ${pendAntes > 0 ? fila('Venía de antes, sin recuperar', '−' + money(pendAntes)) : ''}
          ${fila('Entró', money(R.e))}
          ${fila('Se gastó', R.g ? '−' + money(R.g) : money(0))}
          ${R.reparte ? fila('Queda para repartir', money(R.ganancia), 'pn-cuenta__total') : fila('Falta recuperar', money(R.falta), 'pn-cuenta__total es-neg')}
        </div>`;
    c.innerHTML = `<div class="pn-caja__t"><h2>Reparto de ${mes}</h2></div>
      <p class="pn-caja__sub">La ganancia va ${REPARTO.map(([n, p]) => `${Math.round(p * 100)}% ${n}`).join(' y ')}. Con pérdida, pasa al mes siguiente.</p>
      <div class="pn-plata__in">
        ${cuenta}
        <div>
          ${R.reparte ? `<div class="pn-rep">${R.gente.filter((x) => x.pct).map((x) => `<div class="pn-cuenta pn-rep__p">
            <p class="pn-rep__n">${esc(x.q)} <small>${Math.round(x.pct * 100)}%</small></p>
            ${fila('Ganancia', money(x.parte), 'pn-cuenta__total')}
          </div>`).join('')}</div>
          <p class="pn-rep__cierre">En ${mes}: ${R.gente.filter((x) => x.pct).map((x) => `${esc(x.q)} gana ${money(x.parte)}`).join(' y ')}.</p>`
          : `<div class="pn-rep">${REPARTO.map(([q, pct]) => `<div class="pn-cuenta pn-rep__p">
            <p class="pn-rep__n">${esc(q)} <small>${Math.round(pct * 100)}%</small></p>
            ${fila('Ganancia', money(0), 'pn-cuenta__total')}
          </div>`).join('')}</div>
          <p class="pn-rep__cierre">${!R.e && !R.g && !pendAntes ? `En ${mes} no entró ni se gastó nada.` : R.falta === 0 ? `En ${mes} quedaron justo: no hay ganancia para repartir.` : `En ${mes} no se reparte nada: todavía faltan ${money(R.falta)} para cubrir lo gastado.${R.caja > 0 ? ` Los ${money(R.caja)} que entraron quedan guardados para eso.` : ''}`}</p>`}
        </div>
      </div>`;
  }
  function cambiarArranque() {
    abrirHoja(`<p class="pn-hoja__cod">Finanzas</p><h2 id="hoja-t">Desde cuándo cuentan</h2>
      <p class="pn-hoja__sub">Las cuentas (lo que entró y lo gastado) arrancan este día. Lo anterior queda guardado, pero no se suma.</p>
      <form data-form-arranque><div class="pn-bloque"><label>Fecha de arranque <input type="date" name="d" required value="${finDesde || hoy()}"></label></div>
      <div class="pn-pie"><button class="pn-btn" type="submit">Guardar</button></div></form>`);
    $('[data-form-arranque]', cuerpo).addEventListener('submit', async (ev) => {
      ev.preventDefault(); const d = ev.target.d.value;
      try {
        await api('ajustes', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ id: 'finanzas_desde', valor: d }) });
        finDesde = d; finMes = hoy().slice(0, 7); cerrarHoja(); pintarFin(); aviso('Listo: las cuentas arrancan el ' + fechaLarga(d) + '.');
      } catch (err) { aviso(errorDe(err), true); }
    });
  }

  // cada gasto se carga por renglones: qué se compró (un material del stock, con su cantidad) u otra cosa
  // (anuncio, envío…), y cuánto salió cada uno. El total es la suma. Lo que es material suma al stock al guardar.
  const OTRAS_G = ['anuncios', 'envios', 'herramientas', 'hilos', 'otro'];
  const GRUPO_CAT = { hebilla: 'hebillas', herraje: 'herrajes', dije: 'herrajes', otro: 'hilos' };
  const catDeLinea = (l) => l.cat || (esCuero(l.item) ? 'cuero' : GRUPO_CAT[(cosaDe(l.item) || {}).grupo] || 'otro');
  const textoLinea = (l) => (l.item ? `${esCuero(l.item) ? nombreCosa(l.item) : nombreDe(l.item)} ${cant(l.cantidad)} ${unidadDe(l.item)}` : l.detalle || catG(l.cat));
  // cuánto fue a cada categoría: con renglones, lo exacto; los gastos viejos se reparten en partes iguales
  const montosDe = (g) => (Array.isArray(g.lineas) && g.lineas.length
    ? g.lineas.map((l) => [catDeLinea(l), Number(l.monto) || 0])
    : catsDe(g).map((c) => [c, (Number(g.monto) || 0) / catsDe(g).length]));
  function lineasDe(g) {
    if (Array.isArray(g.lineas) && g.lineas.length) return g.lineas;
    const ms = movs.filter((m) => m.gasto_id === g.id);
    if (ms.length) return ms.map((m, i) => ({ item: m.item, cantidad: Number(m.cantidad), monto: i === 0 ? g.monto : '' }));
    const cs = catsDe(g), parte = Math.floor((Number(g.monto) || 0) / cs.length);
    return cs.map((c, i) => ({ cat: c, detalle: i === 0 ? g.detalle || '' : '', monto: i === cs.length - 1 ? (Number(g.monto) || 0) - parte * (cs.length - 1) : parte }));
  }
  // la foto chica de cada cosa: el cuero, la hebilla o el dije
  const fotoCosa = (k) => (esCuero(k) ? `<i class="pn-cosa__f" style="background-image:url(img/panel/cuero-${esc(idCu(k))}.jpg), url(img/cuero-${esc(idCu(k))}.jpg)"></i>`
    : fotoDe(k) ? `<i class="pn-cosa__f pn-cosa__f--obj"><img src="${fotoDe(k)}" alt="" onerror="this.remove()"></i>` : '<i class="pn-cosa__f pn-cosa__f--vacio"></i>');
  const nombreCosa = (k) => (k.startsWith('cat:') ? catG(k.slice(4)) : esRetazo(k) ? 'Retazos de ' + nombreDe(k).toLowerCase() : esCuero(k) ? 'Cuero ' + nombreDe(k).toLowerCase() : nombreDe(k));
  const queHtml = (k) => (k ? `${k.startsWith('cat:') ? '' : fotoCosa(k)}<span>${esc(nombreCosa(k))}</span><small>Cambiar</small>` : '<span class="es-vacio">Elegí qué fue</span>');
  // el selector: primero el grupo (Cueros, Hebillas… o Anuncios, Envíos…), después la cosa, con su foto y cuánto hay
  function elegirCosa(alElegir) {
    const conStock = tallerListo && !falta13;
    const grupos = conStock ? [['cuero', 'Cuero en rollo', cueros.filter(enRollo)], ['retazo', 'Retazos', cueros.filter(enRetazo).map(retazoDe)], ...GRUPOS.filter(([g]) => g !== 'cuero').map(([g, n]) => [g, n === 'Otros' ? 'Otros materiales' : n, materiales.filter((m) => m.grupo === g)])].filter((x) => x[2].length) : [];
    const otras = conStock ? OTRAS_G : CATS_G.map(([id]) => id);
    const z = document.createElement('div'); z.className = 'pn-pick'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'Elegí qué fue');
    const hayDe = (m, g) => (m.cantidad == null ? '' : `Hay ${cant(m.cantidad)} ${g === 'cuero' ? 'm²' : g === 'retazo' ? 'g' : unidadMat(m)}`);
    const paso1 = () => `<div class="pn-pick__cab"><h3>¿Qué fue?</h3><button type="button" class="pn-pick__x" data-pk-cerrar aria-label="Cerrar">×</button></div>
      ${grupos.length ? `<p class="pn-pick__t">Materiales <small>suman al stock</small></p><div class="pn-pick__grupos">${grupos.map(([g, n, l]) => `<button type="button" class="pn-pick__g" data-pk-grupo="${g}">${fotoCosa(g === 'cuero' || g === 'retazo' ? 'cuero:' + l[0].id : l[0].id)}<span><b>${n}</b><small>${l.length} ${l.length === 1 ? 'opción' : 'opciones'}</small></span></button>`).join('')}</div>` : ''}
      <p class="pn-pick__t">Otras cosas</p><div class="pn-pick__otras">${otras.map((c) => `<button type="button" data-pk-cosa="cat:${c}">${esc(catG(c))}</button>`).join('')}</div>`;
    const paso2 = (g) => {
      const [, n, l] = grupos.find((x) => x[0] === g);
      return `<div class="pn-pick__cab"><button type="button" class="pn-link" data-pk-volver>Volver</button><h3>${n}</h3><button type="button" class="pn-pick__x" data-pk-cerrar aria-label="Cerrar">×</button></div>
        ${l.length > 8 ? `<input class="pn-buscar pn-pick__buscar" type="search" placeholder="Buscar" data-pk-buscar aria-label="Buscar">` : ''}
        <div class="pn-pick__items">${l.map((m) => { const k = g === 'cuero' ? 'cuero:' + m.id : g === 'retazo' ? 'retazo:' + m.id : m.id; return `<button type="button" class="pn-pick__i" data-pk-cosa="${esc(k)}" data-pk-n="${esc(m.nombre.toLowerCase())}">${fotoCosa(k)}<b>${esc(m.nombre)}</b><small>${hayDe(m, g)}</small></button>`; }).join('')}</div>`;
    };
    const caja = document.createElement('div'); caja.className = 'pn-pick__in'; z.appendChild(caja);
    caja.innerHTML = paso1();
    const cerrar = () => { z.remove(); document.removeEventListener('keydown', tecla, true); };
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } };
    z.addEventListener('click', (e) => {
      if (e.target === z || e.target.closest('[data-pk-cerrar]')) { cerrar(); return; }
      if (e.target.closest('[data-pk-volver]')) { caja.innerHTML = paso1(); return; }
      const gr = e.target.closest('[data-pk-grupo]'); if (gr) { caja.innerHTML = paso2(gr.dataset.pkGrupo); const b = $('[data-pk-buscar]', caja); if (b) b.focus(); return; }
      const c = e.target.closest('[data-pk-cosa]'); if (c) { cerrar(); alElegir(c.dataset.pkCosa); }
    });
    z.addEventListener('input', (e) => { if (!e.target.matches('[data-pk-buscar]')) return; const q = plano(e.target.value); $$('[data-pk-n]', caja).forEach((b) => { b.hidden = q && !plano(b.dataset.pkN).includes(q); }); });
    document.addEventListener('keydown', tecla, true); document.body.appendChild(z);
  }
  function renglon(l = {}) {
    return `<div class="pn-renglon" data-renglon>
      <div class="pn-renglon__que"><span>Qué</span><button type="button" class="pn-elegir" data-r-elegir>${queHtml(l.item || (l.cat ? 'cat:' + l.cat : ''))}</button><input type="hidden" data-r-que value="${esc(l.item || (l.cat ? 'cat:' + l.cat : ''))}"></div>
      <label class="pn-renglon__cant" data-r-cant-l><span>Cantidad <small data-r-u></small></span><input data-r-cant type="text" min="0" step="any" inputmode="decimal" value="${l.cantidad ?? ''}"></label>
      <label class="pn-renglon__det" data-r-det-l>Detalle <input data-r-det maxlength="120" value="${esc(l.detalle || '')}" placeholder="Ej.: anuncio de Instagram, 3 días"></label>
      <label class="pn-renglon__cu" data-r-cu-l><span><span data-r-cu-t>Cada uno</span> ($)</span><input data-r-cu type="text" min="0" step="any" inputmode="decimal" value="${l.item && l.cantidad > 0 && l.monto ? Number((l.monto / l.cantidad * (unidadDe(l.item) === 'g' ? 1000 : 1)).toFixed(2)) : ''}"></label>
      <label class="pn-renglon__monto"><span>Total ($)</span><input data-r-monto type="text" min="0" step="any" inputmode="decimal" value="${l.monto ?? ''}"></label>
      <button type="button" class="pn-mat__x" data-r-quitar aria-label="Quitar renglón">×</button>
    </div>`;
  }
  function abrirGasto(g, volver) {
    const nuevo = !g; g = g || { fecha: hoy(), monto: '', categoria: '', detalle: '', ticket: null };
    let ticket = g.ticket;
    const notaVieja = g.lineas && g.lineas.length && g.detalle === g.lineas.map(textoLinea).join(', ').slice(0, 300) ? '' : (Array.isArray(g.lineas) && g.lineas.length ? g.detalle || '' : '');
    abrirHoja(`
      <p class="pn-hoja__cod">${nuevo ? 'Gasto nuevo' : 'Gasto · ' + fecha(g.fecha)}</p>
      <h2 id="hoja-t">${nuevo ? 'Cargar un gasto' : esc(g.detalle || catG(g.categoria))}</h2>
      <form data-form-gasto>
        <div class="pn-bloque">
          <div class="pn-ticket" data-ticket-caja></div>
        </div>
        <div class="pn-bloque">
          <div class="pn-bloque__fila"><h3 class="pn-bloque__t">Qué se compró</h3><label class="pn-gasto__fecha">Fecha <input name="fecha" type="date" required value="${g.fecha}"></label></div>
          <div class="pn-renglones" data-renglones>${(nuevo ? [{}] : lineasDe(g)).map(renglon).join('')}</div>
          <div class="pn-renglones__pie"><button class="pn-link" type="button" data-r-mas>Agregar otro renglón</button><p class="pn-renglones__tot">Total <b data-r-total>$0</b></p></div>
          <p class="pn-err" data-r-err></p>
        </div>
        <div class="pn-bloque">
          <h3 class="pn-bloque__t">Quién lo pagó</h3>
          <div class="pn-seg" role="radiogroup" aria-label="Quién lo pagó">${[['negocio', 'Plata del negocio'], ...[...new Set([...REPARTO.map(([n]) => n), ...(g.pago ? [g.pago] : [])])].map((n) => [n, n])].map(([v, n]) => `<label><input type="radio" name="pago" value="${esc(v)}" ${nuevo ? '' : (g.pago || 'negocio') === v ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div>
          <p class="pn-err" data-pago-err></p>
        </div>
        <div class="pn-bloque">
          <label class="pn-ancho">Nota (opcional) <input name="nota" maxlength="300" value="${esc(nuevo ? '' : Array.isArray(g.lineas) && g.lineas.length ? notaVieja : '')}" placeholder="Ej.: compra en la curtiembre de Colonia"></label>
        </div>
        <div class="pn-pie">
          <button class="pn-btn" type="submit">${nuevo ? 'Guardar gasto' : 'Guardar'}</button>
          ${nuevo ? '' : '<div class="pn-pie__links"><button class="pn-link pn-link--peligro" type="button" data-borrar-gasto>Borrar</button></div>'}
        </div>
      </form>`);
    const f = $('[data-form-gasto]', cuerpo), tc = $('[data-ticket-caja]', cuerpo), rc = $('[data-renglones]', cuerpo);
    const pintarT = () => {
      tc.innerHTML = ticket
        ? `<button type="button" class="pn-ticket__foto" data-ticket-grande aria-label="Ver el ticket en grande"><img data-ticket="${esc(ticket)}" alt="Ticket"></button><div class="pn-ticket__acc"><label class="pn-link">Cambiar foto<input type="file" accept="image/*" data-ticket-subir hidden></label><button class="pn-link" type="button" data-ticket-quitar>Quitar</button></div>`
        : '<label class="pn-subir pn-subir--ticket">Sacar foto del ticket<input type="file" accept="image/*" data-ticket-subir hidden></label>';
      pintarTickets(tc);
    };
    pintarT();
    tc.addEventListener('change', async (e) => {
      if (!e.target.matches('[data-ticket-subir]') || !e.target.files[0]) return;
      try { aviso('Subiendo la foto…'); ticket = await subirTicket(e.target.files[0]); pintarT(); aviso('Foto lista. Falta guardar.'); }
      catch (err) { aviso('No se pudo subir la foto. ' + errorDe(err), true); }
    });
    tc.addEventListener('click', (e) => {
      if (e.target.closest('[data-ticket-quitar]')) { ticket = null; pintarT(); return; }
      const im = e.target.closest('[data-ticket-grande]') && $('img', tc); if (im && im.src) verGrande(im.src);
    });
    // cada renglón muestra cantidad (si es material) o detalle (si es otra cosa); el total se suma solo
    const leer = () => $$('[data-renglon]', rc).map((r) => {
      const q = $('[data-r-que]', r).value, monto = num($('[data-r-monto]', r).value) || 0;
      return q.startsWith('cat:') ? { cat: q.slice(4), detalle: $('[data-r-det]', r).value.trim(), monto, r }
        : q ? { item: q, cantidad: Number($('[data-r-cant]', r).value) || 0, monto, r } : { vacio: !monto, monto, r };
    });
    const ajustar = () => {
      $$('[data-renglon]', rc).forEach((r) => {
        const q = $('[data-r-que]', r).value, mat = q && !q.startsWith('cat:'), u = mat ? unidadDe(q) : '';
        $('[data-r-cant-l]', r).hidden = !mat; $('[data-r-det-l]', r).hidden = mat; $('[data-r-cu-l]', r).hidden = !mat;
        $('[data-r-u]', r).textContent = u && u !== 'u.' ? `(${u})` : '';
        $('[data-r-cu-t]', r).textContent = u === 'u.' ? 'Cada uno' : u === 'g' ? 'El kg' : 'El ' + u;
      });
      $('[data-r-total]', cuerpo).textContent = money(leer().reduce((t, l) => t + l.monto, 0));
    };
    // precio de cada uno × cantidad = total; si se escribe el total, se calcula el de cada uno (los retazos van por kg)
    const porU = (r) => (unidadDe($('[data-r-que]', r).value) === 'g' ? 1000 : 1);
    rc.addEventListener('input', (e) => {
      const r = e.target.closest('[data-renglon]'); if (!r) return;
      const cant = Number($('[data-r-cant]', r).value) || 0, cu = $('[data-r-cu]', r), tot = $('[data-r-monto]', r);
      if ((e.target === cu || e.target.matches('[data-r-cant]')) && cu.value !== '' && cant > 0) tot.value = Math.round(Number(cu.value) * cant / porU(r));
      else if (e.target === tot && cant > 0 && tot.value !== '') cu.value = Number((Number(tot.value) / cant * porU(r)).toFixed(2));
      ajustar();
    });
    rc.addEventListener('change', ajustar);
    rc.addEventListener('click', (e) => {
      const el = e.target.closest('[data-r-elegir]');
      if (el) { const r = el.closest('[data-renglon]'); elegirCosa((k) => { $('[data-r-que]', r).value = k; el.innerHTML = queHtml(k); ajustar(); const sig = $(k.startsWith('cat:') ? '[data-r-det]' : '[data-r-cant]', r); if (sig) sig.focus(); }); return; }
    });
    rc.addEventListener('click', (e) => { const q = e.target.closest('[data-r-quitar]'); if (q) { q.closest('[data-renglon]').remove(); if (!$('[data-renglon]', rc)) rc.insertAdjacentHTML('beforeend', renglon()); ajustar(); } });
    $('[data-r-mas]', cuerpo).addEventListener('click', () => { rc.insertAdjacentHTML('beforeend', renglon()); ajustar(); $$('[data-r-elegir]', rc).pop().click(); });
    ajustar();
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const err = $('[data-r-err]', f), ls = leer().filter((l) => !l.vacio);
      const mal = ls.find((l) => (!l.item && !l.cat) || !(l.monto > 0) || (l.item && !(l.cantidad > 0)));
      if (!ls.length || mal) {
        err.textContent = !ls.length ? 'Agregá qué se compró.' : !mal.item && !mal.cat ? 'Elegí qué fue en cada renglón.' : mal.item && !(mal.cantidad > 0) ? `Poné cuánto entró de ${nombreDe(mal.item).toLowerCase()}.` : 'Poné cuánto salió cada renglón.';
        if (mal) (!mal.item && !mal.cat ? $('[data-r-elegir]', mal.r) : $('[data-r-monto]', mal.r)).focus();
        return;
      }
      err.textContent = '';
      const pg = (f.querySelector('[name=pago]:checked') || {}).value;
      if (!pg) { $('[data-pago-err]', f).textContent = 'Marcá quién lo pagó.'; return; }
      $('[data-pago-err]', f).textContent = '';
      const lineas = ls.map((l) => (l.item ? { item: l.item, cantidad: l.cantidad, monto: l.monto } : { cat: l.cat, detalle: l.detalle || null, monto: l.monto }));
      const nota = f.nota.value.trim();
      const datos = { monto: lineas.reduce((t, l) => t + l.monto, 0), fecha: f.fecha.value, categoria: [...new Set(lineas.map(catDeLinea))].join(','),
        detalle: (nota || lineas.map(textoLinea).join(', ')).slice(0, 300), lineas, ticket: ticket || null, pago: pg === 'negocio' ? null : pg };
      try {
        let gid = g.id;
        if (nuevo) { const [r] = await api('gastos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(datos) }); gastos.unshift(r); gid = r.id; }
        else { const [r] = await api(`gastos?id=eq.${g.id}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(datos) }); Object.assign(g, r); }
        // lo que es material entra al stock: se reemplazan los movimientos de este gasto (la base corrige lo que hay)
        if (tallerListo && !falta13) {
          const L = lineas.filter((l) => l.item).map((l) => ({ item: l.item, cantidad: l.cantidad })), antes = movs.filter((m) => m.gasto_id === gid);
          const igual = antes.length === L.length && L.every((x) => antes.some((m) => m.item === x.item && Number(m.cantidad) === x.cantidad));
          if (!igual) {
            if (antes.length) await api(`movimientos?gasto_id=eq.${gid}`, { method: 'DELETE' });
            movs = movs.filter((m) => m.gasto_id !== gid);
            if (L.length) movs.unshift(...await api('movimientos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(L.map((x) => ({ ...x, tipo: 'compra', gasto_id: gid, fecha: datos.fecha, nota: datos.detalle }))) }));
            await cargarStock();
          }
        }
        gastos.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || b.id - a.id);
        const entro = lineas.some((l) => l.item);
        finMes = datos.fecha.slice(0, 7); pintarFin(); if (volver) abrirDetalleFin(volver); else cerrarHoja(); aviso((nuevo ? 'Gasto cargado.' : 'Guardado.') + (entro ? ' Lo comprado ya está en el stock.' : ''));
      } catch (e2) { aviso(/lineas/.test(errorDe(e2)) ? 'Falta correr en Supabase el SQL del paso 24.' : errorDe(e2), true); }
    });
    const borrar = $('[data-borrar-gasto]', cuerpo);
    if (borrar) borrar.addEventListener('click', async () => {
      if (!confirm(`¿Borrar este gasto de ${money(g.monto)}? No se puede deshacer.${movs.some((m) => m.gasto_id === g.id) ? ' Lo que sumó al stock se descuenta.' : ''}`)) return;
      try {
        await api(`gastos?id=eq.${g.id}`, { method: 'DELETE' });
        if (g.ticket && !/^https:/.test(g.ticket)) fetch(`${URL_}/storage/v1/object/tickets/${g.ticket}`, { method: 'DELETE', headers: { apikey: KEY, Authorization: `Bearer ${await token()}` } }).catch(() => {});
        gastos = gastos.filter((x) => x.id !== g.id); if (movs.some((m) => m.gasto_id === g.id)) { movs = movs.filter((m) => m.gasto_id !== g.id); cargarStock().catch(() => {}); }
        pintarFin(); if (volver) abrirDetalleFin(volver); else cerrarHoja(); aviso('Gasto borrado.');
      } catch (err) { aviso(errorDe(err), true); }
    });
  }

  /* =========================================================
     VENTAS: qué se vende, de dónde llegan los pedidos y quiénes compran
     ========================================================= */
  let vtPer = 90, vtVista = 'numeros', cliBusca = '', nombresVt = null;
  async function cargarVentas() {
    await Promise.all([traerPedidos(), cargarStock().catch(() => {})]);   // el stock dice de qué está hecha cada pieza de la tienda
  }
  async function cargarNombres() {
    if (nombresVt) return;
    const [cs, ps] = await Promise.all([api('cueros?select=id,nombre').catch(() => []), api('precios?select=id,nombre').catch(() => [])]);
    nombresVt = {}; cs.forEach((c) => { nombresVt['cuero:' + c.id] = c.nombre; }); ps.forEach((x) => { nombresVt[x.id] = x.nombre; });
  }
  const lindo = (id) => String(id || '').replace(/-/g, ' ').replace(/^./, (l) => l.toUpperCase());
  const nombreCuero = (id) => (nombresVt && nombresVt['cuero:' + id]) || lindo(id);
  const nombreHebilla = (id) => (nombresVt && nombresVt['hebilla:' + id]) || lindo(id);
  // qué pieza es, a partir de lo que guardó el pedido
  function tipoPieza(i) {
    const n = String(i.nombre || '').toLowerCase(), a = i.armado && i.armado.st;
    if (a && i.armado.p === 'cinto') return a.tipo === 'decorativo' ? 'Fajas' : 'Cintos funcionales';
    if (/faja/.test(n)) return 'Fajas';
    if (/cinto/.test(n)) return 'Cintos funcionales';
    if (/tarjeter/.test(n)) return 'Tarjeteros';
    if (/lentes/.test(n)) return 'Estuches de lentes';
    if (/llaver/.test(n)) return 'Llaveros';
    if (/pulser/.test(n)) return 'Pulseras';
    if (/collar/.test(n)) return 'Collares';
    if (/portafueg|encendedor/.test(n)) return 'Portafuegos';
    return 'Otras';
  }
  // los cueros y hebillas que eligió en el armador
  const cuerosDe = (i) => { const st = (i.armado && i.armado.st) || {}; return [st.cuero, st.cuero2, ...(Array.isArray(st.cueros) ? st.cueros : [])].filter((x) => x && typeof x === 'string'); };
  const tientoDe = (i) => {
    const st = (i.armado && i.armado.st) || {}, pz = i.armado && i.armado.p;
    const tr = (pz === 'llavero' && st.trenzado === 'si') || (pz === 'pulsera' && st.modelo === 'trenzada') || (pz === 'collar' && (st.trenzado === 'uno' || st.trenzado === 'ambos'));
    return tr && typeof st.cuero2 === 'string' && st.cuero2 ? st.cuero2 : null;
  };
  // el cuero que se descuenta: sin el tiento del trenzado
  const cuerosUso = (i) => (tientoDe(i) ? cuerosDe({ ...i, armado: { ...i.armado, st: { ...i.armado.st, cuero2: null } } }) : cuerosDe(i));
  const hebillaDe = (i) => { const st = (i.armado && i.armado.st) || {}; return st.hebilla && st.cierre !== 'broches' ? st.hebilla : null; };
  // para Ventas también cuentan las piezas de la tienda. El cuero sale de sus materiales si está puesto cuál es
  // («Cebra», no «Retazos»); si no, del nombre de la pieza («Faja roja y cebra»)
  const piezaSt = (i) => (i.tipo === 'stock' && (stock || []).find((x) => x.id === i.id)) || null;
  const OTROS_COLORES = { chocolate: 'Chocolate', marron: 'Marrón', turquesa: 'Turquesa', gris: 'Gris', peltre: 'Peltre', plomo: 'Plomo', 'croco plomo': 'Croco plomo', 'verde agua': 'Verde agua', 'croco verde agua': 'Croco verde agua', 'gamuza gris': 'Gamuza gris' };   // los que no están en el armador
  const COMO_DICE = { 'cow print': 'vaca', 'negro charol': 'negro', 'turquesa de gamuza': 'gamuza-turquesa', 'croco con bordo': 'croco-bordo' };
  const masc = (t) => plano(t).replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(negr|blanc|roj|plate?ad|dorad|metalizad|envejecid|lavad|rosad)(?:a|as|os)\b/g, '$1o').replace(/\s+/g, ' ').trim();
  function cuerosDeNombre(nombre) {
    // las estrellas y la hebilla no son el cuero
    let t = ' ' + masc(nombre).replace(/\b(con|y) (estrellas|tachas|hebilla|costura|dije)( (dorado|plateado|cobre|bronce|natural|suela|marron|azul|negro|bordo))?\b/g, ' ') + ' ';
    const dic = [...((window.DT && window.DT.cueros) || []).map((c) => [masc(c.name), c.id]), ...cueros.map((c) => [masc(c.nombre), c.id]), ...Object.keys(OTROS_COLORES).map((k) => [k, 'otro:' + k]), ...Object.entries(COMO_DICE)].sort((a, b) => b[0].length - a[0].length);
    const hay = [];
    dic.forEach(([n, id]) => { const at = n ? t.indexOf(' ' + n + ' ') : -1; if (at < 0) return; hay.push([at, id]); t = t.slice(0, at + 1) + '#'.repeat(n.length) + t.slice(at + 1 + n.length); });
    return [...new Set(hay.sort((a, b) => a[0] - b[0]).map((x) => x[1]))].slice(0, 2);
  }
  function cuerosVt(i) {
    if (i.armado) return cuerosDe(i);
    if (i.tipo !== 'stock') return [];
    const sk = piezaSt(i), ms = [...new Set(((sk && sk.materiales) || []).map((x) => String(x.m)).filter((m) => m.startsWith('cuero:')).map((m) => m.slice(6)))];
    return ms.length ? ms : cuerosDeNombre((sk && sk.name) || i.nombre || '');
  }
  function hebillaVt(i) {
    if (i.armado) return hebillaDe(i);
    const h = ((piezaSt(i) || {}).materiales || []).map((x) => String(x.m)).find((m) => m.startsWith('hebilla-'));
    return h ? h.slice(8) : null;
  }
  const nombreCueroVt = (id) => (id.startsWith('otro:') ? OTROS_COLORES[id.slice(5)] : nombreCuero(id));
  const nombreHebillaVt = (id) => { if (id === 'otra') return 'Otra hebilla'; const m = nombresVt && nombresVt['hebilla:' + id] ? null : mat('hebilla-' + id); return m ? m.nombre.replace(/^Hebilla /i, '').replace(/^./, (l) => l.toUpperCase()) : nombreHebilla(id); };
  const precioDe = (p) => p.precio_final ?? p.total_max ?? 0;
  const clave = (p) => waNum(p.telefono) || String(p.nombre || '').trim().toLowerCase();
  function contarPor(xs, fn) {
    const m = new Map();
    xs.forEach((x) => [].concat(fn(x) || []).forEach((k) => { const r = m.get(k.k) || { n: k.n, c: 0, v: 0 }; r.c += k.c || 1; r.v += k.v || 0; m.set(k.k, r); }));
    return [...m.values()].sort((a, b) => b.c - a.c || b.v - a.v);
  }

  function pintarVentas() {
    $$('[data-vt-vista]').forEach((b) => b.setAttribute('aria-selected', b.dataset.vtVista === vtVista));
    $('[data-vt-numeros]').hidden = vtVista !== 'numeros'; $('[data-vt-clientes]').hidden = vtVista !== 'clientes';
    $('[data-vt-per]').hidden = vtVista !== 'numeros';
    if (vtVista === 'clientes') { pintarClientes(); return; }
    const desde = vtPer ? new Date(Date.now() - vtPer * 864e5).toISOString() : '';
    const ps = pedidos.filter((p) => p.estado !== 'cancelado' && String(p.creado) >= desde);
    const vendido = ps.reduce((s, p) => s + precioDe(p), 0);
    const veces = contarPor(pedidos.filter((p) => p.estado !== 'cancelado'), (p) => ({ k: clave(p), n: p.nombre }));
    const repiten = veces.filter((x) => x.c > 1).length;
    const canc = pedidos.filter((p) => p.estado === 'cancelado' && String(p.creado) >= desde).length;
    // contra el período anterior del mismo largo (los 3 meses anteriores, etc.)
    const NOMBRE_PER = { 30: 'los 30 días anteriores', 90: 'los 3 meses anteriores', 365: 'el año anterior' };
    const antes = vtPer ? pedidos.filter((p) => p.estado !== 'cancelado' && String(p.creado) >= new Date(Date.now() - 2 * vtPer * 864e5).toISOString() && String(p.creado) < desde) : [];
    const vendAntes = antes.reduce((s, p) => s + precioDe(p), 0);
    const comparar = (ahora, prev, otro) => {
      if (!vtPer) return otro;
      if (!prev) return ahora ? `Nada para comparar con ${NOMBRE_PER[vtPer]}` : otro;
      const d = Math.round((ahora - prev) / prev * 100);
      return d === 0 ? `Igual que ${NOMBRE_PER[vtPer]}` : `${Math.abs(d)}% ${d > 0 ? 'más' : 'menos'} que ${NOMBRE_PER[vtPer]}`;
    };
    const subida = (ahora, prev) => (vtPer && prev ? (ahora > prev ? ' pn-cifra__s--sube' : ahora < prev ? ' pn-cifra__s--baja' : '') : '');
    const conClase = (html, cl) => (cl ? html.replace('class="pn-cifra__s"', `class="pn-cifra__s${cl}"`) : html);
    $('[data-vt-cifras]').innerHTML = conClase(cifra(ps.length, 'Pedidos', comparar(ps.length, antes.length, canc ? `Y ${canc} cancelado${canc > 1 ? 's' : ''}` : 'Sin contar cancelados'), 'oscura'), subida(ps.length, antes.length))
      + conClase(cifra(vendido, 'Vendido', comparar(vendido, vendAntes, 'Precio acordado, o el de la web'), '', true), subida(vendido, vendAntes))
      + conClase(cifra(ps.length ? Math.round(vendido / ps.length) : 0, 'Por pedido', comparar(ps.length ? vendido / ps.length : 0, antes.length ? vendAntes / antes.length : 0, 'Lo que gasta cada cliente, en promedio'), '', true), subida(ps.length ? vendido / ps.length : 0, antes.length ? vendAntes / antes.length : 0))
      + cifra(repiten, 'Vuelven a comprar', `De ${veces.length} clientes en total`);
    const items = ps.flatMap((p) => (p.items || []).map((i) => ({ ...i, p })));
    const ORIG = { web: 'La web', whatsapp: 'WhatsApp', instagram: 'Instagram', 'en persona': 'En persona', otro: 'Otro' };
    const caja = (t, sub, filas, dinero, nota) => { const tope = Math.max(1, ...filas.map((x) => x.c)); return `<div class="pn-caja"><div class="pn-caja__t"><h2>${t}</h2></div>${sub ? `<p class="pn-caja__sub">${sub}</p>` : ''}${filas.some((x) => x.c)
      ? `<div class="pn-rank">${filas.slice(0, 8).map((x) => `<div class="pn-rank__f${x.c === tope && filas.length > 2 ? ' es-top' : ''}"><span class="pn-rank__n">${esc(x.n)}</span><span class="pn-rank__b"><i style="width:${x.c / tope * 100}%"></i></span><span class="pn-rank__v">${x.c}${dinero && x.v ? `<small>${money(x.v)}</small>` : ''}</span></div>`).join('')}</div>${nota ? `<p class="pn-rank__nota">${nota}</p>` : ''}`
      : '<p class="pn-vacio pn-vacio--chico">Todavía no hay datos en este período.</p>'}</div>`; };

    // cuándo entran: solo los de la web (los cargados a mano tienen la hora en que se cargaron), en hora de Uruguay
    const HORA = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Montevideo', weekday: 'short', hour: 'numeric', hourCycle: 'h23' });
    const cuandoDe = (p) => { const pt = Object.fromEntries(HORA.formatToParts(new Date(p.creado)).map((x) => [x.type, x.value])); return { d: pt.weekday, h: +pt.hour }; };
    const todos = ps.map(cuandoDe), web = ps.filter((p) => p.origen === 'web').map(cuandoDe);   // la hora solo es exacta en los de la web
    const DIAS = [['Mon', 'Lunes'], ['Tue', 'Martes'], ['Wed', 'Miércoles'], ['Thu', 'Jueves'], ['Fri', 'Viernes'], ['Sat', 'Sábado'], ['Sun', 'Domingo']];
    const FRANJAS = [['Mañana (6 a 12)', 6, 12], ['Tarde (12 a 19)', 12, 19], ['Noche (19 a 24)', 19, 24], ['Madrugada (0 a 6)', 0, 6]];
    const porDia = DIAS.map(([k, n]) => ({ n, c: todos.filter((x) => x.d === k).length }));
    const porFranja = FRANJAS.map(([n, a, z]) => ({ n, c: web.filter((x) => x.h >= a && x.h < z).length }));
    const mejor = (xs) => { const t = Math.max(...xs.map((x) => x.c)); const m = xs.filter((x) => x.c === t && t > 0); return m.length === 1 ? m[0].n : ''; };
    const mDia = mejor(porDia), mFr = mejor(porFranja);
    const fraseCuando = todos.length < 5 ? `Con ${todos.length} pedido${todos.length === 1 ? '' : 's'} todavía es poco para sacar conclusiones.`
      : mDia || mFr ? `Entran más ${mDia ? 'los ' + ({ Sábado: 'sábados', Domingo: 'domingos' }[mDia] || mDia.toLowerCase()) : ''}${mDia && mFr ? ', ' : ''}${mFr ? 'de ' + mFr.split(' (')[0].toLowerCase() : ''}: un buen momento para publicar o tener anuncios activos.` : '';

    // uno o dos colores; las combinaciones de dos colores. Las piezas de la tienda sin cuero reconocible se avisan abajo
    const sinCuero = [...new Set(items.filter((i) => i.tipo === 'stock' && !cuerosVt(i).length).map((i) => i.nombre))];
    // medidas en cm de todo lo que tiene medida: cintos y fajas (armados o de la tienda) y pulseras
    const PULS = { XS: '13 a 14,5 cm', S: '14,5 a 16 cm', M: '16 a 17,5 cm', L: '17,5 a 19 cm', XL: '19 a 21 cm' };
    const r5 = (n) => Math.round(n / 5) * 5;
    const medidas = contarPor(items, (i) => {
      const tp = tipoPieza(i), st = (i.armado && i.armado.st) || {}, det = (i.detalle || []).join(' · ');
      const pieza = { 'Cintos funcionales': 'Cinto', Fajas: 'Faja', Pulseras: 'Pulsera' }[tp]; if (!pieza) return null;
      const c = i.cantidad || 1;
      if (pieza === 'Pulsera') { const t = st.talle || (det.match(/talle (XS|S|M|L|XL|Regulable)/i) || [])[1]; if (!t) return null;
        return /regulable/i.test(t) ? { k: 'p-reg', n: 'Pulsera regulable', c } : { k: 'p-' + t.toUpperCase(), n: `Pulsera, ${PULS[t.toUpperCase()] || t}`, c }; }
      const sk = i.tipo === 'stock' && (stock || []).find((x) => x.id === i.id);
      // en cm (medida del cinto funcional o largo de la pieza de la tienda) o en talle (fajas y cintos por talle)
      let v = 0, cm = false;
      if (st.tipo === 'funcional' && parseInt(st.medida, 10)) { v = parseInt(st.medida, 10); cm = true; }
      else if (sk && +sk.largo) { v = +sk.largo; cm = true; }
      else v = parseInt((st.talle !== 'nose' && st.talle) || (det.match(/talle (\d+)/i) || [])[1], 10) || 0;
      if (!v && (det.match(/medida (\d+)/i) || [])[1]) { v = +det.match(/medida (\d+)/i)[1]; cm = true; }
      // si no la sabía al pedir, la que se confirmó después por WhatsApp
      if (!v && i.p && i.p.medida_ok) { const n = String(i.p.medida_ok).match(/\d+/); if (n) { v = +n[0]; cm = /cm/i.test(i.p.medida_ok) && !/talle/i.test(i.p.medida_ok); } }
      if (v) { const x = cm ? r5(v) : v; return { k: pieza + (cm ? 'cm' : 't') + x, n: cm ? `${pieza}, ${x} cm` : `${pieza}, talle ${x}`, c }; }
      return null; });
    const colores = contarPor(items, (i) => (cuerosVt(i).length > 1 ? { k: 'dos', n: 'Dos colores', c: i.cantidad || 1 } : cuerosVt(i).length ? { k: 'uno', n: 'Un solo color', c: i.cantidad || 1 } : null));
    const combos = contarPor(items.filter((i) => cuerosVt(i).length > 1), (i) => { const [a, b] = cuerosVt(i); const par = [a, b].sort(); return { k: par.join('+'), n: `${nombreCueroVt(par[0])} y ${nombreCueroVt(par[1]).toLowerCase()}`, c: i.cantidad || 1 }; });

    $('[data-vt-rankings]').innerHTML = caja('De dónde llegan', 'Pedidos y lo vendido por cada lado. En los de la web, lo que contestó el cliente a «¿Cómo nos conociste?».', contarPor(ps, (p) => (p.origen === 'web' ? { k: 'web:' + (CONOCIO[p.conocio] ? p.conocio : ''), n: CONOCIO[p.conocio] ? 'Web · ' + CONOCIO[p.conocio] : 'Web', v: precioDe(p) } : { k: p.origen, n: ORIG[p.origen] || p.origen, v: precioDe(p) })), true)
      + caja('Qué piezas', 'Cuántas se pidieron de cada una.', contarPor(items, (i) => ({ k: tipoPieza(i), n: tipoPieza(i), c: i.cantidad || 1 })), false)
      + caja('Qué días entran', 'Todos los pedidos, por día de la semana.', porDia, false, fraseCuando)
      + caja('A qué hora', 'Pedidos de la web, en hora de Uruguay.', porFranja, false)
      + caja('Qué cueros', 'En las piezas armadas y en las de la tienda.', contarPor(items, (i) => cuerosVt(i).map((c) => ({ k: c, n: nombreCueroVt(c), c: i.cantidad || 1 }))), false,
        sinCuero.length ? `Sin contar ${esc(lista(sinCuero))}: poné su cuero en Tienda, en los materiales de la pieza.` : '')
      + caja('Uno o dos colores', 'En las piezas armadas y en las de la tienda.', colores, false)
      + caja('Combinaciones', 'Los dos cueros que más se piden juntos.', combos, false)
      + caja('Medidas', 'Cintos, fajas y pulseras, de la web y de la tienda: para tener cuero y hebillas listos.', medidas, false)
      + caja('Qué hebillas', 'En los cintos y fajas, armados y de la tienda.', contarPor(items, (i) => { const h = hebillaVt(i); return h ? { k: h, n: nombreHebillaVt(h), c: i.cantidad || 1 } : null; }), false);
    if (animar) { contar($('[data-vt-cifras]')); animar = false; }
  }

  function clientes() {
    const m = new Map();
    [...pedidos].sort((a, b) => String(a.creado).localeCompare(String(b.creado))).forEach((p) => {
      const k = clave(p); if (!k) return;
      const c = m.get(k) || { nombre: p.nombre, tel: p.telefono, ps: [], total: 0, piezas: new Set() };
      c.nombre = p.nombre || c.nombre; c.tel = p.telefono || c.tel; c.mail = p.email || c.mail; c.ps.push(p);
      if (p.estado !== 'cancelado') { c.total += precioDe(p); (p.items || []).forEach((i) => c.piezas.add(i.nombre)); }
      m.set(k, c);
    });
    return [...m.values()].sort((a, b) => String(b.ps[b.ps.length - 1].creado).localeCompare(String(a.ps[a.ps.length - 1].creado)));
  }
  let cliFiltrados = [];
  function pintarClientes() {
    const q = cliBusca.toLowerCase().replace(/\s+/g, '');
    cliFiltrados = clientes().filter((c) => !q || `${c.nombre}${c.tel}${c.mail || ''}`.toLowerCase().replace(/\s+/g, '').includes(q));
    $('[data-cli-lista]').innerHTML = cliFiltrados.length ? `<div class="pn-cli pn-cli--cab"><span>Cliente</span><span>Compró</span><span>Pedidos</span><span>Total</span><span>Último</span><span></span></div>` + cliFiltrados.map((c, i) => {
      const ult = c.ps[c.ps.length - 1], vivos = c.ps.filter((p) => p.estado !== 'cancelado').length;
      return `<div class="pn-cli" style="--i:${Math.min(i, 20)}">
        <button type="button" class="pn-cli__n" data-abrir="${ult.id}"><b>${esc(c.nombre)}</b><span>${esc([c.tel || 'Sin teléfono', c.mail].filter(Boolean).join(' · '))}</span></button>
        <span class="pn-cli__que">${esc([...c.piezas].slice(0, 4).join(' · '))}</span>
        <span class="pn-cli__c">${vivos ? `${vivos} ${vivos === 1 ? 'pedido' : 'pedidos'}` : 'Canceló'}</span>
        <span class="pn-cli__t">${money(c.total)}</span>
        <span class="pn-cli__f">${fecha(ult.creado)}</span>
        <span class="pn-cli__wa">${c.tel ? `<a class="pn-link" href="https://wa.me/${waNum(c.tel)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</span>
      </div>`;
    }).join('') : `<p class="pn-vacio">${q ? 'No encontramos ese cliente.' : 'Todavía no hay clientes.'}</p>`;
  }
  $('[data-vt-per]').addEventListener('change', (e) => { vtPer = +e.target.value; animar = true; pintarVentas(); });
  $('[data-vt-vistas]').addEventListener('click', (e) => { const b = e.target.closest('[data-vt-vista]'); if (b) { vtVista = b.dataset.vtVista; animar = true; pintarVentas(); } });
  $('[data-cli-buscar]').addEventListener('input', (e) => { cliBusca = e.target.value; pintarClientes(); });
  $('[data-vt-clientes]').addEventListener('click', (e) => { const a = e.target.closest('[data-abrir]'); if (a) abrir(+a.dataset.abrir); });
  $('[data-cli-copiar]').addEventListener('click', () => {
    const con = cliFiltrados.filter((c) => c.tel), t = con.map((c) => `${c.nombre}: ${c.tel}`).join('\n');
    if (!t) { aviso('No hay teléfonos para copiar.', true); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => aviso(`Copiados ${con.length} teléfonos.`), () => prompt('Copiá la lista:', t));
  });

  /* =========================================================
     MATERIALES: cuánto hay en el taller, qué se está terminando y qué hace falta para los pedidos en curso
     ========================================================= */
  const sinStock = () => materiales.length && !('cantidad' in materiales[0]);
  async function cargarMat() {
    await Promise.all([cargarStock(), cargarVentas(),
      api('precios?select=id,en_web&grupo=eq.hebilla').then((rs) => { hebWeb = {}; rs.forEach((x) => { hebWeb[x.id.slice(8)] = x.en_web !== false; }); }).catch(() => { hebWeb = null; })]);   // sin el paso 27: sin casilla
    await cargarTaller(true);
  }
  let hebWeb = null;   // hebilla → ¿se ofrece en «Armá el tuyo»?
  const hebDeMat = (m) => (m.grupo === 'hebilla' && hebWeb && m.id.startsWith('hebilla-') && m.id.slice(8) in hebWeb ? m.id.slice(8) : null);
  let cuFiltro = '';
  // filtrar los cueros por color y por tipo, varios a la vez (se adivinan por el nombre)
  const cuSel = { color: new Set(), tipo: new Set(), q: '' };
  const sinTilde = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const COLORES = [['Estampados', /cebra|vaca|leopardo|jaguar|tigre|bambi|print|serpiente|animal|cheetah/], ['Plateado y dorado', /platead|dorad|bronce|\boro\b|plata/], ['Gris', /peltre|rata|gris/],
    ['Negro', /negro/], ['Blanco y crema', /blanco|crema|beige|hueso/], ['Rosa y fucsia', /rosa|fucsia|fuxia|coral/], ['Rojo y bordó', /rojo|bordo/], ['Violeta', /violeta|lila/],
    ['Azul y celeste', /azul|celeste/], ['Verde y turquesa', /verde|turquesa|petroleo|oliva|lima/], ['Marrón', /marron|chocolate|suela|tabaco|camel|habano/]];
  const TIPOS = [['Croco', /croco|lagarto|serpiente|reptil/], ['Con pelo', /cebra|vaca|leopardo|jaguar|tigre|bambi|print|pelo|cheetah/], ['Gamuza', /gamuza/],
    ['Charol', /charol/], ['Metalizado', /metaliz|platead|dorad|peltre|bronce|brillo/], ['Común', /./]];
  const TONO = { 'Negro': '#1c1410', 'Marrón': '#6e4429', 'Blanco y crema': '#efe5cf', 'Rojo y bordó': '#86242c', 'Rosa y fucsia': '#c24a7c', 'Azul y celeste': '#36598f',
    'Verde y turquesa': '#2f6f62', 'Violeta': '#6f5590', 'Gris': '#8b857d', 'Plateado y dorado': 'linear-gradient(135deg, #e4e2dd 0 45%, #b8955a 55% 100%)',
    'Estampados': 'repeating-linear-gradient(135deg, #1c1410 0 3px, #efe5cf 3px 6px)', 'Otros': '#c9bfb2' };
  // el tono de cada cuero: sacado de su foto (o elegido a mano si no tiene una buena); los de pelo y estampados muestran la foto chiquita
  const TONOS_CU = {"vaca":"#cab194","negro":"#2e2924","suela":"#9e6b4f","verde":"#457158","gamuza-verde":"#4f8f5e","bambi":"#68584e","bordo":"#6e2230","celeste":"#a9c4e8","rojo-brillo":"#b53e48","leopardo-claro":"#b89e80","coral":"#d0584c","rosa":"#da8a91","azul":"#3f5f86","negro-envejecido":"#2c241f","bordo-lavado":"#8e3a44","verde-petroleo":"#2f5a5e","verde-oliva":"#5f6a44","azul-charol":"#2c3566","bronce":"#9a7a52","fucsia-metalizado":"#b62896","croco-chocolate":"#5e4036","croco-suela":"#a27856","croco-rojo":"#cf2f36","croco-verde-metalizado":"#5e6a36","gamuza-azul":"#4250b8","tigre":"#a07054","blanco":"#efebe4","rojo":"#be272c","gamuza-turquesa":"#3f9aa0","gamuza-lila":"#8a6ba1","croco-verde":"#4d6d60","cebra":"#493e37","leopardo":"#9d7a58","jaguar":"#9d623a","rosado":"#d47b82","azul-marino":"#28324d","plateado":"#b4b2b5","dorado":"#d9a95a","lagarto-plateado":"#a9a9ab","croco-bordo":"#8e1a2c","serpiente":"#93806c","croco-crema":"#e3cdb2","croco-turquesa":"#3fc6cf","peltre-oscuro":"#6f6a63","croco-celeste":"#3fc6cf","marron-gastado":"#4a3a30","turquesa":"#1fb3b8","marron-oscuro":"#3e2a20","negro-brillante":"#1b1715","rosado-metalizado":"#c8318f","croco-fucsia":"#e83a6a","marron":"#6b4630","azul-oscuro-opaco":"#23304c","azul-oscuro":"#2b4f86","negro-charol-duro":"#141210","croco-peltre":"#8f8a86","negro-charol":"#16131a","croco-rosado":"#e8cdb8","croco-negro":"#1e1a1c","croco-crema-sintetico":"#e9e4dc","azul-gastado":"#2d4378","verde-lima":"#a5c23a","rojo-charol":"#c3172f","peltre":"#b9b2a6","verde-gastado":"#30443d","verde-oscuro":"#1f4a43","chocolate":"#6a3f26","gamuza-rata":"#7b675a"};
  const PELO_CU = ['vaca', 'cebra', 'leopardo', 'leopardo-claro', 'jaguar', 'tigre', 'bambi', 'serpiente'];
  const tonoCu = (m) => {
    if (PELO_CU.includes(m.id)) return `background:#8a7766 url(img/cuero-${m.id}-sm.jpg) center / 220% no-repeat`;
    if (m.id === 'print-bw') return `background:${TONO['Estampados']}`;
    const t = TONOS_CU[m.id] || TONO[claseDe(COLORES, m)], brillo = /charol|metaliz|platead|dorad|peltre|bronce|brillo/.test(sinTilde(m.id + ' ' + m.nombre));
    return `background:${brillo ? 'radial-gradient(circle at 32% 28%, rgba(255,255,255,.6), rgba(255,255,255,0) 46%), ' : ''}${t}`;
  };
  const pasaCu = (m) => (!cuSel.color.size || cuSel.color.has(claseDe(COLORES, m))) && (!cuSel.tipo.size || cuSel.tipo.has(claseDe(TIPOS, m)))
    && (!cuSel.q || sinTilde(m.nombre).includes(sinTilde(cuSel.q)));
  let cuBase = [];
  function pintarCuLista() {
    const caja = $('[data-cu-lista]'); if (!caja) return;
    const ys = cuBase.filter(pasaCu).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    caja.innerHTML = ys.length ? `<div class="pn-mfs pn-mfs--cu">${ys.map((m, i) => tarjetaMat(m, true, i)).join('')}</div>`
      : '<p class="pn-vacio pn-vacio--chico">Ningún cuero con esos filtros.</p>';
    const n = $('[data-cu-n]'); if (n) n.textContent = ys.length === cuBase.length ? `${ys.length} cueros` : `${ys.length} de ${cuBase.length}`;
  }
  let cuAbierto = null;   // qué menú del filtro está abierto: 'color' o 'tipo'
  function filtroCu() {
    const xs = cuBase, n = (dim) => cuSel[dim].size;
    const menu = (dim, L, titulo) => `<div class="pn-dd${cuAbierto === dim ? ' es-abierto' : ''}">
        <button type="button" class="pn-dd__b${n(dim) ? ' es-activo' : ''}" data-cu-menu="${dim}" aria-expanded="${cuAbierto === dim}">${titulo}${n(dim) ? `<small>${n(dim)}</small>` : ''}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg></button>
        ${cuAbierto === dim ? `<div class="pn-dd__p" role="group" aria-label="${titulo}">${L.map(([g]) => g).concat('Otros').map((g) => {
          const c = xs.filter((m) => claseDe(L, m) === g).length; if (!c) return '';
          return `<button type="button" class="pn-dd__o${cuSel[dim].has(g) ? ' es-sel' : ''}" data-cu-chip="${dim}" data-v="${esc(g)}" aria-pressed="${cuSel[dim].has(g)}"><span class="pn-dd__check"></span>${dim === 'color' ? `<i style="background:${TONO[g]}"></i>` : ''}<span>${esc(g)}</span><small>${c}</small></button>`;
        }).join('')}</div>` : ''}
      </div>`;
    const sel = [...[...cuSel.color].map((v) => ['color', v]), ...[...cuSel.tipo].map((v) => ['tipo', v])];
    return `<div class="pn-cufil__barra">
        <label class="pn-cufil__q"><input type="search" data-cu-q value="${esc(cuSel.q)}" placeholder="Buscar" aria-label="Buscar cuero por nombre"></label>
        ${menu('color', COLORES, 'Color')}${menu('tipo', TIPOS, 'Tipo')}
        <span class="pn-cufil__n" data-cu-n></span>
      </div>
      ${sel.length ? `<div class="pn-cufil__sel">${sel.map(([d, v]) => `<button type="button" class="pn-tag" data-cu-chip="${d}" data-v="${esc(v)}" aria-label="Sacar ${esc(v)}">${d === 'color' ? `<i style="background:${TONO[v]}"></i>` : ''}${esc(v)}<span aria-hidden="true">×</span></button>`).join('')}<button type="button" class="pn-link" data-cu-limpiar>Sacar filtros</button></div>` : ''}`;
  }
  function pintarCuFil() { const c = $('[data-cu-fil]'); if (c) c.innerHTML = filtroCu(); pintarCuLista(); }
  document.addEventListener('click', (e) => { if (cuAbierto && !e.target.closest('.pn-dd') && !e.target.closest('.pn-tag')) { cuAbierto = null; pintarCuFil(); } });

  const claseDe = (L, c) => { const t = sinTilde(c.id + ' ' + c.nombre); const x = L.find(([, re]) => re.test(t)); return x ? x[0] : 'Otros'; };
  const poco = (x) => x.cantidad != null && x.minimo != null && Number(x.cantidad) <= Number(x.minimo);

  function listaAvisos() {
    const L = [], va = (m, k, n, u, tipo) => { if (poco(m)) L.push({ k, n, tipo, hay: Number(m.cantidad), min: Number(m.minimo), u }); };
    cueros.forEach((c) => va(c, 'cuero:' + c.id, c.nombre, 'm²', 'Cuero en rollo'));
    cueros.forEach((c) => { const r = retazoDe(c); va(r, 'retazo:' + c.id, c.nombre, 'g', 'Retazos'); });
    materiales.filter((m) => m.grupo !== 'cuero').forEach((m) => va(m, m.id, m.nombre, m.unidad === 'unidad' ? 'u.' : m.unidad, catNombreMat(m.grupo)));
    return L;
  }

  // los materiales, por tipo; los «cuero-…» de materiales son los grupos de precio (cada cuero cuesta lo que su grupo)
  let mtGrupo = 'cuero';
  const MT_GRUPOS = [['cuero', 'Cuero en rollo'], ['retazo', 'Retazos'], ['hebilla', 'Hebillas'], ['herraje', 'Herrajes'], ['dije', 'Dijes'], ['otro', 'Otros']];
  const COMPRA = { metro: 'Por metro', retazo: 'Solo retazos' };
  const grupoCuero = (c) => (c._ret ? materiales.find((m) => m.id === 'cuero-retazo') : c.costo != null ? { id: 'propio', nombre: 'Precio propio', costo: Number(c.costo) } : c.grupo && materiales.find((m) => m.id === c.grupo)) || null;
  const nombreGrupo = (m) => m.nombre.replace(/^Cuero /i, '').replace(/[()]/g, '').replace(/^./, (l) => l.toUpperCase());
  const deGrupo = (g) => (g === 'cuero' ? cueros.filter(enRollo) : g === 'retazo' ? cueros.filter(enRetazo).map(retazoDe) : materiales.filter((m) => m.grupo === g));
  const unidadMat = (m, cu) => (cu ? (m._ret ? 'g' : 'm²') : m.unidad === 'unidad' ? 'u.' : m.unidad);
  const porUnidad = (m, cu) => (cu ? 'm²' : m.unidad === 'unidad' ? 'unidad' : m.unidad);

  // ¿la web tiene foto y textura de este cuero? (los de js/datos.js y los nuevos con foto)
  const fotoWeb = (id) => !!(window.DT && ((DT.cueros || []).some((c) => c.id === id) || (DT.cuerosConFoto || []).includes(id)));
  function tarjetaCu(m, i) {
    const k = (m._ret ? 'retazo:' : 'cuero:') + m.id, falta = sinStock(), u = m._ret ? 'g' : 'm²', g = grupoCuero(m), col = claseDe(COLORES, m), tipo = claseDe(TIPOS, m);
    const info = [alcanza(m), dura(m, k)].filter(Boolean), sin = sinNada(cueros.find((c) => c.id === m.id) || m) && m.en_web !== false;
    const precio = g && m._ret ? `${money(Math.round(Number(g.costo) * 1000 / G_M2))}<small> / kg</small>` : g ? `${money(Number(g.costo))}<small> / m²</small>` : '<span class="pn-sin">Sin precio</span>';
    return `<article class="pn-cu${poco(m) ? ' es-poco' : ''}${m.en_web === false ? ' es-fuera' : ''}" style="--i:${i}" data-hay-fila="${esc(m.id)}" data-tabla="${m._ret ? 'retazos' : 'cueros'}">
      <header class="pn-cu__cab">
        <i class="pn-cu__tono" style="${tonoCu(m)}" title="${esc(col)}"></i>
        <div class="pn-cu__t"><h3 class="pn-cu__n"><button type="button" data-ficha="${esc(k)}">${esc(m.nombre)}</button></h3>
          <p class="pn-cu__tipo">${esc(tipo)} · ${esc(col)}${!m._ret && !falta13 && m.compra ? ' · ' + esc(COMPRA[m.compra]) : ''}</p></div>
        <span class="pn-cu__precio">${precio}</span>
      </header>
      ${poco(m) ? `<p class="pn-cu__alerta">${Number(m.cantidad) <= 0 ? 'Se terminó' : 'Se está terminando'}</p>` : ''}
      <div class="pn-cu__campos">
        <label><span>Hay</span><span class="pn-cu__in"><input name="cantidad" type="text" min="0" step="any" inputmode="decimal" value="${m.cantidad ?? ''}" ${falta ? 'disabled' : ''} aria-label="Cuánto hay de ${esc(m.nombre)}"><small>${u}</small></span></label>
        <label><span>Avisar con</span><span class="pn-cu__in"><input name="minimo" type="text" min="0" step="any" inputmode="decimal" value="${m.minimo ?? ''}" ${falta ? 'disabled' : ''} aria-label="Avisar cuando queden"><small>${u}</small></span></label>
      </div>
      ${info.length ? `<p class="pn-cu__info">${info.map(esc).join('. ')}.</p>` : ''}
      ${sin ? '<p class="pn-cu__sinst">Sin stock: no se ve en la web hasta que haya más.</p>' : ''}
      ${fotoWeb(m.id) ? `<label class="pn-cu__web"><input type="checkbox" data-cu-web="${esc(m.id)}" ${m.en_web !== false ? 'checked' : ''}><span>En «Armá el tuyo»</span></label>`
        : '<p class="pn-cu__web pn-cu__web--no">Falta la foto para «Armá el tuyo»</p>'}
    </article>`;
  }
  function tarjetaMat(m, cu, i) {
    if (cu) return tarjetaCu(m, i);
    const k = cu ? (m._ret ? 'retazo:' : 'cuero:') + m.id : m.id, falta = sinStock(), u = unidadMat(m, cu), g = cu ? grupoCuero(m) : m;
    const info = (cu ? [alcanza(m), dura(m, k)] : [dura(m, k)]).filter(Boolean);
    const foto = cu ? `<span class="pn-mf__img pn-mf__img--cuero" style="background-image:url(img/panel/cuero-${esc(m.id)}.jpg), url(img/cuero-${esc(m.id)}.jpg)"></span>`
      : `<span class="pn-mf__img">${fotoDe(m.id) ? `<img src="${fotoDe(m.id)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
    const hw = cu ? null : hebDeMat(m), fuera = cu ? m.en_web === false : hw != null && !hebWeb[hw];
    const alerta = poco(m) ? `<span class="pn-mf__alerta">${Number(m.cantidad) <= 0 ? 'Se terminó' : 'Se está terminando'}</span>` : '';
    return `<article class="pn-mf${cu ? ' pn-mf--sinfoto' : ''}${poco(m) ? ' es-poco' : ''}${fuera ? ' es-fuera' : ''}" style="--i:${i}" data-hay-fila="${esc(m.id)}" data-tabla="${cu ? (m._ret ? 'retazos' : 'cueros') : 'materiales'}">
      ${cu ? '' : `<button type="button" class="pn-mf__foto" data-ficha="${esc(k)}" aria-label="Abrir la ficha de ${esc(m.nombre)}">${foto}${alerta}</button>`}
      <div class="pn-mf__cuerpo">${cu ? alerta : ''}
        <h3 class="pn-mf__n"><button type="button" data-ficha="${esc(k)}">${esc(m.nombre)}</button></h3>
        ${cu && !falta13 && !m._ret ? `<p class="pn-hay__tags"><i class="${m.compra ? 'es-' + m.compra : 'es-sin'}">${COMPRA[m.compra] || 'Sin clasificar'}</i></p>` : ''}
        <dl class="pn-mf__datos">
          <div><dt>Cuesta</dt><dd>${g && m._ret ? `${money(Math.round(Number(g.costo) * 1000 / G_M2))} <small>/ kg · todos los retazos igual</small>` : g ? `${money(Number(g.costo))} <small>/ ${porUnidad(m, cu)}${cu && g.id !== 'propio' ? ' · ' + esc(nombreGrupo(g)) : ''}</small>` : '<span class="pn-sin">Sin precio: ponelo en la ficha</span>'}</dd></div>
          ${m.proveedor ? `<div><dt>Se compra en</dt><dd>${esc(m.proveedor)}</dd></div>` : ''}
        </dl>
        ${info.length ? `<p class="pn-mf__info">${info.map(esc).join('. ')}.</p>` : ''}
        <div class="pn-mf__campos">
          <label><span>Hay</span><span class="pn-mf__in"><input name="cantidad" type="text" min="0" step="any" inputmode="decimal" value="${m.cantidad ?? ''}" ${falta ? 'disabled' : ''} aria-label="Cuánto hay de ${esc(m.nombre)}"><small>${esc(u)}</small></span></label>
          <label><span>Avisar con</span><span class="pn-mf__in"><input name="minimo" type="text" min="0" step="any" inputmode="decimal" value="${m.minimo ?? ''}" ${falta ? 'disabled' : ''} aria-label="Avisar cuando queden"><small>${esc(u)}</small></span></label>
        </div>
        ${(cu ? sinNada(cueros.find((c) => c.id === m.id) || m) : ['hebilla', 'dije'].includes(m.grupo) && m.cantidad != null && Number(m.cantidad) <= 0) && (cu ? m.en_web !== false : hw == null || hebWeb[hw]) ? '<p class="pn-mf__sinst">Sin stock: no se ve en la web hasta que haya más.</p>' : ''}
        ${cu ? `<label class="pn-check pn-mf__web"><input type="checkbox" data-cu-web="${esc(m.id)}" ${m.en_web !== false ? 'checked' : ''}> Se ofrece en «Armá el tuyo»</label>` : ''}
        ${hw != null ? `<label class="pn-check pn-mf__web"><input type="checkbox" data-heb-web="${esc(hw)}" ${hebWeb[hw] ? 'checked' : ''}> Se ofrece en «Armá el tuyo»</label>` : ''}
      </div>
    </article>`;
  }

  function pintarMat() {
    const nAv = listaAvisos().length;
    $('[data-nav-comprar]').textContent = nAv || '';
    $('[data-compras-n]').textContent = nAv || '';
    if (!hoja.hidden && $('[data-avisos-hoja]', cuerpo)) $('[data-avisos-hoja]', cuerpo).innerHTML = htmlAvisos();

    const falta = sinStock(), cu = mtGrupo === 'cuero' || mtGrupo === 'retazo', rollo = mtGrupo === 'cuero';
    const tabs = MT_GRUPOS.map(([g, n]) => {
      const xs = deGrupo(g), p = xs.filter(poco).length; if (!xs.length && g !== mtGrupo) return '';
      return `<button type="button" role="tab" aria-selected="${g === mtGrupo}" data-mt-grupo="${g}">${n}<small>${xs.length}</small>${p ? `<i class="pn-mt__poco">${p} por terminarse</i>` : ''}</button>`;
    }).join('');
    const rl = cueros.filter(enRollo), cuCuenta = (v) => rl.filter((c) => (v === 'sin' ? !c.compra : c.en_web === false)).length;
    if (!['', 'sin', 'fuera'].includes(cuFiltro)) cuFiltro = '';
    const xs = deGrupo(mtGrupo).filter((c) => !rollo || !cuFiltro || (cuFiltro === 'sin' ? !c.compra : c.en_web === false));
    $('[data-hay]').innerHTML = (falta ? '<p class="pn-falta"><b>Falta correr en Supabase el SQL del paso 12</b> (12-finanzas-y-taller.sql) para anotar cuánto hay.</p>' : '')
      + `<div class="pn-tabs pn-tabs--mt" role="tablist" aria-label="Tipo de material">${tabs}</div>`
      + (rollo && !falta13 ? `<div class="pn-tabs pn-tabs--cu" role="tablist" aria-label="Mostrar">${[['', 'Todos', rl.length], ['sin', 'Sin clasificar', cuCuenta('sin')], ['fuera', 'Fuera de la web', cuCuenta('fuera')]].map(([v, l, c]) => `<button type="button" role="tab" aria-selected="${cuFiltro === v}" data-cu-filtro="${v}">${l}<small>${c}</small></button>`).join('')}</div>` : '')
      + `<p class="pn-caja__sub pn-hay__ayuda">${mtGrupo === 'retazo' ? 'Los retazos van en gramos (se pesan). ' : rollo ? 'El cuero en rollo va en m². ' : ''}Anotá cuánto hay y con cuánto querés que te avise: se guarda solo. Tocá el nombre para ver la ficha completa.</p>`
      + (!xs.length ? '<div class="pn-mfs"><p class="pn-ayuda">Ninguno acá todavía.</p></div>'
        : cu ? '<div class="pn-cufil" data-cu-fil></div><div data-cu-lista></div>'
        : `<div class="pn-mfs">${[...xs].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((m, i) => tarjetaMat(m, cu, i)).join('')}</div>`);
    cuBase = cu ? xs : []; if (cu) pintarCuFil();
  }

  // avisos: lo que quedó por debajo de «Avisar con»; se abre aparte, desde el botón de arriba
  function htmlAvisos() {
    const L = listaAvisos(), tipos = [...new Set(L.map((x) => x.tipo))];
    if (!L.length) return '<p class="pn-vacio pn-vacio--chico">No hay avisos. Cuando algo quede por debajo de «Avisar con», aparece acá.</p>';
    return `<p class="pn-caja__sub">Lo que quedó por debajo de lo que pusiste en «Avisar con». Tocá uno para ver su ficha.</p>`
      + tipos.map((t) => `<h3 class="pn-bloque__t pn-avisos__t">${esc(t)}</h3><ul class="pn-avisos">${L.filter((x) => x.tipo === t).map((x) => `<li><button type="button" data-ficha-av="${esc(x.k)}"><b>${esc(x.n)}</b><span class="${x.hay <= 0 ? 'es-cero' : ''}">${x.hay <= 0 ? 'No queda' : `Hay ${cant(x.hay)} ${esc(x.u)}`}</span><small>Avisa con ${cant(x.min)} ${esc(x.u)}</small></button></li>`).join('')}</ul>`).join('');
  }
  $('[data-compras-abrir]').addEventListener('click', () => {
    abrirHoja(`<p class="pn-hoja__cod">Materiales</p><h2 id="hoja-t">Avisos</h2><div data-avisos-hoja>${htmlAvisos()}</div>`);
    cuerpo.onclick = (e) => { const b = e.target.closest('[data-ficha-av]'); if (b) abrirFicha(b.dataset.fichaAv); };
  });
  $('[data-vista="materiales"]').addEventListener('click', (e) => {
    const t = e.target.closest('[data-mt-grupo]'); if (t) { mtGrupo = t.dataset.mtGrupo; pintarMat(); return; }
    const ch = e.target.closest('[data-cu-chip]');
    if (ch) { const S = cuSel[ch.dataset.cuChip], v = ch.dataset.v; if (S.has(v)) S.delete(v); else S.add(v); pintarCuFil(); return; }
    const mn = e.target.closest('[data-cu-menu]'); if (mn) { cuAbierto = cuAbierto === mn.dataset.cuMenu ? null : mn.dataset.cuMenu; pintarCuFil(); return; }
    if (e.target.closest('[data-cu-limpiar]')) { cuSel.color.clear(); cuSel.tipo.clear(); cuSel.q = ''; cuAbierto = null; pintarCuFil(); const q = $('[data-cu-q]'); if (q) q.value = ''; return; }
    const fi = e.target.closest('[data-cu-filtro]'); if (fi) { cuFiltro = fi.dataset.cuFiltro; pintarMat(); return; }
    const b = e.target.closest('[data-ficha]'); if (b && !falta13) abrirFicha(b.dataset.ficha);
  });
  $('[data-lleva]').addEventListener('change', async (e) => {
    const ci = e.target.closest('[data-consumo-id]');
    if (ci) {
      const x = consumo.find((c) => c.id === ci.dataset.consumoId), v = ci.value === '' ? null : Math.max(0, Number(ci.value));
      try { await api(`consumo?id=eq.${encodeURIComponent(x.id)}`, { method: 'PATCH', body: JSON.stringify({ [ci.name]: v }) }); x[ci.name] = v; pintarLleva(); pintarPrecios(); aviso(`${x.nombre}: guardado.`); }
      catch (err) { aviso(errorDe(err), true); }
      return;
    }
    const i = e.target.closest('[data-lleva-k]'); if (!i) return;
    const k = i.dataset.llevaK, x = LLEVA.find((y) => y.clave === k), v = i.value === '' ? null : Math.max(0, Number(i.value));
    try {
      if (v == null) { await api(`cuanto_lleva?clave=eq.${encodeURIComponent(k)}`, { method: 'DELETE' }); delete LL[k]; }
      else { await api('cuanto_lleva', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ clave: k, nombre: `${x.pieza}: ${x.texto}`, cantidad: v, actualizado: new Date().toISOString() }) }); LL[k] = v; }
      pintarPrecios(); aviso(v == null ? (x.def != null ? `Vuelve a ${cant(x.def)}, lo de antes.` : 'Borrado: se va a preguntar en el pedido.') : 'Guardado.');
    } catch (err) { aviso(errorDe(err), true); }
  });
  $('[data-hay]').addEventListener('input', (e) => { if (e.target.matches('[data-cu-q]')) { cuSel.q = e.target.value.trim(); pintarCuLista(); } });
  $('[data-hay]').addEventListener('change', async (e) => {
    const cw = e.target.closest('[data-cu-web]');
    if (cw) {
      const c = cueros.find((x) => x.id === cw.dataset.cuWeb), si = cw.checked;
      try {
        await api(`cueros?id=eq.${encodeURIComponent(c.id)}`, { method: 'PATCH', body: JSON.stringify({ en_web: si }) });
        c.en_web = si; pintarMat();
        aviso(`${c.nombre}: ${si ? 'ya se puede elegir en «Armá el tuyo»' : 'ya no aparece en «Armá el tuyo»'}.`);
      } catch (err) { cw.checked = !si; aviso(errorDe(err), true); }
      return;
    }
    const hw = e.target.closest('[data-heb-web]');
    if (hw) {
      const id = hw.dataset.hebWeb, si = hw.checked, nom = (materiales.find((x) => x.id === 'hebilla-' + id) || {}).nombre || 'La hebilla';
      try {
        await api(`precios?id=eq.${encodeURIComponent('hebilla:' + id)}`, { method: 'PATCH', body: JSON.stringify({ en_web: si }) });
        hebWeb[id] = si; hw.closest('.pn-mf').classList.toggle('es-fuera', !si);
        aviso(`${nom}: ${si ? 'ya se puede elegir en «Armá el tuyo»' : 'ya no aparece en «Armá el tuyo»'}.`);
      } catch (err) { hw.checked = !si; aviso(errorDe(err), true); }
      return;
    }
    const gc = e.target.closest('[data-grupo-costo]');
    if (gc) {
      const m = materiales.find((x) => x.id === gc.dataset.grupoCosto), v = e.target.value;
      if (v === '') { e.target.value = Number(m.costo); return; }
      try {
        const [r] = await api(`materiales?id=eq.${encodeURIComponent(m.id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ costo: Math.max(0, Number(v)) || 0 }) });
        Object.assign(m, r); pintarMat(); const g2 = $(`[data-grupo-costo="${CSS.escape(m.id)}"]`); if (g2) marcar(g2);
        aviso(`${nombreGrupo(m)}: ${money(Number(m.costo))} el m². Los costos se recalcularon.`);
      } catch (err) { aviso(errorDe(err), true); }
      return;
    }
    const fila = e.target.closest('[data-hay-fila]'); if (!fila) return;
    const t = fila.dataset.tabla, ret = t === 'retazos', crudo = (t === 'materiales' ? materiales : cueros).find((x) => x.id === fila.dataset.hayFila), m = ret ? retazoDe(crudo) : crudo;
    const v = (n) => { const x = $(`[name=${n}]`, fila).value; return x === '' ? null : Math.max(0, Number(x)); };
    const datos = { cantidad: v('cantidad'), minimo: v('minimo') };
    try {
      const dif = (datos.cantidad ?? 0) - (m.cantidad == null ? 0 : Number(m.cantidad));
      if (!falta13 && e.target.name === 'cantidad' && dif) {
        const [r] = await api('movimientos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ item: ret ? 'retazo:' + m.id : t === 'cueros' ? 'cuero:' + m.id : m.id, cantidad: dif, tipo: 'ajuste', nota: 'Contado en el taller', fecha: hoy() }) });
        movs.unshift(r); if (ret) crudo.gramos = datos.cantidad; else crudo.cantidad = datos.cantidad;
      } else if (ret) {
        const d2 = falta13 ? { gramos: datos.cantidad, minimo_g: datos.minimo } : { minimo_g: datos.minimo };
        await api(`cueros?id=eq.${encodeURIComponent(m.id)}`, { method: 'PATCH', body: JSON.stringify(d2) });
        Object.assign(crudo, d2);
      } else {
        await api(`${t}?id=eq.${encodeURIComponent(m.id)}`, { method: 'PATCH', body: JSON.stringify(falta13 ? datos : { minimo: datos.minimo }) });
        Object.assign(crudo, falta13 ? datos : { minimo: datos.minimo });
      }
      pintarMat();
      const f2 = $(`[data-hay-fila="${CSS.escape(m.id)}"][data-tabla="${t}"]`); if (f2) marcar(f2);
      aviso(`${m.nombre}: guardado.`);
    } catch (err) { aviso(errorDe(err), true); }
  });

  /* =========================================================
     TIENDA: ordenar las piezas (el orden es el de la web)
     ========================================================= */
  let ordenando = false;
  $('[data-ordenar]').addEventListener('click', (e) => {
    ordenando = !ordenando; e.currentTarget.textContent = ordenando ? 'Listo' : 'Ordenar';
    e.currentTarget.classList.toggle('pn-btn--borde', !ordenando);
    $('[data-st-lista]').classList.toggle('es-ordenando', ordenando);
    pintarStock();
    if (ordenando) aviso('Arrastrá las piezas, o usá «Antes» y «Después». Se guarda solo.');
  });
  // pasa la pieza de un lugar a otro de lo que se ve, y reparte los mismos números de orden en el orden nuevo
  async function mover(lista, de, a) {
    if (a < 0 || a >= lista.length || de === a) return;
    const nums = lista.map((p) => p.orden || 0).sort((x, y) => x - y);
    const nueva = [...lista]; const [x] = nueva.splice(de, 1); nueva.splice(a, 0, x);
    // si había números repetidos, se separan
    for (let i = 1; i < nums.length; i++) if (nums[i] <= nums[i - 1]) nums[i] = nums[i - 1] + 1;
    const cambios = nueva.map((p, i) => [p, nums[i]]).filter(([p, n]) => p.orden !== n);
    cambios.forEach(([p, n]) => { p.orden = n; });
    stock.sort((p, q) => (p.orden || 0) - (q.orden || 0)); pintarStock();
    try {
      await Promise.all(cambios.map(([p, n]) => api(`stock?id=eq.${encodeURIComponent(p.id)}`, { method: 'PATCH', body: JSON.stringify({ orden: n }) })));
      aviso('Orden guardado. Así se ve en la tienda.');
    } catch (err) { aviso(errorDe(err), true); }
  }
  const visibles = () => stock.filter((p) => (fSt === 'todas' || p.estado === fSt) && (!fCat || p.cat === fCat));
  const gl = $('[data-st-lista]');
  gl.addEventListener('dragstart', (e) => { const c = e.target.closest('[data-pieza]'); if (!ordenando || !c) return; e.dataTransfer.setData('text/plain', c.dataset.pieza); c.classList.add('is-arrastrando'); });
  gl.addEventListener('dragend', () => $$('.is-arrastrando, .is-sobre', gl).forEach((x) => x.classList.remove('is-arrastrando', 'is-sobre')));
  gl.addEventListener('dragover', (e) => { const c = e.target.closest('[data-pieza]'); if (!ordenando || !c) return; e.preventDefault(); $$('.is-sobre', gl).forEach((x) => x !== c && x.classList.remove('is-sobre')); c.classList.add('is-sobre'); });
  gl.addEventListener('drop', (e) => {
    const c = e.target.closest('[data-pieza]'); if (!ordenando || !c) return; e.preventDefault();
    const l = visibles(), de = l.findIndex((p) => p.id === e.dataTransfer.getData('text/plain')), a = l.findIndex((p) => p.id === c.dataset.pieza);
    if (de >= 0 && a >= 0) mover(l, de, a);
  });

  /* =========================================================
     PRECIOS: subir todos un porcentaje de una vez
     ========================================================= */
  $('[data-subir-precios]').addEventListener('click', async () => {
    try { if (!precios.length) await cargarPrecios(); } catch (err) { aviso(errorDe(err), true); return; }
    abrirHoja(`<p class="pn-hoja__cod">Precios</p><h2 id="hoja-t">Subir precios un %</h2>
      <p class="pn-hoja__sub">Sube todo junto y lo redondea. Antes de guardar ves cómo queda cada precio (los que no cambian con el redondeo no aparecen).</p>
      <form data-form-subir>
        <div class="pn-bloque">
          <div class="pn-campos">
            <label>Cuánto (%) <input name="pc" type="number" min="1" max="100" step="1" inputmode="numeric" value="10" required></label>
            <label>Redondear a <select name="red"><option value="10">$10</option><option value="50" selected>$50</option><option value="1">No redondear</option></select></label>
            <label class="pn-check pn-ancho"><input type="checkbox" name="armador" checked> Lo que cobrás en «Armá el tuyo»</label>
            <label class="pn-check pn-ancho"><input type="checkbox" name="tienda"> Las piezas de la tienda que están a la venta</label>
          </div>
        </div>
        <div class="pn-bloque"><h3 class="pn-bloque__t">Cómo queda</h3><div class="pn-tabla" data-subir-vista></div></div>
        <div class="pn-pie"><button class="pn-btn" type="submit">Subir los precios</button></div>
      </form>`);
    const f = $('[data-form-subir]', cuerpo);
    const nuevoP = (v) => { const r = +f.red.value || 1; return v ? Math.round(v * (1 + (+f.pc.value || 0) / 100) / r) * r : v; };
    const cambios = () => [
      ...(f.armador.checked ? precios.map((x) => ({ t: 'precios', x, n: x.nombre, a: x.precio, b: nuevoP(x.precio), am: x.precio_max, bm: x.precio_max != null ? nuevoP(x.precio_max) : null })) : []),
      ...(f.tienda.checked ? stock.filter((p) => p.estado === 'disponible').map((x) => ({ t: 'stock', x, n: x.name, a: x.min, b: nuevoP(x.min), am: x.max > x.min ? x.max : null, bm: x.max > x.min ? nuevoP(x.max) : null })) : []),
    ].filter((c) => c.a !== c.b || c.am !== c.bm);
    const vista = () => {
      const cs = cambios();
      $('[data-subir-vista]', cuerpo).innerHTML = cs.length ? cs.slice(0, 80).map((c) => `<div class="pn-fila"><span class="pn-fila__n">${esc(c.n)}</span><span class="pn-fila__vals"><s>${c.am != null ? rango(c.a, c.am) : money(c.a)}</s> <b>${c.bm != null ? rango(c.b, c.bm) : money(c.b)}</b></span></div>`).join('') + (cs.length > 80 ? `<p class="pn-ayuda">Y ${cs.length - 80} más.</p>` : '')
        : '<p class="pn-ayuda">Nada cambia con esto.</p>';
      $('button[type=submit]', f).textContent = cs.length ? `Subir ${cs.length} precios` : 'Subir los precios';
    };
    vista(); f.addEventListener('input', vista); f.addEventListener('change', vista);
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const cs = cambios(); if (!cs.length) return;
      if (!confirm(`¿Subir ${cs.length} precios un ${+f.pc.value}%? Se ven enseguida en la web.`)) return;
      const b = $('button[type=submit]', f); b.disabled = true; b.textContent = 'Guardando…';
      let mal = 0;
      for (const c of cs) {
        const datos = c.t === 'precios' ? { precio: c.b, ...(c.bm != null ? { precio_max: c.bm } : {}) } : { min: c.b, max: c.bm != null ? c.bm : c.b };
        try { await api(`${c.t}?id=eq.${encodeURIComponent(c.x.id)}`, { method: 'PATCH', body: JSON.stringify(datos) }); Object.assign(c.x, datos); } catch (err) { mal++; }
      }
      cerrarHoja(); pintarPrecios(); pintarStock();
      aviso(mal ? `Se subieron ${cs.length - mal}; ${mal} no se pudieron guardar. Probá de nuevo.` : `Listo: ${cs.length} precios subidos. Ya se ven en la web.`, !!mal);
    });
  });

  /* =========================================================
     STOCK CON MOVIMIENTOS (paso 13): cada compra suma, cada pedido que pasa al taller resta, los ajustes corrigen.
     La base actualiza sola lo que hay (un trigger), así que acá solo se anotan los movimientos.
     ========================================================= */
  let movs = [], consumo = [], falta13 = false, tallerListo = false;
  const es404 = (e) => /42P01|does not exist|404|PGRST205|42703/.test(String(e.message || e));
  let LL = {}, faltaLL = false;   // «Cuánto lleva» (paso 34)
  async function cargarTaller(forzar) {
    if (tallerListo && !forzar) return;
    if (!materiales.length) await cargarStock();
    const [m, c] = await Promise.all([api('movimientos?select=*&order=fecha.desc,id.desc&limit=5000').catch((e) => { if (es404(e)) return null; throw e; }),
      api('consumo?select=*&order=orden.asc').catch((e) => { if (es404(e)) return null; throw e; })]);
    falta13 = m === null || c === null; movs = m || []; consumo = c || []; tallerListo = true;
    const ll = await api('cuanto_lleva?select=clave,cantidad').catch(() => null); faltaLL = ll === null; LL = {}; (ll || []).forEach((x) => { LL[x.clave] = x.cantidad; });
  }
  const cosaDe = (k) => (esRetazo(k) ? retazoDe(cueros.find((c) => c.id === idCu(k))) : esCuero(k) ? cueros.find((c) => 'cuero:' + c.id === k) : materiales.find((m) => m.id === k));
  const nombreDe = (k) => { const x = cosaDe(k); return x ? x.nombre : esCuero(k) ? nombreCuero(idCu(k)) : lindo(k); };
  const unidadDe = (k) => { if (esRetazo(k)) return 'g'; if (esCuero(k)) return 'm²'; const m = cosaDe(k); return !m || m.unidad === 'unidad' ? 'u.' : m.unidad; };
  const cant = (n) => Number(Number(n).toFixed(3)).toLocaleString('es-UY');
  const TIPO_MOV = { compra: 'Compra', uso: 'Usado', ajuste: 'Ajuste' };
  // qué pieza del consumo es cada cosa pedida
  const PIEZA_C = { Fajas: 'faja', 'Cintos funcionales': 'cinto-funcional', Tarjeteros: 'tarjetero', 'Estuches de lentes': 'porta-lentes', Pulseras: 'pulsera', Collares: 'collar', Llaveros: 'llavero', Portafuegos: 'portafuego' };
  const PLURAL = { faja: 'fajas', 'cinto-funcional': 'cintos', tarjetero: 'tarjeteros', 'porta-lentes': 'estuches', pulsera: 'pulseras', collar: 'collares', llavero: 'llaveros', portafuego: 'portafuegos' };

  // lo que se usó en los últimos 90 días, por mes
  const usoMes = (k) => movs.filter((x) => x.item === k && x.tipo === 'uso' && String(x.fecha) >= new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10)).reduce((s, x) => s - Number(x.cantidad), 0) / 3;
  // para cuántas piezas alcanza un cuero, con lo que lleva cada una
  function alcanza(c) {
    if (c.cantidad == null) return '';
    const hay = Number(c.cantidad) / (c._ret ? G_M2 : 1), ps = consumo.filter((x) => Number(x.m2) > 0 && ['faja', 'cinto-funcional', 'tarjetero'].includes(x.id));
    if (!ps.length) return '';
    return 'Alcanza para ' + lista(ps.map((x) => `${Math.floor(hay / Number(x.m2))} ${Math.floor(hay / Number(x.m2)) === 1 ? x.nombre.toLowerCase() : PLURAL[x.id] || x.nombre.toLowerCase()}`)).replace(/ y ([^y]+)$/, ' o $1');
  }
  function dura(x, k) {
    const u = usoMes(k); if (!u || x.cantidad == null) return '';
    const sem = Number(x.cantidad) / (u / 4.33);
    if (sem < 1) return 'Se termina esta semana';
    if (sem < 9) return `Dura unas ${Math.round(sem)} semana${Math.round(sem) === 1 ? '' : 's'} al ritmo de ahora`;
    const mes = Math.round(sem / 4.33);
    return mes > 12 ? 'Dura más de un año al ritmo de ahora' : `Dura unos ${mes} meses al ritmo de ahora`;
  }

  // lo que lleva un pedido: cueros (según el consumo de cada pieza), hebillas y dijes
  // los herrajes de cada pieza del armador, con las cantidades que usa Julia en sus piezas (las de la tienda);
  // null = todavía no sabemos cuántos: se muestra, pero no se descuenta
  // de qué color son los remaches y ojalillos: el metal elegido en el armador, si no el de la hebilla, si no lo que se eligió en el pedido
  const COLOR_METAL = { plata: 'plata', plomo: 'plata', dorado: 'oro', 'oro-viejo': 'oro', cobre: 'oro', bronce: 'oro', oro: 'oro' };
  function colorDe(i, p) {
    const st = (i.armado && i.armado.st) || {};
    if (COLOR_METAL[st.metal]) return COLOR_METAL[st.metal];
    const h = window.DT && st.hebilla && (DT.hebillas || []).find((x) => x.id === st.hebilla);
    if (h && COLOR_METAL[h.metal]) return COLOR_METAL[h.metal];
    return (p && p.metal_de) || null;
  }
  // cuánto lleva cada opción del armador. mat: remache/ojalillo (se elige el color) o el id del material; def: lo que ya se sabía
  // (null = no se sabe todavía); costura: es por cada costura de unión. Lo que se anota en Precios o en un pedido queda en «Cuánto lleva»
  const PF_U = { L: 'en L', filas: 'en dos filas', costados: 'una fila en cada costado' };
  const LLEVA = [
    ['cinto:broches', 'Cinto', 'Broches del costado (cierra con broches)', 'boton', 3],
    ['cinto:hebilla', 'Cinto', 'Remaches para la hebilla', 'remache', 2],
    ['cinto:union-remaches', 'Cinto', 'Unión con remaches: remaches por cada costura', 'remache', 2, 1],
    ['cinto:union-ondulada', 'Cinto', 'Unión ondulada: remaches por cada costura', 'remache', null, 1],
    ['cinto:union-acordonada', 'Cinto', 'Unión acordonada: ojalillos por cada costura', 'ojalillo', 8, 1],
    ['cinto:union-acordonada-tiento', 'Cinto', 'Unión acordonada: tiento por cada costura', 'tiento-2', 0.6, 1],
    ['cinto:union-trenzada-tiento', 'Cinto', 'Unión trenzada: tiento por cada costura', 'tiento-2', null, 1],
    ['cinto:tachas', 'Cinto', 'Tachas en dos filas', 'remache', 42],
    ['cinto:tachas-medio', 'Cinto', 'Tachas en una fila', 'remache', 24],
    ['cinto:zigzag', 'Cinto', 'Tachas en zigzag', 'remache', null],
    ['cinto:flecos', 'Cinto', 'Flecos de la faja', 'cuero', 0.06],
    ['porta-lentes:tachas-l', 'Estuche de lentes', 'Tachas en L', 'remache', null],
    ['porta-lentes:tachas-alrededor', 'Estuche de lentes', 'Tachas alrededor', 'remache', 30],
    ['porta-lentes:broche', 'Estuche de lentes', 'Broche de la tapa (con tapa)', 'boton', 1],
    ['porta-lentes:mosqueton', 'Estuche de lentes', 'Mosquetón (con dije)', 'mosqueton-9', 1],
    ['portafuego:mosqueton', 'Portafuego', 'Mosquetón', 'mosqueton-9', 1],
    ['portafuego:flecos', 'Portafuego', 'Flecos', 'cuero', null],
    ...Object.entries(PF_U).flatMap(([u, t]) => [
      [`portafuego:remaches:${u}`, 'Portafuego', `Remaches ${t}`, 'remache', null],
      [`portafuego:estrellas:${u}`, 'Portafuego', `Estrellas ${t}`, 'estrella-remache', null],
      [`portafuego:mixto-remaches:${u}`, 'Portafuego', `Estrellas y remaches ${t}: remaches`, 'remache', null],
      [`portafuego:mixto-estrellas:${u}`, 'Portafuego', `Estrellas y remaches ${t}: estrellas`, 'estrella-remache', null]]),
    ['llavero:mosqueton', 'Llavero', 'Mosquetón', 'mosqueton-9', 1],
    ['llavero:tachas', 'Llavero', 'Tachas', 'remache', 8],
    ['llavero:estrellas', 'Llavero', 'Estrellas', 'estrella-remache', null],
    ['pulsera:cuero:1-3', 'Pulsera', 'De 1,3 cm de ancho', 'cuero-ancho', 0.006],
    ['pulsera:cuero:intermedia', 'Pulsera', 'De 3 cm de ancho', 'cuero-ancho', 0.013],
    ['pulsera:cuero:5', 'Pulsera', 'De 5 cm de ancho', 'cuero-ancho', 0.022],
    ['collar:cuero:1-3', 'Collar', 'De 1,3 cm de ancho', 'cuero-ancho', 0.012],
    ['collar:cuero:grueso', 'Collar', 'De 2,6 cm de ancho', 'cuero-ancho', 0.024],
    ['llavero:tiento', 'Llavero', 'Tiento del trenzado', 'tiento', null],
    ['pulsera:tiento', 'Pulsera', 'Tiento del trenzado', 'tiento', null],
    ['collar:tiento-uno', 'Collar', 'Tiento, trenzado de un lado', 'tiento', null],
    ['collar:tiento-ambos', 'Collar', 'Tiento, trenzado de los dos lados', 'tiento', null],
    ['pulsera:broche', 'Pulsera', 'Broche para cerrar', 'boton', 1],
    ...[['pulsera', 'Pulsera'], ['collar', 'Collar']].flatMap(([pz, nom]) => [['5', 'cinco'], ['toda', pz === 'collar' ? 'en todo el collar' : 'en toda la pulsera']].flatMap(([k, t]) => [
      [`${pz}:tachas:${k}`, nom, `Tachas, ${t}`, 'remache', k === '5' ? 5 : null],
      [`${pz}:estrellas:${k}`, nom, `Estrellas, ${t}`, 'estrella-remache', k === '5' ? 5 : null],
      [`${pz}:mixto-tachas:${k}`, nom, `Estrellas y tachas, ${t}: tachas`, 'remache', null],
      [`${pz}:mixto-estrellas:${k}`, nom, `Estrellas y tachas, ${t}: estrellas`, 'estrella-remache', null]])),
    ['pulsera:azar-tachas', 'Pulsera', 'Estrellas y tachas sueltas: tachas', 'remache', null],
    ['pulsera:azar-estrellas', 'Pulsera', 'Estrellas y tachas sueltas: estrellas', 'estrella-remache', null],
  ].map(([clave, pieza, texto, mat, def, costura]) => ({ clave, pieza, texto, mat, def, costura: !!costura }));
  const llevaDe = (k) => (LL[k] != null ? Number(LL[k]) : (LLEVA.find((x) => x.clave === k) || {}).def ?? null);
  const COLOR_TXT = { plata: ' plateados', oro: ' dorados' };
  // los herrajes de un ítem del pedido: [material, cantidad por pieza (null = no se sabe), texto, clave]
  function herrajesDe(i, p) {
    const st = (i.armado && i.armado.st) || {}, pz = i.armado && i.armado.p, H = [], col = colorDe(i, p);
    const add = (clave, por = 1) => {
      const x = LLEVA.find((y) => y.clave === clave); if (!x) return;
      const id = x.mat === 'cuero' ? 'cuero:' + (cuerosUso(i)[0] || '') : x.mat === 'tiento' ? 'tiento-' + tientoDe(i) : x.mat === 'remache' || x.mat === 'ojalillo' ? x.mat + '-' + (col || '?') : x.mat;
      const v = llevaDe(clave), nom = x.mat === 'remache' ? 'Remaches' + (COLOR_TXT[col] || '') : x.mat === 'ojalillo' ? 'Ojalillos' + (COLOR_TXT[col] || '') : '';
      const txt = /^(Remaches|Ojalillos)\b/.test(x.texto) ? x.texto.replace(/^(Remaches|Ojalillos)/, nom) : x.texto + (nom ? ` (${nom.toLowerCase()})` : '') + (x.mat === 'tiento' ? ` (${nombreDe('cuero:' + tientoDe(i)).toLowerCase()})` : '');
      H.push([id, v == null ? null : Number((v * por).toFixed(4)), `${txt}${x.costura ? ` × ${por} costuras` : ''}`, clave]);
    };
    const deco = (base) => {   // pulsera y collar: tachas / estrellas / las dos, cinco o en toda la pieza
      const k = st.cantidad === '5' ? '5' : st.cantidad === 'toda' ? 'toda' : null; if (!k) return;
      if (st.deco === 'tachas') add(`${base}:tachas:${k}`);
      if (st.deco === 'estrellas') add(`${base}:estrellas:${k}`);
      if (st.deco === 'estrellas-tachas') { add(`${base}:mixto-tachas:${k}`); add(`${base}:mixto-estrellas:${k}`); }
    };
    if (pz === 'cinto') {
      if (st.cierre === 'broches') add('cinto:broches'); else if (st.hebilla) add('cinto:hebilla');
      const unes = cuerosDe(i).length > 1 ? (st.combo === 'alternado' ? 4 : 2) : 0;
      if (unes) {
        if (st.union === 'remaches') add('cinto:union-remaches', unes);
        if (st.union === 'ondulada') add('cinto:union-ondulada', unes);
        if (st.union === 'acordonada') { add('cinto:union-acordonada', unes); add('cinto:union-acordonada-tiento', unes); }
        if (st.union === 'trenzado') add('cinto:union-trenzada-tiento', unes);
      }
      if (st.deco === 'tachas') add('cinto:tachas');
      if (st.deco === 'tachas-medio') add('cinto:tachas-medio');
      if (st.deco === 'zigzag') add('cinto:zigzag');
      if (st.deco === 'flecos') add('cinto:flecos');
    } else if (pz === 'porta-lentes') {
      if (st.deco === 'l') add('porta-lentes:tachas-l');
      if (st.deco === 'alrededor') add('porta-lentes:tachas-alrededor');
      if (st.modelo === 'con-tapa') add('porta-lentes:broche');
      if (st.conDije === 'si') add('porta-lentes:mosqueton');
    } else if (pz === 'portafuego') {
      add('portafuego:mosqueton');
      if (st.flecos === 'si') add('portafuego:flecos');
      const u = PF_U[st.ubicacion] ? st.ubicacion : null;
      if (u && st.deco === 'remaches') add(`portafuego:remaches:${u}`);
      if (u && st.deco === 'estrellas') add(`portafuego:estrellas:${u}`);
      if (u && st.deco === 'estrellas-remaches') { add(`portafuego:mixto-remaches:${u}`); add(`portafuego:mixto-estrellas:${u}`); }
    } else if (pz === 'llavero') {
      add('llavero:mosqueton');
      if (st.deco === 'tachas') add('llavero:tachas');
      if (st.deco === 'estrellas') add('llavero:estrellas');
      if (tientoDe(i)) add('llavero:tiento');
    } else if (pz === 'pulsera') {
      add('pulsera:broche');
      if (tientoDe(i)) add('pulsera:tiento');
      if (st.deco === 'azar') { add('pulsera:azar-tachas'); add('pulsera:azar-estrellas'); } else deco('pulsera');
    } else if (pz === 'collar') { deco('collar'); if (tientoDe(i)) add(st.trenzado === 'ambos' ? 'collar:tiento-ambos' : 'collar:tiento-uno'); }
    return H;
  }
  // lo que todavía no sabemos de un pedido: cantidades sin anotar y el color de los remaches
  function faltaDe(p) {
    const F = [], color = { v: false };
    (p.items || []).forEach((i) => { if (!i.armado) return; herrajesDe(i, p).forEach(([id, c, t, clave]) => {
      if (id.endsWith('-?')) color.v = true;
      const x = LLEVA.find((y) => y.clave === clave);
      if (c == null && x && !F.some((f) => f.clave === clave)) F.push({ clave, t: `${x.pieza}: ${x.texto.charAt(0).toLowerCase() + x.texto.slice(1)}`, id, costura: x.costura, n: i.cantidad || 1 });
    }); });
    return { F, color: color.v };
  }
  // cuánto cuero de cada color: el número de la pieza es para toda la pieza; si va en dos colores, el segundo lleva
  // lo que diga «Del segundo color» (si está vacío, la mitad) y el principal el resto
  // el cuero de la pieza: el de Precios; en la pulsera y el collar, según el ancho
  function cueroPieza(i) {
    const base = consumo.find((x) => x.id === PIEZA_C[tipoPieza(i)]), st = (i.armado && i.armado.st) || {}, pz = i.armado && i.armado.p;
    const k = (pz === 'pulsera' || pz === 'collar') && st.ancho ? `${pz}:cuero:${st.ancho}` : null;
    if (k && LLEVA.some((x) => x.clave === k)) return { ...(base || {}), id: pz, nombre: (base && base.nombre) || lindo(pz), m2: llevaDe(k) };
    return base;
  }
  function m2De(c, j, nCu) {
    const t = c ? Number(c.m2) || 0 : 0; if (nCu < 2 || !t) return t;
    let s2 = Number(c.m2_segundo) > 0 ? Number(c.m2_segundo) : t / 2; if (s2 >= t) s2 = t / 2;
    return Number((j === 0 ? t - s2 : s2).toFixed(4));
  }
  // una pieza de la tienda que no es única se vuelve a hacer: lleva lo que tiene cargado en Tienda
  const rehacerDe = (i) => { if (i.armado || i.tipo !== 'stock') return null; const sk = piezaSt(i); return sk && !unicaDe(sk) ? sk : null; };
  function llevaTienda(p, i, L, sinTienda) {
    const sk = rehacerDe(i); if (!sk) return;
    const n = i.cantidad || 1, ms = (sk.materiales || []).filter((x) => Number(x.c) > 0), nom = sk.name || i.nombre;
    if (!ms.length) { sinTienda.add(nom); return; }
    const cus = cuerosVt(i).filter((x) => !String(x).startsWith('otro:') && cueros.some((c) => c.id === x));
    const pushCu = (cu, m2) => L.push(fuenteCu(p, cu) === 'retazo' ? { item: 'retazo:' + cu, cantidad: -Math.round(m2 * n * G_M2) } : { item: 'cuero:' + cu, cantidad: -Number((m2 * n).toFixed(4)) });
    ms.forEach((x) => {
      const m = String(x.m), q = Number(x.c);
      if (m.startsWith('cuero:')) { pushCu(m.slice(6), q); return; }
      const mm = materiales.find((y) => y.id === m); if (!mm) return;
      if (mm.grupo === 'cuero') { if (cus.length) cus.forEach((cu) => pushCu(cu, q / cus.length)); else sinTienda.add(nom + ' (de qué cuero es)'); return; }
      L.push({ item: m, cantidad: -q * n });
    });
  }
  function lleva(p) {
    const L = [], sinDato = new Set(), sinTienda = new Set();
    (p.items || []).forEach((i) => {
      if (!i.armado) { llevaTienda(p, i, L, sinTienda); return; }
      const n = i.cantidad || 1, c = cueroPieza(i);
      cuerosUso(i).forEach((cu, j) => {
        const m2 = m2De(c, j, cuerosUso(i).length);
        const deRetazo = fuenteCu(p, cu) === 'retazo';
        if (m2 > 0) L.push(deRetazo ? { item: 'retazo:' + cu, cantidad: -Math.round(m2 * n * G_M2) } : { item: 'cuero:' + cu, cantidad: -m2 * n });
        else sinDato.add(c ? c.nombre : tipoPieza(i));
      });
      const h = hebillaDe(i); if (h && materiales.some((m) => m.id === 'hebilla-' + h)) L.push({ item: 'hebilla-' + h, cantidad: -n });
      const st = i.armado.st || {}; if (typeof st.dije === 'string' && materiales.some((m) => m.id === 'dije-' + st.dije)) L.push({ item: 'dije-' + st.dije, cantidad: -n });
      herrajesDe(i, p).forEach(([id, c2]) => {
        if (!(c2 > 0)) return;
        if (id.startsWith('cuero:')) { const cu = id.slice(6); if (cu) L.push(fuenteCu(p, cu) === 'retazo' ? { item: 'retazo:' + cu, cantidad: -Math.round(c2 * n * G_M2) } : { item: id, cantidad: -c2 * n }); return; }
        if (materiales.some((m) => m.id === id)) L.push({ item: id, cantidad: -c2 * n });
      });
    });
    // una sola fila por material
    const J = []; L.forEach((x) => { const y = J.find((z) => z.item === x.item); if (y) y.cantidad = Number((y.cantidad + x.cantidad).toFixed(4)); else J.push({ ...x }); });
    return { L: J, sinDato: [...sinDato], sinTienda: [...sinTienda] };
  }
  // al pasar al taller se descuenta lo que lleva (una sola vez por pedido); si se cancela o vuelve a "por confirmar", se devuelve
  async function descontar(p) {
    try {
      await cargarTaller(); if (falta13) return '';
      const ya = await api(`movimientos?select=id&pedido_id=eq.${p.id}&tipo=eq.uso`);
      if (ya.length) return '';
      const { L, sinDato, sinTienda } = lleva(p);
      if (L.length) {
        const r = await api('movimientos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(L.map((x) => ({ ...x, tipo: 'uso', pedido_id: p.id, fecha: hoy() }))) });
        movs.unshift(...r); await cargarStock();
      }
      const fl = faltaDe(p);
      return (L.length ? ' Se descontaron los materiales.' : '') + (sinDato.length ? ` Falta cargar cuánto cuero lleva: ${lista(sinDato)} (en Precios).` : '') + (sinTienda.length ? ` A ${lista(sinTienda)} le faltan los materiales en Tienda: cargalos en la pieza y descontalos a mano en el pedido.` : '')
        + (fl.F.length || fl.color ? ' Hay cosas que el panel todavía no sabe cuánto llevan: anotalas en el pedido, en «Qué se usó».' : '');
    } catch (e) { return ' No se pudieron descontar los materiales: ' + errorDe(e); }
  }
  async function devolver(p) {
    try {
      await cargarTaller(); if (falta13) return '';
      const r = await api(`movimientos?pedido_id=eq.${p.id}&tipo=eq.uso`, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
      if (!r || !r.length) return '';
      movs = movs.filter((x) => !(x.pedido_id === p.id && x.tipo === 'uso')); await cargarStock();
      return ' Los materiales volvieron al stock.';
    } catch (e) { return ''; }
  }

  // en el pedido: lo que se usó (lo descontado solo, más lo que se agregue a mano)
  function fuenteCu(p, cu) {
    const el = p.cuero_de && p.cuero_de[cu]; if (el === 'rollo' || el === 'retazo') return el;
    const cc = cueros.find((x) => x.id === cu);
    return cc && !(Number(cc.cantidad) > 0) && cc.gramos != null && (Number(cc.gramos) > 0 || cc.compra === 'retazo') ? 'retazo' : 'rollo';
  }
  async function guardarFuente(p, cu, v) {
    const nuevo = { ...(p.cuero_de || {}), [cu]: v };
    await api(`pedidos?id=eq.${p.id}`, { method: 'PATCH', body: JSON.stringify({ cuero_de: nuevo }) });
    p.cuero_de = nuevo;
  }
  const selFuente = (p, cu) => `<select class="pn-fuente" data-cuero-de="${esc(cu)}" aria-label="De dónde se descuenta"><option value="rollo" ${fuenteCu(p, cu) === 'rollo' ? 'selected' : ''}>Del rollo</option><option value="retazo" ${fuenteCu(p, cu) === 'retazo' ? 'selected' : ''}>De los retazos</option></select>`;
  // lo que va a llevar (antes de descontarlo): los cueros con los m² de cada pieza, la hebilla y el dije
  function planMat(p) {
    const filas = [];
    (p.items || []).forEach((i) => {
      if (!i.armado) {
        if (!rehacerDe(i)) return;
        const L = [], sinT = new Set(); llevaTienda(p, i, L, sinT);
        L.forEach((x) => { const ret = x.item.startsWith('retazo:'), cu = esCuero(x.item) ? x.item.slice(ret ? 7 : 6) : null;
          filas.push([cu ? 'Cuero ' + nombreDe('cuero:' + cu).toLowerCase() : nombreDe(x.item), ret ? `${cant(-x.cantidad)} g` : cu ? `${cant(-x.cantidad)} m²` : `${cant(-x.cantidad)} ${unidadDe(x.item) || 'u.'}`, cu]); });
        sinT.forEach((t) => filas.push([`${t}: materiales en Tienda`, null]));
        return;
      }
      const n = i.cantidad || 1, c = cueroPieza(i);
      cuerosUso(i).forEach((cu, j) => { const m2 = m2De(c, j, cuerosUso(i).length); filas.push(['Cuero ' + nombreDe('cuero:' + cu).toLowerCase(), m2 > 0 ? (fuenteCu(p, cu) === 'retazo' ? `${cant(Math.round(m2 * n * G_M2))} g` : `${cant(m2 * n)} m²`) : null, cu]); });
      const h = hebillaDe(i); if (h) filas.push(['Hebilla ' + nombreHebilla(h).toLowerCase(), `${n} u.`]);
      const st = i.armado.st || {}; if (typeof st.dije === 'string') filas.push(['Dije ' + lindo(st.dije).toLowerCase(), `${n} u.`]);
      herrajesDe(i, p).forEach(([id, c2, t, clave]) => { if (c2 != null || !clave) filas.push([t, c2 > 0 ? (id.startsWith('cuero:') ? (fuenteCu(p, id.slice(6)) === 'retazo' ? `${cant(Math.round(c2 * n * G_M2))} g` : `${cant(c2 * n)} m²`) : `${cant(c2 * n)} ${unidadDe(id) === 'metro' || id.startsWith('tiento') ? 'm' : unidadDe(id)}`) : null]); });
    });
    if (!filas.length) return `<p class="pn-ayuda">${p.items.some((i) => i.armado || rehacerDe(i)) ? 'No hay materiales para mostrar.' : 'Este pedido no viene del armador: anotá a mano lo que lleva.'}</p>`;
    const sin = filas.some((f) => f[1] == null);
    return `<ul class="pn-plan">${filas.map(([t, c, cu]) => `<li><span>${esc(t)}${cu ? selFuente(p, cu) : ''}</span><b class="${c == null ? 'es-falta' : ''}">${c == null ? 'cuántos: a definir' : esc(c)}</b></li>`).join('')}</ul>
      <p class="pn-ayuda">${etapa(p.estado) >= 1 && p.estado !== 'cancelado' ? 'No se descontó todavía. <button type="button" class="pn-link" data-descontar-ya>Descontar ahora</button>' : 'Se descuenta del stock cuando pasa al taller.'}${sin ? ' Lo que dice «a definir» no se descuenta: anotalo abajo cuando lo sepas.' : ''}</p>`;
  }
  // lo que falta saber de un pedido, para anotarlo ahí mismo (y que quede para la próxima)
  function htmlFalta(p) {
    const { F, color } = faltaDe(p); if (!F.length && !color) return '';
    const u = (id) => (id.startsWith('tiento') ? 'metros' : id.startsWith('cuero:') ? 'm²' : 'unidades');
    return `<div class="pn-aprende">
      <p class="pn-aprende__t">El panel todavía no sabe esto, porque es la primera vez que lo piden</p>
      ${color ? `<div class="pn-aprende__f"><span>¿Los remaches y ojalillos de este pedido son plateados o dorados?</span><span class="pn-aprende__b"><button type="button" class="pn-btn pn-btn--borde pn-btn--chico" data-metal-de="plata">Plateados</button><button type="button" class="pn-btn pn-btn--borde pn-btn--chico" data-metal-de="oro">Dorados</button></span></div>` : ''}
      ${F.map((f) => `<div class="pn-aprende__f"><span>${esc(f.t)}${f.costura ? '' : ': ¿cuántos lleva una pieza?'}</span><span class="pn-aprende__b"><input type="text" min="0" step="any" inputmode="decimal" placeholder="${u(f.id)}" data-ll-cant="${esc(f.clave)}"><button type="button" class="pn-btn pn-btn--borde pn-btn--chico" data-ll-guardar="${esc(f.clave)}" data-ll-nombre="${esc(f.t)}">Guardar</button></span></div>`).join('')}
      ${F.length ? '<p class="pn-ayuda">Se guarda: la próxima vez que pidan lo mismo, se descuenta solo.</p>' : ''}
    </div>`;
  }
  // si el pedido ya se descontó y ahora se sabe algo más, se descuenta lo que faltaba
  // (solo de los materiales que tienen que ver con lo que se acaba de anotar: lo que se cambió a mano queda como está)
  async function completarUso(p, cuales) {
    const us = movs.filter((x) => x.pedido_id === p.id && x.tipo === 'uso'); if (!us.length) return;
    const ya = (k) => us.filter((u) => u.item === k).reduce((t, u) => t + Number(u.cantidad), 0);
    const nuevos = lleva(p).L.filter((x) => cuales(x.item) && !/^(cuero|retazo):/.test(x.item) && !/^tiento-(?!\d)/.test(x.item))   // el cuero (y el tiento del trenzado) de un pedido ya descontado no se recalcula
      .map((x) => ({ ...x, cantidad: Number((x.cantidad - ya(x.item)).toFixed(4)) })).filter((x) => x.cantidad < 0);
    if (!nuevos.length) return;
    const r = await api('movimientos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(nuevos.map((x) => ({ ...x, tipo: 'uso', pedido_id: p.id, fecha: hoy() }))) });
    movs.unshift(...r); await cargarStock();
  }
  async function pintarMatPedido(p) {
    const caja = $('[data-ped-mat]', cuerpo); if (!caja) return;
    try { await cargarTaller(); } catch (e) { caja.innerHTML = ''; return; }
    if (falta13) { caja.innerHTML = '<p class="pn-ayuda">Para llevar el stock, falta correr en Supabase el SQL del paso 13.</p>'; return; }
    const us = movs.filter((x) => x.pedido_id === p.id && x.tipo === 'uso');
    const opciones = [...cueros.filter(enRollo).map((c) => ['cuero:' + c.id, c.nombre + ' (m²)']), ...cueros.filter(enRetazo).map((c) => ['retazo:' + c.id, 'Retazos de ' + c.nombre.toLowerCase() + ' (g)']), ...materiales.filter((m) => m.grupo !== 'cuero').map((m) => [m.id, m.nombre])];
    caja.innerHTML = `${us.length ? `<ul class="pn-pagos">${us.map((x) => `<li><span class="pn-pagos__n">Usado</span><span>${esc(esCuero(x.item) ? nombreCosa(x.item) : nombreDe(x.item))}${esCuero(x.item) ? ` <button type="button" class="pn-link pn-fuente__c" data-mov-cambiar="${x.id}">${esRetazo(x.item) ? 'Pasar al rollo' : 'Pasar a retazos'}</button>` : ''}</span><b>${cant(-x.cantidad)} ${unidadDe(x.item)}</b><button type="button" class="pn-mat__x" data-mov-quitar="${x.id}" aria-label="Quitar">×</button></li>`).join('')}</ul>`
      : planMat(p)}
      ${faltaLL ? '<p class="pn-ayuda">Para que el panel aprenda cuánto lleva cada cosa, falta correr en Supabase el SQL del paso 34.</p>' : htmlFalta(p)}
      <div class="pn-pago-nuevo pn-pago-nuevo--mat">
        <label>Material <select data-mov-item>${opciones.map(([k, n]) => `<option value="${esc(k)}">${esc(n)}</option>`).join('')}</select></label>
        <label>Cantidad <input type="text" min="0" step="any" inputmode="decimal" data-mov-cant></label>
        <button class="pn-btn pn-btn--borde pn-btn--chico" type="button" data-mov-mas>Anotar</button>
      </div>`;
    caja.onchange = async (e) => {
      const sf = e.target.closest('[data-cuero-de]'); if (!sf) return;
      try { await guardarFuente(p, sf.dataset.cueroDe, sf.value); pintarMatPedido(p); aviso(`Se va a descontar ${sf.value === 'retazo' ? 'de los retazos' : 'del rollo'}.`); }
      catch (err) { aviso(/cuero_de|column|PGRST204/.test(String(err.message)) ? 'Falta correr en Supabase el SQL del paso 31.' : errorDe(err), true); pintarMatPedido(p); }
    };
    caja.onclick = async (e) => {
      if (e.target.closest('[data-descontar-ya]')) { const x = await descontar(p); pintarMatPedido(p); aviso(x.trim() || 'No había nada para descontar.', /No se pudieron/.test(x)); return; }
      const md = e.target.closest('[data-metal-de]'), lg = e.target.closest('[data-ll-guardar]');
      if (md) {
        try { await api(`pedidos?id=eq.${p.id}`, { method: 'PATCH', body: JSON.stringify({ metal_de: md.dataset.metalDe }) }); p.metal_de = md.dataset.metalDe; await completarUso(p, (k) => /^(remache|ojalillo)-/.test(k)); pintarMatPedido(p); aviso(`Remaches ${md.dataset.metalDe === 'plata' ? 'plateados' : 'dorados'}.`); }
        catch (err) { aviso(/metal_de|column|PGRST204/.test(String(err.message)) ? 'Falta correr en Supabase el SQL del paso 34.' : errorDe(err), true); }
        return;
      }
      if (lg) {
        const k = lg.dataset.llGuardar, v = Number($(`[data-ll-cant="${CSS.escape(k)}"]`, caja).value);
        if (!(v >= 0) || $(`[data-ll-cant="${CSS.escape(k)}"]`, caja).value === '') { aviso('Escribí cuántos lleva.', true); return; }
        try {
          await api('cuanto_lleva', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ clave: k, nombre: lg.dataset.llNombre, cantidad: v, actualizado: new Date().toISOString() }) });
          const ids = faltaDe(p).F.filter((f) => f.clave === k).map((f) => f.id);
          LL[k] = v; await completarUso(p, (it) => ids.includes(it) || (ids.some((x) => x.endsWith('-?')) && /^(remache|ojalillo)-/.test(it))); pintarMatPedido(p); aviso('Guardado. La próxima vez se descuenta solo.');
        } catch (err) { aviso(errorDe(err), true); }
        return;
      }
      const q = e.target.closest('[data-mov-quitar]'), cb = e.target.closest('[data-mov-cambiar]');
      if (cb) {
        const x = movs.find((m) => m.id === +cb.dataset.movCambiar); if (!x) return;
        const ret = esRetazo(x.item), cu = idCu(x.item), c = ret ? -Number((-x.cantidad / G_M2).toFixed(4)) : -Math.round(-x.cantidad * G_M2);
        try {
          await api(`movimientos?id=eq.${x.id}`, { method: 'DELETE' }); movs = movs.filter((m) => m.id !== x.id);
          const [nv] = await api('movimientos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ item: (ret ? 'cuero:' : 'retazo:') + cu, cantidad: c, tipo: 'uso', pedido_id: p.id, fecha: x.fecha }) });
          movs.unshift(nv); try { await guardarFuente(p, cu, ret ? 'rollo' : 'retazo'); } catch (er) { /* sin el paso 31: igual se pasó */ }
          await cargarStock(); pintarMatPedido(p); aviso(`Se descontó ${ret ? 'del rollo' : 'de los retazos'}.`);
        } catch (err) { aviso(errorDe(err), true); }
        return;
      }
      try {
        if (q) { await api(`movimientos?id=eq.${q.dataset.movQuitar}`, { method: 'DELETE' }); movs = movs.filter((x) => x.id !== +q.dataset.movQuitar); }
        else if (e.target.closest('[data-mov-mas]')) {
          const c = Number($('[data-mov-cant]', caja).value); if (!(c > 0)) { aviso('Escribí cuánto se usó.', true); return; }
          const [r] = await api('movimientos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ item: $('[data-mov-item]', caja).value, cantidad: -c, tipo: 'uso', pedido_id: p.id, fecha: hoy() }) });
          movs.unshift(r);
        } else return;
        await cargarStock(); pintarMatPedido(p); aviso('Stock actualizado.');
      } catch (err) { aviso(errorDe(err), true); }
    };
  }

  // ficha de un cuero o un material: cómo se consigue, cuánto hay, para cuánto alcanza y todos sus movimientos
  function abrirFicha(k) {
    const x = cosaDe(k); if (!x) return;
    const cu = esCuero(k), u = unidadDe(k), ms = movs.filter((m) => m.item === k);
    const um = usoMes(k);
    abrirHoja(`
      <p class="pn-hoja__cod">${esRetazo(k) ? 'Retazos' : cu ? 'Cuero en rollo' : catNombreMat(x.grupo)}</p>
      <h2 id="hoja-t">${esc(x.nombre)}</h2>
      ${cu ? '' : fotoDe(x.id) ? `<div class="pn-ficha__foto pn-ficha__foto--obj"><img src="${fotoDe(x.id)}" alt="" onerror="this.parentNode.remove()"></div>` : ''}
      <div class="pn-ficha__cifras">
        <div><b>${x.cantidad != null ? cant(x.cantidad) + ' ' + u : '—'}</b><span>Hay</span></div>
        <div><b>${um ? cant(um) + ' ' + u : '—'}</b><span>Se usa por mes</span></div>
        <div><b>${x.minimo != null ? cant(x.minimo) + ' ' + u : '—'}</b><span>Avisa con</span></div>
        <div><b>${(cu ? grupoCuero(x) : x) ? money(Math.round(Number((cu ? grupoCuero(x) : x).costo) * (x._ret ? 1000 / G_M2 : 1))) : '—'}</b><span>Cuesta ${x._ret ? 'el kg' : cu ? 'el m²' : x.unidad === 'unidad' ? 'cada una' : 'el ' + esc(x.unidad)}</span></div>
      </div>
      ${cu && alcanza(x) ? `<p class="pn-ficha__alc">${esc(alcanza(x))}.${dura(x, k) ? ' ' + esc(dura(x, k)) + '.' : ''}</p>` : dura(x, k) ? `<p class="pn-ficha__alc">${esc(dura(x, k))}.</p>` : ''}
      <form data-form-ficha>
        ${cu ? `<div class="pn-bloque">
          <h3 class="pn-bloque__t">Cómo se consigue</h3>
          <div class="pn-seg" role="radiogroup">${[['', 'Sin clasificar'], ['metro', 'Por metro'], ['retazo', 'Solo retazos']].map(([v, n]) => `<label><input type="radio" name="compra" value="${v}" ${(x.compra || '') === v ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
          <p class="pn-ayuda">Los que se consiguen por metro van en «Armá el tuyo». Los retazos, para piezas únicas de la tienda.</p>
          <div class="pn-campos" style="margin-top:14px">
            <label class="pn-ancho">Nombre <input name="nombre" maxlength="60" required value="${esc(x.nombre)}"></label>
            ${fotoWeb(x.id) ? `<div class="pn-ancho pn-ficha__web"><img src="img/cuero-${esc(x.id)}-sm.jpg" alt="" onerror="this.remove()"><div><label class="pn-check"><input type="checkbox" name="en_web" ${x.en_web !== false ? 'checked' : ''}> Se ofrece en «Armá el tuyo»</label><small>Así se ve en la web. Si no es este cuero, avisá antes de tildarlo.</small></div></div>`
              : '<div class="pn-ancho pn-ficha__web pn-ficha__web--no"><input type="checkbox" name="en_web" hidden><p>No se puede ofrecer en «Armá el tuyo»: <b>falta la foto</b> de este cuero.</p></div>'}
            <label>Dónde se compra <input name="proveedor" maxlength="80" value="${esc(x.proveedor || '')}" placeholder="Ej.: Casa Greco"></label>
            ${x._ret ? `<label>Precio del kg ($) <input name="kg" type="text" min="0" step="any" inputmode="decimal" value="${(() => { const g = materiales.find((m) => m.id === 'cuero-retazo'); return g ? Math.round(Number(g.costo) * 1000 / G_M2) : ''; })()}"><small class="pn-ayuda">Es el mismo para todos los retazos.</small></label>` : `<label>Precio por m² ($) <input name="costo" type="text" min="0" step="any" inputmode="decimal" value="${x.costo ?? ''}" placeholder="${(() => { const g = x.grupo && materiales.find((m) => m.id === x.grupo); return g ? 'Si no, ' + Number(g.costo) + ' (' + esc(nombreGrupo(g)) + ')' : 'Ej.: 1500'; })()}"></label>`}
            <label class="pn-ancho">Nota <input name="nota" maxlength="300" value="${esc(x.nota || '')}" placeholder="Ej.: en Greco lo tienen solo en negro y suela"></label>
          </div>
        </div>` : `<div class="pn-bloque">
          <h3 class="pn-bloque__t">Datos</h3>
          <div class="pn-campos">
            <label class="pn-ancho">Nombre <input name="nombre" required maxlength="80" value="${esc(x.nombre)}"></label>
            <label>Cuesta ($ por ${esc(x.unidad)}) <input name="costo" type="text" step="any" min="0" inputmode="decimal" value="${Number(x.costo)}"></label>
            <label>Nota <input name="nota" maxlength="300" value="${esc(x.nota || '')}" placeholder="Ej.: dónde se compra"></label>
          </div>
        </div>`}
        <div class="pn-bloque">
          <h3 class="pn-bloque__t">Anotar un movimiento</h3>
          <div class="pn-pago-nuevo pn-pago-nuevo--mov">
            <label>Qué <select name="mtipo"><option value="compra">Compré</option><option value="ajuste-mas">Apareció de más</option><option value="ajuste-menos">Hay de menos</option><option value="uso">Lo usé</option></select></label>
            <label>Cuánto (${u}) <input name="mcant" type="text" min="0" step="any" inputmode="decimal"></label>
            <label>Nota <input name="mnota" maxlength="200" placeholder="Opcional"></label>
            <button class="pn-btn pn-btn--borde pn-btn--chico" type="button" data-mov-anotar>Anotar</button>
          </div>
          <p class="pn-ayuda">Las compras que cargás en Finanzas ya suman solas. Lo de los pedidos se descuenta solo al pasar al taller.</p>
        </div>
        <div class="pn-bloque">
          <h3 class="pn-bloque__t">Movimientos</h3>
          ${ms.length ? `<ul class="pn-movs">${ms.slice(0, 60).map((m) => `<li><span class="pn-movs__t pn-movs__t--${m.tipo}">${TIPO_MOV[m.tipo]}</span><span>${fecha(m.fecha)}${m.pedido_id ? ` · <button class="pn-link" type="button" data-abrir-ped="${m.pedido_id}">${codigo(m.pedido_id)}</button>` : ''}${m.gasto_id ? ' · con su gasto' : ''}${m.nota ? ' · ' + esc(m.nota) : ''}</span><b class="${m.cantidad < 0 ? 'es-menos' : 'es-mas'}">${m.cantidad > 0 ? '+' : '−'}${cant(Math.abs(m.cantidad))} ${u}</b><button type="button" class="pn-mat__x" data-ficha-quitar="${m.id}" aria-label="Borrar movimiento">×</button></li>`).join('')}</ul>`
            : '<p class="pn-ayuda">Todavía no hay movimientos.</p>'}
        </div>
        <div class="pn-pie"><button class="pn-btn" type="submit">Guardar la ficha</button>${cu ? '<div class="pn-pie__links"><button class="pn-link pn-link--peligro" type="button" data-borrar-cuero>Borrar este cuero</button></div>' : ''}</div>
      </form>`);
    const f = $('[data-form-ficha]', cuerpo);
    const bc = $('[data-borrar-cuero]', cuerpo);
    if (bc) bc.addEventListener('click', async () => {
      if (!confirm(`¿Borrar «${x.nombre}» del panel, con el rollo y los retazos? No se puede deshacer. Si solo no lo querés en la web, destildá «Se ofrece en Armá el tuyo». Los pedidos que lo llevan se siguen viendo bien.`)) return;
      try {
        await api(`cueros?id=eq.${encodeURIComponent(x.id)}`, { method: 'DELETE' });
        cueros = cueros.filter((c) => c.id !== x.id); cerrarHoja(); pintarMat(); aviso(`${x.nombre}: borrado.`);
      } catch (err) { aviso(errorDe(err), true); }
    });
    if (cu) {
      // los retazos no van al armador: al elegir «Solo retazos» se apaga solo (se puede volver a prender)
      f.addEventListener('change', (e) => { if (e.target.name === 'compra' && !f.en_web.hidden) f.en_web.checked = e.target.value !== 'retazo'; });
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const datos = { nombre: f.nombre.value.trim() || x.nombre, compra: f.compra.value || null, en_web: f.en_web.checked, proveedor: f.proveedor.value.trim() || null, nota: f.nota.value.trim() || null };
        if (f.costo) datos.costo = f.costo.value === '' ? null : Math.max(0, Number(f.costo.value)) || 0;
        let cambioCosto = 'costo' in datos && datos.costo !== (x.costo == null ? null : Number(x.costo));
        try {
          // retazos: el precio es por kg y vale para todos; se guarda en m² (1 m² ≈ G_M2 gramos)
          const gr = materiales.find((m) => m.id === 'cuero-retazo');
          if (f.kg && gr && f.kg.value !== '' && Math.round(Number(f.kg.value)) !== Math.round(Number(gr.costo) * 1000 / G_M2)) {
            const costo = Number((Math.max(0, Number(f.kg.value)) * G_M2 / 1000).toFixed(2));
            await api('materiales?id=eq.cuero-retazo', { method: 'PATCH', body: JSON.stringify({ costo }) });
            gr.costo = costo; cambioCosto = true;
          }
          await api(`cueros?id=eq.${encodeURIComponent(x.id)}`, { method: 'PATCH', body: JSON.stringify(datos) });
          Object.assign(cueros.find((c) => c.id === x.id) || x, datos); Object.assign(x, datos); pintarMat(); abrirFicha(k);
          aviso(`${x.nombre}: guardado.${cambioCosto ? ' Los costos se recalcularon.' : ''}${x.en_web ? '' : ' Ya no aparece en «Armá el tuyo».'}`);
        } catch (err) { aviso(/costo|column|PGRST204/.test(String(err.message)) ? 'Falta correr en Supabase el SQL del paso 32.' : errorDe(err), true); }
      });
    } else {
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const datos = { nombre: f.nombre.value.trim() || x.nombre, costo: Math.max(0, Number(f.costo.value)) || 0, nota: f.nota.value.trim() || null };
        try {
          const [r] = await api(`materiales?id=eq.${encodeURIComponent(x.id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(datos) });
          Object.assign(x, r); pintarMat(); quieto = true; abrirFicha(k); aviso(`${x.nombre}: guardado. Los costos se recalcularon.`);
        } catch (err) { aviso(errorDe(err), true); }
      });
    }
    cuerpo.onclick = async (e) => {
      const ped = e.target.closest('[data-abrir-ped]'); if (ped) { if (!pedidos.length) await traerPedidos(); abrir(+ped.dataset.abrirPed); return; }
      const q = e.target.closest('[data-ficha-quitar]');
      const an = e.target.closest('[data-mov-anotar]');
      if (!q && !an) return;
      try {
        if (q) {
          if (!confirm('¿Borrar este movimiento? Lo que hay se corrige solo.')) return;
          await api(`movimientos?id=eq.${q.dataset.fichaQuitar}`, { method: 'DELETE' }); movs = movs.filter((m) => m.id !== +q.dataset.fichaQuitar);
        } else {
          const c = Number(f.mcant.value); if (!(c > 0)) { aviso('Escribí cuánto.', true); f.mcant.focus(); return; }
          const t = f.mtipo.value, signo = t === 'compra' || t === 'ajuste-mas' ? 1 : -1;
          const [r] = await api('movimientos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ item: k, cantidad: signo * c, tipo: t.startsWith('ajuste') ? 'ajuste' : t, nota: f.mnota.value.trim() || null, fecha: hoy() }) });
          movs.unshift(r);
        }
        await cargarStock(); pintarMat(); quieto = true; abrirFicha(k); aviso('Stock actualizado.');
      } catch (err) { aviso(errorDe(err), true); }
    };
  }
  const catNombreMat = (g) => ({ hebilla: 'Hebilla', herraje: 'Herraje', dije: 'Dije', otro: 'Material' }[g] || 'Material');

  // cuántos herrajes lleva cada opción del armador (lo de «Cuánto lleva»; lo vacío se pregunta en el pedido)
  // «Qué lleva cada pieza»: una tarjeta por pieza del armador, con su foto, el cuero y los herrajes
  const PZ_LL = [
    { n: 'Cintos', foto: 'cinto-faja-leopardo', pos: '38% 55%', lleva: 'Cinto', cu: [['faja', 'Faja', 'Faja: el segundo color, si va en dos'], ['cinto-funcional', 'Cinto funcional (va doble)', 'Cinto funcional: el segundo color, si va en dos']] },
    { n: 'Tarjeteros', foto: 'tarjetero-croco', lleva: 'Tarjetero', cu: [['tarjetero', 'Tarjetero', 'El detalle en otro cuero']] },
    { n: 'Estuches de lentes', foto: 'portalentes-croco', lleva: 'Estuche de lentes', cu: [['porta-lentes', 'Estuche', 'El segundo cuero, si lleva']] },
    { n: 'Portafuegos', foto: 'stock/338', lleva: 'Portafuego', cu: [['portafuego', 'Portafuego', 'El tiento, si va trenzado']] },
    { n: 'Llaveros', foto: 'llaveros-estrella', lleva: 'Llavero', cu: [['llavero', 'Llavero', null]] },
    { n: 'Pulseras', foto: 'pulsera', pos: '55% 68%', lleva: 'Pulsera', ancho: true, cu: [['pulsera', null, null]] },
    { n: 'Collares', foto: 'collar', pos: '50% 40%', lleva: 'Collar', ancho: true, cu: [['collar', null, null]] },
  ];
  const esCueroLL = (x) => x.mat === 'cuero' || x.mat === 'cuero-ancho';
  function filasLL(z) {
    const C = [], H = [];
    z.cu.forEach(([id, t1, t2]) => {
      const c = consumo.find((x) => x.id === id); if (!c) return;
      if (t1) C.push({ t: t1, v: c.m2, ph: '', at: `data-consumo-id="${esc(id)}" name="m2"`, falta: !(Number(c.m2) > 0) });
      if (z.ancho) LLEVA.filter((x) => x.pieza === z.lleva && x.mat === 'cuero-ancho').forEach((x) => C.push({ t: x.texto, v: llevaDe(x.clave), ph: '', at: `data-lleva-k="${esc(x.clave)}"`, falta: llevaDe(x.clave) == null }));
      if (t2) C.push({ t: t2, v: c.m2_segundo, ph: 'la mitad', at: `data-consumo-id="${esc(id)}" name="m2_segundo"`, falta: false, sub: true });
    });
    LLEVA.filter((x) => x.pieza === z.lleva && x.mat === 'cuero').forEach((x) => C.push({ t: x.texto, v: llevaDe(x.clave), ph: '', at: `data-lleva-k="${esc(x.clave)}"`, falta: llevaDe(x.clave) == null }));
    LLEVA.filter((x) => x.pieza === z.lleva && !esCueroLL(x)).forEach((x) => H.push({ t: x.texto, v: llevaDe(x.clave), ph: '', at: `data-lleva-k="${esc(x.clave)}"`, falta: llevaDe(x.clave) == null, u: x.mat.startsWith('tiento') ? 'm' : 'u.' }));
    return { C, H };
  }
  const faltanLleva = () => PZ_LL.reduce((t, z) => { const { C, H } = filasLL(z); return t + [...C, ...H].filter((f) => f.falta).length; }, 0);
  function pintarLleva() {
    const caja = $('[data-lleva]'); if (!caja) return;
    if (faltaLL) { caja.innerHTML = '<p class="pn-falta"><b>Falta correr en Supabase el SQL del paso 34</b> para anotar lo que lleva cada pieza.</p>'; return; }
    const fila = (f, u) => `<li class="pn-ll__f${f.falta ? ' es-falta' : ''}${f.sub ? ' es-sub' : ''}"><span class="pn-ll__t">${esc(f.t)}${f.falta ? '<small>Falta</small>' : ''}</span><span class="pn-mf__in"><input type="text" min="0" step="any" inputmode="decimal" ${f.at} value="${f.v ?? ''}" placeholder="${esc(f.ph)}" aria-label="${esc(f.t)}"><small>${u}</small></span></li>`;
    caja.innerHTML = `<div class="pn-ll">${PZ_LL.map((z, i) => {
      const { C, H } = filasLL(z), nf = [...C, ...H].filter((f) => f.falta).length;
      return `<article class="pn-ll__p" style="--i:${i}">
        <header class="pn-ll__h"><span class="pn-ll__foto"><img src="img/${esc(z.foto)}-sm.jpg" alt="" loading="lazy" style="object-position:${z.pos || '50% 50%'}"></span><h3>${esc(z.n)}</h3>${nf ? `<span class="pn-ll__falta">Faltan ${nf}</span>` : '<span class="pn-ll__ok">Completo</span>'}</header>
        <div class="pn-ll__cuerpo${C.length && H.length ? ' es-dos' : ''}">
          ${C.length ? `<div><p class="pn-ll__s">Cuero</p><ul>${C.map((f) => fila(f, 'm²')).join('')}</ul></div>` : ''}
          ${H.length ? `<div><p class="pn-ll__s">Herrajes</p><ul>${H.map((f) => fila(f, f.u)).join('')}</ul></div>` : ''}
        </div>
      </article>`;
    }).join('')}</div>`;
  }
  // cuánto cuero lleva cada pieza (lo completa Julia; sin esto, los cueros no se descuentan solos)
  function pintarConsumo() {
    const caja = $('[data-consumo]'); if (!caja) return;
    if (falta13) { caja.innerHTML = ''; return; }
    caja.innerHTML = `<div class="pn-mfs">${consumo.map((x, i) => `
      <article class="pn-mf pn-mf--pr${Number(x.m2) > 0 ? '' : ' es-poco'}" style="--i:${i}">
        <div class="pn-mf__foto">${fotoPr(x.id)}${Number(x.m2) > 0 ? '' : '<span class="pn-mf__alerta">Falta el dato</span>'}</div>
        <div class="pn-mf__cuerpo">
          <h3 class="pn-mf__n">${esc(x.nombre)}</h3>
          <div class="pn-mf__campos pn-mf__campos--m2">
            <label><span>Toda la pieza</span><span class="pn-mf__in"><input data-consumo-id="${esc(x.id)}" name="m2" type="text" min="0" step="any" inputmode="decimal" value="${x.m2 ?? ''}" aria-label="${esc(x.nombre)}: toda la pieza"><small>m²</small></span></label>
            <label><span>Del segundo color</span><span class="pn-mf__in"><input data-consumo-id="${esc(x.id)}" name="m2_segundo" placeholder="la mitad" type="text" min="0" step="any" inputmode="decimal" value="${x.m2_segundo ?? ''}" aria-label="${esc(x.nombre)}: del segundo color, si va en dos"><small>m²</small></span></label>
          </div>
        </div>
      </article>`).join('')}</div>`;
  }



  /* ---------------- secciones (se recuerda en la dirección: #tienda, #precios) ---------------- */
  async function ir(v) {
    if (!SECCIONES.includes(v)) v = 'pedidos';
    mostrar(v); window.scrollTo(0, 0); animar = animarSt = true;
    if (location.hash.slice(1) !== (v === 'pedidos' ? '' : v)) history.replaceState(null, '', v === 'pedidos' ? location.pathname : '#' + v);
    try {
      if (v === 'pedidos' || v === 'historial') await cargar();
      else if (v === 'finanzas') { await cargarFin(); pintarFin(); }
      else if (v === 'ventas') { await cargarVentas(); pintarVentas(); }
      else if (v === 'materiales') { await cargarMat(); pintarMat(); }
      else if (v === 'tienda') { await cargarStock(); pintarStock(); }
      else { await cargarPrecios(); try { await cargarTaller(); } catch (e) { /* sin el paso 13 */ } pintarPrecios(); pintarConsumo(); }
    } catch (err) {
      aviso(/42P01|does not exist|404/.test(String(err.message)) ? (v === 'precios' ? 'Falta correr en Supabase el SQL del paso 6 (06-precios.sql).' : v === 'tienda' ? 'Falta correr en Supabase el SQL del paso 4 (04-stock.sql).' : 'Falta correr en Supabase el SQL del paso 12 (12-finanzas-y-taller.sql).') : errorDe(err), true);
    }
  }
  $('[data-nav]').addEventListener('click', (e) => { const b = e.target.closest('[data-ir]'); if (b) ir(b.dataset.ir); });

  /* ---------------- arranque ---------------- */
  async function arrancar() {
    if (!(await token())) { mostrar('entrar'); return; }
    let esAdmin = false;
    try { esAdmin = await api('rpc/es_admin', { method: 'POST', body: '{}' }); } catch (e) { aviso(errorDe(e), true); mostrar('entrar'); return; }
    if (!esAdmin) { mostrar('sin-permiso'); return; }
    const v = location.hash.slice(1);
    await ir(SECCIONES.includes(v) ? v : 'pedidos');
    // el número de pedidos nuevos en el menú, aunque se entre por otra sección
    if (v && v !== 'pedidos') api('pedidos?select=id&estado=eq.nuevo').then((r) => { $('[data-nav-nuevos]').textContent = r.length || ''; }).catch(() => {});
  }

  // vuelve del mail (invitación o "me olvidé"): la sesión viene en el link; se pide elegir contraseña
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get('access_token')) {
    guardar({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') || 3600 });
    history.replaceState(null, '', location.pathname);
    if (['invite', 'recovery', 'signup'].includes(h.get('type'))) mostrar('clave'); else arrancar();
  } else if (h.get('error_description')) {
    history.replaceState(null, '', location.pathname);
    mostrar('entrar');
    $('[data-form-entrar] [data-err]').textContent = /expired/i.test(h.get('error_description')) ? 'El link del mail ya venció. Tocá «Me olvidé la contraseña» para recibir otro.' : h.get('error_description');
  } else arrancar();

  // al volver a la pestaña, se actualiza la lista (por si entró un pedido)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('[data-vista="pedidos"]').hidden && hoja.hidden) cargar().catch(() => {}); });
  document.fonts && document.fonts.ready.then(moverMarca);
})();
