import { currentFiber, fiberOf } from '../core/react.js';
import { OBJ_PROPS_MAX, varFromJson, varKind, varToJson } from './jsonVar.js';

  // Object and collection-of-object variables get a JSON box under the dashboard's own fields. Applying it writes
  // the variable's state into the editor itself (through its React state), so the dashboard's save works as usual.
export const JE = { box: null, ta: null, status: null, dirty: false, applied: '', draft: null, state: null, missSince: 0 };

  // Collections of objects already have the dashboard's own JSON button (it works out the keys from the items), so only plain objects get a box.
export const JE_TITLES = ['Starting properties'];

export function jeAnchor() {
    const hs = Array.from(document.querySelectorAll('h4')).filter((h) => JE_TITLES.includes((h.textContent || '').trim()) && !h.closest('[data-gk-json]'));
    return hs.length ? hs[hs.length - 1].parentElement : null;
  }

  // The variable editor keeps the variable in its first useState; find that hook from a DOM node inside it.
export function jeHook(from) {
    let f = fiberOf(from);
    for (let i = 0; f && i < 400; i++, f = f.return) {
      if (typeof f.type !== 'function') continue;
      let h = currentFiber(f).memoizedState;
      for (let n = 0; h && n < 40; n++, h = h.next) {
        // React keeps two copies of every fiber and the copy we reach can be a render behind. Both copies share one
        // update queue, and the queue always holds the latest state, so read it from there.
        const st = h.queue && 'lastRenderedState' in h.queue ? h.queue.lastRenderedState : h.memoizedState;
        if (h.queue && typeof h.queue.dispatch === 'function' && st && typeof st === 'object' && !Array.isArray(st) && 'defaultValue' in st && 'dataType' in st && varKind(st)) {
          return { state: st, dispatch: h.queue.dispatch };
        }
      }
    }
    return null;
  }

export function jeRemove() {
    if (JE.box && JE.dirty && JE.ta) JE.draft = JE.ta.value; // unapplied edits survive the dashboard re-creating its fields
    if (JE.box) JE.box.remove();
    JE.box = JE.ta = JE.status = null; JE.dirty = false; JE.applied = ''; JE.state = null;
  }

export function jeSay(text, bad) {
    if (!JE.status) return;
    JE.status.textContent = text;
    JE.status.style.color = bad ? '#ff8a8c' : '#949ba4';
  }

export function jeBuild(anchor) {
    const box = document.createElement('div');
    box.className = 'mt-6';
    box.setAttribute('data-gk-json', '1');
    box.innerHTML =
      '<h4 class="m-[0px] text-[15px] font-bold leading-tight text-[#ffffff]">JSON</h4>' +
      '<p class="m-[0px] mt-0.5 text-[13px] leading-snug text-[#b5bac1]" data-gk="hint"></p>' +
      '<div class="mt-2.5"><textarea spellcheck="false" aria-label="Starting values as JSON" rows="8" class="m-[0px] block w-full rounded-lg !border !border-solid !border-[#00000000] bg-[#202225] shadow-none p-[12px] font-mono text-[12px] leading-snug text-[#ffffff] placeholder-[#6d7076] transition-colors focus:!border-[#f45142]/70 focus:outline-none focus:ring-2 focus:ring-[#f45142]/25" style="resize:vertical;min-height:120px;tab-size:2"></textarea>' +
      '<div class="mt-[8px] flex flex-wrap items-center gap-2">' +
      '<button type="button" data-gk="apply" class="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f45142] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2f3136] relative m-[0px] inline-flex h-9 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-lg px-[16px] text-[13px] font-semibold transition-[background-color,color,transform] duration-200 active:scale-[0.96] bg-[#3a3d43] text-[#ffffff] hover:bg-[#44474e]">Apply JSON</button>' +
      '<button type="button" data-gk="reset" class="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f45142] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2f3136] relative m-[0px] inline-flex h-9 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-lg px-[16px] text-[13px] font-semibold transition-[background-color,color,transform] duration-200 active:scale-[0.96] bg-transparent text-[#b5bac1] hover:bg-[#3a3d43] hover:text-[#ffffff]">Reset</button>' +
      '<span data-gk="status" class="text-xs" style="color:#949ba4"></span></div></div>';
    anchor.parentElement.insertBefore(box, anchor.nextSibling);
    JE.box = box;
    JE.ta = box.querySelector('textarea');
    JE.status = box.querySelector('[data-gk="status"]');
    if (JE.draft != null) { JE.ta.value = JE.draft; JE.dirty = true; JE.draft = null; }
    JE.ta.addEventListener('input', () => { JE.dirty = true; jeSay(''); });
    JE.ta.addEventListener('keydown', (ev) => {
      if (ev.key === 'Tab' && !ev.shiftKey && !ev.ctrlKey && !ev.altKey) {
        ev.preventDefault();
        const t = JE.ta; const a = t.selectionStart;
        t.setRangeText('  ', a, t.selectionEnd, 'end');
        JE.dirty = true;
      }
    });
    box.querySelector('[data-gk="apply"]').addEventListener('click', () => {
      const hook = jeHook(box.previousElementSibling || box); // our box has no React fiber; the dashboard's section before it does
      if (!hook) { jeSay('Could not reach the editor. Reload the page and try again.', true); return; }
      const r = varFromJson(JE.ta.value, hook.state);
      if (r.error) { jeSay(r.error, true); return; }
      hook.dispatch(r.value);
      JE.dirty = false;
      JE.applied = '';
      JE.state = null;
      jeSay('Applied. Save the variable to keep it.');
    });
    box.querySelector('[data-gk="reset"]').addEventListener('click', () => {
      JE.dirty = false; JE.applied = ''; JE.state = null; jeSay('');
    });
  }

  // The dashboard's Add property button refuses at 100 (a limit in its screen only: more save fine). Past that,
  // the click is taken over here and adds the row itself; below 100 it is left alone. A small count sits beside it.
export function jeAddButton(hook, anchor) {
    // The button is a direct child of the section's content wrapper; avoids scanning every row's buttons.
    const btn = Array.from(anchor.querySelectorAll(':scope > div > button')).find((b) => (b.textContent || '').trim() === 'Add property');
    let cnt = document.querySelector('[data-gk-count]');
    if (!btn) { if (cnt) cnt.remove(); return; }
    const n = Array.isArray(hook.state.defaultValue) ? hook.state.defaultValue.length : 0;
    if (!cnt) {
      cnt = document.createElement('span');
      cnt.setAttribute('data-gk-count', '1');
      cnt.className = 'text-xs';
      // as tall as the button (h-9 = 36px) and centred in it
      cnt.style.cssText = 'color:#949ba4;margin-left:10px;display:inline-flex;align-items:center;height:36px;vertical-align:top';
    }
    if (cnt.previousSibling !== btn) btn.parentElement.insertBefore(cnt, btn.nextSibling);
    const t = `${n.toLocaleString()} ${n === 1 ? 'property' : 'properties'}`;
    if (cnt.textContent !== t) cnt.textContent = t;
  }

export function jeAddClick(ev) {
    try {
      const b = ev.target && ev.target.closest && ev.target.closest('button');
      if (!b || (b.textContent || '').trim() !== 'Add property') return;
      const hook = jeHook(b);
      if (!hook || varKind(hook.state) !== 'object') return;
      const rows = Array.isArray(hook.state.defaultValue) ? hook.state.defaultValue : [];
      if (rows.length < 100) return; // the dashboard handles it
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (rows.length >= OBJ_PROPS_MAX) { jeSay(`ghostKit stops at ${OBJ_PROPS_MAX.toLocaleString()} properties.`, true); return; }
      hook.dispatch({ ...hook.state, defaultValue: [...rows, { key: '', value: '' }] });
    } catch (err) { console.warn('[ghostKit] add property', err); }
  }

document.addEventListener('click', jeAddClick, true);

export function jsonTick() {
    const anchor = jeAnchor();
    const hook = anchor && jeHook(anchor);
    if (!anchor || !hook || varKind(hook.state) !== 'object') {
      // Don't tear the box down on a single miss (the dashboard re-renders now and then); only after it stays gone.
      if (!JE.box) { const c = document.querySelector('[data-gk-count]'); if (c) c.remove(); return; }
      const now = Date.now();
      if (!JE.missSince) JE.missSince = now;
      // The dashboard's own section is still right before the box (a passing re-render): wait. If the section is gone
      // (another type was picked) or the variable is no longer an object, remove the box at once.
      const prev = JE.box.previousElementSibling;
      const h = prev && prev.querySelector(':scope > h4');
      const sectionThere = !!(h && JE_TITLES.includes((h.textContent || '').trim()));
      const stillObject = !hook || varKind(hook.state) === 'object';
      if (!sectionThere || !stillObject || now - JE.missSince > 800 || !JE.box.isConnected) { jeRemove(); JE.missSince = 0; const c = document.querySelector('[data-gk-count]'); if (c) c.remove(); }
      return;
    }
    JE.missSince = 0;
    if (JE.box && !anchor.parentElement.contains(JE.box)) jeRemove();
    if (!JE.box) jeBuild(anchor);
    else if (anchor.nextSibling !== JE.box) anchor.parentElement.insertBefore(JE.box, anchor.nextSibling);
    // Nothing else to do until the variable itself changes (cheap with hundreds of properties).
    if (JE.state === hook.state && !JE.dirty) { jeAddButton(hook, anchor); return; }
    JE.state = hook.state;
    jeAddButton(hook, anchor);
    const hint = JE.box.querySelector('[data-gk="hint"]');
    const want = 'The starting properties as JSON: { "key": "value" }. Values are stored as text.';
    if (hint.textContent !== want) hint.textContent = want;
    const cur = varToJson(hook.state);
    // Follow the dashboard's own fields, unless there are unapplied edits in the box.
    if (!JE.dirty && cur !== JE.applied && JE.ta.value !== cur && document.activeElement !== JE.ta) {
      JE.ta.value = cur;
    }
    if (!JE.dirty) JE.applied = cur;
  }
