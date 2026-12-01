
/* ===================== FABRICACIÓN: TABLEROS, DXF, SVG, DESPIECE ===================== */
const TABLEROS = [
  { n: '2440 × 1220 (estándar)', a: 2440, h: 1220 },
  { n: '2500 × 1250', a: 2500, h: 1250 },
  { n: '2500 × 1220', a: 2500, h: 1220 },
  { n: '1525 × 1525 (abedul báltico)', a: 1525, h: 1525 },
  { n: '2850 × 2070 (aglomerado / MDF)', a: 2850, h: 2070 },
  { n: '1220 × 1220 (medio tablero)', a: 1220, h: 1220 },
  { n: '1220 × 610 (cuarto de tablero)', a: 1220, h: 610 },
  { n: '600 × 400 (láser)', a: 600, h: 400 },
  { n: '900 × 600 (láser)', a: 900, h: 600 },
  { n: '1000 × 500 (plancha de porex, EPS)', a: 1000, h: 500 },
  { n: '1200 × 600 (plancha de porex, EPS)', a: 1200, h: 600 },
  { n: '2000 × 1000 (bloque de porex, EPS)', a: 2000, h: 1000 },
  { n: '1250 × 600 (poliestireno extruido, XPS)', a: 1250, h: 600 },
  { n: '2500 × 600 (poliestireno extruido, XPS)', a: 2500, h: 600 },
];
const TABLEROS_MAQ = [
  { n: '600 × 400 (láser)', a: 600, h: 400 },
  { n: '900 × 600 (láser)', a: 900, h: 600 },
  { n: '1000 × 600', a: 1000, h: 600 },
  { n: '420 × 297 (A3)', a: 420, h: 297 },
  { n: '1220 × 610 (cuarto de tablero)', a: 1220, h: 610 },
];

/* ---------- maqueta: medidas de fabricación ---------- */
const enMaqueta = () => !!(P.maqueta && P.maqueta.activa);
const escalaFab = () => enMaqueta() ? 1 / P.maqueta.escala : 1;
const radioFab = () => enMaqueta() ? (P.maqueta.diam + P.maqueta.holgura) / 2 : radioAgujero();
const grosorFab = () => enMaqueta() ? P.maqueta.grosor : grosor();
const diamVarFab = () => enMaqueta() ? P.maqueta.diam : P.varillas.diam;
const textoEscala = () => enMaqueta() ? 'maqueta 1:' + P.maqueta.escala : 'tamaño real';
// medidas de una costilla tal y como se fabrica (a escala si es maqueta)
// todas las piezas que se cortan: costillas y, en la retícula, largueros
const piezasFab = () => [...R.costillas, ...(R.otras || [])].filter(c => c.ok);
const grosorDe = c => enMaqueta() ? grosorFab() : (c.grosorPieza || grosor());   // los muebles de los huecos pueden llevar otro grosor
const vetaOn = () => P.cnc.veta === 'si';
function vetaDe(c) { const v = (P.cnc.vetaPiezas || {})[c.nombre]; return v === 'y' || v === 'libre' ? v : 'x'; }
function ponVeta(c, v) { const m = P.cnc.vetaPiezas = P.cnc.vetaPiezas || {}; if (v === 'x') delete m[c.nombre]; else m[c.nombre] = v; }
const holguraRanuraFab = () => enMaqueta() ? P.maqueta.holgura : P.tipo === 'radial' ? P.radial.holgura : P.tipo === 'plano' ? planoP().holgura : montajeRanurado() ? ranuradoP().holgura : P.reticula.holgura;
function geoFab(c) {
  const k = escalaFab();
  // las ranuras se rehacen con el grosor de fabricación (el de la maqueta, si lo es)
  const wF = (grosorFab() + holguraRanuraFab()) / k;
  let base = c.poly, esq = [];
  if (c.generar) { base = c.generar(wF); esq = base.esq || []; }
  else if (c.ranuras && c.ranuras.length) { const rr = ranurar(c.base, c.ranuras, wF); base = rr.poly; esq = rr.esq; }
  else if (c.poly && c.poly.esq && c.poly.esq.length && !c.conHuecos) esq = c.poly.esq;   // espigas de las lamas (listones ranurados)
  // hueso de perro en las esquinas interiores de ranuras y muescas (radio de la fresa)
  let huesosMal = 0, nHuesos = 0;
  if (conHueso() && esq.length) { const h = huesoDePerro(base, esq, fresaFab() / 2 / k); base = h.poly; huesosMal = h.fallan; nHuesos = esq.length - h.fallan; }
  // huecos: la pieza puede ser solo un trozo de la lama o costilla, y tener agujeros por dentro
  let int = c.int || [];
  if (c.generarInt) { int = c.generarInt(wF); if (conHueso()) int = int.map(h => huesoDePerro(h, h, fresaFab() / 2 / k).poly); }
  if (c.conHuecos && c.ranuras && c.ranuras.length && !c.modulo) { const q = parteFab(c, base); base = q.poly; int = q.int || []; }
  else if (c.conHuecos && !c.generar) base = c.poly;
  // taladros ciegos: la máquina taladra por la cara de arriba, que es la que se ve en el dibujo de la pieza (caraVista).
  // Si casi todos van por la otra cara, la pieza sale en espejo (volteada); los que queden por la otra cara van a otra capa.
  const caraVista = esPlano() && c.plano && !c.giro ? basePieza(c).ez[PLANOS[c.plano].n] : 1;
  const ciegos = (c.taladros || []).filter(t => t[3] === 'ciego' && t[5]);
  const volteada = ciegos.filter(t => t[5] !== caraVista).length > ciegos.filter(t => t[5] === caraVista).length, sx = volteada ? -1 : 1;
  const caraArriba = volteada ? -caraVista : caraVista;
  const poly = base.map(p => [sx * p[0] * k, p[1] * k]), interiores = int.map(hh => hh.map(p => [sx * p[0] * k, p[1] * k]));
  if (volteada) { poly.reverse(); interiores.forEach(h => h.reverse()); }
  return {
    volteada,
    c, poly, interiores, caja: cajaDe(poly), r: radioFab(), area: Math.abs(c.area) * k * k, huesosMal, nHuesos, nEsq: esq.length,
    // agujeros [x, y, radio]: los de las varillas y los propios de la pieza (el tubo en los discos)
    agujeros: c.agujeros.map(j => [sx * P.varillas.lista[j][0] * k, P.varillas.lista[j][1] * k, radioFab()]).concat((c.huecos || []).map(h => [sx * h.x * k, h.y * k, h.r * k])).concat((c.taladros || []).map(t => [sx * t[0] * k, t[1] * k, t[2] * k, t[3] === 'ciego' && t[4] ? t[4] * k : 0, t[3] === 'ciego' && t[5] && t[5] !== caraArriba])),
    cantos: (c.cantos || []).map(q => ({ a: [sx * q.a[0] * k, q.a[1] * k], b: [sx * q.b[0] * k, q.b[1] * k], r: q.r * k })),
    marcas: (c.marcas || []).map(l => l.map(p => [sx * p[0] * k, p[1] * k])),   // figura apilada: contorno de la capa de encima (a grabar)
    etiqueta: puntoEtiqueta(c).map((v, i) => (i ? 1 : sx) * v * k),
  };
}
function fabDefecto(maq) {
  // figuras apiladas: la plancha de su plantilla (láser o porex)
  const ap = !maq && P && P.tipo === 'apilado' && PLANTILLAS[P.plantilla] && PLANTILLAS[P.plantilla].ajustes;
  if (ap && ap.fab) return Object.assign({ girar: true, modo: 'tableros', numeros: true }, ap.fab);
  return maq ? { ancho: 600, alto: 400, borde: 5, sep: 4, girar: true, modo: 'tableros', numeros: true }
             : { ancho: 2440, alto: 1220, borde: 10, sep: 12, girar: true, modo: 'tableros', numeros: true };
}
// largos de los trozos de rastrel (cortados por huecos o por módulos), agrupados: «3 de 620 mm y 3 de 600 mm»
function trozosRastreles(k) {
  const L = []; R.rastreles.forEach(r => (r.tramos || []).forEach(([a, b]) => L.push(Math.round((b - a) * k))));
  return L;
}
function textoRastreles(k, cm) {
  const L = trozosRastreles(k); if (!L.length || (L.length === R.rastreles.length && L.every(v => Math.abs(v - L[0]) < 1))) return `${R.rastreles.length} de ${fmt(cm.rastrel)} mm`;
  const g = new Map(); L.forEach(v => g.set(v, (g.get(v) || 0) + 1));
  const t = [...g.entries()].sort((a, b) => b[0] - a[0]).map(([v, n]) => `${n} de ${fmt(v)} mm`);
  return (t.length > 1 ? t.slice(0, -1).join(', ') + ' y ' + t[t.length - 1] : t[0]) + ` (${L.length} trozos)`;
}
function fabActual() {
  const k = enMaqueta() ? 'fabMaq' : 'fab';
  return UI[k] || (UI[k] = fabDefecto(enMaqueta()));
}

// colocación por estantes (piezas por su rectángulo envolvente)
// con veta, las piezas marcadas no giran; cada grosor de tablero va en sus propios tableros
function colocarEnTableros(f) {
  const piezas = piezasFab().map(c => {
    const g = geoFab(c);
    let w = g.caja.w, h = g.caja.h, rot = false, fija = false;
    if (vetaOn()) { const v = vetaDe(c); if (v === 'y') { fija = true; rot = true; [w, h] = [h, w]; } else if (v === 'x') fija = true; }
    if (!fija && f.girar && h > w) { rot = true; [w, h] = [h, w]; }
    const W = f.ancho - 2 * f.borde, H = f.alto - 2 * f.borde;
    if (!fija && f.girar && (w > W || h > H) && h <= W && w <= H) { rot = !rot; [w, h] = [h, w]; }
    return { c, g, w, h, rot, e: grosorDe(c), cabe: w <= W + 1e-6 && h <= H + 1e-6 };
  });
  const grandes = piezas.filter(p => !p.cabe);
  const tableros = [];
  if (f.modo === 'fila') {
    let x = 0; const t = { piezas: [], ancho: 0, alto: 0, grosor: grosorFab() };
    piezas.sort((a, b) => a.c.i - b.c.i).forEach(p => { t.piezas.push({ ...p, x, y: 0 }); x += p.w + f.sep; t.alto = Math.max(t.alto, p.h); });
    t.ancho = Math.max(0, x - f.sep); tableros.push(t);
    return { tableros, grandes: [], uso: 0, grosores: [grosorFab()] };
  }
  const e0 = grosorFab(), grosores = [...new Set(piezas.map(p => p.e))].sort((a, b) => (a === e0 ? 0 : 1) - (b === e0 ? 0 : 1) || a - b);
  for (const eG of grosores) {
    const lista = piezas.filter(p => p.cabe && p.e === eG).sort((a, b) => b.h - a.h || b.w - a.w);
    const tabs = [];
    for (const p of lista) {
      let puesto = false;
      for (const t of tabs) {
        for (const e of t.estantes) if (p.h <= e.h + 1e-6 && e.x + p.w <= f.ancho - f.borde + 1e-6) { t.piezas.push({ ...p, x: e.x, y: e.y }); e.x += p.w + f.sep; puesto = true; break; }
        if (puesto) break;
        const yN = t.yLibre;
        if (yN + p.h <= f.alto - f.borde + 1e-6) {
          const e = { y: yN, h: p.h, x: f.borde }; t.estantes.push(e); t.yLibre = yN + p.h + f.sep;
          t.piezas.push({ ...p, x: e.x, y: e.y }); e.x += p.w + f.sep; puesto = true; break;
        }
      }
      if (!puesto) {
        const t = { piezas: [], estantes: [], yLibre: f.borde, ancho: f.ancho, alto: f.alto, grosor: eG };
        const e = { y: f.borde, h: p.h, x: f.borde }; t.estantes.push(e); t.yLibre = f.borde + p.h + f.sep;
        t.piezas.push({ ...p, x: e.x, y: e.y }); e.x += p.w + f.sep; tabs.push(t);
      }
    }
    tabs.forEach(t => tableros.push(t));
  }
  const areaP = piezas.reduce((s, p) => s + p.g.area, 0);
  return { tableros, grandes, uso: tableros.length ? areaP / (tableros.length * f.ancho * f.alto) : 0, grosores };
}
// pasa un punto de la costilla (ya a escala de fabricación) a coordenadas del tablero
function aTablero(pz, p) {
  const b = pz.g.caja; let x = p[0] - b.x0, y = p[1] - b.y0;
  if (pz.rot) [x, y] = [b.h - y, x];
  return [pz.x + x, pz.y + y];
}
const altoTexto = g => clamp(Math.min(g.caja.w, g.caja.h) * 0.08, 2.5, 12);

function abrirFabricar() {
  if (!R) return;
  const f = fabActual(), lista = enMaqueta() ? TABLEROS_MAQ : TABLEROS;
  const ops = lista.map(t => `<option value="${t.a}x${t.h}" ${t.a === f.ancho && t.h === f.alto ? 'selected' : ''}>${t.n}</option>`).join('');
  const maq = enMaqueta() ? `<div class="aviso-maq">Maqueta <b>1:${P.maqueta.escala}</b>: ${esPlano() ? 'piezas' : 'costillas'} a escala, tablero de ${fmt(P.maqueta.grosor, 1)} mm y ${P.tipo === 'costillas' ? `agujeros de Ø ${fmt(P.maqueta.diam + P.maqueta.holgura, 2)} mm` : `ranuras de ${fmt(P.maqueta.grosor + P.maqueta.holgura, 2)} mm`}. Para el mueble real, quita «Fabricar como maqueta» en el panel izquierdo.</div>` : '';
  modal('🪚 Fabricar: ' + (esPlano() ? 'piezas' : esApilado() ? 'capas' : P.tipo === 'pared' ? 'lamas' : 'costillas') + ((MATERIALES[P.costillas.material] || {}).espuma ? ' en planchas' : ' en tableros') + (enMaqueta() ? ' · maqueta 1:' + P.maqueta.escala : ''), `${maq}
    <div class="fab">
      <div class="opc">
        <label class="fila">Colocación <select id="fModo"><option value="tableros">En tableros</option><option value="fila">En fila (sin tablero)</option></select></label>
        <label class="fila">Tablero <select id="fTab">${ops}<option value="otro">Otro…</option></select></label>
        <label class="fila">Ancho (mm) <input type="number" id="fA" value="${f.ancho}" min="50" step="1"></label>
        <label class="fila">Alto (mm) <input type="number" id="fH" value="${f.alto}" min="50" step="1"></label>
        <label class="fila" title="Margen sin piezas en todo el borde del tablero">Margen al borde (mm) <input type="number" id="fB" value="${f.borde}" min="0" step="1"></label>
        <label class="fila" title="Espacio entre piezas: al menos el diámetro de la fresa más unos milímetros (en láser, 2 a 4 mm)">Separación entre piezas (mm) <input type="number" id="fS" value="${f.sep}" min="0" step="1"></label>
        <label class="fila chk"><input type="checkbox" id="fG" ${f.girar ? 'checked' : ''}> Permitir girar 90° (cuida la veta)</label>
        <label class="fila" title="Con veta, las piezas no se giran: su dirección marcada va a lo largo del tablero. Clic en una pieza de la vista para cambiarle la veta">Veta del tablero <select id="fVeta"><option value="no">Sin veta (da igual el giro)</option><option value="si">A lo largo (las piezas la siguen)</option></select></label>
        <label class="fila chk"><input type="checkbox" id="fN" ${f.numeros ? 'checked' : ''}> Grabar el número (o la letra) en cada pieza</label>
        <h4>CNC</h4>
        <label class="fila" title="${enMaqueta() ? 'En láser, 0 (sin hueso de perro)' : 'Diámetro de la fresa de corte'}">Ø de la fresa${enMaqueta() ? ' (maqueta)' : ''} (mm) <input type="number" id="fFresa" value="${fresaFab()}" min="0" step="0.5"></label>
        <label class="fila chk" title="Círculos en las esquinas interiores de ranuras y muescas, para que la pieza que entra llegue al fondo"><input type="checkbox" id="fHueso" ${P.cnc.hueso ? 'checked' : ''}> Hueso de perro en ranuras y muescas</label>
        <label class="fila chk" title="El contorno sale en rectas y arcos (G01, G02, G03) en vez de muchos tramos rectos"><input type="checkbox" id="fArcos" ${P.cnc.arcos ? 'checked' : ''}> Contornos con arcos</label>
        <label class="fila" title="Lo que se puede separar el arco de la curva original">Tolerancia de los arcos (mm) <input type="number" id="fTol" value="${P.cnc.tolArco}" min="0.005" max="1" step="0.01"></label>
        <div class="info" id="fInfo"></div>
        <p class="nota" style="margin-top:10px">El DXF lleva las capas <b>CORTE</b> (contornos, con las ranuras), <b>TALADROS</b> (agujeros de las varillas), <b>GRABADO</b> (números${esApilado() ? ' y el contorno de la capa de encima' : ''}) y <b>TABLERO</b> (borde del tablero); los taladros ciegos van en capas <b>CIEGO_…MM</b> con su profundidad y los taladros de canto de los herrajes, como una raya en la capa <b>CANTO</b> (se hacen a mano).</p>
        <p class="nota">Esta colocación usa el rectángulo de cada costilla. Para encajarlas por su forma real, usa <b>🧩 Anidador</b>.</p>
      </div>
      <div><canvas id="fPrev" width="900" height="520"></canvas></div>
    </div>`,
    [['⏱ Tiempo y presupuesto', () => dialogoPresupuesto()], ['🧪 Pieza de prueba', () => dialogoPrueba()], ['🧩 Anidador', () => { cerrarModal(); abrirAnidador(); }], ['⬇ CSV de cortes', () => exportarCSVCortes()], ['📄 SVG', () => exportarSVG()], ['📐 DXF', () => exportarDXF(), true]], true);
  const leer = () => {
    const t = $('#fTab').value;
    if (t !== 'otro') { const [a, h] = t.split('x').map(Number); $('#fA').value = a; $('#fH').value = h; }
    f.ancho = Math.max(50, +$('#fA').value); f.alto = Math.max(50, +$('#fH').value);
    f.borde = Math.max(0, +$('#fB').value); f.sep = Math.max(0, +$('#fS').value);
    f.girar = $('#fG').checked; f.numeros = $('#fN').checked; f.modo = $('#fModo').value;
    P.cnc.veta = $('#fVeta').value;
    const fr = Math.max(0, +$('#fFresa').value || 0); if (enMaqueta()) P.maqueta.fresa = fr; else P.cnc.fresa = fr;
    P.cnc.hueso = $('#fHueso').checked; P.cnc.arcos = $('#fArcos').checked; P.cnc.tolArco = clamp(+$('#fTol').value || 0.05, 0.005, 1);
    UI.sucio = true;
    previsualizarFab();
  };
  $('#fModo').value = f.modo; $('#fVeta').value = vetaOn() ? 'si' : 'no';
  if (!lista.some(t => t.a === f.ancho && t.h === f.alto)) $('#fTab').value = 'otro';
  ['#fTab', '#fB', '#fS', '#fG', '#fN', '#fModo', '#fVeta', '#fFresa', '#fHueso', '#fArcos', '#fTol'].forEach(s => $(s).onchange = leer);
  ['#fA', '#fH'].forEach(s => $(s).onchange = () => { $('#fTab').value = 'otro'; leer(); });
  previsualizarFab();
}
// dibuja los tableros con sus piezas en un lienzo (también para el plano)
function dibujarTableros(ctx, col, f, Wc, opciones = {}) {
  const n = col.tableros.length || 1;
  const tw = f.modo === 'fila' ? (col.tableros[0] ? col.tableros[0].ancho : 100) : f.ancho, th = f.modo === 'fila' ? (col.tableros[0] ? col.tableros[0].alto : 100) : f.alto;
  const porFila = f.modo === 'fila' ? 1 : (n > 1 ? 2 : 1), filas = Math.ceil(n / porFila), gap = 26;
  const sc = Math.min((Wc - (porFila + 1) * gap) / (porFila * tw), (opciones.altoMax || 330) / th);
  const Hc = filas * (th * sc + gap) + gap;
  if (opciones.soloAlto) return Hc;
  ctx.fillStyle = opciones.fondo || cssVar('--vista'); ctx.fillRect(0, 0, Wc, Hc);
  col.tableros.forEach((t, b) => {
    const ox = gap + (b % porFila) * (tw * sc + gap), oy = gap + Math.floor(b / porFila) * (th * sc + gap);
    const P2 = (x, y) => [ox + x * sc, oy + (th - y) * sc];
    if (f.modo !== 'fila') {
      ctx.fillStyle = '#efe2c9'; ctx.strokeStyle = '#a88b5c'; ctx.lineWidth = 1;
      ctx.fillRect(ox, oy, tw * sc, th * sc); ctx.strokeRect(ox + .5, oy + .5, tw * sc, th * sc);
      ctx.fillStyle = opciones.texto || cssVar('--suave'); ctx.font = '11px system-ui'; ctx.fillText(`Tablero ${b + 1}: ${t.piezas.length} piezas` + ((col.grosores || []).length > 1 ? ` · ${fmt(t.grosor, 1)} mm` : ''), ox, oy - 6);
    }
    t.piezas.forEach(pz => {
      ctx.beginPath();
      pz.g.poly.forEach((p, i) => { const [x, y] = P2(...aTablero(pz, p)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath();
      (pz.g.interiores || []).forEach(hh => { hh.forEach((p, i) => { const [x, y] = P2(...aTablero(pz, p)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); });
      ctx.fillStyle = 'rgba(168,116,63,.35)'; ctx.fill('evenodd'); ctx.strokeStyle = '#7a5226'; ctx.stroke();
      pz.g.agujeros.forEach(q => { const [x, y] = P2(...aTablero(pz, q)); ctx.beginPath(); ctx.arc(x, y, Math.max(1.2, q[2] * sc), 0, PI2); ctx.strokeStyle = '#c0392b'; ctx.stroke(); });
      if (f.numeros) {
        const [x, y] = P2(...aTablero(pz, pz.g.etiqueta));
        ctx.fillStyle = '#1f4f8a'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pz.c.etq, x, y);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      }
      if (opciones.veta) {
        // rayitas con la dirección de la veta de la pieza (en el tablero siempre salen a lo largo)
        const v = vetaDe(pz.c);
        if (v !== 'libre') {
          const et = pz.g.etiqueta, L2 = clamp(Math.min(pz.g.caja.w, pz.g.caja.h) * 0.3, 6, 36) / 2, [ux, uy] = v === 'y' ? [0, 1] : [1, 0];
          const [ax, ay] = P2(...aTablero(pz, [et[0] - L2 * ux, et[1] - L2 * uy])), [bx, by] = P2(...aTablero(pz, [et[0] + L2 * ux, et[1] + L2 * uy]));
          const dx = bx - ax, dy = by - ay, dL = Math.hypot(dx, dy) || 1, px = -dy / dL, py = dx / dL;
          ctx.strokeStyle = 'rgba(122, 82, 38, .5)'; ctx.lineWidth = 1;
          [-1, 0, 1].forEach(k => { const o = (f.numeros ? 9 : 0) + k * 3.5; ctx.beginPath(); ctx.moveTo(ax + px * o, ay + py * o); ctx.lineTo(bx + px * o, by + py * o); ctx.stroke(); });
        }
      }
      if (opciones.cajas) {
        const [x0, y0] = P2(pz.x, pz.y), [x1, y1] = P2(pz.x + pz.w, pz.y + pz.h);
        opciones.cajas.push({ x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), c: pz.c });
      }
    });
  });
  return Hc;
}
function previsualizarFab() {
  const f = fabActual(), col = colocarEnTableros(f), cv = $('#fPrev'), ctx = cv.getContext('2d');
  const d = window.devicePixelRatio || 1, Wc = cv.clientWidth || 900;
  const Hc = dibujarTableros(null, col, f, Wc, { soloAlto: true });
  cv.width = Wc * d; cv.height = Hc * d; cv.style.height = Hc + 'px'; ctx.setTransform(d, 0, 0, d, 0, 0);
  const cajas = [];
  dibujarTableros(ctx, col, f, Wc, { veta: vetaOn(), cajas });
  cv.onclick = ev => {
    if (!vetaOn()) return;
    const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
    const hit = cajas.find(b => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
    if (!hit) return;
    const v = vetaDe(hit.c); ponVeta(hit.c, v === 'x' ? 'y' : v === 'y' ? 'libre' : 'x');
    UI.sucio = true; previsualizarFab();
  };
  const info = [];
  const varios = (col.grosores || []).length > 1;
  if (f.modo === 'fila') info.push(`${piezasFab().length} piezas en fila: ${fmt(col.tableros[0] ? col.tableros[0].ancho : 0)} × ${fmt(col.tableros[0] ? col.tableros[0].alto : 0)} mm.`);
  else {
    const porG = varios ? ' (' + col.grosores.map(e => `${col.tableros.filter(t => t.grosor === e).length} de ${fmt(e, 1)} mm`).join(' y ') + ')' : '';
    info.push(`<b>${col.tableros.length}</b> tablero${col.tableros.length === 1 ? '' : 's'} de ${fmt(f.ancho)} × ${fmt(f.alto)} mm${porG} · aprovechamiento <b>${fmt(col.uso * 100)} %</b>.`);
    if (col.grandes.length) info.push(`<span style="color:var(--peligro)">No caben en el tablero: ${col.grandes.map(p => p.c.nombre).join(', ')}.</span>`);
  }
  if (vetaOn()) {
    const nY = piezasFab().filter(c => vetaDe(c) === 'y').length, nL = piezasFab().filter(c => vetaDe(c) === 'libre').length;
    info.push(`Las rayitas marcan la veta de cada pieza. Clic en una pieza para cambiarla: <b>↔ a lo ancho</b> → <b>↕ a lo alto</b>${nY ? ' (' + nY + ')' : ''} → <b>libre, puede girar</b>${nL ? ' (' + nL + ')' : ''}.`);
  }
  // CNC: huesos de perro, arcos y si la fresa cabe en las ranuras
  const ps = col.tableros.flatMap(t => t.piezas), nH = ps.reduce((a, p) => a + p.g.nHuesos, 0), mH = ps.reduce((a, p) => a + p.g.huesosMal, 0), nE = ps.reduce((a, p) => a + p.g.nEsq, 0);
  const fr = fresaFab(), anchoR = grosorFab() + holguraRanuraFab();
  if (nE) {
    if (conHueso()) info.push(`Hueso de perro de Ø ${fmt(fr, 1)} mm en ${nH} esquinas` + (mH ? ` <span style="color:var(--peligro)">(${mH} no caben: ranura demasiado estrecha para la fresa)</span>` : '') + '.');
    else info.push(`<span style="color:#b26b00">${nE} esquinas interiores en ranuras y muescas sin hueso de perro: con fresa quedarán redondeadas y no encajarán del todo.</span>`);
    if (fr && (P.tipo === 'reticula' || esPlano()) && fr > anchoR - 0.2) info.push(`<span style="color:var(--peligro)">La fresa de Ø ${fmt(fr, 1)} mm no cabe en las ranuras de ${fmt(anchoR, 2)} mm.</span>`);
  }
  if (P.cnc.arcos && ps.length) { const p0 = ps.find(q => !q.c.z) || ps[0], cc = contornoCNC(p0.g.poly); info.push(`Contornos con arcos: ${/^(list|larg|disc|tabl|m[oó]d|troz)/i.test(p0.c.nombre) ? 'el' : 'la'} ${esc(p0.c.nombre.toLowerCase())} pasa de ${p0.g.poly.length} puntos a ${cc.pts.length} tramos (${cc.b.filter(v => v).length} arcos).`); }
  info.push(esApilado() ? `${R.capas} capas de ${fmt(grosorFab(), 1)} mm · huecos de las llaves con ${fmt(apiladoP().holgura, 2)} mm de holgura${apiladoP().hilo ? ' · con entrada del hilo' : ''}${apiladoP().grabar ? ' · el contorno de la capa de encima, en GRABADO' : ''}.` : P.tipo === 'reticula' || esPlano() ? `Ranuras${esPlano() ? ' y cajas' : ''} de ${fmt(grosorFab() + holguraRanuraFab(), 2)} mm · grosor del tablero ${fmt(grosorFab(), 1)} mm.` : `Agujeros: Ø ${fmt(2 * radioFab(), 2)} mm · grosor del tablero ${fmt(grosorFab(), 1)} mm.`);
  $('#fInfo').innerHTML = info.join('<br>');
}

// ---------- DXF (R12, el formato que abre cualquier programa) ----------
function dxf() {
  const f = fabActual(), col = colocarEnTableros(f), out = [];
  const g = (c, v) => out.push(String(c), String(v));
  const n = v => (Math.round(v * 1000) / 1000).toString();
  g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$ACADVER'); g(1, 'AC1009'); g(9, '$INSUNITS'); g(70, 4); g(9, '$MEASUREMENT'); g(70, 1); g(0, 'ENDSEC');
  const capaCiego = p => 'CIEGO_' + String(Math.round(p * 10) / 10).replace('.', '_') + 'MM';
  const capaA = a => (a[4] ? 'OTRA_CARA_' : '') + capaCiego(a[3]);
  const ciegos = [...new Set(col.tableros.flatMap(t => t.piezas.flatMap(pz => pz.g.agujeros.filter(a => a[3]).map(capaA))))], hayCanto = col.tableros.some(t => t.piezas.some(pz => (pz.g.cantos || []).length));
  g(0, 'SECTION'); g(2, 'TABLES'); g(0, 'TABLE'); g(2, 'LAYER'); g(70, 4 + ciegos.length + (hayCanto ? 1 : 0));
  [['CORTE', 7], ['TALADROS', 1], ['GRABADO', 5], ['TABLERO', 8], ...ciegos.map(c => [c, 3]), ...(hayCanto ? [['CANTO', 6]] : [])].forEach(([nom, c]) => { g(0, 'LAYER'); g(2, nom); g(70, 0); g(62, c); g(6, 'CONTINUOUS'); });
  g(0, 'ENDTAB'); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'ENTITIES');
  const poli = (capa, pts, bs) => {
    g(0, 'POLYLINE'); g(8, capa); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, 1);
    pts.forEach((p, i) => { g(0, 'VERTEX'); g(8, capa); g(10, n(p[0])); g(20, n(p[1])); g(30, 0); if (bs && bs[i]) g(42, (Math.round(bs[i] * 1e6) / 1e6).toString()); });
    g(0, 'SEQEND'); g(8, capa);
  };
  col.tableros.forEach((t, b) => {
    const ox = b * ((f.modo === 'fila' ? t.ancho : f.ancho) + 200);
    if (f.modo !== 'fila') {
      poli('TABLERO', [[ox, 0], [ox + f.ancho, 0], [ox + f.ancho, f.alto], [ox, f.alto]]);
      if ((col.grosores || []).length > 1) { g(0, 'TEXT'); g(8, 'TABLERO'); g(10, n(ox)); g(20, n(f.alto + 10)); g(30, 0); g(40, 20); g(1, 'Tablero ' + (b + 1) + ' - grosor ' + (Math.round(t.grosor * 10) / 10) + ' mm'); }
    }
    t.piezas.forEach(pz => {
      const cc = contornoCNC(pz.g.poly);
      // primero los huecos de dentro (así la pieza no se suelta antes de tiempo) y luego el contorno
      (pz.g.interiores || []).forEach(hh => { const ci = contornoCNC(hh); poli('CORTE', ci.pts.map(p => { const q = aTablero(pz, p); return [ox + q[0], q[1]]; }), ci.b); });
      poli('CORTE', cc.pts.map(p => { const q = aTablero(pz, p); return [ox + q[0], q[1]]; }), cc.b);
      (pz.g.cantos || []).forEach(m => { const a = aTablero(pz, m.a), b = aTablero(pz, m.b); g(0, 'LINE'); g(8, 'CANTO'); g(10, n(ox + a[0])); g(20, n(a[1])); g(30, 0); g(11, n(ox + b[0])); g(21, n(b[1])); g(31, 0); });
      pz.g.agujeros.forEach(a => { const q = aTablero(pz, a); g(0, 'CIRCLE'); g(8, a[3] ? capaA(a) : 'TALADROS'); g(10, n(ox + q[0])); g(20, n(q[1])); g(30, 0); g(40, n(a[2])); });
      (pz.g.marcas || []).forEach(l => { g(0, 'POLYLINE'); g(8, 'GRABADO'); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, 0); l.forEach(p => { const q = aTablero(pz, p); g(0, 'VERTEX'); g(8, 'GRABADO'); g(10, n(ox + q[0])); g(20, n(q[1])); g(30, 0); }); g(0, 'SEQEND'); g(8, 'GRABADO'); });
      if (f.numeros) {
        const q = aTablero(pz, pz.g.etiqueta), h = altoTexto(pz.g);
        g(0, 'TEXT'); g(8, 'GRABADO'); g(10, n(ox + q[0])); g(20, n(q[1])); g(30, 0); g(40, n(h)); g(1, pz.c.etq); g(72, 1); g(11, n(ox + q[0])); g(21, n(q[1] - h / 2)); g(31, 0);
      }
    });
  });
  g(0, 'ENDSEC'); g(0, 'EOF');
  return out.join('\r\n') + '\r\n';
}
const sufijoFab = () => enMaqueta() ? '_maqueta_1-' + P.maqueta.escala : '';
function exportarDXF() { descargar(nombreArchivo(P.nombre) + (esApilado() ? '_capas' : '_costillas') + sufijoFab() + '.dxf', dxf(), 'application/dxf'); aviso('DXF guardado'); }

function svg() {
  const f = fabActual(), col = colocarEnTableros(f);
  let W = 0, H = 0; const partes = [];
  col.tableros.forEach(t => {
    const tw = f.modo === 'fila' ? t.ancho : f.ancho, th = f.modo === 'fila' ? t.alto : f.alto, ox = W;
    H = Math.max(H, th);
    const Y = y => th - y, n = v => Math.round(v * 100) / 100;
    if (f.modo !== 'fila') {
      partes.push(`<rect x="${ox}" y="0" width="${tw}" height="${th}" fill="none" stroke="#999" stroke-width="0.5"/>`);
      if ((col.grosores || []).length > 1) partes.push(`<text x="${ox + 2}" y="12" font-family="Arial" font-size="10" fill="#999">grosor ${Math.round(t.grosor * 10) / 10} mm</text>`);
    }
    t.piezas.forEach(pz => {
      let d = '';
      [pz.g.poly, ...(pz.g.interiores || [])].forEach(pol => {
        const cc = contornoCNC(pol), qs = cc.pts.map(p => aTablero(pz, p));
        d += (d ? ' ' : '') + 'M' + n(ox + qs[0][0]) + ' ' + n(Y(qs[0][1]));
        qs.forEach((q, i) => {
          const r2 = qs[(i + 1) % qs.length], bu = cc.b[i];
          if (!bu) { if (i + 1 < qs.length) d += ' L' + n(ox + r2[0]) + ' ' + n(Y(r2[1])); return; }
          const cu = Math.hypot(r2[0] - q[0], r2[1] - q[1]), Rr = cu * (1 + bu * bu) / (4 * Math.abs(bu));
          d += ` A${n(Rr)} ${n(Rr)} 0 ${Math.abs(bu) > 1 ? 1 : 0} ${bu > 0 ? 0 : 1} ${n(ox + r2[0])} ${n(Y(r2[1]))}`;
        });
        d += ' Z';
      });
      partes.push(`<path d="${d}" fill="none" stroke="#000" stroke-width="0.2"/>`);
      (pz.g.marcas || []).forEach(l => partes.push(`<polyline points="${l.map(p => { const q = aTablero(pz, p); return n(ox + q[0]) + ',' + n(Y(q[1])); }).join(' ')}" fill="none" stroke="#00f" stroke-width="0.2"/>`));
      pz.g.agujeros.forEach(a => { const q = aTablero(pz, a); partes.push(`<circle cx="${n(ox + q[0])}" cy="${n(Y(q[1]))}" r="${n(a[2])}" fill="none" stroke="#d00" stroke-width="0.2"/>`); });
      if (f.numeros) { const q = aTablero(pz, pz.g.etiqueta); partes.push(`<text x="${n(ox + q[0])}" y="${n(Y(q[1]))}" font-family="Arial" font-size="${n(altoTexto(pz.g))}" text-anchor="middle" dominant-baseline="middle" fill="#00f">${pz.c.etq}</text>`); }
    });
    W += tw + 200;
  });
  W = Math.max(1, W - 200);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">\n<!-- ${esc(P.nombre)} — Made-rebanadas (${textoEscala()}) -->\n${partes.join('\n')}\n</svg>\n`;
}
function exportarSVG() { descargar(nombreArchivo(P.nombre) + '_costillas' + sufijoFab() + '.svg', svg(), 'image/svg+xml'); aviso('SVG guardado'); }

// ---------- despiece y lista de compra ----------
function calcularCompraFab() { // material con las medidas de fabricación (maqueta o real)
  const V = P.varillas, k = escalaFab(), f = fabActual(), col = colocarEnTableros(f), eF = grosorFab();
  const usadas = P.tipo === 'costillas' ? R.varillas.filter(v => v.usada) : [];
  const sobra = enMaqueta() ? Math.max(2, V.sobra * k) : V.tipo === 'tubo' ? 0 : V.sobra, seps = [];   // el tubo va enrasado con las tapas
  const varillas = usadas.map(v => {
    if (conSeparadores()) v.dists.forEach((d, i) => { const L = d * k - eF; if (L > 0.5 && v.cabe[v.a + i] && v.cabe[v.a + i + 1]) seps.push(L); });
    return { k: v.k, largo: v.dists.reduce((a, d) => a + d, 0) * k + eF + 2 * sobra };
  });
  const sepF = (P.tipo === 'radial' ? 0 : R.sep * k);
  return {
    area: piezasFab().reduce((s, c) => s + Math.abs(c.area) * k * k, 0), sep: sepF, hueco: sepF - eF,
    varillas, nSep: seps.length, seps, sepMin: seps.length ? Math.min(...seps) : 0, sepMax: seps.length ? Math.max(...seps) : 0,
    nTuercas: V.tipo === 'madera' || enMaqueta() ? 0 : usadas.length * 2,
    tubo: P.tipo === 'radial' && R.tuboV ? (R.tuboV[1] - R.tuboV[0] + 40) * k : 0,
    rastrel: P.tipo === 'pared' && R.rastreles.length ? (R.costillas[R.n - 1].x - R.costillas[0].x + grosor() + 60) * k : 0,
    tablero: [f.ancho, f.alto], nTableros: col.tableros.length, colocacion: col,
  };
}
function listaCompra() {
  const cm = calcularCompraFab(), V = P.varillas, tv = VARILLA_TIPOS[V.tipo], L = [], maq = enMaqueta(), k = escalaFab();
  const tablero = maq ? `Tablero de maqueta (DM, contrachapado…) de ${fmt(P.maqueta.grosor, 1)} mm` : `${MATERIALES[P.costillas.material].nombre}, ${fmt(grosor(), 1)} mm`;
  const col = cm.colocacion, gs = col.grosores || [];
  if (gs.length > 1) {   // los muebles de los huecos con otro grosor llevan su tablero aparte
    gs.forEach(e => {
      const nT = col.tableros.filter(t => t.grosor === e).length, propio = Math.abs(e - grosor()) > 0.01;
      L.push([`${MATERIALES[P.costillas.material].nombre}, ${fmt(e, 1)} mm${propio ? ' (muebles de los huecos)' : ''}`,
        `${nT} tablero${nT === 1 ? '' : 's'} de ${fmt(cm.tablero[0])} × ${fmt(cm.tablero[1])} mm`]);
    });
    L.push(['Superficie de las piezas', `${fmt(cm.area / 1e6, 2)} m² en total`]);
  } else L.push([tablero, `${cm.nTableros} ${(MATERIALES[P.costillas.material] || {}).espuma ? 'plancha' : 'tablero'}${cm.nTableros === 1 ? '' : 's'} de ${fmt(cm.tablero[0])} × ${fmt(cm.tablero[1])} mm (${maq ? fmt(cm.area / 100, 0) + ' cm²' : fmt(cm.area / 1e6, 2) + ' m²'} de piezas)`]);
  if (esApilado()) {
    const A = apiladoP(), esp = !!(MATERIALES[P.costillas.material] || {}).espuma;
    L.push(['Piezas', `${R.n} en ${R.capas} capas de ${fmt(grosorFab(), 1)} mm (numeradas desde abajo)`]);
    (R.llaves || []).filter(l => l.k0 >= 0).forEach(l => L.push([`Llave L${l.n}: listón ${listonLlave(l)}`, `${fmt(l.largo)} mm${esp ? ', del mismo porex' : ', de pino o haya'}`]));
    L.push(esp ? ['Cola sin disolventes (cola blanca o para poliestireno)', 'los disolventes deshacen el porex'] : ['Cola blanca', 'capa fina; peso encima al secar']);
    L.push(esp ? ['Lija gruesa o escofina, masilla, imprimación y pintura al agua', 'para el acabado'] : ['Lija fina', 'o deja los escalones a la vista']);
    return L;
  }
  if (esPlano()) {
    const nSo = R.uniones.filter(u => u.tipo === 'solape').length;
    L.push(['Piezas', `${R.costillas.filter(c => c.ok).length}, con ${R.uniones.filter(u => u.tipo === 'media').length} uniones a media madera, ${R.uniones.filter(u => u.tipo === 'caja').length} espigas en caja pasante` + (nSo ? `, ${nSo} solapes` : '') + (R.uniones.some(u => u.tipo === 'dentada') ? ` y ${R.uniones.filter(u => u.tipo === 'dentada').length} uniones dentadas` : '')]);
    L.push(['Ranuras y cajas', `${fmt(grosorFab() + holguraRanuraFab(), 2)} mm de ancho`]);
    const nF = R.uniones.reduce((s, u) => s + (u.puntos || []).length, 0), So = solapeP(), lt = largoTaco(grosorFab());
    if (nF && So.tipo === 'tornillos') L.push([`Tornillos para madera Ø ${fmt(So.diam, 1)} mm, de unos ${fmt(Math.round(grosorFab() * 1.7))} mm (cabeza avellanada)`, String(nF)]);
    else if (nF) { L.push([`Tacos de madera Ø ${fmt(So.diam, 1)} × ${fmt(lt.largo)} mm (taladros ciegos de ${fmt(lt.prof)} mm)`, String(nF)]); L.push(['Cola blanca', 'para los tacos y los solapes']); }
    const nh = herrajesTotales(), Dh = datosHerraje(planoP().herraje, grosorFab());
    if (nh.barril) L.push([`Perno M6 × ${fmt(Dh.L)} mm (cabeza Allen plana) y tuerca de barril M6 Ø 10 × ${fmt(Dh.lb)} mm`, `${nh.barril} juegos`]);
    if (nh.tubillones) L.push([`Tubillón (espiga de madera estriada) Ø 8 × ${datosTubillon(grosorFab()).largo} mm`, `${nh.tubillones}`]);
    if (nh.excentrica) L.push(['Excéntrica Ø 15 (tipo minifix) con su perno', `${nh.excentrica} juegos`]);
    if (R.costillas.some(c => c.cuna)) L.push(['Cuñas', `${R.costillas.filter(c => c.cuna).length}, del mismo tablero (van en el corte)`]);
    if (!nh.barril && !nh.excentrica) L.push(['Herrajes', nF && So.tipo === 'tornillos' ? 'solo los tornillos de los solapes' : 'ninguno (cola en las uniones, si se quiere fijo)']);
    else L.push(['Herramientas', nh.excentrica ? 'broca de Ø 8 y guía para el canto; destornillador' : 'broca de Ø 7 y guía para el canto; llave Allen']);
    return L;
  }
  if (P.tipo === 'reticula') {
    L.push(['Piezas', `${R.costillas.filter(c => c.ok).length} costillas y ${R.largueros.filter(z => z.ok).length} largueros, con ${R.cruces.length} cruces`]);
    L.push(['Ranuras a media madera', `${fmt(grosorFab() + holguraRanuraFab(), 2)} mm de ancho`]);
    L.push(['Herrajes', 'ninguno (cola en los cruces, si se quiere fijo)']);
    return L;
  }
  if (P.tipo === 'radial') {
    L.push([`Tubo central Ø ${fmt(P.radial.tubo * k, 1)} mm (${maq ? 'pajita, varilla o tubo' : 'acero, aluminio, latón o madera'})`, fmt(cm.tubo) + ' mm']);
    if (R.discos.length) L.push([`Discos de unión (salen del mismo tablero)`, `${R.discos.length} de Ø ${fmt(2 * R.discos[0].rD * k)} mm`]);
    L.push(['Cola', 'para fijar los discos al tubo y las costillas a los discos']);
    if (!maq) L.push(['Si es lámpara', 'portalámparas, cable, florón y bombilla LED (que no caliente)']);
    return L;
  }
  if (P.tipo === 'pared') {
    const Pa = P.pared;
    if (montajeRanurado()) {
      const nL = (R.listones || []).length, largo = (R.listones || []).reduce((s, l) => s + (l.b0 - l.a0), 0) * k;
      L.push([`Listones ranurados (salen del mismo tablero, ${fmt(grosorFab(), 1)} mm)`, nL ? `${nL} piezas, ${fmt(largo / 1000, 2)} m en total` : 'no caben']);
      if (!maq) { L.push(['Tacos y tornillos para la pared', `${(R.listones || []).reduce((s, l) => s + Math.max(2, Math.ceil((l.b0 - l.a0) / 400)), 0)} (uno cada 40 cm de listón)`]); L.push(['Cola (opcional)', 'una gota en cada espiga si las lamas no van a desmontarse']); }
      return L;
    }
    if (R.rastreles.length) L.push([`Rastrel (listón) de ${fmt(Pa.alto * k, 1)} × ${fmt(Pa.grueso * k, 1)} mm`, textoRastreles(k, cm)]);
    else L.push(['Tablero trasero (o escuadras)', `${fmt(cm.rastrel || P.largo * k)} × ${fmt((G.alto || 0) * k)} mm`]);
    if (!maq) { L.push(['Tacos y tornillos para la pared', `${R.rastreles.length * Math.max(2, Math.ceil(cm.rastrel / 500))} (uno cada 50 cm de rastrel)`]); L.push(['Tornillos o cola para las lamas', `${R.n * Math.max(1, R.rastreles.length)} (uno en cada cruce con un rastrel)`]); }
    return L;
  }
  const curva = disposicion() === 'curva';
  cm.varillas.forEach(v => L.push([maq ? `Varilla de Ø ${fmt(P.maqueta.diam, 1)} mm${curva ? ' (que se pueda curvar: alambre)' : ' (bambú, madera o alambre)'} — varilla ${v.k + 1}` : `${tv.nombre} ${V.tipo === 'roscada' ? 'M' : 'Ø '}${V.diam}${curva ? ' (curvada)' : ''} — varilla ${v.k + 1}`, fmt(v.largo) + ' mm']));
  if (cm.nSep) {
    const txt = Math.abs(cm.sepMax - cm.sepMin) < 0.2 ? `${cm.nSep} piezas de ${fmt(cm.sepMin, 1)} mm (${fmt(cm.seps.reduce((a, b) => a + b, 0))} mm en total)` : `${cm.nSep} piezas de ${fmt(cm.sepMin, 1)} a ${fmt(cm.sepMax, 1)} mm (cada largo en el plano; ${fmt(cm.seps.reduce((a, b) => a + b, 0))} mm en total)`;
    L.push([maq ? 'Separadores (tubito, pajita o arandela de cartón)' : `${tv.sep} Ø ${V.sepD} mm (agujero interior > ${V.diam} mm)`, txt]);
  }
  if (cm.nTuercas) L.push(V.tipo === 'tubo' ? [`Tapas roscadas para tubo Ø ${V.diam} (embellecedor + tornillo)`, `${cm.nTuercas}`] : [`Tuercas M${V.diam} (mejor ciegas) y arandelas`, `${cm.nTuercas} + ${cm.nTuercas}`]);
  L.push([maq ? 'Agujeros' : 'Broca para los agujeros', `Ø ${fmt(2 * radioFab(), maq ? 2 : 1)} mm`]);
  return L;
}
function filasDespiece() {
  const mat = enMaqueta() ? `Maqueta ${fmt(P.maqueta.grosor, 1)} mm` : MATERIALES[P.costillas.material].nombre;
  return piezasFab().map(c => {
    const g = geoFab(c), rad = P.tipo === 'radial' && !c.disco;
    return { n: c.etq, nombre: c.nombre, x: (c.disco || c.liston ? c.v : c.z ? c.u : c.x) * (rad ? 1 : escalaFab()), eje: c.plano ? PLANOS[c.plano].normal : c.disco || c.liston ? 'altura' : c.z ? 'z' : rad ? 'ángulo' : 'x',
      ranuras: c.ranuras.length + (c.disco ? R.n : 0) + (c.liston ? c.ranurasX.length : 0), w: g.caja.w, h: g.caja.h, e: grosorDe(c), area: g.area, ag: g.agujeros.length, dA: g.agujeros.length ? fmt(2 * g.agujeros[0][2], 2) : '', mat };
  });
}
function abrirDespiece() {
  if (!R) return;
  const F = filasDespiece(), L = listaCompra();
  modal('📋 Despiece y lista de compra' + (enMaqueta() ? ' · maqueta 1:' + P.maqueta.escala : ''), `
    <h4>${esPlano() ? 'Piezas' : P.tipo === 'pared' ? 'Lamas' : 'Costillas'}</h4>
    <div style="max-height:46vh;overflow:auto"><table class="tabla"><tr><th class="n">Pieza</th><th class="n">Posición</th><th class="n">Ancho</th><th class="n">Alto</th><th class="n">Grosor</th><th class="n">Superficie</th><th class="n">Agujeros / ranuras</th></tr>
    ${F.map(f => `<tr><td class="n">${esc(f.nombre)}</td><td class="n">${f.eje} = ${f.eje === 'ángulo' ? fmt(f.x, 1) + '°' : fmt(f.x) + ' mm'}</td><td class="n">${fmt(f.w, enMaqueta() ? 1 : 0)}</td><td class="n">${fmt(f.h, enMaqueta() ? 1 : 0)}</td><td class="n">${fmt(f.e, 1)}</td><td class="n">${fmt(f.area / 100)} cm²</td><td class="n">${f.ranuras ? f.ranuras + ' ranuras' : f.ag + ' × Ø' + f.dA}</td></tr>`).join('')}
    </table></div>
    <h4>Lista de compra</h4>
    <table class="tabla">${L.map(l => `<tr><td>${esc(l[0])}</td><td class="n">${esc(l[1])}</td></tr>`).join('')}</table>`,
    [['⬇ CSV de cortes', () => exportarCSVCortes()], ['⬇ Despiece (CSV)', () => exportarCSV(), true]], true);
}
const csvQ = v => '"' + String(v).replace(/"/g, '""') + '"';
const csvN = (v, d = 1) => fmt(v, d).replace(/\./g, '');
function exportarCSV() {
  const filas = [['Pieza', 'Eje', 'Posición (mm)', 'Ancho (mm)', 'Alto (mm)', 'Grosor (mm)', 'Superficie (cm²)', 'Agujeros', 'Ø agujero (mm)', 'Ranuras', 'Material'].map(csvQ).join(';')];
  filasDespiece().forEach(f => filas.push([csvQ(f.nombre), f.eje, csvN(f.x), csvN(f.w), csvN(f.h), csvN(f.e), csvN(f.area / 100, 0), f.ag, f.dA, f.ranuras, csvQ(f.mat)].join(';')));
  filas.push('', csvQ('Lista de compra (' + textoEscala() + ')'));
  listaCompra().forEach(l => filas.push(csvQ(l[0]) + ';' + csvQ(l[1])));
  descargar(nombreArchivo(P.nombre) + '_despiece' + sufijoFab() + '.csv', '﻿' + filas.join('\r\n'), 'text/csv');
}
// lista de cortes con el formato de despiece del Anidador (nombre; largo; ancho; cantidad; veta…):
// cada costilla con su rectángulo envolvente, para abrirla en el Anidador o en una hoja de cálculo
function exportarCSVCortes() {
  const filas = ['nombre;largo;ancho;cantidad;veta;canto largo;canto ancho;tipo de canto'];
  piezasFab().forEach(c => {
    const g = geoFab(c); let w = g.caja.w, h = g.caja.h, v = 'no';
    if (vetaOn()) { const vd = vetaDe(c); if (vd !== 'libre') v = 'si'; if (vd === 'y') [w, h] = [h, w]; }
    filas.push([c.nombre, csvN(w, 1), csvN(h, 1), 1, v, 0, 0, ''].join(';'));
  });
  descargar(nombreArchivo(P.nombre) + '_cortes' + sufijoFab() + '.csv', '﻿' + filas.join('\r\n') + '\r\n', 'text/csv');
  aviso('CSV de cortes guardado');
}
