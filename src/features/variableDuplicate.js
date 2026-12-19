import { liveFiber, mounted } from '../core/react.js';
import { toast } from '../core/toast.js';
import { fill, ftStyle, previewFill, propsUp } from '../moduleMaker/fieldTools.js';
import { pxEl } from '../moduleMaker/partSettings.js';

  // Data Storage: the variable window gets "Duplicate with placeholders" under the dashboard's own Duplicate. It makes
  // several copies at once (same settings, no stored values), each named and referenced with {{number}} / {{index}}.
  // Experimental.

export const VD_MAX = 100;

export const VD_PROTO = new Set(['__proto__', 'constructor', 'prototype']);

  // Same clean-up the dashboard's own duplicate does (deep copy, no ids, no module link, fresh created time).
export function cloneVar(v) {
    const cp = (x) => {
      if (Array.isArray(x)) return x.map(cp);
      if (x && typeof x === 'object') { const o = {}; Object.keys(x).forEach((k) => { if (!VD_PROTO.has(k)) o[k] = cp(x[k]); }); return o; }
      return x;
    };
    const o = cp(v);
    ['_id', 'id', 'changed', 'module_id'].forEach((k) => delete o[k]);
    if (typeof o.groupId === 'string' && o.groupId.startsWith('module:')) delete o.groupId;
    o.created = new Date().toISOString();
    return o;
  }

  // The dashboard's own name -> reference rule: lower case, up to 32, spaces to _, only letters, numbers and _.
export const refOf = (name) => String(name || '').toLowerCase().substring(0, 32).split(' ').join('_').replace(/[^\p{L}\p{N}_]+/gu, '');

export function vdPlan(orig, list, form) {
    const errors = [];
    const count = Number(form.count), start = Number(form.start);
    if (!Number.isInteger(count) || count < 1 || count > VD_MAX) errors.push(`How many copies: a whole number from 1 to ${VD_MAX}.`);
    if (!Number.isInteger(start) || start < 1 || start > 9999) errors.push('The original is number: a whole number from 1 to 9999.');
    if (errors.length) return { errors, copies: [] };
    const taken = new Set(list.map((v) => v && v.reference));
    const made = new Set();
    const copies = [];
    for (let k = 1; k <= count; k++) {
      const number = start + k, index = number - 1;
      const name = fill(form.name, number, index).trim();
      const c = cloneVar(orig);
      c.name = name;
      if (!name) errors.push(`Copy ${k}: the name is empty.`);
      else if (name.length > 32) errors.push(`Copy ${k}: the name "${name}" is longer than 32 letters.`);
      const refRaw = fill(form.reference, number, index).trim();
      const ref = refRaw ? refRaw : refOf(name);
      if (refRaw && refOf(refRaw) !== refRaw) errors.push(`Copy ${k}: the reference "${refRaw}" can only have lower case letters, numbers and _ (up to 32).`);
      else if (!ref) errors.push(`Copy ${k}: the reference is empty. Use letters or numbers in the name.`);
      else if (taken.has(ref) || made.has(ref)) errors.push(`Copy ${k}: you already have a variable with the reference "${ref}".`);
      made.add(ref);
      c.reference = ref;
      if (typeof orig.description === 'string' && form.description !== undefined) c.description = fill(form.description, number, index);
      copies.push({ number, index, variable: c });
    }
    return { errors: [...new Set(errors)], copies };
  }

export function vdClose() {
    const o = document.querySelector('[data-gk-var-modal]');
    if (o) { if (o._gkKey) document.removeEventListener('keydown', o._gkKey, true); o.remove(); }
  }

export const editorCtx = (el) => propsUp(el, (p) => p.variable && Array.isArray(p.existing) && typeof p.onDuplicate === 'function');

export const pageCtx = (el) => propsUp(el, (p) => typeof p.setBotModule === 'function' && p.variables && Array.isArray(p.variables.variables));

export function vdApply(el, orig, form) {
    const page = pageCtx(el);
    if (!page) return 'ghostKit could not reach the variable list. Reload the page and try again.';
    const list = [...page.props.variables.variables];
    const p = vdPlan(orig, list, form);
    if (p.errors.length || !p.copies.length) return p.errors.join(' ') || 'Nothing to make.';
    const at = list.findIndex((v) => v && v.reference === orig.reference);
    list.splice(at < 0 ? list.length : at + 1, 0, ...p.copies.map((c) => c.variable));
    page.props.setBotModule({ module: 'variables', module_data: { ...page.props.variables, variables: list } });
    return { copies: p.copies.map((c) => c.variable), page };
  }

  // Takes the copies out again, unless one changed since (then it stays). Reads the list as it is now.
export function vdUndo(made) {
    const page = made.page;
    if (!mounted(page.fiber)) return 'Could not undo: it is closed.';
    const cur = liveFiber(page.fiber).memoizedProps;
    if (!cur || !cur.variables || !Array.isArray(cur.variables.variables)) return 'Could not undo.';
    const key = (v) => JSON.stringify([v.reference, v.name, v.created, v.kind, v.type]);
    const was = new Map(made.copies.map((v) => [v.reference, key(v)]));
    let gone = 0, kept = 0;
    const list = cur.variables.variables.filter((v) => {
      if (!v || !was.has(v.reference)) return true;
      if (key(v) === was.get(v.reference)) { gone++; return false; }
      kept++; return true;
    });
    if (gone) cur.setBotModule({ module: 'variables', module_data: { ...cur.variables, variables: list } });
    if (!gone) return kept ? 'Could not undo: you changed them.' : 'Already gone.';
    return kept ? `Undone, except ${kept} you changed.` : 'Undone.';
  }

export function vdOpen(el) {
    const ed = editorCtx(el);
    if (!ed) return;
    const orig = ed.props.variable;
    const existing = ed.props.existing;
    vdClose();
    ftStyle();
    const form = { count: '1', start: '1', name: `${orig.name || orig.reference} {{number}}`, reference: '' };
    if (typeof orig.description === 'string' && orig.description !== '') form.description = orig.description;
    const err = pxEl('p', { class: 'gk-err' });
    const prev = pxEl('div', { class: 'gk-prev' });
    const go = pxEl('button', { type: 'button', class: 'gk-go', text: 'Duplicate' });
    const refresh = () => {
      const pl = vdPlan(orig, existing, form);
      err.textContent = pl.errors.join(' ');
      err.style.display = pl.errors.length ? '' : 'none';
      go.disabled = !!pl.errors.length || !pl.copies.length;
      previewFill(prev, `The original stays #${form.start}, index ${Number(form.start) - 1}. ${pl.copies.length} variable${pl.copies.length === 1 ? '' : 's'} will be added below it.`, pl.copies.map((c) => ({
        head: `#${c.number}  index ${c.index}   ${c.variable.name}`,
        lines: [{ label: 'Reference', after: `{BGVAR_${c.variable.reference}}` }].concat(form.description !== undefined ? [{ label: 'Description', before: orig.description, after: c.variable.description }] : []),
      })));
    };
    const text = (label, key, ph) => pxEl('label', { class: 'gk-f' }, [pxEl('span', { text: label }), pxEl('input', { type: 'text', class: 'gk-in', spellcheck: 'false', value: form[key], placeholder: ph || '', 'data-gk-f': key, oninput: (e) => { form[key] = e.target.value; refresh(); } })]);
    const num = (label, key) => pxEl('label', { class: 'gk-f' }, [pxEl('span', { text: label }), pxEl('input', { type: 'number', class: 'gk-in', min: '1', value: form[key], 'data-gk-f': key, oninput: (e) => { form[key] = e.target.value; refresh(); } })]);
    const body = pxEl('div', { class: 'gk-body' }, [
      pxEl('div', { class: 'gk-grid2' }, [num('How many copies', 'count'), num('The original is number', 'start')]),
      pxEl('p', { class: 'gk-note', text: 'Copies keep the original\'s settings and start empty (stored values are not copied). They go right below it in the list. {{number}} counts on from the original\'s number (the copies get 2, 3, 4 …) and {{index}} is always one less (the copies get 1, 2, 3 …).' }),
      pxEl('div', { class: 'gk-sech', text: 'What each copy gets' }),
      text('Name (up to 32)', 'name'),
      text('Reference (leave empty to make it from the name)', 'reference', 'like coins_{{number}}'),
    ]);
    if (form.description !== undefined) body.appendChild(text('Description', 'description'));
    body.appendChild(pxEl('div', { class: 'gk-sech', text: 'Preview' }));
    body.appendChild(prev);
    body.appendChild(err);
    go.addEventListener('click', () => {
      const res = vdApply(el, orig, form);
      if (typeof res === 'string') { err.textContent = res; err.style.display = ''; return; }
      vdClose();
      toast('Duplicated.', () => vdUndo(res));
    });
    const ov = pxEl('div', { class: 'gk-ov', 'data-gk-var-modal': '' }, [
      pxEl('div', { class: 'gk-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Duplicate variable with placeholders' }, [
        pxEl('header', {}, [pxEl('h3', { text: `Duplicate "${orig.name || orig.reference}"` }), pxEl('p', { class: 'gk-sub', text: 'ghostKit, experimental.' })]),
        body,
        pxEl('footer', {}, [pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Cancel', onclick: vdClose }), go]),
      ]),
    ]);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) vdClose(); });
    ov._gkKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); vdClose(); } };
    document.addEventListener('keydown', ov._gkKey, true);
    document.body.appendChild(ov);
    refresh();
    const first = ov.querySelector('input[data-gk-f=name]'); if (first) { first.focus(); first.select(); }
  }

export function variableDuplicateTick() {
    const dup = document.querySelector('button[title^="Make a new variable with the same settings"]');
    if (!dup) return;
    const bar = dup.parentElement;
    if (!bar || bar.querySelector(':scope > [data-gk-vardup]')) return;
    ftStyle();
    const nb = dup.cloneNode(false);
    nb.setAttribute('data-gk-vardup', '');
    nb.setAttribute('title', 'Make several new variables at once, with {{number}} and {{index}} in the name (ghostKit)');
    const icon = dup.querySelector('svg');
    if (icon) { nb.appendChild(icon.cloneNode(true)); nb.appendChild(document.createTextNode(' ')); }
    nb.appendChild(document.createTextNode('Duplicate with placeholders'));
    nb.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); vdOpen(bar); });
    dup.after(nb);
  }
