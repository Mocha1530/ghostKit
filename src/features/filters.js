import { FILTER_MAX } from '../core/config.js';
import { LABEL_CLS, dash, el, esc, makeField } from '../core/dashField.js';
import { usable, writeOpWhere } from '../core/react.js';
import { C, ICON_PLUS, ICON_TRASH } from '../core/ui.js';

  // Stored as operation.only_where = [{ field, op, value }]. The dashboard's own editor caps the list at 4 and,
  // worse, rewrites it to its first 4 entries on any edit, so while this is on it takes the editor over.
export const FILTER_CHOICES = [
    { value: 'includes', label: 'is empty or includes' },
    { value: 'excludes', label: "doesn't include" },
    { value: 'shares', label: 'is empty or shares one with' },
    { value: 'shares_none', label: 'shares none with' },
    { value: 'equals', label: 'is empty or equals' },
  ];

export const FL = { box: null, id: null, list: [], last: '', fields: [], fields_: [], fieldsKey: '', dashVer: -1 };

export const asText = (v) => (v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));

export function flDestroy() {
    FL.fields.forEach((f) => f.destroy());
    FL.fields = [];
  }

export function flRemove() {
    flDestroy();
    if (FL.box) FL.box.remove();
    FL.box = null;
    FL.id = null;
    document.querySelectorAll('[data-mh-hidden]').forEach((n) => { n.style.display = ''; n.removeAttribute('data-mh-hidden'); });
  }

export function flCommit(list) {
    FL.list = list;
    FL.last = JSON.stringify(list) + '|' + FL.fields_.join(',');
    writeOpWhere(FL.id, list);
  }

export const flEdit = (i, key, val) => flCommit(FL.list.map((f, j) => (j === i ? { ...f, [key]: val } : f)));

export function flRender() {
    const box = FL.box;
    flDestroy();
    box.innerHTML = '';
    FL.list.forEach((f, i) => {
      const known = FILTER_CHOICES.some((c) => c.value === f.op);
      const card = el('div', C.card);
      card.setAttribute('data-i', String(i));
      card.innerHTML =
        '<div class="mb-[8px] flex items-center gap-[8px]">' +
        `<div class="min-w-0 flex-1 text-[13px] font-semibold text-[#ffffff]">Filter ${i + 1}</div>` +
        `<button type="button" data-act="rm" title="Remove this filter" aria-label="Remove filter ${i + 1}" class="${C.rm28}">${ICON_TRASH}</button></div>` +
        '<div class="grid gap-[10px]"><div class="grid grid-cols-1 gap-[10px] sm:grid-cols-2">' +
        '<div class="min-w-0" data-slot="field"></div>' +
        `<div class="min-w-0"><div class="${LABEL_CLS}">How it compares</div><select data-f="op" aria-label="Filter ${i + 1}: how it compares" class="${C.select}">` +
        (known ? '' : '<option value="">Pick one</option>') +
        FILTER_CHOICES.map((c) => `<option value="${c.value}"${c.value === f.op ? ' selected' : ''}>${esc(c.label)}</option>`).join('') +
        '</select></div></div><div data-slot="value"></div></div>';
      box.appendChild(card);
      const ff = makeField(card.querySelector('[data-slot="field"]'), {
        label: 'Field',
        placeholder: 'only_channels',
        value: asText(f.field),
        needed: true,
        picker: true,
        fields: FL.fields_,
        onChange: (v) => { flEdit(i, 'field', v); flBadge(); },
      });
      const vf = makeField(card.querySelector('[data-slot="value"]'), {
        label: 'Value',
        placeholder: '{event_channel_id} or true',
        value: asText(f.value),
        variables: true,
        onChange: (v) => flEdit(i, 'value', v),
      });
      FL.fields.push(ff, vf);
    });
    const foot = el('div', 'flex items-center gap-[10px]');
    const full = FL.list.length >= FILTER_MAX;
    foot.innerHTML =
      `<button type="button" data-act="add" class="${C.btn}"${full ? ` disabled title="You can add up to ${FILTER_MAX} filters"` : ''}>${ICON_PLUS}Add a filter</button>` +
      `<span class="text-[12px] text-[#949ba4]">${FL.list.length} of ${FILTER_MAX}</span>`;
    box.appendChild(foot);
    if (FL.list.length) box.appendChild(el('div', C.note, '"Is empty or" also lets through a row with nothing in that field, like an answer for every channel. false counts as something.'));
    flBadge();
  }

  // The dashboard's "Fix a filter" badge next to the section title. Its own checker also flags every list longer
  // than 4, so it never clears; show it only while one of our filters really is incomplete.
export function flBadge() {
    const sect = FL.box && FL.box.closest('#tx-filters');
    const head = sect && sect.querySelector(':scope > div');
    const badge = head && head.children[1];
    if (!badge) return;
    const bad = FL.list.some((f) => !asText(f.field).trim() || !FILTER_CHOICES.some((c) => c.value === f.op));
    if (bad) { if (badge.hasAttribute('data-mh-hidden')) { badge.style.display = ''; badge.removeAttribute('data-mh-hidden'); } }
    else if (!badge.hasAttribute('data-mh-hidden')) { badge.style.display = 'none'; badge.setAttribute('data-mh-hidden', '1'); }
  }

  // Field names of the chosen collection, read from the dashboard's own Key field / Value field dropdowns
  // (they only offer a dropdown when the collection is known).
export function collectionFields(props) {
    const out = [];
    props.querySelectorAll('select').forEach((sel) => {
      const lab = sel.getAttribute('aria-label') || '';
      if (lab !== 'Key field' && lab !== 'Value field' && lab !== 'Field') return;
      if (FL.box && FL.box.contains(sel)) return; // our own dropdown
      [...sel.options].forEach((o) => { if (o.value && !out.includes(o.value)) out.push(o.value); });
    });
    return out;
  }

export function flClick(e) {
    const b = e.target.closest && e.target.closest('[data-act]');
    if (!b || !FL.box || !FL.box.contains(b)) return;
    if (b.dataset.act === 'add') {
      if (FL.list.length < FILTER_MAX) { flCommit([...FL.list, { field: '', op: 'includes', value: '' }]); flRender(); }
    } else if (b.dataset.act === 'rm') {
      const i = Number(b.closest('[data-i]').dataset.i);
      flCommit(FL.list.filter((f, j) => j !== i));
      flRender();
    }
  }

export function flChange(e) {
    const t = e.target;
    if (!t || t.dataset.f !== 'op') return;
    flEdit(Number(t.closest('[data-i]').dataset.i), 'op', t.value);
  }

export function filtersTick(b, node, props) {
    const sect = props && props.querySelector('#tx-filters');
    if (!sect || !usable(node)) { if (FL.box) flRemove(); return; }
    const holder = sect.querySelector(':scope > [class~="mt-[10px]"]');
    if (!holder) { if (FL.box) flRemove(); return; }
    // Hide the dashboard's own list (capped at 4) and show ours instead.
    [...holder.children].forEach((c) => {
      if (c !== FL.box && !c.hasAttribute('data-mh-filters') && c.style.display !== 'none') { c.style.display = 'none'; c.setAttribute('data-mh-hidden', '1'); }
    });
    const op = node.data.data.operation && typeof node.data.data.operation === 'object' ? node.data.data.operation : node.data.data;
    const list = Array.isArray(op.only_where) ? op.only_where.filter((f) => f && typeof f === 'object') : [];
    FL.fields_ = collectionFields(props);
    const cur = JSON.stringify(list) + '|' + FL.fields_.join(',');
    const typing = FL.box && FL.box.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (!FL.box || FL.box.parentNode !== holder || FL.id !== String(node.id) || FL.dashVer !== dash.ver) {
      if (FL.box) { flDestroy(); FL.box.remove(); }
      FL.box = el('div', 'grid gap-[6px]');
      FL.box.setAttribute('data-mh-filters', '1');
      FL.box.addEventListener('click', flClick);
      FL.box.addEventListener('change', flChange);
      holder.appendChild(FL.box);
      FL.id = String(node.id); FL.dashVer = dash.ver;
      FL.list = list; FL.last = cur;
      flRender();
    } else if (cur !== FL.last && !typing) {
      FL.list = list; FL.last = cur;
      flRender();
    } else if (cur === FL.last) {
      flBadge();
    }
  }
