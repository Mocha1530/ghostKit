import { findBuilder, isNode, markEl, usable } from '../core/react.js';
import { toast } from '../core/toast.js';
import { fill, ftStyle, previewFill, propsUp } from '../moduleMaker/fieldTools.js';
import { pxEl } from '../moduleMaker/partSettings.js';

  // Builder: select several blocks and a "Multi-edit" button joins the toolbar. It lists the settings every selected block
  // has (same name, same kind of value) and writes what you type into all of them, with {{number}} and {{index}} counting
  // through the selection (left to right, then top to bottom). Experimental.

export const ME_SKIP_TYPES = new Set(['error_handler', 'actionEvent']);

  // Never offered: bookkeeping the builder keeps for itself, and enum-like keys where free text would break the block.
export const ME_SKIP_KEYS = new Set(['validated', 'oldId', 'native', 'type', 'kind', 'run_if', 'block_colour']);

  // The builder's per-block canvas colour (data.block_colour). Only these eight are accepted; none = the key is absent.
export const ME_COLOURS = [['#f45142', 'Red'], ['#5865f2', 'Blurple'], ['#28a745', 'Green'], ['#8d0eab', 'Purple'], ['#e67e22', 'Orange'], ['#1abc9c', 'Teal'], ['#e91e63', 'Pink'], ['#607d8b', 'Grey']];
export const COLOUR_KEY = 'block_colour';

export const ME_DEPTH = 2;

  // A pencil, drawn like the builder's own toolbar icons (same classes, filled with the text colour).
export const ME_ICON = '<path fill="currentColor" d="M497.9 142.1l-46.1 46.1c-4.7 4.7-12.3 4.7-17 0l-111-111c-4.7-4.7-4.7-12.3 0-17l46.1-46.1c18.7-18.7 49.1-18.7 67.9 0l60.1 60.1c18.8 18.7 18.8 49.1 0 67.9zM284.2 99.8L21.6 362.4.4 483.9c-2.9 16.4 11.4 30.6 27.8 27.8l121.5-21.3 262.6-262.6c4.7-4.7 4.7-12.3 0-17l-111-111c-4.8-4.7-12.4-4.7-17.1 0zM124.1 339.9c-5.5-5.5-5.5-14.3 0-19.8l154-154c5.5-5.5 14.3-5.5 19.8 0s5.5 14.3 0 19.8l-154 154c-5.5 5.5-14.3 5.5-19.8 0zM88 424h48v36.3l-64.5 11.3-31.1-31.1L51.7 376H88v48z"></path>';

export const isPlain = (v) => v && typeof v === 'object' && !Array.isArray(v);

  // Every text or number setting of a block's data, as { 'path.to.key': value }. Arrays are left alone.
export function scalars(obj, prefix = '', depth = 0, out = {}) {
    Object.keys(obj || {}).forEach((k) => {
      if (ME_SKIP_KEYS.has(k) || /^v2/.test(k) || k === '__proto__') return;
      const v = obj[k];
      const path = prefix ? `${prefix}.${k}` : k;
      if (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))) out[path] = v;
      else if (isPlain(v) && depth < ME_DEPTH - 1) scalars(v, path, depth + 1, out);
    });
    return out;
  }

  // Left to right, then top to bottom: blocks whose x is within a column's width of each other form a column.
export function byPosition(nodes, all) {
    const abs = (n) => {
      let x = (n.position && n.position.x) || 0, y = (n.position && n.position.y) || 0;
      const pid = n.parentNode || n.parentId;
      const p = pid && all.find((e) => e.id === pid);
      if (p && p.position) { x += p.position.x || 0; y += p.position.y || 0; }
      return { n, x, y };
    };
    const list = nodes.map(abs).sort((a, b) => a.x - b.x);
    const cols = [];
    list.forEach((it) => {
      const col = cols.find((c) => Math.abs(c.x - it.x) <= 40);
      if (col) col.items.push(it); else cols.push({ x: it.x, items: [it] });
    });
    cols.sort((a, b) => a.x - b.x);
    return cols.flatMap((c) => c.items.sort((a, b) => a.y - b.y).map((i) => i.n));
  }

  // The kind of block: its builder type plus the action / condition / option it is.
export const kindOf = (n) => `${n.type}|${(n.data.data && (n.data.data.type || n.data.data.condition_type)) || ''}`;

  // What the selection can be given: settings every block has with the same kind of value (inAll), and, when the blocks
  // are all the same kind, settings that only some of them have filled in or that other blocks of that kind in this
  // builder have. The dashboard has no list of a block's settings (each form is written by hand), so a setting nobody has
  // filled in anywhere can't be known.
export function sharedProps(nodes, all = []) {
    const per = nodes.map((n) => scalars(n.data.data));
    const sameKind = nodes.every((n) => kindOf(n) === kindOf(nodes[0]));
    const seen = new Map();
    const see = (p) => Object.keys(p).forEach((k) => { if (!seen.has(k)) seen.set(k, typeof p[k]); });
    per.forEach(see);
    const rest = [];
    if (sameKind) {
      const k0 = kindOf(nodes[0]), ids = new Set(nodes.map((n) => String(n.id)));
      all.forEach((e) => { if (isNode(e) && usable(e) && !ids.has(String(e.id)) && kindOf(e) === k0) rest.push(scalars(e.data.data)); });
      rest.forEach(see);
    }
    const out = [];
    seen.forEach((type, k) => {
      // one kind of value everywhere it shows up
      const judge = per.some((p) => k in p) ? per : rest;   // the selection decides; other blocks only when nobody in it has the setting
      if (!judge.every((p) => !(k in p) || typeof p[k] === type)) return;
      const inAll = per.every((p) => k in p);
      if (!inAll && !sameKind) return;
      out.push({ path: k, type, inAll, values: per.map((p) => p[k]) });
    });
    return out.sort((a, b) => Number(b.inAll) - Number(a.inAll));
  }

export const humanize = (path) => path.split('.').map((s) => s.replace(/_/g, ' ')).join(' › ');

export function setPath(obj, path, value) {
    const keys = path.split('.');
    const root = { ...obj };
    let cur = root;
    for (let i = 0; i < keys.length - 1; i++) { cur[keys[i]] = { ...(cur[keys[i]] || {}) }; cur = cur[keys[i]]; }
    cur[keys[keys.length - 1]] = value;
    return root;
  }

export function delPath(obj, path) {
    const keys = path.split('.');
    const root = { ...obj };
    let cur = root;
    for (let i = 0; i < keys.length - 1; i++) { if (!cur[keys[i]] || typeof cur[keys[i]] !== 'object') return obj; cur[keys[i]] = { ...cur[keys[i]] }; cur = cur[keys[i]]; }
    delete cur[keys[keys.length - 1]];
    return root;
  }

export const titleOf = (n) => (n.data && n.data.node_options && n.data.node_options.title) || (n.data && n.data.title) || n.type || n.id;

export function allElements() { const b = findBuilder(); return b ? b.elements : []; }

export function selectedNodes(from) {
    const b = findBuilder();
    if (!b) return [];
    const ctx = propsUp(from, (p) => Array.isArray(p.selectedIds));
    let ids = ctx ? ctx.props.selectedIds.map(String) : [...document.querySelectorAll('.react-flow__node.selected')].map((e) => e.getAttribute('data-id'));
    ids = [...new Set(ids)];
    const nodes = ids.map((id) => b.elements.find((e) => isNode(e) && String(e.id) === id)).filter((n) => usable(n) && !ME_SKIP_TYPES.has(n.type));
    return byPosition(nodes, b.elements);
  }

  // What each block would get, or why it can't be written.
export function mePlan(nodes, props, form) {
    const errors = [];
    const start = Number(form.start);
    if (!Number.isInteger(start) || start < 0 || start > 9999) errors.push('Start numbering at: a whole number from 0 to 9999.');
    const touched = props.filter((p) => form.touched.has(p.path));
    if (form.colour !== undefined) touched.push({ path: COLOUR_KEY, type: 'colour', values: nodes.map((n) => n.data.data && n.data.data[COLOUR_KEY]) });
    const rows = nodes.map((n, i) => {
      const number = (Number.isInteger(start) ? start : 1) + i, index = number - 1;
      const patch = {};
      touched.forEach((p) => {
        if (p.type === 'colour') { patch[p.path] = form.colour; return; }
        const text = fill(form.values[p.path], number, index);
        if (text === '' && p.values[i] === undefined) return;   // nothing to write into a setting the block doesn't have
        if (p.type === 'number') {
          const num = Number(text);
          if (text.trim() === '' || !Number.isFinite(num)) { errors.push(`${humanize(p.path)}: block ${i + 1} gets "${text}", which is not a number.`); return; }
          patch[p.path] = num;
        } else patch[p.path] = text;
      });
      return { node: n, number, index, patch, before: Object.fromEntries(touched.map((t) => [t.path, t.values[i]])) };
    });
    return { errors: [...new Set(errors)], rows, touched };
  }

export function getPath(obj, path) {
    return path.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj);
  }

  // Put back what a Multi-edit wrote, but only where the setting still has what ghostKit wrote (so later edits survive).
export function meUndo(rows) {
    const b = findBuilder();
    if (!b) return 'The builder is not open, so there was nothing to undo.';
    const byId = new Map(rows.map((r) => [String(r.node.id), r]));
    let back = 0, kept = 0;
    b.setElements(b.elements.map((e) => {
      const r = isNode(e) && byId.get(String(e.id));
      if (!r || !e.data || !e.data.data) return e;
      let data = e.data.data;
      Object.keys(r.patch).forEach((path) => {
        const wrote = r.patch[path] === null ? undefined : r.patch[path];
        if (getPath(data, path) === wrote) { data = r.before[path] === undefined ? delPath(data, path) : setPath(data, path, r.before[path]); back++; } else kept++;
      });
      return data === e.data.data ? e : { ...e, data: { ...e.data, data } };
    }));
    if (typeof b.setBuilderSaveRequired === 'function') b.setBuilderSaveRequired(true);
    return kept ? `Undone, except ${kept} you changed.` : 'Undone.';
  }

export function meClose() {
    const o = document.querySelector('[data-gk-multi-modal]');
    if (o) { if (o._gkKey) document.removeEventListener('keydown', o._gkKey, true); o.remove(); }
  }

export function meApply(rows) {
    const b = findBuilder();
    if (!b) return false;
    const byId = new Map(rows.map((r) => [String(r.node.id), r.patch]));
    b.setElements(b.elements.map((e) => {
      const patch = isNode(e) && byId.get(String(e.id));
      if (!patch || !Object.keys(patch).length || !e.data || !e.data.data) return e;
      let data = e.data.data;
      Object.keys(patch).forEach((p) => { data = patch[p] === null ? delPath(data, p) : setPath(data, p, patch[p]); });
      return markEl({ ...e, data: { ...e.data, data } }, 'Multi-edit');
    }));
    if (typeof b.setBuilderSaveRequired === 'function') b.setBuilderSaveRequired(true);
    return true;
  }

const norm = (v) => (v === undefined || v === null ? '' : String(v));
const colourName = (v) => { const c = ME_COLOURS.find((x) => x[0] === v); return c ? c[1] : v; };
const shown = (path, v) => (path === COLOUR_KEY ? (v === null ? 'None' : v === undefined ? '' : colourName(v)) : (v === undefined ? '' : v));

const ME_CSS = `
.gk-me-sw{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.gk-me-sw button{all:unset;box-sizing:border-box;cursor:pointer;height:28px;padding:0 12px;border-radius:14px;font-size:12px;color:#b5bac1;background:#3a3d43;display:inline-flex;align-items:center}
.gk-me-sw button:hover{color:#fff}
.gk-me-sw button.on{background:#fff;color:#1e1f22;font-weight:700}
.gk-me-sw button.dot{width:28px;padding:0;border:2px solid transparent}
.gk-me-sw button.dot.on{border-color:#fff;box-shadow:0 0 0 2px #2b2d31 inset}
`;

export function meOpen(from) {
    if (!document.getElementById('gk-me-css')) { const st = document.createElement('style'); st.id = 'gk-me-css'; st.textContent = ME_CSS; document.head.appendChild(st); }
    const nodes = selectedNodes(from);
    meClose();
    ftStyle();
    const props = nodes.length > 1 ? sharedProps(nodes, allElements()) : [];
    const form = { start: '1', values: {}, touched: new Set(), colour: undefined };
    props.forEach((p) => { form.values[p.path] = p.values.every((v) => v === p.values[0]) && p.values[0] !== undefined ? String(p.values[0]) : ''; });
    const err = pxEl('p', { class: 'gk-err' });
    const prev = pxEl('div', { class: 'gk-prev' });
    const go = pxEl('button', { type: 'button', class: 'gk-go', text: 'Apply to all' });
    const refresh = () => {
      const p = mePlan(nodes, props, form);
      err.textContent = p.errors.join(' ');
      err.style.display = p.errors.length ? '' : 'none';
      go.disabled = !!p.errors.length || !p.touched.length;
      const changed = p.rows.filter((r) => p.touched.some((t) => norm(r.before[t.path]) !== norm(r.patch[t.path])));
      previewFill(prev, `${changed.length} of ${p.rows.length} blocks change.`, p.touched.length ? p.rows.map((r) => ({ head: `#${r.number}  ${titleOf(r.node)}`, lines: p.touched.map((t) => ({ label: humanize(t.path), before: shown(t.path, r.before[t.path]), after: shown(t.path, r.patch[t.path]) })) })) : [], 'Type in a setting to see what each block gets.');
    };
    const body = pxEl('div', { class: 'gk-body' });
    if (nodes.length < 2) body.appendChild(pxEl('p', { class: 'gk-note', text: 'Select two or more blocks first.' }));
    else {
      if (!props.length) body.appendChild(pxEl('p', { class: 'gk-note', text: 'These blocks have no text or number setting in common. Select blocks of the same kind to edit those.' }));
      else body.appendChild(pxEl('p', { class: 'gk-note', text: `Every block's settings that hold text or a number are listed. Only the ones you type in are changed. {{number}} counts through the blocks left to right, then top to bottom, from the first one (1, 2, 3 …) and {{index}} is one less (0, 1, 2 …).` }));
      // block colour: none picked = leave as is
      const sw = [['keep', 'Keep', '', undefined], ['none', 'None', '', null], ...ME_COLOURS.map(([v, l]) => [v, l, v, v])];
      const swRow = pxEl('div', { class: 'gk-me-sw', role: 'radiogroup', 'aria-label': 'Block colour', 'data-gk-colour': '' });
      const paint = () => swRow.querySelectorAll('button').forEach((b, i) => { const on = sw[i][3] === form.colour; b.setAttribute('aria-checked', String(on)); b.classList.toggle('on', on); });
      sw.forEach(([id, label, hex, val]) => swRow.appendChild(pxEl('button', { type: 'button', role: 'radio', title: label, 'aria-label': label, 'data-gk-sw': id, class: hex ? 'dot' : '', style: hex ? `background:${hex}` : '', text: hex ? '' : label, onclick: () => { form.colour = val; paint(); refresh(); } })));
      body.appendChild(pxEl('label', { class: 'gk-f' }, [pxEl('span', { text: 'Block colour' }), swRow]));
      paint();
      body.appendChild(pxEl('label', { class: 'gk-f' }, [pxEl('span', { text: 'First block is number' }), pxEl('input', { type: 'number', class: 'gk-in', min: '0', value: form.start, 'data-gk-f': 'start', oninput: (e) => { form.start = e.target.value; refresh(); } })]));
      const addRow = (p) => {
        const same = p.values.every((v) => v === p.values[0]);
        const some = p.values.filter((v) => v !== undefined).length;
        body.appendChild(pxEl('label', { class: 'gk-f' }, [
          pxEl('span', { text: `${humanize(p.path)}${p.type === 'number' ? ' (number)' : ''}${p.inAll ? '' : ` — set on ${some} of ${nodes.length}`}` }),
          pxEl('input', { type: 'text', class: 'gk-in', spellcheck: 'false', value: form.values[p.path], placeholder: same ? '' : 'Different in each block', 'data-gk-f': p.path, oninput: (e) => { form.values[p.path] = e.target.value; form.touched.add(p.path); refresh(); } }),
        ]));
      };
      body.appendChild(pxEl('div', { class: 'gk-sech', text: props.some((p) => !p.inAll) ? 'Settings every block has' : 'Settings in common' }));
      props.filter((p) => p.inAll).forEach(addRow);
      const extra = props.filter((p) => !p.inAll);
      if (extra.length) {
        body.appendChild(pxEl('div', { class: 'gk-sech', text: 'Other settings of this kind of block' }));
        body.appendChild(pxEl('p', { class: 'gk-note', text: 'Some of these blocks have not filled these in, or other blocks like them here have. Typing one adds it to every block.' }));
        extra.forEach(addRow);
      }
      body.appendChild(pxEl('p', { class: 'gk-note', text: 'ghostKit writes exactly what you type. A setting that only accepts certain words can break a block if you type something else.' }));
      body.appendChild(pxEl('div', { class: 'gk-sech', text: 'Preview' }));
      body.appendChild(prev);
      body.appendChild(err);
    }
    go.addEventListener('click', () => {
      const p = mePlan(nodes, props, form);
      if (p.errors.length || !meApply(p.rows)) return;
      meClose();
            toast('Edited.', () => meUndo(p.rows));
    });
    const footer = pxEl('footer', {}, [pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Cancel', onclick: meClose })]);
    if (nodes.length > 1) footer.appendChild(go);
    const names = nodes.slice(0, 4).map(titleOf).join(', ') + (nodes.length > 4 ? `, …` : '');
    const ov = pxEl('div', { class: 'gk-ov', 'data-gk-multi-modal': '' }, [
      pxEl('div', { class: 'gk-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Multi-edit' }, [
        pxEl('header', {}, [pxEl('h3', { text: `Edit ${nodes.length} blocks` }), pxEl('p', { class: 'gk-sub', text: `ghostKit, experimental. ${names}` })]),
        body,
        footer,
      ]),
    ]);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) meClose(); });
    ov._gkKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); meClose(); } };
    document.addEventListener('keydown', ov._gkKey, true);
    document.body.appendChild(ov);
    if (nodes.length > 1) { refresh(); const first = ov.querySelector('input[data-gk-f]:not([data-gk-f=start])'); if (first) first.focus(); }
  }

export function multiEditTick() {
    const dup = document.querySelector('button[aria-label="Duplicate Blocks"]');
    if (!dup) return;
    const bar = dup.parentElement;
    if (!bar || bar.querySelector(':scope > [data-gk-multi]')) return;
    const nb = dup.cloneNode(false);
    nb.removeAttribute('disabled');
    nb.setAttribute('aria-label', 'Multi-edit');
    nb.setAttribute('title', 'Multi-edit (ghostKit)');
    nb.setAttribute('data-gk-multi', '');
    const icon = dup.querySelector('svg');
    const svg = icon ? icon.cloneNode(true) : document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    if (!icon) { svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('style', 'width:1em;height:1em;overflow:visible'); }
    svg.setAttribute('viewBox', '0 0 512 512');
    svg.setAttribute('data-icon', 'pencil-alt');
    svg.innerHTML = ME_ICON;
    nb.appendChild(svg);
    nb.appendChild(document.createTextNode(' '));
    const span = document.createElement('span');
    span.className = 'selection-btn-label';
    span.textContent = 'Multi-edit';
    nb.appendChild(span);
    nb.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); meOpen(bar); });
    dup.after(nb);
  }
