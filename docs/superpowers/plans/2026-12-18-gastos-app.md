# Gastos: plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** construir la app web instalable (PWA) "Gastos" descrita en el diseño, con datos en el móvil, sin conexión, y publicarla en GitHub Pages.

**Arquitectura:** HTML, CSS y módulos JavaScript nativos sin compilación. La lógica pura (`app/js/lib/`) no toca el DOM y se prueba con el ejecutor de Node. Un almacén en memoria (`app/js/data/store.js`) guarda todo en IndexedDB (`db.js`) y ofrece deshacer de un paso. La interfaz (`app/js/ui/`) pinta las tres secciones a partir del almacén. **El aspecto y las animaciones se portan del prototipo aprobado `diseno/prototipo/app.html`**: sus reglas CSS, sus SVG y sus funciones de animación son la referencia literal.

**Tecnología:** HTML5, CSS, ES modules, IndexedDB, Service Worker, Web Share API, Vibration API. Pruebas: `node --test` (Node 22) y Playwright 1.63 (`require('playwright')`, ya instalado; no instalar `@playwright/test`). Letra Geist 1.10.0 (OFL), alojada.

**Diseño (spec):** `docs/superpowers/specs/2026-12-17-gastos-design.md`. Contexto: `PRODUCT.md`. Referencia visual: `diseno/prototipo/app.html`.

## Global Constraints

- Idioma español de España, euros, coma decimal: `23,40 €`, con un espacio normal antes de `€`. Importes **siempre en céntimos enteros**. Importe válido: de 1 céntimo a 99.999,99 €.
- Fechas como texto `AAAA-MM-DD` en **hora local** (nunca `toISOString`). La semana empieza el **lunes**. Solo cuentan los gastos con fecha de hoy o anterior.
- **El teclado nunca se abre solo**: ningún `focus()` al cargar, al cambiar de sección o después de guardar. Solo se enfoca un campo como respuesta directa a un toque o a la tecla intro.
- Sin textos de ayuda ni tutoriales; las únicas pistas son los textos grises de los campos.
- Una sola letra, Geist (pesos de 300 a 500; el 500 solo en la pestaña activa y en Guardar). Cifras con `font-feature-settings:"tnum"`.
- Colores: fondo `#f1f2f4`; superficies `#ffffff`; tinta `#0a0a0a`; gris `#6b6b6b`; líneas `#e6e8eb`; texto de campos vacíos `#8a8a8a` (`#949494` en "0,00"); tick `#1f9d55`; Deshacer `#ffd60a`; Borrar `#c62828`. Paleta de grupos, por orden de creación: `#16a34a #dc2626 #2563eb #ea580c #7c3aed #db2777 #0d9488 #64748b #4f46e5 #ca8a04`. Tema oscuro: fondo `#101113`, superficies `#1b1c1f`, tinta `#f2f2f2`, gris `#9a9a9a`, líneas `#2a2b2f`.
- Radios: etiqueta 20 px (la única sombra de la app), tarjetas 16 px, grupos y botones 12 px. Líneas de 1 px.
- Zonas táctiles de 44 px o más, salvo los grupos (38 px de alto, 8 px de separación) y la cuadrícula de días (casillas de 36 px).
- Duraciones exactas (ms): pop del grupo 220; fundido del resto 170; viaje del grupo 340; entrada de ↺ y Guardar 300 (retrasos de 120 y 190); vuelta de grupos 360 (escalonado de 26); al guardar, fundido 216, círculo 360, tick 264, pausa 240, salida 216, rebote 504; hoja 280 al entrar y 220 al salir; menú 180; aviso 200. Con `prefers-reduced-motion: reduce`, ninguna animación.
- Vibración de 20 ms (`navigator.vibrate?.(20)`) cuando se cierra el círculo al guardar.
- Textos fijos: placeholders `Qué es`, `0,00`, `Nombre del grupo`. Menú de fecha: `Hoy`, `Ayer`, `Otro día`, `Cada mes`, y la cabecera de la cuadrícula `Cada mes, el día`. Botones: `Guardar`, `Crear`, `Guardar cambios`, `Borrar`, `Dejar de repetir`, `Ver más`, `Deshacer`, `Instalar`, `Guardar copia`, `Restaurar copia`, `Exportar a Excel`. Rangos: `3 meses`, `6 meses`, `1 año`.
- Avisos: al guardar, `«desc o grupo»  «importe»` (dos espacios); con un fijo se añade `, el día N de cada mes` o `, se apuntará el día N`. `Cambiado: «desc»  «importe»`, `Borrado: «desc»`, `«desc» ya no se repite`. Duran 4000 ms.
- Vacíos: `Aún no has apuntado nada esta semana.` / `Aún no has apuntado nada este mes.` / `Cuando apuntes gastos, aquí verás en qué se te va el dinero.`
- Todo texto que venga de datos (descripciones, nombres de grupo) entra al DOM escapado o con `textContent`.

## Review Focus

- **Importes escritos de formas distintas** ("12.5", "1.234,56", "5 €", "12,", "0", "abc"): se interpretan como en España o se rechazan sin guardar. Las pruebas están en la Tarea 1.
- **Abrir la app varias veces el mismo día, o después de meses sin abrirla:** los fijos no se duplican y se apuntan todos los meses saltados, cada uno en su día. Pruebas en las Tareas 3 y 11.
- **Fechas en los bordes:** domingo (la semana va de lunes a domingo), día 1 de mes, cambio de año y medianoche con la app abierta. Pruebas en las Tareas 1, 3, 6 y 11.
- **Restaurar un archivo que no es una copia o está dañado:** no se toca ningún dato y sale un mensaje claro. Pruebas en las Tareas 4 y 10.
- **Primer uso sin datos, descripciones de 60 caracteres y nombres de grupo de 24:** estados vacíos, gráfico con meses a cero y puntos suspensivos sin romper filas ni botones. Pruebas en las Tareas 7, 8 y 9.

---

## Estructura de archivos

```
gastos/
  package.json                 "type":"module"; scripts test y e2e
  .gitignore                   node_modules/, .impeccable/review/, test-results/
  app/                         lo que se publica
    index.html                 esqueleto: banda, tres secciones, hoja, aviso
    manifest.webmanifest
    sw.js                      service worker (caché de la app)
    css/app.css                todo el estilo (portado del prototipo) + tema oscuro
    fonts/Geist-Variable.woff2, fonts/OFL.txt
    icons/icon-192.png, icons/icon-512.png, icons/icon-maskable-512.png
    js/main.js                 arranque
    js/lib/money.js dates.js text.js groups.js suggest.js periods.js recurring.js csv.js backup.js
    js/data/db.js store.js
    js/ui/icons.js toast.js sheet.js shell.js datemenu.js apuntar.js gastos.js editsheet.js chart.js resumen.js ajustes.js install.js
  tests/unit/*.test.js         node --test
  tests/e2e/server.js helpers.js *.test.js   node --test + playwright
  .github/workflows/pages.yml
```

---

### Tarea 1: Proyecto, importes, textos y fechas

**Archivos:**
- Crear: `package.json`, `.gitignore`, `app/js/lib/money.js`, `app/js/lib/text.js`, `app/js/lib/dates.js`
- Pruebas: `tests/unit/money.test.js`, `tests/unit/text.test.js`, `tests/unit/dates.test.js`

**Interfaces:**
- Produce `money.js`: `parseAmount(text: string): number` (céntimos; 0 si no es válido), `formatEUR(cents): string`, `formatEURShort(cents): string` (euros redondeados), `formatCompact(cents): string`, `amountToInput(cents): string`, `MAX_CENTS = 9999999`.
- Produce `text.js`: `norm(s): string`, `cleanText(s): string`, `capitalize(s): string`.
- Produce `dates.js`: `dateKey(d: Date): string`, `addDays(key, n): string`, `weekStartKey(key): string`, `monthOf(key): string` ("AAAA-MM"), `addMonths(ym, n): string`, `dayOfMonth(key): number`, `monthName(ym, currentYear): string`, `monthShort(ym): string`, `dayLabel(key, todayKey): string`, `shortDate(key): string`, `longDate(key): string` ("1 de diciembre").

- [ ] **Paso 1: Iniciar el repositorio y `package.json`**

```bash
cd /home/user/gastos && git init -b main
```
`package.json`: `{"name":"gastos","private":true,"type":"module","scripts":{"test":"node --test \"tests/unit/**/*.test.js\"","e2e":"node --test --test-concurrency=1 \"tests/e2e/**/*.test.js\""}}`. `.gitignore`: `node_modules/`, `test-results/`, `.impeccable/review/`.

- [ ] **Paso 2: Escribir las pruebas que fallan**

```js
// tests/unit/money.test.js
import test from 'node:test'; import assert from 'node:assert/strict';
import { parseAmount, formatEUR, formatEURShort, formatCompact, amountToInput } from '../../app/js/lib/money.js';
test('parseAmount entiende cómo se escribe en España', () => {
  assert.equal(parseAmount('23,40'), 2340); assert.equal(parseAmount('23.40'), 2340);
  assert.equal(parseAmount('12,5'), 1250); assert.equal(parseAmount('12.5'), 1250);
  assert.equal(parseAmount('1.234,56'), 123456); assert.equal(parseAmount('1.234'), 123400);
  assert.equal(parseAmount('1234'), 123400); assert.equal(parseAmount(' 5 € '), 500);
  assert.equal(parseAmount('12,'), 1200); assert.equal(parseAmount('99999,99'), 9999999);
});
test('parseAmount rechaza lo que no es un importe válido', () => {
  for (const t of ['', '0', '0,00', 'abc', '-3', '12,345', '100000', '1,2,3']) assert.equal(parseAmount(t), 0, t);
});
test('formatos', () => {
  assert.equal(formatEUR(2340), '23,40 €'); assert.equal(formatEUR(123456), '1234,56 €');
  assert.equal(formatEUR(1234500), '12.345,00 €'); assert.equal(formatEURShort(42740), '427 €');
  assert.equal(formatCompact(42740), '427'); assert.equal(formatCompact(123456), '1,2k');
  assert.equal(amountToInput(2340), '23,40'); assert.equal(amountToInput(123456), '1234,56');
});
```
```js
// tests/unit/text.test.js
test('norm ignora tildes, mayúsculas y espacios', () => {
  assert.equal(norm('  Súper  '), 'super'); assert.equal(norm('Comida  con AMIGOS'), 'comida con amigos');
  assert.equal(cleanText(' a   b '), 'a b'); assert.equal(capitalize('moto'), 'Moto');
});
```
```js
// tests/unit/dates.test.js  (18-12-2026 es viernes)
test('claves locales y semana desde el lunes', () => {
  assert.equal(dateKey(new Date(2026, 11, 18, 23, 59)), '2026-12-18');
  assert.equal(weekStartKey('2026-12-18'), '2026-12-14'); assert.equal(weekStartKey('2026-12-20'), '2026-12-14');
  assert.equal(weekStartKey('2026-12-14'), '2026-12-14'); assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addMonths('2026-01', -1), '2025-12'); assert.equal(monthOf('2026-12-05'), '2026-12');
});
test('nombres en español', () => {
  assert.equal(monthName('2026-11', 2026), 'Noviembre'); assert.equal(monthName('2025-11', 2026), 'Noviembre 2025');
  assert.equal(monthShort('2026-09'), 'sep'); assert.equal(monthShort('2026-12'), 'dic');
  assert.equal(dayLabel('2026-12-18', '2026-12-18'), 'Hoy'); assert.equal(dayLabel('2026-12-17', '2026-12-18'), 'Ayer');
  assert.equal(dayLabel('2026-12-16', '2026-12-18'), 'Miércoles 16'); assert.equal(shortDate('2026-12-15'), '15 dic');
  assert.equal(longDate('2026-12-01'), '1 de diciembre');
});
```

- [ ] **Paso 3: Ejecutar y ver que fallan.** `npm test`. Esperado: FAIL (no existen los módulos).

- [ ] **Paso 4: Implementar los tres módulos.** Formato con `Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})` (en es-ES, 4 cifras no llevan punto de miles). `parseAmount`: quitar espacios y `€`. Si hay `.` y `,`, los puntos son de miles. Si solo hay `.` con exactamente 3 cifras detrás, es de miles; si no, es decimal. Más de 2 decimales, más de un separador decimal o un resultado ≤ 0 o > `MAX_CENTS` devuelven 0. Nombres con `Intl.DateTimeFormat('es-ES', …)`, la primera letra en mayúscula y `monthShort` recortado a 3 letras sin punto. `norm` usa `normalize('NFD')` y quita los diacríticos.

- [ ] **Paso 5: Ejecutar.** `npm test`. Esperado: PASS.

- [ ] **Paso 6: Commit** de `package.json .gitignore app/js/lib tests/unit` y además `PRODUCT.md docs diseno`: "Proyecto y lógica de importes, textos y fechas".

---

### Tarea 2: Grupos, sugerencias y periodos

**Archivos:**
- Crear: `app/js/lib/groups.js`, `app/js/lib/suggest.js`, `app/js/lib/periods.js`
- Pruebas: `tests/unit/groups.test.js`, `tests/unit/suggest.test.js`, `tests/unit/periods.test.js`

**Interfaces:**
- Consume: `norm`, `capitalize` (Tarea 1); `addDays`, `weekStartKey`, `monthOf`, `addMonths` (Tarea 1).
- Tipos: `Expense {id, desc, amountCents, groupId, date, recurringId|null, createdAt, updatedAt}`, `Group {id, name, colorIndex, hidden, createdAt}`.
- Produce `groups.js`: `PALETTE` (los 10 colores), `DEFAULT_GROUP_NAMES = ['Súper','Comer fuera','Transporte','Casa','Ocio','Compras','Salud','Otros']`, `defaultGroups(nowISO, idGen): Group[]`, `orderByUse(groups, expenses, todayKey): Group[]` (solo visibles), `findGroupByName(groups, name): Group|undefined`, `newGroup(name, groups, nowISO, idGen): Group`.
- Produce `suggest.js`: `suggestDesc(expenses, query): string|null`, `lastPrice(expenses, desc): number|null`.
- Produce `periods.js`: `weekRange(todayKey) → {from, to}`, `inRange(expenses, from, to)`, `monthsDesc(expenses, todayKey): string[]`, `ofMonth(expenses, ym, todayKey)`, `byDayDesc(expenses) → [{date, items, totalCents}]`, `groupTotals(expenses) → [{groupId, cents, share}]`, `monthlySeries(expenses, todayKey, n) → [{ym, cents}]`, `closedAverage(series): number`, `sum(expenses): number`.

- [ ] **Paso 1: Escribir las pruebas que fallan**

```js
// groups.test.js
test('orden por uso en 90 días; empate por antigüedad; ocultos fuera', () => {
  const g = [G('a','A','2026-01-01'), G('b','B','2026-01-02'), G('c','C','2026-01-03'), {...G('h','H','2026-01-04'), hidden:true}];
  const e = [...n(3,'b','2026-12-10'), E('a','2026-10-01'), E('c','2026-11-30'), ...n(5,'c','2026-08-01'), E('h','2026-12-01')];
  assert.deepEqual(orderByUse(g, e, '2026-12-18').map(x => x.id), ['b','a','c']);
});
test('buscar por nombre sin tildes ni mayúsculas, y grupo nuevo', () => {
  const d = defaultGroups('2026-12-18T10:00:00', seqIds());
  assert.deepEqual(d.map(x => x.name), DEFAULT_GROUP_NAMES); assert.deepEqual(d.map(x => x.colorIndex), [0,1,2,3,4,5,6,7]);
  assert.equal(findGroupByName(d, 'super').name, 'Súper');
  const m = newGroup('  moto ', d, '2026-12-18T10:00:00', seqIds()); assert.equal(m.name, 'Moto'); assert.equal(m.colorIndex, 8);
});
// suggest.test.js
test('sugerencia: 2 letras por inicio, 3 también por contenido, por frecuencia, nunca la exacta', () => {
  const e = [D('Comida con amigos de las motos'), D('Comida con amigos de las motos'), D('Comic'), D('Café'), D('Café'), D('Café')];
  assert.equal(suggestDesc(e, 'c'), null); assert.equal(suggestDesc(e, 'co'), 'Comida con amigos de las motos');
  assert.equal(suggestDesc(e, 'am'), null); assert.equal(suggestDesc(e, 'amig'), 'Comida con amigos de las motos');
  assert.equal(suggestDesc(e, 'cafe'), null);
});
test('último precio por fecha más reciente', () => {
  const e = [{...D('Café'), amountCents: 170, date: '2026-12-01'}, {...D('café'), amountCents: 180, date: '2026-12-17'}];
  assert.equal(lastPrice(e, 'CAFE'), 180); assert.equal(lastPrice(e, 'té'), null);
});
// periods.test.js
test('semana, meses con gastos, serie y media de meses cerrados', () => {
  assert.deepEqual(weekRange('2026-12-20'), {from:'2026-12-14', to:'2026-12-20'});
  const e = [X(1000,'2026-12-01'), X(500,'2026-12-25'), X(2000,'2026-10-03'), X(300,'2026-10-04')];
  assert.deepEqual(monthsDesc(e, '2026-12-18'), ['2026-12','2026-10']);       // sin noviembre, sin el 25 futuro
  assert.deepEqual(monthlySeries(e, '2026-12-18', 3), [{ym:'2026-10',cents:2300},{ym:'2026-11',cents:0},{ym:'2026-12',cents:1000}]);
  assert.equal(closedAverage([{cents:2300},{cents:0},{cents:1000}]), 1150);
  assert.deepEqual(byDayDesc([X(1,'2026-12-01'), X(2,'2026-12-03'), X(3,'2026-12-03')]).map(d => [d.date, d.totalCents]), [['2026-12-03',5],['2026-12-01',1]]);
  assert.deepEqual(groupTotals([X(300,'2026-12-01','g1'), X(100,'2026-12-01','g2')]).map(r => [r.groupId, r.cents, r.share]), [['g1',300,75],['g2',100,25]]);
});
```
Las ayudas `G`, `E`, `n`, `D`, `X` y `seqIds` (`'id1'`, `'id2'`…) van al principio de cada archivo de prueba.

- [ ] **Paso 2: Ejecutar.** `npm test`. Esperado: FAIL.
- [ ] **Paso 3: Implementar.**
  - `orderByUse` cuenta los gastos con `date` entre `addDays(today,-89)` y `today`, ambos incluidos.
  - `suggestDesc`: con menos de 2 caracteres normalizados, `null`. Candidatas: las descripciones distintas (normalizadas) que empiezan por la consulta y, desde 3 caracteres, también las que la contienen. Se excluye la igual y se ordena primero las que empiezan igual y luego por frecuencia. Devuelve el texto de su aparición más reciente.
  - `share` es un porcentaje entero (`Math.round`).
  - `monthlySeries` va de la más antigua a la actual y rellena con 0.
  - `closedAverage` es la media redondeada de todos menos el último, o 0 si no hay meses cerrados.
- [ ] **Paso 4: Ejecutar.** `npm test`. Esperado: PASS.
- [ ] **Paso 5: Commit:** "Grupos, sugerencias y periodos".

---

### Tarea 3: Gastos fijos

**Archivos:**
- Crear: `app/js/lib/recurring.js`
- Pruebas: `tests/unit/recurring.test.js`

**Interfaces:**
- Consume: `monthOf`, `addMonths`, `dayOfMonth` (Tarea 1).
- Tipo: `Rule {id, desc, amountCents, groupId, day (1–28), active, lastMonth "AAAA-MM"}`.
- Produce: `createFixed({desc, amountCents, groupId, day}, todayKey, idGen, nowISO) → {rule, expense|null}` y `materialize(rules, todayKey, idGen, nowISO) → {created: Expense[], rules: Rule[]}`.

- [ ] **Paso 1: Escribir las pruebas que fallan**

```js
test('crear un fijo cuyo día ya ha pasado: gasto de este mes en su día', () => {
  const { rule, expense } = createFixed({desc:'Luz', amountCents:6420, groupId:'casa', day:1}, '2026-12-18', ids(), NOW);
  assert.equal(expense.date, '2026-12-01'); assert.equal(expense.recurringId, rule.id); assert.equal(rule.lastMonth, '2026-12');
});
test('crear un fijo cuyo día no ha llegado: sin gasto todavía', () => {
  const { rule, expense } = createFixed({desc:'Móvil', amountCents:1500, groupId:'casa', day:25}, '2026-12-18', ids(), NOW);
  assert.equal(expense, null); assert.equal(rule.lastMonth, '2026-11');
});
test('apunta los meses saltados, cada uno en su día, y no duplica', () => {
  const r = [{id:'r', desc:'Luz', amountCents:6420, groupId:'casa', day:5, active:true, lastMonth:'2026-09'}];
  const a = materialize(r, '2026-12-18', ids(), NOW);
  assert.deepEqual(a.created.map(e => e.date), ['2026-10-05','2026-11-05','2026-12-05']);
  assert.equal(a.rules[0].lastMonth, '2026-12');
  assert.equal(materialize(a.rules, '2026-12-18', ids(), NOW).created.length, 0);
});
test('el día del mes en curso solo cuando llega; cambio de año; inactivos no', () => {
  const r = [{id:'r', desc:'Móvil', amountCents:1500, groupId:'casa', day:20, active:true, lastMonth:'2026-11'}];
  assert.equal(materialize(r, '2026-12-18', ids(), NOW).created.length, 0);
  assert.deepEqual(materialize(r, '2026-12-20', ids(), NOW).created.map(e => e.date), ['2026-12-20']);
  const y = [{...r[0], day:1, lastMonth:'2026-11'}];
  assert.deepEqual(materialize(y, '2027-01-03', ids(), NOW).created.map(e => e.date), ['2026-12-01','2027-01-01']);
  assert.equal(materialize([{...r[0], active:false}], '2027-03-01', ids(), NOW).created.length, 0);
});
```

- [ ] **Paso 2: Ejecutar.** `npm test`. Esperado: FAIL.
- [ ] **Paso 3: Implementar.** No modifica las entradas: devuelve reglas nuevas. Cada gasto creado copia `desc`, `amountCents` y `groupId` de la regla.
- [ ] **Paso 4: Ejecutar.** `npm test`. Esperado: PASS.
- [ ] **Paso 5: Commit:** "Gastos fijos".

---

### Tarea 4: Exportar a Excel y copia de seguridad

**Archivos:**
- Crear: `app/js/lib/csv.js`, `app/js/lib/backup.js`
- Pruebas: `tests/unit/csv.test.js`, `tests/unit/backup.test.js`

**Interfaces:**
- Consume: `amountToInput` y `longDate` (Tarea 1).
- Produce `csv.js`: `toCSV({expenses, groups}): string`.
- Produce `backup.js`: `makeBackup({groups, expenses, rules}, now: Date) → {filename, text}`, `parseBackup(text) → {ok:true, data:{groups, expenses, rules, exportedAt}} | {ok:false, error:string}` y `restoreQuestion(currentCount, data) → string`.

- [ ] **Paso 1: Escribir las pruebas que fallan**

```js
// csv.test.js
test('CSV para Excel en español', () => {
  const t = toCSV({ groups:[{id:'g', name:'Casa'}], expenses:[
    {id:'2', desc:'Café', amountCents:180, groupId:'g', date:'2026-12-03', recurringId:null},
    {id:'1', desc:'Luz; casa', amountCents:6420, groupId:'g', date:'2026-12-01', recurringId:'r'} ]});
  assert.ok(t.startsWith('\uFEFF'));
  assert.deepEqual(t.slice(1).split('\r\n'), ['Fecha;Descripción;Grupo;Importe;Fijo', '01/12/2026;"Luz; casa";Casa;64,20;Sí', '03/12/2026;Café;Casa;1,80;', '']);
});
// backup.test.js
const S = { groups:[{id:'g', name:'Casa', colorIndex:3, hidden:false, createdAt:'2026-01-01T00:00:00'}],
  expenses:[{id:'e', desc:'Luz', amountCents:6420, groupId:'g', date:'2026-12-01', recurringId:'r', createdAt:'x', updatedAt:'x'}],
  rules:[{id:'r', desc:'Luz', amountCents:6420, groupId:'g', day:1, active:true, lastMonth:'2026-12'}] };
test('copia: nombre .txt y vuelta atrás exacta', () => {
  const b = makeBackup(S, new Date(2026, 11, 18, 10));
  assert.equal(b.filename, 'gastos-copia-2026-12-18.txt');
  const p = parseBackup(b.text); assert.equal(p.ok, true);
  assert.deepEqual({groups:p.data.groups, expenses:p.data.expenses, rules:p.data.rules}, S);
});
test('archivos que no valen: no es copia, dañada, versión nueva, grupo inexistente, día 31', () => {
  assert.deepEqual(parseBackup('hola'), {ok:false, error:'El archivo no es una copia de Gastos.'});
  assert.equal(parseBackup(JSON.stringify({app:'otra', version:1})).ok, false);
  assert.deepEqual(parseBackup(JSON.stringify({...JSON.parse(makeBackup(S,new Date()).text), version:2})), {ok:false, error:'Esta copia es de una versión más nueva de Gastos.'});
  const bad = JSON.parse(makeBackup(S, new Date()).text); bad.expenses[0].groupId = 'zzz';
  assert.deepEqual(parseBackup(JSON.stringify(bad)), {ok:false, error:'La copia está dañada y no se puede restaurar.'});
  const bad2 = JSON.parse(makeBackup(S, new Date()).text); bad2.rules[0].day = 31; assert.equal(parseBackup(JSON.stringify(bad2)).ok, false);
});
test('pregunta de restaurar', () => {
  const p = parseBackup(makeBackup(S, new Date(2026, 11, 1, 9)).text);
  assert.equal(restoreQuestion(214, p.data), 'Esto sustituirá tus 214 gastos actuales por los 1 de la copia del 1 de diciembre. ¿Restaurar?');
});
```

- [ ] **Paso 2: Ejecutar.** `npm test`. Esperado: FAIL.
- [ ] **Paso 3: Implementar.**
  - CSV ordenado por fecha ascendente, separador `;` y líneas con `\r\n`. Un campo con `;`, `"` o salto de línea va entre comillas, con las comillas duplicadas. "Fijo" es `Sí` si tiene `recurringId`.
  - La copia lleva `{app:'gastos', version:1, exportedAt, groups, expenses, rules}` con `JSON.stringify(…, null, 1)`, y `exportedAt` en hora local `AAAA-MM-DDTHH:MM:SS`.
  - `parseBackup` comprueba:
    - que los ids sean texto;
    - que `amountCents` sea un entero entre 1 y 9999999;
    - que `date` tenga el formato `AAAA-MM-DD`;
    - que cada `groupId` exista;
    - que `day` vaya de 1 a 28.
- [ ] **Paso 4: Ejecutar.** `npm test`. Esperado: PASS.
- [ ] **Paso 5: Commit:** "Exportar a Excel y copia de seguridad".

---

### Tarea 5: Almacenamiento y estado

**Archivos:**
- Crear: `app/js/data/db.js`, `app/js/data/store.js`
- Pruebas: `tests/unit/store.test.js`. `db.js` se prueba en el navegador en la Tarea 6.

**Interfaces:**
- Consume: las Tareas 1 a 4.
- Produce `db.js`, sobre la base de datos IndexedDB `gastos` v1 con los almacenes `expenses`, `groups` y `rules` (`keyPath 'id'`) y `settings` (`keyPath 'key'`):
  - `loadAll() → Promise<{expenses, groups, rules, settings: object}>`;
  - `saveAll(state) → Promise<void>`: una sola transacción que vacía y reescribe;
  - `requestPersist() → Promise<boolean>` e `isPersisted() → Promise<boolean>`.
- Produce `store.js`: `createStore({storage, now = () => new Date(), idGen = () => crypto.randomUUID()})` devuelve un almacén con:
  - `state {expenses, groups, rules, settings}`;
  - `load()`: carga, crea los grupos por defecto si no hay ninguno, ejecuta `runRecurring()` y guarda;
  - `subscribe(fn) → unsubscribe`;
  - `addExpense({desc, amountCents, groupId, date}) → Expense`;
  - `addFixed({desc, amountCents, groupId, day}) → {rule, expense|null}`;
  - `updateExpense(id, {desc, amountCents, groupId, date})`;
  - `deleteExpense(id)`;
  - `stopRule(id)`;
  - `updateRule(id, {desc, amountCents, groupId, day})`;
  - `addGroup(name) → Group`;
  - `updateGroup(id, {name?, colorIndex?, hidden?})`;
  - `replaceAll({groups, expenses, rules})`;
  - `setSetting(key, value)`;
  - `runRecurring() → number`;
  - `undo() → {kind}|null`, con `kind` entre `'add' | 'fixed' | 'edit' | 'delete' | 'stop' | 'rule'`.
  - Cada cambio guarda una foto previa para deshacer (un solo paso), persiste con `storage.saveAll` y avisa a los suscriptores.

- [ ] **Paso 1: Escribir las pruebas que fallan** con un almacenamiento en memoria: `mem()` devuelve `{loadAll, saveAll, saved: []}` y apunta cada `saveAll`.

```js
test('primer arranque: 8 grupos por defecto, guardados', async () => {
  const st = mem(); const s = createStore({storage:st, now:() => new Date(2026,11,18,10), idGen:ids()}); await s.load();
  assert.equal(s.state.groups.length, 8); assert.equal(st.saved.at(-1).groups.length, 8);
});
test('apuntar y deshacer', async () => {
  const s = await loaded(); const e = s.addExpense({desc:'Café', amountCents:180, groupId:s.state.groups[1].id, date:'2026-12-18'});
  assert.equal(s.state.expenses.length, 1); assert.deepEqual(s.undo(), {kind:'add'}); assert.equal(s.state.expenses.length, 0);
});
test('editar un fijo cambia la regla salvo el día; dejar de repetir y deshacer', async () => {
  const s = await loaded(); const { rule, expense } = s.addFixed({desc:'Luz', amountCents:6420, groupId:s.state.groups[3].id, day:1});
  s.updateExpense(expense.id, {desc:'Luz casa', amountCents:7000, groupId:s.state.groups[0].id, date:'2026-12-02'});
  const r = s.state.rules.find(x => x.id === rule.id);
  assert.deepEqual([r.desc, r.amountCents, r.groupId, r.day], ['Luz casa', 7000, s.state.groups[0].id, 1]);
  s.stopRule(rule.id); assert.equal(s.state.rules[0].active, false); s.undo(); assert.equal(s.state.rules[0].active, true);
});
test('grupo con el mismo nombre normalizado reutiliza el existente', async () => {
  const s = await loaded(); assert.equal(s.addGroup('super').name, 'Súper'); assert.equal(s.state.groups.length, 8);
});
test('cargar dos veces el mismo día no duplica fijos', async () => {
  const st = mem(); const opts = {storage:st, now:() => new Date(2026,11,18,10), idGen:ids()};
  const a = createStore(opts); await a.load(); a.addFixed({desc:'Luz', amountCents:6420, groupId:a.state.groups[3].id, day:1});
  const b = createStore(opts); await b.load(); assert.equal(b.state.expenses.length, 1);
});
```

- [ ] **Paso 2: Ejecutar.** `npm test`. Esperado: FAIL.
- [ ] **Paso 3: Implementar** `store.js`, todo síncrono en memoria: `saveAll` se lanza sin esperar y en orden, y un fallo de guardado se avisa a los suscriptores con `{error}`. `db.js` envuelve IndexedDB con promesas. `requestPersist` usa `navigator.storage?.persist?.()`.
- [ ] **Paso 4: Ejecutar.** `npm test`. Esperado: PASS.
- [ ] **Paso 5: Commit:** "Almacenamiento y estado con deshacer".

---

### Tarea 6: Esqueleto de la app, estilo y banco de pruebas en navegador

**Archivos:**
- Crear: `app/index.html`, `app/css/app.css`, `app/fonts/Geist-Variable.woff2`, `app/fonts/OFL.txt`, `app/js/main.js`, `app/js/ui/icons.js`, `app/js/ui/toast.js`, `app/js/ui/shell.js`
- Pruebas: `tests/e2e/server.js`, `tests/e2e/helpers.js`, `tests/e2e/shell.test.js`

**Interfaces:**
- Consume: `createStore`, `db.js`, `periods.js` y `money.js`.
- Produce `shell.js`: `mountShell(ctx)`, con `ctx = {store, today(): string, period: 'semana'|'mes', page: 0|1|2, shown: number (empieza en 3), setPeriod(p), goTo(page, {smooth}), onPage(fn), visibleMonth(): string, drawTotal(animate: boolean), toast(text, {onUndo})}`. `drawTotal` pinta el total de arriba: en Semana, el de la semana; en Mes, el de `visibleMonth()`, que Gastos y Resumen sustituyen (Tareas 8 y 9). Hasta entonces, `visibleMonth()` devuelve el mes en curso.
- Produce `icons.js`: `ICONS.rotate`, `repeat`, `calendar`, `x`, `back`, `pencil` y `chevron`, como cadenas SVG de Lucide copiadas del prototipo.
- Produce `toast.js`: `showToast(text, {onUndo}?)`, con 4000 ms y `Deshacer` en amarillo.
- Produce `helpers.js`:
  - `startServer() → {url, close}`: estático sobre `app/`, con los tipos MIME de `.js`, `.css`, `.webmanifest`, `.woff2` y `.png`;
  - `openApp(browser, {viewport={width:412,height:870}, now='2026-12-18T10:00:00', state=null}) → page`: contexto con `hasTouch`, `page.clock.setFixedTime(new Date(now))` antes de cargar y, si hay `state`, lo escribe con `await import('/js/data/db.js').then(m => m.saveAll(state))` y recarga;
  - `demoState({today, months=12})`: datos de ejemplo deterministas, portados de la semilla del prototipo, con los fijos Netflix y Gimnasio (día 1) y Luz (día 5);
  - `activeTag(page)`: el `tagName` del elemento activo.

- [ ] **Paso 1: Copiar la letra.**

```bash
cd /tmp && npm pack geist@1.10.0 --silent && tar -xzf geist-1.10.0.tgz && cp package/dist/fonts/geist-sans/Geist-Variable.woff2 /home/user/gastos/app/fonts/ && cp package/LICENSE.txt /home/user/gastos/app/fonts/OFL.txt
```

- [ ] **Paso 2: Escribir las pruebas que fallan** (`tests/e2e/shell.test.js`, con `before` que arranca el servidor y Chromium)

```js
test('abre sin datos: Semana marcada, total 0,00 €, ningún campo enfocado', async () => {
  const p = await openApp(browser); assert.equal(await p.locator('#per .on').innerText(), 'Semana');
  assert.equal(await p.locator('#tot').innerText(), '0,00 €'); assert.equal(await activeTag(p), 'BODY');
});
test('deslizar y tocar el menú cambia de sección sin abrir el teclado', async () => {
  const p = await openApp(browser, {state: demoState({today:'2026-12-18'})});
  await p.evaluate(() => { const g = document.getElementById('pager'); g.scrollTo({left: g.clientWidth}); }); await p.waitForTimeout(400);
  assert.equal(await p.locator('#tabs .on').innerText(), 'Gastos');
  await p.locator('#tabs [data-i="0"]').click(); await p.waitForTimeout(400); assert.equal(await activeTag(p), 'BODY');
});
test('Semana es de lunes a hoy, también en domingo', async () => {
  const p = await openApp(browser, {now:'2026-12-20T12:00:00', state: demoState({today:'2026-12-20'})});
  assert.equal(await p.locator('#tot').innerText(), await p.evaluate(expectedWeekTotal, '2026-12-14'));
});
test('Mes muestra el total del mes en curso; los datos sobreviven a recargar', async () => { /* setPeriod mes → total del 1 a hoy; reload → mismo total */ });
```
`expectedWeekTotal` suma en la página los gastos del estado desde el lunes hasta hoy, con la lógica de `periods.js`.

- [ ] **Paso 3: Ejecutar.** `npm run e2e`. Esperado: FAIL.
- [ ] **Paso 4: Implementar.**
  - `index.html`: la estructura del prototipo (banda `.top` con `#tabs` y `#per`/`#tot`, `#pager` con `#v-apuntar`, `#v-gastos` y `#v-resumen`, `#dim`, `#sheet` y `#toast`) y `<meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">`.
  - `app.css`: se porta el CSS del prototipo, con `@font-face` de Geist (`font-weight 300 500`, `font-display: swap`) y los tokens de Global Constraints como variables CSS. Se añade el tema oscuro con `@media (prefers-color-scheme: dark)`. Las zonas de toque pequeñas (botón de fecha, Semana/Mes y ✕) se amplían a 44 px con un `::before` transparente.
  - `main.js`: crea el almacén con `db.js`, `await store.load()`, monta el shell y las secciones, y registra `sw.js` (Tarea 11). En `#pager` se pasa de sección con `scroll-snap`, como en el prototipo; al salir de Apuntar se hace `document.activeElement.blur()`.
- [ ] **Paso 5: Ejecutar.** `npm run e2e`. Esperado: PASS.
- [ ] **Paso 6: Commit:** "Esqueleto, estilo Niebla y banco de pruebas".

---

### Tarea 7: Apuntar

**Archivos:**
- Crear: `app/js/ui/apuntar.js`, `app/js/ui/datemenu.js`
- Pruebas: `tests/e2e/apuntar.test.js`

**Interfaces:**
- Consume: `ctx` (Tarea 6), `store.addExpense`, `addFixed`, `addGroup` y `undo` (Tarea 5), `suggestDesc` y `lastPrice` (Tarea 2), `orderByUse` (Tarea 2), `parseAmount` y `formatEUR` (Tarea 1).
- Produce `datemenu.js`: `openDateMenu(anchorEl, current, onPick)`, con `current` y el resultado de la forma `{t:'hoy'} | {t:'ayer'} | {t:'fecha', d} | {t:'mes', day}`. La reutiliza la hoja de Fijos (Tarea 10) con `{only:'days'}`.
- Produce `apuntar.js`: `mountApuntar(ctx)` y `refreshGroupOrder()`, a la que llama el shell al entrar en Apuntar.

- [ ] **Paso 1: Escribir las pruebas que fallan** (412 × 870 salvo que se diga otra cosa)

```js
test('apuntar: qué es, precio, grupo y Guardar; tick, aviso y etiqueta limpia sin teclado', async () => {
  const p = await openApp(browser); await p.locator('#desc').click(); await p.keyboard.type('Comida con amigos de las motos');
  await p.keyboard.press('Enter'); assert.equal(await p.evaluate(() => document.activeElement.id), 'price');
  await p.keyboard.type('32'); await p.locator('.g[data-g]', {hasText:'Comer fuera'}).click();
  await p.locator('#save').click(); await p.waitForSelector('.fxfull'); await p.waitForTimeout(1700);
  assert.equal(await p.locator('#tm').innerText(), 'Comida con amigos de las motos  32,00 €');
  assert.equal(await p.locator('#desc').inputValue(), ''); assert.equal(await activeTag(p), 'BODY');
});
test('Deshacer devuelve texto, precio, grupo y fecha', async () => { /* … tras Deshacer: #desc, #price, #selg y #day con lo de antes, y 0 gastos */ });
test('Guardar sin precio: sacudida y se abre el precio, no guarda', async () => { /* aria-disabled=true; activeElement price; gastos 0 */ });
test('sugerencias: solo rellenan al tocarlas', async () => { /* estado con 'Café' 1,80; escribir 'Ca' → #h-desc 'Café' visible, #desc sigue 'Ca'; tocar → 'Café' y #h-price '1,80 €' */ });
test('elegir, cambiar con ↺ y crear grupo; "super" usa Súper; ✕ cancela', async () => { /* … */ });
test('menú de fecha: Ayer se mantiene; Cada mes día 25 avisa "se apuntará el día 25" y no aparece en Gastos', async () => { /* … */ });
test('primer uso y textos largos: 60 caracteres no rompen la etiqueta; grupo de 24 cabe en su botón', async () => { /* scrollWidth <= clientWidth de .tag y del botón */ });
test('360×560: Apuntar cabe sin desplazamiento con el teclado cerrado', async () => {
  const p = await openApp(browser, {viewport:{width:360,height:560}, state: demoState({today:'2026-12-18'})});
  assert.ok(await p.evaluate(() => { const s = document.querySelector('.stage'); return s.scrollHeight <= s.clientHeight; }));
});
```

- [ ] **Paso 2: Ejecutar.** `npm run e2e`. Esperado: FAIL.
- [ ] **Paso 3: Implementar portando del prototipo**, sin cambiar los tiempos de Global Constraints:
  - `hints()`;
  - el pintado de grupos, `pick(id, btn)` y `unpick()` (el hueco de los grupos conserva su altura y los grupos vuelven con `showGroups()`);
  - `createGroup()` con ✕ y Escape;
  - el menú de fecha con la cuadrícula del 1 al 28 (el 1 marcado de entrada) y "Otro día" con un `<input type=date>` superpuesto y `max` igual a hoy;
  - `save()` con el efecto `FXS.d`, con los campos vaciados mientras no se ven y la vibración.

  Reglas:
  - Intro en "Qué es" pasa al precio. Intro en el precio guarda si hay grupo; si no, hace `blur()`.
  - "Cada mes" vuelve a Hoy tras guardar. Ayer y Otro día vuelven a Hoy tras 5 minutos con la app en segundo plano (`visibilitychange`) o al cambiar el día.
  - El orden de los grupos se recalcula solo en `refreshGroupOrder()`.
  - Al guardar el primer gasto se llama a `requestPersist()`.
- [ ] **Paso 4: Ejecutar.** `npm run e2e`. Esperado: PASS.
- [ ] **Paso 5: Commit:** "Apuntar".

---

### Tarea 8: Gastos y hoja de editar

**Archivos:**
- Crear: `app/js/ui/gastos.js`, `app/js/ui/sheet.js`, `app/js/ui/editsheet.js`
- Pruebas: `tests/e2e/gastos.test.js`

**Interfaces:**
- Consume: `byDayDesc`, `monthsDesc`, `ofMonth` y `weekRange` (Tarea 2); `store.updateExpense`, `deleteExpense`, `stopRule` y `undo`.
- Produce `sheet.js`: `showSheet(html)`, `closeSheet() → Promise` y `isSheetOpen()`.
- Produce `gastos.js`: `mountGastos(ctx)`, `setFilter(groupId|null)` y `visibleMonth(): string`. Los meses cargados los marca `ctx.shown`, compartido con Resumen: empieza en 3 y suma 3 con cada Ver más.

- [ ] **Paso 1: Escribir las pruebas que fallan**

```js
test('Semana: días con su total en bloques; vacío con su texto', async () => { /* sin datos: 'Aún no has apuntado nada esta semana.' */ });
test('Mes: nombre del mes fijo arriba, total de arriba sigue al mes, Ver más carga 3 más', async () => {
  const p = await openApp(browser, {state: demoState({today:'2026-12-18', months:12})}); /* per mes, ir a Gastos */
  // .mh2 de diciembre, noviembre y octubre; desplazar hasta noviembre → #tot = total de noviembre; Ver más → 6 meses
});
test('editar en la hoja: precio, día (calendario) y grupo con lápiz; Deshacer', async () => {
  // tocar Mercadona → .etag con valores; activeTag BODY; cambiar precio a 25,10, fecha 15 dic, grupo Compras con .pen
  // Guardar cambios → aviso 'Cambiado: Mercadona  25,10 €', fila bajo 'Martes 15'; Deshacer → vuelve
});
test('fijo: símbolo de repetir; Dejar de repetir quita el símbolo y se puede deshacer', async () => { /* … */ });
test('Borrar desde la hoja y Deshacer', async () => { /* … */ });
test('descripción de 60 caracteres: la fila acaba en puntos suspensivos y el importe se ve entero', async () => { /* … */ });
```

- [ ] **Paso 2: Ejecutar.** `npm run e2e`. Esperado: FAIL.
- [ ] **Paso 3: Implementar portando del prototipo:**
  - `dayBlocks()`, `drawList()` con anclas `.anc` y `.mh2` fijo, `visibleYm()` (borde superior más 4 px, más la altura del gráfico fijo cuando lo hay) y `drawTotal()` con fundido;
  - la hoja `openSheet()` con la etiqueta, el lápiz (`togglePen`) y el `<input type=date>` en el botón del día.

  Reglas:
  - Al editar un fijo cambian la descripción, el importe y el grupo; el día solo mueve ese gasto.
  - Filtro por grupo: una pastilla `● Nombre ✕` arriba de la lista.
- [ ] **Paso 4: Ejecutar.** `npm run e2e`. Esperado: PASS.
- [ ] **Paso 5: Commit:** "Gastos y edición en la misma pantalla".

---

### Tarea 9: Resumen y gráfico de meses

**Archivos:**
- Crear: `app/js/ui/resumen.js`, `app/js/ui/chart.js`
- Pruebas: `tests/e2e/resumen.test.js`

**Interfaces:**
- Consume: `monthlySeries`, `closedAverage` y `groupTotals` (Tarea 2); `formatEURShort` y `formatCompact` (Tarea 1); `ctx.shown` y `ctx.visibleMonth` (Tarea 8).
- Produce `chart.js`: `chartSVG(series, {selected, width, range}) → string`, con píldoras de base recta, ejes izquierdo y de base en `#d9dce0`, total encima de cada columna, media discontinua y su leyenda arriba a la derecha (`media 503 €`).
- Produce `resumen.js`: `mountResumen(ctx)` y `goMonth(index)`.

- [ ] **Paso 1: Escribir las pruebas que fallan**

```js
test('gráfico: 6 meses de entrada, este mes en negro, total en cada columna, media de meses cerrados', async () => {
  // .rng .on = '6 meses'; 6 .bar2; .bar2.cur es la última; 6 textos .cv2; texto de .akey = 'media ' + formatEURShort(closedAverage)
});
test('1 año: 12 columnas, totales sin €; 3 meses: 3 columnas', async () => { /* … */ });
test('tocar una columna: el gráfico se queda fijo y el resumen sube a ese mes; deslizar lo suelta', async () => {
  // estando en Semana: tocar agosto → per = Mes; #chw arriba (top 0); .mh2 'Agosto' justo debajo; #tot = total de agosto
  // desplazar 80 px a mano → #chw top -80; desplazar 400 más → ya no está fijo
});
test('filas por grupo con porcentaje; tocar una lleva a Gastos filtrado', async () => { /* … */ });
test('sin datos: gráfico con meses a cero sin errores y el texto vacío', async () => { /* … */ });
```

- [ ] **Paso 2: Ejecutar.** `npm run e2e`. Esperado: FAIL.
- [ ] **Paso 3: Implementar portando del prototipo** `axesChart` (versión `CS='7'`), `resCard`, `goMonth`, `pin()`/`setPin()` y el soltado progresivo al deslizar. El fijo se sigue con `--pt` y `--pin`.
  - La media es la de los meses cerrados de la serie visible.
  - Si un mes tocado no está cargado, se aumenta `shown`.
  - Abajo va la tarjeta de opciones: Fijos (con "N fijos, X € al mes"), Grupos, Copia de seguridad y Exportar a Excel, que se conectan en la Tarea 10.
- [ ] **Paso 4: Ejecutar.** `npm run e2e`. Esperado: PASS.
- [ ] **Paso 5: Commit:** "Resumen y gráfico de meses".

---

### Tarea 10: Fijos, Grupos, Copia, Exportar e Instalar

**Archivos:**
- Crear: `app/js/ui/ajustes.js`, `app/js/ui/install.js`
- Pruebas: `tests/e2e/ajustes.test.js`

**Interfaces:**
- Consume: `store.updateRule`, `stopRule`, `updateGroup`, `replaceAll` y `setSetting`; `makeBackup`, `parseBackup` y `restoreQuestion` (Tarea 4); `toCSV` (Tarea 4); `openDateMenu(…, {only:'days'})` (Tarea 7); `isPersisted` (Tarea 5).
- Produce `ajustes.js`: `openFijos()`, `openGroups()`, `openBackup()` y `exportCSV()`.
- Produce `install.js`: `mountInstallHint(ctx)`.

- [ ] **Paso 1: Escribir las pruebas que fallan**

```js
test('Fijos: lista con total al mes; cambiar importe y día; Dejar de repetir', async () => { /* … */ });
test('Grupos: renombrar, cambiar color, ocultar (no sale en Apuntar; sus gastos siguen)', async () => { /* … */ });
test('Guardar copia: archivo gastos-copia-2026-12-18.txt (descarga si no hay compartir)', async () => {
  // page.waitForEvent('download') → suggestedFilename(); el contenido pasa parseBackup
});
test('Restaurar: pregunta con números, Cancelar no toca nada, Restaurar sustituye', async () => { /* setInputFiles con la copia */ });
test('Restaurar un archivo que no es copia: mensaje y datos intactos', async () => {
  // setInputFiles con 'hola' → texto 'El archivo no es una copia de Gastos.'; mismo número de gastos
});
test('Exportar a Excel descarga un CSV que empieza por BOM y la cabecera', async () => { /* … */ });
test('recordatorio de copia entre el día 1 y el 7 si la última tiene más de 25 días', async () => { /* now 2027-01-03 → 'Guarda la copia de diciembre' */ });
```

- [ ] **Paso 2: Ejecutar.** `npm run e2e`. Esperado: FAIL.
- [ ] **Paso 3: Implementar.**
  - Las pantallas son hojas inferiores con el estilo de la hoja de editar. En la de un fijo, el botón `Día N` abre la cuadrícula.
  - Compartir: `navigator.canShare?.({files:[file]})` y `navigator.share`; si no hay, se descarga con `<a download>`. La copia se comparte como `text/plain`.
  - Restaurar: `<input type=file accept=".txt,.json,text/plain,application/json">`. La confirmación es un diálogo propio con **Restaurar** y **Cancelar**, nunca `confirm()`.
  - En la hoja de Copia: `Última copia: 1 de diciembre` (o `Aún no has hecho ninguna copia.`), y `Tus datos están protegidos en este móvil` o `Este móvil podría borrar los datos si se queda sin espacio: haz copias a menudo`.
  - Aviso de instalación: escucha `beforeinstallprompt`. Solo se muestra si no se está en `display-mode: standalone`. Al cerrarlo se guarda `installHintDismissedAt`, y no vuelve en 30 días.
- [ ] **Paso 4: Ejecutar.** `npm run e2e`. Esperado: PASS.
- [ ] **Paso 5: Commit:** "Fijos, grupos, copia, exportar e instalar".

---

### Tarea 11: App instalable y sin conexión; fijos al abrir y a medianoche

**Archivos:**
- Crear: `app/manifest.webmanifest`, `app/sw.js`, `app/icons/icon-192.png`, `app/icons/icon-512.png`, `app/icons/icon-maskable-512.png`
- Modificar: `app/index.html` (enlaces al manifiesto e iconos, `theme-color` `#f1f2f4`), `app/js/main.js`
- Pruebas: `tests/e2e/pwa.test.js`

**Interfaces:**
- Consume: `store.runRecurring()` (Tarea 5).
- Produce: `sw.js` con la caché `gastos-v1`. Precarga la lista explícita de todos los archivos de `app/` y responde primero desde la caché. Al cambiar de versión borra las cachés viejas.

- [ ] **Paso 1: Escribir las pruebas que fallan**

```js
test('manifiesto válido: Gastos, standalone, vertical, iconos 192 y 512', async () => { /* fetch del manifiesto y comprobación de campos */ });
test('sin conexión desde la segunda visita, con la letra', async () => {
  // visitar, esperar navigator.serviceWorker.ready, context.setOffline(true), recargar → #tabs visible y document.fonts.check('300 16px Geist')
});
test('abrir dos veces el mismo día no duplica fijos; tras meses sin abrir apunta los saltados', async () => {
  // estado con regla Luz día 5 lastMonth '2026-09' → abrir con now 2026-12-18 → 3 gastos 'Luz'; recargar → siguen 3
});
test('a medianoche con la app abierta se apunta el fijo del día', async () => {
  // regla día 19, lastMonth '2026-11'; now 2026-12-18T23:59:50; page.clock.setFixedTime('2026-12-19T00:00:05') y avanzar → aparece
});
```

- [ ] **Paso 2: Ejecutar.** `npm run e2e`. Esperado: FAIL.
- [ ] **Paso 3: Implementar.**
  - Iconos: una etiqueta blanca redondeada sobre `#f1f2f4` con un tick fino verde `#1f9d55`, generada con un script de Playwright que captura un SVG a 192 y 512 px. La versión enmascarable lleva un margen seguro del 20 %.
  - En `main.js`, se ejecuta `store.runRecurring()` al arrancar, en `visibilitychange` (al volver a primer plano) y con un temporizador al siguiente cambio de día. El temporizador se reprograma comparando `dateKey(new Date())` cada minuto.
- [ ] **Paso 4: Ejecutar.** `npm run e2e` y `npm test`. Esperado: PASS.
- [ ] **Paso 5: Commit:** "App instalable, sin conexión y fijos automáticos".

---

### Tarea 12: Publicar en GitHub Pages

**Archivos:**
- Crear: `.github/workflows/pages.yml`

- [ ] **Paso 1: Pedir el repositorio al usuario** con `mcp__claude-code-remote__offer_new_repository` y el nombre `gastos`. Debe ser **público**, porque Pages gratis lo exige. Avisar de que también quedarán públicos los documentos de diseño y los prototipos (sin datos de gastos reales). Esperar a que diga que lo ha creado.
- [ ] **Paso 2: Conectar y subir.** Con `add_repo` y `access:"push"`: `git remote add origin https://github.com/<usuario>/gastos.git` y `git push -u origin main`, reintentando hasta 4 veces si hay errores de red.
- [ ] **Paso 3: Crear el flujo de Pages:** `actions/checkout@v4`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3` (con `path: app`) y `actions/deploy-pages@v4`, al subir a `main`. Activar Pages con `gh api -X POST repos/<usuario>/gastos/pages -f build_type=workflow`.
- [ ] **Paso 4: Commit y subida:** "Publicación en GitHub Pages". Comprobar con `gh run watch` que termina en verde y que `https://<usuario>.github.io/gastos/` responde con 200 (`curl -sI`).

---

### Tarea 13: Revisión final (Impeccable) y DESIGN.md

**Archivos:**
- Crear: `DESIGN.md`, y capturas en `.impeccable/review/`, que no se publican.

- [ ] **Paso 1: Capturas** a 412 × 870 y 360 × 560 (`deviceScaleFactor` 2), en claro y oscuro, de:
  - Apuntar vacío;
  - Apuntar con el grupo elegido;
  - el tick a mitad;
  - Gastos en Semana y en Mes, con el nombre del mes fijo;
  - la hoja de editar con el lápiz abierto;
  - Resumen con el gráfico fijo;
  - Fijos;
  - Copia.
- [ ] **Paso 2: Revisar** cada captura contra el contrato de dirección del diseño y la lista de `craft-floor` de Impeccable:
  - contraste (los textos de 4,5:1, con la excepción documentada de los campos vacíos);
  - nada cortado ni solapado;
  - zonas de toque;
  - foco visible;
  - ninguna negrita;
  - ningún texto de ayuda.

  Corregir lo que falle en una sola tanda y volver a capturar.
- [ ] **Paso 3: Ejecutar todo.** `npm test && npm run e2e`. Esperado: todo PASS.
- [ ] **Paso 4: Escribir `DESIGN.md`** con los valores reales del CSS (colores, tipografía, radios, espaciados, componentes y movimiento) y el veredicto de la revisión.
- [ ] **Paso 5: Commit y subida:** "Revisión final y DESIGN.md". Pasar al usuario el enlace de la app y los pasos para instalarla en Android: abrir el enlace en Chrome y elegir **⋮ > Instalar app** (o tocar **Instalar** en el aviso).
