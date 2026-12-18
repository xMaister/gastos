# Marca de presupuesto semanal — plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** que cada gasto lleve una marca «Presupuesto semanal: Sí / No», elegida al apuntar (sin valor de entrada), corregible en las hojas, heredada por los fijos y exportada.

**Architecture:** un campo `budget` (`true | false | null`) en gastos y reglas, que pasa por `recurring.js`, `store.js`, `csv.js` y `backup.js`. Un módulo de interfaz pequeño (`ui/budget.js`) pinta y lee el selector Sí | No y lo usan Apuntar, la hoja de editar y la hoja de un fijo.

**Tech Stack:** el de la app: HTML, CSS y módulos ES sin compilación; pruebas con `node --test` y Playwright (`tests/e2e/helpers.js`).

**Spec:** `docs/superpowers/specs/2026-12-18-presupuesto-design.md` (y el diseño general `docs/superpowers/specs/2026-12-17-gastos-design.md`).

## Global Constraints

- Textos exactos: «Presupuesto semanal», «Sí», «No». Columna del Excel: «Presupuesto», con «Sí», «No» o vacío. Sin textos de ayuda.
- Ninguna opción marcada al empezar ni después de cada guardado en Apuntar.
- Guardar sin elegir: la fila se sacude con la clase `nudge` existente y no guarda; no se enfoca nada (el teclado nunca se abre solo). Si falta el precio, primero va lo del precio.
- `budget`: `true` = Sí, `false` = No, `null` = sin marcar. La copia sigue en `version: 1` y acepta el campo ausente.
- La banda de arriba no cambia. Ningún importe de presupuesto en la app.
- Zonas de toque de 44 px (el `::before` de `.seg button` ya lo da). El peso 500 solo en la opción marcada de un selector segmentado, como Semana/Mes.
- El efecto al guardar funde la fila junto a la etiqueta y los grupos, con las mismas duraciones; sin animación con `prefers-reduced-motion`.
- Apuntar cabe sin desplazar en 360 × 560 (prueba existente).

## Review Focus

- Una copia antigua sin `budget` se restaura sin errores y sus gastos quedan sin marcar (Tarea 1).
- Intro en el precio también exige elegir Sí o No antes de guardar (Tarea 2).
- Deshacer devuelve la marca elegida, y un aviso viejo no deshace el gasto nuevo (Tarea 2).
- Editar un gasto antiguo sin marcar permite «Guardar cambios» sin elegir y lo deja sin marcar (Tarea 3).
- Los meses de un fijo que se apuntan más tarde heredan la marca de la regla (Tarea 1).

---

### Task 1: Datos: campo `budget` en gastos, fijos, Excel y copia

**Files:**
- Modify: `app/js/lib/recurring.js`, `app/js/data/store.js`, `app/js/lib/csv.js`, `app/js/lib/backup.js`
- Test: `tests/unit/recurring.test.js`, `tests/unit/store.test.js`, `tests/unit/csv.test.js`, `tests/unit/backup.test.js`

**Interfaces:**
- Produces:
  - `createFixed({desc, amountCents, groupId, day, budget}, todayKey, idGen, nowISO)`: `rule.budget = budget ?? null`; cada gasto creado por la regla (también en `materialize`) lleva `budget: rule.budget ?? null`.
  - `store.addExpense({desc, amountCents, groupId, date, budget})` y `store.addFixed({desc, amountCents, groupId, day, budget})`: guardan `budget ?? null`.
  - `store.updateExpense(id, {desc, amountCents, groupId, date, budget})`: con `budget === undefined` conserva el valor del gasto; si el gasto es de un fijo, la marca nueva pasa también a la regla (como desc, importe y grupo).
  - `store.updateRule(id, {desc, amountCents, groupId, day, budget})`: igual, `undefined` conserva.
  - `toCSV`: cabecera `Fecha;Descripción;Grupo;Importe;Fijo;Presupuesto`; última columna `Sí` / `No` / vacío.
  - `parseBackup`: en gastos y reglas, `budget` ausente, `null` o booleano; cualquier otro valor → «La copia está dañada y no se puede restaurar.»

- [ ] **Step 1: Escribir las pruebas que fallan**
  - `recurring.test.js` — `'la marca de presupuesto del fijo pasa a sus gastos, también a los meses que se apuntan después'`: `createFixed({…, day:1, budget:false}, '2026-12-18', …)` → `rule.budget === false` y `expense.budget === false`; `materialize([{…regla, lastMonth:'2026-10', budget:true}], '2026-12-18', …).created.every(e => e.budget === true)`; una regla sin `budget` crea gastos con `budget === null`.
  - `store.test.js` — `'el gasto guarda la marca; sin marca queda en null'`: `addExpense({…, budget:true}).budget === true`; sin `budget` → `null`. `'editar la marca de un gasto de un fijo la cambia también en la regla; sin marca se conserva'`: `addFixed({…, day:1, budget:true})`, `updateExpense(expense.id, {…, budget:false})` → gasto y regla `false`; `updateExpense(id, {desc, amountCents, groupId, date})` (sin `budget`) → sigue `false`. `updateRule(rule.id, {…, budget:true})` → `true`.
  - `csv.test.js` — en la prueba existente, la cabecera pasa a `'Fecha;Descripción;Grupo;Importe;Fijo;Presupuesto'` y las filas terminan en `;Sí` (gasto con `budget:true`) y `;` (gasto sin `budget`); añadir un gasto con `budget:false` que termine en `;No`.
  - `backup.test.js` — `'la marca de presupuesto viaja en la copia; copias antiguas sin ella valen; un valor raro la daña'`: ida y vuelta exacta con `budget:true` en un gasto y `false` en la regla; una copia sin el campo da `ok:true`; `budget:'si'` en un gasto → `ok:false`.
- [ ] **Step 2: Ejecutar.** `npm test` → FAIL en esas pruebas.
- [ ] **Step 3: Implementar** las interfaces de arriba.
- [ ] **Step 4: Ejecutar.** `npm test` → PASS, sin fallos.
- [ ] **Step 5: Commit:** «Datos: marca de presupuesto en gastos y fijos».

---

### Task 2: Apuntar: selector Sí | No obligatorio

**Files:**
- Create: `app/js/ui/budget.js`
- Modify: `app/index.html`, `app/css/app.css`, `app/js/ui/apuntar.js`, `app/sw.js` (añadir `js/ui/budget.js` a `FILES`)
- Modify (pruebas que guardan desde Apuntar, que ahora deben elegir antes): `tests/e2e/apuntar.test.js`, `tests/e2e/robustez.test.js` (`quickSave`), `tools/review.mjs` (estados `apuntar-grupo` y `tick`)
- Test: `tests/e2e/apuntar.test.js`

**Interfaces:**
- Consumes: `store.addExpense/addFixed` con `budget` (Tarea 1).
- Produces (`app/js/ui/budget.js`):
  - `budgetHTML(id: string, value: boolean|null): string` → `<div class="seg yn" id="${id}" role="group" aria-label="Presupuesto semanal"><button type="button" data-b="1" aria-pressed>Sí</button><button type="button" data-b="0" aria-pressed>No</button></div>`, con la clase `on` y `aria-pressed="true"` en el que corresponda a `value`.
  - `readBudget(id: string): boolean|null` lee la opción marcada.
  - Un manejador de `click` en `document` que, al tocar `.yn button`, marca ese y desmarca el otro.
- En `index.html`, entre `#tag` y `#groups`: `<div class="bud" id="bud"><span>Presupuesto semanal</span>` + el selector `#yn` (pintado por `apuntar.js` con `budgetHTML('yn', null)`) `</div>`.

- [ ] **Step 1: Escribir las pruebas que fallan** (`tests/e2e/apuntar.test.js`)
  - `'presupuesto: Sí y No sin marcar; guardar sin elegir sacude la fila y no guarda'`: al abrir, los dos botones de `#yn` con `aria-pressed="false"`; precio 5, grupo Ocio, `#save` → `#bud.nudge`, 0 gastos guardados, `activeTag` distinto de `INPUT`; tocar **Sí** y `#save` → gasto guardado con `budget === true`; tras el tick, los dos otra vez `aria-pressed="false"`.
  - `'Intro en el precio también pide elegir el presupuesto'`: grupo elegido, precio, Intro sin marca → `#bud.nudge` y 0 gastos.
  - `'Deshacer devuelve la marca de presupuesto'`: **No**, guardar, Deshacer → `#yn [data-b="0"]` con `aria-pressed="true"`.
  - `'un fijo guarda la marca y la heredan sus gastos'`: Cada mes, día 1, **No**, guardar → regla y gasto con `budget === false`.
  - Antes, en todas las pruebas existentes que guardan desde Apuntar (`apuntar.test.js`, `quickSave` de `robustez.test.js`), tocar **Sí** antes de `#save` o Intro.
- [ ] **Step 2: Ejecutar.** `node --test --test-timeout=90000 tests/e2e/apuntar.test.js` → FAIL las cuatro nuevas.
- [ ] **Step 3: Implementar.**
  - `apuntar.js`: estado `budget` (`null` al empezar y tras cada guardado); `save()` exige `budget !== null` después de comprobar el precio (si no, `nudge($('bud'))` y vuelve); pasa `budget` a `addExpense/addFixed`; `before` y `undoSave` lo guardan y lo devuelven; `saveEffect` y la vuelta funden también `#bud`; `pointerdown` en los botones de `#bud` con `preventDefault` (no cierra el teclado), como en los grupos.
  - CSS como la maqueta B (`diseno/presupuesto/`): fila con el texto a la izquierda (15 px, gris) y el selector a la derecha, pegada a la etiqueta (`margin-top` negativo); botones de 34 px de alto y 58 px de ancho mínimo.
  - Que siga cabiendo en 360 × 560 (en `.bajo`, recortar huecos).
- [ ] **Step 4: Ejecutar.** `npm test && npm run e2e` → PASS todo, incluida la de 360 × 560.
- [ ] **Step 5: Commit:** «Apuntar: marca de presupuesto semanal obligatoria».

---

### Task 3: Hojas: editar un gasto y editar un fijo

**Files:**
- Modify: `app/js/ui/editsheet.js`, `app/js/ui/ajustes.js`, `app/css/app.css`
- Modify: `tests/e2e/ajustes.test.js` (cabecera del CSV)
- Test: `tests/e2e/gastos.test.js`, `tests/e2e/ajustes.test.js`

**Interfaces:**
- Consumes: `budgetHTML`, `readBudget` (Tarea 2); `updateExpense/updateRule` con `budget` (Tarea 1).
- Hoja de editar: fila `<div class="row ebud"><span>Presupuesto semanal</span>${budgetHTML('e-bud', e.budget ?? null)}</div>` antes de los botones; «Guardar cambios» pasa `budget: readBudget('e-bud')` (que es `null` si sigue sin marcar).
- Hoja de un fijo: la misma fila con id `r-bud` y el valor de la regla; «Guardar cambios» pasa `budget: readBudget('r-bud')`.

- [ ] **Step 1: Escribir las pruebas que fallan**
  - `gastos.test.js` — `'la hoja de editar muestra y cambia la marca de presupuesto'`: estado demo con un gasto `budget:true`; abrir su hoja → `#e-bud [data-b="1"]` marcado; tocar **No** y «Guardar cambios» → guardado `budget === false`. `'un gasto antiguo sin marcar se guarda sin elegir y sigue sin marcar'`: gasto sin `budget`; abrir hoja → ninguno marcado; cambiar el precio y guardar → `budget === null` (o ausente).
  - `gastos.test.js` — `'cambiar la marca de un gasto de un fijo vale para los meses siguientes'`: gasto de Netflix (`r1`) → **No** → regla `r1` con `budget === false`.
  - `ajustes.test.js` — `'la hoja de un fijo cambia su marca de presupuesto'`: abrir Luz en Fijos, **Sí**, «Guardar cambios» → regla `r3` con `budget === true`. En la prueba existente del CSV, la cabecera pasa a `'\uFEFFFecha;Descripción;Grupo;Importe;Fijo;Presupuesto\r\n'`.
- [ ] **Step 2: Ejecutar.** `node --test --test-timeout=90000 tests/e2e/gastos.test.js tests/e2e/ajustes.test.js` → FAIL las nuevas.
- [ ] **Step 3: Implementar** las dos filas y su lectura al guardar; estilo de la fila como `.sheet .row`.
- [ ] **Step 4: Ejecutar.** `npm test && npm run e2e` → PASS todo.
- [ ] **Step 5: Commit:** «Hojas: marca de presupuesto en editar gasto y fijo».

---

### Task 4: Revisión, DESIGN.md y publicación

**Files:**
- Modify: `DESIGN.md` (componente «Marca de presupuesto»), `tools/review.mjs` si hace falta

- [ ] **Step 1: Ejecutar** `node tools/review.mjs` → `"findings": {}` y ninguna parada de foco «SIN FOCO VISIBLE». Mirar las capturas de `apuntar-grupo` y `editar` en claro y oscuro, a 412 y 360.
- [ ] **Step 2: Añadir a DESIGN.md**, en Components: la fila «Presupuesto semanal» con el selector Sí | No (estilo Semana/Mes), obligatoria al apuntar, sin valor de entrada; y en Do's: «Do exigir Sí o No al guardar, sin valor de entrada».
- [ ] **Step 3: Ejecutar** `npm test && npm run e2e` → PASS todo.
- [ ] **Step 4: Commit y publicación:** «DESIGN.md: marca de presupuesto»; `git push origin main`; comprobar con `gh run watch` que termina en verde y que el despliegue de GitHub Pages queda en `success`.
