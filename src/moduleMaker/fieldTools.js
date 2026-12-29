import { fiberOf, liveFiber, mounted } from '../core/react.js';
import { toast } from '../core/toast.js';
import { pxEl, pxStyle } from './partSettings.js';

  // Module Maker, settings (fields): two small tools, both experimental.
  //  1. Show when: a "has a card where" option for a list (group) setting, so a setting can wait for "a row of that list
  //     has this part set to this value". The dashboard knows the rule (the built-in Sticky module uses it) but hides it.
  //  2. Duplicate with placeholders: copies a setting several times, right below the original and in the same box or
  //     section, with {{number}} and {{index}} filled in per copy.

export const FT = { sig: new Map() };

export const FT_FIELD_MAX = 350;

export const FT_CSS = `
.gk-in{all:unset;box-sizing:border-box;height:34px;padding:0 10px;border-radius:8px;background:#1e1f22;border:1px solid #3f4147;color:#fff;font-size:13px;width:100%;min-width:0}
.gk-in:focus{border-color:#5865f2}
.gk-in[disabled]{opacity:.5}
.gk-rule{margin-top:8px;padding:8px 10px;border-radius:10px;background:#1a1b1e;border:1px dashed #3f4147;display:flex;flex-direction:column;gap:6px}
.gk-rule .gk-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.gk-rule .gk-row>*{flex:1 1 130px}
.gk-rule .gk-tag,.gk-modal .gk-tag{font-size:10px;font-weight:700;color:#949ba4;text-transform:uppercase;letter-spacing:.04em}
.gk-ov{position:fixed;inset:0;height:100vh;height:100dvh;box-sizing:border-box;z-index:2147483000;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:8px}
.gk-modal{background:#2b2d31;color:#fff;border-radius:14px;width:min(560px,100%);max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.5);font-family:inherit}
.gk-modal header{padding:16px 18px 6px}
.gk-modal h3{margin:0;font-size:16px;font-weight:700}
.gk-modal .gk-sub{margin:4px 0 0;font-size:12px;line-height:1.45;color:#b5bac1}
.gk-modal .gk-body{padding:8px 18px 12px;overflow:auto;display:flex;flex-direction:column;gap:12px}
.gk-modal .gk-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gk-modal label.gk-f{display:flex;flex-direction:column;gap:5px;min-width:0}
.gk-modal label.gk-f>span{font-size:11px;font-weight:600;color:#949ba4}
.gk-modal .gk-sech{font-size:11px;font-weight:700;color:#949ba4;text-transform:uppercase;letter-spacing:.04em;margin-top:2px}
.gk-modal .gk-note{font-size:11.5px;line-height:1.45;color:#949ba4;margin:0}
.gk-modal .gk-prev{position:sticky;bottom:0;z-index:1;box-shadow:0 -6px 8px -4px #2b2d31;border:1px solid #3f4147;background:#1e1f22;border-radius:10px;padding:8px 10px;font-size:12px;line-height:1.6;color:#dbdee1;font-family:ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;max-height:min(240px,30dvh);min-height:72px;overflow:auto;flex:none}
.gk-prev .gk-pr{padding:3px 0;border-bottom:1px solid #2b2d31}
.gk-prev .gk-pr:last-child{border-bottom:0}
.gk-prev .gk-ph{font-weight:700;color:#fff}
.gk-prev .gk-pl{padding-left:12px;color:#b5bac1}
.gk-prev .gk-old{color:#ff8a8c;text-decoration:line-through}
.gk-prev .gk-new{color:#57d28f}
.gk-prev .gk-same{color:#949ba4}
.gk-prev .gk-sum{color:#949ba4;margin-bottom:4px}
.gk-modal .gk-err{font-size:12px;color:#ff8a8c;margin:0}
.gk-modal footer{display:flex;gap:8px;justify-content:flex-end;padding:12px 18px 16px;border-top:1px solid #3f414780}
.gk-modal footer button{all:unset;box-sizing:border-box;cursor:pointer;height:34px;padding:0 16px;border-radius:9px;font-size:13px;font-weight:700;display:inline-flex;align-items:center}
.gk-modal footer .gk-cancel{background:#3a3d43;color:#fff}
.gk-modal footer .gk-go{background:#5865f2;color:#fff}
.gk-modal footer .gk-go[disabled]{opacity:.4;cursor:default}
.gk-dupbtn{grid-column:1 / -1}
`;

  // A before -> after list. rows: [{ head, lines: [{ label, before, after }] }]; a line without `before` is something new,
  // one whose before equals its after is shown as unchanged.
export function previewFill(box, summary, rows, empty) {
    box.textContent = '';
    if (!rows.length) { box.textContent = empty || 'Nothing to show yet.'; return; }
    if (summary) box.appendChild(pxEl('div', { class: 'gk-sum', text: summary }));
    rows.forEach((r) => {
      const row = pxEl('div', { class: 'gk-pr' }, [pxEl('div', { class: 'gk-ph', text: r.head })]);
      (r.lines || []).forEach((l) => {
        const same = l.before !== undefined && String(l.before) === String(l.after);
        const line = pxEl('div', { class: 'gk-pl' }, [`${l.label}: `]);
        if (same) line.appendChild(pxEl('span', { class: 'gk-same', text: `${l.after === '' ? '(empty)' : l.after} (no change)` }));
        else {
          if (l.before !== undefined) { line.appendChild(pxEl('span', { class: 'gk-old', text: l.before === '' ? '(empty)' : String(l.before) })); line.appendChild(document.createTextNode(' → ')); }
          line.appendChild(pxEl('span', { class: 'gk-new', text: l.after === '' ? '(empty)' : String(l.after) }));
        }
        row.appendChild(line);
      });
      box.appendChild(row);
    });
  }

export function ftStyle() {
    pxStyle();
    if (document.getElementById('gk-field-css')) return;
    const st = document.createElement('style'); st.id = 'gk-field-css'; st.textContent = FT_CSS; document.head.appendChild(st);
  }

  // The nearest component above this element whose props pass the test.
export function propsUp(el, test) {
    let f = liveFiber(fiberOf(el));
    for (let i = 0; f && i < 500; i++, f = f.return) {
      if (typeof f.type !== 'function') continue;
      const p = f.memoizedProps;
      if (p && test(p)) return { fiber: f, props: p };
    }
    return null;
  }

  // The setState of the module the dashboard is editing (found by its current value).
export function moduleSetter(fiber, module, wantQueue) {
    let f = liveFiber(fiber);
    for (let i = 0; f && i < 500; i++, f = f.return) {
      if (typeof f.type !== 'function') continue;
      let h = f.memoizedState;
      for (let n = 0; h && n < 100; n++, h = h.next) {
        const q = h.queue;
        if (q && typeof q.dispatch === 'function' && q.lastRenderedState === module) return wantQueue ? { queue: q, fiber: f } : q.dispatch;
      }
    }
    return null;
  }

// ---------------------------------------------------------------- Show when: has a card where

export const CARD_OP = 'card_has';

export function ruleFor(sel) {
    const m = /^Rule (\d+): how$/.exec(sel.getAttribute('aria-label') || '');
    if (!m) return null;
    const idx = Number(m[1]) - 1;
    const ctx = propsUp(sel, (p) => p.field && Array.isArray(p.fields) && typeof p.onChange === 'function');
    if (!ctx) return null;
    const show = ctx.props.field.show;
    const rule = show && Array.isArray(show.rules) ? show.rules[idx] : null;
    if (!rule) return null;
    const target = ctx.props.fields.find((x) => x && x.id === rule.field);
    return { idx, ctx, show, rule, target };
  }

export function commitRule(sel, idx, patch) {
    const info = ruleFor(sel);
    if (!info || info.idx !== idx) return;
    const rules = info.show.rules.map((r, i) => (i === idx ? { ...r, ...patch } : r));
    info.ctx.props.onChange({ match: info.show.match === 'any' ? 'any' : 'all', rules });
  }

export function ruleBuild(sel, info) {
    const parts = (info.target.parts || []).filter((p) => p && p.key);
    const part = pxEl('select', { class: 'gk-in', 'aria-label': 'ghostKit: part of the card', onchange: (e) => commitRule(sel, info.idx, { values: e.target.value ? [e.target.value] : [] }) },
      [pxEl('option', { value: '', text: 'Pick a part' })].concat(parts.map((p) => pxEl('option', { value: p.key, text: p.label || p.key }))));
    part.value = (info.rule.values || [])[0] || '';
    const val = pxEl('input', { type: 'text', class: 'gk-in', 'aria-label': 'ghostKit: what the part is', placeholder: 'is this value', maxlength: '100', value: info.rule.value === undefined ? '' : String(info.rule.value), onchange: (e) => commitRule(sel, info.idx, { value: e.target.value.trim() }) });
    return pxEl('div', { class: 'gk-rule' }, [
      pxEl('div', { class: 'gk-tag', text: 'Has a card where (ghostKit, experimental)' }),
      pxEl('div', { class: 'gk-row' }, [part, val]),
      pxEl('p', { class: 'gk-note', style: 'margin:0;font-size:11.5px;color:#949ba4;', text: 'Shows when any card of that list has this part set to this value. A number part works with 1, 2, 3.' }),
    ]);
  }

export function ruleTick() {
    const sels = document.querySelectorAll('select[aria-label^="Rule "]');
    const live = new Set();
    sels.forEach((sel) => {
      if (!/^Rule \d+: how$/.test(sel.getAttribute('aria-label') || '')) return;
      const info = ruleFor(sel);
      const row = sel.closest('[class*="flex-wrap"]') || sel.parentElement;
      const mine = sel.querySelector('option[data-gk-op]');
      const native = sel.querySelector(`option[value="${CARD_OP}"]:not([data-gk-op])`);
      const box = row && row.nextElementSibling && row.nextElementSibling.hasAttribute('data-gk-rule') ? row.nextElementSibling : null;
      if (!info || !info.target || info.target.element !== 'group') {
        if (mine) mine.remove();
        if (box) box.remove();
        return;
      }
      if (native && mine) mine.remove();
      if (!native && !mine) sel.appendChild(pxEl('option', { value: CARD_OP, 'data-gk-op': '', text: 'has a card where (ghostKit)' }));
      if (info.rule.op !== CARD_OP) { if (box) box.remove(); return; }
      ftStyle();
      const sig = JSON.stringify([info.rule.values, info.rule.value, (info.target.parts || []).map((p) => `${p.key}|${p.label}`)]);
      live.add(sel);
      if (box && FT.sig.get(box) === sig) return;
      const ae = document.activeElement;
      if (box && ae && box.contains(ae) && ae.tagName === 'INPUT') return;
      const nb = ruleBuild(sel, info);
      nb.setAttribute('data-gk-rule', '');
      FT.sig.set(nb, sig);
      if (box) box.replaceWith(nb); else row.after(nb);
    });
  }

// ---------------------------------------------------------------- Duplicate with placeholders

export const fill = (tpl, number, index) => String(tpl === undefined || tpl === null ? '' : tpl).replace(/\{\{\s*number\s*\}\}/g, String(number)).replace(/\{\{\s*\$?index\s*\}\}/g, String(index));

export const FT_TEXT_PROPS = [['label', 'Name'], ['help', 'Help text'], ['default', 'Starts as'], ['text', 'Text'], ['url', 'Link']];

export const FT_ID = /^[A-Za-z0-9_-]{1,24}$/;

let idCounter = 0;
export function freshId(taken) {
    for (;;) {
      idCounter += 1;
      const id = `f${Date.now().toString(36).slice(-5)}${idCounter.toString(36)}${Math.floor(Math.random() * 36).toString(36)}`.slice(0, 24);
      if (!taken.has(id)) return id;
    }
  }

  // What each copy would be, or why it can't be made.
export function plan(orig, allFields, form) {
    const errors = [];
    const count = Number(form.count), start = Number(form.start);
    if (!Number.isInteger(count) || count < 1) errors.push('How many copies: a whole number from 1.');
    if (!Number.isInteger(start) || start < 1 || start > 9999) errors.push('The original is number: a whole number from 1 to 9999.');
    const room = FT_FIELD_MAX - allFields.length;
    if (Number.isInteger(count) && count > room) errors.push(`A module can have up to ${FT_FIELD_MAX} settings, so ${Math.max(0, room)} more fit.`);
    if (errors.length) return { errors, copies: [] };
    const taken = new Set(allFields.map((f) => f.id));
    const refs = new Set(allFields.map((f) => f.reference).filter(Boolean));
    const made = new Set();
    const copies = [];
    for (let k = 1; k <= count; k++) {
      const number = start + k, index = number - 1;
      const c = JSON.parse(JSON.stringify(orig));
      FT_TEXT_PROPS.forEach(([key]) => { if (typeof orig[key] === 'string' && form[key] !== undefined) c[key] = fill(form[key], number, index); });
      if (typeof c.label === 'string' && c.label.length > 40) c.label = c.label.slice(0, 40);
      const idRaw = fill(form.id, number, index).trim();
      let id = idRaw;
      if (!idRaw) id = freshId(new Set([...taken, ...made]));
      else if (!FT_ID.test(idRaw)) errors.push(`Copy ${k}: the id "${idRaw}" has to be 1 to 24 letters, numbers, - or _.`);
      else if (taken.has(idRaw) || made.has(idRaw)) errors.push(`Copy ${k}: the id "${idRaw}" is already used by another setting.`);
      made.add(id);
      c.id = id;
      if (form.refMode === 'typed') {
        const ref = fill(form.reference, number, index).trim();
        if (!ref) errors.push(`Copy ${k}: the variable is empty.`);
        else if (refs.has(ref)) errors.push(`Copy ${k}: the variable "${ref}" is already used. Two settings can't share one.`);
        refs.add(ref);
        c.reference = ref;
      } else if (form.refMode === 'new') c.reference = 'new:';
      else c.reference = orig.reference || '';
      if (orig.show && Array.isArray(orig.show.rules)) {
        c.show = { match: orig.show.match === 'any' ? 'any' : 'all', rules: orig.show.rules.map((r, i) => (form.rules && form.rules[i] !== undefined ? { ...r, value: fill(form.rules[i], number, index).trim() } : r)) };
      }
      copies.push({ number, index, field: c });
    }
    return { errors: [...new Set(errors)], copies };
  }

export function ruleSentence(r, fields) {
    const f = fields.find((x) => x.id === r.field);
    return `${f ? (f.label || f.id) : 'a setting'} ${r.op === CARD_OP ? `has a card where ${(r.values || [])[0] || '…'} is` : r.op}`;
  }

export function closeModal() {
    const o = document.querySelector('[data-gk-dup-modal]');
    if (o) { if (o._gkKey) document.removeEventListener('keydown', o._gkKey, true); o.remove(); }
  }

export function openDup(grid) {
    const ctx = propsUp(grid, (p) => p.field && p.module && typeof p.onDuplicate === 'function');
    if (!ctx) return;
    const orig = ctx.props.field;
    const module = ctx.props.module;
    const allFields = module.sections.flatMap((s) => s.fields);
    const sec = module.sections.find((s) => s.fields.some((f) => f.id === orig.id));
    const isNew = typeof orig.reference === 'string' && orig.reference.startsWith('new:');
    const form = { count: '1', start: '1', id: '' };
    FT_TEXT_PROPS.forEach(([key]) => { if (typeof orig[key] === 'string' && orig[key] !== '') form[key] = key === 'label' ? `${orig.label} {{number}}` : orig[key]; });
    form.refMode = orig.reference ? (isNew ? 'new' : 'typed') : 'none';
    if (form.refMode === 'typed') form.reference = orig.reference;
    const rules = orig.show && Array.isArray(orig.show.rules) ? orig.show.rules : [];
    form.rules = {};
    rules.forEach((r, i) => { if (String(r.value === undefined || r.value === null ? '' : r.value) !== '') form.rules[i] = String(r.value); });

    closeModal();
    ftStyle();
    const err = pxEl('p', { class: 'gk-err' });
    const prev = pxEl('div', { class: 'gk-prev' });
    const go = pxEl('button', { type: 'button', class: 'gk-go', text: 'Duplicate' });
    const refresh = () => {
      const p = plan(orig, allFields, form);
      err.textContent = p.errors.join(' ');
      err.style.display = p.errors.length ? '' : 'none';
      go.disabled = !!p.errors.length || !p.copies.length;
      previewFill(prev, `The original stays #${form.start}, index ${Number(form.start) - 1}. ${p.copies.length} cop${p.copies.length === 1 ? 'y' : 'ies'} will be added below it.`, p.copies.map((c) => ({
        head: `#${c.number}  index ${c.index}   ${c.field.label || '(no name)'}`,
        lines: [
          form.id ? { label: 'Id', after: c.field.id } : null,
          form.refMode === 'typed' ? { label: 'Variable', after: c.field.reference } : null,
          ...FT_TEXT_PROPS.filter(([k]) => k !== 'label' && form[k] !== undefined && typeof c.field[k] === 'string').map(([k, l]) => ({ label: l, before: orig[k], after: c.field[k] })),
          ...Object.keys(form.rules).map((i) => ({ label: `Rule ${Number(i) + 1} value`, before: rules[i].value === undefined ? '' : rules[i].value, after: c.field.show.rules[i].value })),
        ].filter(Boolean),
      })));
    };
    const field = (label, key, opts = {}) => {
      const holder = form;
      const inp = pxEl('input', { type: 'text', class: 'gk-in', value: opts.rule !== undefined ? form.rules[opts.rule] : (holder[key] === undefined ? '' : holder[key]), placeholder: opts.ph || '', spellcheck: 'false', 'data-gk-f': opts.rule !== undefined ? `rule${opts.rule}` : key, oninput: (e) => { if (opts.rule !== undefined) form.rules[opts.rule] = e.target.value; else holder[key] = e.target.value; refresh(); } });
      return pxEl('label', { class: 'gk-f' }, [pxEl('span', { text: label }), inp]);
    };
    const num = (label, key) => pxEl('label', { class: 'gk-f' }, [pxEl('span', { text: label }), pxEl('input', { type: 'number', class: 'gk-in', min: '1', value: form[key], 'data-gk-f': key, oninput: (e) => { form[key] = e.target.value; refresh(); } })]);

    const body = pxEl('div', { class: 'gk-body' });
    body.appendChild(pxEl('div', { class: 'gk-grid2' }, [num('How many copies', 'count'), num('The original is number', 'start')]));
    body.appendChild(pxEl('p', { class: 'gk-note', text: 'Copies go right below the original, in the same place. {{number}} counts on from the original\'s number (the copies get 2, 3, 4 …) and {{index}} is always one less (the copies get 1, 2, 3 …). The original is not changed.' }));
    body.appendChild(pxEl('div', { class: 'gk-sech', text: 'What each copy gets' }));
    body.appendChild(field('Id (leave empty to make one up)', 'id', { ph: 'like panel_{{number}}' }));
    if (form.refMode === 'typed') body.appendChild(field('Variable', 'reference', { ph: 'one per copy' }));
    if (form.refMode === 'new') body.appendChild(pxEl('p', { class: 'gk-note', text: 'Each copy gets its own new variable, named after its name.' }));
    FT_TEXT_PROPS.forEach(([key, label]) => { if (form[key] !== undefined) body.appendChild(field(label, key)); });
    if (Object.keys(form.rules).length) {
      body.appendChild(pxEl('div', { class: 'gk-sech', text: 'Show when rules' }));
      Object.keys(form.rules).forEach((i) => body.appendChild(field(`Rule ${Number(i) + 1}: ${ruleSentence(rules[i], allFields)}`, '', { rule: i, ph: 'like {{number}}' })));
      body.appendChild(pxEl('p', { class: 'gk-note', text: 'A value with no placeholder stays the same in every copy.' }));
    }
    body.appendChild(pxEl('div', { class: 'gk-sech', text: 'Preview' }));
    body.appendChild(prev);
    body.appendChild(err);

    const cancel = pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Cancel', onclick: closeModal });
    go.addEventListener('click', () => {
      const done = apply(ctx, grid, form, orig);
      if (!done) return;
      closeModal();
      toast('Duplicated.', done.undo);
    });
    const ov = pxEl('div', { class: 'gk-ov', 'data-gk-dup-modal': '' }, [
      pxEl('div', { class: 'gk-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Duplicate with placeholders' }, [
        pxEl('header', {}, [pxEl('h3', { text: `Duplicate "${orig.label || 'this setting'}"` }), pxEl('p', { class: 'gk-sub', text: `ghostKit, experimental. Copies stay in ${sec && sec.title ? `"${sec.title}"` : 'the same section'}.` })]),
        body,
        pxEl('footer', {}, [cancel, go]),
      ]),
    ]);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) closeModal(); });
    ov._gkKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeModal(); } };
    document.addEventListener('keydown', ov._gkKey, true);
    document.body.appendChild(ov);
    refresh();
    const first = ov.querySelector('input'); if (first) first.focus();
  }

  // Build the copies and put them under the original, inside the same section.
export function apply(ctx, grid, form, orig) {
    const fresh = propsUp(grid, (p) => p.field && p.module && typeof p.onDuplicate === 'function') || ctx;
    const module = fresh.props.module;
    const allFields = module.sections.flatMap((s) => s.fields);
    const p = plan(orig, allFields, form);
    if (p.errors.length || !p.copies.length) return false;
    const owner = moduleSetter(fresh.fiber, module, true);
    const queue = owner && owner.queue;
    const set = queue && queue.dispatch;
    if (!set) { const e = document.querySelector('[data-gk-dup-modal] .gk-err'); if (e) { e.style.display = ''; e.textContent = 'ghostKit could not reach the module editor. Reload the page and try again.'; } return false; }
    const vars = fresh.props.newVars || [];
    const oldVar = typeof orig.reference === 'string' && orig.reference.startsWith('new:') ? vars.find((v) => `new:${v.temp}` === orig.reference) : null;
    const made = p.copies.map((c) => {
      const f = c.field;
      if (form.refMode === 'new') {
        const temp = typeof fresh.props.onMakeNew === 'function' ? fresh.props.onMakeNew(f.label || 'Setting', (oldVar && oldVar.kind) || 'text') : '';
        f.reference = temp ? `new:${temp}` : '';
      }
      return f;
    });
    set((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => {
        const at = s.fields.findIndex((f) => f.id === orig.id);
        if (at < 0) return s;
        const fields = s.fields.slice();
        fields.splice(at + 1, 0, ...made);
        return { ...s, fields };
      }),
    }));
    return {
      fields: made,
      // Takes the copies out again, unless one was changed since (then it stays and is counted).
      undo: () => {
        if (!mounted(owner.fiber)) return 'Could not undo: it is closed.';
        const key = (f) => JSON.stringify([f.element, f.label, f.reference, f.help, f.default, f.text, f.url, f.show]);
        const was = new Map(made.map((f) => [f.id, key(f)]));
        let gone = 0, kept = 0;
        const cur = queue.lastRenderedState;
        const next = { ...cur, sections: cur.sections.map((s) => ({ ...s, fields: s.fields.filter((f) => { if (!was.has(f.id)) return true; if (key(f) === was.get(f.id)) { gone++; return false; } kept++; return true; }) })) };
        if (gone) set(next);
        return kept ? `Undone, except ${kept} you changed.` : 'Undone.';
      },
    };
  }

export function dupTick() {
    const btns = document.querySelectorAll('div.grid.grid-cols-2 > button');
    btns.forEach((b) => {
      if ((b.textContent || '').trim() !== 'Duplicate') return;
      const grid = b.parentElement;
      const mine = grid.querySelector(':scope > [data-gk-dup]');
      const info = propsUp(grid, (p) => p.field && p.module && typeof p.onDuplicate === 'function');
      const ok = info && info.props.field.element !== 'container';
      if (!ok) { if (mine) mine.remove(); return; }
      if (mine) return;
      ftStyle();
      const nb = b.cloneNode(false);
      nb.removeAttribute('id');
      nb.setAttribute('data-gk-dup', '');
      nb.classList.add('gk-dupbtn');
      nb.textContent = 'Duplicate with placeholders (ghostKit)';
      nb.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openDup(grid); });
      grid.appendChild(nb);
    });
  }

export function fieldToolsTick() {
    ruleTick();
    dupTick();
  }
