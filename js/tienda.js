/* =========================================================
   Decora.te — tienda: piezas, producto, carrito y adelantos del inicio
   ========================================================= */
(window.DT_STOCK_LISTO || Promise.resolve()).then(() => {
  'use strict';
  const D = window.DT;
  const S = window.DTSite;
  // envío y retiro, bien a la vista debajo del botón de compra
  const envioHtml = () => `<div class="pdp__envio"><p><b>Envío a domicilio</b><span>A todo Montevideo · $${S.ENTREGA.envio}</span></p><p><b>Retiro gratis</b><span>En ${S.ENTREGA.puntos.slice(0, -1).join(', ')} o ${S.ENTREGA.puntos.at(-1)}</span></p></div>`;
  if (!D || !S) return;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const { money, range, esc, Cart } = S;
  const prod = (id) => D.productos.find((p) => p.id === id);

  /* ---------------- precios de un producto ---------------- */
  function fromPrice(p) {
    if (p.base) return { min: p.base, max: p.base };
    const g = p.opciones[0];
    const ps = g.items.map((i) => i.price);
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }
  const fromText = (p) => { const r = fromPrice(p); return r.min === r.max ? money(r.min) : 'Desde ' + money(r.min); };
  function priceFor(p, sel) {
    let min = p.base || 0, max = p.base || 0;
    p.opciones.forEach((g) => { const it = g.items.find((i) => i.id === sel[g.key]); if (it) { min += it.price; max += it.max != null ? it.max : it.price; } });
    return { min, max };
  }

  /* ---------------- tarjetas ---------------- */
  function card(p, extra = '') {
    const a = p.fotos[0], b = p.fotos[1];
    const media = a
      ? `<img src="img/${a}-sm.jpg" srcset="img/${a}-sm.jpg 800w, img/${a}.jpg 1600w" sizes="(min-width: 900px) 34vw, 50vw" alt="${esc(p.alts[0])}" loading="lazy"${p.pos && p.pos[0] ? ` style="object-position:${p.pos[0]}"` : ''}>${b ? `<img class="card__alt" src="img/${b}-sm.jpg" alt="" loading="lazy">` : ''}`
      : '<span class="placeholder"></span>';
    return `<article class="card ${extra}">
      <a class="card__media" href="producto.html?p=${p.id}" data-cursor="Ver" aria-label="${esc(p.name)}">${media}</a>
      <div>
        <h3 class="card__name"><a href="producto.html?p=${p.id}">${esc(p.name)}</a></h3>
        <p class="card__meta"><span>${esc(p.line)}</span><b>${fromText(p)}</b></p>
      </div>
    </article>`;
  }
  const beltCard = () => `<article class="card card--wide">
      <a class="card__media" href="arma.html?p=cinto" data-cursor="Armar"><img src="img/cinto-cebra-bordo-sm.jpg" srcset="img/cinto-cebra-bordo-sm.jpg 800w, img/cinto-cebra-bordo.jpg 1600w" sizes="100vw" alt="Cinto ancho de cebra y bordó con hebilla trabajada" loading="lazy" style="object-position:50% 40%"><img class="card__alt" src="img/cinto-turquesa-sm.jpg" alt="" loading="lazy"></a>
      <div>
        <h3 class="card__name"><a href="arma.html?p=cinto">Cinto a medida</a></h3>
        <p class="card__meta"><span>Elegís cueros, hebilla y unión</span><b>Desde ${money(D.tipos[0].min)}</b></p>
      </div>
    </article>`;

  const grid = $('[data-catalog]');
  if (grid) grid.innerHTML = beltCard() + D.productos.map((p) => card(p)).join('');

  const home = $('[data-cards-home]');
  if (home) {
    const isFour = home.classList.contains('cards--four');
    const belt = `<article class="card">
      <a class="card__media" href="arma.html?p=cinto" data-cursor="Armar"><img src="img/cinto-blanco-sm.jpg" alt="Cinto blanco con tachas y hebilla dorada" loading="lazy" style="object-position:50% 45%"><img class="card__alt" src="img/cinto-turquesa-sm.jpg" alt="" loading="lazy"></a>
      <div><h3 class="card__name"><a href="arma.html?p=cinto">Cinto a medida</a></h3><p class="card__meta"><span>Para usar</span><b>Desde ${money(D.tipos[0].min)}</b></p></div>
    </article>`;
    home.innerHTML = (isFour ? belt : '') + ['porta-lentes', 'tarjetero', 'pulsera'].map((id) => card(prod(id))).join('');
  }

  /* ---------------- fila de categorías chicas (inicio) ---------------- */
  const row = $('[data-cat-row]');
  if (row) {
    row.innerHTML = D.categorias.map((c) => `
      <a class="tile" href="${c.href}">
        <span class="tile__img">${c.foto ? `<img src="img/${c.foto}-sm.jpg" alt="" loading="lazy" style="object-position:${c.pos || '50% 50%'}">` : '<span class="tile__empty">Foto<br>pendiente</span>'}</span>
        <span class="tile__name">${esc(c.name)}</span>
        <span class="tile__price">Desde ${money(c.desde)}</span>
      </a>`).join('') + `
      <a class="tile tile--make" href="arma.html">
        <span class="tile__img"><span class="tile__swatches">${D.cueros.slice(0, 4).map((c) => `<i style="background-image:url(img/cuero-${c.id}-sm.jpg)"></i>`).join('')}</span></span>
        <span class="tile__name">Armá el tuyo</span>
        <span class="tile__price">A tu medida</span>
      </a>`;
  }

  /* ---------------- categorías (inicio) ---------------- */
  const cats = $('[data-cats]');
  if (cats) {
    cats.innerHTML = D.categorias.map((c, i) => `
      <a class="cat ${i === 0 ? 'cat--main' : ''}" href="${c.href}" data-cursor="Ver">
        <span class="cat__media">${c.foto ? `<img src="img/${c.foto}-sm.jpg" srcset="img/${c.foto}-sm.jpg 1000w, img/${c.foto}.jpg 2000w" sizes="(min-width: 900px) ${i === 0 ? 50 : 25}vw, ${i === 0 ? 100 : 50}vw" alt="" loading="lazy" style="object-position:${c.pos || '50% 50%'}">` : '<span class="placeholder placeholder--dark"></span>'}</span>
        <span class="cat__txt"><b>${esc(c.name)}</b><small>Desde ${money(c.desde)}</small></span>
      </a>`).join('') + `
      <a class="cat cat--make" href="#armar">
        <span class="cat__txt"><small>Personalizá</small><b>Armá el tuyo</b><span class="cat__swatches">${D.cueros.slice(0, 6).map((c) => `<i style="background-image:url(img/cuero-${c.id}-sm.jpg)"></i>`).join('')}</span></span>
      </a>`;
  }

  /* ---------------- tira de cueros ---------------- */
  const strip = $('[data-leathers-strip]');
  if (strip) {
    const item = (c) => `<figure class="lstrip__item"><span style="background-image:url(img/cuero-${c.id}-sm.jpg)"></span><figcaption>${esc(c.name)}</figcaption></figure>`;
    strip.innerHTML = `<div class="lstrip"><div class="lstrip__track">${D.cueros.map(item).join('')}${D.cueros.map(item).join('')}</div></div>`;
  }

  /* =========================================================
     STOCK: categorías y piezas reales (js/stock.js)
     ========================================================= */
  const STOCK = window.DT_STOCK || [];
  const cat = (id) => D.categorias.find((c) => c.id === id);
  const stockPrice = (s) => (s.desde ? `Desde ${money(s.min)}` : range(s.min, s.max));
  const img = (f, sm = true) => `img/${f}${sm ? '-sm' : ''}.jpg`;
  // ?v=…: subirlo cuando se cambian fotos con el mismo nombre, así el navegador no muestra las viejas
  const FOTOS_V = '4';
  const stockImg = (n, sm = true) => (/^https?:/.test(n) ? n : `img/stock/${n}${sm ? '-sm' : ''}.jpg?v=${FOTOS_V}`);

  // pieza única: no se puede volver a hacer (lo marca Julia en el panel, pieza por pieza). Si la base todavía no lo dice,
  // pulseras, collares, llaveros y portafuegos no son únicas y lo demás sí.
  // Lo que se vuelve a hacer se pide en el talle de cada uno: las pulseras y los cintos y fajas que no son únicos
  const NO_UNICAS = ['pulseras', 'collares', 'llaveros', 'portafuegos'];
  const SE_REHACEN = ['t2', 't10', 'p4', 'p6', 'p8', 'p9', 'd1', 'd5', 'd6', 'f1', 'f2'];   // las que marcó Julia el 9/12, por si la base no responde
  const esUnica = (s) => (typeof s.unica === 'boolean' ? s.unica : !NO_UNICAS.includes(s.cat) && !SE_REHACEN.includes(s.id));
  const TALLES_P = ['XS', 'S', 'M', 'L', 'XL', 'Regulable'];
  const TALLES_C = ['75', '80', '85', '90', '95', '100', '105', '110', '115', '120'];
  const pideTalle = (s) => s.cat === 'pulseras' || (s.cat === 'cintos' && !esUnica(s));
  const tallesDe = (s) => (s.cat === 'cintos' ? TALLES_C : TALLES_P);
  const ayudaTalle = (s) => (s.cat !== 'cintos' ? 'Medí el contorno de tu muñeca: XS 13 a 14,5 cm · S 14,5 a 16 · M 16 a 17,5 · L 17,5 a 19 · XL 19 a 21. Regulable se ajusta a cualquier muñeca.'
    : s.sub === 'funcionales' ? 'Tu talle es el largo en centímetros desde la hebilla hasta el agujero que usás. Si no lo sabés, elegí «No sé mi talle».'
    : 'Tu talle es tu medida de cintura menos 15: si tu cintura mide 100 cm, tu talle es 85. Si no lo sabés, elegí «No sé mi talle».');
  // «No sé mi talle»: se pide igual y el talle se confirma por WhatsApp (el panel lo marca como «falta el talle»)
  const NOSE = 'nose';
  const nombreTalle = (t) => (t === NOSE ? 'talle a confirmar' : 'talle ' + t);
  const medirse = (s) => (s.cat !== 'cintos' ? '' : `<details class="pdp__medir"><summary>Cómo medirte</summary><ol>
    ${s.sub === 'funcionales'
      ? '<li>Agarrá un cinto que ya uses y te quede bien.</li><li>Medí en centímetros desde donde se engancha la hebilla hasta el agujero que usás.</li><li>Esa medida es tu talle.</li>'
      : '<li>Con una cinta métrica, medí tu cintura justo donde vas a llevar el cinto, sin apretar.</li><li>Restale 15: ese es tu talle. Si tu cintura mide 100 cm, tu talle es 85.</li><li>Si te da entre dos talles o tenés dudas, elegí «No sé mi talle».</li>'}
  </ol></details>`);
  const agotada = (s) => s.estado === 'agotada';
  const enCarrito = (s) => Cart.items.some((i) => i.key === 'stock|' + s.id);
  function sumarStock(s, talle) {
    Cart.add({
      key: 'stock|' + s.id + (talle ? '|' + talle : ''), kind: 'stock', unica: esUnica(s), id: s.id, name: s.name,
      detail: (esUnica(s) ? ['Pieza única'] : []).concat(['Código ' + s.id.toUpperCase()], talle === NOSE ? ['Talle a confirmar por WhatsApp'] : talle ? ['Talle ' + talle] : s.talle && !pideTalle(s) ? ['Talle ' + s.talle] : [], s.confirmar ? ['Precio a confirmar'] : []),
      min: s.min, max: s.max, confirmar: s.confirmar, foto: S.fotoStock(s.portada || s.fotos[0]), qty: 1,
    });
  }
  const botonCard = (s) => (agotada(s) ? '<span class="item__agotada">Agotada</span>'
    : `<button type="button" class="item__add" data-add-card>${esUnica(s) && enCarrito(s) ? 'En el carrito' : 'Agregar al carrito'}</button>`);

  function itemCard(s) {
    const a = s.portada || s.fotos[0], b = s.hover, tag = agotada(s) ? 'Agotada' : esUnica(s) ? 'Pieza única' : '';
    return `<div class="item item--pieza${agotada(s) ? ' item--agotada' : ''}">
      <a class="item__link" href="producto.html?id=${s.id}">
        <span class="item__img"><img src="${stockImg(a)}" alt="${esc(s.name)}" loading="lazy">${b ? `<img class="item__alt" src="${stockImg(b)}" alt="" loading="lazy">` : ''}${tag ? `<span class="item__tag">${tag}</span>` : ''}</span>
        <span class="item__name">${esc(s.name)}</span>
        <span class="item__price">${stockPrice(s)}</span>
      </a>
      <div class="item__buy" data-buy-card="${esc(s.id)}">${botonCard(s)}</div>
    </div>`;
  }
  // botón de cada tarjeta: suma al carrito; en las pulseras, primero se elige el talle ahí mismo
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-talle-card]'), b = e.target.closest('[data-add-card]');
    if (!t && !b) return;
    const box = (t || b).closest('[data-buy-card]'), s = STOCK.find((x) => x.id === box.dataset.buyCard);
    if (!s || agotada(s)) return;
    if (t) {
      sumarStock(s, t.dataset.talleCard);
      box.innerHTML = `<p class="item__ok">En el carrito, ${esc(nombreTalle(t.dataset.talleCard))}</p>`;
      S.openDrawer();
      setTimeout(() => { box.innerHTML = botonCard(s); }, 2600);
      return;
    }
    if (pideTalle(s)) {
      box.innerHTML = `<div class="item__talles"><span>Elegí el talle</span><div>${tallesDe(s).map((x) => `<button type="button" data-talle-card="${x}">${x}</button>`).join('')}<button type="button" class="item__nose" data-talle-card="${NOSE}">No sé mi talle</button></div></div>`;
      return;
    }
    if (esUnica(s) && enCarrito(s)) { S.openDrawer(); return; }
    sumarStock(s);
    b.textContent = esUnica(s) ? 'En el carrito' : 'Agregado';
    S.openDrawer();
    if (!esUnica(s)) setTimeout(() => { b.textContent = 'Agregar al carrito'; }, 2000);
  });
  // si se saca algo del carrito, la tarjeta vuelve a ofrecerlo
  document.addEventListener('carrito', () => {
    $$('[data-buy-card]').forEach((box) => { const s = STOCK.find((x) => x.id === box.dataset.buyCard), b = box.querySelector('[data-add-card]'); if (s && b && esUnica(s)) b.textContent = enCarrito(s) ? 'En el carrito' : 'Agregar al carrito'; });
  });
  // Tarjeta "Armá el tuyo": misma forma que las fotos de su categoría (los llaveros son verticales)
  const VERTICALES = ['llaveros', 'porta-lentes', 'portafuegos'];
  const gridClass = (id) => 'shop__grid' + (VERTICALES.includes(id) ? ' shop__grid--vert' : '');
  function customCard(c) {
    if (!c.custom) return '';
    const ar = VERTICALES.includes(c.id) ? '898 / 1600' : '760 / 427';
    return `<a class="item item--custom" href="${c.custom.href}" style="--ar:${ar}">
      <span class="mk">
        <small class="mk__tag">A medida</small>
        <b class="mk__title">${esc(c.custom.label)}</b>
        <span class="mk__txt">${esc(c.custom.txt)} Desde ${money(c.desde)}.</span>
        <span class="mk__foot"><i class="mk__sw">${D.cueros.slice(0, 5).map((x) => `<em style="background-image:url(img/cuero-${x.id}-sm.jpg)"></em>`).join('')}</i><span class="mk__go">Personalizar</span></span>
      </span>
    </a>`;
  }

  // La foto que aparece al pasar el mouse solo se usa si tiene la misma forma que la portada
  // (si una es horizontal y la otra vertical, se vería recortada y rara).
  function fixHover(root = document) {
    $$('.item__alt', root).forEach((alt) => {
      const main = alt.parentElement.querySelector('img:not(.item__alt)');
      const check = () => {
        if (!main.naturalWidth || !alt.naturalWidth) return;
        const r1 = main.naturalWidth / main.naturalHeight, r2 = alt.naturalWidth / alt.naturalHeight;
        if (Math.abs(r1 - r2) / r1 > 0.12) alt.remove();
      };
      [main, alt].forEach((im) => { if (im.complete) check(); else im.addEventListener('load', check, { once: true }); });
    });
  }
  document.addEventListener('DOMContentLoaded', () => fixHover());

  /* ---------------- vitrina de categorías en movimiento (inicio) ---------------- */
  const show = $('[data-showcase]');
  if (show) {
    const card = (c, i) => `
      <a class="sc sc--${i % 3}" href="${c.href}" draggable="false">
        <span class="sc__img"><img src="img/${c.foto}-sm.jpg" alt="" draggable="false"></span>
        <span class="sc__txt"><b>${esc(c.name)}</b><small>Desde ${money(c.desde)}</small></span>
      </a>`;
    const make = `
      <a class="sc sc--make" href="arma.html" draggable="false">
        <span class="sc__img sc__img--make"><span>${D.cueros.slice(0, 9).map((x) => `<i style="background-image:url(img/cuero-${x.id}-sm.jpg)"></i>`).join('')}</span></span>
        <span class="sc__txt"><b>Armá el tuyo</b><small>A tu medida</small></span>
      </a>`;
    const set = D.categorias.map(card).join('') + make;
    show.innerHTML = `<div class="showcase__row">${set}</div><div class="showcase__row" aria-hidden="true">${set}</div>`;
    $$('.showcase__row[aria-hidden] a', show).forEach((a) => a.setAttribute('tabindex', '-1'));

    // se mueve solo, más rápido al scrollear, más lento con el mouse encima; se puede arrastrar
    let pos = 0, speed = 0.45, target = 0.45, boost = 0, lastY = window.scrollY, dragging = false, dragX = 0, dragPos = 0, moved = 0, idleUntil = 0;
    const rowW = () => show.firstElementChild.offsetWidth;
    window.addEventListener('scroll', () => { const y = window.scrollY; boost = Math.min(6, boost + Math.abs(y - lastY) * 0.05); lastY = y; }, { passive: true });
    show.addEventListener('mouseenter', () => { target = 0.12; });
    show.addEventListener('mouseleave', () => { target = 0.45; });
    show.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; dragX = e.clientX; dragPos = pos; show.classList.add('is-drag'); show.setPointerCapture(e.pointerId); });
    show.addEventListener('pointermove', (e) => { if (!dragging) return; const dx = e.clientX - dragX; moved = Math.max(moved, Math.abs(dx)); pos = dragPos + dx; });
    const end = () => { if (!dragging) return; dragging = false; show.classList.remove('is-drag'); idleUntil = performance.now() + 1200; };
    show.addEventListener('pointerup', end);
    show.addEventListener('pointercancel', end);
    show.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    const tick = (now) => {
      speed += (target - speed) * 0.05;
      boost *= 0.93;
      if (!dragging && now > idleUntil) pos -= speed + boost;
      const W = rowW();
      if (W) { while (pos <= -W) pos += W; while (pos > 0) pos -= W; }
      show.style.setProperty('--x', `${pos}px`);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------------- fila de piezas en stock (inicio) ---------------- */
  const stockRow = $('[data-stock-row]');
  if (stockRow) {
    // «Piezas únicas en stock»: solo las piezas únicas (las que no se pueden volver a hacer) y no agotadas.
    // Cambian cada 12 horas (a las 00:00 y a las 12:00, hora del celular o la compu): dos de cada categoría
    // con foto horizontal (cintos y tarjeteros), para que la fila quede pareja
    const HORIZ = {
      cintos: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'f1', 'f2', 'f3', 'f4'],
      tarjeteros: ['t1', 't2', 't3', 't4', 't5', 't10', 't12', 't14', 't15'],
    };
    const turno = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 43200000);
    const lista = Object.keys(HORIZ).flatMap((cat, k) => {
      const hay = HORIZ[cat].map((id) => STOCK.find((s) => s.id === id)).filter((s) => s && esUnica(s) && !agotada(s));   // las que siguen a la venta
      if (!hay.length) return [];
      let x = (turno * 2654435761 + k * 40503) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13;   // mezcla
      const i = (x >>> 0) % hay.length;
      return hay.length > 1 ? [hay[i], hay[(i + 1 + ((x >>> 8) % (hay.length - 1))) % hay.length]] : [hay[i]];
    });
    stockRow.innerHTML = lista.map(itemCard).join('');
  }

  /* ---------------- Armá el tuyo (inicio): cueros + categorías a medida ---------------- */
  const mtoGrid = $('[data-mto-grid]');
  if (mtoGrid) {
    const sw = $('[data-mto-cueros]');
    if (sw) sw.innerHTML = D.cueros.map((c) => `<li><img src="img/cuero-${c.id}-sm.jpg" alt="" loading="lazy" width="600" height="600"><span>${esc(c.name)}</span></li>`).join('');
    // el cinto arriba, grande; abajo dos filas parejas: las tres apaisadas y, debajo, las tres piezas que son
    // verticales (con su foto vertical)
    const fotos = { cintos: 'stock/44', tarjeteros: 'stock/26', 'porta-lentes': 'stock/60', portafuegos: 'stock/342', llaveros: 'stock/352', pulseras: 'stock/1044', collares: 'stock/1005' };
    const VERT = ['porta-lentes', 'portafuegos', 'llaveros'];
    const orden = [D.categorias[0], ...D.categorias.slice(1).filter((c) => !VERT.includes(c.id)), ...D.categorias.filter((c) => VERT.includes(c.id))];
    mtoGrid.innerHTML = orden.map((c, i) => {
      const f = fotos[c.id] || c.foto;
      const main = i === 0, vert = VERT.includes(c.id);
      return `<a class="mto__card${main ? ' mto__card--main' : ''}${vert ? ' mto__card--vert' : ''} mto__card--${c.id}" href="${c.custom.href}" data-fade>
        <span class="mto__img"><img src="img/${f}${main ? '' : '-sm'}.jpg?v=3" alt="${esc(c.name)} hechos a mano" loading="lazy"></span>
        <span class="mto__info">
          <span class="mto__tag">A medida</span>
          <b class="mto__name">${esc(c.custom.label)}</b>
          <span class="mto__desc">${esc(c.custom.txt)}</span>
          <span class="mto__price">Desde ${money(c.desde)}</span>
          ${main ? '<span class="btn btn--cream mto__go">Empezar</span>' : '<span class="mto__link">Personalizar</span>'}
        </span>
      </a>`;
    }).join('');
  }

  /* ---------------- página de categoría (tienda.html?c=…&s=…) ---------------- */
  const shop = $('[data-shop]');
  if (shop) {
    const grid = $('[data-shop-grid]', shop);
    const tabs = $('[data-shop-cats]', shop);
    const subsEl = $('[data-shop-subs]', shop);
    function renderShop() {
      const qs = new URLSearchParams(location.search);
      const c = cat(qs.get('c'));
      const sub = qs.get('s');
      tabs.innerHTML = `<a href="tienda.html" ${!c ? 'aria-current="page"' : ''}>Todo</a>` + D.categorias.map((x) => `<a href="${x.href}" ${c && c.id === x.id ? 'aria-current="page"' : ''}>${esc(x.name)}</a>`).join('');
      subsEl.innerHTML = '';
      if (c) {
        document.title = `${c.name} · Decora.te`;
        let items = STOCK.filter((s) => s.cat === c.id);
        $('[data-shop-title]', shop).textContent = c.name;
        if (c.subs) {
          subsEl.innerHTML = `<a href="${c.href}" ${!sub ? 'aria-current="page"' : ''}>Todos</a>` + c.subs.map((s) => `<a href="${c.href}&s=${s.id}" ${sub === s.id ? 'aria-current="page"' : ''}>${esc(s.name)}</a>`).join('');
          if (sub) items = items.filter((s) => s.sub === sub);
        }
        const subName = sub && c.subs ? c.subs.find((s) => s.id === sub) : null;
        $('[data-shop-count]', shop).textContent = items.length
          ? `${items.length} ${items.length === 1 ? 'pieza' : 'piezas'} en stock${subName ? ' · ' + subName.name.toLowerCase() : ''}`
          : 'Por ahora sin stock: se hacen a pedido.';
        grid.className = gridClass(c.id);
        grid.innerHTML = items.map(itemCard).join('') + customCard(c);
      } else {
        document.title = 'Tienda · Decora.te';
        $('[data-shop-title]', shop).textContent = 'Tienda';
        $('[data-shop-count]', shop).textContent = `${STOCK.length} piezas en stock`;
        grid.className = 'shop__groups';
        grid.innerHTML = D.categorias.map((x) => {
          const its = STOCK.filter((s) => s.cat === x.id);
          return `<section class="shop__group">
            <div class="shop__group-head"><h2>${esc(x.name)}</h2><a class="link" href="${x.href}">Ver ${its.length ? 'todos' : 'más'}</a></div>
            <div class="${gridClass(x.id)} shop__grid--todo">${its.slice(0, VERTICALES.includes(x.id) ? 3 : 2).map(itemCard).join('')}${customCard(x)}</div>
          </section>`;
        }).join('');
      }
      fixHover(shop);
      const cur = tabs.querySelector('[aria-current]');
      if (cur) tabs.scrollTo({ left: cur.offsetLeft - 20, behavior: 'smooth' });
    }
    renderShop();

    // cambiar de categoría sin recargar la página: se desvanece, cambia y vuelve a aparecer
    const body = [grid, subsEl, $('.shop__head', shop)];
    let busy = false;
    function swap(push, href) {
      if (busy) return;
      busy = true;
      if (push) history.pushState(null, '', href);
      body.forEach((e) => e.classList.add('is-swapping'));
      setTimeout(() => {
        renderShop();
        if (window.scrollY > 0) { if (S.lenis) S.lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0); }
        setTimeout(() => { body.forEach((e) => e.classList.remove('is-swapping')); busy = false; }, 30);
      }, 180);
    }
    shop.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="tienda.html"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (a.getAttribute('href') === 'tienda.html' + location.search) return;   // ya está en esa (con o sin .html en la dirección)
      swap(true, a.getAttribute('href'));
    });
    window.addEventListener('popstate', () => swap(false));
  }

  /* ---------------- fotos en pantalla completa con zoom ---------------- */
  function openLightbox(srcs, start, alt) {
    let i = start, zoom = false;
    const lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Fotos de ' + alt);
    lb.innerHTML = `<div class="lb__stage"><img class="lb__img" alt="${esc(alt)}"></div>
      <button type="button" class="lb__close">Cerrar</button>
      <div class="lb__bar"><span class="lb__count"></span><span class="lb__hint">Tocá la foto para acercar · tocá afuera para volver</span></div>
      ${srcs.length > 1 ? '<button type="button" class="lb__side lb__side--prev" aria-label="Foto anterior"><span class="lb__arrow"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button><button type="button" class="lb__side lb__side--next" aria-label="Foto siguiente"><span class="lb__arrow"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>' : ''}`;
    document.body.appendChild(lb);
    const img = lb.querySelector('.lb__img'), count = lb.querySelector('.lb__count');
    const set = (k) => { i = (k + srcs.length) % srcs.length; zoom = false; img.classList.toggle('is-zoom', false); img.style.transformOrigin = ''; img.src = srcs[i]; count.textContent = srcs.length > 1 ? `${i + 1} / ${srcs.length}` : ''; };
    set(i);
    if (S.lenis) S.lenis.stop();
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => lb.classList.add('is-open'));
    const key = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') set(i + 1); if (e.key === 'ArrowLeft') set(i - 1); };
    function close() {
      lb.classList.toggle('is-open', false);
      document.documentElement.style.overflow = '';
      if (S.lenis) S.lenis.start();
      document.removeEventListener('keydown', key);
      setTimeout(() => lb.parentNode && lb.parentNode.removeChild(lb), 300);
    }
    document.addEventListener('keydown', key);
    const aim = (e) => { const r = img.getBoundingClientRect(); img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; };
    img.addEventListener('click', (e) => { zoom = !zoom; aim(e); img.classList.toggle('is-zoom', zoom); });
    img.addEventListener('pointermove', (e) => { if (zoom) aim(e); });
    lb.addEventListener('click', (e) => {
      if (e.target.closest('.lb__close')) close();
      else if (e.target.closest('.lb__side--prev')) set(i - 1);
      else if (e.target.closest('.lb__side--next')) set(i + 1);
      else if (!e.target.closest('.lb__img, .lb__bar')) close();  // tocar afuera de la foto vuelve a la pieza
    });
    // deslizar con el dedo para cambiar de foto
    let x0 = null;
    lb.addEventListener('touchstart', (e) => { if (!zoom) x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) set(i + (dx < 0 ? 1 : -1)); x0 = null; });
  }

  /* ---------------- página de una pieza en stock (producto.html?id=…) ---------------- */
  const pdpEl = $('[data-product]');
  const stockId = new URLSearchParams(location.search).get('id');
  if (pdpEl && stockId) {
    const s = STOCK.find((x) => x.id === stockId);
    if (!s) {
      pdpEl.innerHTML = `<div class="wrap" style="padding:calc(var(--top) + 80px) var(--gutter) 120px"><h1 class="display display--md">No encontramos esa pieza</h1><p style="margin:20px 0 30px" class="muted">Puede que ya no esté en stock.</p><a class="btn" href="tienda.html">Ver la tienda</a></div>`;
    } else {
      const c = cat(s.cat);
      document.title = `${s.name} · Decora.te`;
      // para Google: descripción de la página y datos del producto (nombre, foto, precio, stock)
      const urlFoto = (n) => new URL(stockImg(n, false), location.href).href;
      const descr = `${s.name}. Pieza de cuero hecha a mano en Uruguay por Decora.te.`;
      const md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', descr);
      const ld = document.createElement('script'); ld.type = 'application/ld+json';
      ld.textContent = JSON.stringify({
        '@context': 'https://schema.org', '@type': 'Product', name: s.name, description: descr, sku: s.id.toUpperCase(),
        image: s.fotos.slice(0, 4).map(urlFoto), brand: { '@type': 'Brand', name: 'Decora.te' },
        offers: { '@type': 'Offer', url: `https://decorate.com.uy/producto?id=${s.id}`, priceCurrency: 'UYU', price: Math.max(s.min, s.max),
          availability: agotada(s) ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition',
          // lo mismo que dice «Cambios y devoluciones»: 7 días para cambiarla por otra pieza o saldo a favor, sin devolver el dinero
          hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: 'UY', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 7, refundType: ['https://schema.org/ExchangeRefund', 'https://schema.org/StoreCreditRefund'], merchantReturnLink: 'https://decorate.com.uy/cambios-y-devoluciones' },
          // envío: a domicilio en Montevideo por $200 (retirarla no tiene costo)
          shippingDetails: { '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: 200, currency: 'UYU' },
            shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'UY', addressRegion: 'UY-MO' } } },
      });
      document.head.appendChild(ld);
      S.pixel('ViewContent', { content_name: s.name, content_ids: [String(s.id).toUpperCase()], content_type: 'product', value: Math.max(s.min, s.max), currency: 'UYU' });
      const subName = s.sub && c.subs ? c.subs.find((x) => x.id === s.sub).name : '';
      const shots = s.fotos.map((n, i) => `<figure class="pdp__shot${i ? '' : ' is-on'}" data-shot="${i}"><img src="${stockImg(n, i > 0)}" srcset="${stockImg(n)} 760w, ${stockImg(n, false)} 1600w" sizes="(min-width: 900px) 56vw, 100vw" alt="${esc(s.name)}${i ? '' : ''}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></figure>`).join('');
      const related = STOCK.filter((x) => x.cat === s.cat && x.id !== s.id).slice(0, 4);
      const thumbs = s.fotos.length > 1 ? `<div class="pdp__thumbs">${s.fotos.map((n, i) => `<button type="button" class="${i ? '' : 'is-on'}" data-thumb="${i}" aria-label="Ver foto ${i + 1}"><img src="${stockImg(n)}" alt="" loading="lazy"></button>`).join('')}</div>` : '';
      const ask = S.wa(`Hola Decora.te! Me interesa: ${s.name} (código ${s.id.toUpperCase()}).`);
      pdpEl.innerHTML = `
        <div class="wrap pdp">
          <div class="pdp__media${s.fotos.length > 1 ? ' has-thumbs' : ''}">
            ${thumbs}
            <div class="pdp__gallery" data-gallery>${shots}</div>
            ${s.fotos.length > 1 ? `<div class="pdp__dots" aria-hidden="true">${s.fotos.map((_, i) => `<span class="${i ? '' : 'is-on'}"></span>`).join('')}</div>` : ''}
          </div>
          <div class="pdp__info">
            <p class="eyebrow"><a href="tienda.html">Tienda</a> · <a href="${c.href}">${esc(c.name)}</a>${subName ? ` · <a href="${c.href}&s=${s.sub}">${esc(subName)}</a>` : ''}</p>
            <h1 class="pdp__name">${esc(s.name)}</h1>
            <p class="pdp__price">${stockPrice(s)}</p>
            ${s.confirmar ? '<p class="pdp__note">El precio exacto te lo confirmamos por WhatsApp.</p>' : ''}
            ${agotada(s) ? '<p class="pdp__stock pdp__stock--no"><span></span>Agotada por ahora. Escribinos y te avisamos cuando vuelva.</p>'
              : `<p class="pdp__stock"><span></span>${s.cat === 'cintos' && !esUnica(s) ? 'Se hace en tu talle' : `${esUnica(s) ? 'Pieza única · en stock' : 'En stock'}${pideTalle(s) ? ' · en todos los talles' : s.talle ? ` · talle ${s.talle}` : ''}`}</p>`}
            ${!agotada(s) && pideTalle(s) ? `<div class="pdp__talles" data-talles><span class="pdp__talles-t">Talle</span><div role="radiogroup" aria-label="Talle">${tallesDe(s).map((x) => `<button type="button" role="radio" aria-checked="false" data-talle="${x}">${x}</button>`).join('')}<button type="button" role="radio" aria-checked="false" class="pdp__nose" data-talle="${NOSE}">No sé mi talle</button></div><small>${ayudaTalle(s)}</small>${medirse(s)}<p class="pdp__seguro">Antes de hacerlo te escribimos por WhatsApp y confirmamos el talle con vos. <b>Y si no te queda, te lo ajustamos sin costo.</b></p></div>` : ''}
            ${agotada(s) ? '' : `<div class="pdp__buy pdp__buy--one" data-buy>
              <button type="button" class="btn" data-add-stock>Agregar al carrito</button>
            </div>`}
            ${agotada(s) ? '' : envioHtml()}
            <p class="added" data-added aria-live="polite"></p>
            <a class="link" href="${ask}" target="_blank" rel="noopener">Consultar por WhatsApp</a>
            ${c.custom ? `<a class="pdp__custom" href="${c.custom.href}"><small>¿Lo querés en otro cuero?</small><b>${esc(c.custom.label)}</b></a>` : ''}
            <ul class="pdp__notes">
              <li><span>Código</span><span>${s.id.toUpperCase()}</span></li>
              ${s.talle && !pideTalle(s) ? `<li><span>Talle</span><span>${s.talle}</span></li>` : ''}
              <li><span>Elaboración</span><span>Hecho a mano</span></li>
              <li><span>Envío</span><span>A todo Montevideo, $${S.ENTREGA.envio}</span></li>
              <li><span>Retiro</span><span>Gratis en ${S.ENTREGA.puntos.join(', ')}</span></li>
              <li><span>Pago</span><span>Efectivo o transferencia</span></li>
            </ul>
          </div>
        </div>
        ${related.length ? `<section class="sec sec--tight">
          <div class="wrap">
            <div class="shop__group-head"><h2>Más ${esc(c.name.toLowerCase())}</h2><a class="link" href="${c.href}">Ver todos</a></div>
            <div class="${gridClass(c.id)} shop__grid--rel4">${related.map(itemCard).join('')}</div>
          </div>
        </section>` : ''}
        ${agotada(s) ? '' : `<div class="pdp-bar" data-pdp-bar aria-hidden="true">
          <div><span class="pdp-bar__name">${esc(s.name)}</span><span class="pdp-bar__price">${stockPrice(s)}</span></div>
          <button type="button" class="btn" data-add-stock tabindex="-1">Agregar al carrito</button>
        </div>`}`;
      let talle = null;
      pdpEl.addEventListener('click', (e) => {
        const tb = e.target.closest('[data-talle]');
        if (tb) { talle = tb.dataset.talle; $$('[data-talle]', pdpEl).forEach((x) => x.setAttribute('aria-checked', x === tb)); $('[data-added]', pdpEl).textContent = ''; return; }
        if (!e.target.closest('[data-add-stock]')) return;
        const msg = $('[data-added]', pdpEl);
        if (pideTalle(s) && !talle) { msg.textContent = 'Elegí tu talle primero.'; S.scrollToEl ? S.scrollToEl($('[data-talles]', pdpEl), -140) : $('[data-talles]', pdpEl).scrollIntoView({ block: 'center' }); return; }
        if (esUnica(s) && enCarrito(s)) { msg.textContent = 'Ya está en tu carrito.'; S.openDrawer(); return; }
        sumarStock(s, pideTalle(s) ? talle : null);
        msg.textContent = pideTalle(s) ? `En el carrito, ${nombreTalle(talle)}.` : 'Agregado al carrito.';
        S.openDrawer();
      });
      const gal = $('[data-gallery]', pdpEl);
      const dots = $$('.pdp__dots span', pdpEl);
      if (gal && dots.length) gal.addEventListener('scroll', () => { const i = Math.round(gal.scrollLeft / gal.clientWidth); dots.forEach((d, k) => d.classList.toggle('is-on', k === i)); }, { passive: true });
      fixHover(pdpEl);

      // compu: miniaturas al costado, una foto grande por vez
      const shotsEl = $$('[data-shot]', pdpEl), thumbsEl = $$('[data-thumb]', pdpEl);
      const show = (i) => { shotsEl.forEach((f, k) => f.classList.toggle('is-on', k === i)); thumbsEl.forEach((t, k) => t.classList.toggle('is-on', k === i)); };
      pdpEl.addEventListener('click', (e) => { const t = e.target.closest('[data-thumb]'); if (t) show(+t.dataset.thumb); });

      // al tocar una foto se abre en pantalla completa, con zoom
      const fotos = s.fotos.map((n) => stockImg(n, false));
      pdpEl.addEventListener('click', (e) => {
        const f = e.target.closest('[data-shot]');
        if (f) openLightbox(fotos, +f.dataset.shot, s.name);
      });

      // celular: barra fija con el precio y el botón cuando el botón principal ya no se ve
      const bar = $('[data-pdp-bar]', pdpEl), buy = $('[data-buy]', pdpEl);
      if (bar && buy && 'IntersectionObserver' in window) {
        new IntersectionObserver(([en]) => {
          const on = !en.isIntersecting && en.boundingClientRect.top < 0;
          bar.classList.toggle('is-on', on); bar.setAttribute('aria-hidden', String(!on));
          document.documentElement.classList.toggle('has-pdp-bar', on);
        }).observe(buy);
      }
    }
  }

  /* ---------------- producto a medida (producto.html?p=…) ---------------- */
  const pdp = stockId ? null : $('[data-product]');
  if (pdp) {
    const id = new URLSearchParams(location.search).get('p');
    const p = prod(id);
    if (!p) {
      pdp.innerHTML = `<div class="wrap" style="padding:calc(var(--top) + 80px) var(--gutter) 120px"><h1 class="display display--md">No encontramos esa pieza</h1><p style="margin:20px 0 30px" class="muted">Puede que el enlace esté incompleto.</p><a class="btn" href="tienda.html">Ver la tienda</a></div>`;
    } else if (true) {
      // las piezas a medida se arman en el armador: esta página quedó de antes
      location.replace('arma.html?p=' + encodeURIComponent(p.id));
    } else {
      document.title = `${p.name} · Decora.te`;
      const sel = {};
      p.opciones.forEach((g) => { sel[g.key] = g.items[0].id; });
      let leather = null;
      let qty = 1;
      const shots = p.fotos.length
        ? p.fotos.map((f, i) => `<figure class="pdp__shot"><img src="img/${f}${i ? '-sm' : ''}.jpg" srcset="img/${f}-sm.jpg 800w, img/${f}.jpg 1600w" sizes="(min-width: 900px) 56vw, 100vw" alt="${esc(p.alts[i] || p.name)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}${p.pos && p.pos[i] ? ` style="object-position:${p.pos[i]}"` : ''}></figure>`).join('')
        : '<figure class="pdp__shot"><span class="placeholder"></span></figure>';
      pdp.innerHTML = `
        <div class="wrap pdp">
          <div class="pdp__media${s.fotos.length > 1 ? ' has-thumbs' : ''}">
            ${thumbs}
            <div class="pdp__gallery" data-gallery>${shots}</div>
            ${p.fotos.length > 1 ? `<div class="pdp__dots" aria-hidden="true">${p.fotos.map((_, i) => `<span class="${i ? '' : 'is-on'}"></span>`).join('')}</div>` : ''}
          </div>
          <div class="pdp__info">
            <p class="eyebrow"><a href="tienda.html">Tienda</a> · ${esc(p.line)}</p>
            <h1 class="pdp__name">${esc(p.name)}</h1>
            <p class="pdp__price" data-price aria-live="polite"></p>
            <p class="pdp__desc">${esc(p.desc)}</p>
            ${p.opciones.map((g) => `<fieldset class="pdp__group"><legend>${esc(g.label)}</legend><div class="choices">${g.items.map((it) => `<button type="button" class="choice" data-opt="${g.key}" data-id="${it.id}" aria-pressed="${sel[g.key] === it.id}">${esc(it.name)} <small>${it.note || (g.key === p.opciones[0].key && !p.base ? money(it.price) : (it.price ? '+' + money(it.price) : ''))}</small></button>`).join('')}</div></fieldset>`).join('')}
            ${p.cuero ? `<fieldset class="pdp__group"><legend>Cuero</legend>
              <div class="leathers">
                <button type="button" class="leather leather--none" data-leather="" aria-pressed="true">Lo<br>charlamos</button>
                ${D.cueros.map((c) => `<button type="button" class="leather" data-leather="${c.id}" aria-pressed="false" aria-label="${esc(c.name)}" title="${esc(c.name)}" style="background-image:url(img/cuero-${c.id}-sm.jpg)"></button>`).join('')}
              </div>
              <p class="pdp__leather-name" data-leather-name>Elegí uno o lo definimos por WhatsApp.</p>
            </fieldset>` : ''}
            <div class="pdp__buy">
              <div class="qty" aria-label="Cantidad"><button type="button" data-q="-1" aria-label="Restar uno">–</button><span data-qty>1</span><button type="button" data-q="1" aria-label="Sumar uno">+</button></div>
              <button type="button" class="btn" data-add>Agregar al carrito</button>
            </div>
            ${envioHtml()}
            <p class="added" data-added aria-live="polite"></p>
            <a class="link" data-ask href="#" target="_blank" rel="noopener">Consultar por WhatsApp</a>
            <ul class="pdp__notes">
              <li><span>Elaboración</span><span>Hecho a mano, a pedido</span></li>
              <li><span>Anticipación</span><span>72 horas hábiles</span></li>
              <li><span>Envío</span><span>A todo Montevideo, $${S.ENTREGA.envio}</span></li>
              <li><span>Retiro</span><span>Gratis en ${S.ENTREGA.puntos.join(', ')}</span></li>
              <li><span>Pago</span><span>Efectivo o transferencia</span></li>
            </ul>
          </div>
        </div>
        <section class="sec sec--tight">
          <div class="wrap">
            <div class="head-row"><p class="eyebrow">También en cuero</p><h2 class="display display--md" data-split>Otras piezas</h2></div>
            <div class="cards cards--home" data-stagger>${D.productos.filter((x) => x.id !== p.id).slice(0, 3).map((x) => card(x)).join('')}</div>
          </div>
        </section>`;

      const priceEl = $('[data-price]', pdp);
      const ask = $('[data-ask]', pdp);
      const detail = () => {
        const d = p.opciones.map((g) => g.items.find((i) => i.id === sel[g.key])).filter((it) => it && !(it.price === 0 && it.id === 'no')).map((it) => it.name);
        const c = D.cueros.find((x) => x.id === leather);
        d.push(c ? 'Cuero ' + c.name.toLowerCase() : 'Cuero a definir');
        return d;
      };
      const update = () => {
        const r = priceFor(p, sel);
        priceEl.textContent = range(r.min * qty, r.max * qty);
        $('[data-qty]', pdp).textContent = qty;
        ask.href = S.wa(`Hola Decora.te! Quería consultar por: ${p.name} (${detail().join(', ')}).`);
      };
      update();

      pdp.addEventListener('click', (e) => {
        const o = e.target.closest('[data-opt]');
        if (o) { sel[o.dataset.opt] = o.dataset.id; $$(`[data-opt="${o.dataset.opt}"]`, pdp).forEach((b) => b.setAttribute('aria-pressed', b === o)); update(); return; }
        const l = e.target.closest('[data-leather]');
        if (l) {
          leather = l.dataset.leather || null;
          $$('[data-leather]', pdp).forEach((b) => b.setAttribute('aria-pressed', b === l));
          const c = D.cueros.find((x) => x.id === leather);
          $('[data-leather-name]', pdp).textContent = c ? c.name : 'Elegí uno o lo definimos por WhatsApp.';
          update();
          return;
        }
        const qb = e.target.closest('[data-q]');
        if (qb) { qty = Math.max(1, Math.min(20, qty + Number(qb.dataset.q))); update(); return; }
        if (e.target.closest('[data-add]')) {
          const r = priceFor(p, sel);
          Cart.add({ key: [p.id, ...Object.values(sel), leather || ''].join('|'), kind: 'producto', id: p.id, name: p.name, detail: detail(), min: r.min, max: r.max, foto: p.fotos[0] || null, swatch: leather, qty });
          $('[data-added]', pdp).textContent = 'Agregado al carrito.';
          S.openDrawer();
        }
      });

      const gal = $('[data-gallery]', pdp);
      const dots = $$('.pdp__dots span', pdp);
      if (gal && dots.length) gal.addEventListener('scroll', () => { const i = Math.round(gal.scrollLeft / gal.clientWidth); dots.forEach((d, k) => d.classList.toggle('is-on', k === i)); }, { passive: true });
    }
  }

  /* ---------------- carrito / finalizar compra ---------------- */
  const co = $('[data-checkout]');
  if (co) {
    const itemsBox = $('[data-co-items]', co);
    const formBox = $('[data-co-form]', co);
    const st = { nombre: '', email: '', telefono: '', pago: '', nota: '', conocio: '', recibe: '', direccion: '', punto: '' };
    const ENV = S.ENTREGA;
    const costoEnvio = () => (st.recibe === 'envio' ? ENV.envio : 0);
    const textoEntrega = () => (st.recibe === 'envio' ? `Envío a domicilio ($${ENV.envio}): ${st.direccion.trim()}` : st.recibe === 'retiro' ? `Retira sin costo en ${st.punto}` : '');
    const CONOCIO = { anuncio: 'Un anuncio en Instagram', instagram: 'El perfil de Instagram', google: 'Google', recomendacion: 'Me lo recomendaron', 'ya-compre': 'Ya les compré antes', otro: 'Otro' };
    const mailOk = (m) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(m.trim());
    const PAGO = { efectivo: 'Efectivo', transferencia: 'Transferencia bancaria' };

    const orderCode = () => {
      const d = new Date();
      return `DT-${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}-${Math.floor(100 + Math.random() * 900)}`;
    };
    // el mensaje que le llega a Decora.te por WhatsApp: ordenado para leerlo de un vistazo
    // (en WhatsApp, *texto* sale en negrita)
    function msg(code) {
      const t = Cart.total();
      const link = (id) => new URL(`producto.html?id=${id}`, location.href).href;
      const lines = [`*Pedido ${code}*`, `Nombre: ${st.nombre.trim()}`, `Celular: ${st.telefono.trim()}`, `Mail: ${st.email.trim()}`, `Pago: ${PAGO[st.pago]}`, ''];
      Cart.items.forEach((it, i) => {
        const precio = range(it.min * it.qty, it.max * it.qty);
        if (it.kind === 'stock') {
          lines.push(`*${i + 1}. ${it.name}*`, `Pieza en stock · código ${String(it.id).toUpperCase()} · ${precio}`, link(it.id));
        } else {
          lines.push(`*${i + 1}. ${it.qty > 1 ? it.qty + ' x ' : ''}${it.name}*`);
          it.detail.forEach((d) => lines.push(`- ${d}`));
          lines.push(precio);
        }
        lines.push('');
      });
      lines.push(`*Total: ${range(t.min + costoEnvio(), t.max + costoEnvio())}*${costoEnvio() ? ' (con envío)' : ''}`);
      if (Cart.items.some((i) => i.min !== i.max || i.confirmar)) lines.push('Hay precios a confirmar.');
      if (textoEntrega()) lines.push('', textoEntrega());
      if (st.nota.trim()) lines.push('', `Comentarios: ${st.nota.trim()}`);
      if (CONOCIO[st.conocio]) lines.push('', `Nos conoció por: ${CONOCIO[st.conocio]}`);
      return lines.join('\n');
    }

    const sumBox = $('[data-co-sum]', co);
    const gridBox = $('[data-co-grid]', co);
    function renderItems() {
      const n = Cart.count();
      const cnt = $('[data-co-count]', co);
      if (cnt) cnt.textContent = n ? `${n} ${n === 1 ? 'pieza' : 'piezas'}` : '';
      const vacio = !Cart.items.length;
      gridBox.classList.toggle('is-empty', vacio);
      formBox.hidden = vacio; sumBox.hidden = vacio;
      if (vacio) {
        itemsBox.innerHTML = `<div class="cx__empty"><p>Tu carrito está vacío.</p><span>Elegí una pieza de la tienda o armá la tuya a medida.</span><div><a class="btn btn--cream" href="tienda.html">Ver la tienda</a><a class="btn btn--light" href="arma.html">Armá el tuyo</a></div></div>`;
        return;
      }
      itemsBox.innerHTML = `<div class="cx__side-h"><h2>Tu pedido</h2><span>${n} ${n === 1 ? 'pieza' : 'piezas'}</span></div><ul class="cx__list">${Cart.items.map((it) => {
        const img = it.img3d ? `<img src="${it.img3d}" alt="">` : it.foto ? `<img src="${S.fotoSrc(it.foto)}" alt="" loading="lazy">` : (it.swatch ? `<span class="ci__swatch" style="background-image:url(img/cuero-${it.swatch}-sm.jpg)"></span>` : '<span class="ci__empty"></span>');
        return `<li class="coi" data-uid="${it.uid}">
          <div class="coi__media">${img}</div>
          <div class="coi__body">
            <p class="coi__name">${esc(it.name)}</p>
            ${it.detail.length ? `<p class="coi__detail">${it.detail.map(esc).join(' · ')}</p>` : ''}
            <div class="coi__row">
              <div class="qty" aria-label="Cantidad"><button type="button" data-qty="-1" aria-label="Restar uno">–</button><span>${it.qty}</span><button type="button" data-qty="1" aria-label="Sumar uno">+</button></div>
              <button type="button" class="coi__remove" data-remove>Quitar</button>
            </div>
          </div>
          <span class="coi__price">${range(it.min * it.qty, it.max * it.qty)}</span>
        </li>`;
      }).join('')}</ul>`;
      pintarTotal();
    }
    function pintarTotal() {
      const t = Cart.total(), e = costoEnvio();
      $('[data-co-subtotal]', co).textContent = range(t.min, t.max);
      $('[data-co-envio]', co).textContent = st.recibe === 'envio' ? `$${ENV.envio}` : st.recibe === 'retiro' ? 'Gratis' : 'A elegir';
      $('[data-co-sub]', co).textContent = range(t.min + e, t.max + e);
      const conf = $('[data-co-conf]', co);
      if (conf) conf.hidden = !Cart.items.some((i) => i.min !== i.max || i.confirmar);
      $('[data-recibe-envio]', co).hidden = st.recibe !== 'envio';
      $('[data-recibe-retiro]', co).hidden = st.recibe !== 'retiro';
    }

    const paso = (n, t, extra = '') => `<header class="cx__step-h"><span>${n}</span><h2>${t}</h2>${extra}</header>`;
    formBox.innerHTML = `
      <section class="cx__step">
        ${paso('01', 'Tus datos')}
        <div class="cx__fields">
          <div class="field cx__wide"><label for="c-nombre">Nombre</label><input id="c-nombre" data-f="nombre" autocomplete="name" placeholder="Cómo te llamás" required><p class="field__err" data-err="nombre"></p></div>
          <div class="field"><label for="c-tel">Celular</label><input id="c-tel" data-f="telefono" type="tel" inputmode="tel" autocomplete="tel" placeholder="09X XXX XXX" required><p class="field__err" data-err="telefono"></p></div>
          <div class="field"><label for="c-mail">Mail</label><input id="c-mail" data-f="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="tu@mail.com" required><p class="field__err" data-err="email"></p></div>
        </div>
        <p class="cx__help">Te escribimos por WhatsApp a ese celular para coordinar.</p>
      </section>
      <fieldset class="cx__step">
        <legend class="cx__legend">${paso('02', '¿Cómo lo recibís?')}</legend>
        <div class="cx__opts">
          <label class="cx__opt"><input type="radio" name="recibe" value="envio" data-f="recibe"><span><b>Envío a domicilio</b><small>A todo Montevideo · $${ENV.envio}</small></span></label>
          <label class="cx__opt"><input type="radio" name="recibe" value="retiro" data-f="recibe"><span><b>Retiro gratis</b><small>${ENV.puntos.slice(0, -1).join(', ')} o ${ENV.puntos.at(-1)}</small></span></label>
        </div>
        <p class="field__err" data-err="recibe"></p>
        <p class="cx__help">Las piezas en stock ya están hechas. Las a medida están listas en 72 horas hábiles: 3 días de lunes a viernes.</p>
        <div class="cx__sub field" data-recibe-envio hidden>
          <label for="c-dir">Dirección</label><input id="c-dir" data-f="direccion" autocomplete="street-address" placeholder="Calle, número y apartamento">
          <p class="field__err" data-err="direccion"></p>
        </div>
        <div class="cx__sub" data-recibe-retiro hidden>
          <p class="cx__subt">¿Dónde te queda mejor?</p>
          <div class="cx__opts cx__opts--3">${ENV.puntos.map((x) => `<label class="cx__opt cx__opt--chico"><input type="radio" name="punto" value="${x}" data-f="punto"><span><b>${x}</b></span></label>`).join('')}</div>
          <p class="field__err" data-err="punto"></p>
        </div>
      </fieldset>
      <fieldset class="cx__step">
        <legend class="cx__legend">${paso('03', '¿Cómo pagás?')}</legend>
        <div class="cx__opts">
          <label class="cx__opt"><input type="radio" name="pago" value="efectivo" data-f="pago"><span><b>Efectivo</b><small>Al entregártelo</small></span></label>
          <label class="cx__opt"><input type="radio" name="pago" value="transferencia" data-f="pago"><span><b>Transferencia</b><small>Te pasamos los datos por WhatsApp</small></span></label>
        </div>
        <p class="field__err" data-err="pago"></p>
      </fieldset>
      <section class="cx__step">
        ${paso('04', 'Algo más', '<em>Opcional</em>')}
        <div class="cx__fields">
          <div class="field cx__wide"><label for="c-conocio">¿Cómo nos conociste?</label><select id="c-conocio" data-f="conocio"><option value="">Elegí una opción</option>${Object.entries(CONOCIO).map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></div>
          <div class="field cx__wide"><label for="c-nota">Comentarios</label><textarea id="c-nota" data-f="nota" rows="2" placeholder="Para cuándo lo necesitás, si es un regalo…"></textarea></div>
        </div>
      </section>`;
    sumBox.innerHTML = `
      <dl class="cx__lines">
        <div><dt>Subtotal</dt><dd data-co-subtotal></dd></div>
        <div><dt>Envío</dt><dd data-co-envio>A elegir</dd></div>
      </dl>
      <div class="cx__total"><span>Total</span><strong data-co-sub></strong></div>
      <p class="cx__conf" data-co-conf hidden>Hay piezas con precio a confirmar: te lo decimos por WhatsApp antes de hacerlas.</p>
      <button type="button" class="btn btn--cream btn--wide cx__send" data-co-send>Enviar pedido</button>
      <p class="field__err cx__senderr" data-co-err></p>
      <ul class="cx__trust">
        <li><b>No se cobra nada en la web.</b> Pagás cuando coordinamos.</li>
        <li><b>Te escribimos por WhatsApp</b> para acordar la fecha y la entrega.</li>
        <li><b>Si no te queda, te lo ajustamos</b> sin costo. <a class="link" href="cambios-y-devoluciones.html">Cambios y devoluciones</a></li>
      </ul>`;

    // guarda el pedido en la base (con las fotos 3D) y muestra la confirmación;
    // si falla la conexión, ofrece mandarlo por WhatsApp como antes
    async function enviar(btn) {
      if (btn.disabled) return;
      const errBox = $('[data-co-err]', co);
      errBox.textContent = '';
      btn.disabled = true; btn.textContent = 'Enviando…';
      const abs = (u) => new URL(u, location.href).href;
      try {
        if (!window.DTNube) throw new Error('sin conexión');
        const items = [];
        for (const it of Cart.items) {
          let foto = null;
          if (it.img3d) foto = await DTNube.subirFoto(it.img3d);
          else if (it.foto) foto = abs(S.fotoSrc(it.foto));
          // lo que eligió en el armador, para volver a verlo en 3D desde el panel
          let armado = null;
          if (it.kind !== 'stock' && typeof it.key === 'string' && it.key.includes('|')) {
            try { const st = JSON.parse(it.key.slice(it.key.indexOf('|') + 1)); delete st.step; delete st.nota; armado = { p: it.key.slice(0, it.key.indexOf('|')), st }; } catch (e) { armado = null; }
          }
          items.push({
            tipo: it.kind, id: it.id || null, nombre: it.name, detalle: it.detail || [], cantidad: it.qty,
            min: it.min * it.qty, max: it.max * it.qty, foto,
            link: it.kind === 'stock' ? abs(`producto.html?id=${it.id}`) : null,
            ...(armado ? { armado } : {}),
          });
        }
        const t = Cart.total(), segui = DTNube.codigoSeguimiento();
        const code = await DTNube.crearPedido({
          nombre: st.nombre.trim(), email: st.email.trim().toLowerCase(), telefono: st.telefono.trim(), pago: st.pago, comentarios: st.nota.trim(),
          ...(st.conocio ? { conocio: st.conocio } : {}),
          recibe: st.recibe, entrega_lugar: st.recibe === 'envio' ? st.direccion.trim() : st.punto, envio: costoEnvio(),
          items, total_min: t.min, total_max: t.max, seguimiento: segui,
        });
        S.pixel('Purchase', { value: Math.max(t.min, t.max), currency: 'UYU', content_ids: items.map((i) => (i.tipo === 'stock' && i.id ? String(i.id).toUpperCase() : i.id || i.tipo)), content_type: 'product', num_items: items.reduce((a, i) => a + i.cantidad, 0) });
        // el link solo se muestra si la base ya guarda el seguimiento (paso 11 de Supabase)
        let linkSegui = '';
        try { const v = await DTNube.verPedido(segui); if (v && v.codigo) linkSegui = abs((/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'seguimiento.html' : 'seguimiento') + '?c=' + segui); } catch (e) { linkSegui = ''; }
        const nombre = esc(st.nombre.trim().split(' ')[0]);
        Cart.clear();
        gridBox.classList.add('is-done');
        gridBox.innerHTML = `<div class="cx__done">
          <p class="eyebrow eyebrow--light">Pedido ${esc(code)}</p>
          <h2>Gracias, <em>${nombre}</em>.</h2>
          <p>Recibimos tu pedido. Te escribimos por WhatsApp al ${esc(st.telefono.trim())} para coordinar la fecha y la entrega. No tenés que mandar nada más.</p>
          ${linkSegui ? `<p>En este link ves en qué etapa está tu pedido. Guardalo:</p>` : ''}
          <div class="cx__done-btns">
            ${linkSegui ? `<a class="btn btn--cream" href="${esc(linkSegui)}">Seguí tu pedido</a>` : ''}
            <a class="btn ${linkSegui ? 'btn--light' : 'btn--cream'}" href="tienda.html">Seguir mirando</a>
          </div>
        </div>`;
        window.scrollTo(0, 0);
      } catch (err) {
        console.error('[pedido]', err);
        btn.disabled = false; btn.textContent = 'Enviar pedido';
        const url = S.wa(msg(orderCode()));
        errBox.innerHTML = `No pudimos enviar el pedido. Probá de nuevo o <a class="link" href="${url}" target="_blank" rel="noopener">mandalo por WhatsApp</a>.`;
      }
    }

    co.addEventListener('input', (e) => {
      const f = e.target.dataset.f;
      if (!f) return;
      st[f] = e.target.value;
      if (f === 'recibe') pintarTotal();
      const err = $(`[data-err="${f}"]`, co);
      if (err) err.textContent = '';
      e.target.removeAttribute('aria-invalid');
    });
    co.addEventListener('click', (e) => {
      const row = e.target.closest('.coi');
      if (row && e.target.closest('[data-qty]')) { const it = Cart.items.find((i) => i.uid === row.dataset.uid); if (it) Cart.setQty(it.uid, it.qty + Number(e.target.closest('[data-qty]').dataset.qty)); return; }
      if (row && e.target.closest('[data-remove]')) { Cart.remove(row.dataset.uid); return; }
      if (e.target.closest('[data-co-send]')) {
        const errs = {};
        if (!st.nombre.trim()) errs.nombre = 'Contanos tu nombre.';
        if (!mailOk(st.email)) errs.email = st.email.trim() ? 'Revisá el mail: parece que le falta algo.' : 'Dejanos tu mail.';
        if (!st.pago) errs.pago = 'Elegí cómo pagás.';
        if (!st.recibe) errs.recibe = 'Elegí si te lo mandamos o lo retirás.';
        else if (st.recibe === 'envio' && st.direccion.trim().length < 5) errs.direccion = 'Dejanos la dirección para mandártelo.';
        else if (st.recibe === 'retiro' && !st.punto) errs.punto = 'Elegí dónde lo retirás.';
        if (st.telefono.replace(/\D/g, '').length < 8) errs.telefono = 'Dejanos un celular para escribirte.';
        Object.entries(errs).forEach(([k, v]) => { $(`[data-err="${k}"]`, co).textContent = v; });
        if (errs.nombre) $('#c-nombre').setAttribute('aria-invalid', 'true');
        if (errs.email) $('#c-mail').setAttribute('aria-invalid', 'true');
        if (errs.telefono) $('#c-tel').setAttribute('aria-invalid', 'true');
        if (errs.direccion) $('#c-dir').setAttribute('aria-invalid', 'true');
        if (Object.keys(errs).length) { const pri = [...co.querySelectorAll('.field__err')].find((x) => x.textContent); S.scrollToEl((pri && pri.closest('.cx__step')) || formBox, -110); return; }
        enviar(e.target.closest('[data-co-send]'));
      }
      if (e.target.closest('[data-co-clear]')) { Cart.clear(); location.href = 'index.html'; }
    });
    document.addEventListener('carrito', renderItems);
    renderItems();
  }

  /* ---------------- adelanto del armador en el inicio ---------------- */
  const teaser = $('[data-teaser]');
  if (teaser && window.DTBelt) {
    const COMBOS = [
      { tipo: 'decorativo', cueros: ['cebra', 'bordo'], hebilla: 'rellena', union: 'remaches', deco: 'no' },
      { tipo: 'funcional', cueros: ['croco-chocolate'], hebilla: 'normal', union: 'ninguna', deco: 'si' },
      { tipo: 'decorativo', cueros: ['leopardo', 'azul-charol', 'plateado'], hebilla: 'pedreria', union: 'argollas', deco: 'no' },
      { tipo: 'funcional', cueros: ['rojo', 'croco-turquesa'], hebilla: 'normal', union: 'trenzado', deco: 'no' },
    ];
    const belt = window.DTBelt.create(teaser, { reduced: !S.motion });
    const chips = $('[data-teaser-chips]');
    const cap = $('[data-teaser-caption]');
    let i = 0, timer = null, started = false;
    const show = (k, redraw) => {
      const c = COMBOS[k];
      belt.update(c, { redraw });
      if (chips) chips.innerHTML = c.cueros.map((id) => `<span class="is-on" style="background-image:url(img/cuero-${id}-sm.jpg)" title="${esc(D.cueros.find((x) => x.id === id).name)}"></span>`).join('');
      if (cap) {
        const t = D.tipos.find((x) => x.id === c.tipo);
        cap.textContent = `${t.name} · ${c.cueros.map((id) => D.cueros.find((x) => x.id === id).name).join(' + ')}`;
      }
    };
    show(0, false);
    const start = () => {
      if (started) return;
      started = true;
      show(0, true);
      timer = setInterval(() => { i = (i + 1) % COMBOS.length; show(i, false); }, 3400);
    };
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { if (en.isIntersecting) start(); else if (started) { clearInterval(timer); started = false; } }, { threshold: 0.35 }).observe(teaser);
    else start();
  }
});
