
/* ===================== PANELES ===================== */
let tRecalc = 0;
// recalcula costillas y lo dibuja todo
function recalcular() {
  R = calcular();
  if (llavesTrasCalcular()) { R = calcular(); refrescarHuecos(); }
  UI.costilla = clamp(UI.costilla, 0, nPiezas() - 1);
  if (UI.varilla >= P.varillas.lista.length) UI.varilla = -1;
  construir3D();
  refrescarListas();
  VP.pintar(); refrescarCostilla(); VC.pintar(); if (VH) VH.pintar();
}
// durante un arrastre: como mucho cada 70 ms
function recalcularPronto() {
  VP.pintar();
  if (tRecalc) return;
  tRecalc = setTimeout(() => { tRecalc = 0; recalcular(); }, 70);
}
// después de cada cambio que se pueda deshacer
function cambio(txt) {
  UI.sucio = true;
  guardarHistoria();
  recalcular();
  refrescarClaves(); refrescarHuecos();
  if (txt) $('#estado').textContent = txt;
}

function construirParams() {
  const pl = PLANTILLAS[P.plantilla], cont = $('#params');
  $('#descPlantilla').textContent = pl.desc;
  cont.innerHTML = '';
  pl.params.forEach(q => {
    const v = P.params[q.id] != null ? P.params[q.id] : q.valor;
    const d = document.createElement('div'); d.className = 'param';
    d.innerHTML = `<div class="pt"><span>${q.nombre}</span><input type="number" min="${q.min}" max="${q.max}" step="${q.paso}" value="${v}"></div>
      <input type="range" min="${q.min}" max="${q.max}" step="${q.paso}" value="${v}">`;
    const [num, ran] = d.querySelectorAll('input');
    const poner = (val, final) => {
      val = clamp(+val, q.min, q.max); if (!isFinite(val)) return;
      if (P.editado && q.id !== 'largo' && !UI.avisoRegenerar) {
        if (!confirm('Has retocado los perfiles a mano. Si cambias este parámetro, la forma se vuelve a generar desde la plantilla y se pierden esos retoques.\n\n¿Seguir?')) { num.value = ran.value = P.params[q.id]; return; }
        UI.avisoRegenerar = true;
      }
      P.params[q.id] = val; num.value = ran.value = val;
      aplicarPlantilla(q.id === 'largo');
      if (final) { cambio(q.nombre + ': ' + fmt(val, q.paso < 1 ? 2 : 0)); UI.avisoRegenerar = false; encuadrarSiHaceFalta(); }
      else recalcularPronto();
      $('#avisoEditado').classList.toggle('oculto', !P.editado);
    };
    ran.oninput = () => poner(ran.value, false);
    ran.onchange = () => poner(ran.value, true);
    num.onchange = () => poner(num.value, true);
    cont.appendChild(d);
  });
  $('#avisoEditado').classList.toggle('oculto', !P.editado);
}
function encuadrarSiHaceFalta() { encuadrarPerfil(); encuadrarCostilla(); }

function iniciarPanel() {
  $('#bPlantillaFotos').onclick = () => dialogoNuevo();
  const sp = $('#sPlantilla');
  sp.onchange = () => {
    if (P.editado && !confirm('Se perderán los retoques hechos a mano en los perfiles. ¿Cambiar de plantilla?')) { sp.value = P.plantilla; return; }
    P.plantilla = sp.value; P.params = paramsDefecto(sp.value); P.nombre = PLANTILLAS[sp.value].nombre;
    aplicarPlantilla(); UI.clave = 0;
    if (P.tipo === 'apilado') { ajustesApilado(sp.value); ponerControles(); }
    if (P.tipo === 'costillas') { R = calcular(); autoVarillas(P.varillas.autoN); }
    construirParams(); cambio('Plantilla: ' + PLANTILLAS[sp.value].nombre);
    encuadrarSiHaceFalta(); camara('tres4');
  };
  const sm = $('#cMaterial');
  Object.entries(MATERIALES).forEach(([id, m]) => sm.add(new Option(m.nombre, id)));
  // costillas
  const enlazar = (sel, fn, ev = 'change') => $(sel).addEventListener(ev, fn);
  enlazar('#cGrosor', () => {
    const v = $('#cGrosor').value; $('#filaGrosorOtro').classList.toggle('oculto', v !== 'otro');
    P.costillas.grosor = v === 'otro' ? +$('#cGrosorOtro').value : +v; if (esPlano() && !P.editado) aplicarPlantilla(); cambio('Grosor ' + P.costillas.grosor + ' mm');
  });
  enlazar('#cGrosorOtro', () => { P.costillas.grosor = clamp(+$('#cGrosorOtro').value || 18, 1, 200); if (esPlano() && !P.editado) aplicarPlantilla(); cambio('Grosor ' + P.costillas.grosor + ' mm'); });
  enlazar('#cModo', () => {
    P.costillas.modo = $('#cModo').value;
    // conserva el reparto actual al cambiar de modo
    if (R) { P.costillas.numero = R.n; P.costillas.separacion = Math.round(R.sep * 10) / 10; }
    ponerControles(); cambio();
  });
  enlazar('#cSep', () => { P.costillas.separacion = Math.max(1, +$('#cSep').value || 60); cambio('Separación ' + P.costillas.separacion + ' mm'); });
  enlazar('#cNum', () => { P.costillas.numero = clamp(Math.round(+$('#cNum').value || 2), 2, 400); cambio(P.costillas.numero + ' costillas'); });
  enlazar('#cBase', () => { P.costillas.base = $('#cBase').checked; cambio(); });
  enlazar('#cTope', () => { P.costillas.tope = $('#cTope').checked; $('#filaTope').classList.toggle('oculto', !P.costillas.tope); cambio(); });
  enlazar('#cTopeAlt', () => { P.costillas.topeAlt = Math.max(10, +$('#cTopeAlt').value || 400); cambio(); });
  enlazar('#cMaterial', () => { P.costillas.material = sm.value; $('#filaColor').classList.toggle('oculto', !MATERIALES[sm.value].color); cambio(MATERIALES[sm.value].nombre); });
  enlazar('#cColor', () => { P.costillas.color = $('#cColor').value; cambio(); });
  // varillas
  const V = () => P.varillas;
  enlazar('#vTipo', () => { V().tipo = $('#vTipo').value; $('#filaSepD').classList.toggle('oculto', !conSeparadores()); $('#vSep').closest('label').classList.toggle('oculto', V().tipo === 'madera'); cambio(); });
  enlazar('#vDiam', () => { V().diam = +$('#vDiam').value; if (V().sepD <= V().diam + 4) { V().sepD = V().diam + 12; $('#vSepD').value = V().sepD; } cambio('Varilla Ø ' + V().diam); });
  enlazar('#vHolgura', () => { V().holgura = clamp(+$('#vHolgura').value || 0, 0, 5); cambio(); });
  enlazar('#vMargen', () => { V().margen = clamp(+$('#vMargen').value || 0, 0, 200); cambio(); });
  enlazar('#vTramo', () => { V().tramo = $('#vTramo').value; cambio(); });
  enlazar('#vSep', () => { V().separadores = $('#vSep').checked; $('#filaSepD').classList.toggle('oculto', !conSeparadores()); cambio(); });
  enlazar('#vSepD', () => { V().sepD = clamp(+$('#vSepD').value || 20, 4, 120); cambio(); });
  enlazar('#vSobra', () => { V().sobra = clamp(+$('#vSobra').value || 0, 0, 200); cambio(); });
  enlazar('#vAutoN', () => { V().autoN = clamp(Math.round(+$('#vAutoN').value || 3), 1, 8); });
  $('#bVarAuto').onclick = () => {
    const n = autoVarillas(V().autoN);
    if (!n) { aviso('No hay sitio común para las varillas: baja «Madera al borde» o el diámetro, o usa «Solo donde caben».', 5000); return; }
    cambio(n < V().autoN ? `Solo caben ${n} varillas` : n + ' varillas colocadas');
    if (n < V().autoN) aviso(`Solo hay sitio para ${n} varilla${n > 1 ? 's' : ''} con esa separación.`);
  };
  $('#bVarMas').onclick = () => { UI.modo = UI.modo === 'varilla' ? 'normal' : 'varilla'; VP.pintar(); };
  $('#bVarQuitar').onclick = () => { if (!V().lista.length) return; V().lista = []; UI.varilla = -1; cambio('Varillas quitadas'); };
  // piezas planas
  enlazar('#plHolgura', () => { planoP().holgura = clamp(+$('#plHolgura').value || 0, 0, 3); cambio('Holgura de las uniones ' + fmt(planoP().holgura, 2) + ' mm'); });
  enlazar('#plAsiento', () => { planoP().asiento = $('#plAsiento').checked; cambio(planoP().asiento ? 'Comprobaciones de asiento' : 'Sin comprobaciones de asiento'); });
  enlazar('#plHerraje', () => { planoP().herraje = $('#plHerraje').value; cambio($('#plHerraje').value === 'no' ? 'Cantos con uniones dentadas' : 'Cantos a tope con ' + NOMBRE_HERRAJE[$('#plHerraje').value]); });
  enlazar('#plTubillon', () => { planoP().tubillones = $('#plTubillon').checked; cambio(planoP().tubillones ? 'Con tubillones' : 'Sin tubillones'); });
  enlazar('#plBarrilCiego', () => { planoP().barrilCiego = $('#plBarrilCiego').checked; cambio(planoP().barrilCiego ? 'Tuerca de barril en taladro ciego' : 'Tuerca de barril en taladro pasante'); });
  enlazar('#plFlexion', () => { planoP().flexion = $('#plFlexion').checked; cambio(planoP().flexion ? 'Comprobación de flexión' : 'Sin comprobación de flexión'); });
  enlazar('#plPersona', () => { planoP().persona = clamp(+$('#plPersona').value || 100, 20, 200); cambio('Persona de ' + fmt(planoP().persona) + ' kg'); });
  enlazar('#plCarga', () => { planoP().cargaBalda = clamp(+$('#plCarga').value || 0, 0, 500); cambio('Carga de las baldas ' + fmt(planoP().cargaBalda) + ' kg/m²'); });
  enlazar('#plCunas', () => { planoP().cunas = $('#plCunas').checked; cambio(planoP().cunas ? 'Espigas pasantes con cuña' : 'Espigas sin cuña'); });
  enlazar('#plSolTipo', () => { solapeP().tipo = $('#plSolTipo').value; if (solapeP().tipo === 'tornillos' && solapeP().diam > 6) { solapeP().diam = 4; $('#plSolDiam').value = 4; } else if (solapeP().tipo === 'tacos' && solapeP().diam < 6) { solapeP().diam = 8; $('#plSolDiam').value = 8; } cambio('Solapes con ' + solapeP().tipo); });
  enlazar('#plSolDiam', () => { solapeP().diam = clamp(+$('#plSolDiam').value || 8, 2, 30); cambio('Ø ' + fmt(solapeP().diam, 1) + ' mm'); });
  enlazar('#plSolN', () => { solapeP().n = clamp(Math.round(+$('#plSolN').value || 0), 0, 20); cambio(solapeP().n ? solapeP().n + ' fijaciones por solape' : 'Fijaciones automáticas'); });
  iniciarPiezas();
  // tipo de mueble y retícula
  enlazar('#sTipo', () => {
    const nuevo = $('#sTipo').value, gN = grupoTipo(nuevo);
    if (gN !== grupoDe(P.plantilla) && P.editado && !confirm('Este tipo de mueble usa otras plantillas: se perderán los retoques de los perfiles. ¿Seguir?')) { $('#sTipo').value = P.tipo; return; }
    P.tipo = nuevo;
    if (gN !== grupoDe(P.plantilla)) {
      const id = Object.keys(PLANTILLAS).find(k => grupoDe(k) === gN);
      P.plantilla = id; P.params = paramsDefecto(id); P.nombre = PLANTILLAS[id].nombre; aplicarPlantilla(); UI.clave = 0;
    }
    if (P.tipo === 'radial') { P.costillas.modo = 'numero'; P.costillas.numero = clamp(P.costillas.numero, 3, 48); if (P.costillas.numero > 24) P.costillas.numero = 12;
      if (grosor() > 10 && confirm('Las piezas radiales (lámparas) suelen hacerse con tablero fino. ¿Pasar a contrachapado de 6 mm?')) P.costillas.grosor = 6;
      const tMin = Math.ceil(P.costillas.numero * (grosor() + 1) / Math.PI); if (P.radial.tubo < tMin) P.radial.tubo = tMin; }
    if (P.tipo === 'pared') {
      if (grosor() > 12 && confirm('Los paneles de pared suelen hacerse con lamas de 12 mm, bastante juntas. ¿Pasar a tablero de 12 mm?')) P.costillas.grosor = 12;
      P.costillas.modo = 'separacion';
      if (P.costillas.separacion > 2.5 * grosor()) P.costillas.separacion = Math.round(2.2 * grosor());
    }
    if (P.tipo === 'reticula' && P.costillas.modo === 'separacion' && P.costillas.separacion < 3 * grosor()) P.costillas.separacion = Math.round(Math.max(100, 6 * grosor()));
    if (P.tipo !== 'radial' && P.costillas.modo === 'numero' && grupoDe(P.plantilla) !== 'radial') P.costillas.modo = 'separacion';
    R = calcular();
    if (P.tipo === 'costillas' && !P.varillas.lista.length) autoVarillas(P.varillas.autoN);
    UI.costilla = 0; ponerControles();
    if (P.tipo === 'plano' && !planoP().piezas.length) aplicarPlantilla();
    UI.fab = null;
    if (P.tipo === 'apilado') { ajustesApilado(P.plantilla); R = calcular(); ponerControles(); }
    cambio({ costillas: 'Costillas con varillas', reticula: 'Retícula entrelazada', radial: 'Rebanadas radiales', pared: 'Panel de pared', plano: 'Piezas planas', apilado: 'Figura apilada' }[P.tipo]);
    if (P.tipo === 'apilado') verHuecos(true);
    encuadrarSiHaceFalta(); camara('tres4');
  });
  // relieve: texto o modelo 3D
  llenarLetras();
  const Rl = () => P.relieve;
  enlazar('#sOrigen', () => {
    if (P.tipo !== 'pared') {   // costillas y retícula: plantilla o figura desde un modelo 3D
      P.figura.activa = $('#sOrigen').value === 'figura';
      if (P.figura.activa && !P.figura.malla) { P.figura.activa = false; ponerControles(); $('#sOrigen').value = 'figura'; mostrarSecciones(true); aviso('Carga un modelo 3D o elige uno de ejemplo.'); return; }
      R = calcular(); if (P.tipo === 'costillas') autoVarillas(P.varillas.autoN);
      UI.costilla = 0; ponerControles(); cambio(P.figura.activa ? 'Figura desde un modelo 3D' : 'Forma desde la plantilla'); encuadrarSiHaceFalta(); encuadrarPerfil(); camara('tres4');
      return;
    }
    Rl().fuente = $('#sOrigen').value;
    if (relieveActivo() && P.pared.rastreles && Rl().fondo < P.pared.grueso + 15) Rl().fondo = P.pared.grueso + 15;
    UI.costilla = 0; ponerControles(); cambio({ plantilla: 'Forma desde la plantilla', texto: 'Relieve de texto', modelo: 'Relieve desde un modelo 3D', imagen: 'Relieve desde una imagen' }[Rl().fuente]);
    encuadrarSiHaceFalta(); camara('tres4');
  });
  const num = (sel, k, min = 0) => enlazar(sel, () => { Rl()[k] = Math.max(min, +$(sel).value || 0); cambio(); });
  num('#rlTam', 'tamLetra', 5); num('#rlFondo', 'fondo', 2); num('#rlRelieve', 'relieve'); num('#rlSuave', 'suavizado'); num('#rlOnda', 'ondaAmp'); num('#rlOndas', 'ondas', 0.5); num('#rlInter', 'interlinea', 0.5);
  enlazar('#rlBase', () => { Rl().base = clamp(+$('#rlBase').value || 0, 0, 0.9); cambio(); });
  const medida = (sel, k) => enlazar(sel, () => { Rl()[k] = Math.max(100, +$(sel).value || 500); if (Rl().fuente === 'modelo') reproyectarModelo(); cambio(); encuadrarSiHaceFalta(); camara('tres4'); });
  medida('#rlAncho', 'ancho'); medida('#rlAlto', 'alto');
  enlazar('#rlLetra', () => { Rl().letra = $('#rlLetra').value; cambio(); });
  enlazar('#rlNegrita', () => { Rl().negrita = $('#rlNegrita').checked; cambio(); });
  enlazar('#rlInvertir', () => { Rl().invertir = $('#rlInvertir').checked; cambio(); });
  let tTexto = 0;
  $('#rlTexto').addEventListener('input', () => { clearTimeout(tTexto); tTexto = setTimeout(() => { Rl().texto = $('#rlTexto').value; cambio('Texto'); }, 450); });
  const vista = async () => {
    Rl().vista = $('#rlVista').value; Rl().giro = +$('#rlGiro').value;
    if (Rl().modelo && Rl().modelo.ejemplo) { try { await cargarRecurso('modelos'); } catch (e) { /* sin modelos */ } }
    if (reproyectarModelo()) cambio('Vista del modelo'); else aviso('Para cambiar la vista, vuelve a cargar el modelo (el proyecto guarda solo su relieve).', 5000);
  };
  enlazar('#rlVista', vista); enlazar('#rlGiro', vista);
  $('#bCargarModelo').onclick = () => {
    const f = $('#fModelo'); f.value = '';
    f.onchange = () => {
      const a = f.files[0]; if (!a) return;
      aviso('Leyendo ' + esc(a.name) + '…');
      const rd = new FileReader();
      rd.onload = () => { try { const n = cargarModelo(rd.result, a.name); ponerControles(); cambio('Modelo: ' + a.name); encuadrarSiHaceFalta(); camara('tres4'); aviso(`${esc(a.name)}: ${n.toLocaleString('es-ES')} triángulos`); } catch (e) { aviso('⚠ ' + esc(e.message), 5000); } };
      rd.readAsArrayBuffer(a);
    };
    f.click();
  };
  $('#bModeloEjemplo').onclick = () => dialogoModelos(false);
  $('#bImagenEjemplo').onclick = dialogoImagenes;
  // figura desde un modelo 3D (costillas y retícula)
  const Fg = () => P.figura;
  const reFigura = (txt) => { R = calcular(); if (P.tipo === 'costillas') autoVarillas(P.varillas.autoN); ponerControles(); cambio(txt); encuadrarSiHaceFalta(); encuadrarPerfil(); camara('tres4'); };
  enlazar('#fgAlto', () => { Fg().alto = clamp(+$('#fgAlto').value || 800, esApilado() ? 20 : 100, 5000); if (esApilado() && P.params) { P.params.alto = Fg().alto; construirParams(); } reFigura('Alto de la figura'); });
  enlazar('#fgEje', () => { Fg().eje = $('#fgEje').value; reFigura(Fg().eje === 'z' ? 'Cortes de delante a atrás' : 'Cortes de lado a lado'); });
  enlazar('#fgUnir', () => { Fg().unir = $('#fgUnir').checked; CACHE_SEC.clave = ''; reFigura(Fg().unir ? 'Unir trozos sueltos' : 'Solo el trozo mayor'); });
  enlazar('#fgMin', () => { Fg().minArea = clamp(+$('#fgMin').value || 0, 0, 60); reFigura('Costillas pequeñas'); });
  enlazar('#fgGiro', () => { Fg().giro = +$('#fgGiro').value; reFigura('Giro de la figura'); });
  $('#bFigCargar').onclick = () => {
    const f = $('#fModelo'); f.value = '';
    f.onchange = () => {
      const a = f.files[0]; if (!a) return;
      aviso('Leyendo ' + esc(a.name) + '…');
      const rd = new FileReader();
      rd.onload = () => { try { const m = cargarFiguraTriangulos(leerMalla(rd.result, a.name), a.name); reFigura('Figura: ' + a.name); aviso(`${esc(a.name)}: ${m.original.toLocaleString('es-ES')} triángulos${m.nt < m.original ? ` (reducido a ${m.nt.toLocaleString('es-ES')})` : ''}`, 4000); } catch (e) { aviso('⚠ ' + esc(e.message), 5000); } };
      rd.readAsArrayBuffer(a);
    };
    f.click();
  };
  $('#bFigEjemplo').onclick = () => dialogoModelos(true);
  $('#bConvertirPerfiles').onclick = dialogoConvertir;
  // figura apilada: capas y llaves
  const Ap = () => apiladoP();
  enlazar('#apCorte', () => { Ap().corte = $('#apCorte').value; cambio('Capas cortadas ' + NOMBRE_CORTE[Ap().corte]); });
  enlazar('#apMin', () => { Ap().minArea = Math.max(0, +$('#apMin').value || 0); cambio('Trozos de menos de ' + fmt(Ap().minArea) + ' mm² fuera'); });
  enlazar('#apLado', () => { Ap().lado = clamp(+$('#apLado').value || 8, 2, 500); });
  enlazar('#apHolgura', () => { Ap().holgura = clamp(+$('#apHolgura').value || 0, 0, 5); cambio('Holgura de las llaves ' + fmt(Ap().holgura, 2) + ' mm'); });
  enlazar('#apMargen', () => { Ap().margen = clamp(+$('#apMargen').value || 0, 0, 200); cambio('Material alrededor de las llaves ' + fmt(Ap().margen, 1) + ' mm'); });
  enlazar('#apGrabar', () => { Ap().grabar = $('#apGrabar').checked; cambio(Ap().grabar ? 'Con el contorno de la capa de encima grabado' : 'Sin grabar el contorno de encima'); });
  enlazar('#apHilo', () => { Ap().hilo = $('#apHilo').checked; cambio(Ap().hilo ? 'Con entrada del hilo a los huecos' : 'Sin entrada del hilo'); });
  enlazar('#apAnchoHilo', () => { Ap().anchoHilo = clamp(+$('#apAnchoHilo').value || 1, 0.2, 5); cambio('Corte del hilo de ' + fmt(Ap().anchoHilo, 1) + ' mm'); });
  const llave = f => { if (!window.ClipperLib) { aviso('⚠ Falta assets/js/clipper.js'); return; } P.huecos = P.huecos || []; P.huecos.push(llaveNueva(f)); UI.hueco = P.huecos.length - 1; cambio(f === 'tri' ? 'Llave triangular' : 'Llave cuadrada'); verHuecos(true); };
  $('#bLlaveCuad').onclick = () => llave('cuad'); $('#bLlaveTri').onclick = () => llave('tri');
  $('#bLlavesAuto').onclick = () => {
    const n = colocarLlavesAuto();
    if (!n) { aviso('No hay sitio común para las llaves: baja su lado o el material alrededor.', 5000); return; }
    UI.hueco = P.huecos.length - 1; cambio(n === 1 ? 'Solo cabe una llave' : 'Llaves colocadas'); verHuecos(true);
    if (n === 1) aviso('Solo cabe una llave: la zona común a las capas es pequeña.');
  };
  $('#bSimplificar').onclick = dialogoSimplificar;
  $('#bPerfilDXF').onclick = dialogoPerfilDXF;
  $$('.bLetra').forEach(bt => bt.onclick = () => {
    const destino = bt.closest('#caCampos') ? 'capa' : 'texto', f = $('#fLetra'); f.value = '';
    f.onchange = () => {
      const a = f.files[0]; if (!a) return;
      cargarLetraArchivo(a).then(nombre => {
        if (destino === 'capa') P.relieve.capa.letra = nombre; else P.relieve.letra = nombre;
        llenarLetras(); ponerControles(); cambio('Letra: ' + nombre); aviso('Letra cargada: ' + esc(nombre) + '. Se guarda dentro del proyecto.', 4000);
      }).catch(e => aviso('⚠ ' + esc(e.message || 'No se puede leer esa letra'), 5000));
    };
    f.click();
  });
  // texto añadido encima del relieve
  const Ca = () => P.relieve.capa;
  enlazar('#caActiva', () => { Ca().activa = $('#caActiva').checked; $('#caCampos').classList.toggle('oculto', !Ca().activa); cambio(Ca().activa ? 'Texto añadido' : 'Sin texto añadido'); });
  let tCapa = 0;
  $('#caTexto').addEventListener('input', () => { clearTimeout(tCapa); tCapa = setTimeout(() => { Ca().texto = $('#caTexto').value; cambio('Texto añadido'); }, 450); });
  enlazar('#caLetra', () => { Ca().letra = $('#caLetra').value; cambio(); });
  enlazar('#caNegrita', () => { Ca().negrita = $('#caNegrita').checked; cambio(); });
  enlazar('#caModo', () => { Ca().modo = $('#caModo').value; cambio(); });
  [['#caTam', 'tamLetra', 5, 3000], ['#caRelieve', 'relieve', 0, 500], ['#caX', 'x', 0, 100], ['#caY', 'y', 0, 100]].forEach(([s, k, a, b]) => enlazar(s, () => { Ca()[k] = clamp(+$(s).value || 0, a, b); cambio(); }));
  enlazar('#rlGama', () => { Rl().gama = clamp(+$('#rlGama').value || 1, 0.2, 5); cambio(); });
  $('#bAjustarImagen').onclick = () => { if (!Rl().imagen) { aviso('Carga antes una imagen.'); return; } ajustarAltoImagen(); ponerControles(); cambio('Alto según la imagen'); encuadrarSiHaceFalta(); camara('tres4'); };
  $('#bCargarImagen').onclick = () => {
    const f = $('#fImagen'); f.value = '';
    f.onchange = () => {
      const a = f.files[0]; if (!a) return;
      cargarImagenArchivo(a, true).then(r => { ponerControles(); cambio('Imagen: ' + a.name); encuadrarSiHaceFalta(); camara('tres4'); aviso(`${esc(a.name)}: ${r.w} × ${r.h} px`); })
        .catch(e => aviso('⚠ ' + esc(e.message), 5000));
    };
    f.click();
  };
  enlazar('#paOrient', () => { Rl().orient = $('#paOrient').value; cambio(Rl().orient === 'h' ? 'Lamas horizontales' : 'Lamas verticales'); encuadrarSiHaceFalta(); camara('tres4'); });
  // planta curva
  enlazar('#plForma', () => { P.planta.forma = $('#plForma').value; mostrarSecciones(); cambio('Planta ' + $('#plForma').selectedOptions[0].text.toLowerCase()); camara('tres4'); });
  enlazar('#plRadio', () => { P.planta.radio = Math.max(150, +$('#plRadio').value || 2500); cambio(); });
  enlazar('#plSentido', () => { P.planta.sentido = +$('#plSentido').value; cambio(); });
  enlazar('#plAmp', () => { P.planta.amplitud = Math.max(0, +$('#plAmp').value || 0); cambio(); });
  enlazar('#plOndas', () => { P.planta.ondas = clamp(+$('#plOndas').value || 1, 0.5, 4); cambio(); });
  // radial
  enlazar('#raNum', () => { P.costillas.numero = clamp(Math.round(+$('#raNum').value || 12), 3, 120); cambio(P.costillas.numero + ' costillas'); });
  enlazar('#raTubo', () => { P.radial.tubo = Math.max(4, +$('#raTubo').value || 20); cambio(); });
  enlazar('#raHolTubo', () => { P.radial.holguraTubo = Math.max(0, +$('#raHolTubo').value || 0); cambio(); });
  enlazar('#raDiscos', () => { P.radial.discos = clamp(Math.round(+$('#raDiscos').value || 0), 0, 6); cambio(); });
  enlazar('#raRDisco', () => { P.radial.rDisco = Math.max(0, +$('#raRDisco').value || 0); cambio(); });
  enlazar('#raHolgura', () => { P.radial.holgura = clamp(+$('#raHolgura').value || 0, 0, 3); cambio(); });
  // pared
  enlazar('#paNum', () => { P.pared.rastreles = clamp(Math.round(+$('#paNum').value || 0), 0, 10); cambio(); });
  enlazar('#paAlto', () => { P.pared.alto = Math.max(10, +$('#paAlto').value || 45); cambio(); });
  enlazar('#paGrueso', () => { P.pared.grueso = Math.max(5, +$('#paGrueso').value || 20); cambio(); });
  enlazar('#paMargen', () => { P.pared.margen = Math.max(0, +$('#paMargen').value || 0); cambio(); });
  // partir las lamas
  const Pt = () => (P.pared.partir = Object.assign({ modo: 'no', alturas: '', largoMax: 0, junta: 'tope', sombra: 8, patron: 'alineado', desfase: 300, rastreles: true }, P.pared.partir || {}));
  enlazar('#ptModo', () => { Pt().modo = $('#ptModo').value; cambio(Pt().modo === 'no' ? 'Lamas enteras' : 'Lamas partidas'); ponerPartir(); });
  enlazar('#ptAlturas', () => { Pt().alturas = $('#ptAlturas').value; cambio(); ponerPartir(); });
  enlazar('#ptMax', () => { Pt().largoMax = Math.max(0, +$('#ptMax').value || 0); cambio(); ponerPartir(); });
  enlazar('#ptJunta', () => { Pt().junta = $('#ptJunta').value; cambio(); ponerPartir(); });
  enlazar('#ptSombra', () => { Pt().sombra = clamp(+$('#ptSombra').value || 8, 1, 200); cambio(); ponerPartir(); });
  enlazar('#ptPatron', () => { Pt().patron = $('#ptPatron').value; cambio(); ponerPartir(); });
  enlazar('#ptDesfase', () => { Pt().desfase = Math.max(0, +$('#ptDesfase').value || 0); cambio(); ponerPartir(); });
  enlazar('#ptRast', () => { Pt().rastreles = $('#ptRast').checked; cambio(); ponerPartir(); });
  // dividir en módulos a lo ancho (o a lo alto)
  const Md = () => (P.pared.modulos = Object.assign({ modo: 'no', n: 2, medidas: '', hueco: 0 }, P.pared.modulos || {}));
  enlazar('#mdModo', () => { Md().modo = $('#mdModo').value; cambio(Md().modo === 'no' ? 'Panel de una pieza' : 'Panel en módulos'); ponerPartir(); });
  enlazar('#mdN', () => { Md().n = clamp(Math.round(+$('#mdN').value || 2), 2, 20); cambio(); ponerPartir(); });
  enlazar('#mdMedidas', () => { Md().medidas = $('#mdMedidas').value; cambio(); ponerPartir(); });
  enlazar('#mdHueco', () => { Md().hueco = clamp(+$('#mdHueco').value || 0, 0, 2000); cambio(); ponerPartir(); encuadrarSiHaceFalta(); });
  enlazar('#paHolgura', () => { P.pared.holgura = clamp(+$('#paHolgura').value || 0, 0, 3); cambio(); });
  // montaje de la pared: rastreles o listones ranurados
  enlazar('#paMontaje', () => {
    P.pared.montaje = $('#paMontaje').value; const Rn = ranuradoP();
    if (relieveActivo() && Rl().fondo < grosor() + (P.pared.montaje === 'ranurado' ? 15 : P.pared.grueso - grosor() + 15)) Rl().fondo = P.pared.montaje === 'ranurado' ? grosor() + 15 : P.pared.grueso + 15;
    ponerMontaje(); cambio(P.pared.montaje === 'ranurado' ? 'Listones ranurados' : 'Rastreles');
  });
  // contorno curvo de la pared
  enlazar('#ctActivo', () => { const C = contornoP(); C.activo = $('#ctActivo').checked; ponerContorno(); cambio(C.activo ? 'Contorno curvo' : 'Pared entera'); if (C.activo && !UI.vistaHuecos) verHuecos(true); else if (UI.vistaHuecos) encuadrarHuecos(); });
  enlazar('#ctModo', () => { const C = contornoP(); C.modo = $('#ctModo').value; if (C.modo === 'paralelas' && !(C.banda > 0)) C.banda = Math.round(dimsContorno()[1] * .65 / 5) * 5; ponerContorno(); cambio(C.modo === 'paralelas' ? 'Curvas paralelas' : 'Curvas libres'); });
  enlazar('#ctBanda', () => { contornoP().banda = Math.max(40, +$('#ctBanda').value || 40); cambio(); });
  $('#ctEditar').onclick = () => { if (!UI.vistaHuecos) verHuecos(true); else encuadrarHuecos(); };
  $('#ctReset').onclick = () => { curvasContornoDefecto(contornoP()); ponerContorno(); cambio('Curvas de partida'); };
  const rn = (id, k, f) => enlazar(id, () => { ranuradoP()[k] = f(+$(id).value); $('#filaRnAInt').classList.toggle('oculto', !ranuradoP().intermedios); cambio(); });
  rn('#rnInf', 'anchoInf', v => Math.max(20, v || 150)); rn('#rnSup', 'anchoSup', v => Math.max(20, v || 60));
  rn('#rnInt', 'intermedios', v => clamp(Math.round(v || 0), 0, 8)); rn('#rnAInt', 'anchoInt', v => Math.max(20, v || 60));
  rn('#rnEsp', 'espiga', v => Math.max(8, v || 40)); rn('#rnMInf', 'margenInf', v => Math.max(0, v || 0)); rn('#rnMSup', 'margenSup', v => Math.max(0, v || 0));
  rn('#rnVuelo', 'vuelo', v => Math.max(0, v || 0)); rn('#rnHol', 'holgura', v => clamp(v || 0, 0, 3)); rn('#rnMax', 'largoMax', v => Math.max(300, v || 2400));
  enlazar('#paVer', () => { P.pared.verPared = $('#paVer').checked; construir3D(); });
  enlazar('#cClaves3d', () => { P.vista.claves = $('#cClaves3d').checked; construirClaves3D(); });
  enlazar('#rNum', () => { P.reticula.num = clamp(Math.round(+$('#rNum').value || 1), 1, 20); cambio(P.reticula.num + ' largueros'); });
  enlazar('#rMargen', () => { P.reticula.margen = Math.max(0, +$('#rMargen').value || 0); cambio(); });
  enlazar('#rVuelo', () => { P.reticula.vuelo = Math.max(0, +$('#rVuelo').value || 0); cambio(); });
  enlazar('#rHolgura', () => { P.reticula.holgura = clamp(+$('#rHolgura').value || 0, 0, 3); cambio(); });
  enlazar('#rArriba', () => { P.reticula.xArriba = $('#rArriba').value === '1'; cambio(); });
  // maqueta
  enlazar('#mActiva', () => { P.maqueta.activa = $('#mActiva').checked; cambio(P.maqueta.activa ? 'Maqueta 1:' + P.maqueta.escala : 'Tamaño real'); });
  enlazar('#mEscala', () => { P.maqueta.escala = +$('#mEscala').value; cambio('Maqueta 1:' + P.maqueta.escala); });
  enlazar('#mGrosor', () => { P.maqueta.grosor = clamp(+$('#mGrosor').value || 3, 0.5, 20); cambio(); });
  enlazar('#mDiam', () => { P.maqueta.diam = clamp(+$('#mDiam').value || 3, 0.5, 20); cambio(); });
  enlazar('#mHolgura', () => { P.maqueta.holgura = clamp(+$('#mHolgura').value || 0, 0, 2); cambio(); });
  // claves
  $('#kPos').onchange = () => {
    const k = claveActual(); k.x = clamp(+$('#kPos').value || 0, 0, P.largo); P.editado = true;
    UI.clave = clavesOrdenadas().indexOf(k); cambio('Clave movida');
  };
  $('#bClaveMas').onclick = () => {
    const c = piezaSel(); if (!c || c.z) { aviso('Selecciona antes una costilla (no un larguero).'); return; }
    const x = Math.round(c.x * 10) / 10;
    if (P.claves.some(k => Math.abs(k.x - x) < 1)) { aviso('Ya hay un perfil clave en esa costilla.'); return; }
    const nueva = { x, pts: perfilEn(x).map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]) };
    P.claves.push(nueva); P.editado = true; UI.clave = clavesOrdenadas().indexOf(nueva); cambio('Clave añadida en la costilla ' + (c.i + 1));
  };
  $('#bClaveMenos').onclick = () => {
    if (P.claves.length <= 1) { aviso('Tiene que quedar al menos un perfil clave.'); return; }
    const k = claveActual(); P.claves.splice(P.claves.indexOf(k), 1); UI.clave = Math.max(0, UI.clave - 1); P.editado = true; cambio('Clave quitada');
  };
  $('#bClaveCopia').onclick = () => {
    const k = claveActual(); P.claves.forEach(o => { if (o !== k) o.pts = clonar(k.pts); }); P.editado = true; cambio('Perfil copiado en todas las claves');
  };
  $('#kInterp').onchange = () => { P.interp = $('#kInterp').value; cambio(); };
  // vista 3D
  $('#rExplosion').oninput = () => { P.vista.explosion = +$('#rExplosion').value; colocarExplosion(); if (P.vista.fantasma) { construirFantasma(); pedirRender(); } };
  $('#cFantasma').onchange = () => { P.vista.fantasma = $('#cFantasma').checked; construirFantasma(); pedirRender(); };
  $('#cVarillas3d').onchange = () => { P.vista.varillas = $('#cVarillas3d').checked; colocarExplosion(); };
  $('#cRasante').onchange = () => { P.vista.rasante = $('#cRasante').checked; $('#rRasante').classList.toggle('oculto', !P.vista.rasante); luces3D(); };
  $('#rRasante').oninput = () => { P.vista.rasAng = +$('#rRasante').value; luces3D(); };
  $('#cResalta').onchange = () => { P.vista.resalta = $('#cResalta').checked; resaltar3D(); };
  // distribución
  $$('[data-dist]').forEach(b => b.onclick = () => {
    $$('[data-dist]').forEach(o => o.classList.toggle('activo', o === b));
    $('#vistas').className = 'vistas ' + b.dataset.dist;
  });
  $('#bPanelIzq').onclick = () => { const a = $('#app').classList.toggle('sin-izq'); $('#bPanelIzq').textContent = a ? '▶' : '◀'; };
  $('#bPanelDer').onclick = () => { const a = $('#app').classList.toggle('sin-der'); $('#bPanelDer').textContent = a ? '◀' : '▶'; };
  // apartados plegables
  $$('.panel section > h3').forEach(h => h.addEventListener('click', ev => { if (ev.target === h || ev.target.parentElement === h) h.parentElement.classList.toggle('plegada'); }));
}

// pone los controles con los valores del proyecto
// plantillas del grupo del tipo de mueble
function llenarPlantillas() {
  const sp = $('#sPlantilla'), g = grupoTipo(P.tipo); sp.innerHTML = '';
  Object.entries(PLANTILLAS).forEach(([id, pl]) => { if ((pl.grupo || 'lineal') === g) sp.add(new Option(pl.nombre, id)); });
  sp.value = P.plantilla;
}
// enseña los apartados de cada tipo de mueble
function mostrarSecciones(forzarFigura) {
  const t = P.tipo, ap = t === 'apilado';
  $('#secVarillas').classList.toggle('oculto', t !== 'costillas');
  $('#secReticula').classList.toggle('oculto', t !== 'reticula');
  $('#secPlanta').classList.toggle('oculto', t !== 'costillas');
  $('#secApilado').classList.toggle('oculto', !ap); $('#secMaqueta').classList.toggle('oculto', ap);
  ['#filaFgEje', '#filaFgMin', '#filaFgUnir'].forEach(s => $(s).classList.toggle('oculto', ap));
  $('#secRadial').classList.toggle('oculto', t !== 'radial');
  $('#secPared').classList.toggle('oculto', t !== 'pared');
  const pl = t === 'plano';
  $('#secPlano').classList.toggle('oculto', !pl); $('#secPiezas').classList.toggle('oculto', !pl);
  $('#bMontaje').classList.toggle('oculto', !pl);
  ['#cVarillas3d', '#cClaves3d', '#cFantasma'].forEach(s => $(s).closest('label').classList.toggle('oculto', pl || (ap && s !== '#cFantasma')));
  $('#titCostillas').textContent = pl ? 'Tablero' : ap ? 'Tablero o plancha' : t === 'pared' ? 'Lamas' : 'Costillas';
  $('#titLista').textContent = pl ? 'Piezas' : ap ? 'Capas' : t === 'pared' ? 'Lamas' : 'Costillas';
  ['#cBase', '#cTope'].forEach(s => $(s).closest('label').classList.toggle('oculto', pl || ap)); $('#resCost').classList.toggle('oculto', pl || ap);
  $$('.filaArco').forEach(f => f.classList.toggle('oculto', P.planta.forma !== 'arco'));
  $$('.filaS').forEach(f => f.classList.toggle('oculto', P.planta.forma !== 's'));
  const rad = t === 'radial';
  $('#cModo').closest('label').classList.toggle('oculto', rad || pl || ap);
  $('#filaSep').classList.toggle('oculto', rad || pl || ap || P.costillas.modo !== 'separacion');
  $('#filaNum').classList.toggle('oculto', rad || pl || ap || P.costillas.modo !== 'numero');
  if (pl || ap) $('#filaTope').classList.add('oculto');
  $('#kPosTit').textContent = rad ? 'Posición (°)' : 'Posición (mm)';
  // relieve (paneles de pared)
  const rel = relieveActivo(), fig = figuraActiva() || ap || (!!forzarFigura && t !== 'pared' && t !== 'radial'), calc = !!(rel || (fig && !ap)), Rl = P.relieve;
  $('#filaOrigen').classList.toggle('oculto', t === 'radial' || pl || ap);
  [...$('#sOrigen').options].forEach(o => { o.hidden = t === 'pared' ? o.value === 'figura' : !['plantilla', 'figura'].includes(o.value); });
  $('#filaPlantilla').classList.toggle('oculto', calc); $('#bPlantillaFotos').classList.toggle('oculto', calc); $('#params').classList.toggle('oculto', calc); $('#descPlantilla').classList.toggle('oculto', calc);
  $('#secRelieve').classList.toggle('oculto', !rel); $('#secFigura').classList.toggle('oculto', !fig); $('#bConvertirPerfiles').classList.toggle('oculto', !(rel || figuraActiva()));
  $('#relTexto').classList.toggle('oculto', Rl.fuente !== 'texto'); $('#relModelo').classList.toggle('oculto', Rl.fuente !== 'modelo'); $('#relImagen').classList.toggle('oculto', Rl.fuente !== 'imagen');
  $('#secClaves').classList.toggle('oculto', calc || pl || ap);
  $('#sClave').classList.toggle('oculto', calc || pl || ap); $('#bEsquina').classList.toggle('oculto', calc || ap); $('#infoClave').classList.toggle('oculto', calc || pl || ap);
}
// campos de «Partir las lamas» (se enseñan los que hacen falta)
function ponerPartir() {
  { const Md = Object.assign({ modo: 'no', n: 2, medidas: '' }, P.pared.modulos || {}), hor = (P.relieve || {}).orient === 'h';
    $('#mdTit').textContent = hor ? 'Dividir a lo alto (filas)' : 'Dividir a lo ancho (columnas)';
    $('#mdMedTit').textContent = hor ? 'Altos (mm, desde abajo)' : 'Anchos (mm, desde la izquierda)';
    $('#mdModo').value = Md.modo; $('#mdN').value = Md.n; if (document.activeElement !== $('#mdMedidas')) $('#mdMedidas').value = Md.medidas || '';
    $('#filaMdN').classList.toggle('oculto', Md.modo !== 'iguales'); $('#filaMdMedidas').classList.toggle('oculto', Md.modo !== 'medidas');
    $('#filaMdHueco').classList.toggle('oculto', Md.modo === 'no'); $('#mdHueco').value = Md.hueco || '';
    const ms = (R && R.modulosPared) || [];
    $('#mdInfo').textContent = Md.modo !== 'no' && ms.length > 1 ? `${ms.length} módulos: ${ms.map((m, j) => `M${j + 1} ${fmt(m.ancho)} mm (${m.n} lamas)`).join(' · ')}. Cada corte va al hueco entre dos lamas más cercano.` : '';
    $('#mdInfo').classList.toggle('oculto', !$('#mdInfo').textContent); }
  const Pp = Object.assign({ modo: 'no', alturas: '', largoMax: 0, junta: 'tope', sombra: 8, patron: 'alineado', desfase: 300, rastreles: true }, P.pared.partir || {}), hor = (P.relieve || {}).orient === 'h';
    $('#ptModo').value = Pp.modo; $('#ptCampos').classList.toggle('oculto', Pp.modo === 'no');
    if (document.activeElement !== $('#ptAlturas')) $('#ptAlturas').value = Pp.alturas || '';
    $('#ptAlturasTit').textContent = hor ? 'Juntas a (mm desde la izquierda)' : 'Juntas a (mm desde abajo)';
    $('#filaPtAlturas').classList.toggle('oculto', Pp.modo !== 'alturas'); $('#filaPtMax').classList.toggle('oculto', Pp.modo !== 'auto');
    $('#ptMax').value = Pp.largoMax || ''; $('#ptJunta').value = Pp.junta; $('#ptSombra').value = Pp.sombra; $('#filaPtSombra').classList.toggle('oculto', Pp.junta !== 'sombra');
    $('#ptPatron').value = Pp.patron; $('#ptDesfase').value = Pp.desfase; $('#filaPtDesfase').classList.toggle('oculto', Pp.patron === 'alineado');
    $('#ptRast').checked = Pp.rastreles !== false; $('#filaPtRast').classList.toggle('oculto', Pp.patron !== 'alineado');
}
function ponerControles() {
  llenarPlantillas(); llenarLetras(); refrescarHuecos();
  const C = P.costillas, V = P.varillas;
  const op = [...$('#cGrosor').options].map(o => o.value);
  if (op.includes(String(C.grosor))) { $('#cGrosor').value = String(C.grosor); $('#filaGrosorOtro').classList.add('oculto'); }
  else { $('#cGrosor').value = 'otro'; $('#cGrosorOtro').value = C.grosor; $('#filaGrosorOtro').classList.remove('oculto'); }
  $('#cModo').value = C.modo; $('#cSep').value = C.separacion; $('#cNum').value = C.numero;
  $('#filaSep').classList.toggle('oculto', C.modo !== 'separacion'); $('#filaNum').classList.toggle('oculto', C.modo !== 'numero');
  $('#cBase').checked = C.base; $('#cTope').checked = C.tope; $('#cTopeAlt').value = C.topeAlt; $('#filaTope').classList.toggle('oculto', !C.tope);
  $('#cMaterial').value = C.material; $('#cColor').value = C.color; $('#filaColor').classList.toggle('oculto', !MATERIALES[C.material].color);
  $('#vTipo').value = V.tipo; $('#vDiam').value = String(V.diam); $('#vHolgura').value = V.holgura; $('#vMargen').value = V.margen;
  $('#vTramo').value = V.tramo; $('#vSep').checked = V.separadores; $('#vSepD').value = V.sepD; $('#vSobra').value = V.sobra; $('#vAutoN').value = V.autoN;
  $('#filaSepD').classList.toggle('oculto', !conSeparadores()); $('#vSep').closest('label').classList.toggle('oculto', V.tipo === 'madera');
  $('#kInterp').value = P.interp;
  $('#sTipo').value = P.tipo; const Rt = P.reticula; $('#rNum').value = Rt.num; $('#rMargen').value = Rt.margen; $('#rVuelo').value = Rt.vuelo; $('#rHolgura').value = Rt.holgura; $('#rArriba').value = Rt.xArriba !== false ? '1' : '0';
  const Pl = P.planta; $('#plForma').value = Pl.forma; $('#plRadio').value = Pl.radio; $('#plSentido').value = String(Pl.sentido === -1 ? -1 : 1); $('#plAmp').value = Pl.amplitud; $('#plOndas').value = Pl.ondas;
  const Ra = P.radial; $('#raNum').value = P.costillas.numero; $('#raTubo').value = Ra.tubo; $('#raHolTubo').value = Ra.holguraTubo; $('#raDiscos').value = Ra.discos; $('#raRDisco').value = Ra.rDisco; $('#raHolgura').value = Ra.holgura;
  ponerPartir();
  $('#plHolgura').value = planoP().holgura; $('#plCunas').checked = !!planoP().cunas; $('#plAsiento').checked = planoP().asiento !== false; $('#plFlexion').checked = planoP().flexion !== false; $('#plHerraje').value = planoP().herraje || 'no'; $('#plTubillon').checked = planoP().tubillones !== false; $('#plBarrilCiego').checked = planoP().barrilCiego !== false; $('#plTubillon').disabled = $('#plHerraje').value === 'no'; $('#plBarrilCiego').disabled = $('#plHerraje').value !== 'barril'; $('#plPersona').value = planoP().persona; $('#plCarga').value = planoP().cargaBalda; $('#plSolTipo').value = solapeP().tipo; $('#plSolDiam').value = solapeP().diam; $('#plSolN').value = solapeP().n; $('#pzRejilla').value = $('#kRejilla').value;
  ponerMontaje();
  const Pa = P.pared; $('#paNum').value = Pa.rastreles; $('#paAlto').value = Pa.alto; $('#paGrueso').value = Pa.grueso; $('#paMargen').value = Pa.margen; $('#paHolgura').value = Pa.holgura; $('#paVer').checked = Pa.verPared;
  $('#cClaves3d').checked = P.vista.claves !== false;
  const Fg = P.figura; $('#fgAlto').value = Fg.alto; $('#fgEje').value = Fg.eje; $('#fgGiro').value = String(Fg.giro || 0); $('#fgMin').value = Fg.minArea; $('#fgUnir').checked = Fg.unir !== false;
  $('#fgInfo').textContent = Fg.malla ? `Modelo: ${Fg.malla.nombre} (${Fg.malla.nt.toLocaleString('es-ES')} triángulos${Fg.malla.original > Fg.malla.nt ? ', reducido de ' + Fg.malla.original.toLocaleString('es-ES') : ''}).` + (figuraActiva() ? ` La figura mide ${fmt(mallaFigura().largo)} × ${fmt(mallaFigura().ancho)} × ${fmt(mallaFigura().alto)} mm.` : '') : 'Sin modelo. Carga un STL u OBJ: cada costilla será un corte de verdad del modelo.';
  const Rl = P.relieve; $('#sOrigen').value = P.tipo === 'pared' ? Rl.fuente : (figuraActiva() ? 'figura' : 'plantilla'); $('#paOrient').value = Rl.orient || 'v';
  { const A = apiladoP(); $('#apCorte').value = A.corte; $('#apMin').value = A.minArea; $('#apLado').value = A.lado; $('#apHolgura').value = A.holgura; $('#apMargen').value = A.margen;
    $('#apGrabar').checked = !!A.grabar; $('#apHilo').checked = !!A.hilo; $('#apAnchoHilo').value = A.anchoHilo; $('#filaApHilo').classList.toggle('oculto', !A.hilo);
    if (esApilado()) { const m = apiladoActivo() ? mallaFigura() : null, nL = (R && R.llaves || []).filter(l => l.k0 >= 0).length;
      $('#apInfo').innerHTML = m ? `<b>${R ? R.capas : 0}</b> capas de <b>${fmt(grosor(), 1)}</b> mm · <b>${R ? R.n : 0}</b> piezas · figura de ${fmt(m.ancho)} × ${fmt(m.fondo)} × ${fmt(m.alto)} mm · <b>${nL}</b> llave${nL === 1 ? '' : 's'}` : 'Sin modelo: carga uno en «Figura (modelo 3D)».';
      if (m) $('#fgInfo').textContent = `Modelo: ${P.figura.malla.nombre} (${P.figura.malla.nt.toLocaleString('es-ES')} triángulos). La figura mide ${fmt(m.ancho)} × ${fmt(m.fondo)} × ${fmt(m.alto)} mm (ancho × fondo × alto).`; } }
  $('#rlTexto').value = Rl.texto; $('#rlLetra').value = Rl.letra; $('#rlNegrita').checked = Rl.negrita; $('#rlTam').value = Rl.tamLetra; $('#rlInter').value = Rl.interlinea;
  $('#rlVista').value = Rl.vista; $('#rlGiro').value = String(Rl.giro || 0); $('#rlBase').value = Rl.base;
  $('#rlAncho').value = Rl.ancho; $('#rlAlto').value = Rl.alto; $('#rlFondo').value = Rl.fondo; $('#rlRelieve').value = Rl.relieve; $('#rlSuave').value = Rl.suavizado; $('#rlInvertir').checked = Rl.invertir; $('#rlOnda').value = Rl.ondaAmp; $('#rlOndas').value = Rl.ondas;
  $('#rlModeloInfo').textContent = Rl.modelo ? `Modelo: ${Rl.modelo.nombre}` + (Rl.modelo.triangulos ? ` (${Rl.modelo.triangulos.toLocaleString('es-ES')} triángulos)` : '') + (mallaVigente() || Rl.modelo.ejemplo ? '' : '. El proyecto guarda su relieve; para cambiar la vista, vuelve a cargarlo.') : 'Sin modelo. Carga un STL u OBJ (rostro, figura, logo en 3D…).';
  $('#rlGama').value = Rl.gama || 1;
  const Ca = Rl.capa; $('#caActiva').checked = Ca.activa; $('#caCampos').classList.toggle('oculto', !Ca.activa); $('#caTexto').value = Ca.texto; $('#caLetra').value = Ca.letra;
  $('#caNegrita').checked = Ca.negrita; $('#caTam').value = Ca.tamLetra; $('#caRelieve').value = Ca.relieve; $('#caModo').value = Ca.modo; $('#caX').value = Ca.x; $('#caY').value = Ca.y;
  $('#rlImagenInfo').textContent = Rl.imagen ? `Imagen: ${Rl.imagen.nombre} (${Rl.imagen.w} × ${Rl.imagen.h} px). Lo blanco sale más.` : 'Sin imagen. Carga una foto o un dibujo: lo blanco sale más y lo negro queda en el fondo.';
  mostrarSecciones();
  const M = P.maqueta; $('#mActiva').checked = M.activa; $('#mEscala').value = String(M.escala); $('#mGrosor').value = M.grosor; $('#mDiam').value = M.diam; $('#mHolgura').value = M.holgura;
  $('#rExplosion').value = P.vista.explosion; $('#cFantasma').checked = P.vista.fantasma; $('#cVarillas3d').checked = P.vista.varillas; $('#cResalta').checked = P.vista.resalta; $('#cRasante').checked = !!P.vista.rasante; $('#rRasante').value = P.vista.rasAng || 30; $('#rRasante').classList.toggle('oculto', !P.vista.rasante);
  construirParams();
}

function costillaDeClave() {
  if (!R || formaCalculada() || P.tipo === 'radial') return;
  const k = clavesOrdenadas()[UI.clave]; if (!k) return;
  let mej = -1, md = Infinity; R.costillas.forEach((c, j) => { if (!c.ok) return; const d = Math.abs(c.x - k.x); if (d < md) { md = d; mej = j; } });
  if (mej >= 0 && md <= Math.max(grosor(), (R.sep || 0) / 2) && mej !== UI.costilla) { UI.costilla = mej; refrescarCostilla(); encuadrarCostilla(); resaltar3D(); const li = $('#listaCost').children[mej]; if (li) li.scrollIntoView({ block: 'nearest' }); }
}
function refrescarClaves() {
  const C = clavesOrdenadas(); UI.clave = clamp(UI.clave, 0, C.length - 1);
  const s = $('#sClave'); s.innerHTML = '';
  C.forEach((k, i) => s.add(new Option(`Perfil clave ${i + 1}`, i)));
  s.value = UI.clave;
  const k = C[UI.clave];
  $('#infoClave').textContent = P.tipo === 'radial' ? `a ${fmt(k.x, 1)}°` : `en x = ${fmt(k.x)} mm (${fmt(k.x / P.largo * 100)} %)`;
  if (G.modelo) construirClaves3D();
  $('#kPos').value = k.x;
  $('#nClaves').textContent = C.length;
  const ul = $('#listaClaves'); ul.innerHTML = '';
  C.forEach((o, i) => {
    const li = document.createElement('li'); li.className = i === UI.clave ? 'sel' : '';
    li.innerHTML = `<span class="icono">◆</span><span class="nom">Perfil clave ${i + 1}</span><span class="pos">${P.tipo === 'radial' ? '' : 'x '}${textoPos(o.x)}</span>`;
    li.onclick = () => { UI.clave = i; UI.punto = -1; refrescarClaves(); VP.pintar(); costillaDeClave(); };
    ul.appendChild(li);
  });
  $('#avisoEditado').classList.toggle('oculto', !P.editado);
}

function refrescarListas() {
  // resumen del reparto
  if (esPlano()) { const nM = R.uniones.filter(u => u.tipo === 'media').length, nC = R.uniones.filter(u => u.tipo === 'caja').length;
    const nD = R.uniones.filter(u => u.tipo === 'dentada').length, nS = R.uniones.filter(u => u.tipo === 'solape').length, nF = R.uniones.reduce((s, u) => s + (u.puntos || []).length, 0);
    $('#plResumen').innerHTML = `<b>${R.n}</b> piezas · <b>${nM}</b> a media madera · <b>${nC}</b> en caja pasante` + (nD ? ` · <b>${nD}</b> dentadas` : '') + (nS ? ` · <b>${nS}</b> solapes con <b>${nF}</b> ${solapeP().tipo}` : '') + ` · ranuras y cajas de <b>${fmt(grosor() + planoP().holgura, 2)}</b> mm`; }
  $('#resCost').innerHTML = P.tipo === 'radial' ? `<b>${R.n}</b> costillas cada <b>${fmt(R.sep, 1)}°</b> · junto al tubo quedan <b>${fmt(Math.max(0, R.hueco), 1)}</b> mm entre ellas`
    : `<b>${R.n}</b> ${P.tipo === 'pared' ? 'lamas' : 'costillas'} · separación <b>${fmt(R.sep, 1)}</b> mm · hueco <b>${fmt(Math.max(0, R.hueco), 1)}</b> mm`;
  // costillas y largueros
  const ret = P.tipo === 'reticula';
  $('#nCost').textContent = R.n + (R.otras.length ? ' + ' + R.otras.length : '');
  const malas = new Set(); R.avisos.forEach(a => { if (a.tipo === 'error') R.varillas.forEach(v => v.fallan.forEach(i => malas.add(i))); });
  if (esPlano()) { R.costillas.forEach(c => { if (!c.ok || !c.uniones.length) malas.add(c.i); }); (R.ranurasMal || []).forEach(p => malas.add(p.i)); (R.pisan || []).forEach(q => malas.add(q[0])); }
  else if (P.tipo === 'costillas') R.costillas.forEach(c => { if (!c.ok || (P.varillas.lista.length && c.nVar === 0)) malas.add(c.i); });
  else if (!ret) { R.costillas.forEach(c => { if (!c.ok) malas.add(c.i); }); (R.ranurasMal || []).forEach(p => malas.add(p.i)); (R.discosMal || []).forEach(d => malas.add(d.i)); (R.rastrelesMal || []).forEach(i => malas.add(i)); }
  else { R.costillas.forEach(c => { if (!c.ok || !c.ranuras.length) malas.add(c.i); }); (R.ranurasMal || []).forEach(p => malas.add(p.i)); }
  const ul = $('#listaCost'); ul.innerHTML = '';
  [...R.costillas, ...R.otras].forEach(c => {
    const li = document.createElement('li'); li.className = c.i === UI.costilla ? 'sel' : '';
    li.innerHTML = `<span class="icono">${malas.has(c.i) ? '<span class="mal">!</span>' : c.plano ? { lado: '◧', frente: '▭', horizontal: '▱' }[c.plano] : c.disco ? '◎' : c.liston ? '▭' : c.z ? '▬' : '▮'}</span><span class="nom">${c.nombre}</span><span class="med">${c.ok ? fmt(c.caja.w) + ' × ' + fmt(c.caja.h) : 'vacía'}</span>`;
    li.onclick = () => selCostilla(c.i);
    ul.appendChild(li);
  });
  // avisos
  const av = $('#avisos'); av.innerHTML = '';
  R.avisos.forEach(a => {
    const li = document.createElement('li'); li.className = a.tipo; li.textContent = a.txt;
    if (a.cost != null) { li.dataset.cost = a.cost; li.title = 'Ver la pieza'; li.onclick = () => selCostilla(a.cost); }
    av.appendChild(li);
  });
  $('#nAvisos').textContent = R.avisos.filter(a => a.tipo === 'error' || a.tipo === 'atencion').length;
  // resumen (siempre a tamaño real)
  const cm = calcularCompra(), largoV = cm.varillas.reduce((a, v) => a + v.largo, 0);
  $('#resumen').innerHTML = `<table>
    <tr><td>Medidas totales</td><td>${(G.dims || [0, 0, 0]).map(v => fmt(v)).join(' × ')} mm</td></tr>
    <tr><td>${esPlano() ? 'Piezas' : esApilado() ? 'Capas' : P.tipo === 'pared' ? 'Lamas' : 'Costillas'}</td><td>${esApilado() ? `${R.capas} de ${fmt(grosor(), 1)} mm (${R.n} piezas)` : `${R.n} de ${fmt(grosor(), 1)} mm`}</td></tr>
    <tr><td>Superficie de tablero</td><td>${fmt(cm.area / 1e6, 2)} m²</td></tr>
    <tr><td>Tableros ${fmt(cm.tablero[0])}×${fmt(cm.tablero[1])}</td><td>${cm.nTableros}</td></tr>
    ${esPlano() ? `<tr><td>Uniones a media madera</td><td>${R.uniones.filter(u => u.tipo === 'media').length}</td></tr><tr><td>Espigas en caja pasante</td><td>${R.uniones.filter(u => u.tipo === 'caja').length}</td></tr><tr><td>Ancho de ranuras y cajas</td><td>${fmt(grosor() + planoP().holgura, 2)} mm</td></tr>`
    : esApilado() ? (R.llaves || []).filter(l => l.k0 >= 0).map(l => `<tr><td>Llave L${l.n} (${nombreLlave(l.h)})</td><td>${listonLlave(l)} × ${fmt(l.largo)} mm</td></tr>`).join('') + `<tr><td>Material</td><td>${esc(MATERIALES[P.costillas.material].nombre)}</td></tr>`
    : P.tipo === 'radial' ? `<tr><td>Tubo central</td><td>Ø ${fmt(P.radial.tubo)} mm</td></tr><tr><td>Discos de unión</td><td>${R.discos.length}</td></tr>`
    : P.tipo === 'pared' ? `<tr><td>Rastreles ${fmt(P.pared.alto)} × ${fmt(P.pared.grueso)}</td><td>${R.rastreles.length} de ${fmt(P.largo)} mm</td></tr>`
    : ret ? `<tr><td>Largueros</td><td>${R.largueros.length} de ${fmt(grosor(), 1)} mm</td></tr>
    <tr><td>Cruces a media madera</td><td>${R.cruces.length}</td></tr>
    <tr><td>Ancho de las ranuras</td><td>${fmt(grosor() + P.reticula.holgura, 2)} mm</td></tr>` : `
    <tr><td>${esc(VARILLA_TIPOS[P.varillas.tipo].nombre)} Ø${P.varillas.diam}</td><td>${cm.varillas.length} · ${fmt(largoV)} mm</td></tr>
    ${cm.nSep ? `<tr><td>Separadores Ø${P.varillas.sepD} × ${cm.sepMax - cm.sepMin > 0.2 ? fmt(cm.sepMin) + '–' + fmt(cm.sepMax) : fmt(cm.sepMin, 1)}</td><td>${cm.nSep}</td></tr>` : ''}
    ${cm.nTuercas ? `<tr><td>Tuercas y arandelas M${P.varillas.diam}</td><td>${cm.nTuercas}</td></tr>` : ''}
    <tr><td>Broca para los agujeros</td><td>Ø ${fmt(P.varillas.diam + P.varillas.holgura, 1)} mm</td></tr>`}
  </table>`;
  mostrarSecciones();
  if (ret) { const mz = R.largueros.reduce((m, z) => Math.max(m, z.caja.w), 0); $('#resRet').innerHTML = `<b>${R.largueros.length}</b> largueros (hasta ${fmt(mz)} mm de largo) · <b>${R.cruces.length}</b> cruces · ranura de <b>${fmt(grosor() + P.reticula.holgura, 2)}</b> mm`; }
  // maqueta
  const M = P.maqueta;
  $('#secMaqueta').classList.toggle('activa', M.activa);
  $('#maqCtl').classList.toggle('oculto', !M.activa);
  $('#bFabricar').innerHTML = '<span>🪚</span><span class="txt"> Fabricar</span>' + (M.activa ? '<span class="barra-maq">1:' + M.escala + '</span>' : '');
  if (M.activa) {
    const cf = calcularCompraFab(), mayor = R.costillas.reduce((m, c) => c.ok && c.caja.w * c.caja.h > m.w * m.h ? c.caja : m, { w: 0, h: 0 }), k = 1 / M.escala;
    $('#resMaq').innerHTML = `Mueble de <b>${(G.dims || [0, 0, 0]).map(v => fmt(v * k)).join(' × ')}</b> mm · ` + (P.tipo === 'radial' ? '' : `separación <b>${fmt(cf.sep, 1)}</b> mm · hueco <b>${fmt(Math.max(0, cf.hueco), 1)}</b> mm · `) + ` costilla mayor ${fmt(mayor.w * k)} × ${fmt(mayor.h * k)} mm · <b>${cf.nTableros}</b> tablero${cf.nTableros === 1 ? '' : 's'} de ${fmt(cf.tablero[0])} × ${fmt(cf.tablero[1])}`;
  }
  $('#version').textContent = 'v' + VERSION;
  document.title = (P.nombre ? P.nombre + ' — ' : '') + 'Made-rebanadas';
}

// compra del mueble a tamaño real, aunque esté activa la maqueta
function calcularCompra() {
  const a = P.maqueta.activa; P.maqueta.activa = false;
  try { return calcularCompraFab(); } finally { P.maqueta.activa = a; }
}

// convertir texto, modelo, imagen o figura en perfiles clave, eligiendo cuántos perfiles y cuántos puntos
function dialogoConvertir() {
  const fig = figuraActiva(), que = fig ? 'la figura' : ({ texto: 'el texto', modelo: 'el modelo 3D', imagen: 'la imagen' }[P.relieve.fuente] || 'el relieve');
  const nCost = R ? R.costillas.filter(c => c.ok).length : 2, maxK = Math.max(2, Math.min(60, nCost));
  modal('✏ Convertir en perfiles editables', `
    <p>Se va a convertir ${que} en <b>perfiles clave</b>, para que puedas mover, añadir o quitar puntos y perfiles a mano.</p>
    <label class="fila" title="Uno por ${fig ? 'costilla' : 'lama'} reproduce la forma exacta; con menos, las de en medio se calculan mezclando">Perfiles clave <input type="number" id="cvK" min="2" max="${maxK}" step="1" value="${maxK}"></label>
    <p class="nota">Hay ${nCost} ${fig ? 'costillas' : 'lamas'}: con ${maxK} perfiles, uno en cada una (como mucho 60). Con menos perfiles es más fácil de editar; las piezas de en medio se calculan mezclando los de los lados.</p>
    <label class="fila" title="Menos puntos = más fácil de editar, pero la forma se suaviza">Puntos por perfil <input type="number" id="cvN" min="6" max="90" step="1" value="${fig ? 20 : 16}"></label>
    <p class="nota">Con 12 a 24 puntos suele bastar. Se quitan primero los puntos que menos cambian la forma. Después puedes simplificar más con «✂ Simplificar puntos».</p>
    <div style="margin-top:8px;padding:8px 10px;border-left:4px solid #d9822b;background:rgba(217,130,43,.12);border-radius:4px">⚠ <b>Este cambio no se puede revertir</b>: ya no podrás volver a ${que} ni cambiar sus medidas (solo con ↶ Deshacer, antes de cerrar). Si quieres conservarlo, guarda antes una copia del proyecto.</div>`,
    [['✏ Convertir', () => {
      const k = clamp(Math.round(+$('#cvK').value || maxK), 2, maxK), np = clamp(Math.round(+$('#cvN').value || 20), 6, 90);
      cerrarModal();
      const n = fig ? convertirFiguraEnPerfiles(k) : convertirRelieveEnPerfiles(k); if (!n) return;
      const pts = simplificarPerfiles(np);
      UI.clave = Math.floor(n / 2); UI.punto = -1;
      R = calcular();
      if (P.tipo === 'costillas' && R.varillas && R.varillas.some(v => v.fallan && v.fallan.length)) autoVarillas(P.varillas.autoN);   // las varillas que ya no caben se recolocan
      ponerControles(); cambio(`Convertido en ${n} perfiles de ${pts} puntos`); encuadrarSiHaceFalta(); encuadrarPerfil(); camara('tres4');
      aviso(`Convertido en ${n} perfiles clave de ${pts} puntos. Ya puedes editar los puntos en la vista del perfil.`, 5000);
    }, true]]);
}
// quitar puntos a todos los perfiles clave a la vez
function dialogoSimplificar() {
  if (formaCalculada() || !P.claves.length) return;
  const n0 = P.claves[0].pts.length, min = Math.max(3, P.esquinas.filter(Boolean).length + 2);
  modal('✂ Simplificar puntos', `
    <p>Los perfiles clave tienen ahora <b>${n0} puntos</b> cada uno. Elige con cuántos quedarse: se quitan a la vez en todos los perfiles, primero los que menos cambian la forma. Las esquinas no se quitan.</p>
    <label class="fila">Puntos por perfil <input type="number" id="smN" min="${min}" max="${n0}" step="1" value="${Math.max(min, Math.round(n0 / 2))}"></label>
    <p class="nota">Se puede deshacer con ↶.</p>`,
    [['✂ Simplificar', () => {
      const n = simplificarPerfiles(+$('#smN').value || n0); cerrarModal(); UI.punto = -1;
      R = calcular();
      if (P.tipo === 'costillas' && R.varillas && R.varillas.some(v => v.fallan && v.fallan.length)) autoVarillas(P.varillas.autoN); ponerControles(); cambio(`Perfiles de ${n} puntos`); aviso(`Perfiles simplificados: ${n} puntos cada uno.`);
    }, true]]);
}

/* ---------- piezas planas: la pieza seleccionada ---------- */
function refrescarPiezaSel() {
  if (!esPlano()) return;
  const ps = planoP().piezas, k = UI.costilla, p = ps[k]; if (!p) return;
  $('#pzNombre').value = p.nombre || ''; $('#pzPlano').value = p.plano; $('#pzPos').value = p.c;
  $('#pzPosTit').textContent = `Posición en ${PLANOS[p.plano].normal} (mm)`; $('#pzGiro').value = +p.giro || 0; $('#pzEje').value = p.eje || 'abajo';
  $('#pzGiroTit').textContent = 'Inclinación (°; + ' + { frente: 'arriba hacia delante', lado: 'arriba hacia x−', horizontal: 'baja por delante' }[p.plano] + ')';
  const par = p.igualA != null && ps[p.igualA] ? ps[p.igualA] : null, hijos = ps.filter(q => q.igualA === k);
  const ig = $('#pzIgual'); ig.classList.toggle('oculto', !par && !hijos.length);
  ig.textContent = par ? `Igual que «${par.nombre}»: al mover sus puntos cambian las dos.` : hijos.length ? `«${hijos.map(q => q.nombre).join('», «')}» ${hijos.length > 1 ? 'son iguales' : 'es igual'} que esta: al mover sus puntos cambian todas.` : '';
  $('#pzSeparar').disabled = !par;
}
// pasa la pieza k a tener su propio contorno (deja de ser igual que otra)
function separarPieza(k) {
  const ps = planoP().piezas, p = ps[k]; if (!p || p.igualA == null) return;
  const src = piezaFuente(k); p.pts = clonar(src.pts); p.esq = clonar(src.esq || src.pts.map(() => true)); delete p.igualA;
}
function iniciarPiezas() {
  const pz = () => planoP().piezas[UI.costilla];
  $('#pzNombre').onchange = () => { const p = pz(); if (!p) return; p.nombre = $('#pzNombre').value.trim() || p.nombre; cambio('Nombre: ' + p.nombre); };
  $('#pzPlano').onchange = () => { const p = pz(); if (!p) return; p.plano = $('#pzPlano').value; P.editado = true; cambio('Dirección: ' + PLANOS[p.plano].nombre.toLowerCase()); };
  $('#pzPos').onchange = () => { const p = pz(); if (!p) return; const v = +$('#pzPos').value; if (!isFinite(v)) return; p.c = Math.round(v * 10) / 10; P.editado = true; cambio('Posición de ' + p.nombre + ': ' + fmt(p.c) + ' mm'); };
  $('#pzGiro').onchange = () => { const p = pz(); if (!p) return; const v = clamp(+$('#pzGiro').value || 0, -60, 60); if (v) p.giro = Math.round(v * 10) / 10; else delete p.giro; P.editado = true; cambio(p.nombre + ': inclinación ' + fmt(v, 1) + '°'); };
  $('#pzEje').onchange = () => { const p = pz(); if (!p) return; p.eje = $('#pzEje').value; delete p.pivote; P.editado = true; cambio(p.nombre + ': gira por ' + $('#pzEje').selectedOptions[0].textContent.toLowerCase()); };
  $('#pzRejilla').onchange = () => { $('#kRejilla').value = $('#pzRejilla').value; };
  $('#pzNueva').onclick = () => {
    const ps = planoP().piezas, b = R && R.bbox ? R.bbox : [[-200, 200], [0, 400], [-150, 150]];
    const w = Math.max(100, Math.round((b[0][1] - b[0][0]) * 0.6)), h = Math.max(60, Math.round((b[1][1] - b[1][0]) * 0.3)), yc = Math.round((b[1][0] + b[1][1]) / 2);
    ps.push({ nombre: 'Pieza ' + (ps.length + 1), plano: 'frente', c: 0, pts: [[-w / 2, yc - h / 2], [w / 2, yc - h / 2], [w / 2, yc + h / 2], [-w / 2, yc + h / 2]], esq: [true, true, true, true] });
    P.editado = true; cambio('Pieza nueva'); selCostilla(ps.length - 1);
  };
  $('#pzCopiar').onclick = () => {
    const ps = planoP().piezas, p = pz(); if (!p) return;
    const src = piezaFuente(UI.costilla), q = { nombre: p.nombre + ' (copia)', plano: p.plano, giro: p.giro || 0, c: Math.round((p.c + Math.max(60, 3 * grosor())) * 10) / 10, pts: clonar(src.pts), esq: clonar(src.esq || src.pts.map(() => true)) };
    ps.push(q); P.editado = true; cambio('Pieza copiada'); selCostilla(ps.length - 1);
  };
  $('#pzSimetrica').onclick = () => {
    const ps = planoP().piezas, k = UI.costilla, p = pz(); if (!p) return;
    const ctr = R && R.bbox ? (R.bbox[PLANOS[p.plano].n][0] + R.bbox[PLANOS[p.plano].n][1]) / 2 : 0, c2 = Math.round((2 * ctr - p.c) * 10) / 10;
    if (Math.abs(c2 - p.c) < grosor()) { aviso('Esta pieza está en el centro: su simétrica caería en el mismo sitio. Muévela antes (Posición).', 5000); return; }
    const base = p.igualA != null ? p.igualA : k;
    ps.push(Object.assign({ nombre: p.nombre + ' (simétrica)', plano: p.plano, c: c2, igualA: base }, p.giro ? { giro: -p.giro, eje: p.eje, pivote: p.pivote } : {}));
    P.editado = true; cambio('Pieza simétrica'); selCostilla(ps.length - 1);
  };
  $('#pzSeparar').onclick = () => { const p = pz(); if (!p || p.igualA == null) return; separarPieza(UI.costilla); P.editado = true; cambio(p.nombre + ': contorno propio'); refrescarPiezaSel(); };
  $('#pzQuitar').onclick = () => {
    const ps = planoP().piezas, k = UI.costilla, p = pz(); if (!p) return;
    if (ps.length <= 1) { aviso('Tiene que quedar al menos una pieza.'); return; }
    if (!confirm(`¿Quitar «${p.nombre}»?`)) return;
    ps.forEach((q, j) => { if (q.igualA === k) separarPieza(j); });
    ps.splice(k, 1); ps.forEach(q => { if (q.igualA != null && q.igualA > k) q.igualA--; });
    UI.costilla = Math.max(0, k - 1); UI.piezaVista = -1; P.editado = true; cambio('Pieza quitada'); selCostilla(UI.costilla);
  };
  $('#pzDXF').onclick = dialogoPiezaDXF;
}
function dialogoPiezaDXF() {
  const k = UI.costilla, p = planoP().piezas[k]; if (!p) return;
  pedirDXF((r, nombre) => {
    const L0 = r.lazos[0], cb = cajaDe(L0), src = piezaFuente(k), act = cajaDe(curvaCerrada(src.pts, src.esq || src.pts.map(() => true)));
    modal('📐 Contorno de la pieza desde un DXF o SVG', `
      <p class="nota"><b>${esc(nombre)}</b>: contorno de ${fmt(cb.w, 1)} × ${fmt(cb.h, 1)} mm con ${L0.length.toLocaleString('es-ES')} puntos${r.lazos.length > 1 ? ` (hay ${r.lazos.length} contornos cerrados: se usa el mayor)` : ''}.${r.aviso ? `<br>⚠ ${esc(r.aviso)}` : ''}</p>
      <p class="nota">Pasa a ser el contorno de <b>${esc(p.nombre)}</b>${p.igualA != null || planoP().piezas.some(q => q.igualA === k) ? ' (y de las piezas iguales a ella)' : ''}. En su plano, la horizontal es ${PLANOS[p.plano].ejes[0]} y la vertical ${PLANOS[p.plano].ejes[1]}.</p>
      <label class="fila">Medidas <select id="dxEsc"><option value="real">Las del dibujo (mm reales)</option><option value="ancho">Ajustar al ancho de la pieza de ahora</option></select></label>
      <label class="fila chk"><input type="checkbox" id="dxCentrar" checked> En el sitio de la pieza de ahora (mismo centro y misma base)</label>
      <label class="fila" title="Si el contorno tiene muchos puntos, se quitan primero los que menos cambian la forma">Dejar como mucho (puntos) <input type="number" id="dxPts" value="${Math.min(150, L0.length)}" min="4" max="2000" step="10"></label>`,
      [['✔ Traer el contorno', () => {
        let L = simplificarLazo(L0, clamp(+$('#dxPts').value || 150, 4, 2000));
        const kk = $('#dxEsc').value === 'ancho' && cb.w > 0.1 ? act.w / cb.w : 1;
        L = L.map(q => [q[0] * kk, q[1] * kk]);
        if ($('#dxCentrar').checked) { const c2 = cajaDe(L), dx = (act.x0 + act.w / 2) - (c2.x0 + c2.w / 2), dy = act.y0 - c2.y0; L = L.map(q => [q[0] + dx, q[1] + dy]); }
        // los tramos curvos del dibujo ya vienen con muchos puntos: todos como esquina (tramos rectos), así no se deforma
        src.pts = L.map(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]); src.esq = L.map(() => true);
        P.editado = true; cerrarModal(); cambio('Contorno desde ' + nombre); UI.piezaVista = -1; selCostilla(k);
      }, true]]);
  });
}

// pared: campos del montaje elegido (rastreles o listones ranurados)
function ponerContorno() {
  const C = P.pared.contorno || CONTORNO_DEF;
  $('#ctActivo').checked = !!C.activo; $('#ctModo').value = C.modo === 'paralelas' ? 'paralelas' : 'libres'; $('#ctBanda').value = C.banda;
  $('#ctCampos').classList.toggle('oculto', !C.activo); $('#filaCtBanda').classList.toggle('oculto', C.modo !== 'paralelas');
}
function ponerMontaje() {
  ponerContorno();
  const ran = P.pared.montaje === 'ranurado', Rn = ranuradoP();
  $('#paMontaje').value = ran ? 'ranurado' : 'rastreles';
  $('#paRanCampos').classList.toggle('oculto', !ran); $('#paRastCampos').classList.toggle('oculto', ran);
  $('#rnInf').value = Rn.anchoInf; $('#rnSup').value = Rn.anchoSup; $('#rnInt').value = Rn.intermedios; $('#rnAInt').value = Rn.anchoInt; $('#rnEsp').value = Rn.espiga;
  $('#rnMInf').value = Rn.margenInf; $('#rnMSup').value = Rn.margenSup; $('#rnVuelo').value = Rn.vuelo; $('#rnHol').value = Rn.holgura; $('#rnMax').value = Rn.largoMax;
  $('#filaRnAInt').classList.toggle('oculto', !Rn.intermedios);
}
