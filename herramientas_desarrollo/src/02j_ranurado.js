/* ===================== PARED: LISTONES RANURADOS (en lugar de rastreles) =====================
   Otra forma de montar un panel de lamas: contra la pared van unos listones planos, cortados con la CNC del
   mismo tablero que las lamas, con una ranura rectangular (con hueso de perro) por cada lama. Abajo, un listón
   ancho que hace de base; arriba, uno estrecho; y si se quiere, alguno en medio.
   Cada lama se apoya de canto sobre la cara de los listones y lleva detrás unas espigas (salientes) que entran
   en las ranuras: el listón ocupa el grosor del tablero detrás de la lama, así que la lama pierde ese grosor
   por detrás (el fondo total del panel no cambia) y solo llega a la pared por las espigas.
   - Las espigas: tan largas como el grosor del listón y del alto que se pida; la ranura es la espiga más la holgura.
   - En las esquinas de la espiga (donde nace de la lama) y en las de la ranura va el hueso de perro de la fresa.
   - Los listones se cortan donde los corta un hueco, entre módulos y, si son más largos que el tablero, entre
     dos lamas (tramos «a», «b»…). */
const RANURADO_DEF = { anchoInf: 150, anchoSup: 60, intermedios: 0, anchoInt: 60, espiga: 40, margenInf: 0, margenSup: 0, holgura: 0.3, largoMax: 2400, vuelo: 30 };
function ranuradoP() {
  const Pa = P.pared; if (!Pa.ranurado) Pa.ranurado = {};
  Object.keys(RANURADO_DEF).forEach(k => { if (Pa.ranurado[k] === undefined) Pa.ranurado[k] = RANURADO_DEF[k]; });
  return Pa.ranurado;
}
const montajeRanurado = () => !!P && P.tipo === 'pared' && !!P.pared && P.pared.montaje === 'ranurado';
const LETRAS_TRAMO = 'abcdefghijklmnopqrstuvwxyz';

// alturas de los listones y alto de sus espigas (en el eje v de las lamas); null si no caben
function alturasListones(vA, vB) {
  const Rn = ranuradoP(), esp = a => clamp(Rn.espiga, 8, Math.max(8, a - 16));
  const aI = Math.max(20, Rn.anchoInf), aS = Math.max(20, Rn.anchoSup), aM = Math.max(20, Rn.anchoInt);
  const inf = vA + Math.max(0, Rn.margenInf), sup = vB - Math.max(0, Rn.margenSup);
  const L = [{ pos: 'inferior', a: aI, v: inf + aI / 2 }];
  const n = clamp(Math.round(Rn.intermedios || 0), 0, 8), z0 = inf + aI, z1 = sup - aS;
  for (let j = 0; j < n; j++) L.push({ pos: 'intermedio', a: aM, v: z0 + (j + 1) * (z1 - z0) / (n + 1) });
  L.push({ pos: 'superior', a: aS, v: sup - aS / 2 });
  L.sort((p, q) => p.v - q.v);
  for (let j = 1; j < L.length; j++) if (L[j].v - L[j].a / 2 < L[j - 1].v + L[j - 1].a / 2 + 10) return null;
  if (L[0].v - L[0].a / 2 < vA - 0.01 || L[L.length - 1].v + L[L.length - 1].a / 2 > vB + 0.01) return null;
  L.forEach((l, j) => { l.j = j; l.hE = esp(l.a); });
  return L;
}

// las lamas pierden por detrás el grosor del listón y ganan una espiga por listón
function paredRanurado(res) {
  const e = grosor(), cs = res.costillas.filter(c => c.ok);
  res.listonesV = []; res.listonesMal = []; res.lamasFinas = []; res.listones = []; res.listonesSinClipper = !window.ClipperLib;
  if (!cs.length || !window.ClipperLib) return;
  // borde de abajo y de arriba de cada lama (por detrás): el común a todas o, con contorno curvo, el de cada una
  const intervalo = c => { const ints = intervalosV(c.poly, c.caja.x0 + 0.5); return ints.length ? ints.reduce((m, J) => J[1] - J[0] > m[1] - m[0] ? J : m) : null; };
  const curvo = contornoActivo(), bordes = new Map();
  if (curvo) cs.forEach(c => { const I = intervalo(c); if (I) bordes.set(c.i, I); });
  else {
    let vA = -Infinity, vB = Infinity;
    cs.forEach(c => { const I = intervalo(c); if (!I) return; vA = Math.max(vA, I[0]); vB = Math.min(vB, I[1]); });
    if (!(vB - vA > 60)) return;
    cs.forEach(c => bordes.set(c.i, [vA, vB]));
  }
  // la altura de cada listón en cada lama (sin contorno, la misma en todas)
  let T = null;
  cs.forEach(c => { const I = bordes.get(c.i), L = I && alturasListones(I[0], I[1]); if (!L) { c.vL = null; return; } c.vL = L.map(l => l.v); if (!T) T = L; });
  if (!T) return;
  const conV = cs.filter(c => c.vL);
  T.forEach((l, j) => { const vs = conV.map(c => c.vL[j]); l.vmin = Math.min(...vs); l.vmax = Math.max(...vs); l.v = vs.reduce((a, b) => a + b, 0) / vs.length; l.curvo = curvo && l.vmax - l.vmin > 0.5; });
  res.listonesV = T; const L = T;
  cs.forEach(c => {
    const b = c.caja, x0 = b.x0;
    if (!c.vL) { res.listonesMal.push(c.i); return; }
    const V = c.vL;
    if (b.w < e + 15) res.lamasFinas.push(c.i);
    const cuerpo = [[x0 + e, b.y0 - 10], [b.x1 + 10, b.y0 - 10], [b.x1 + 10, b.y1 + 10], [x0 + e, b.y1 + 10]];
    const espigas = L.map((l, j) => [[x0 - 1, V[j] - l.hE / 2], [x0 + e + 0.5, V[j] - l.hE / 2], [x0 + e + 0.5, V[j] + l.hE / 2], [x0 - 1, V[j] + l.hE / 2]]);
    const trozos = [cuerpo, ...espigas].flatMap(r => booleana(c.base, [r], 'interseccion').map(q => q.poly));
    const U = booleana(trozos, [], 'union');
    if (!U.length) { res.listonesMal.push(c.i); return; }
    if (U.length > 1) res.lamasFinas.push(c.i);
    const poly = U[0].poly;
    // ¿sale entera cada espiga? (llega a la pared en todo su alto)
    L.forEach((l, j) => { const I = intervalosV(poly, x0 + 0.3).find(J => J[0] <= V[j] - l.hE / 2 + 0.5 && J[1] >= V[j] + l.hE / 2 - 0.5); if (!I) res.listonesMal.push(c.i); });
    // esquinas interiores donde la espiga nace de la lama (hueso de perro)
    const esq = [];
    L.forEach((l, j) => [V[j] - l.hE / 2, V[j] + l.hE / 2].forEach(v => { const p = poly.find(q => Math.abs(q[0] - (x0 + e)) < 0.02 && Math.abs(q[1] - v) < 0.02); if (p) esq.push(p); }));
    poly.esq = esq;
    c.base = c.poly = poly; c.caja = cajaDe(poly); c.area = areaFirmada(poly); c.espigas = L.length;
  });
  res.listonesMal = [...new Set(res.listonesMal)]; res.lamasFinas = [...new Set(res.lamasFinas)];
}

// las piezas de los listones (después de los huecos y los módulos)
function construirListones(res) {
  const Rn = ranuradoP(), e = grosor(), cs = res.costillas.filter(c => c.ok && !res.listonesMal.includes(c.i));
  res.listones = []; res.listonesPartidos = 0;
  if (!res.listonesV.length || !cs.length) return;
  const xs = cs.map(c => c.x).sort((p, q) => p - q), vuelo = Math.max(0, Rn.vuelo);
  const xA = Math.min(...res.costillas.filter(c => c.ok).map(c => c.x)) - e / 2 - vuelo, xB = Math.max(...res.costillas.filter(c => c.ok).map(c => c.x)) + e / 2 + vuelo;
  // tramos: los que dejan los huecos y los módulos (como los rastreles)
  const Ls = res.listonesV.map(l => ({ j: l.j, v: l.v, tramos: usaHuecos() ? tramosRastrel((l.vmin + l.vmax) / 2, l.vmax - l.vmin + l.a, xA, xB) : [[xA, xB]] }));
  const rast = res.rastreles; res.rastreles = Ls; cortarRastrelesModulos(res); res.rastreles = rast;
  // y los que son más largos que el tablero, entre dos lamas
  const LM = Math.max(300, Rn.largoMax || 2400);
  const partir = ([p, q]) => {
    const out = []; let ini = p;
    while (q - ini > LM) {
      let corte = null;
      for (let k = 0; k < xs.length - 1; k++) { const m = (xs[k] + xs[k + 1]) / 2; if (m > ini + 50 && m - 1.5 <= ini + LM && xs[k + 1] - xs[k] > e + 4) corte = m; }
      if (corte == null) break;
      out.push([ini, corte - 1.5]); ini = corte + 1.5;
    }
    out.push([ini, q]); return out;
  };
  Ls.forEach(ll => {
    const l = res.listonesV[ll.j], hS = l.hE + Math.max(0, Rn.holgura);
    // altura del centro del listón en x: la de cada lama y, entre ellas, en línea recta (fuera, la de la lama del extremo)
    const P0 = cs.filter(c => c.vL).map(c => [c.x, c.vL[l.j]]).sort((p, q) => p[0] - q[0]);
    const vAt = x => { if (!P0.length) return l.v; if (x <= P0[0][0]) return P0[0][1]; for (let k = 1; k < P0.length; k++) if (x <= P0[k][0]) { const [xa, va] = P0[k - 1], [xb, vb] = P0[k]; return va + (vb - va) * (x - xa) / (xb - xa || 1); } return P0[P0.length - 1][1]; };
    const ts = ll.tramos.flatMap(t => { const r = partir(t); if (r.length > 1) res.listonesPartidos++; return r; }).filter(([p, q]) => q - p > 20);
    ts.forEach(([a0, b0], t) => {
      const xsT = xs.filter(x => x - e / 2 > a0 + 2 && x + e / 2 < b0 - 2);
      const etq = 'L' + (l.j + 1) + (ts.length > 1 ? LETRAS_TRAMO[t % 26] : '');
      const pz = {
        i: 0, k: res.listones.length, z: true, liston: true, pos: l.pos, etq, nombre: 'Listón ' + etq, v: l.v, u: e / 2, x: l.v, a: l.a, hE: l.hE, a0, b0, ok: true,
        agujeros: [], ranuras: [], nVar: 0, huecos: [], ranurasX: xsT,
        vAt, curvo: l.curvo,
        // contorno: recto o, con contorno curvo, siguiendo la altura de las lamas
        generar: () => { if (!l.curvo) return [[a0, l.v - l.a / 2], [b0, l.v - l.a / 2], [b0, l.v + l.a / 2], [a0, l.v + l.a / 2]];
          const xsP = [a0, ...P0.map(p => p[0]).filter(x => x > a0 + 0.5 && x < b0 - 0.5), b0];
          return [...xsP.map(x => [x, vAt(x) - l.a / 2]), ...xsP.slice().reverse().map(x => [x, vAt(x) + l.a / 2])]; },
        // ranura de cada lama, a derechas (es un hueco): w = grosor de la lama más la holgura
        generarInt: w => xsT.map(x => { const v = vAt(x); return [[x - w / 2, v - hS / 2], [x - w / 2, v + hS / 2], [x + w / 2, v + hS / 2], [x + w / 2, v - hS / 2]]; }),
      };
      pz.base = pz.poly = pz.generar(); pz.int = pz.generarInt(e + Math.max(0, Rn.holgura)); pz.caja = cajaDe(pz.poly);
      pz.area = areaFirmada(pz.poly) - pz.int.reduce((s, h) => s + Math.abs(areaFirmada(h)), 0);
      res.listones.push(pz);
    });
  });
}

function avisosRanurado(res, add) {
  const Rn = ranuradoP(), e = grosor();
  if (res.listonesSinClipper) { add('error', 'Falta la librería de recortes (ClipperLib): no se pueden hacer las espigas de las lamas.'); return; }
  if (!res.listonesV.length) { add('error', `No caben los listones: las lamas miden menos que el listón de abajo (${fmt(Rn.anchoInf)} mm), el de arriba (${fmt(Rn.anchoSup)} mm)${Rn.intermedios ? ' y los intermedios' : ''} con sus márgenes.`); return; }
  if (res.listonesMal.length) add('error', `La espiga no sale entera (la lama no llega a la pared a la altura del listón): ${cst(res.listonesMal)}. Mueve los márgenes o cambia el alto de los listones.`, res.listonesMal[0]);
  if (res.lamasFinas.length) add('atencion', `Lamas muy poco profundas: detrás pierden ${fmt(e, 1)} mm (lo que ocupa el listón) y quedan finas o en trozos: ${cst(res.lamasFinas)}. Sube el fondo del panel.`, res.lamasFinas[0]);
  if (res.listonesPartidos) add('info', `Los listones de más de ${fmt(Rn.largoMax)} mm se parten entre dos lamas (tramos a, b…): cada tramo se atornilla a la pared por separado.`);
  if (partirActivo()) add('info', 'Lamas partidas: cada trozo de lama solo se sujeta si tiene al menos una espiga; pon listones intermedios cerca de las juntas.');
}
