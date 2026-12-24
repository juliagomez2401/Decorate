/* =========================================================
   Decora.te — Armá el tuyo (todas las piezas)
   Pasos, vista 3D en vivo con el cuero real, precio y pedido
   (carrito o WhatsApp). La pieza sale de arma.html?p=…
   ========================================================= */
(window.DT_STOCK_LISTO || Promise.resolve()).then(() => {
  'use strict';
  const D = window.DT;
  const S = window.DTSite;
  const builder = document.querySelector('[data-pieza]');
  if (!builder || !S) return;
  const $ = (s, c = builder) => c.querySelector(s);
  const $$ = (s, c = builder) => Array.from(c.querySelectorAll(s));
  const { money, esc } = S;
  const find = (list, id) => (list || []).find((x) => x.id === id);
  const cueroName = (id) => (find(D.cueros, id) || find(D.tientos || [], id) || {}).name || '';
  const listaCu = (p, st) => (p.tiento ? D.tientos || [] : D.cueros.filter((c) => !p.excluir || c.id !== st[p.excluir]));
  const prod = (id) => D.productos.find((p) => p.id === id) || {};
  const opts = (pid, key) => ((prod(pid).opciones || []).find((o) => o.key === key) || {}).items || [];
  const plus = (n) => (n ? '+' + money(n) : 'Incluido');
  const rangoDe = (items) => ({ min: Math.min(...items.map((i) => i.price)), max: Math.max(...items.map((i) => i.price)) });
  const TACHAS = [{ id: 'no', name: 'Sin tachas', desc: 'Solo el pespunte.' }, { id: 'si', name: 'Con tachas', desc: 'Tachas de metal por el borde.' }];
  // conEstrellas(st): si lleva estrellas, también se ofrece cobre (solo existe en estrellas)
  const METAL = (cuando, conEstrellas = () => false) => ({ key: 'metal', label: 'Metal', titulo: 'El color del metal', hint: 'De los remaches, las tachas y los detalles de metal.', si: cuando, opciones: (st) => D.metales.filter((o) => !o.soloEstrellas || conEstrellas(st)).map((o) => ({ ...o, etiqueta: 'Incluido' })) });
  const metalTxt = (st) => st.metal && 'Metal ' + find(D.metales, st.metal).name.toLowerCase();
  const nombre = (lista, id) => (find(lista, id) || {}).name || '';

  // talle del cinto: la misma escala que los cintos de la tienda (de a 5 cm)
  const TALLES_CINTO = [75, 80, 85, 90, 95, 100, 105, 110, 115, 120].map((n) => ({ id: String(n), name: String(n), desc: '', etiqueta: 'Incluido' }))
    .concat([{ id: 'nose', name: 'No sé mi talle', desc: 'Lo vemos juntos por WhatsApp antes de hacerlo.', etiqueta: 'Incluido' }]);
  const TRAMO = [{ id: 'corto', name: '12 cm', desc: 'Desde donde se juntan los cueros.' }, { id: 'largo', name: '22 cm', desc: 'Desde donde se juntan los cueros, más hacia atrás.' }];
  const UBIC_PF = [{ id: 'L', name: 'En L', desc: 'En la esquina de abajo, del lado contrario al dije.' }, { id: 'filas', name: 'En dos filas', desc: 'Dos filas verticales juntas, en un costado.' }, { id: 'costados', name: 'Una fila en cada costado', desc: 'Dos filas verticales, una a cada lado.' }];
  const DECO_LENTES = [{ id: 'no', name: 'Sin tachas', desc: '' }, { id: 'l', name: 'Tachas en L', desc: 'Por el costado del mosquetón y abajo.' }, { id: 'alrededor', name: 'Tachas alrededor', desc: 'Por los dos costados y abajo.' }];
  const DECO_PF = [
    { id: 'no', name: 'Sin decoración', desc: 'El cuero solo.' }, { id: 'estrellas', name: 'Estrellas', desc: 'Estrellas de metal.' },
    { id: 'remaches', name: 'Remaches', desc: 'Remaches de metal.' }, { id: 'estrellas-remaches', name: 'Estrellas y remaches', desc: 'Intercalados.' }];
  // talle de pulsera: el contorno de la muñeca
  const TALLES_PULSERA = [{ id: 'XS', name: 'XS', desc: '13 a 14,5 cm' }, { id: 'S', name: 'S', desc: '14,5 a 16 cm' }, { id: 'M', name: 'M', desc: '16 a 17,5 cm' }, { id: 'L', name: 'L', desc: '17,5 a 19 cm' }, { id: 'XL', name: 'XL', desc: '19 a 21 cm' }, { id: 'Regulable', name: 'Regulable', desc: 'Se ajusta a cualquier muñeca.' }];
  const CANTIDAD = [{ id: '5', name: 'Cinco', desc: 'Repartidas parejo en todo el largo.' }, { id: 'toda', name: 'En toda la pulsera', desc: 'Una fila de punta a punta.' }];
  const CANTIDAD_COLLAR = [{ id: '5', name: 'Cinco', desc: 'Repartidas parejo adelante.' }, { id: 'toda', name: 'En todo el collar', desc: 'Una fila de punta a punta.' }];
  const DECO_METAL = [
    { id: 'no', name: 'Sin decoración', desc: 'El cuero solo.' }, { id: 'tachas', name: 'Tachas', desc: 'Tachas redondas de metal.' },
    { id: 'estrellas', name: 'Estrellas', desc: 'Estrellas de metal.' }, { id: 'estrellas-tachas', name: 'Estrellas y tachas', desc: 'Intercaladas.' }];

  /* ----- cada pieza: pasos, opciones y precio ----- */
  const PIEZAS = {
    cinto: {
      nombre: 'Cinto', titulo: 'Armá tu cinto', bajada: 'Elegís el tipo, la forma, cómo se combinan los cueros, la hebilla y el detalle final. Lo ves con el cuero real y sabés cuánto sale antes de pedirlo.',
      state: { tipo: null, forma: null, cuero: null, combo: null, union: null, cuero2: null, cierre: null, hebilla: null, deco: null, lado: null, tramo: null, metal: null, metalCierre: null, talle: null, medida: null },
      precio: (st) => { const t = find(D.tipos, st.tipo); if (!t) return { min: Math.min(...D.tipos.map((x) => x.min)), max: Math.max(...D.tipos.map((x) => x.max)) }; let x = 0; [[D.hebillas, st.hebilla], [D.uniones, st.union], [D.deco, st.deco]].forEach(([l, id]) => { const o = find(l, id); if (o) x += o.price; }); return { min: t.min + x, max: t.max + x }; },
      pasos: [
        { key: 'tipo', label: 'Tipo', titulo: '¿Qué cinto buscás?', hint: 'El funcional ajusta el pantalón; la faja es ancha y va sobre la ropa.', opciones: () => D.tipos.map((t) => ({ ...t, name: t.id === 'decorativo' ? 'Faja (decorativo)' : t.name, etiqueta: S.range(t.min, t.max) })) },
        { key: 'forma', label: 'Forma', titulo: 'La forma', hint: 'Las mismas formas de las fajas que ya hicimos.', si: (st) => st.tipo === 'decorativo', opciones: () => [
          { id: 'recta', name: 'Recta', desc: 'Pareja adelante y se angosta hacia atrás.' },
          { id: 'asimetrica', name: 'Asimétrica', desc: 'Un costado sube más ancho.' },
          { id: 'mono', name: 'Moño', desc: 'Angosta al medio, con la hebilla, y ancha a los costados.' },
          { id: 'cruzada', name: 'Cruzada', desc: 'Adelante cruza en diagonal, más alta de un lado.' }] },
        { key: 'cuero', label: 'Cuero', tipo: 'cuero', titulo: 'El cuero principal', hint: 'Es el de adelante, donde va la hebilla.' },
        { key: 'combo', label: 'Colores', titulo: '¿Uno o dos colores?', hint: 'Así se combinan los cueros en nuestros cintos.', opciones: (st) => [
          { id: 'solo', name: 'Un solo color', desc: st.tipo === 'funcional' ? 'Todo el cinto en el mismo cuero.' : 'Toda la faja en el mismo cuero.' },
          { id: 'alternado', name: 'Dos colores alternados', desc: st.tipo === 'funcional' ? 'El principal adelante, con la hebilla y los agujeros, y atrás; el otro a los costados.' : 'El principal adelante y atrás; el otro a los costados, con cortes en diagonal.' }] },
        { key: 'union', label: 'Unión', titulo: 'La unión', hint: 'Cómo se unen los dos cueros.', si: (st) => st.combo === 'costados' || st.combo === 'alternado', opciones: () => D.uniones.map((o) => ({ ...o, etiqueta: plus(o.price) })) },
        { key: 'cuero2', label: 'Segundo cuero', tipo: 'cuero', titulo: 'El segundo cuero', hint: 'Elegí uno que contraste con el principal.', si: (st) => st.combo === 'costados' || st.combo === 'alternado', excluir: 'cuero' },
        { key: 'cierre', label: 'Cierre', titulo: '¿Cómo cierra?', hint: 'Con hebilla adelante o con broches al costado.', si: (st) => st.tipo === 'decorativo', opciones: () => [
          { id: 'hebilla', name: 'Hebilla adelante', desc: 'Elegís la hebilla en el paso que sigue.' },
          { id: 'broches', name: 'Broches al costado', desc: 'Sin hebilla: cierra al costado con tres broches.' }] },
        { key: 'hebilla', label: 'Hebilla', si: (st) => !(st.tipo === 'decorativo' && st.cierre === 'broches'), titulo: 'La hebilla', hint: () => { const p = (t) => D.hebillas.filter((h) => h.tipo === t && !h.oculta && !h.agotado).map((h) => h.price), txt = (l) => (Math.min(...l) === Math.max(...l) ? money(l[0]) : `${money(Math.min(...l))} a ${money(Math.max(...l))}`); return `Las que tenemos en el taller. Las de marco suman ${txt(p('marco'))} y las rellenas ${txt(p('rellena'))}.`; }, fotos: 'hebilla', opciones: () => D.hebillas.filter((o) => !o.oculta && !o.agotado).map((o) => ({ ...o, etiqueta: plus(o.price) })) },
        { key: 'deco', label: 'Decoración', titulo: 'La decoración', hint: (st) => (st.tipo === 'decorativo' ? 'En la faja, la decoración son los flecos.' : 'Siempre en todo el cinto.'), opciones: (st) => D.deco.filter((o) => !o.tipo || o.tipo === st.tipo).map((o) => ({ ...o, etiqueta: plus(o.price) })) },
        { key: 'lado', label: 'Lado', titulo: '¿De qué lado los flecos?', hint: 'Salen del borde de abajo, desde donde se juntan los cueros hacia atrás.', si: (st) => st.deco === 'flecos', opciones: () => [{ id: 'izquierda', name: 'Izquierda', desc: 'Del lado izquierdo de quien lo usa.' }, { id: 'derecha', name: 'Derecha', desc: 'Del lado derecho de quien lo usa.' }] },
        { key: 'tramo', label: 'Largo', titulo: '¿Cuánto ocupan los flecos?', hint: 'Empiezan donde se juntan los cueros y siguen hacia atrás.', si: (st) => st.deco === 'flecos', opciones: () => TRAMO },
        METAL((st) => ['remaches', 'ondulada', 'acordonada'].includes(st.union) || ['tachas', 'tachas-medio', 'zigzag'].includes(st.deco)),
        { key: 'metalCierre', label: 'Broches', titulo: 'El color de los broches', hint: 'Los tres broches del costado.', si: (st) => st.tipo === 'decorativo' && st.cierre === 'broches', opciones: () => D.metales.filter((o) => !o.soloEstrellas).map((o) => ({ ...o, etiqueta: 'Incluido' })) },
        // el funcional va a medida exacta: el contorno donde se usa (la faja sigue con talle)
        { key: 'medida', label: 'Medida', tipo: 'medida', titulo: 'Tu medida', si: (st) => st.tipo === 'funcional', min: 50, max: 160,
          hint: 'Si tenés un cinto que te quede bien, medilo estirado desde donde se engancha la hebilla hasta el agujero que usás. Si no, pasá un centímetro por las presillas del pantalón, donde lo vas a usar.' },
        { key: 'talle', label: 'Talle', si: (st) => st.tipo !== 'funcional', titulo: 'Tu talle', hint: 'Tu talle es tu medida de cintura menos 15. Por ejemplo, si tu cintura mide 100 cm, tu talle es 85. Si no lo sabés, elegí «No sé mi talle». Y si no te queda, te lo ajustamos sin costo.', opciones: () => TALLES_CINTO },
      ],
      describir: (st) => [
        find(D.tipos, st.tipo) && (st.tipo === 'decorativo' ? 'Faja' + (st.forma ? ' ' + { recta: 'recta', asimetrica: 'asimétrica', mono: 'moño', cruzada: 'cruzada' }[st.forma] : '') : 'Cinto funcional'),
        // dicho claro, para que en el taller se sepa qué cuero va en cada parte
        st.cuero && (st.cuero2 ? (st.combo === 'alternado' ? `${cueroName(st.cuero)} adelante y atrás, ${cueroName(st.cuero2).toLowerCase()} a los costados` : `${cueroName(st.cuero)} adelante, ${cueroName(st.cuero2).toLowerCase()} en el resto`) : cueroName(st.cuero)),
        st.cierre === 'broches' && 'Cierra con broches al costado' + (st.metalCierre ? ' (' + nombre(D.metales, st.metalCierre).toLowerCase() + ')' : ''),
        find(D.hebillas, st.hebilla) && 'Hebilla ' + find(D.hebillas, st.hebilla).name.toLowerCase(),
        st.union && st.union !== 'ninguna' && 'Unión ' + find(D.uniones, st.union).name.toLowerCase(),
        st.deco && st.deco !== 'no' && nombre(D.deco, st.deco) + (st.deco === 'flecos' ? ' de 40 cm' + (st.lado ? ' a la ' + st.lado : '') + (st.tramo ? ', a lo largo de ' + nombre(TRAMO, st.tramo).toLowerCase() : '') : ''), metalTxt(st), st.medida && (st.medida === 'nose' ? 'Medida a confirmar por WhatsApp' : `Medida ${st.medida} cm (de la hebilla al agujero)`), st.talle && (st.talle === 'nose' ? 'Talle a confirmar por WhatsApp' : 'Talle ' + st.talle)].filter(Boolean),
    },
    tarjetero: {
      nombre: 'Tarjetero', titulo: 'Armá tu tarjetero', bajada: 'Arriba, el compartimiento grande para billetes; adelante, dos escalonados para tarjetas. Elegís el cuero y el detalle. Siempre cosido a mano.',
      state: { cuero: null, detalle: null, cuero2: null },
      precio: () => ({ min: prod('tarjetero').base, max: prod('tarjetero').base }),
      pasos: [
        { key: 'cuero', label: 'Cuero', tipo: 'cuero', titulo: 'Elegí el cuero', hint: 'Es el cuero de todo el tarjetero.' },
        { key: 'detalle', label: 'Detalle', titulo: 'El detalle', hint: 'El compartimiento del medio puede ir en otro cuero.', opciones: () => [
          { id: 'no', name: 'Liso', desc: 'Los tres compartimientos en el mismo cuero, con media luna adelante.' },
          { id: 'franja', name: 'Franja', desc: 'El compartimiento del medio es una franja recta en otro cuero.' },
          { id: 'v', name: 'V', desc: 'El del medio y el de adelante cortados en V; el del medio en otro cuero.' },
          { id: 'diagonal', name: 'Franja en diagonal', desc: 'El del medio y el de adelante cortados en diagonal; el del medio en otro cuero.' }] },
        { key: 'cuero2', label: 'Cuero del detalle', tipo: 'cuero', titulo: 'El cuero del detalle', hint: 'Elegí uno distinto para que se note.', si: (st) => st.detalle && st.detalle !== 'no', excluir: 'cuero' },
      ],
      describir: (st) => [st.cuero && cueroName(st.cuero), st.detalle === 'franja' && 'Franja' + (st.cuero2 ? ' en ' + cueroName(st.cuero2).toLowerCase() : ''), st.detalle === 'v' && 'V' + (st.cuero2 ? ' en ' + cueroName(st.cuero2).toLowerCase() : ''), st.detalle === 'diagonal' && 'Franja en diagonal' + (st.cuero2 ? ' en ' + cueroName(st.cuero2).toLowerCase() : ''), 'Cosido a mano'].filter(Boolean),
    },
    'porta-lentes': {
      nombre: 'Estuche de lentes', titulo: 'Armá tu estuche de lentes', bajada: 'Con o sin tapa, en uno o dos cueros, con mosquetón para colgar.',
      state: { modelo: null, cuero: null, combo: null, cuero2: null, union: null, deco: null, metal: null, conDije: null, dije: null },
      precio: (st) => { const o = find(opts('porta-lentes', 'modelo'), st.modelo); return o ? { min: o.price, max: o.price } : rangoDe(opts('porta-lentes', 'modelo')); },
      pasos: [
        { key: 'modelo', label: 'Modelo', titulo: '¿Con o sin tapa?', hint: 'La tapa cierra con un broche.', opciones: () => opts('porta-lentes', 'modelo').map((o) => ({ ...o, desc: o.id === 'con-tapa' ? 'Tapa que cubre la boca del estuche.' : 'Abierto arriba, el lente entra y sale fácil.', etiqueta: money(o.price) })) },
        { key: 'cuero', label: 'Cuero', tipo: 'cuero', titulo: 'Elegí el cuero', hint: 'Es el cuero principal del estuche.' },
        { key: 'combo', label: 'Combinación', titulo: '¿Lo combinamos con otro cuero?', hint: 'Con un corte en diagonal.', opciones: () => [
          { id: 'solo', name: 'Un solo cuero', desc: 'Todo el estuche en el cuero principal.' },
          { id: 'diagonal', name: 'Dos cueros', desc: 'Un corte en diagonal, con una onda suave: abajo, otro cuero.' }] },
        { key: 'cuero2', label: 'Segundo cuero', tipo: 'cuero', titulo: 'El segundo cuero', hint: 'El de abajo del corte en diagonal.', si: (st) => st.combo === 'diagonal', excluir: 'cuero' },
        { key: 'union', label: 'Unión', titulo: '¿Cómo lo unimos?', hint: 'Por los costados y abajo.', opciones: () => [
          { id: 'hilo', name: 'Cosido con hilo', desc: 'Costura a mano con hilo.' },
          { id: 'tiento', name: 'Cosido con tiento', desc: 'Tiento de cuero pasado por el borde.' }] },
        { key: 'deco', label: 'Tachas', titulo: '¿Con tachas?', hint: 'Arriba nunca: ahí está la boca.', opciones: () => DECO_LENTES },
        METAL((st) => st.deco === 'l' || st.deco === 'alrededor'),
        { key: 'conDije', label: 'Dije', titulo: '¿Con dije?', hint: 'Un dije colgando de la argolla del mosquetón.', opciones: () => [{ id: 'no', name: 'Sin dije', desc: '' }, { id: 'si', name: 'Con dije', desc: 'Lo elegís en el paso que sigue.' }] },
        { key: 'dije', label: 'Cuál', titulo: 'El dije', hint: 'Los que tenemos en el taller.', fotos: 'dije', si: (st) => st.conDije === 'si', opciones: () => D.dijes.filter((o) => !o.agotado).map((o) => ({ ...o, etiqueta: 'Incluido' })) },
      ],
      describir: (st) => [st.modelo && find(opts('porta-lentes', 'modelo'), st.modelo).name, st.cuero && cueroName(st.cuero) + (st.cuero2 ? ' con ' + cueroName(st.cuero2).toLowerCase() + ' en diagonal' : ''), st.union && { hilo: 'Cosido con hilo', tiento: 'Cosido con tiento' }[st.union], st.deco && st.deco !== 'no' && nombre(DECO_LENTES, st.deco), metalTxt(st), st.conDije === 'si' && 'Dije' + (st.dije ? ' ' + nombre(D.dijes, st.dije).toLowerCase() : '')].filter(Boolean),
    },
    portafuego: {
      nombre: 'Portafuego', titulo: 'Armá tu portafuego', bajada: 'Funda de cuero para el encendedor, con mosquetón para colgar. En dos tamaños.',
      state: { tamano: null, cuero: null, deco: null, ubicacion: null, metal: null, conDije: null, dije: null, flecos: null },
      precio: (st) => { const o = find(opts('portafuego', 'tamano'), st.tamano); return o ? { min: o.price, max: o.price } : rangoDe(opts('portafuego', 'tamano')); },
      pasos: [
        { key: 'tamano', label: 'Tamaño', titulo: 'El tamaño', hint: 'Según el encendedor que uses.', opciones: () => opts('portafuego', 'tamano').map((o) => ({ ...o, desc: o.id === 'grande' ? 'Para encendedores grandes.' : 'Para encendedores chicos.', etiqueta: money(o.price) })) },
        { key: 'cuero', label: 'Cuero', tipo: 'cuero', titulo: 'Elegí el cuero', hint: 'Es el cuero de toda la funda.' },
        { key: 'deco', label: 'Decoración', titulo: 'La decoración', hint: 'En el frente de la funda.', opciones: () => DECO_PF },
        { key: 'ubicacion', label: 'Dónde', titulo: (st) => ({ estrellas: '¿Dónde van las estrellas?', remaches: '¿Dónde van los remaches?' }[st.deco] || '¿Dónde van?'), hint: 'Mirá cómo queda en la vista.', si: (st) => st.deco && st.deco !== 'no', opciones: () => UBIC_PF },
        METAL((st) => st.deco && st.deco !== 'no', (st) => st.deco === 'estrellas' || st.deco === 'estrellas-remaches'),
        { key: 'conDije', label: 'Dije', titulo: '¿Con dije?', hint: 'Un dije colgando de la argolla del mosquetón.', opciones: () => [{ id: 'no', name: 'Sin dije', desc: '' }, { id: 'si', name: 'Con dije', desc: 'Lo elegís en el paso que sigue.' }] },
        { key: 'dije', label: 'Cuál', titulo: 'El dije', hint: 'Los que tenemos en el taller.', fotos: 'dije', si: (st) => st.conDije === 'si', opciones: () => D.dijes.filter((o) => !o.agotado).map((o) => ({ ...o, etiqueta: 'Incluido' })) },
        { key: 'flecos', label: 'Flecos', titulo: '¿Con flecos?', hint: 'Flecos de cuero colgando abajo.', opciones: () => [{ id: 'no', name: 'Sin flecos', desc: '' }, { id: 'si', name: 'Con flecos', desc: 'De 15 cm, en el mismo cuero.' }] },
      ],
      describir: (st) => [st.tamano && 'Tamaño ' + find(opts('portafuego', 'tamano'), st.tamano).name.toLowerCase(), st.cuero && cueroName(st.cuero), st.deco && st.deco !== 'no' && nombre(DECO_PF, st.deco) + (st.ubicacion ? ' ' + nombre(UBIC_PF, st.ubicacion).replace(/^En/, 'en') : ''), metalTxt(st), st.conDije === 'si' && 'Dije' + (st.dije ? ' ' + nombre(D.dijes, st.dije).toLowerCase() : ''), st.flecos === 'si' && 'Con flecos de 15 cm'].filter(Boolean),
    },
    llavero: {
      nombre: 'Llavero', titulo: 'Armá tu llavero', bajada: 'Elegís la forma, el cuero y si lleva tachas o estrellas.',
      state: { forma: null, cuero: null, trenzado: null, cuero2: null, deco: null, metal: null },
      precio: () => ({ min: prod('llavero').base, max: prod('llavero').base }),
      pasos: [
        { key: 'forma', label: 'Forma', titulo: 'La forma', hint: 'Las que ya hicimos.', opciones: () => [{ id: 'estrella', name: 'Estrella' }, { id: 'estrellas', name: 'Varias estrellas', desc: 'Tres estrellas de distintos tamaños en la misma argolla.' }, { id: 'dos-estrellas', name: 'Dos estrellas', desc: 'La chica cuelga de la grande, que cuelga del mosquetón.' }, { id: 'corazon', name: 'Corazón' }, { id: 'luna', name: 'Luna' }, { id: 'rayo', name: 'Rayo' }, { id: 'gota', name: 'Gota' }].map((o) => ({ desc: '', ...o })) },
        { key: 'cuero', label: 'Cuero', tipo: 'cuero', titulo: 'Elegí el cuero', hint: 'De los dos lados.' },
        { key: 'trenzado', label: 'Trenzado', titulo: '¿Trenzado?', hint: 'Un tiento de cuero enlazado por todo el borde.', opciones: () => [{ id: 'no', name: 'Sin trenzado', desc: '' }, { id: 'si', name: 'Trenzado', desc: 'Tiento por el borde; el color lo elegís en el paso que sigue.' }] },
        { key: 'cuero2', label: 'Tiento', tipo: 'cuero', tiento: true, titulo: 'El color del tiento', hint: 'Queda lindo en un color que contraste.', si: (st) => st.trenzado === 'si', excluir: 'cuero' },
        { key: 'deco', label: 'Decoración', titulo: 'La decoración', hint: 'Siguiendo el borde de la forma.', opciones: () => [{ id: 'no', name: 'Sin decoración', desc: 'El cuero solo.' }, { id: 'tachas', name: 'Tachas', desc: 'Tachas de metal.' }, { id: 'estrellas', name: 'Estrellas', desc: 'Estrellas de metal.' }] },
        METAL((st) => st.deco === 'tachas' || st.deco === 'estrellas', (st) => st.deco === 'estrellas'),
      ],
      describir: (st) => [st.forma && ({ estrellas: 'Varias estrellas', 'dos-estrellas': 'Dos estrellas' }[st.forma] || 'Forma ' + st.forma.replace('corazon', 'corazón')), st.cuero && cueroName(st.cuero), st.trenzado === 'si' && 'Trenzado' + (st.cuero2 ? ' con tiento ' + cueroName(st.cuero2).toLowerCase() : ''), st.deco === 'tachas' && 'Con tachas', st.deco === 'estrellas' && 'Con estrellas', metalTxt(st)].filter(Boolean),
    },
    pulsera: {
      nombre: 'Pulsera', titulo: 'Armá tu pulsera', bajada: 'Lisa o con tiento trenzado por los bordes, con tachas, estrellas o las dos.',
      state: { modelo: null, ancho: null, talle: null, cuero: null, cuero2: null, deco: null, cantidad: null, metal: null },
      precio: (st) => { const o = find(opts('pulsera', 'ancho'), st.ancho); return o ? { min: o.price, max: o.price } : rangoDe(opts('pulsera', 'ancho')); },
      pasos: [
        { key: 'modelo', label: 'Modelo', titulo: '¿Lisa o trenzada?', hint: 'La trenzada lleva un tiento de cuero enlazado por los dos bordes.', opciones: () => [
          { id: 'lisa', name: 'Lisa', desc: 'Tira de cuero con broche.', etiqueta: 'Desde ' + money(250) },
          { id: 'trenzada', name: 'Trenzada', desc: 'Con tiento por los bordes.', etiqueta: 'Desde ' + money(250) }] },
        { key: 'ancho', label: 'Ancho', titulo: 'El ancho', hint: 'El precio cambia según el ancho.', opciones: () => opts('pulsera', 'ancho').map((o) => ({ ...o, desc: { '1-3': 'Fina.', intermedia: 'Ni fina ni ancha.', 5: 'Ancha, tipo puño.' }[o.id] || '', etiqueta: money(o.price) })) },
        { key: 'talle', label: 'Talle', titulo: 'El talle', hint: 'Medí el contorno de la muñeca con un centímetro, justo donde va la pulsera.', opciones: () => TALLES_PULSERA.map((o) => ({ ...o, etiqueta: 'Incluido' })) },
        { key: 'cuero', label: 'Cuero', tipo: 'cuero', titulo: 'Elegí el cuero', hint: 'Es el cuero de toda la pulsera.' },
        { key: 'cuero2', label: 'Tiento', tipo: 'cuero', tiento: true, titulo: 'El color del tiento', hint: 'Queda lindo en un color que contraste.', si: (st) => st.modelo === 'trenzada', excluir: 'cuero' },
        { key: 'deco', label: 'Decoración', titulo: 'La decoración', hint: 'De metal, o un sol cosido.', opciones: (st) => DECO_METAL.concat(st.modelo === 'lisa' && st.ancho && st.ancho !== '1-3' ? [{ id: 'sol', name: 'Un sol cosido', desc: 'Bordado con hilo, adelante.' }] : [], [{ id: 'azar', name: 'Estrellas y tachas sueltas', desc: 'Al azar, en toda la pulsera.' }]) },
        { key: 'cantidad', label: 'Cantidad', titulo: '¿Cuántas?', hint: 'Siempre ubicadas en forma pareja.', si: (st) => ['tachas', 'estrellas', 'estrellas-tachas'].includes(st.deco), opciones: () => CANTIDAD },
        METAL((st) => ['tachas', 'estrellas', 'estrellas-tachas', 'azar'].includes(st.deco), (st) => ['estrellas', 'estrellas-tachas', 'azar'].includes(st.deco)),
      ],
      describir: (st) => [st.modelo === 'trenzada' && 'Trenzada' + (st.cuero2 ? ' con tiento ' + cueroName(st.cuero2).toLowerCase() : ''), st.ancho && 'Ancho ' + find(opts('pulsera', 'ancho'), st.ancho).name.toLowerCase(), st.talle && 'Talle ' + st.talle, st.cuero && cueroName(st.cuero), st.deco && st.deco !== 'no' && ({ sol: 'Un sol cosido', azar: 'Estrellas y tachas sueltas' }[st.deco] || nombre(DECO_METAL, st.deco) + (st.cantidad ? ': ' + nombre(CANTIDAD, st.cantidad).toLowerCase() : '')), metalTxt(st)].filter(Boolean),
    },
    collar: {
      nombre: 'Collar', titulo: 'Armá tu collar', bajada: 'Fino o más grueso, con trenzado y decoración a elección, atado con cordón.',
      state: { ancho: null, cuero: null, trenzado: null, cuero2: null, deco: null, cantidad: null, metal: null },
      precio: (st) => { const a = find(opts('collar', 'ancho'), st.ancho), si = find(opts('collar', 'deco'), 'si'), con = st.deco && st.deco !== 'no'; const r = rangoDe(opts('collar', 'ancho')); return { min: (a ? a.price : r.min) + (con ? si.price : 0), max: (a ? a.price : r.max) + (con ? si.max : 0) }; },
      pasos: [
        { key: 'ancho', label: 'Ancho', titulo: 'El ancho', hint: 'El precio cambia según el ancho.', opciones: () => opts('collar', 'ancho').map((o) => ({ ...o, desc: o.id === 'grueso' ? 'Más ancho, tipo gargantilla.' : 'Fino, 1,3 cm.', etiqueta: money(o.price) })) },
        { key: 'cuero', label: 'Cuero', tipo: 'cuero', titulo: 'Elegí el cuero', hint: 'Es el cuero de todo el collar.' },
        { key: 'trenzado', label: 'Trenzado', titulo: '¿Con trenzado?', hint: 'Un tiento de cuero que se cruza sobre el collar.', opciones: () => [
          { id: 'no', name: 'Sin trenzado', desc: 'El cuero solo.' }, { id: 'uno', name: 'De un lado', desc: 'El tiento pasa por un solo borde.' }, { id: 'ambos', name: 'De los dos lados', desc: 'El tiento cruza de borde a borde, en V.' }] },
        { key: 'cuero2', label: 'Tiento', tipo: 'cuero', tiento: true, titulo: 'El color del tiento', hint: 'Queda lindo en un color que contraste.', si: (st) => st.trenzado === 'uno' || st.trenzado === 'ambos', excluir: 'cuero' },
        { key: 'deco', label: 'Decoración', titulo: 'La decoración', hint: 'De metal.', opciones: () => DECO_METAL.map((o) => ({ ...o, etiqueta: o.id === 'no' ? 'Incluido' : '+' + money(50) + ' a ' + money(100) })) },
        { key: 'cantidad', label: 'Cantidad', titulo: '¿Cuántas?', hint: 'Siempre ubicadas en forma pareja.', si: (st) => st.deco && st.deco !== 'no', opciones: () => CANTIDAD_COLLAR },
        METAL((st) => st.deco && st.deco !== 'no', (st) => st.deco === 'estrellas' || st.deco === 'estrellas-tachas'),
      ],
      describir: (st) => [st.ancho && 'Ancho ' + find(opts('collar', 'ancho'), st.ancho).name.toLowerCase(), st.cuero && cueroName(st.cuero), st.trenzado === 'uno' && 'Trenzado de un lado' + (st.cuero2 ? ' en ' + cueroName(st.cuero2).toLowerCase() : ''), st.trenzado === 'ambos' && 'Trenzado de los dos lados' + (st.cuero2 ? ' en ' + cueroName(st.cuero2).toLowerCase() : ''), st.deco && st.deco !== 'no' && nombre(DECO_METAL, st.deco) + (st.cantidad ? ': ' + nombre(CANTIDAD_COLLAR, st.cantidad).toLowerCase() : ''), metalTxt(st)].filter(Boolean),
    },
  };

  const qs = new URLSearchParams(location.search);
  // sin pieza (arma.html a secas): la página para elegir qué armar
  if (!PIEZAS[qs.get('p')]) {
    const box = document.querySelector('[data-elegir]');
    if (box) {
      builder.hidden = true; box.hidden = false;
      document.documentElement.classList.add('elegir-pieza');
      document.title = 'Armá el tuyo · Decora.te';
      const cat = (id) => D.categorias.find((c) => c.custom && c.custom.href === `arma.html?p=${id}`) || {};
      // fotos distintas a las del inicio, cada una en una tarjeta de su misma forma (así no se cortan):
      // el cinto apaisado y grande; estuche, portafuego y llavero, verticales; tarjetero, pulsera y collar, apaisados
      const FOTOS = { cinto: ['stock/76', '50% 50%', true], tarjetero: ['stock/8', '50% 50%'], 'porta-lentes': ['stock/51', '50% 50%'],
        portafuego: ['stock/341', '50% 50%'], llavero: ['stock/353', '50% 50%'], pulsera: ['stock/1036', '50% 50%'], collar: ['stock/1008', '50% 50%'] };
      box.querySelector('[data-elegir-grid]').innerHTML = Object.entries(PIEZAS).map(([id, x], i) => {
        const c = cat(id), desde = x.precio(JSON.parse(JSON.stringify(x.state))).min;
        const [f, pos, grande] = FOTOS[id] || [c.foto, c.pos || '50% 50%'];
        return `<a class="elige elige--${id}${['porta-lentes', 'portafuego', 'llavero'].includes(id) ? ' elige--alta' : ''}" href="arma.html?p=${id}" style="--i:${i}">
          <span class="elige__img"><img src="img/${f}${grande ? '' : '-sm'}.jpg?v=4" alt="${esc(x.nombre)} de cuero hecho a mano" style="object-position:${pos}"></span>
          <span class="elige__info">
            <span class="elige__num">0${i + 1}</span>
            <span class="elige__name">${esc(x.nombre)}</span>
            ${c.custom && c.custom.txt ? `<span class="elige__txt">${esc(c.custom.txt)}</span>` : ''}
            <span class="elige__pie"><span class="elige__price">Desde ${money(desde)}</span><span class="elige__go">Empezar</span></span>
          </span>
        </a>`;
      }).join('');
      return;
    }
  }
  const pid = PIEZAS[qs.get('p')] ? qs.get('p') : 'cinto';
  const P = PIEZAS[pid];
  const state = Object.assign({ step: 0, nota: '' }, JSON.parse(JSON.stringify(P.state)));
  if (pid === 'cinto' && find(D.tipos, qs.get('tipo'))) { state.tipo = qs.get('tipo'); state.step = 1; }
  // modo «ver»: lo abre el panel para mostrar en 3D la pieza tal como la armó el cliente
  let VER = null;
  // modo «panel»: lo abre el panel para armar en 3D un pedido que llegó por otro lado; al final, la pieza vuelve al pedido
  const PANEL = qs.get('panel') === '1' && !!window.opener;
  try { VER = qs.get('ver') ? JSON.parse(qs.get('ver')) : PANEL && qs.get('st') ? JSON.parse(qs.get('st')) : null; } catch (e) { VER = null; }
  // modo «desde»: pedidos de antes del 5/12, que solo guardaron la descripción en texto. Se busca la combinación
  // de opciones cuya descripción es exactamente esa, se muestra en 3D y se le avisa al panel para que la guarde
  if (!VER && window.parent !== window && qs.get('desde')) {
    let det = null; try { det = JSON.parse(qs.get('desde')); } catch (e) { det = null; }
    const st = Array.isArray(det) ? reconstruir(det) : null;
    window.parent.postMessage({ tipo: 'decorate-reconstruido', st }, location.origin);
    if (st) VER = st;
  }
  // para los anuncios: alguien empezó a armar una pieza
  if (!VER && !PANEL) S.pixel('CustomizeProduct', { content_name: P.nombre || pid, content_ids: [pid] });
  function reconstruir(det) {
    const pl = (x) => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
    const meta = det.filter((l) => typeof l === 'string' && !/^nota:/i.test(l)).map(pl);
    const lineas = (st) => P.describir(st).map(pl);
    // cada renglón que ya sale tiene que ser el comienzo de alguno de los pedidos (así se descartan ramas enteras)
    const sirve = (st) => lineas(st).every((l) => meta.some((m) => m.startsWith(l)));
    let n = 0;
    const buscar = (st, i) => {
      if (++n > 50000) return null;
      if (i >= P.pasos.length) { const L = lineas(st); return L.length === meta.length && L.every((l) => meta.includes(l)) ? st : null; }
      const p = P.pasos[i];
      if (p.si && !p.si(st)) return buscar(st, i + 1);
      const ops = p.tipo === 'cuero' ? listaCu(p, st).map((c) => c.id)
        : p.opciones && !p.tipo ? p.opciones(st).map((o) => o.id) : null;
      if (!ops) return null;
      for (const id of ops) { const s2 = { ...st, [p.key]: id }; if (sirve(s2)) { const r = buscar(s2, i + 1); if (r) return r; } }
      return null;
    };
    try { const r = buscar({ ...JSON.parse(JSON.stringify(P.state)), nota: '' }, 0); if (r) delete r.nota; return r; } catch (e) { return null; }
  }
  if (VER && typeof VER === 'object') {
    const bien = (v) => v == null || ['string', 'number', 'boolean'].includes(typeof v) && String(v).length < 60;
    Object.keys(P.state).forEach((k) => {
      const v = VER[k];
      if (Array.isArray(v) ? v.length < 10 && v.every((x) => typeof x === 'string' && x.length < 60) : bien(v)) { if (k in VER) state[k] = v; }
    });
    if (PANEL) VER = null; else document.documentElement.classList.add('ver-3d');
  }
  if (PANEL) document.documentElement.classList.add('arma-panel');

  // textos de la página
  document.title = `${P.titulo} · Decora.te`;
  $('[data-arma-title]').textContent = P.titulo;
  $('[data-arma-lead]').textContent = P.bajada;
  const otros = $('[data-arma-otros]');
  if (otros) otros.innerHTML = Object.entries(PIEZAS).map(([id, x]) => `<a href="arma.html?p=${id}" ${id === pid ? 'aria-current="page"' : ''}>${esc(x.nombre)}</a>`).join('');

  const pasos = () => P.pasos.filter((p) => !p.si || p.si(state)).concat([{ key: 'pedido', label: 'Listo' }]);
  const el = {
    steps: $('[data-steps]'), body: $('[data-step-body]'), caption: $('[data-stage-caption]'),
    stage: $('[data-stage]'), totals: $$('[data-total]'), prev: $('[data-prev]'), next: $('[data-next]'), nextBar: $('[data-next-bar]'), prevBar: $('[data-prev-bar]'),
  };
  const view = window.DT3D ? window.DT3D.create($('[data-draw]')) : null;

  const priceText = () => { const p = P.precio(state); return S.range(p.min, p.max); };
  const ready = (p) => (p.key === 'pedido' ? true : p.tipo === 'cueros' ? state.cueros.length > 0 : !!state[p.key]);
  const maxReachable = () => { const L = pasos(); let i = 0; while (i < L.length - 1 && ready(L[i])) i++; return i; };

  function renderDraw() {
    if (view) view.update(pid, state);
    const d = P.describir(state);
    el.caption.textContent = d.length ? d.join(' · ') : 'Arrastrá para girarlo';
  }
  function renderSteps() {
    const L = pasos(), reach = maxReachable();
    el.steps.innerHTML = L.map((s, i) => {
      const cls = [i === state.step ? 'is-current' : '', i !== state.step && ready(s) && i <= reach ? 'is-done' : ''].join(' ');
      return `<li><button type="button" class="${cls}" data-goto="${i}" ${i > reach ? 'disabled' : ''} ${i === state.step ? 'aria-current="step"' : ''}><span>${String(i + 1).padStart(2, '0')}</span>${s.label}</button></li>`;
    }).join('');
  }
  const optRow = (key, o) => `
    <button type="button" class="opt opt--plain" data-group="${key}" data-id="${o.id}" aria-pressed="${state[key] === o.id}">
      <span class="opt__name">${esc(o.name)}${o.desc ? `<span class="opt__desc">${esc(o.desc)}</span>` : ''}</span>
      <span class="opt__price">${o.etiqueta || 'Incluido'}</span>
    </button>`;
  const swatch = (key, c, sel, badge) => `<button type="button" class="swatch" data-group="${key}" data-id="${c.id}" aria-pressed="${sel}" title="${esc(c.name)}" aria-label="${esc(c.name)}"><span class="swatch__img"><img src="img/cuero-${c.id}-sm.jpg" alt="" loading="lazy" width="160" height="160"><span class="swatch__badge">${badge}</span></span></button>`;
  const hebillaCard = (key, o, pre = 'hebilla') => `<button type="button" class="hcard" data-group="${key}" data-id="${o.id}" aria-pressed="${state[key] === o.id}"><span class="hcard__img"><img src="img/${pre}-${o.id}.png?v=9" alt="" loading="lazy" width="300" height="300"></span><span class="hcard__name">${esc(o.name)}</span><span class="hcard__price">${o.etiqueta}</span></button>`;
  const elegido = () => { const p = pasos()[state.step]; if (!p) return ''; if (p.tipo === 'cueros') return state.cueros.map(cueroName).join(' + '); if (p.tipo === 'cuero') return cueroName(state[p.key]); return ''; };
  const selLine = () => `<p class="step__sel" data-sel>${elegido() ? 'Elegiste: <b>' + esc(elegido()) + '</b>' : 'Tocá una muestra para verla en la pieza.'}</p>`;

  const detailList = () => P.describir(state).concat(state.nota.trim() ? [`Nota: ${state.nota.trim()}`] : []);
  const waText = () => [`*Pedido a medida: ${P.nombre.toLowerCase()}*`, '', ...detailList().map((x) => '- ' + x), '', `*Total: ${priceText()}*`].join('\n');

  function renderBody() {
    const p = pasos()[state.step];
    let h = '';
    if (p.tipo === 'cueros') {
      h = `<h2 class="step__title">${typeof p.titulo === 'function' ? p.titulo(state) : p.titulo}</h2><p class="step__hint">${typeof p.hint === 'function' ? p.hint(state) : p.hint}</p>
        <div class="swatches">${D.cueros.map((c) => { const k = state.cueros.indexOf(c.id); return swatch('cueros', c, k > -1, k > -1 ? k + 1 : ''); }).join('')}</div>
        ${selLine()}<p class="step__msg" data-msg aria-live="polite"></p>`;
    } else if (p.tipo === 'cuero') {
      const lista = listaCu(p, state);
      h = `<h2 class="step__title">${typeof p.titulo === 'function' ? p.titulo(state) : p.titulo}</h2><p class="step__hint">${typeof p.hint === 'function' ? p.hint(state) : p.hint}</p>
        <div class="swatches">${lista.map((c) => swatch(p.key, c, state[p.key] === c.id, state[p.key] === c.id ? '✓' : '')).join('')}</div>
        ${selLine()}`;
    } else if (p.tipo === 'medida') {
      const v = state[p.key];
      h = `<h2 class="step__title">${p.titulo}</h2><p class="step__hint">${p.hint}</p>
        <div class="field field--medida"><label for="b-medida">Medida en centímetros</label><input id="b-medida" data-medida type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-describedby="b-medida-msg" value="${v && v !== 'nose' ? esc(v) : ''}"></div>
        <p class="step__msg" id="b-medida-msg" data-medida-msg aria-live="polite"></p>
        <div class="opts">${optRow(p.key, { id: 'nose', name: 'No sé mi medida', desc: 'Lo vemos juntos por WhatsApp antes de hacerlo.' })}</div>`;
    } else if (p.fotos) {
      h = `<h2 class="step__title">${typeof p.titulo === 'function' ? p.titulo(state) : p.titulo}</h2><p class="step__hint">${typeof p.hint === 'function' ? p.hint(state) : p.hint}</p>
        <div class="hcards">${p.opciones(state).map((o) => hebillaCard(p.key, o, p.fotos)).join('')}</div>`;
    } else if (p.opciones) {
      h = `<h2 class="step__title">${typeof p.titulo === 'function' ? p.titulo(state) : p.titulo}</h2><p class="step__hint">${typeof p.hint === 'function' ? p.hint(state) : p.hint}</p>
        <div class="opts">${p.opciones(state).map((o) => optRow(p.key, o)).join('')}</div>`;
    } else {
      const filas = P.pasos.filter((x) => !x.si || x.si(state)).map((x) => {
        const v = x.tipo === 'cueros' ? state.cueros.map(cueroName).join(', ') : x.tipo === 'cuero' ? cueroName(state[x.key]) : x.tipo === 'medida' ? (state[x.key] === 'nose' ? 'A confirmar por WhatsApp' : state[x.key] + ' cm') : ((x.opciones(state).find((o) => o.id === state[x.key]) || {}).name || '');
        return `<li><span>${x.label}</span><span>${esc(v)}</span></li>`;
      }).join('');
      const nota = [P.notaPrecio, P.nota && P.nota(state)].filter(Boolean);
      if (PANEL) h = `<h2 class="step__title">${esc(P.nombre)} para el pedido</h2><p class="step__hint">Revisalo y pasalo al pedido: queda guardado con su 3D.</p>
        <ul class="summary">${filas}</ul>
        <div class="actions"><button type="button" class="btn btn--wide" data-add>Usar en el pedido</button></div>
        <p class="added" data-added aria-live="polite"></p>`;
      else h = `<h2 class="step__title">Tu ${P.nombre.toLowerCase()}</h2><p class="step__hint">Sumalo al carrito con el resto de tu pedido, o mandalo solo por WhatsApp.</p>
        <ul class="summary">${filas}<li><span>Total</span><span><strong>${priceText()}</strong></span></li></ul>
        ${nota.map((n) => (n.startsWith('[') ? `<p class="step__note"><span class="placeholder">${esc(n)}</span></p>` : `<p class="step__hint">${esc(n)}</p>`)).join('')}
        <div class="fields">
          ${(P.campos || []).map((c) => `<div class="field"><label for="b-${c.key}">${c.label}</label><input id="b-${c.key}" data-field="${c.key}" ${c.num ? 'inputmode="numeric"' : ''} value="${esc(state[c.key])}"></div>`).join('')}
          <div class="field field--wide"><label for="b-nota">Comentarios (opcional)</label><textarea id="b-nota" data-field="nota" rows="2">${esc(state.nota)}</textarea></div>
        </div>
        <div class="actions">
          <button type="button" class="btn btn--wide" data-add>Agregar al carrito</button>
          <a class="btn btn--ghost btn--wide" data-send href="#" target="_blank" rel="noopener">Pedir solo este por WhatsApp</a>
        </div>
        <p class="added" data-added aria-live="polite"></p>
        <p class="send-note">${window.DTSite ? DTSite.ENTREGA.corto + '. ' : ''}Lo hacemos con 72 horas hábiles de anticipación (3 días de lunes a viernes). Pagás en efectivo o por transferencia bancaria.</p>`;
    }
    el.body.innerHTML = `<div class="step__in">${h}</div>`;
    const send = $('[data-send]');
    if (send) send.href = S.wa(waText());
  }
  function renderNav() {
    const L = pasos(), last = state.step === L.length - 1;
    el.prev.disabled = state.step === 0;
    el.next.disabled = !ready(L[state.step]);
    el.next.style.visibility = last ? 'hidden' : '';
    el.nextBar.textContent = last ? (PANEL ? 'Usar en el pedido' : 'Agregar al carrito') : 'Siguiente';
    el.nextBar.disabled = !last && !ready(L[state.step]);
    el.prevBar.disabled = state.step === 0;
    el.totals.forEach((t) => { t.textContent = priceText(); });
  }
  function render(full = true) { renderDraw(); renderSteps(); if (full) renderBody(); renderNav(); }
  if (VER) state.step = pasos().length - 1;

  // al volver atrás se borra lo que se había elegido en los pasos de adelante
  function limpiarDesde(i) {
    pasos().slice(i + 1).forEach((p) => { if (p.key === 'pedido') return; if (p.tipo === 'cueros') state.cueros = []; else state[p.key] = P.state[p.key] === '' ? '' : null; });
    // pasos que dejan de existir (por ejemplo, la unión si ahora es un solo cuero)
    P.pasos.forEach((p) => { if (p.si && !p.si(state) && p.tipo !== 'cueros') state[p.key] = null; });
  }
  function goStep(i) {
    if (i < 0 || i > pasos().length - 1 || i > maxReachable()) return;
    if (i < state.step) limpiarDesde(i);
    state.step = i;
    render();
    // la página no se mueve; solo si el paso quedó arriba, fuera de la vista, se sube hasta él
    const panel = $('.builder__panel');
    const offset = window.innerWidth < 900 ? el.stage.offsetHeight + 20 : 120;
    if (panel.getBoundingClientRect().top < offset - 40) S.scrollToEl(panel, -offset);
  }
  function addToCart() {
    const p = P.precio(state);
    if (PANEL) {
      const st = JSON.parse(JSON.stringify(state)); delete st.step; delete st.nota;
      try { window.opener.postMessage({ tipo: 'decorate-armado', p: pid, st, detalle: detailList(), min: p.min, max: p.max }, location.origin); } catch (e) { /* el panel se cerró */ }
      const msg = $('[data-added]'); if (msg) msg.textContent = 'Listo: ya está en el pedido. Podés cerrar esta pestaña.';
      setTimeout(() => window.close(), 700);
      return;
    }
    S.Cart.add({
      key: pid + '|' + JSON.stringify(state),
      kind: pid === 'cinto' ? 'cinto' : 'pieza', name: pid === 'cinto' ? (state.tipo === 'decorativo' ? 'Faja a medida' : 'Cinto funcional a medida') : `${P.nombre} a medida`,
      detail: detailList(), min: p.min, max: p.max, swatch: state.cuero || (state.cueros || [])[0], foto: null, img3d: view && view.snapshot ? view.snapshot(400) : null,
    });
    const msg = $('[data-added]');
    if (msg) msg.textContent = 'Agregado al carrito.';
    S.openDrawer();
  }

  builder.addEventListener('click', (e) => {
    const go = e.target.closest('[data-goto]');
    if (go) { goStep(+go.dataset.goto); return; }
    if (e.target.closest('[data-add]')) { addToCart(); return; }
    const opt = e.target.closest('[data-group]');
    if (!opt) return;
    const { group, id } = opt.dataset;
    if (group === 'cueros') {
      const k = state.cueros.indexOf(id), msg = $('[data-msg]');
      if (k > -1) state.cueros.splice(k, 1);
      else if (state.cueros.length >= D.maxCueros) { if (msg) msg.textContent = `Podés elegir hasta ${D.maxCueros} cueros. Sacá uno para cambiarlo.`; return; }
      else state.cueros.push(id);
      if (msg) msg.textContent = '';
      if (state.union === 'ninguna' && state.cueros.length > 1) state.union = null;
      $$('.swatch').forEach((s) => { const p = state.cueros.indexOf(s.dataset.id); s.setAttribute('aria-pressed', p > -1); $('.swatch__badge', s).textContent = p > -1 ? p + 1 : ''; });
      const sl = $('[data-sel]'); if (sl) sl.outerHTML = selLine();
      render(false);
      return;
    }
    state[group] = id;
    if (group === 'medida') { const i = $('[data-medida]'), m = $('[data-medida-msg]'); if (i) { i.value = ''; i.removeAttribute('aria-invalid'); } if (m) m.textContent = ''; }
    if (group === 'detalle' && id === 'no') state.cuero2 = null;
    if (group === 'cuero' && state.cuero2 === id) state.cuero2 = null;
    $$(`[data-group="${group}"]`).forEach((o) => { o.setAttribute('aria-pressed', o.dataset.id === id); const b = o.querySelector('.swatch__badge'); if (b) b.textContent = o.dataset.id === id ? '✓' : ''; });
    const sl = $('[data-sel]'); if (sl) sl.outerHTML = selLine();
    // si cambia algo que muestra u oculta pasos (tipo, combinación), se limpian los de adelante
    if (['tipo', 'combo', 'detalle', 'modelo', 'union', 'deco', 'tachas', 'trenzado', 'cierre', 'conDije', 'ancho'].includes(group)) limpiarDesde(state.step);
    render(false);
  });
  builder.addEventListener('input', (e) => {
    if (e.target.matches('[data-medida]')) {
      const p = pasos()[state.step], i = e.target;
      i.value = i.value.replace(/\D/g, '');
      const n = Number(i.value), bien = n >= p.min && n <= p.max, corto = i.value.length < 2 || (i.value.length < 3 && n < p.min && n * 10 <= p.max);
      state.medida = bien ? String(n) : null;
      i.setAttribute('aria-invalid', !bien && !corto);
      $('[data-medida-msg]').textContent = !bien && !corto ? `Revisá la medida: tiene que ir de ${p.min} a ${p.max} cm.` : '';
      $$('[data-group="medida"]').forEach((o) => o.setAttribute('aria-pressed', 'false'));
      el.caption.textContent = P.describir(state).join(' · ');
      renderSteps(); renderNav();
      return;
    }
    const f = e.target.dataset.field;
    if (!f) return;
    state[f] = e.target.value;
    const send = $('[data-send]');
    if (send) send.href = S.wa(waText());
  });
  el.prev.addEventListener('click', () => goStep(state.step - 1));
  el.next.addEventListener('click', () => goStep(state.step + 1));
  el.nextBar.addEventListener('click', () => (state.step === pasos().length - 1 ? addToCart() : goStep(state.step + 1)));
  el.prevBar.addEventListener('click', () => goStep(state.step - 1));

  render(true);
  // modo «ver»: el 3D ocupa toda la ventana; se avisa para que se acomode al tamaño
  if (VER) setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
  // modo «ver» dentro del panel: si el panel la pide, saca la foto de la pieza (la portada del pedido) y la sube
  if (VER && window.parent !== window) window.addEventListener('message', async (e) => {
    if (e.origin !== location.origin || e.source !== window.parent || !e.data || e.data.tipo !== 'decorate-foto') return;
    const responder = (url) => window.parent.postMessage({ tipo: 'decorate-foto-lista', k: e.data.k, url }, location.origin);
    try {
      const espera = (ms) => new Promise((r) => setTimeout(r, ms));
      if (document.readyState !== 'complete') await new Promise((r) => window.addEventListener('load', r, { once: true }));
      for (let i = 0; i < 30 && !(view && view.snapshot(400)); i++) await espera(300);
      await espera(1500);   // que terminen de cargar las texturas del cuero y la hebilla
      const d = view && view.snapshot(400);
      responder(d && window.DTNube ? await window.DTNube.subirFoto(d) : null);
    } catch (er) { responder(null); }
  });
  if (VER && window.parent !== window) window.parent.postMessage({ tipo: 'decorate-ver-listo' }, location.origin);

  // guía "¿Cómo se usa?": abierta la primera vez que alguien entra; después queda cerrada
  const guia = document.querySelector('[data-guia]');
  if (guia) {
    const txt = guia.querySelector('[data-guia-txt]'), KEY = 'decorate-guia-vista';
    let vista = false; try { vista = localStorage.getItem(KEY) === '1'; } catch (e) { /* sin almacenamiento */ }
    guia.open = !vista;
    const marcar = () => { txt.textContent = guia.open ? 'Cerrar' : 'Ver'; };
    marcar();
    guia.addEventListener('toggle', () => { marcar(); if (!guia.open) { try { localStorage.setItem(KEY, '1'); } catch (e) { /* nada */ } } });
    // al elegir la primera opción, se da por vista
    builder.addEventListener('click', (e) => { if (e.target.closest('[data-group]')) { try { localStorage.setItem(KEY, '1'); } catch (er) { /* nada */ } } });
  }

  // la barra con Atrás, el total y Siguiente queda siempre fija abajo
});
