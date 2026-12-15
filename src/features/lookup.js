import { el, makeField } from '../core/dashField.js';
import { usable, writeOpField } from '../core/react.js';

  // Stored as data.operation = { type:'lookupTable', table_reference, key_field, value_field, ... }.
export const LOOKUP_FIELDS = [
    { key: 'table_reference', label: 'Collection', ph: 'collection reference', clean: (v) => v.trim() },
    { key: 'key_field', label: 'Key field', ph: 'level', clean: (v) => v.replace(/[^\w,]/g, '') },
    { key: 'value_field', label: 'Value field', ph: 'rank', clean: (v) => v.replace(/[^\w,]/g, '') },
  ];

export function lookupTick(b, node, props) {
    const sect = props && props.querySelector('#tx-table');
    const group = sect && sect.querySelector('[role="radiogroup"][aria-label="Where the rows are"]');
    let box = props ? props.querySelector('[data-mh-lookup]') : null;
    const checked = group && group.querySelector('[role="radio"][aria-checked="true"]');
    if (!checked || !/collection/i.test(checked.textContent) || !usable(node)) { if (box) box.remove(); return; }
    const op = node.data.data.operation && typeof node.data.data.operation === 'object' ? node.data.data.operation : node.data.data;
    if (!box || box.dataset.mhId !== String(node.id)) {
      if (box) box.remove();
      box = el('div', 'grid gap-[8px]');
      box.setAttribute('data-mh-lookup', '1');
      box.dataset.mhId = String(node.id);
      LOOKUP_FIELDS.forEach((f) => {
        const slot = el('div');
        box.appendChild(slot);
        makeField(slot, {
          label: f.label,
          placeholder: f.ph,
          value: typeof op[f.key] === 'string' ? op[f.key].trim() : '',
          variables: false,
          onChange: (v) => {
            const clean = f.clean(v);
            const input = slot.querySelector('input');
            if (input && clean !== v) input.value = clean;
            writeOpField(box.dataset.mhId, f.key, clean);
          },
        }).slot.dataset.k = f.key;
      });
      box.appendChild(el('div', 'text-[12px] leading-snug text-[#949ba4]', 'Optional. Type the names here if they are not in the lists below.'));
      group.insertAdjacentElement('afterend', box);
    }
    box.querySelectorAll('[data-k] input').forEach((input) => {
      const k = input.closest('[data-k]').dataset.k;
      const cur = typeof op[k] === 'string' ? op[k].trim() : '';
      if (document.activeElement !== input && input.value !== cur) input.value = cur;
    });
  }
