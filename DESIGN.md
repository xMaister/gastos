---
name: Gastos
description: Apuntar un gasto en segundos y ver en qué se va el dinero. Estilo Niebla.
colors:
  niebla: "#f1f2f4"
  pieza: "#ffffff"
  tinta: "#0a0a0a"
  gris: "#6b6b6b"
  linea: "#e6e8eb"
  gris-tenue: "#73767c"
  campo-vacio: "#8a8a8a"
  campo-vacio-precio: "#949494"
  tick: "#1f9d55"
  deshacer: "#ffd60a"
  borrar: "#c62828"
  columna: "#d9dce0"
  columna-elegida: "#a2a6ac"
  grupo-1: "#16a34a"
  grupo-2: "#dc2626"
  grupo-3: "#2563eb"
  grupo-4: "#ea580c"
  grupo-5: "#7c3aed"
  grupo-6: "#db2777"
  grupo-7: "#0d9488"
  grupo-8: "#64748b"
  grupo-9: "#4f46e5"
  grupo-10: "#ca8a04"
  niebla-noche: "#101113"
  pieza-noche: "#1b1c1f"
  tinta-noche: "#f2f2f2"
  gris-noche: "#9a9a9a"
  linea-noche: "#2a2b2f"
  borrar-noche: "#ef5350"
typography:
  precio:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 300
    lineHeight: 1.1
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\""
  total:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\""
  campo:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.5
  cuerpo:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"tnum\""
  etiqueta:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  grafico:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    fontFeature: "\"tnum\""
rounded:
  dia: "999px"
  etiqueta: "20px"
  hoja: "22px"
  tarjeta: "16px"
  menu: "14px"
  control: "12px"
  casilla: "8px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "22px"
  xl: "26px"
components:
  guardar:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.pieza}"
    rounded: "{rounded.control}"
    height: "46px"
  guardar-sin-precio:
    backgroundColor: "#d7d9dd"
    textColor: "#6e7176"
  grupo:
    backgroundColor: "{colors.pieza}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
    padding: "0 15px 0 13px"
    height: "38px"
  etiqueta-apuntar:
    backgroundColor: "{colors.pieza}"
    rounded: "{rounded.etiqueta}"
    padding: "4px 18px"
  tarjeta:
    backgroundColor: "{colors.pieza}"
    rounded: "{rounded.tarjeta}"
  chip-dia:
    textColor: "{colors.tinta}"
    rounded: "{rounded.dia}"
    padding: "0 12px"
    height: "30px"
  aviso:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.pieza}"
    rounded: "{rounded.menu}"
    padding: "6px 6px 6px 16px"
---

# Design System: Gastos

## Overview

**Creative North Star: "Niebla"**

Una pantalla gris y tranquila donde solo existe lo que vas a apuntar. El fondo es una niebla clara (#f1f2f4) sobre la que flotan piezas blancas: la etiqueta de Apuntar, los grupos, los bloques de cada día y las hojas. La tinta es casi negra y la única letra es Geist en pesos finos. El color aparece solo en el punto de cada grupo, en el tick verde al guardar y en el amarillo de Deshacer.

Rechaza la app de finanzas típica: nada de tarjetas de colores, gráficos recargados, negritas, textos de ayuda ni tutoriales. El único gráfico son columnas finas en tinta y gris. La rapidez manda: lo que más se toca está en el centro de la pantalla, el precio a la derecha (el usuario es diestro) y el teclado nunca se abre solo.

**Key Characteristics:**
- Niebla de fondo, piezas blancas, una sola sombra en reposo (la etiqueta de Apuntar).
- Una letra, Geist, de 300 a 500, sin negritas; cifras de ancho fijo.
- El color de cada grupo vive en un punto de 7 a 9 px, nunca en fondos.
- Un solo gesto propio: el círculo y el tick dibujados a línea al guardar, con vibración.
- Tema oscuro que sigue al sistema, con la misma estructura.

## Colors

Grises fríos y tinta, con el color reservado a los puntos de los grupos y a dos señales: el tick y Deshacer.

### Primary
- **Tinta** (#0a0a0a): texto, el botón Guardar, la columna del mes en curso y el chip del día cuando no es Hoy.

### Neutral
- **Niebla** (#f1f2f4): fondo de toda la app y de los selectores segmentados.
- **Pieza** (#ffffff): etiqueta, grupos, tarjetas, hojas, banda de arriba y línea fija del mes.
- **Gris** (#6b6b6b): texto secundario (cabeceras de día, nombre del grupo bajo cada fila, porcentajes, pestañas sin marcar).
- **Gris tenue** (#73767c): totales de las columnas no elegidas y la leyenda "media 504 €"; es el gris más claro que aún da 4,5:1 sobre blanco.
- **Línea** (#e6e8eb): separadores de 1 px entre filas y campos.
- **Campo vacío** (#8a8a8a) y **campo vacío del precio** (#949494): textos de los campos vacíos ("Qué es", "0,00"). Es la excepción documentada al 4,5:1: son pistas, no contenido.
- **Columnas** (#d9dce0, elegida #a2a6ac): columnas del gráfico, eje izquierdo y línea de base.

### Señales
- **Tick** (#1f9d55): el círculo y el tick al guardar, y el punto del icono de la app.
- **Deshacer** (#ffd60a): solo el botón Deshacer del aviso negro.
- **Borrar** (#c62828; #ef5350 en oscuro): solo el texto de Borrar.

### Grupos
Paleta de 10 por orden de creación: #16a34a, #dc2626, #2563eb, #ea580c, #7c3aed, #db2777, #0d9488, #64748b, #4f46e5, #ca8a04. En Resumen colorean también la barra de 4 px de cada grupo.

### Tema oscuro
Niebla #101113, pieza #1b1c1f, tinta #f2f2f2, gris #9a9a9a, línea #2a2b2f, gris tenue #838488. El tick, el amarillo y los colores de los grupos no cambian. El aviso pasa a #2c2d31 con texto claro para que el amarillo siga leyéndose.

### Named Rules
**The Punto Rule.** El color de un grupo solo aparece en su punto (y en su barra de Resumen y el contorno del grupo elegido); nunca como fondo de una pieza.

**The Una Señal Rule.** Verde solo para "guardado", amarillo solo para "deshacer", rojo solo para "borrar".

## Typography

**Fuente única:** Geist (variable, alojada con la app, `font-display: swap`), con `system-ui` de respaldo. Pesos de 300 a 500 y cifras tabulares (`font-feature-settings: "tnum"`) en toda la app.

### Hierarchy
- **Precio** (300, 44 px, 1,1, -0,02em): el importe que se escribe en Apuntar; 28 px en la hoja de editar.
- **Total** (400, 26 px, 1,1, -0,02em): el total de la banda de arriba.
- **Campo** (400, 19 px): "Qué es" en Apuntar; 17 px en las hojas.
- **Cuerpo** (400, 15–16 px): filas, grupos, botones, línea fija del mes.
- **Etiqueta** (400, 13 px): cabeceras de día, grupo bajo cada fila, chip del día.
- **Gráfico** (400, 11–12 px; 10 px con 1 año): totales de columna, meses y leyenda de la media.

### Named Rules
**The Sin Negritas Rule.** El 500 solo va en la pestaña activa de un selector segmentado (secciones, Semana/Mes, rango del gráfico) y en los botones Guardar. Nada más pasa de 400.

## Layout

Columna de móvil: referencia 412 × 870 px CSS, mínimo 360 × 560 (ahí Apuntar cabe sin desplazar con el teclado cerrado). En pantallas de 640 px o más, la app es una columna centrada de 480 px con un filete de 1 px.

- **Banda de arriba** fija: secciones (Apuntar, Gastos, Resumen) y, debajo, Semana/Mes a la izquierda y el total a la derecha. Aire arriba de 51 px (`--aire-arriba`; 36 px en pantallas de menos de 640 px de alto, decidido al abrir), 16 px a los lados y abajo. La barra de estado del móvil va en el mismo blanco.
- **Secciones** en un carrusel horizontal con `scroll-snap`; se pasa deslizando o tocando.
- **Apuntar** centra la etiqueta y los grupos en vertical, subidos 132 px sobre el centro (`--subir`, que es relleno inferior extra), con 26 px de separación. Los dos valores los eligió el usuario con el ajustador `diseno/alturas/`.
- **Gastos y Resumen**: márgenes de 16 px; 22 px de aire sobre cada día; filas de 13px 16px; línea del mes fija arriba (sticky) a sangre.
- Zonas de toque de 44 px o más, salvo los grupos (38 px, separados 8 px) y la cuadrícula de días (36 px). Los botones pequeños se amplían con un `::before` transparente.

## Elevation & Depth

Plano con capas tonales: niebla, pieza blanca y tinta. Una sola sombra en reposo.

**Shadow Vocabulary**
- **Etiqueta** (`0 1px 2px rgba(0,0,0,.04), 0 8px 24px -12px rgba(0,0,0,.12)`): solo la etiqueta de Apuntar.
- **Capa flotante** (`0 2px 4px rgba(0,0,0,.06), 0 14px 32px -10px rgba(0,0,0,.28)`): menú de fecha y aviso de instalar, que flotan sobre el contenido.
- **Segmento activo** (`0 1px 2px rgba(0,0,0,.08)`): la pestaña marcada de un selector.
- La hoja inferior no lleva sombra: la separa el fondo oscurecido (`rgba(10,10,10,.28)`).

### Named Rules
**The Una Sombra Rule.** En reposo solo flota la etiqueta de Apuntar; lo demás se separa por tono o por un filete de 1 px.

## Shapes

Esquinas suaves y escalonadas por tamaño: etiqueta 20 px, hoja 22 px arriba, tarjetas 16 px, menú y aviso 14 px, grupos y botones 12 px, casillas 8 px, chip del día en píldora. Columnas del gráfico como píldoras finas de 10 px de ancho: base recta, extremo redondo. Contornos de 1 px (`inset box-shadow`) para "+ Nuevo", ↺ y los botones secundarios; 1,5 px del color del grupo para el grupo elegido.

## Components

**Etiqueta de Apuntar.** La pieza central: "Qué es" con el chip del día a la derecha y, debajo, el precio grande a la derecha. Blanca, radio 20 px, la única sombra. Si se guarda sin precio, se sacude (dos vaivenes de 6 px) y se abre el precio.

**Grupos.** Botones blancos de 38 px con un punto de 9 px, en una nube ordenada por uso de los últimos 90 días. Al tocar uno, los demás se funden (170 ms), el elegido viaja a la izquierda (340 ms) y entran ↺ (46 px, contorno) y Guardar (tinta, 500). "+ Nuevo" abre un campo con Crear y ✕.

**Guardar.** Tinta con texto blanco, 46 px, radio 12. Sin precio válido: gris (#d7d9dd, texto #6e7176) y `aria-disabled`.

**Chip del día.** Píldora de 30 px con borde de 1 px; en tinta cuando no es Hoy. Abre el menú: Hoy, Ayer, Otro día (calendario del móvil, sin fechas futuras) y Cada mes (cuadrícula del 1 al 28).

**Bloque de día.** Cabecera gris pequeña (nombre del día y su total) y una tarjeta blanca con sus filas: descripción, punto y grupo debajo, importe a la derecha; el icono de repetir en gris si es un fijo activo. Texto largo con puntos suspensivos; el importe siempre entero.

**Hoja inferior.** Sube en 280 ms sobre un fondo oscurecido y baja en 220 ms. Editar un gasto: etiqueta rellena con borde de 1 px, el grupo con un lápiz que despliega los demás, Borrar (rojo, contorno) y Guardar cambios. Las de Fijos, Grupos y Copia usan las mismas piezas.

**Gráfico de meses.** Columnas píldora en gris claro, el mes en curso en tinta y el elegido en gris medio; total encima de cada columna; eje izquierdo y base de 1 px; media de los meses cerrados como línea discontinua con "media 504 €" arriba a la derecha. Al tocar una columna el gráfico queda fijo y el resumen sube a ese mes; al deslizar, se suelta.

**Aviso.** Barra negra abajo, 4 s, con el punto del grupo, el texto y Deshacer en amarillo.

**Aviso de error.** Franja roja (#c62828, texto blanco, 14 px) bajo la banda de arriba cuando no se puede guardar o abrir los datos. Dice qué pasa y qué hacer, y se va sola en cuanto un guardado sale bien. Es el único uso del rojo como fondo.

**Efecto al guardar (gesto propio).** La etiqueta y los grupos se funden (216 ms), se dibuja un círculo verde de trazo fino (360 ms), vibra 20 ms, se dibuja el tick (264 ms), pausa (240 ms), sale (216 ms) y la etiqueta vuelve con un rebote suave (504 ms). Con movimiento reducido, nada se anima.

**Foco.** Anillo de 2 px #2563eb con 2 px de separación en botones, filas, columnas del gráfico y etiquetas con selectores; los campos de texto muestran el cursor.

## Do's and Don'ts

### Do:
- **Do** usar Geist en 300–400 y reservar el 500 a la pestaña activa y a Guardar.
- **Do** poner el color de un grupo solo en su punto (7–9 px), su barra de Resumen o el contorno de 1,5 px del grupo elegido.
- **Do** mantener el texto informativo en 4,5:1 o más (gris #6b6b6b, gris tenue #73767c sobre blanco).
- **Do** dar 44 px de zona de toque a todo control (38 px los grupos, 36 px las casillas de día).
- **Do** usar las duraciones exactas del movimiento y quitarlas con `prefers-reduced-motion`.

### Don't:
- **Don't** abrir el teclado solo: nada recibe el foco al cargar, al cambiar de sección o tras guardar.
- **Don't** añadir textos de ayuda, tutoriales o explicaciones; las únicas pistas son los textos grises de los campos.
- **Don't** usar negritas, fondos de color en tarjetas ni más de una sombra en reposo.
- **Don't** añadir líneas horizontales ni cantidades en el eje del gráfico.
- **Don't** usar el verde, el amarillo o el rojo fuera de guardar, deshacer, borrar y el aviso de error.

## Revisión final

Revisión de acabado de Impeccable (finish reviewer y craft floor), hecha en línea en esta sesión. Capturas en `.impeccable/review/` (no se publican): 9 estados × 412 × 870 y 360 × 560 × claro y oscuro, a 2×, más `mobile.png` y `desktop.png`. Comprobaciones automáticas con `node tools/review.mjs` (contraste, recortes, zonas de toque, pesos, foco).

- **Primera vuelta: `disposition: fix`.** Pestañas de sección de 38 px; "Qué es" y los campos de las hojas por debajo de 44 px; totales de columna y "media" a 3,1:1 (claro) y 4,1:1 (oscuro); Borrar a 3,0:1 en oscuro; columnas del gráfico sin teclado; el texto vacío de Fijos explicaba cómo crear uno; en el ordenador la app se estiraba a todo el ancho.
- **Tras una tanda de correcciones: `disposition: ship`** para todo lo anterior. Las comprobaciones automáticas no dan ningún hallazgo y las pruebas pasan (41 unitarias y 52 en navegador, tras la revisión de código).
- **Fidelidad al prototipo aprobado:** fiel. Adaptaciones con motivo: línea del mes en 400 (regla sin negritas), gris tenue más oscuro (contraste), hojas de Fijos, Grupos y Copia, aviso de instalar y recordatorio de copia (todas del diseño aprobado), columna centrada en pantallas anchas.
- **Procedencia de los gráficos rasterizados:** los iconos salen de `tools/make-icons.mjs` (propuesta A «Etiqueta», elegida por el usuario: la etiqueta de Apuntar con la línea de «Qué es», el € en Geist fina y el punto verde); la letra es Geist 1.10.0 (OFL, `app/fonts/OFL.txt`).
