/* Decora.te · stock y precios en vivo desde Supabase (lo que Julia cambia en el panel).
   Se piden apenas carga la página; mientras tanto, y si Supabase no responde, se usa lo de js/stock.js y js/datos.js.
   Del stock solo se leen las piezas disponibles y sin costos (lo limitan las reglas de la base). */
(function () {
  var URL_ = 'https://tptuqviwbztmqsymgvgm.supabase.co';
  var KEY = 'sb_publishable_7bzfhpKaQ5iBORWqX96Cfg_HpNDTeok';
  var COLS = 'id,cat,sub,name,fotos,portada,hover,min,max,desde,confirmar,largo,talle,estado';
  var num = function (v) { return v != null && /^\d+$/.test(String(v)) ? Number(v) : v; };   // '79' → 79; los links quedan
  var traer = function (path) {
    return fetch(URL_ + '/rest/v1/' + path, { headers: { apikey: KEY } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  };
  if (typeof fetch !== 'function') { window.DT_STOCK_LISTO = Promise.resolve(); return; }

  // «unica» (paso 18 de Supabase): si todavía no existe la columna, se piden las de siempre
  var stock = traer('stock?select=' + COLS + ',unica&order=orden.asc')
    .catch(function () { return traer('stock?select=' + COLS + '&order=orden.asc'); })
    .then(function (rows) {
      if (!Array.isArray(rows)) return;
      window.DT_STOCK = rows.map(function (s) {
        s.fotos = (s.fotos || []).map(num); s.portada = num(s.portada); s.hover = num(s.hover);
        if (!s.portada) delete s.portada; if (!s.hover) s.hover = null;
        return s;
      });
      window.DT_STOCK_EN_VIVO = true;
    })
    .catch(function () { /* sin conexión o sin tabla todavía: queda la copia */ });

  // precios del armador: cada fila dice a qué precio de js/datos.js reemplaza
  var precios = traer('precios?select=id,precio,precio_max,en_web')
    .catch(function () { return traer('precios?select=id,precio,precio_max'); })   // sin el paso 27 todavía
    .then(function (rows) {
      var D = window.DT;
      if (!D || !Array.isArray(rows) || !rows.length) return;
      var find = function (l, id) { return (l || []).filter(function (x) { return x.id === id; })[0]; };
      rows.forEach(function (r) {
        var k = r.id.split(':'), p = Number(r.precio), max = r.precio_max != null ? Number(r.precio_max) : null, o;
        if (k[0] === 'tipo' && (o = find(D.tipos, k[1]))) { o.min = p; o.max = max != null ? max : p; }
        else if (k[0] === 'hebilla' && (o = find(D.hebillas, k[1]))) { o.price = p; if (r.en_web != null) o.oculta = r.en_web === false; }   // la casilla del panel
        else if (k[0] === 'union' && (o = find(D.uniones, k[1]))) o.price = p;
        else if (k[0] === 'deco' && (o = find(D.deco, k[1]))) o.price = p;
        else if (k[0] === 'prod' && (o = find(D.productos, k[1]))) {
          if (k.length === 2) o.base = p;
          else {
            var g = find((o.opciones || []).map(function (x) { return { id: x.key, items: x.items }; }), k[2]);
            var it = g && find(g.items, k[3]);
            if (it) { it.price = p; if (it.max != null || max != null) it.max = max != null ? max : p; if (it.note) it.note = '+$' + p + (it.max !== p ? ' a $' + it.max : ''); }
          }
        }
      });
      // el "desde" de cada categoría es lo más barato que se puede armar
      var PIEZA = { tarjeteros: 'tarjetero', 'porta-lentes': 'porta-lentes', portafuegos: 'portafuego', llaveros: 'llavero', pulseras: 'pulsera', collares: 'collar' };
      (D.categorias || []).forEach(function (c) {
        if (c.id === 'cintos') { c.desde = Math.min.apply(null, D.tipos.map(function (t) { return t.min; })); return; }
        var pr = find(D.productos, PIEZA[c.id]); if (!pr) return;
        if (pr.base) c.desde = pr.base;
        else if (pr.opciones && pr.opciones[0]) c.desde = Math.min.apply(null, pr.opciones[0].items.map(function (i) { return i.price; }));
      });
      if (!D.hebillas.some(function (h) { return !h.oculta; })) D.hebillas.forEach(function (h) { h.oculta = false; });   // nunca sin hebillas
      window.DT_PRECIOS_EN_VIVO = true;
    })
    .catch(function () { /* quedan los de js/datos.js */ });

  // cueros que no se ofrecen en «Armá el tuyo»: los que se apagan desde el panel (en Materiales) y los que se borraron de ahí
  // también se suman los cueros nuevos que se tildan en el panel (si ya tienen foto) y se usa el nombre que tienen ahí (paso 33)
  var familiaDe = function (t) {
    t = String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return /serpiente/.test(t) ? 'reptil' : /croco|lagarto/.test(t) ? 'croco' : /cebra|vaca|leopardo|jaguar|tigre|bambi|print|pelo/.test(t) ? 'pelo' : /gamuza/.test(t) ? 'gamuza'
      : /charol/.test(t) ? 'charol' : /metaliz|platead|dorad|peltre|bronce|brillo/.test(t) ? 'metal' : /gastad|lavad|envejecid/.test(t) ? 'lavado' : 'liso';
  };
  var cueros = traer('cueros?select=id,en_web,nombre')
    .catch(function () { return traer('cueros?select=id,en_web'); })
    .then(function (rows) {
      var D = window.DT;
      if (!D || !Array.isArray(rows) || !rows.length || !Array.isArray(D.cueros)) return;
      var con = D.cuerosConFoto || [];
      rows.forEach(function (r) {
        var c = D.cueros.filter(function (x) { return x.id === r.id; })[0];
        if (c) { if (r.nombre) c.name = r.nombre; }
        else if (r.en_web !== false && r.nombre && con.indexOf(r.id) >= 0) D.cueros.push({ id: r.id, name: r.nombre, familia: familiaDe(r.id + ' ' + r.nombre) });
      });
      var si = {}; rows.forEach(function (r) { si[r.id] = r.en_web !== false; });
      var quedan = D.cueros.filter(function (c) { return si[c.id] === true || (rows.length < 10 && !(c.id in si)); });
      if (quedan.length) D.cueros = quedan;   // nunca se deja el armador sin cueros
    })
    .catch(function () { /* sin el paso 13 todavía: se ofrecen todos */ });

  // lo que está en 0 en el panel no se ofrece (paso 29): cueros, hebillas y dijes. Vuelve solo cuando se carga más
  var agotados = traer('rpc/agotados')
    .then(function (rows) { return (rows || []).map(function (r) { return typeof r === 'string' ? r : r.agotados; }); })
    .catch(function () { return []; });
  var sinStock = Promise.all([agotados, precios, cueros]).then(function (r) {
    var D = window.DT, ids = r[0];
    if (!D || !ids.length) return;
    var en = function (id) { return ids.indexOf(id) >= 0; };
    if (Array.isArray(D.cueros)) { var q = D.cueros.filter(function (c) { return !en('cuero:' + c.id); }); if (q.length) D.cueros = q; }
    (D.hebillas || []).forEach(function (h) { h.agotado = en('hebilla-' + h.id); });
    if (D.hebillas && !D.hebillas.some(function (h) { return !h.oculta && !h.agotado; })) D.hebillas.forEach(function (h) { h.agotado = false; });
    (D.dijes || []).forEach(function (d) { d.agotado = en('dije-' + d.id); });
    if (D.dijes && !D.dijes.some(function (d) { return !d.agotado; })) D.dijes.forEach(function (d) { d.agotado = false; });
  });

  // a lo sumo 3 segundos de espera; después sigue con la copia
  window.DT_STOCK_LISTO = Promise.race([Promise.all([stock, precios, cueros, sinStock]), new Promise(function (ok) { setTimeout(ok, 3000); })]);
})();
