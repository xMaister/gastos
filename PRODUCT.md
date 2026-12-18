# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: app web instalable (PWA) en HTML, CSS y JavaScript sin framework. Los datos se guardan en el propio móvil (IndexedDB) y la app funciona sin conexión. Se eligió así porque el usuario apunta en el momento de pagar: tiene que abrirse al instante y funcionar sin cobertura. Se aloja en GitHub Pages, en un repositorio público de la cuenta de GitHub del usuario. El repositorio solo contiene el código; los datos nunca salen del móvil.

## Users

Una sola persona, el dueño de la app. Usa un móvil Android. Apunta cada gasto en el momento de pagar: de pie en la caja o saliendo de la tienda, a menudo con el móvil en una mano y la cartera o la bolsa en la otra. Puede estar bajo la luz de una tienda, en la calle a pleno sol o en un bar de noche. Su trabajo con la app es apuntar en segundos y, más adelante, ver en qué se le va el dinero.

## Product Purpose

Saber en qué se gasta el dinero. Para eso, apuntar tiene que ser tan rápido y fácil que nunca dé pereza: si se deja de apuntar, el resumen deja de valer. Funciona si apunta todos sus gastos sin esfuerzo y, al mirar el mes, entiende de un vistazo en qué grupos se le ha ido el dinero.

## Positioning

Al abrir la app ya estás en la pantalla de apuntar: qué es, precio, un toque al grupo y Guardar. No hay pantalla de inicio, ni botón "+", ni formulario largo. Tampoco cuentas, conexión con el banco ni presupuestos.

## Operating Context

- Momento principal: justo después de pagar, con una mano, en segundos, a veces sin cobertura (sótanos, metro).
- Momento secundario: en calma, en casa, revisando el mes o corrigiendo un gasto.
- Moneda: euros. Formato español (coma decimal: 23,40 €).
- Idioma: español de España.

## Capabilities and Constraints

Confirmado en la conversación (detalle en el diseño y en el prototipo):
- Apuntar en este orden: qué es (texto libre), precio y grupo, y confirmar con Guardar. Solo el precio y el grupo son obligatorios.
- Los grupos los define el usuario. Se empieza con 8 (Súper, Comer fuera, Transporte, Casa, Ocio, Compras, Salud, Otros), se crean con "+ Nuevo" y siempre salen todos, ordenados por uso.
- Sugerencias de descripciones y del último precio, que solo se aplican si se tocan.
- Fecha: hoy por defecto; también ayer, otro día o cada mes (gasto fijo, eligiendo el día del 1 al 28; por defecto el 1).
- Los gastos fijos se apuntan solos cada mes, en su día.
- Al guardar: círculo y tick verdes, vibración corta y aviso con Deshacer.
- El teclado nunca se abre solo.
- Totales de semana (lunes a hoy, por defecto) o mes. La lista de gastos por días y el resumen por grupos siguen el periodo elegido.
- Tocando un gasto: editar, borrar o dejar de repetir.
- Copia de seguridad (para Drive o correo), restauración y exportar a Excel (CSV). Almacenamiento permanente.
- Funciona sin conexión.

Fuera de alcance: ingresos, presupuestos, conexión bancaria, compartir con otras personas, varias monedas, apuntar por voz, sincronización entre dispositivos.

## Evidence on Hand

No hay datos reales todavía. Las capturas y maquetas usan gastos de ejemplo inventados, que no se deben presentar como datos reales.

## Product Principles

1. Apuntar primero. Lo que ves al abrir la app es para apuntar; todo lo demás está a un toque o a un deslizamiento.
2. Minimalismo: nada de tutoriales, etiquetas que expliquen lo evidente ni negritas. El teclado nunca se abre solo.
3. Sin confirmaciones, con deshacer. Equivocarse cuesta un toque. La única confirmación es restaurar una copia.
4. El resumen responde a una sola pregunta: ¿en qué se me va el dinero?
5. Los datos son del usuario: están en su móvil y la copia de seguridad es fácil.

## Accessibility & Inclusion

Uso con una mano: los controles principales tienen que quedar al alcance del pulgar. Zonas táctiles de 44 px o más, salvo los grupos, que miden 38 px de alto con 8 px de separación porque así lo pidió el usuario. Precio y Guardar a la derecha: el usuario es diestro. Texto y números legibles a pleno sol (contraste alto). Respetar el ajuste del sistema de reducir movimiento.
