# Gastos: diseño

Versión 2, 18 de diciembre de 2026. Sustituye a la versión del 17 de diciembre.

- Contexto de producto: `PRODUCT.md`.
- **Referencia de aspecto y movimiento:** el prototipo `diseno/prototipo/app.html`, aprobado por el usuario pantalla a pantalla. Si algo de este documento no queda claro, manda lo que hace el prototipo, salvo en lo que aquí se marca como distinto.

## Intención y porqué

Una app para que una sola persona sepa **en qué se le va el dinero**. Solo funciona si apunta todos sus gastos, y solo los apuntará si hacerlo es rápido, limpio y agradable. Apunta en el momento de pagar, con el móvil (Android) en una mano. El orden natural para él es: **qué es → precio → grupo → Guardar**.

Moneda: euros. Idioma: español de España (coma decimal, "23,40 €").

## Objetivos

1. Apuntar un gasto con pocos toques: escribir qué es, el precio, tocar el grupo y Guardar.
2. Ver de un vistazo cuánto lleva gastado esta semana o este mes, en qué grupos y en qué gastos.
3. Que los gastos fijos (luz, Netflix…) se apunten solos cada mes.
4. Que la app se abra al instante y funcione sin conexión.
5. Que los datos no se pierdan: copia de seguridad fácil y restauración.

## No objetivos

Ingresos, presupuestos o límites, conexión bancaria, compartir con otras personas, varias monedas, apuntar por voz, sincronizar entre dispositivos, cuentas de usuario y notificaciones push.

## Anti-objetivos (cosas que harían fracasar la app aunque funcione)

- **Textos de ayuda o tutoriales en pantalla.** Nada de "Pon el precio y toca el grupo" ni etiquetas que expliquen lo evidente. El texto gris dentro de cada campo es la única pista.
- **Que el teclado se abra solo.** Nunca: ni al abrir la app, ni al cambiar de pestaña, ni después de guardar.
- **Negritas, colores chillones o mezcla de estilos.** Una sola letra, pesos finos, color solo donde informa.
- **Que los botones cambien de sitio bajo el dedo.**
- **Perder datos sin aviso.**

## Restricciones

- **Uso con una mano y diestro:** el precio y Guardar van a la derecha.
- **Tamaños de referencia:** la app instalada en un Android actual, con unos 412 × 870 px CSS útiles. El mínimo es 360 × 560 px CSS: ahí Apuntar tiene que caber sin desplazamiento con el teclado cerrado.
- **Zonas táctiles:**
  - Los grupos miden 38 px de alto con 8 px de separación entre ellos. El usuario los pidió más bajos.
  - Todo lo demás que se toca tiene 44 px de zona de toque o más, aunque se vea más pequeño: el botón de fecha (30 px), Semana/Mes (32 px) y la ✕ amplían su zona de toque sin que cambie su aspecto.
  - La excepción es la cuadrícula de días de "Cada mes": casillas de 36 px con 4 px de separación (decisión mía; 44 px no caben 7 por fila en 360 px).
- **Sin conexión** desde la segunda visita, letra incluida.
- **Contraste:** texto de 4,5:1 o más. Hay una excepción aceptada por el aspecto minimalista: el texto gris de los campos vacíos, que es una pista y no contenido. "0,00" (grande) va en `#949494`, con 3:1 o más, y "Qué es" en `#8a8a8a`.
- **"Reducir movimiento":** si el sistema lo tiene activado, la app no hace ninguna animación.

## Enfoques considerados

1. **App web instalable (PWA): la elegida.** Se instala desde Chrome, se abre al instante y funciona sin cobertura. Los datos están en el móvil; lo cubren la copia de seguridad y el almacenamiento permanente.
2. **Página en la cuenta de Claude.** Descartada: tarda en abrirse y necesita conexión.
3. **Widget de la app de Claude.** Descartado: no puede abrir un campo de texto ni compartir datos con la app, y no tiene copia de seguridad.
4. **Hoja de cálculo y app nativa de Google Play.** Descartadas: la hoja es lenta para apuntar desde el móvil, y la app nativa es mucho más trabajo sin ventaja.

## Estructura general

- **Banda superior blanca**, separada del resto por una línea fina:
  - Primera fila: un selector **Apuntar · Gastos · Resumen**.
  - Debajo, a la izquierda, un selector pequeño **Semana · Mes**. A la derecha, **el total de ese periodo**, en grande y con letra normal.
- **Semana** viene marcada siempre al abrir la app. El total es el de esta semana (de lunes a hoy), y Gastos y Resumen muestran solo esta semana.
- **Mes:** Gastos y Resumen muestran **también los meses anteriores**, del más reciente al más antiguo.
  - Cada mes empieza con **una línea blanca y fina con solo su nombre** ("Noviembre", con el año si no es el actual), en 15 px. Esa línea **se queda fija arriba**, justo bajo la banda, mientras recorres los días de ese mes, y la empuja la del mes siguiente.
  - **El total de arriba sigue al mes que está fijo**: en diciembre muestra el de diciembre, y al llegar a noviembre cambia al de noviembre con un pequeño fundido. En Apuntar es el del mes en curso, del día 1 a hoy.
  - El total no se repite en la línea del mes.
  - Se cargan **los 3 últimos meses**. Al final hay un botón **Ver más** que carga 3 más, y desaparece cuando no hay meses más antiguos.
  - Los meses sin gastos no salen (decisión mía).
- Solo cuentan los gastos con fecha de hoy o anterior. Así, un gasto apuntado con "Otro día" en un mes anterior se ve y se puede corregir en Mes.
- **Debajo, las tres secciones van una al lado de otra:** se pasa de una a otra deslizando el dedo a izquierda o derecha, o tocando el selector, y el selector sigue al deslizamiento. Al salir de Apuntar se cierra el teclado.
- **Aviso inferior:** una barra negra abajo con el texto y **Deshacer** en amarillo. Dura 4 segundos.

## Apuntar

```
┌───────────────────────────────┐
│ Apuntar  Gastos  Resumen      │  banda blanca
│ (Semana|Mes)        113,80 €  │
├───────────────────────────────┤
│                               │  fondo gris
│ ┌───────────────────────────┐ │
│ │ Qué es              (Hoy) │ │  etiqueta blanca
│ │ ───────────────────────── │ │
│ │                  0,00 €   │ │
│ └───────────────────────────┘ │
│                               │
│ (● Comer fuera)(● Transporte) │  grupos, por uso
│ (● Súper)(● Casa)(● Ocio) …   │
│ (+ Nuevo)                     │
└───────────────────────────────┘
```

- **La etiqueta** está centrada en vertical en el hueco gris. Tiene dos líneas:
  - "Qué es": una línea de texto, con el botón de fecha a la derecha.
  - El precio: alineado a la derecha, grande y en letra fina, con "€" en gris. Tocar cualquier punto de esa fila abre el teclado numérico.
- **No hay etiquetas ni instrucciones.** Solo el texto gris de cada campo.
- **Teclado:** nunca se abre solo; se abre al tocar un campo. Intro en "Qué es" pasa al precio. Intro en el precio guarda si ya hay grupo elegido; si no, cierra el teclado.
- **Sugerencias:** las sugerencias solo rellenan si las tocas.
  - Con 2 letras o más en "Qué es", debajo sale en gris la descripción anterior que mejor encaja: primero las que empiezan igual y, a partir de 3 letras, también las que la contienen, ordenadas por frecuencia. Al tocarla, rellena "Qué es" y pasa al precio.
  - Si "Qué es" coincide con un gasto anterior y el precio está vacío, debajo del precio sale el último precio pagado. Al tocarlo, se rellena.
- **Grupos:** debajo de la etiqueta salen **todos los grupos visibles**, ordenados por uso (número de gastos de los últimos 90 días; si empatan, el más antiguo primero).
  - El orden se recalcula al entrar en Apuntar, nunca mientras estás en la pantalla.
  - Cada grupo es un rectángulo blanco con esquinas suaves, un punto de su color y el nombre en letra normal.
  - **"+ Nuevo"** está al final, con borde fino. Al tocarlo se convierte en un campo "Nombre del grupo" con **Crear** y **✕**, que cancela. Escape también cancela.
  - Al crear un grupo, queda elegido. Si el nombre ya existe sin contar tildes ni mayúsculas ("super" y "Súper"), se usa el que ya existe.
- **Elegir grupo:** el grupo tocado da un pequeño pop y se marca con un borde de su color. Los demás se desvanecen y el elegido se desliza hasta su sitio. Queda una sola fila: **[● Grupo] [↺] [Guardar]**.
  - ↺ (la flecha que gira) y tocar el grupo elegido hacen lo mismo: vuelven a salir todos los grupos, uno tras otro.
  - **Guardar** ocupa el resto de la fila. Sin precio, se ve en gris; al tocarlo, la etiqueta hace una pequeña sacudida y se abre el precio.
  - El hueco de los grupos mantiene su altura para que la etiqueta no se mueva.
- **Fecha:** el botón "Hoy" abre un menú pequeño bajo el botón con **Hoy, Ayer, Otro día y Cada mes**.
  - "Otro día" abre el calendario del sistema y no deja elegir fechas futuras. El botón muestra la fecha elegida ("15 dic") en negro.
  - "Cada mes" cambia el menú a una cuadrícula de días del 1 al 28, con **el 1 marcado de entrada** y una flecha para volver. Al tocar un día, el botón pasa a "↻ Día 1" en negro.
  - Ayer y Otro día se mantienen para los gastos siguientes. Vuelven a "Hoy" cuando la app pasa más de 5 minutos en segundo plano o cambia el día (decisión mía, para poder apuntar varios gastos de ayer seguidos).
  - "Cada mes" vuelve siempre a "Hoy" después de guardar.
- **Guardar:**
  1. Se cierra el teclado.
  2. La etiqueta y los grupos se desvanecen; queda solo el fondo gris.
  3. En el centro **se dibuja un círculo verde y después un tick**, con un pequeño latido y una **vibración de 20 ms** cuando se completa el círculo.
  4. El tick se desvanece y la etiqueta vuelve vacía con un pequeño rebote vertical, mientras los grupos aparecen uno tras otro.
  5. Sale el aviso "Comida con amigos de las motos  32,00 €" con **Deshacer**.

  Los campos se vacían mientras no se ven, para que no parpadeen. Deshacer borra el gasto y devuelve a la etiqueta el texto, el precio, el grupo elegido y la fecha.
- **Guardar un fijo:** si la fecha es "Cada mes, día N", se crea la regla y el gasto de este mes con fecha N de este mes.
  - Si el día N ya ha pasado este mes, el gasto aparece en ese día y el aviso dice "…, el día N de cada mes".
  - Si el día N aún no ha llegado, no aparece hasta entonces y el aviso dice "…, se apuntará el día N".

## Gastos

- Lista del periodo elegido, del día más reciente al más antiguo. En Mes, cada mes empieza con su línea fija con el nombre y debajo van sus días, con Ver más al final.
- **Cada día lleva encima su nombre** ("Hoy", "Ayer", "Miércoles 16") en gris pequeño y su total a la derecha. Debajo va **un bloque blanco con sus gastos**, y hay aire entre un día y otro.
- **Cada fila** tiene la descripción (o el nombre del grupo si no hay descripción) y, si es un fijo, el símbolo de repetir en gris. Debajo, el punto del grupo y su nombre en gris pequeño. A la derecha, el importe.
- **Tocar una fila abre una hoja desde abajo para editarlo ahí mismo**, sin salir de Gastos y con el fondo oscurecido:
  - **La misma etiqueta que en Apuntar, ya rellena:** la descripción y, a la derecha, el botón con el día del gasto ("Hoy", "Ayer", "13 dic"). Debajo, el precio a la derecha, más pequeño que en Apuntar (28 px, letra fina).
  - **Tocar el día abre el calendario del móvil** y no deja elegir fechas futuras. Si no lo tocas, el gasto se queda en su día.
  - **Debajo, solo el grupo del gasto, con un lápiz al lado.** Al tocar el lápiz se despliegan todos los grupos; al elegir uno, se pone en su lugar y la lista se recoge.
  - Si es un fijo: "Se repite cada mes, el día N de cada mes" y **Dejar de repetir**, que desactiva la regla. Los gastos ya apuntados se quedan.
  - Abajo, **Borrar** en rojo y **Guardar cambios** en negro.
  - El teclado no se abre solo: solo al tocar la descripción o el precio.
  - Si editas un fijo, el nuevo importe, la descripción y el grupo valen también para los meses siguientes. Cambiar el día solo mueve ese gasto.
  - Guardar cambios, Dejar de repetir y Borrar se pueden deshacer desde el aviso ("Cambiado: Mercadona  25,10 €").
- **Filtro por grupo:** viniendo desde Resumen, arriba sale "● Casa ✕" y la lista solo muestra ese grupo. La ✕ quita el filtro.
- **Vacío:** "Aún no has apuntado nada esta semana" (o "este mes").

## Resumen

- **Arriba, un gráfico de columnas con el gasto de cada mes:**
  - Columnas finas tipo píldora: base recta, extremo de arriba redondo y como mucho 12 px de ancho.
  - **Este mes va en negro** y el resto en gris claro `#d9dce0`. El mes que tocas pasa a gris oscuro.
  - **El total encima de cada columna** ("427 €"). Con 1 año, sin "€" y en 10 px para que quepan.
  - **Ejes muy suaves, sin cantidades ni líneas horizontales:** solo una línea vertical a la izquierda y la línea de base, en `#d9dce0`. Están para que se lea como un gráfico.
  - **La media de los meses ya cerrados** es una línea discontinua muy suave a lo ancho. Arriba a la derecha pone "media 503 €" en gris claro. El mes en curso no cuenta para la media.
  - Encima, el selector **3 meses · 6 meses · 1 año**, con 6 meses marcado de entrada.
  - **Al tocar una columna, el gráfico se queda fijo arriba** y los resúmenes suben con suavidad hasta ese mes, cuyo nombre queda justo debajo del gráfico. Si estabas en Semana, pasa a Mes, y carga más meses si hace falta. Mientras está fijo, tocar otra columna lleva a ese otro mes.
  - **Al deslizar con el dedo, se mueve todo:** el gráfico fijo sube con el resto hasta salir de la pantalla y deja de estar fijo.

- Una tarjeta blanca con una fila por grupo con gasto en el periodo, de mayor a menor. En Mes hay una tarjeta por mes bajo su línea fija con el nombre, con los 3 últimos meses y Ver más (decisión mía: igual que en Gastos). Cada fila tiene el punto, el nombre, el porcentaje en gris pequeño, el importe a la derecha y una barra de 4 px en el color del grupo, proporcional al grupo mayor.
- Tocar una fila lleva a Gastos filtrado por ese grupo.
- **Recordatorio de copia (decisión mía):** durante los 7 primeros días del mes, si la última copia tiene más de 25 días, arriba sale una tarjeta "Guarda la copia de noviembre" con el botón **Guardar copia**.
- **Debajo, una tarjeta discreta con Fijos, Grupos, Copia de seguridad y Exportar a Excel (decisión mía).** Así no hace falta un botón de ajustes en la banda de arriba.
- **Vacío:** "Cuando apuntes gastos, aquí verás en qué se te va el dinero".

## Fijos, grupos, copia y exportar

- **Fijos (decisión mía).** Una lista con todos los fijos activos: descripción, punto del grupo, "Día N" y el importe, con el total al mes arriba. Es la forma de parar o cambiar un fijo aunque su gasto no esté en la semana o el mes que estás viendo (por ejemplo, dar de baja Netflix el día 10 antes de que se apunte el 20).
  - Tocar un fijo abre su hoja: la descripción, el importe, el grupo (con el lápiz) y el día ("Día N", que abre la cuadrícula del 1 al 28) se pueden cambiar para los meses siguientes, con **Guardar cambios**; y está **Dejar de repetir**.
  - Dejar de repetir borra la regla; los gastos ya apuntados se quedan.
- **Reglas al editar (decisión mía):**
  - Al editar un gasto fijo, el cambio de descripción, importe o grupo vale para ese gasto y para los meses siguientes.
  - En la hoja de editar un gasto, cambiar el día (calendario) solo mueve ese gasto. El día de la regla se cambia en su hoja de Fijos.
  - Los fijos se crean al apuntar, con "Cada mes"; un gasto ya apuntado no se convierte en fijo.

- **Grupos:**
  - Al empezar hay 8: Súper, Comer fuera, Transporte, Casa, Ocio, Compras, Salud y Otros.
  - Se pueden renombrar, cambiar de color (paleta de 10) y ocultar. Un grupo oculto no sale en Apuntar, pero sus gastos se conservan.
  - El orden siempre es automático por uso; no hay orden manual.
  - El color de cada grupo es fijo y se asigna al crearlo.
- **Copia de seguridad:**
  - Genera `gastos-copia-AAAA-MM-DD.txt` (JSON por dentro, porque Chrome para Android no deja compartir `.json`) y abre el menú de compartir de Android. Si no está disponible, la descarga.
  - **Restaurar** acepta `.txt` y `.json`, comprueba el archivo y pide una única confirmación: "Esto sustituirá tus 214 gastos actuales por los 198 de la copia del 1 de diciembre. ¿Restaurar?".
- **Exportar a Excel:** un CSV con punto y coma, coma decimal y UTF-8 con BOM, con las columnas Fecha, Descripción, Grupo, Importe y Fijo.
- **Almacenamiento:** al guardar el primer gasto se pide almacenamiento permanente, y en Copia de seguridad se indica si está concedido.
- **Instalación:** si la app se abre en el navegador sin instalar, sale una vez un aviso fino "Instálala para abrirla de un toque" con **Instalar**. Se puede cerrar y no vuelve en 30 días.

## Dirección visual: Niebla

- **Letra:** Geist, alojada con la app. Pesos de 300 a 500, **sin negritas**; el 500 solo va en la pestaña activa y en Guardar. Cifras de ancho fijo.
- **Tamaños:**

  | Elemento | Tamaño |
  |---|---|
  | Precio | 44 px en peso 300 |
  | Total de arriba | 26 px |
  | "Qué es" | 19 px |
  | Texto general | 15 a 16 px |
  | Secundario | 13 px |

- **Color:**

  | Uso | Valor |
  |---|---|
  | Fondo | gris niebla `#f1f2f4` |
  | Banda, etiqueta, tarjetas y grupos | blanco `#ffffff` |
  | Tinta | `#0a0a0a` |
  | Gris secundario | `#6b6b6b` (4,5:1 sobre el gris niebla) |
  | Líneas | `#e6e8eb` |
  | Texto de los campos vacíos | `#8a8a8a`, y `#949494` en "0,00" |
  | Tick | verde `#1f9d55` |
  | Deshacer | amarillo `#ffd60a` |
  | Borrar | rojo `#c62828` |
  | Grupos, en orden de creación | `#16a34a` `#dc2626` `#2563eb` `#ea580c` `#7c3aed` `#db2777` `#0d9488` `#64748b` `#4f46e5` `#ca8a04` |

- **Formas:** la etiqueta tiene 20 px de radio y una sombra muy suave, la única de la app. Las tarjetas, 16 px. Los grupos y botones, 12 px. Las líneas son de 1 px.
- **Iconos:** Lucide como SVG en línea, todos con el mismo grosor: ↺ (rotate-ccw), repetir (repeat), calendario, ✕ y flecha atrás. El círculo y el tick de guardar van en línea fina (1,5 y 1,8 sobre 64).
- **Movimiento:** todo con salida suave. Duraciones aprobadas en el prototipo:

  | Momento | Duración |
  |---|---|
  | Pop del grupo | 220 ms |
  | Fundido del resto de grupos | 170 ms |
  | Viaje del grupo elegido | 340 ms |
  | Entrada de ↺ y Guardar | 300 ms, con 120 y 190 ms de retraso |
  | Vuelta de los grupos | 360 ms, con 26 ms de escalonado |
  | Fundido de la etiqueta al guardar | 216 ms |
  | Círculo | 360 ms |
  | Tick | 264 ms |
  | Pausa | 240 ms |
  | Salida del tick | 216 ms |
  | Vuelta con rebote | 504 ms |
  | Hoja inferior | 280 ms al entrar y 220 ms al salir |
  | Menú de fecha | 180 ms |
  | Aviso | 200 ms |

- **Tema oscuro (decisión mía):** sigue el ajuste del sistema. Fondo `#101113`, superficies `#1b1c1f`, tinta `#f2f2f2`, gris `#9a9a9a` y líneas `#2a2b2f`. El tick, el amarillo y los colores de los grupos no cambian. El diseño de referencia es el claro.

### Contrato de dirección (Impeccable)

- **THESIS:** una pantalla gris y tranquila donde solo existe lo que vas a apuntar. Rechaza la app de finanzas típica, con tarjetas de colores, gráficos recargados y negritas; el único gráfico es de columnas finas, en tinta y gris.
- **OWN-WORLD:** niebla `#f1f2f4` con piezas blancas, tinta casi negra, Geist en pesos finos, el color solo en los puntos de los grupos y un tick verde dibujado a línea.
- **STORY:** al pagar, el usuario toca "Qué es", escribe, pone el precio a la derecha, toca el grupo y Guardar. Ve el círculo y el tick, siente la vibración y la pantalla queda limpia. En Semana o Mes ve cuánto lleva y en qué.
- **FIRST VIEWPORT:** la banda blanca con las secciones, Semana/Mes y el total. La etiqueta blanca, centrada en el gris, con "Qué es" y "0,00 €" a la derecha. Debajo, los grupos.
- **FORM:** pantalla estándar de Android (selector segmentado, hoja inferior, aviso con deshacer) con un solo gesto propio: el círculo y el tick dibujados al guardar. seed: none (pinned): «quiero más minimalismo», «una letra, sin negritas», versión «Niebla» elegida por el usuario entre tres.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance".

## Cómo está hecha

- **Plataforma:** PWA con manifiesto ("Gastos", `display: standalone`, vertical, color de tema `#f1f2f4`, icono acorde a Niebla) y service worker que guarda la app para usarla sin conexión.
- **Código:** HTML, CSS y JavaScript con módulos nativos, sin framework ni compilación. La lógica pura va en módulos separados de la interfaz para poder probarla: importes, sugerencias, orden de grupos, periodos, fijos, CSV y copia.
- **Datos:** en IndexedDB. Importes siempre en céntimos enteros.
  - **Gasto:** `id`, `desc`, `amountCents`, `groupId`, `date` ("AAAA-MM-DD" local), `recurringId` (o vacío), `createdAt` y `updatedAt`.
  - **Grupo:** `id`, `name`, `colorIndex`, `hidden` y `createdAt`.
  - **Fijo (regla):** `id`, `desc`, `amountCents`, `groupId`, `day` (del 1 al 28), `active` y `lastMonth` (último "AAAA-MM" apuntado).
  - **Ajustes:** `lastBackupAt` e `installHintDismissedAt`.
  - **Copia:** `{ "app": "gastos", "version": 1, "exportedAt", "groups", "expenses", "recurring" }`.
- **Fijos sin servidor:** la app no hace nada mientras está cerrada.
  - Cada vez que se abre, y a medianoche si sigue abierta, recorre los fijos activos y apunta cada mes pendiente desde `lastMonth`: en el mes actual solo si el día ya ha llegado, y siempre con fecha del día N.
  - Si no la abres el día 5, la luz aparece apuntada el día 5 cuando la abras.
- **Alojamiento:** GitHub Pages, en un repositorio público nuevo de la cuenta de GitHub del usuario. Lo crea él desde el formulario que le ofrezco. Solo lleva el código.
- **Pruebas:**
  - **Unitarias** con el ejecutor de Node para toda la lógica pura. Incluyen la semana que empieza el lunes, el cambio de mes, los fijos con meses saltados y la normalización de nombres de grupo.
  - **De extremo a extremo** con Playwright a 412 × 870 y 360 × 560:
    - apuntar, sugerencias, elegir, cambiar y crear grupo;
    - Guardar sin precio, el efecto de guardar y Deshacer;
    - el menú de fecha, incluido Cada mes;
    - deslizar entre secciones, Semana/Mes y los meses anteriores con Ver más;
    - editar en la hoja (importe, día, grupo), dejar de repetir y borrar, y el filtro desde Resumen;
    - copia y restauración, exportar y uso sin conexión;
    - **que el teclado no se abra nunca solo.**
- **Revisión final** según Impeccable: capturas en móvil, contraste, estados y textos. Al terminar se escribe un `DESIGN.md` con los valores reales.

## Lo que queda a criterio de quien lo construya

- El icono de la app, dentro de Niebla.
- La organización de archivos y módulos.
- Los detalles de la hoja de editar y de la pantalla de Grupos, siguiendo el mismo sistema.
- Los textos menores que aquí no aparecen: cortos, claros, sin disculpas y sin tutoriales.
