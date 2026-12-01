
/* ===================== HUECOS: VISTA PARA DIBUJARLOS Y PANEL =====================
   La vista «▦ Huecos» ocupa el sitio del editor de perfil:
   - panel de pared: el frente del panel (lamas, rastreles, huecos y muebles);
   - costillas y retícula: el perfil, con las costillas en claro (los huecos son túneles).
   Arrastrar dentro de un hueco lo mueve; las asas lo estiran; en la forma libre se mueven los vértices
   (doble clic en un lado añade uno, clic derecho en un vértice lo quita). Mayús: sin rejilla. */
let VH = null;
const HU = { arr: null };
const NOMBRE_FORMA = { rect: 'Rectángulo', redondeado: 'Redondeado', arco: 'Arco', circulo: 'Círculo', libre: 'Forma libre', texto: 'Texto' };
const NOMBRE_MODO = { pasante: 'pasante', rebaje: 'rebaje', saliente: 'sale hacia fuera', hundido: 'hundido' };
const huecoSel = () => (P.huecos || [])[UI.hueco] || null;
const snapH = (v, ev) => { if (ev && ev.shiftKey) return Math.round(v * 10) / 10; const g = P && P.tipo === 'apilado' ? (grosor() < 10 ? 1 : 5) : 10; return Math.round(v / g) * g; };   // en las figuras apiladas pequeñas, de mm en mm

function dibujarHuecos(ctx, V) {
  V.rejilla(ctx);
  if (!R) return;
  const e = grosor(), acento = cssVar('--acento'), fr = P.tipo === 'pared';
  if (fr) {
    const hor = lamasH(), Pa = P.pared;
    // rastreles (detrás)
    ctx.fillStyle = 'rgba(160,120,70,.35)';
    R.rastreles.forEach(r => (r.tramos || []).forEach(([a, b]) => {
      const rc = hor ? [r.v - Pa.alto / 2, a, Pa.alto, b - a] : [a, r.v - Pa.alto / 2, b - a, Pa.alto];
      const [x0, y0] = V.aPantalla(rc[0], rc[1] + rc[3]); ctx.fillRect(x0, y0, rc[2] * V.sc, rc[3] * V.sc);
    }));
    // listones ranurados (detrás), cada tramo
    ctx.fillStyle = 'rgba(160,120,70,.35)';
    (R.listones || []).forEach(l => { ctx.beginPath(); l.poly.forEach((p, i) => { const [x, y] = V.aPantalla(...(hor ? [p[1], p[0]] : p)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); });
    // lamas vistas de frente (cada trozo)
    ctx.fillStyle = colorCostilla(.55); ctx.strokeStyle = colorCostilla(.9); ctx.lineWidth = 1;
    [...R.costillas.filter(c => c.ok), ...(R.trozos || []).filter(t => t.ok)].forEach(q => {
      const rc = hor ? [q.caja.y0, q.x - e / 2, q.caja.y1 - q.caja.y0, e] : [q.x - e / 2, q.caja.y0, e, q.caja.y1 - q.caja.y0];
      const [x0, y0] = V.aPantalla(rc[0], rc[1] + rc[3]); ctx.fillRect(x0, y0, Math.max(1, rc[2] * V.sc), rc[3] * V.sc);
    });
    if (contornoActivo()) dibujarContorno(ctx, V);
    // módulos: raya discontinua entre uno y otro
    if ((R.modulosPared || []).length > 1) {
      let v0 = Infinity, v1 = -Infinity; [...R.costillas.filter(c => c.ok), ...(R.trozos || []).filter(t => t.ok)].forEach(c => { v0 = Math.min(v0, c.caja.y0); v1 = Math.max(v1, c.caja.y1); });
      ctx.save(); ctx.strokeStyle = 'rgba(40,90,160,.85)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.fillStyle = 'rgba(40,90,160,.95)'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
      R.modulosPared.forEach((m, j) => {
        if (j < R.modulosPared.length - 1) { const c = m.corte != null ? m.corte : m.x1, [a, b] = hor ? [V.aPantalla(v0 - 40, c), V.aPantalla(v1 + 40, c)] : [V.aPantalla(c, v0 - 40), V.aPantalla(c, v1 + 40)]; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
        const [tx, ty] = hor ? V.aPantalla(v0 - 70, (m.x0 + m.x1) / 2) : V.aPantalla((m.x0 + m.x1) / 2, v0 - 70); ctx.fillText('M' + (j + 1) + ' · ' + fmt(m.ancho), tx, ty + 4);
      });
      ctx.restore();
    }
    // muebles de los huecos (su frente)
    (R.modulos || []).forEach(m => {
      const [x0, x1, , , v0, v1] = m.caja3, rc = hor ? [v0, x0, v1 - v0, x1 - x0] : [x0, v0, x1 - x0, v1 - v0];
      const [a, b] = V.aPantalla(rc[0], rc[1] + rc[3]); ctx.fillStyle = 'rgba(120,130,140,.28)'; ctx.fillRect(a, b, rc[2] * V.sc, rc[3] * V.sc);
      ctx.strokeStyle = 'rgba(80,90,100,.7)'; ctx.strokeRect(a, b, rc[2] * V.sc, rc[3] * V.sc);
    });
  } else {
    // perfil: todas las costillas en claro (en la figura apilada, las capas en planta; la de encima de la elegida, en discontinua)
    ctx.strokeStyle = cssVar('--ejes'); ctx.lineWidth = 1;
    R.costillas.forEach(c => { if (c.ok) { V.camino(ctx, c.poly); ctx.stroke(); } });
    if (P.tipo === 'apilado' && piezaSel()) { const s = piezaSel(); ctx.save(); ctx.strokeStyle = colorCostilla(.9); ctx.lineWidth = 1.3; ctx.setLineDash([5, 4]); R.costillas.filter(c => c.capa === s.capa + 1).forEach(c => { V.camino(ctx, c.poly); ctx.stroke(); }); ctx.restore(); }
    const cs = piezaSel(); if (cs && cs.ok && !cs.z && !cs.modulo) { ctx.fillStyle = conAlfa(acento, .1); ctx.beginPath(); [cs.poly, ...(cs.int || [])].forEach(pol => { pol.forEach((p, i) => { const [x, y] = V.aPantalla(p[0], p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); }); ctx.fill('evenodd'); }
  }
  // los huecos
  (P.huecos || []).forEach((h, k) => {
    const sel = k === UI.hueco, act = h.activo !== false, f = formaHueco(h);
    ctx.save();
    ctx.strokeStyle = act ? (sel ? acento : '#d0453a') : cssVar('--suave'); ctx.lineWidth = sel ? 2.4 : 1.6; if (!act) ctx.setLineDash([5, 4]);
    ctx.fillStyle = act ? (sel ? conAlfa(acento, .12) : 'rgba(208,69,58,.10)') : 'transparent';
    if (h.forma === 'texto') {
      // las letras (con sus agujeros) y la caja en discontinua
      ctx.beginPath(); formasTexto(h).forEach(L => { L.forEach((p, i) => { const [x, y] = V.aPantalla(p[0], p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); });
      ctx.fill('nonzero'); ctx.lineWidth = sel ? 1.6 : 1.2; ctx.stroke();
      ctx.setLineDash([4, 4]); ctx.lineWidth = 1; V.camino(ctx, f); ctx.stroke(); ctx.restore();
      const [lx, ly] = V.aPantalla(...(giraHueco(h) ? rotarPunto([h.x, h.y + h.alto], centroHueco(h), giraHueco(h)) : [h.x, h.y + h.alto]));
      ctx.fillStyle = act ? (sel ? acento : '#d0453a') : cssVar('--suave'); ctx.font = 'bold 12px system-ui'; ctx.textBaseline = 'bottom';
      ctx.fillText('H' + (k + 1) + (h.modo === 'saliente' ? ' ↑' : h.modo === 'hundido' ? ' ↓' : ''), lx + 2, ly - 3); ctx.textBaseline = 'alphabetic';
    } else { V.camino(ctx, f); ctx.fill(); ctx.stroke(); ctx.restore(); }
    const cb = cajaDe(f), [lx, ly] = V.aPantalla(cb.x0 + cb.w / 2, cb.y0 + cb.h / 2);
    if (h.forma !== 'texto') {
    ctx.fillStyle = act ? (sel ? acento : '#d0453a') : cssVar('--suave'); ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText((h.llave && P.tipo === 'apilado' ? 'L' : 'H') + (k + 1), lx, ly); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    }
    if (sel) {
      // asas
      asasHueco(h).forEach(a => {
        const [x, y] = V.aPantalla(a.x, a.y); ctx.fillStyle = cssVar('--vista'); ctx.strokeStyle = acento; ctx.lineWidth = 1.6;
        if (a.rot) { const [cx, cy] = V.aPantalla(...centroHueco(h)); ctx.save(); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke(); ctx.restore(); ctx.beginPath(); ctx.arc(x, y, 7, 0, PI2); ctx.fill(); ctx.stroke(); ctx.fillStyle = acento; ctx.font = '11px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('↻', x, y + 0.5); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; if (h.giro) ctx.fillText(fmt(h.giro) + '°', x + 10, y - 8); return; }
        ctx.beginPath(); a.vert ? ctx.arc(x, y, 5, 0, PI2) : ctx.rect(x - 4.5, y - 4.5, 9, 9); ctx.fill(); ctx.stroke();
      });
      if (giraHueco(h)) { ctx.fillStyle = acento; ctx.font = '600 11.5px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`${fmt(h.ancho)} × ${fmt(h.alto)} mm · ${fmt(h.giro)}°`, lx, ly + 16); ctx.textAlign = 'left'; }
      else {
        V.cota(ctx, [cb.x0, cb.y0], [cb.x0 + cb.w, cb.y0], 18, fmt(cb.w) + ' mm', false);
        V.cota(ctx, [cb.x0 + cb.w, cb.y0], [cb.x0 + cb.w, cb.y0 + cb.h], 20, fmt(cb.h) + ' mm', true);
      }
    }
  });
  ctx.fillStyle = acento; ctx.font = '600 12px system-ui';
  ctx.fillText(fr ? 'Huecos · frente del panel' : P.tipo === 'apilado' ? `Llaves y huecos · planta vista desde arriba (el frente, abajo) · capa ${(piezaSel() || {}).etq || ''} en color` : 'Huecos · perfil (cada hueco es un túnel de «desde» a «hasta»)', 8, V.h - 26);
}
// contorno curvo de la pared: las dos curvas y sus puntos (en la vista de frente)
const aFrente = p => lamasH() ? [p[1], p[0]] : p;
function dibujarContorno(ctx, V) {
  const [L] = dimsContorno(), C = contornoP(), verde = '#23845a', n = 240;
  ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = verde;
  [[curvaInf, false], [curvaSup, C.modo === 'paralelas']].forEach(([f, disc]) => {
    ctx.setLineDash(disc ? [7, 5] : []); ctx.beginPath();
    for (let k = 0; k <= n; k++) { const x = L * k / n, [px, py] = V.aPantalla(...aFrente([x, f(x)])); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  });
  ctx.setLineDash([]);
  [['inf', puntosInf()], ['sup', puntosSup()]].forEach(([cu, pts]) => pts.forEach((p, i) => {
    const [px, py] = V.aPantalla(...aFrente(p)), act = HU.arr && HU.arr.tipo === 'ct' && HU.arr.q.cu === cu && HU.arr.q.i === i;
    ctx.beginPath(); ctx.arc(px, py, act ? 7 : 5.5, 0, PI2); ctx.fillStyle = act ? verde : cssVar('--vista'); ctx.fill(); ctx.stroke();
  }));
  const lab = (f, t, dy) => { const [px, py] = V.aPantalla(...aFrente([L * 0.02, f(L * 0.02)])); ctx.fillStyle = verde; ctx.font = '600 11.5px system-ui'; ctx.fillText(t, px + 4, py + dy); };
  lab(curvaInf, lamasH() ? 'contorno izquierdo' : 'contorno de abajo', lamasH() ? -6 : 16); lab(curvaSup, lamasH() ? 'contorno derecho' : 'contorno de arriba', lamasH() ? -6 : -8);
  ctx.restore();
}
// punto del contorno bajo el ratón: { cu: 'inf' | 'sup', i }
function cercaContorno(mx, my) {
  if (!contornoActivo() || !VH) return null;
  for (const [cu, pts] of [['sup', puntosSup()], ['inf', puntosInf()]]) for (let i = 0; i < pts.length; i++) { const [x, y] = VH.aPantalla(...aFrente(pts[i])); if (Math.hypot(x - mx, y - my) < 9) return { cu, i }; }
  return null;
}
// en paralelas, los puntos de arriba son los de abajo: se mueven y se quitan juntos
const curvaEditable = cu => { const C = contornoP(); return cu === 'sup' && C.modo !== 'paralelas' ? C.sup : C.inf; };
function asasHueco(h) {
  const g = giraHueco(h), c = centroHueco(h), R2 = p => g ? rotarPunto(p, c, g) : p;
  // asa de girar: encima del hueco (no en los huecos con mueble, que no giran)
  const rot = h.modo === 'mueble' ? [] : [(() => { const q = R2([h.x + h.ancho / 2, h.y + h.alto + Math.max(25, 22 / ((VH && VH.sc) || 1))]); return { x: q[0], y: q[1], t: 'rot', rot: true }; })()];
  if (h.forma === 'libre' && h.pts) return h.pts.map((p, i) => ({ x: p[0], y: p[1], vert: true, i })).concat(rot);
  const x0 = h.x, y0 = h.y, x1 = h.x + h.ancho, y1 = h.y + h.alto, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
  return [[x0, y0, 'sw'], [xm, y0, 's'], [x1, y0, 'se'], [x1, ym, 'e'], [x1, y1, 'ne'], [xm, y1, 'n'], [x0, y1, 'nw'], [x0, ym, 'w']].map(([x, y, t]) => { const q = R2([x, y]); return { x: q[0], y: q[1], t }; }).concat(rot);
}
function encuadrarHuecos() {
  if (!VH || !R) return;
  let b;
  if (P.tipo === 'pared') { const [W, H] = medidasPanel(); b = { x0: 0, y0: 0, w: W, h: H }; }
  else { const cs = R.costillas.filter(c => c.ok); if (!cs.length) return; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; cs.forEach(c => { x0 = Math.min(x0, c.caja.x0); y0 = Math.min(y0, c.caja.y0); x1 = Math.max(x1, c.caja.x1); y1 = Math.max(y1, c.caja.y1); }); b = { x0, y0, w: x1 - x0, h: y1 - y0 }; }
  (P.huecos || []).forEach(h => { const c = cajaHueco(h); const x0 = Math.min(b.x0, c.x0), y0 = Math.min(b.y0, c.y0), x1 = Math.max(b.x0 + b.w, c.x0 + c.w), y1 = Math.max(b.y0 + b.h, c.y0 + c.h); b = { x0, y0, w: x1 - x0, h: y1 - y0 }; });
  VH.encuadrar(b, 50);
}
function verHuecos(si) {
  UI.vistaHuecos = !!si && ['pared', 'costillas', 'reticula', 'apilado'].includes(P.tipo);
  $('#cPerfil').classList.toggle('oculto', UI.vistaHuecos); $('#cHuecos').classList.toggle('oculto', !UI.vistaHuecos);
  $('#bVistaHuecos').classList.toggle('activo', UI.vistaHuecos);
  ['#sClave', '#infoClave', '#bEsquina'].forEach(s => $(s).classList.toggle('oculto2', UI.vistaHuecos));
  $('#piePerfil').innerHTML = ayudaPerfil();
  if (UI.vistaHuecos) { VH.ajustar(); encuadrarHuecos(); } else VP.ajustar();
}

function iniciarHuecos() {
  VH = new Vista2D($('#cHuecos'), dibujarHuecos);
  const enlazar = (sel, fn, ev = 'change') => $(sel).addEventListener(ev, fn);
  const c = $('#cHuecos');
  c.addEventListener('contextmenu', ev => ev.preventDefault());
  const cerca = (mx, my) => { const h = huecoSel(); if (!h) return null; return asasHueco(h).find(a => { const [x, y] = VH.aPantalla(a.x, a.y); return Math.hypot(x - mx, y - my) < 9; }) || null; };
  const dentroDe = (u, v) => { for (let k = (P.huecos || []).length - 1; k >= 0; k--) if (dentro(formaHueco(P.huecos[k]), u, v)) return k; return -1; };
  c.addEventListener('pointerdown', ev => {
    const r = c.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, [u, v] = VH.aMundo(mx, my);
    c.setPointerCapture(ev.pointerId);
    if (ev.button === 1) { HU.arr = { tipo: 'pan', x: mx, y: my, ox: VH.ox, oy: VH.oy }; return; }
    const ct = cercaContorno(mx, my);
    if (ct) {
      const pts = curvaEditable(ct.cu);
      if (ev.button === 2) { if (ct.i > 0 && ct.i < pts.length - 1 && pts.length > 2) { pts.splice(ct.i, 1); cambio('Punto del contorno quitado'); } return; }
      HU.arr = { tipo: 'ct', q: ct, movido: false }; VH.pintar(); return;
    }
    const a = cerca(mx, my), h = huecoSel();
    if (ev.button === 2) { if (a && a.vert && h.pts.length > 3) { h.pts.splice(a.i, 1); cambio('Vértice quitado'); } return; }
    if (a) { HU.arr = { tipo: a.rot ? 'rot' : a.vert ? 'vert' : 'asa', a, x0: u, y0: v, orig: JSON.parse(JSON.stringify(h)), movido: false }; return; }
    const k = dentroDe(u, v);
    if (k >= 0) { UI.hueco = k; refrescarHuecos(); HU.arr = { tipo: 'mover', x0: u, y0: v, orig: JSON.parse(JSON.stringify(P.huecos[k])), movido: false }; VH.pintar(); return; }
    HU.arr = { tipo: 'pan', x: mx, y: my, ox: VH.ox, oy: VH.oy };
  });
  c.addEventListener('pointermove', ev => {
    const r = c.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, [u, v] = VH.aMundo(mx, my);
    $('#piePerfil').innerHTML = `<span>${P.tipo === 'pared' ? 'X' : 'u'} ${fmt(u)} · ${P.tipo === 'pared' ? 'Y' : 'v'} ${fmt(v)} mm</span>` + ayudaPerfil();
    const A = HU.arr; if (!A) { c.style.cursor = cerca(mx, my) || cercaContorno(mx, my) ? 'pointer' : 'default'; return; }
    if (A.tipo === 'pan') { VH.ox = A.ox + mx - A.x; VH.oy = A.oy + my - A.y; VH.pintar(); return; }
    if (A.tipo === 'ct') {   // punto del contorno: los de los extremos solo suben y bajan; los demás, entre sus vecinos
      const C = contornoP(), pts = curvaEditable(A.q.cu), [L, H] = dimsContorno(), i = A.q.i, n = pts.length;
      let [x, w] = lamasH() ? [v, u] : [u, v];
      if (A.q.cu === 'sup' && C.modo === 'paralelas') w -= C.banda;
      x = i === 0 ? 0 : i === n - 1 ? L : clamp(snapH(x, ev), pts[i - 1][0] * L + 10, pts[i + 1][0] * L - 10);
      w = clamp(snapH(w, ev), 0, H);
      pts[i] = aProp(x, w); A.movido = true;
      $('#piePerfil').innerHTML = `<span>${A.q.cu === 'inf' ? 'Contorno de abajo' : 'Contorno de arriba'} · punto ${i + 1}: ${fmt(x)} · ${fmt(A.q.cu === 'sup' && C.modo === 'paralelas' ? w + C.banda : w)} mm</span>` + ayudaPerfil();
      VH.pintar(); return;
    }
    const h = huecoSel(), O = A.orig, du = u - A.x0, dv = v - A.y0; if (!h) return;
    if (Math.abs(du) + Math.abs(dv) > 0.5) A.movido = true;
    if (A.tipo === 'mover') {
      h.x = snapH(O.x + du, ev); h.y = snapH(O.y + dv, ev);
      if (O.pts) { const dx = h.x - O.x, dy = h.y - O.y; h.pts = O.pts.map(p => [p[0] + dx, p[1] + dy]); }
    } else if (A.tipo === 'rot') {
      const C = centroHueco(O), ang = Math.atan2(v - C[1], u - C[0]) * 180 / Math.PI - 90;
      let g = ev.shiftKey ? Math.round(ang) : Math.round(ang / 15) * 15; g = ((g % 360) + 540) % 360 - 180;
      if (h.forma === 'libre' && O.pts) { h.pts = O.pts.map(p => rotarPunto(p, C, g - (O.giro || 0))); const cb = cajaDe(h.pts); h.x = cb.x0; h.y = cb.y0; h.ancho = cb.w; h.alto = cb.h; }
      h.giro = g;
    } else if (A.tipo === 'vert') {
      h.pts[A.a.i] = [snapH(O.pts[A.a.i][0] + du, ev), snapH(O.pts[A.a.i][1] + dv, ev)];
      const cb = cajaDe(h.pts); h.x = cb.x0; h.y = cb.y0; h.ancho = cb.w; h.alto = cb.h;
    } else {
      const t = A.a.t, g = giraHueco(O), [lu, lv] = g ? rotarPunto([du, dv], [0, 0], -g) : [du, dv];
      let x0 = O.x, y0 = O.y, x1 = O.x + O.ancho, y1 = O.y + O.alto;
      const sn = q => g ? Math.round(q * 10) / 10 : snapH(q, ev);
      if (t.includes('w')) x0 = Math.min(x1 - 10, sn(O.x + lu)); if (t.includes('e')) x1 = Math.max(x0 + 10, sn(O.x + O.ancho + lu));
      if (t.includes('s')) y0 = Math.min(y1 - 10, sn(O.y + lv)); if (t.includes('n')) y1 = Math.max(y0 + 10, sn(O.y + O.alto + lv));
      const w = x1 - x0, hh = x1 > x0 ? y1 - y0 : 10;
      if (g) { const C = centroHueco(O), cN = rotarPunto([(x0 + x1) / 2, (y0 + y1) / 2], C, g); h.x = cN[0] - w / 2; h.y = cN[1] - hh / 2; }
      else { h.x = x0; h.y = y0; }
      h.ancho = w; h.alto = hh;
      if (h.forma === 'texto') {   // las letras no se deforman: la caja guarda su proporción (sin mover su centro)
        const m = medidaTexto(h), q = m.w / m.h, c = centroHueco(h);
        if (t === 'e' || t === 'w') h.alto = Math.max(10, h.ancho / q); else h.ancho = Math.max(10, h.alto * q);
        h.x = c[0] - h.ancho / 2; h.y = c[1] - h.alto / 2;
      }
    }
    ponerCamposHueco(); VH.pintar();
  });
  const fin = () => { const A = HU.arr; HU.arr = null; if (A && A.movido && A.tipo !== 'pan') cambio(A.tipo === 'ct' ? 'Contorno cambiado' : A.tipo === 'mover' ? 'Hueco movido' : 'Hueco cambiado de tamaño'); else if (A && A.tipo === 'ct') VH.pintar(); };
  c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
  c.addEventListener('dblclick', ev => {
    // doble clic sobre una curva del contorno: un punto más
    if (contornoActivo()) {
      const r = c.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, [u, v] = VH.aMundo(mx, my), [x] = lamasH() ? [v, u] : [u, v], [L, H] = dimsContorno();
      if (x > 5 && x < L - 5) for (const [cu, f] of [['inf', curvaInf], ['sup', curvaSup]]) {
        const [px, py] = VH.aPantalla(...aFrente([x, f(x)]));
        if (Math.hypot(px - mx, py - my) < 12) {
          const C = contornoP(), pts = curvaEditable(cu), w = clamp(cu === 'sup' && C.modo === 'paralelas' ? f(x) - C.banda : f(x), 0, H), k = pts.findIndex(p => p[0] * L > x);
          pts.splice(k < 0 ? pts.length - 1 : k, 0, aProp(x, w)); cambio('Punto del contorno añadido'); return;
        }
      }
    }
    const h = huecoSel(); if (!h || h.forma !== 'libre') return;
    const r = c.getBoundingClientRect(), [u, v] = VH.aMundo(ev.clientX - r.left, ev.clientY - r.top);
    let mej = -1, md = Infinity; h.pts.forEach((p, i) => { const q = h.pts[(i + 1) % h.pts.length], d = distSeg(u, v, p, q); if (d < md) { md = d; mej = i; } });
    if (md * VH.sc < 12) { h.pts.splice(mej + 1, 0, [snapH(u, ev), snapH(v, ev)]); cambio('Vértice añadido'); }
  });
  // panel
  $('#bVistaHuecos').onclick = () => verHuecos(!UI.vistaHuecos);
  $$('[data-hnuevo]').forEach(b => b.onclick = () => {
    if (!window.ClipperLib) { aviso('⚠ Falta assets/js/clipper.js'); return; }
    P.huecos = P.huecos || [];
    if (b.dataset.hnuevo.startsWith('llave')) { const t = b.dataset.hnuevo === 'llave_tri' ? 'tri' : 'cuad'; P.huecos.push(llaveNueva(t)); UI.hueco = P.huecos.length - 1; cambio(t === 'tri' ? 'Llave triangular' : 'Llave cuadrada'); if (!UI.vistaHuecos) verHuecos(true); else VH.pintar(); return; }
    const h = huecoNuevo(b.dataset.hnuevo);
    if (P.tipo !== 'pared') h.modo = 'pasante';
    if (h.forma === 'texto') llenarLetras();
    P.huecos.push(h); UI.hueco = P.huecos.length - 1; cambio('Hueco ' + P.huecos.length + ': ' + NOMBRE_FORMA[h.forma].toLowerCase());
    if (!UI.vistaHuecos) verHuecos(true); else encuadrarHuecos();
  });
  $('#bHuecoQuitar').onclick = () => borrarHueco(UI.hueco);
  $('#bHuecoDXF').onclick = dialogoHuecoDXF;
  $('#bHuecoCopia').onclick = () => { const h = huecoSel(); if (!h) return; const c2 = JSON.parse(JSON.stringify(h)); c2.id = 'h' + Date.now().toString(36); c2.x += 50; c2.y += 50; if (c2.pts) c2.pts = c2.pts.map(p => [p[0] + 50, p[1] + 50]); P.huecos.push(c2); UI.hueco = P.huecos.length - 1; cambio('Hueco duplicado'); };
  const campo = (sel, fn) => enlazar(sel, () => { const h = huecoSel(); if (!h) return; fn(h, $(sel)); cambio(); });
  campo('#hcForma', (h, el) => { const v = el.value; if (v === 'libre' && !h.pts) h.pts = formaHueco(h).filter((_, i, a) => a.length <= 8 || i % Math.ceil(a.length / 8) === 0); h.forma = v; });
  [['#hcX', 'x'], ['#hcY', 'y'], ['#hcAncho', 'ancho'], ['#hcAlto', 'alto'], ['#hcRadio', 'radio'], ['#hcProf', 'prof'], ['#hcHolgura', 'holgura'], ['#hcDesde', 'desde'], ['#hcHasta', 'hasta']].forEach(([s, k]) => campo(s, (h, el) => {
    const v = +el.value || 0;
    if (h.forma === 'libre' && h.pts && ['x', 'y', 'ancho', 'alto'].includes(k)) {   // la forma libre se mueve o se escala entera
      const cb = cajaDe(h.pts), nx = k === 'x' ? v : cb.x0, ny = k === 'y' ? v : cb.y0, sw = k === 'ancho' ? Math.max(10, v) / cb.w : 1, sh = k === 'alto' ? Math.max(10, v) / cb.h : 1;
      h.pts = h.pts.map(p => [nx + (p[0] - cb.x0) * sw, ny + (p[1] - cb.y0) * sh]); const c2 = cajaDe(h.pts); h.x = c2.x0; h.y = c2.y0; h.ancho = c2.w; h.alto = c2.h; return;
    }
    if (['ancho', 'alto'].includes(k) && h.forma === 'texto') {   // el texto guarda su proporción
      const m = medidaTexto(h), q = m.w / m.h, c = centroHueco(h);
      if (k === 'ancho') { h.ancho = Math.max(10, v); h.alto = Math.max(10, h.ancho / q); } else { h.alto = Math.max(10, v); h.ancho = Math.max(10, h.alto * q); }
      h.x = c[0] - h.ancho / 2; h.y = c[1] - h.alto / 2; return;
    }
    if (['ancho', 'alto'].includes(k) && giraHueco(h)) { const c = centroHueco(h); h[k] = Math.max(10, v); h.x = c[0] - h.ancho / 2; h.y = c[1] - h.alto / 2; return; }
    h[k] = ['ancho', 'alto'].includes(k) ? Math.max(10, v) : v;
  }));
  campo('#hcModo', (h, el) => { h.modo = el.value; if (h.relieve == null) h.relieve = 20; });
  campo('#hcRelieve', (h, el) => { h.relieve = clamp(+el.value || 0, 1, 500); });
  campo('#hcTexto', (h, el) => { h.texto = el.value; ajustarCajaTexto(h); });
  campo('#hcLetra', (h, el) => { h.letra = el.value; ajustarCajaTexto(h); });
  campo('#hcNegrita', (h, el) => { h.negrita = el.checked; ajustarCajaTexto(h); });
  campo('#hcGiro', (h, el) => { const g = ((Math.round(+el.value || 0) % 360) + 540) % 360 - 180; if (h.forma === 'libre' && h.pts) { const C = centroHueco(h); h.pts = h.pts.map(p => rotarPunto(p, C, g - (h.giro || 0))); const cb = cajaDe(h.pts); h.x = cb.x0; h.y = cb.y0; h.ancho = cb.w; h.alto = cb.h; } h.giro = g; });
  campo('#hcActivo', (h, el) => { h.activo = el.checked; });
  campo('#hcLlave', (h, el) => { h.llave = el.checked; h.modo = 'pasante'; });
  campo('#hcMueble', (h, el) => { h.mueble.tipo = el.value; });
  campo('#hcFondo', (h, el) => { h.mueble.fondo = Math.max(0, +el.value || 0); });
  campo('#hcTrasera', (h, el) => { h.mueble.trasera = el.checked; });
  campo('#hcGrosorM', (h, el) => { h.mueble.grosor = clamp(+el.value || 0, 0, 100); });
  campo('#hcPuerta', (h, el) => { h.mueble.puerta = el.value; });
  campo('#hcHolPuerta', (h, el) => { h.mueble.holguraPuerta = Math.max(0, +el.value || 0); });
}
function ponerCamposHueco() {
  const h = huecoSel(), fr = P.tipo === 'pared';
  $('#hcCampos').classList.toggle('oculto', !h); if (!h) return;
  const ap = P.tipo === 'apilado';
  $('#hcTit').textContent = (h.llave && ap ? 'L' + (UI.hueco + 1) + ' · Llave ' + nombreLlave(h) : 'H' + (UI.hueco + 1) + ' · ' + NOMBRE_FORMA[h.forma]);
  $('#hcLlave').checked = !!h.llave;
  $('#hcActivo').checked = h.activo !== false; const tx = h.forma === 'texto';
  $('#filaHcForma').classList.toggle('oculto', tx); if (!tx) $('#hcForma').value = h.forma;
  $('#hcTextoCampos').classList.toggle('oculto', !tx);
  if (tx) { if (document.activeElement !== $('#hcTexto')) $('#hcTexto').value = h.texto || ''; if (![...$('#hcLetra').options].some(o => o.value === h.letra)) llenarLetras(); $('#hcLetra').value = h.letra; $('#hcNegrita').checked = !!h.negrita; }
  $('#hcX').value = Math.round(h.x * 10) / 10; $('#hcY').value = Math.round(h.y * 10) / 10; $('#hcAncho').value = Math.round(h.ancho * 10) / 10; $('#hcAlto').value = Math.round(h.alto * 10) / 10;
  $('#hcGiro').value = h.giro || 0; $('#filaHcGiro').classList.toggle('oculto', h.modo === 'mueble');
  $('#hcRadio').value = h.radio; $('#filaHcRadio').classList.toggle('oculto', h.forma !== 'redondeado');
  [...$('#hcModo').options].forEach(o => { o.hidden = (!fr && ['rebaje', 'saliente', 'hundido'].includes(o.value)) || (tx && o.value === 'mueble') || (ap && o.value !== 'pasante'); });
  if (ap) h.modo = 'pasante'; $('#hcModo').closest('label').classList.toggle('oculto', ap);
  if (!fr && ['rebaje', 'saliente', 'hundido'].includes(h.modo)) h.modo = 'pasante';
  if (tx && h.modo === 'mueble') h.modo = 'saliente';
  $('#hcModo').value = h.modo; $('#hcProf').value = h.prof; $('#filaHcProf').classList.toggle('oculto', h.modo !== 'rebaje');
  $('#hcRelieve').value = h.relieve != null ? h.relieve : 20; $('#filaHcRelieve').classList.toggle('oculto', !['saliente', 'hundido'].includes(h.modo));
  $('#hcHolgura').value = h.holgura; $('#filaHcHolgura').classList.toggle('oculto', h.modo !== 'mueble');
  $('#filaHcDesde').classList.toggle('oculto', fr); $('#hcDesde').value = h.desde; $('#hcHasta').value = h.hasta;
  $('#hcMuebleCampos').classList.toggle('oculto', h.modo !== 'mueble');
  [...$('#hcMueble').options].forEach(o => { o.hidden = !fr && o.value === 'armario'; });
  if (!fr && h.mueble.tipo === 'armario') h.mueble.tipo = 'caja';
  $('#hcMueble').value = h.mueble.tipo; $('#hcFondo').value = h.mueble.fondo; $('#filaHcFondo').classList.toggle('oculto', !fr);
  $('#hcGrosorM').value = h.mueble.grosor || '';
  $('#hcTrasera').checked = !!h.mueble.trasera; $('#filaHcTrasera').classList.toggle('oculto', !fr || h.mueble.tipo === 'balda');
  $('#filaHcPuerta').classList.toggle('oculto', h.mueble.tipo !== 'armario'); $('#hcPuerta').value = h.mueble.puerta; $('#hcHolPuerta').value = h.mueble.holguraPuerta;
  $('#hcXTit').textContent = fr ? 'X desde la izquierda (mm)' : ap ? 'x: a lo ancho (mm)' : 'u: fondo (mm)'; $('#hcYTit').textContent = fr ? 'Y desde abajo (mm)' : ap ? 'y: hacia atrás (mm)' : 'v: altura (mm)';
  $('#filaHcDesde').querySelectorAll('label').forEach((l, i) => { l.firstChild.textContent = ap ? (i ? 'Hasta la altura (mm) ' : 'Desde la altura (mm) ') : (i ? 'Hasta x (mm) ' : 'Desde x (mm) '); });
}
function borrarHueco(k) {
  if (k == null || k < 0 || !P.huecos[k]) return;
  P.huecos.splice(k, 1); UI.hueco = Math.min(k, P.huecos.length - 1); cambio('Hueco H' + (k + 1) + ' borrado');
}
function refrescarHuecos() {
  const ok = ['pared', 'costillas', 'reticula', 'apilado'].includes(P.tipo);
  $$('.soloApilado').forEach(el => el.classList.toggle('oculto', P.tipo !== 'apilado'));
  $('#secHuecos').classList.toggle('oculto', !ok); $('#bVistaHuecos').classList.toggle('oculto', !ok); $('#bHuecoTexto').classList.toggle('oculto', P.tipo !== 'pared');
  if (!ok && UI.vistaHuecos) verHuecos(false);
  P.huecos = P.huecos || [];
  if (UI.hueco == null || UI.hueco >= P.huecos.length) UI.hueco = P.huecos.length - 1;
  $('#nHuecos').textContent = P.huecos.length;
  const ul = $('#listaHuecos'); ul.innerHTML = '';
  P.huecos.forEach((h, k) => {
    const li = document.createElement('li'); li.className = k === UI.hueco ? 'sel' : '';
    const modo = h.modo === 'mueble' ? { balda: 'con balda', caja: 'con caja', armario: 'con armario' }[h.mueble.tipo] : (NOMBRE_MODO[h.modo] || h.modo) + (['saliente', 'hundido'].includes(h.modo) ? ' ' + fmt(h.relieve || 0) + ' mm' : '');
    if (h.llave && P.tipo === 'apilado') {
      const l = (R && R.llaves || []).find(o => o.h === h || o.h.id === h.id);
      li.innerHTML = `<span><b>L${k + 1}</b> Llave ${nombreLlave(h)} · ${fmt(h.ancho)} × ${fmt(h.alto)}${giraHueco(h) ? ' · ' + fmt(h.giro) + '°' : ''} · ${l && l.k0 >= 0 ? `capas ${l.k0 + 1}–${l.k1 + 1}` : '<i>no cabe</i>'}${h.activo === false ? ' <i>(apagada)</i>' : ''}</span><button class="quitarHueco" title="Borrar esta llave">🗑</button>`;
      li.onclick = () => { UI.hueco = k; refrescarHuecos(); if (VH) VH.pintar(); };
      li.querySelector('.quitarHueco').onclick = ev => { ev.stopPropagation(); borrarHueco(k); };
      ul.appendChild(li); return;
    }
    li.innerHTML = `<span><b>H${k + 1}</b> ${h.forma === 'texto' ? '«' + esc(String(h.texto || '').replace(/\n/g, ' ').slice(0, 18)) + '»' : NOMBRE_FORMA[h.forma]} · ${fmt(h.ancho)} × ${fmt(h.alto)}${giraHueco(h) ? ' · ' + fmt(h.giro) + '°' : ''} · ${modo}${h.activo === false ? ' <i>(apagado)</i>' : ''}</span><button class="quitarHueco" title="Borrar este hueco">🗑</button>`;
    li.onclick = () => { UI.hueco = k; refrescarHuecos(); if (VH) VH.pintar(); };
    li.querySelector('.quitarHueco').onclick = ev => { ev.stopPropagation(); borrarHueco(k); };
    ul.appendChild(li);
  });
  ponerCamposHueco();
  if (VH && UI.vistaHuecos) VH.pintar();
}
