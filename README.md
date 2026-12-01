# Made-rebanadas — Por Eloi A.A.

**Versión 1.8** · novedades en [NOVEDADES.md](NOVEDADES.md)

**Portada en línea:** <https://eloiaa-hub.github.io/Made-rebanadas/>

Muebles de formas orgánicas hechos con **rebanadas**: costillas de tablero puestas una detrás de otra, separadas y unidas con varillas pasantes.
Funciona en el navegador (Chrome, Edge o Firefox), sin instalar nada y **sin conexión a internet**.

## Cómo se usa

1. Descarga el repositorio (**Code → Download ZIP**) y descomprímelo.
2. Abre **`index.html`** (la portada) o directamente **`Made_Rebanadas.html`**, con doble clic.
3. Manual en HTML y PDF en `ayuda/` (también en el botón ❓ Ayuda).

> Copia siempre **la carpeta completa**: el programa necesita `assets/` y `ayuda/`.

## Qué hace

- **Forma paramétrica**: plantillas de banco ondulado, tumbona, pouf / taburete, mesa baja «ola», estantería «duna», forma libre y «vacío: empezar de cero», elegidas en una cuadrícula con fotos y con sus medidas en deslizadores.
- **Perfiles clave**: la forma se define con unos pocos perfiles a lo largo del mueble; cada costilla es la mezcla suave de los perfiles que tiene a los lados. Se editan a mano (puntos de curva o de esquina)) o se traen de un **DXF** dibujado en otro programa.
- **Cinco tipos**: costillas unidas con varillas (en planta recta, en **arco** o **en S**), **retícula entrelazada** a media madera, **radiales** (lámparas y columnas alrededor de un tubo, con discos de unión), **paneles de pared** (lamas sobre rastreles o con espigas en listones ranurados cortados del mismo tablero, de arriba abajo o con un contorno curvo) y **piezas planas** (sillas, taburetes y bancos de tableros con forma, que encajan a media madera, con espigas en cajas pasantes (con cuña si se quiere), con esquinas dentadas o espigas en T, o solapadas con tacos o tornillos; las uniones salen solas, también con piezas inclinadas; comprueba el vuelco de las sillas y anima el montaje).
- **Pieza de prueba de holgura**: un retal con ranuras y cajas de varios anchos para ajustar la holgura al tablero real antes de cortar el mueble.
- **Figuras apiladas (planos seriados)**: capas horizontales de un modelo 3D pegadas unas sobre otras, alineadas con llaves cuadradas y triangulares; en DM con láser o en porex/XPS con hilo caliente.
- **Ficha de práctica para alumnos** (enunciado, plano acotado, piezas y rúbrica), **muebles de kit** con perno y tuerca de barril o excéntricas, y **comprobación de la flexión** de asientos y baldas.
- **Vistas acotadas** en el plano PDF (alzado, planta y perfil, sistema europeo, escala normalizada) y **tiempo de mecanizado y presupuesto** (corte, pasadas, tableros, herrajes y acabado).
- **Lamas partidas** para paredes altas: juntas a tope o con sombra, a la misma altura (módulos con su par de rastreles), alternas o en escalera.
- **Módulos a lo ancho** (o a lo alto): el panel en columnas de la misma o distinta medida, con los rastreles cortados entre módulos y, si se quiere, un hueco más ancho entre ellos.
- **Texto en las lamas** (paneles de pared): un rótulo que sale hacia fuera o se hunde hacia dentro sobre cualquier panel, con la letra que quieras.
- **Huecos**: ventanas, rebajes, hornacinas, baldas y armarios dentro de las lamas, y túneles en los muebles de costillas (formas rectangulares, redondeadas, en arco, círculos o libres), o un contorno traído de un **DXF**). Los muebles de los huecos pueden llevar **otro grosor de tablero**, con sus tableros aparte.
- **Figuras de pie desde un STL, OBJ, GLB o PLY**: el modelo cortado de verdad en costillas o en retícula (bustos, esculturas).
- **Modelo 3D**: el mueble montado se guarda en STL, OBJ, GLB (Blender, con texturas de madera) o SolidCraft (.sc o JSON plano), con mallas cerradas (para otros programas o impresión 3D).
- **Arte mural, rótulos y estanterías**: relieve de pared a partir de un **texto** (nombres, logos) o de una **imagen en escala de grises**, o de una **figura STL, OBJ, GLB o PLY** (caras, labios, formas; trae cuatro STL de ejemplo en `assets/modelos`, entre ellos un busto de mujer), en lamas verticales u horizontales, y estantería de pared ondulada de lamas.
- **Perfiles clave en el 3D**: se seleccionan pinchándolos.
- **Costillas**: grosor del tablero, reparto por separación o por número, base aplanada y corte plano arriba.
- **Varillas**: roscada, redondo de madera o tubo, con separadores; colocación automática y comprobación de la madera que queda al borde en cada costilla.
- **Comprobaciones**: varillas que no caben o demasiado juntas, costillas sueltas o con una sola varilla, separadores que asoman.
- **Ágil con muebles grandes**: los paneles de muchas lamas, las figuras y los huecos se recalculan al momento (probado con todos los ejemplos en todas sus variantes).
- **3D**: maderas con veta real (escaneados CC0 de Poly Haven, con relieve y rugosidad) y cantos de contrachapado, varillas, tuercas y separadores, vista explosionada, volumen ideal e imagen PNG.
- **CNC**: hueso de perro automático en ranuras y muescas, y contornos en rectas y arcos (G02/G03).
- **Fabricar**: costillas colocadas en tableros con su número grabado; **DXF** (capas CORTE, TALADROS, GRABADO, TABLERO) y **SVG** en mm, con la **veta** marcada pieza a pieza si el tablero la tiene.
- **Despiece y lista de compra** en CSV, y **CSV de cortes** con el formato del Anidador.
- **Maqueta a escala** (1:2 a 1:20) para cortarla antes en la láser.
- **Plano de montaje en PDF**: conjunto, orden de montaje, varillas, costillas acotadas, tableros y pasos.
- **Anidador de tableros** integrado: coloca las costillas por su forma real. Con **cortadora láser** saca el G-code del láser y un SVG para LightBurn o RDWorks.

## Archivos

| Archivo / carpeta | Qué es |
|---|---|
| `Made_Rebanadas.html` | El programa |
| `index.html` | Portada |
| `assets/js/app.js` | Código del programa (se genera uniendo las partes de `herramientas_desarrollo/src`) |
| `assets/js/clipper.js` | [Clipper](http://www.angusj.com/clipper2/Docs/Overview.htm) 6.4.2, para restar los huecos a las piezas |
| `assets/js/three-bundle.js` | [Three.js](https://threejs.org) empaquetado sin módulos, para funcionar con doble clic |
| `assets/texturas/` | Maderas y almas de tablero (`texturas.js`) |
| `assets/ejemplos/` | Muebles de ejemplo (`ejemplos.js`) |
| `assets/imagenes/` | Imágenes en grises de ejemplo para el relieve (`.png` e `imagenes.js`) |
| `assets/modelos/` | Modelos 3D de ejemplo para el relieve (`cara.stl`, `labios.stl`, `ondas.stl`, `burbuja.stl` y `modelos.js`) |
| `assets/anidador/` | Anidador de tableros de la Suite CNC (`anidador.html`), que se abre desde el programa |
| `ayuda/` | Manual en HTML y PDF |
| `herramientas_desarrollo/` | Partes del código, scripts para unirlas y empaquetado de Three.js (ver su `LEEME.md`) |

## Licencias

- Programa: **EUPL-1.2** (archivo [`LICENSE`](LICENSE)).
- Manual: **CC BY-SA 4.0** (archivo [`LICENCIA-MANUAL.txt`](LICENCIA-MANUAL.txt)).
- Three.js: licencia MIT (`assets/js/three-LICENSE.txt`).
- Clipper (Angus Johnson): Boost Software License 1.0 (cabecera de `assets/js/clipper.js`).
