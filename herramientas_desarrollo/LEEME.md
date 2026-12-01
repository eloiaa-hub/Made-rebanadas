# Herramientas de desarrollo

No hacen falta para usar el programa: solo para cambiarlo.

| Archivo | Para qué |
|---|---|
| `src/01_base.js` … `src/09_inicio.js` | El código del programa en partes. `assets/js/app.js` es su unión, en orden |
| `construir.bat` / `construir.sh` | Une las partes en `../assets/js/app.js` (Windows / Linux o Mac) |
| `entry.js` + `package.json` | Empaqueta Three.js y sus añadidos (OrbitControls, RoomEnvironment…) en `../assets/js/three-bundle.js`, sin módulos: `npm install` y `npm run three` |
| `texturas.py` | Genera las maderas y las almas de tablero (`python texturas.py ../assets/texturas`; necesita numpy, scipy y Pillow). Son las mismas que usa Boceto a Render 3D |
| `../assets/texturas/pbr/` | Maderas escaneadas (Poly Haven, CC0) de las caras del 3D: color 2048 px recoloreado al tono de la biblioteca, relieve y rugosidad 1024 px. Vienen del conjunto pbr de Boceto a Render 3D (su `recolorear_maderas.py` hace el recoloreado); el LEEME de la carpeta dice el origen de cada una |

## Partes del código

| Parte | Contenido |
|---|---|
| `01_base.js` | Utilidades, materiales, estado del proyecto |
| `02_geometria.js` | Curvas de los perfiles, mezcla entre perfiles clave, recortes, costillas, varillas, comprobaciones, colocación automática de varillas |
| `02b_reticula.js` | Retícula entrelazada: largueros sacados del volumen, cruces y ranuras a media madera, comprobaciones |
| `fuentes/` | Modelos de fuera ya reducidos y orientados (Y arriba, mirando a +Z): `busto_mujer.stl`; `modelos.py` lo incluye |
| `modelos.py` | Genera los STL y las imágenes en grises de ejemplo (`assets/modelos/modelos.js`, `assets/imagenes/imagenes.js`) (numpy y scikit-image) |
| `modelos_figuras.py` | Genera el conejo y el moái de las figuras apiladas (`conejo.stl`, `moai.stl`) y los añade a `assets/modelos/modelos.js` sin tocar los demás (después de `modelos.py`, si se vuelve a ejecutar) |
| `02f_huecos.js` | Huecos: formas, restas con Clipper, trozos (12a, 12b), muebles insertados (tableros), rastreles cortados y avisos |
| `02g_dxf.js` | Lectura de DXF de texto (LINE, ARC, CIRCLE, ELLIPSE, LWPOLYLINE y POLYLINE con bulge, SPLINE): contornos cerrados para huecos libres y perfiles clave; también SVG (`leerSVG`: path con curvas y arcos, rect, circle, ellipse, polygon, polyline, line, transform) |
| `04b_huecos.js` | Vista ▦ Huecos (frente del panel o perfil) y apartado Huecos del panel |
| `02e_figura.js` | Figuras de pie: malla guardada en el proyecto (int16/uint32 en base64), cortes por planos, unión de trozos con puentes (rejilla) y conversión a perfiles clave |
| `02d_relieve.js` | Relieve de pared: mapa de alturas desde un texto (canvas) o un modelo STL/OBJ/GLB/PLY (z-buffer; `leerMalla`, `leerGLTF`, `leerPLY`), perfil de cada lama, lamas horizontales |
| `02c_disposicion.js` | Dónde va cada costilla (recta, curva, radial, pared), varillas curvas, tubo y discos, rastreles, comprobaciones de radial y pared |
| `02h_plano.js` | Piezas planas (flat-pack): cada pieza con su plano (`lado`, `frente`, `horizontal`), su posición y su contorno; busca los cruces y hace las uniones (media madera, caja pasante con `rectCaja`, solape de piezas paralelas pegadas con tacos o tornillos repartidos por `puntosFijacion`, esquinas dentadas y espigas en T con `finCanto` y `aplicarDientes`, cuñas), piezas inclinadas (`marcoPieza`, `cruceGeneral`: gira el contorno para poner la recta de cruce vertical), comprobaciones de asiento y vuelco (`analisisAsiento`), flexión de asientos y baldas (`analisisFlexion`, `MECANICA`), uniones a tope con herraje (`ponerHerraje`, `datosHerraje`: perno y tuerca de barril o excéntrica; taladros con profundidad y `cantos`), comprobaciones, posición 3D (`basePieza`) |
| `07f_prueba.js` | Pieza de prueba de holgura: retal con ranuras y cajas de varios anchos (`geoPrueba`), DXF y SVG |
| `02k_contorno.js` | Contorno curvo de la pared: curvas de abajo y arriba (Hermite por sus puntos, guardados en proporción), recorte de cada lama (`recortarContorno`) y avisos. Su edición está en `04b_huecos.js` (`dibujarContorno`, `cercaContorno`) |
| `02j_ranurado.js` | Paneles de pared con listones ranurados: alturas de los listones (`alturasListones`), espigas de las lamas con Clipper (`paredRanurado`), piezas de los listones con sus ranuras y tramos (`construirListones`) y avisos |
| `02i_apilado.js` | Figuras apiladas (planos seriados): capas horizontales del modelo (`calcularApilado`, `regionCapa`: centro, por fuera o por dentro), llaves de alineación (huecos con `llave`, tramo de capas en `LLAVE_RANGO`, `colocarLlavesAuto`), entrada del hilo, grabado de la capa de encima, avisos y plantillas (`ajustesApilado`) |
| `07h_ficha.js` | Ficha de práctica para alumnos: enunciado (`hojaEnunciado`), rúbrica (`hojaRubrica`), textos por defecto y ventana; usa `planoPDF(F)` |
| `07g_presupuesto.js` | Tiempo de mecanizado (largo de corte × pasadas, entradas, taladros, tableros) y presupuesto (`calcularPresupuesto`, ventana, CSV, hoja del plano) |
| `03_plantillas.js` | Plantillas paramétricas (banco, tumbona, pouf, mesa, estantería, libre…; las de piezas planas devuelven `piezas`) |
| `04_editor2d.js` | Editor del perfil clave y vista de la costilla |
| `05_tres.js` | Vista 3D (Three.js) |
| `06_panel.js` | Paneles, recálculo y resumen |
| `07_fabricacion.js` | Maqueta a escala, colocación en tableros, DXF, SVG, despiece y CSV |
| `07b_plano.js` | Escritor de PDF propio y plano de montaje (con las vistas acotadas: `capturaOrto`, `hojaVistas`) |
| `07c_anidador.js` | Ventana del Anidador y paso de las costillas (formato .json del Calcador) |
| `07d_cnc.js` | Hueso de perro y ajuste de rectas y arcos (bulge) para el DXF, el SVG y el Anidador |
| `07e_exportar3d.js` | Guardar el mueble montado en STL binario, OBJ + MTL (una pieza por objeto), GLB (glTF 2.0 con materiales y texturas incrustadas, `exportarGLB`) o SolidCraft (`.sc`: ZIP sin comprimir con `container.json`, `document.json` y `blobs/<sha256>.mesh` en formato `SCMESH01`; o JSON plano con las mallas dentro). Suelda y cierra las mallas (`soldarMalla`, `taparAgujeros`) |
| `08_archivo.js` | Ventanas, deshacer, guardar, abrir, ejemplos |
| `09_inicio.js` | Arranque, botones y teclado |

## Miniaturas de las plantillas

`node miniaturas.js` (con Playwright) carga cada plantilla y cada ejemplo, fotografía la vista 3D sin perfiles ni resaltado y guarda `assets/miniaturas/<id>.jpg` (plantillas) y `ej_<nombre>.jpg` (ejemplos; el nombre sale de `slugEjemplo`), a 336 px de ancho. Hay que ejecutarlo otra vez si se añade o cambia una plantilla o un ejemplo.

## Pruebas y rendimiento

`window.MadeRebanadas` expone `calcular()` y `construir3D()`, que devuelven lo que han tardado en ms. Las cachés que hay que vaciar si cambias su cálculo: `c._etq` (punto de la etiqueta de cada pieza, en `puntoEtiqueta`), `CACHE_FIG`, `CACHE_SEC` y `CACHE_POLI` (figuras, en `02e_figura.js`). Antes de publicar conviene cargar todos los ejemplos con planta en arco y en S, maqueta, un hueco, lamas horizontales y figura (eje z) y comprobar que no hay errores y que salen el DXF, el SVG, el 3D y el plano.

## Anidador

`../assets/anidador/anidador.html` es el Anidador de la Suite CNC con un añadido al final: con `?desde=rebanadas` avisa `anidador-listo` al programa y recibe `rebanadas-piezas` (`piezas`: proyectos del Calcador, uno por costilla, con su contorno exterior y los agujeros como contornos interiores; `tablero`: largo, ancho, grosor, margen). Si se actualiza el Anidador, hay que volver a pegar ese bloque.

Desde la v10 del Anidador (Made-rebanadas 1.7.1) los cambios de parámetros llaman a `marcarPendiente()` en lugar de `todo()`: el anidamiento solo se calcula con **▶ Calcular** (`#btnCalcular`), con Intro, al recibir piezas o abrir archivos, al mover piezas a mano y, antes de exportar, si estaba pendiente. `sincronizarTipico()` deja en «Medida típica» el tablero que coincide con el largo, el ancho y el grosor.

## Formato del proyecto (.json)

- `largo`: mm a lo largo del mueble (eje X).
- `claves`: perfiles clave `{ x, pts: [[u, v], …] }`; todos con el mismo número de puntos.
- `esquinas`: por punto, `true` = esquina, `false` = curva.
- `costillas`: grosor, reparto (`separacion` o `numero`), recortes de base y techo, material.
- `varillas`: tipo, diámetro, holgura, madera al borde, separadores y `lista` de posiciones `[u, v]`.
- `tipo`: `costillas` (con varillas), `reticula`, `radial`, `pared` o `plano`. En `radial`, la posición de los perfiles clave (`x`) es un ángulo de 0 a 360°. En `plano` los perfiles clave no se usan (queda uno de relleno).
- `plano`: `holgura` de las uniones, `cunas` (espigas pasantes con cuña), `asiento` (hacer las comprobaciones de asiento), `solape` = `{tipo (tacos o tornillos), diam, n (0 = auto)}` y `piezas` = `[{nombre, plano (lado, frente, horizontal), c (posición del centro del tablero en x, z o y), pts [[a, b]…], esq [bool…], giro (°, opcional), eje (abajo, arriba, centro) o pivote (b)} | {nombre, plano, c, igualA: índice}]` (las de `igualA` usan el contorno de otra pieza).
- `planta`: forma (`recta`, `arco`, `s`), radio, sentido, amplitud y ondas.
- `radial`: Ø del tubo, holgura, número y radio de los discos (0 = automático), holgura de las ranuras.
- `pared`: `montaje` (`rastreles` o `ranurado`); número, alto, grueso, margen y holgura de los rastreles; `ranurado` = `{anchoInf, anchoSup, intermedios, anchoInt, espiga, margenInf, margenSup, holgura, largoMax, vuelo}`; `contorno` = `{activo, modo: 'libres' | 'paralelas', banda (mm), inf, sup}` con los puntos `[t, s]` en proporción del largo del panel y del alto de las lamas.
- `huecos`: lista de `{forma, x, y, ancho, alto, radio, pts, modo (pasante, rebaje, mueble), prof, holgura, desde, hasta, activo, mueble: {tipo (balda, caja, armario), fondo, trasera, puerta (lisa, lamas), holguraPuerta}}`.
- `figura`: `activa`, `alto`, `eje` (`x` o `z`), `giro`, `minArea` (%), `unir` y `malla` = `{nombre, k, nv, nt, v64, f64, id}`.
- `relieve.capa`: texto añadido (`activa`, `texto`, `letra`, `negrita`, `tamLetra`, `relieve`, `x`, `y`, `modo`); `relieve.letras`: letras propias `{nombre, b64}`.
- `relieve`: `fuente` (`plantilla`, `texto`, `modelo` o `imagen`; la imagen va en `imagen` = `{nombre, w, h, d64}` en grises, con su `gama`), `orient` (`v` u `h`), `ancho`, `alto`, `fondo`, `relieve`, `suavizado`, `invertir`; para texto `texto`, `letra`, `tamLetra`, `negrita`, `interlinea`, `ondaAmp`, `ondas`; para modelo `vista`, `giro`, `base` y `modelo` = `{nombre, w, h, d64}` (mapa de alturas en bytes, base64; el STL no se guarda).
- `reticula`: número de largueros, margen, vuelo, holgura de la ranura y si las ranuras de las costillas van desde arriba.
- `cnc`: Ø de la fresa, hueso de perro, contornos con arcos y su tolerancia.
- `maqueta`: activa, escala, grosor, diámetro de la varilla y holgura.


## Bibliotecas incluidas

- Three.js (MIT) en `assets/js/three-bundle.js`.
- Clipper 6.4.2 de Angus Johnson (Boost Software License 1.0) en `assets/js/clipper.js`, para las restas de los huecos.
