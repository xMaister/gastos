import { ICONS } from './icons.js';
import { openDateMenu, closeDateMenu } from './datemenu.js';
import { $, esc, dot, groupColor, reduceMotion, wait, EASE_OUT, EASE_IN, EASE_IO, vibrate, nudge } from './dom.js';
import { orderByUse } from '../lib/groups.js';
import { suggestDesc, lastPrice } from '../lib/suggest.js';
import { parseAmount, formatEUR, amountToInput } from '../lib/money.js';
import { cleanText } from '../lib/text.js';
import { addDays, shortDate } from '../lib/dates.js';
import { requestPersist, isPersisted } from '../data/db.js';
import { hideToast } from './toast.js';

const FIVE_MIN = 5 * 60 * 1000;
let ctx, store;
let sel = null, adding = false, busy = false, order = [], picking = null;
let when = { t: 'hoy' }, whenDay = '', hiddenAt = 0;

const G = id => store.state.groups.find(g => g.id === id);
const desc = () => $('desc'), price = () => $('price');
const priceOk = () => parseAmount(price().value) > 0;

function dateFor(w, today) {
  if (w.t === 'ayer') return addDays(today, -1);
  if (w.t === 'fecha') return w.d;
  return today;
}

function hints() {
  const { expenses } = store.state;
  const s = suggestDesc(expenses, desc().value), hd = $('h-desc');
  hd.hidden = !s;
  if (s) { hd.innerHTML = `<b>${esc(s)}</b>`; hd.dataset.v = s; }
  const lp = cleanText(desc().value) ? lastPrice(expenses, desc().value) : null, hp = $('h-price');
  hp.hidden = !(lp && !price().value);
  if (lp) { hp.innerHTML = `<b>${esc(formatEUR(lp))}</b>`; hp.dataset.v = amountToInput(lp); }
}

function drawDay() {
  const b = $('day');
  const label = { hoy: 'Hoy', ayer: 'Ayer', mes: 'Día ' + when.day }[when.t] || shortDate(when.d);
  b.innerHTML = (when.t === 'mes' ? ICONS.repeat : '') + esc(label);
  b.classList.toggle('on', when.t !== 'hoy');
}

function drawGroups() {
  const box = $('groups');
  if (sel && G(sel)) {
    const g = G(sel);
    box.innerHTML = `<div class="pick"><button type="button" class="g sel" id="selg" style="${dot(g)}" aria-label="${esc(g.name)}, cambiar grupo"><i></i><span>${esc(g.name)}</span></button>`
      + `<button type="button" class="re" id="chg" aria-label="Cambiar grupo">${ICONS.rotate}</button>`
      + `<button type="button" class="save" id="save" aria-disabled="${!priceOk()}">Guardar</button></div>`;
    return;
  }
  sel = null;
  const { groups } = store.state;
  const ids = [...order, ...groups.map(g => g.id).filter(id => !order.includes(id))];
  box.innerHTML = ids.map(G).filter(g => g && !g.hidden)
    .map(g => `<button type="button" class="g" data-g="${esc(g.id)}" style="${dot(g)}"><i></i><span>${esc(g.name)}</span></button>`).join('')
    + (adding
      ? `<div class="newg"><input id="ng" type="text" placeholder="Nombre del grupo" maxlength="24" enterkeyhint="done" aria-label="Nombre del grupo nuevo"><button type="button" class="ok" id="ngok">Crear</button><button type="button" class="no" id="ngno" aria-label="Cancelar">${ICONS.x}</button></div>`
      : '<button type="button" class="g new" id="addg">+ Nuevo</button>');
}

function draw() { hints(); drawDay(); drawGroups(); }

/** Reordena los grupos por uso. Solo al entrar en Apuntar, para que no se muevan mientras eliges. */
export function refreshGroupOrder() {
  order = orderByUse(store.state.groups, store.state.expenses, ctx.today()).map(g => g.id);
  if (!sel && !busy && !adding) drawGroups();
}

function showGroups() {
  if (reduceMotion()) return;
  [...$('groups').children].forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: i * 26, easing: EASE_OUT, fill: 'backwards' }));
}

function pick(id, btn) {
  if (busy) return picking;
  busy = true;
  picking = runPick(id, btn).finally(() => { busy = false; picking = null; });
  return picking;
}

async function runPick(id, btn) {
  const box = $('groups');
  box.style.minHeight = box.offsetHeight + 'px'; // que la etiqueta no salte
  const anim = !reduceMotion() && btn;
  const from = btn?.getBoundingClientRect();
  if (anim) {
    btn.classList.add('sel');
    const others = [...box.children].filter(x => x !== btn);
    btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 220, easing: EASE_OUT });
    await Promise.all(others.map(x => x.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 170, easing: EASE_IN, fill: 'forwards' }).finished));
  }
  sel = id; adding = false; drawGroups();
  if (anim) {
    const to = $('selg').getBoundingClientRect();
    $('selg').animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px)` }, { transform: 'none' }], { duration: 340, easing: EASE_OUT });
    [$('chg'), $('save')].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 120 + i * 70, easing: EASE_OUT, fill: 'backwards' }));
  }
}

function unpick() {
  if (busy) return;
  sel = null; $('groups').style.minHeight = ''; drawGroups(); showGroups();
}

function createGroup() {
  const name = cleanText($('ng')?.value);
  if (!name) { adding = false; drawGroups(); return; }
  const g = store.addGroup(name);
  if (!order.includes(g.id)) order.push(g.id);
  adding = false;
  pick(g.id);
}

const OK = '<svg class="ok lg" viewBox="0 0 64 64" aria-hidden="true"><circle class="ring" cx="32" cy="32" r="26"/><path class="tick" d="M20 33l8 8 16-18"/></svg>';

// Al guardar: todo se funde, se dibujan el círculo y el tick en verde, vibra, y la etiqueta vuelve con un rebote suave.
async function saveEffect() {
  const tag = $('tag'), box = $('groups');
  await Promise.all([tag, box].map(el => el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 216, easing: EASE_IN, fill: 'forwards' }).finished));
  desc().value = ''; price().value = ''; // se vacía mientras no se ve
  const ov = document.createElement('div');
  ov.className = 'fxfull'; ov.innerHTML = OK;
  $('v-apuntar').appendChild(ov);
  const svg = ov.firstChild, ring = svg.querySelector('.ring'), tick = svg.querySelector('.tick');
  await ring.animate([{ strokeDashoffset: 164 }, { strokeDashoffset: 0 }], { duration: 360, easing: EASE_IO, fill: 'forwards' }).finished;
  vibrate();
  svg.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 336, easing: EASE_OUT });
  await tick.animate([{ strokeDashoffset: 40 }, { strokeDashoffset: 0 }], { duration: 264, easing: EASE_OUT, fill: 'forwards' }).finished;
  await wait(240);
  await ov.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 216, easing: EASE_IN, fill: 'forwards' }).finished;
  ov.remove();
}

async function save() {
  if (picking) await picking; // Intro justo después de tocar un grupo
  if (busy || !sel) return;
  const cents = parseAmount(price().value);
  if (!cents) { price().focus(); nudge($('tag')); return; }
  busy = true;
  hideToast(); // el Deshacer del aviso anterior ya no vale
  document.activeElement?.blur?.(); // el teclado se cierra para ver el tick y no vuelve a abrirse
  closeDateMenu();
  const g = G(sel), today = ctx.today(), text = cleanText(desc().value);
  const before = { desc: desc().value, price: price().value, sel, when: { ...when }, whenDay };
  let msg = `${text || g.name}  ${formatEUR(cents)}`;
  if (when.t === 'mes') {
    const { expense } = store.addFixed({ desc: text, amountCents: cents, groupId: g.id, day: when.day });
    msg += expense ? `, el día ${when.day} de cada mes` : `, se apuntará el día ${when.day}`;
  } else {
    store.addExpense({ desc: text, amountCents: cents, groupId: g.id, date: dateFor(when, today) });
  }
  const token = store.undoToken();
  // Se pide almacenamiento permanente al guardar mientras no esté concedido (Chrome lo concede mejor con la app instalada).
  isPersisted().then(ok => ok || requestPersist()).catch(() => {});
  const fx = !reduceMotion();
  if (fx) { try { await saveEffect(); } catch { /* sigue sin efecto */ } } else vibrate();
  ctx.toast(msg, { color: groupColor(g), onUndo: () => undoSave(before, token) });
  if (when.t === 'mes') when = { t: 'hoy' }; // un fijo no se arrastra al siguiente gasto
  sel = null; desc().value = ''; price().value = '';
  $('groups').style.minHeight = '';
  draw();
  if (fx) {
    [$('tag'), $('groups')].forEach(el => el.getAnimations().forEach(a => a.cancel()));
    $('tag').animate([{ opacity: 0, transform: 'translateY(12px) scale(.98)' }, { opacity: 1, transform: 'translateY(-3px) scale(1.005)', offset: .62 }, { opacity: 1, transform: 'none' }], { duration: 504, easing: 'cubic-bezier(.3,.7,.3,1)' });
    showGroups();
  }
  busy = false;
}

function undoSave(before, token) {
  if (!store.undo(token)) return;
  desc().value = before.desc; price().value = before.price;
  sel = before.sel; when = before.when; whenDay = before.whenDay; adding = false;
  $('groups').style.minHeight = '';
  draw();
}

function setWhen(w) { when = w; whenDay = ctx.today(); drawDay(); }

// Ayer y Otro día vuelven a Hoy tras 5 minutos en segundo plano o al cambiar el día.
function checkWhen() {
  if ((when.t === 'ayer' || when.t === 'fecha') && whenDay !== ctx.today()) setWhen({ t: 'hoy' });
}

export function mountApuntar(c) {
  ctx = c; store = c.store;
  order = orderByUse(store.state.groups, store.state.expenses, ctx.today()).map(g => g.id);
  draw();

  store.subscribe(ev => { if (!ev.error && !busy && !adding) { hints(); drawGroups(); } });

  $('form').addEventListener('submit', e => e.preventDefault());
  $('desc').addEventListener('input', hints);
  $('price').addEventListener('input', () => { hints(); $('save')?.setAttribute('aria-disabled', String(!priceOk())); });
  $('desc').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); price().focus(); } });
  $('price').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if ((sel || picking) && priceOk()) save(); else price().blur();
  });
  document.querySelector('.f.pr').addEventListener('click', e => { if (!e.target.closest('button')) price().focus(); });
  ['h-desc', 'h-price'].forEach(h => $(h).addEventListener('pointerdown', e => e.preventDefault()));
  $('h-desc').addEventListener('click', () => { desc().value = $('h-desc').dataset.v; price().focus(); hints(); });
  $('h-price').addEventListener('click', () => { price().value = $('h-price').dataset.v; hints(); $('save')?.setAttribute('aria-disabled', String(!priceOk())); });

  $('day').addEventListener('click', () => openDateMenu($('day'), when, setWhen));

  const box = $('groups');
  box.addEventListener('pointerdown', e => { if (e.target.closest('.g:not(.new),#chg,#save')) e.preventDefault(); });
  box.addEventListener('click', e => {
    if (e.target.closest('#addg')) { adding = true; drawGroups(); $('ng').focus(); return; }
    if (e.target.closest('#ngok')) { createGroup(); return; }
    if (e.target.closest('#ngno')) { adding = false; drawGroups(); return; }
    if (e.target.closest('#selg,#chg')) { unpick(); return; }
    if (e.target.closest('#save')) { save(); return; }
    const b = e.target.closest('.g[data-g]');
    if (b) pick(b.dataset.g, b);
  });
  box.addEventListener('keydown', e => {
    if (e.target.id !== 'ng') return;
    if (e.key === 'Enter') { e.preventDefault(); createGroup(); }
    if (e.key === 'Escape') { e.preventDefault(); adding = false; drawGroups(); }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
    if ((when.t === 'ayer' || when.t === 'fecha') && hiddenAt && Date.now() - hiddenAt > FIVE_MIN) setWhen({ t: 'hoy' });
    hiddenAt = 0;
    checkWhen();
  });
  setInterval(checkWhen, 60000);
}
