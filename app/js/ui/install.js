import { ICONS } from './icons.js';
import { $ } from './dom.js';
import { dateKey, parseKey } from '../lib/dates.js';
import { localStamp } from '../lib/backup.js';

const DAYS_30 = 30 * 86400000;

/** Aviso fino para instalar la app, solo en el navegador; ✕ lo esconde 30 días. */
export function mountInstallHint(ctx) {
  let deferred = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const dismissedRecently = () => {
    const t = ctx.store.state.settings.installHintDismissedAt;
    return !!t && parseKey(dateKey(new Date())) - parseKey(t.slice(0, 10)) < DAYS_30;
  };
  const hide = () => $('ihint')?.remove();
  function show() {
    if ($('ihint')) return;
    const el = document.createElement('div');
    el.className = 'ihint'; el.id = 'ihint'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Instalar');
    el.innerHTML = `<span>Instálala para abrirla de un toque</span><button type="button" class="ok" data-act="install">Instalar</button><button type="button" class="no" data-act="close" aria-label="Cerrar">${ICONS.x}</button>`;
    $('app').append(el);
  }
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    if (!standalone() && !dismissedRecently()) show();
  });
  addEventListener('appinstalled', () => { deferred = null; hide(); });
  document.addEventListener('click', async e => {
    const b = e.target.closest('#ihint [data-act]');
    if (!b) return;
    if (b.dataset.act === 'close') { ctx.store.setSetting('installHintDismissedAt', localStamp(new Date())); hide(); return; }
    const ev = deferred; deferred = null; hide();
    if (ev) { try { await ev.prompt(); await ev.userChoice; } catch { /* el navegador no lo ofrece */ } }
  });
}
