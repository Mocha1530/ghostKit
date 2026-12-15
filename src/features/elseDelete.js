import { el } from '../core/dashField.js';
import { currentFiber, fiberOf } from '../core/react.js';
import { ICON_TRASH } from '../core/ui.js';
import { findBuilderInstance, isEdgeEl } from './loopBack.js';

  // The dashboard hides the Delete button for Else blocks, ignores the Delete key on them and filters them out of
  // its delete routine. Its delete routine (which lives in the key-events component, not the builder itself) is
  // wrapped so Else blocks pass through; everything else it does (edges, undo, confirm prompts) stays the dashboard's.
export const isElseNode = (e) => !!(e && !isEdgeEl(e) && e.data && e.data.data && e.data.data.type === 'else');

export function findDeleter() {
    const el = document.querySelector('.react-flow');
    if (!el) return null;
    let f = fiberOf(el);
    for (let i = 0; f && i < 500; i++, f = f.return) {
      const inst = currentFiber(f).stateNode;
      if (inst && typeof inst.multiDelete === 'function' && typeof inst.deleteOrAsk === 'function' && inst.props && Array.isArray(inst.props.elements)) return inst;
    }
    return null;
  }

export function wrapDelete(inst) {
    const orig = inst.multiDelete;
    const wrapped = function (list) {
      const items = Array.isArray(list) ? list : [];
      if (!items.some(isElseNode)) return orig.apply(this, arguments);
      // The dashboard skips nodes whose data.data.type is 'else'; hand it copies that say something else.
      const copies = items.map((e) => (isElseNode(e)
        ? Object.assign({}, e, { data: Object.assign({}, e.data, { data: Object.assign({}, e.data.data, { type: 'else_removed' }) }), __ghostKitElse: e })
        : e));
      const out = orig.call(this, copies);
      // The dashboard remembers deleted blocks for undo; make sure it remembers the real ones.
      setTimeout(() => {
        try {
          const fut = inst.props.future;
          const last = Array.isArray(fut) && fut[fut.length - 1];
          if (last && last.some((e) => e && e.__ghostKitElse) && typeof inst.props.setFuture === 'function') {
            inst.props.setFuture([...fut.slice(0, -1), last.map((e) => (e && e.__ghostKitElse) || e)]);
          }
        } catch (err) { console.warn('[ghostKit] undo fix', err); }
      }, 60);
      return out;
    };
    inst.multiDelete = wrapped;
    inst.__ghostKitDel = true;
    // The "are you sure" window deletes through a copy of the function the dashboard handed over when it mounted.
    if (typeof inst.props.onRegisterDelete === 'function') inst.props.onRegisterDelete(wrapped);
  }

export function selectedElse(inst) {
    const sel = inst.props.selected;
    if (sel == null || typeof sel === 'object') return null;
    const n = inst.props.elements.find((e) => !isEdgeEl(e) && String(e.id) === String(sel));
    return isElseNode(n) ? n : null;
  }

export function onElseKey(ev) {
    try {
      if (ev.defaultPrevented) return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (document.activeElement && document.activeElement.isContentEditable)) return;
      const inst = findDeleter();
      if (!inst || !inst.__ghostKitDel) return;
      const n = selectedElse(inst);
      if (!n) return;
      const hit = typeof inst.hit === 'function' ? inst.hit(ev, 'delete') : ev.key === 'Delete';
      if (!hit) return;
      const b = findBuilderInstance();
      if (b && typeof b.canEdit === 'function' && !b.canEdit()) return;
      inst.deleteOrAsk([n]);
    } catch (err) { console.warn('[ghostKit] delete else', err); }
  }

  // The Delete button the dashboard leaves out for Else blocks, built from the same markup it uses for other blocks
  // (desktop panel row, mobile sheet footer, and the round trash button on the mobile canvas).
export const ELSE_BTN = 'data-gk-else-delete';

export const trashSized = (cls) => ICON_TRASH.replace(/ style="[^"]*"/, '').replace('class="svg-inline--fa fa-trash"', `class="svg-inline--fa fa-trash fa-w-14 ${cls}"`);

export function elseDelete() {
    try {
      const cur = findDeleter();
      const b = findBuilderInstance();
      if (b && typeof b.canEdit === 'function' && !b.canEdit()) return;
      const node = cur && selectedElse(cur);
      if (node) cur.deleteOrAsk([node]);
    } catch (err) { console.warn('[ghostKit] delete else', err); }
  }

export function mkButton(cls, html, label) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls;
    btn.setAttribute(ELSE_BTN, '1');
    if (label) btn.setAttribute('aria-label', label);
    btn.innerHTML = html;
    btn.addEventListener('click', elseDelete);
    return btn;
  }

  // The dashboard puts its own Delete button back the moment another block is selected; ours must go in the same frame.
export function dropDuplicates() {
    document.querySelectorAll(`button[${ELSE_BTN}]`).forEach((mine) => {
      const panel = mine.closest('#command-builder-properties');
      let dup = false;
      if (panel) {
        dup = Array.from(panel.querySelectorAll('button')).some((x) => x !== mine && !x.hasAttribute(ELSE_BTN) && /^\s*delete block\s*$/i.test(x.textContent || ''));
      } else if (mine.parentElement) {
        dup = Array.from(mine.parentElement.querySelectorAll('button')).some((x) => x !== mine && !x.hasAttribute(ELSE_BTN) && x.querySelector('svg[data-icon="trash"]'));
      }
      if (dup) (mine.parentElement && mine.parentElement.hasAttribute(ELSE_BTN) ? mine.parentElement : mine).remove();
    });
  }

export function elseButton(inst) {
    dropDuplicates();
    const panel = document.getElementById('command-builder-properties');
    const on = !!selectedElse(inst);
    const mine = Array.from(document.querySelectorAll(`[${ELSE_BTN}]`));
    if (!on) { mine.forEach((m) => (m.closest(`[${ELSE_BTN}]`) || m).remove()); return; }
    const has = (root) => !!(root && root.querySelector(`[${ELSE_BTN}]`));
    // The panel
    if (panel) {
      if (panel.classList.contains('builder-mobile-sheet')) {
        const foot = panel.querySelector('div.shrink-0.p-3 > div.flex');
        if (foot && !has(foot)) {
          foot.appendChild(mkButton('w-full px-4 py-2 bg-[#ed4245] hover:bg-[#c03537] text-white text-sm whitespace-nowrap rounded-md transition-colors flex items-center justify-center gap-2 font-medium',
            `${trashSized('w-4 h-4')}<span>Delete Block</span>`));
        }
      } else if (!has(panel)) {
        const group = panel.querySelector('[role="group"][aria-label="Block options"]');
        const anchor = group;
        const row = document.createElement('div');
        row.className = 'flex gap-[6px] mt-[14px]';
        row.setAttribute(ELSE_BTN, 'row');
        const btn = mkButton('focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff]/60 m-0 inline-flex h-9 flex-shrink-0 items-center justify-center gap-[8px] rounded-lg px-[14px] text-[13px] font-semibold transition-[background-color,transform] duration-200 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 bg-[#ed4245]/15 text-[#ff8a8c] hover:bg-[#ed4245] hover:text-[#ffffff] flex-1',
          `${trashSized('text-[12px]')}Delete block`);
        row.appendChild(btn);
        if (anchor && anchor.parentElement) anchor.parentElement.insertBefore(row, anchor.nextSibling); // inside the same wrapper, like the dashboard's own row
        else { const c = panel.querySelector('.command-builder-props-content > div') || panel; c.appendChild(row); }
      }
    }
    // The round buttons on the mobile canvas
    const bars = document.querySelector('button[aria-label="Open the block list"]');
    const rowEl = bars && bars.parentElement;
    if (rowEl && rowEl.classList.contains('justify-end') && !has(rowEl) && !rowEl.querySelector('button[data-icon="trash"], button svg[data-icon="trash"]')) {
      rowEl.insertBefore(mkButton('flex h-14 w-14 items-center justify-center rounded-full bg-[#EF4444] text-white shadow-lg transition-all hover:bg-[#DC2626] active:scale-95',
        trashSized('h-6 w-6'), 'Delete block'), bars);
    }
  }

export let elseKeyOn = false;

export function elseTick() {
    const inst = findDeleter();
    if (!inst) return;
    if (!inst.__ghostKitDel) wrapDelete(inst);
    if (!elseKeyOn) { document.addEventListener('keydown', onElseKey, true); elseKeyOn = true; }
    elseButton(inst);
  }
