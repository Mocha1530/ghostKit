import { dash, el, makeField } from '../core/dashField.js';
import { usable, writeField } from '../core/react.js';

  // Stored as data.message_variable, e.g. {BGVAR_welcome.message}. The dashboard only offers a picker for it.
export const MSGVAR_OK = /^\{BGVAR_[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)?\}$/;

export const MV = { box: null, field: null, id: null, dashVer: -1 };

export function msgVarTick(b, node, props) {
    const group = props && props.querySelector('[role="radiogroup"][aria-label="Where the message comes from"]');
    const site = group && group.nextElementSibling;
    let box = props ? props.querySelector('[data-mh-msgvar]') : null;
    if (!site || !/gap-\[6px\]/.test(site.className) || !usable(node)) {
      if (box) { if (MV.field) MV.field.destroy(); MV.field = null; box.remove(); }
      MV.box = null;
      return;
    }
    const cur = typeof node.data.data.message_variable === 'string' ? node.data.data.message_variable : '';
    if (!box || box.parentNode !== site || MV.id !== String(node.id) || MV.dashVer !== dash.ver) {
      if (box) box.remove();
      if (MV.field) MV.field.destroy();
      box = el('div', '', '<div data-slot></div><div data-hint class="mt-[4px] text-[11px] leading-snug"></div>');
      box.setAttribute('data-mh-msgvar', '1');
      site.insertBefore(box, site.children[1] || null); // after the one-line description, above the picker
      MV.box = box; MV.id = String(node.id); MV.dashVer = dash.ver;
      MV.field = makeField(box.querySelector('[data-slot]'), {
        label: 'Message variable',
        placeholder: '{BGVAR_module.message}',
        value: cur,
        variables: true,
        onChange: (v) => { writeField(MV.id, 'message_variable', v.trim()); msgHint(box, v.trim()); },
      });
    }
    if (!(document.activeElement && box.contains(document.activeElement)) && MV.field.opts.value !== cur) MV.field.set({ value: cur });
    msgHint(box, cur);
  }

export function msgHint(box, v) {
    const h = box.querySelector('[data-hint]');
    if (!h) return;
    const warn = v && !MSGVAR_OK.test(v);
    const text = warn ? 'Usually looks like {BGVAR_module.key}. Saved as typed.' : 'Optional. Type a variable, or pick one from the list below.';
    if (h.textContent !== text) h.textContent = text;
    const col = warn ? '#f5c95c' : '#949ba4';
    if (h.dataset.c !== col) { h.dataset.c = col; h.style.color = col; }
  }
