import { FEATURES } from './config.js';
import { pxEl } from '../moduleMaker/partSettings.js';

  // A small message at the bottom of the page. With `undo` it shows an Undo button for a while; the function says what
  // happened ("Undone", or why it couldn't) and the message shows that instead.

export const TOAST_MS = 30000;

export const TOAST_CSS = `
.gk-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483100;max-width:min(520px,calc(100vw - 24px));display:flex;align-items:center;gap:12px;padding:10px 12px 10px 14px;border-radius:12px;background:#2b2d31;color:#fff;font:600 13px/1.4 inherit;box-shadow:0 10px 30px rgba(0,0,0,.45);border:1px solid #3f4147}
.gk-toast button{all:unset;box-sizing:border-box;cursor:pointer;height:28px;padding:0 12px;border-radius:8px;font-size:12px;font-weight:700;display:inline-flex;align-items:center;background:#5865f2;color:#fff;flex-shrink:0}
.gk-toast button.gk-x{background:transparent;color:#949ba4;padding:0 6px;font-size:14px}
.gk-toast span{min-width:0;overflow-wrap:anywhere}
`;

export const TOAST = { el: null, timer: 0 };

export function toastClose() {
    clearTimeout(TOAST.timer);
    if (TOAST.el) TOAST.el.remove();
    TOAST.el = null;
  }

export function toast(text, undo) {
    toastClose();
    if (!document.getElementById('gk-toast-css')) {
      const st = document.createElement('style'); st.id = 'gk-toast-css'; st.textContent = TOAST_CSS; document.head.appendChild(st);
    }
    const msg = pxEl('span', { text });
    const el = pxEl('div', { class: 'gk-toast', role: 'status', 'aria-live': 'polite', 'data-gk-toast': '' }, [msg]);
    if (typeof undo === 'function' && FEATURES.undoToast !== false) {
      const b = pxEl('button', { type: 'button', text: 'Undo', 'data-gk-undo': '' });
      b.addEventListener('click', () => {
        let out = '';
        try { out = undo() || 'Undone'; } catch (err) { console.warn('[ghostKit] undo', err); out = 'Could not undo that.'; }
        toast(out);
      });
      el.appendChild(b);
    }
    el.appendChild(pxEl('button', { type: 'button', class: 'gk-x', 'aria-label': 'Dismiss', text: '×', onclick: toastClose }));
    document.body.appendChild(el);
    TOAST.el = el;
    TOAST.timer = setTimeout(toastClose, undo ? TOAST_MS : 6000);
  }
