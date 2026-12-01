/* ===================== PARED: CONTORNO CURVO (borde de arriba y de abajo) =====================
   En lugar de llenar toda la pared de arriba abajo, el panel se recorta por dos curvas suaves: la de abajo y la
   de arriba. Pueden ser «libres» (cada una con sus puntos) o «paralelas» (la de arriba es la de abajo subida un
   alto fijo, como una banda que serpentea).
   - Los puntos de las curvas se guardan en proporción (0 a 1) del largo del panel y del alto de las lamas, así
     que siguen valiendo si cambias las medidas del panel; el alto de la banda (paralelas) va en mm.
     (Con lamas horizontales, «abajo» es la izquierda y «arriba» la derecha.)
   - Pasan por sus puntos con una curva de Hermite (tangentes de Catmull-Rom): sin esquinas.
   - Cada lama se recorta por las dos curvas a la altura de su centro; las que se quedan sin alto desaparecen.
   - Con listones ranurados, cada listón sigue su curva (se corta con la CNC con esa forma). */
const CONTORNO_DEF = { activo: false, modo: 'libres', banda: 0, inf: null, sup: null };
const contornoActivo = () => !!P && P.tipo === 'pared' && !!P.pared && !!P.pared.contorno && !!P.pared.contorno.activo && !figuraActiva();
// medidas de la lama: largo del panel (posiciones de las lamas) y alto de la lama
function dimsContorno() { const [W, H] = medidasPanel(); return lamasH() ? [P.largo, W] : [P.largo, H]; }
function contornoP() {
  const Pa = P.pared; if (!Pa.contorno) Pa.contorno = {};
  const C = Pa.contorno; Object.keys(CONTORNO_DEF).forEach(k => { if (C[k] === undefined) C[k] = CONTORNO_DEF[k]; });
  if (!Array.isArray(C.inf) || C.inf.length < 2 || !Array.isArray(C.sup) || C.sup.length < 2) curvasContornoDefecto(C);
  return C;
}
// unas curvas de partida con aire orgánico (abajo sube y baja; arriba, al revés)
function curvasContornoDefecto(C) {
  C.inf = [[0, .18], [.33, .04], [.68, .2], [1, .06]];
  C.sup = [[0, .8], [.3, .97], [.64, .82], [1, .95]];
  C.banda = Math.round(dimsContorno()[1] * .65 / 5) * 5;
}
// puntos en mm (posición, altura) y de mm a proporción
const ptsMM = pts => { const [L, H] = dimsContorno(); return pts.map(p => [p[0] * L, p[1] * H]); };
const aProp = (x, v) => { const [L, H] = dimsContorno(); return [L ? x / L : 0, H ? v / H : 0]; };
// curva suave que pasa por los puntos (ordenados por la posición)
function evalCurva(pts, x) {
  const p = pts.slice().sort((a, b) => a[0] - b[0]), n = p.length;
  if (!n) return 0; if (n === 1 || x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
  let k = 0; while (k < n - 2 && x > p[k + 1][0]) k++;
  const m = j => j === 0 ? (p[1][1] - p[0][1]) / (p[1][0] - p[0][0] || 1) : j === n - 1 ? (p[n - 1][1] - p[n - 2][1]) / (p[n - 1][0] - p[n - 2][0] || 1) : (p[j + 1][1] - p[j - 1][1]) / (p[j + 1][0] - p[j - 1][0] || 1);
  const x0 = p[k][0], x1 = p[k + 1][0], h = x1 - x0 || 1, t = (x - x0) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p[k][1] + (t3 - 2 * t2 + t) * h * m(k) + (-2 * t3 + 3 * t2) * p[k + 1][1] + (t3 - t2) * h * m(k + 1);
}
const curvaInf = x => evalCurva(ptsMM(contornoP().inf), x);
const curvaSup = x => { const C = contornoP(); return C.modo === 'paralelas' ? evalCurva(ptsMM(C.inf), x) + C.banda : evalCurva(ptsMM(C.sup), x); };
// puntos en mm de cada curva (en paralelas, los de arriba son los de abajo subidos la banda)
const puntosInf = () => ptsMM(contornoP().inf);
const puntosSup = () => { const C = contornoP(); return C.modo === 'paralelas' ? ptsMM(C.inf).map(p => [p[0], p[1] + C.banda]) : ptsMM(C.sup); };

// recorta cada lama por las dos curvas (a la altura de su centro)
function recortarContorno(res) {
  if (!window.ClipperLib) { res.contornoSinClipper = true; return; }
  res.contornoFuera = [];
  res.costillas.forEach(c => {
    if (!c.ok) return;
    const a = curvaInf(c.x), b = curvaSup(c.x), y0 = Math.min(a, b), y1 = Math.max(a, b), k = c.caja;
    c.xContorno = c.x;
    if (y1 - y0 < 30) { c.ok = false; c.poly = []; c.base = []; c.fueraContorno = true; res.contornoFuera.push(c.i); return; }
    const U = booleana(c.poly, [[[k.x0 - 10, y0], [k.x1 + 10, y0], [k.x1 + 10, y1], [k.x0 - 10, y1]]], 'interseccion');
    if (!U.length) { c.ok = false; c.poly = []; c.base = []; c.fueraContorno = true; res.contornoFuera.push(c.i); return; }
    const poly = U.reduce((m, q) => Math.abs(areaFirmada(q.poly)) > Math.abs(areaFirmada(m.poly)) ? q : m).poly;
    c.poly = c.base = poly; c.caja = cajaDe(poly); c.area = areaFirmada(poly);
  });
}
function avisosContorno(res, add) {
  if (res.contornoSinClipper) { add('error', 'Falta la librería de recortes (ClipperLib): no se puede recortar el contorno.'); return; }
  const [, H] = dimsContorno();
  if ((res.contornoFuera || []).length) add('info', `Contorno: ${res.contornoFuera.length} lama${res.contornoFuera.length > 1 ? 's quedan' : ' queda'} sin alto entre las dos curvas y no se ${res.contornoFuera.length > 1 ? 'cortan' : 'corta'} (${cst(res.contornoFuera)}).`);
  const fuera = [...puntosInf(), ...puntosSup()].some(p => p[1] < -0.5 || p[1] > H + 0.5);
  if (fuera) add('atencion', `Contorno: alguna curva sale del alto de las lamas (0 a ${fmt(H)} mm): por ahí el panel queda recto.`);
  if (!montajeRanurado()) add('info', 'Contorno curvo con rastreles: los rastreles van rectos y solo donde llegan todas las lamas. Con «Listones ranurados», cada listón sigue su curva.');
}
