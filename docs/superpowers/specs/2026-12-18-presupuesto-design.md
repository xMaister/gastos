# Marca de presupuesto semanal al apuntar — diseño (corto)

Fecha: 18 de diciembre de 2026. Aprobado por el usuario: «Sí, hazlo así».

## Para qué

El usuario se pasa cada lunes 150 € a una cuenta para sus gastos de la semana (salir, tomar algo, comer fuera, caprichos, suscripciones como YouTube Premium). Lo lleva fuera de la app, con esa transferencia. En la app apunta absolutamente todo para ver en qué se le va el dinero, y quiere marcar en cada gasto si entra o no en ese presupuesto semanal. Fuera quedan pocas cosas y siempre parecidas: el alquiler, la mutua, el parking y el súper.

## Objetivos

- Al apuntar, decidir en un toque si el gasto entra en el presupuesto semanal: **Sí** o **No**.
- Ninguna opción viene marcada: hay que elegir para poder guardar, «para no equivocarme».
- Poder corregirlo después, en la hoja de editar el gasto.
- Que los fijos recuerden la marca para todos los meses.
- Que la marca salga en el Excel y en la copia de seguridad.

## No objetivos

- No hay importe de presupuesto (ni 150 €) en ningún sitio de la app.
- La banda de arriba no cambia: sigue el total de siempre.
- No hay totales, barras ni avisos de presupuesto.
- Los grupos no deciden la marca (el usuario lo descartó: un mueble y el alquiler pueden ir en el mismo grupo).

## Anti-objetivos

- Que apuntar sea más lento que un toque más.
- Que la marca venga puesta de entrada y se cuele un gasto sin decidir.
- Que se abra el teclado solo por esto.

## Enfoques considerados

1. **Interruptor por grupo** (cada grupo cuenta o no). Descartado por el usuario: los grupos mezclan cosas que cuentan y que no («Piso»: un mueble sí, el alquiler no).
2. **Interruptor por fijo y por grupo.** Descartado: dos sitios que mirar, y seguía sin resolver los casos sueltos.
3. **Marca en cada gasto al apuntar, sin valor de entrada.** Elegido por el usuario.

Para el aspecto se enseñaron tres maquetas (`diseno/presupuesto/`): A, fila dentro de la etiqueta; B, selector bajo la etiqueta; C, texto discreto. El usuario eligió **B, solo el botón, sin nada de 150**.

## Decisiones

- **Apuntar:** entre la etiqueta y los grupos, una fila con el texto «Presupuesto semanal» en gris a la izquierda y un selector segmentado **Sí | No** a la derecha, con el estilo de Semana/Mes. Ninguno marcado al empezar ni después de cada guardado.
- **Guardar sin elegir:** la fila se sacude (como la etiqueta cuando falta el precio) y no guarda; no se enfoca nada ni se abre el teclado. Si falta el precio, primero pasa lo de siempre con el precio.
- **Deshacer** devuelve también la marca elegida.
- **Efecto al guardar:** la fila se funde y vuelve junto a la etiqueta y los grupos.
- **Fijos:** la marca elegida al crear un fijo con «Cada mes» se guarda en la regla y la heredan los gastos de cada mes. En la hoja del fijo (Resumen → Fijos) se puede cambiar para los meses siguientes.
- **Hoja de editar un gasto:** el mismo selector, con la marca del gasto. Si el gasto es de un fijo, cambiarla vale también para los meses siguientes, como la descripción, el importe y el grupo (decisión mía, por coherencia con esa regla).
- **Gastos ya apuntados:** quedan sin marcar; se pueden marcar desde su hoja. En la hoja, un gasto sin marcar se puede guardar sin elegir.
- **Datos:** campo `budget` en gasto y regla: `true` (Sí), `false` (No) o `null` (sin marcar). La copia sigue en versión 1 y acepta el campo ausente (copias anteriores).
- **Excel:** columna nueva «Presupuesto» al final, con «Sí», «No» o vacío.
- **Móviles pequeños (360 × 560):** Apuntar sigue cabiendo sin desplazar.
- **Textos:** «Presupuesto semanal», «Sí», «No». Sin textos de ayuda.

## Lo que queda al constructor

Nombres internos, la medida exacta de la fila (zonas de toque de 44 px) y cómo encajarla en pantallas bajas.
