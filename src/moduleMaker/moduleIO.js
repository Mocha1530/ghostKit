import { FEATURES } from '../core/config.js';
import { fiberOf, liveFiber, mounted } from '../core/react.js';
import { toast } from '../core/toast.js';
import { FT_FIELD_MAX, FT_ID, freshId, ftStyle } from './fieldTools.js';
import { pxEl, pxStyle } from './partSettings.js';

  // Module Maker: Export / Import of a module's settings as JSON. Export writes the name, description and every section
  // with its settings, plus the new variables those settings would make. It never writes ids of the module or the bot,
  // commands, events or anything else tied to one bot. Import checks the JSON first, shows what it holds, and either
  // replaces the settings or adds them after the current ones. Experimental.

  // A row of buttons to pick one value from (the look of the part settings' pickers).
export function segment(options, value, onPick, attr) {
    const wrap = pxEl('div', { class: 'gk-seg', role: 'radiogroup' });
    const draw = () => wrap.querySelectorAll('button').forEach((b) => { const on = b.dataset.v === value; b.className = on ? 'on' : ''; b.setAttribute('aria-checked', on ? 'true' : 'false'); });
    options.forEach((o) => {
      const b = pxEl('button', { type: 'button', role: 'radio', text: o.label, 'data-v': o.value, [attr]: o.value });
      b.addEventListener('click', () => { if (value === o.value) return; value = o.value; draw(); onPick(o.value); });
      wrap.appendChild(b);
    });
    draw();
    return wrap;
  }

export const IO_FORMAT = 1;
export const IO_PROTO = new Set(['__proto__', 'constructor', 'prototype']);
export const IO_NEW = /^new:(.+)$/;

  // Something that looks like a Discord bot token anywhere in the text stops the export.
export const TOKEN_RE = /[\w-]{23,28}\.[\w-]{6,7}\.[\w-]{27,}/;

export function clean(x) {
    if (Array.isArray(x)) return x.map(clean);
    if (x && typeof x === 'object') { const o = {}; Object.keys(x).forEach((k) => { if (!IO_PROTO.has(k)) o[k] = clean(x[k]); }); return o; }
    return x;
  }

  // The bot's variables, as the dashboard keeps them. The module editor reads them from the page's redux store
  // (state.data.bot.commands.variables.variables) and the command importer adds to them with a SET_BOT_MODULE action.
export function storeOf(fiber) {
    let f = liveFiber(fiber);
    for (let i = 0; f && i < 600; i++, f = f.return) {
      const p = f.memoizedProps;
      if (p && p.store && typeof p.store.getState === 'function' && typeof p.store.dispatch === 'function') return p.store;
    }
    return null;
  }

export function botVars(store) {
    if (!store) return null;
    let st; try { st = store.getState(); } catch (err) { return null; }
    const bot = st && ((st.data && st.data.bot) || st.bot);
    const vars = bot && bot.commands && bot.commands.variables;
    return vars && Array.isArray(vars.variables) ? { holder: vars, list: vars.variables } : null;
  }

  // What stays out of an exported variable: ids that belong to this bot or to the module that made it.
export const VAR_DROP = new Set(['_id', 'id', 'changed', 'module_id', 'botpanel_module']);

export function cleanVar(v) {
    const o = {};
    Object.keys(v).forEach((k) => { if (!VAR_DROP.has(k) && !IO_PROTO.has(k)) o[k] = clean(v[k]); });
    if (typeof o.groupId === 'string' && o.groupId.startsWith('module:')) delete o.groupId;
    return o;
  }

  // The variable a setting saves into ("name" or "name:key" for an object variable).
export const baseRef = (r) => String(r).split(':')[0];

export const VAR_REF = /^[\p{L}\p{N}_]{1,32}$/u;

  // The module editor's state: the module (found by its shape) and the list of new variables (a few hooks after it).
export function findEditor(from) {
    let f = liveFiber(fiberOf(from));
    for (let i = 0; f && i < 500; i++, f = f.return) {
      if (typeof f.type !== 'function') continue;
      const hooks = [];
      let h = f.memoizedState;
      for (let n = 0; h && n < 120; n++, h = h.next) hooks.push(h);
      const at = hooks.findIndex((x) => { const s = x.queue && x.queue.lastRenderedState; return s && typeof s === 'object' && !Array.isArray(s) && Array.isArray(s.sections) && Array.isArray(s.commands); });
      if (at < 0) continue;
      const mod = hooks[at].queue;
      let vq = null;
      for (let j = at + 1; j < Math.min(hooks.length, at + 5); j++) {
        const q = hooks[j].queue;
        if (q && typeof q.dispatch === 'function' && Array.isArray(q.lastRenderedState) && q.lastRenderedState.every((v) => v && typeof v === 'object' && 'temp' in v)) { vq = q; break; }
      }
      return { fiber: f, store: storeOf(f), module: mod.lastRenderedState, set: mod.dispatch, vars: vq ? vq.lastRenderedState : [], setVars: vq ? vq.dispatch : null };
    }
    return null;
  }

export const refsOf = (sections) => sections.flatMap((s) => (s.fields || []).map((f) => f && f.reference).filter((r) => typeof r === 'string' && r));

export function exportModule(ed) {
    const m = ed.module;
    const used = new Set(refsOf(m.sections).map((r) => (IO_NEW.exec(r) || [])[1]).filter(Boolean));
    const bot = botVars(ed.store);
    const refs = [...new Set(refsOf(m.sections).filter((r) => !IO_NEW.test(r)).map(baseRef))];
    const found = bot ? refs.map((r) => bot.list.find((v) => v && v.reference === r)).filter(Boolean) : [];
    const missing = bot ? refs.filter((r) => !found.some((v) => v.reference === r)) : [];
    const out = {
      ghostKit: 'module',
      format: IO_FORMAT,
      name: String(m.name || ''),
      description: String(m.description || ''),
      sections: clean(m.sections),
      botVariables: found.map(cleanVar),
      variables: ed.vars.filter((v) => used.has(v.temp)).map((v) => ({ temp: String(v.temp), name: String(v.name || ''), kind: v.kind })),
    };
    if (typeof m.icon === 'string' && m.icon.length <= 64 && !/^(https?:|data:)/i.test(m.icon)) out.icon = m.icon;
    const text = JSON.stringify(out, null, 2);
    if (TOKEN_RE.test(text)) return { error: 'Part of the module looks like a bot token, so nothing was exported. Take it out of the settings and try again.' };
    return { text, data: out, missing, noStore: !bot };
  }

  // Read JSON text into what we would import, or say what is wrong with it.
export function readImport(text, existing) {
    let data;
    try { data = JSON.parse(text); } catch (err) { return { error: 'That is not valid JSON.' }; }
    if (!data || typeof data !== 'object' || data.ghostKit !== 'module') return { error: 'This is not a ghostKit module export.' };
    if (data.format !== IO_FORMAT) return { error: `This export is format ${data.format}, and this ghostKit reads format ${IO_FORMAT}.` };
    if (!Array.isArray(data.sections) || !data.sections.length) return { error: 'There are no sections in it.' };
    const problems = [];
    const sections = clean(data.sections);
    const ids = new Set(), fieldIds = new Set();
    sections.forEach((s, i) => {
      if (!s || typeof s !== 'object' || !Array.isArray(s.fields)) { problems.push(`Section ${i + 1} has no settings list.`); return; }
      if (typeof s.id !== 'string' || !FT_ID.test(s.id)) problems.push(`Section ${i + 1} has no valid id.`);
      else if (ids.has(s.id)) problems.push(`Two sections share the id "${s.id}".`);
      ids.add(s.id);
      s.fields.forEach((f, j) => {
        if (!f || typeof f !== 'object') { problems.push(`Section ${i + 1}, setting ${j + 1} is not an object.`); return; }
        if (typeof f.id !== 'string' || !FT_ID.test(f.id)) problems.push(`Section ${i + 1}, setting ${j + 1} has no valid id.`);
        else if (fieldIds.has(f.id)) problems.push(`Two settings share the id "${f.id}".`);
        fieldIds.add(f.id);
        if (typeof f.element !== 'string' || !f.element) problems.push(`Setting "${f.id}" has no kind.`);
        if (typeof f.label === 'string' && f.label.length > 40) problems.push(`Setting "${f.id}": the name is over 40 letters.`);
      });
    });
    const count = sections.reduce((n, s) => n + (Array.isArray(s && s.fields) ? s.fields.length : 0), 0);
    if (count > FT_FIELD_MAX) problems.push(`It has ${count} settings and a module can have up to ${FT_FIELD_MAX}.`);
    const vars = (Array.isArray(data.variables) ? data.variables : []).filter((v) => v && typeof v.temp === 'string' && typeof v.kind === 'string').map((v) => ({ temp: v.temp, name: String(v.name || 'Setting').slice(0, 32), kind: v.kind }));
    const newRefs = new Set(refsOf(sections).map((r) => (IO_NEW.exec(r) || [])[1]).filter(Boolean));
    newRefs.forEach((t) => { if (!vars.some((v) => v.temp === t)) problems.push(`A setting uses a new variable ("${t}") that the file does not describe.`); });
    const bvars = [];
    (Array.isArray(data.botVariables) ? data.botVariables : []).forEach((v, i) => {
      if (!v || typeof v !== 'object' || Array.isArray(v)) { problems.push(`Variable ${i + 1} is not an object.`); return; }
      const c = cleanVar(v);
      if (typeof c.reference !== 'string' || !VAR_REF.test(c.reference)) problems.push(`Variable ${i + 1} has no valid reference (letters, numbers and _, up to 32).`);
      else if (bvars.some((x) => x.reference === c.reference)) problems.push(`Two variables share the reference "${c.reference}".`);
      else if (typeof c.name !== 'string' || !c.name) problems.push(`The variable "${c.reference}" has no name.`);
      else bvars.push(c);
    });
    if (bvars.length > 350) problems.push('It holds more than 350 variables.');
    const have = new Set(bvars.map((v) => v.reference));
    const old = [...new Set(refsOf(sections).filter((r) => !IO_NEW.test(r)).map(baseRef).filter((r) => !have.has(r)))];
    return { problems: [...new Set(problems)], bvars, name: typeof data.name === 'string' ? data.name.slice(0, 40) : '', description: typeof data.description === 'string' ? data.description.slice(0, 160) : '', sections, vars, count, old, existing };
  }

  // What the module would become.
export function importPlan(ed, info, mode, useName, addVars) {
    const cur = ed.module;
    const problems = [...info.problems];
    const curCount = cur.sections.reduce((n, s) => n + s.fields.length, 0);
    if (mode === 'add' && curCount + info.count > FT_FIELD_MAX) problems.push(`The module has ${curCount} settings, so ${Math.max(0, FT_FIELD_MAX - curCount)} more fit and this adds ${info.count}.`);
    if (problems.length) return { problems };
    const taken = new Set(mode === 'add' ? [...cur.sections.map((s) => s.id), ...cur.sections.flatMap((s) => s.fields.map((f) => f.id))] : []);
    const fresh = new Set();
    const fmap = new Map(), smap = new Map();
    const pick = (id) => { if (!taken.has(id) && !fresh.has(id)) { fresh.add(id); return id; } const n = freshId(new Set([...taken, ...fresh])); fresh.add(n); return n; };
    info.sections.forEach((s) => { smap.set(s.id, pick(s.id)); s.fields.forEach((f) => fmap.set(f.id, pick(f.id))); });
    const mintTemp = () => `v${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 7)}`;
    const tmap = new Map(info.vars.map((v) => [v.temp, mintTemp()]));
    const sections = info.sections.map((s) => ({
      ...s,
      id: smap.get(s.id),
      fields: s.fields.map((f) => {
        const o = { ...f, id: fmap.get(f.id) };
        const m = typeof f.reference === 'string' && IO_NEW.exec(f.reference);
        if (m && tmap.has(m[1])) o.reference = `new:${tmap.get(m[1])}`;
        if (typeof f.box === 'string' && fmap.has(f.box)) o.box = fmap.get(f.box);
        if (f.show && Array.isArray(f.show.rules)) o.show = { ...f.show, rules: f.show.rules.map((r) => (r && fmap.has(r.field) ? { ...r, field: fmap.get(r.field) } : r)) };
        return o;
      }),
    }));
    const vars = info.vars.map((v) => ({ temp: tmap.get(v.temp), name: v.name, kind: v.kind, auto: false }));
    // the bot's own variables the settings use: added when the bot doesn't have them yet, never changed when it does
    const bot = botVars(ed.store);
    const onBot = new Set(bot ? bot.list.map((v) => v && v.reference) : []);
    const addable = addVars ? info.bvars.filter((v) => !onBot.has(v.reference)) : [];
    const already = addVars ? info.bvars.filter((v) => onBot.has(v.reference)) : [];
    return { problems: [], sections, vars, addVars: addable, already, noStore: !bot, mode, useName };
  }

  // The dashboard's own Save banner (a class component with save() and discard()). Saving through it does exactly what
  // its Save button does: the conflict check, merging, version restores. The variables have to be saved before the
  // module is, because the module's save checks each setting's variable against the bot's saved ones.
export function saveBanner(fiber) {
    let root = liveFiber(fiber);
    while (root && root.return) root = root.return;
    const stack = root ? [root] : [];
    for (let n = 0; stack.length && n < 400000; n++) {
      const f = stack.pop();
      const i = f.stateNode;
      if (i && typeof i === 'object' && typeof i.save === 'function' && typeof i.discard === 'function' && i.state && 'status' in i.state) return i;
      if (f.sibling) stack.push(f.sibling);
      if (f.child) stack.push(f.child);
    }
    return null;
  }

export async function saveBot(ed) {
    const banner = saveBanner(ed.fiber);
    if (!banner) return { ok: false, why: 'ghostKit could not find the dashboard\'s Save button.' };
    const needs = () => { try { const st = ed.store.getState(); return !!(st && (st.data ? st.data.save_required : st.save_required)); } catch (err) { return true; } };
    try { await banner.save(); } catch (err) { return { ok: false, why: 'The save did not go through.' }; }
    for (let i = 0; i < 40 && banner.state && banner.state.status === 'saving'; i++) await new Promise((r) => setTimeout(r, 250));
    return needs() ? { ok: false, why: 'The dashboard did not confirm the save.' } : { ok: true };
  }

export function importApply(ed, plan, info) {
    const before = ed.module;
    const sections = plan.mode === 'add' ? before.sections.concat(plan.sections) : plan.sections;
    const patch = { sections };
    if (plan.useName) { patch.name = info.name; patch.description = info.description; }
    let made = null;
    ed.set((prev) => { made = { ...prev, ...patch }; return made; });
    if (plan.vars.length && ed.setVars) ed.setVars((prev) => prev.concat(plan.vars));
    // variables go into the bot's data storage the way the command importer does it (the bot then needs saving)
    let added = [];
    const bot = plan.addVars.length ? botVars(ed.store) : null;
    if (bot) {
      const have = new Set(bot.list.map((v) => v && v.reference));
      added = plan.addVars.filter((v) => !have.has(v.reference)).map((v) => ({ ...v, created: v.created || new Date().toISOString() }));
      if (added.length) ed.store.dispatch({ type: 'SET_BOT_MODULE', payload: { module: 'variables', module_data: { ...bot.holder, variables: bot.list.concat(added) } } });
    }
    const addedKeys = added.map((v) => JSON.stringify(v));
    const undo = () => {
      if (!mounted(ed.fiber)) return 'Could not undo: it is closed.';
      const cur = findEditor(document.querySelector('input[aria-label="Module name"]'));
      if (!cur) return 'Could not undo.';
      if (cur.module.sections !== sections) return 'Could not undo: you changed it since.';
      cur.set((prev) => ({ ...prev, sections: before.sections, name: before.name, description: before.description }));
      let gone = 0, kept = 0;
      const bv = addedKeys.length ? botVars(cur.store) : null;
      if (bv) {
        const list = bv.list.filter((v) => { if (!v || !added.some((a) => a.reference === v.reference)) return true; if (addedKeys.includes(JSON.stringify(v))) { gone++; return false; } kept++; return true; });
        if (gone) cur.store.dispatch({ type: 'SET_BOT_MODULE', payload: { module: 'variables', module_data: { ...bv.holder, variables: list } } });
      }
      const tail = gone && undo.saved ? ' Save the bot again.' : '';
      return kept ? `Undone, except ${kept} you changed.${tail}` : `Undone.${tail}`;
    };
    undo.added = added.length;
    return undo;
  }

// ---------------------------------------------------------------- the window

export function ioClose() {
    const o = document.querySelector('[data-gk-io-modal]');
    if (o) { if (o._gkKey) document.removeEventListener('keydown', o._gkKey, true); o.remove(); }
  }

export const fileName = (name) => `ghostkit-module-${String(name || 'module').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'module'}.json`;

export function download(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

export function ioOpen(from) {
    const ed0 = findEditor(from);
    ioClose();
    ftStyle();
    const body = pxEl('div', { class: 'gk-body' });
    const err = pxEl('p', { class: 'gk-err' });
    const prev = pxEl('div', { class: 'gk-prev' });
    const go = pxEl('button', { type: 'button', class: 'gk-go', text: 'Import', disabled: 'true', 'data-gk-import': '' });
    const state = { mode: 'replace', useName: !(ed0 && ed0.module.name), addVars: true, saveVars: true, info: null };
    const live = () => findEditor(from) || ed0;

    // Export
    const out = pxEl('div', { class: 'gk-sech', text: 'Export' });
    const exNote = pxEl('p', { class: 'gk-note', text: 'Writes the name, description and every section with its settings, and the new variables they make. Commands, events and ids of the bot are not included. Variables a setting uses that already exist on the bot are named in the file and have to exist on the bot you import into.' });
    const exErr = pxEl('p', { class: 'gk-err' });
    const doExport = (how) => {
      const ed = live();
      exErr.style.display = 'none';
      if (!ed) { exErr.textContent = 'ghostKit could not reach the module editor. Reload the page and try again.'; exErr.style.display = ''; return; }
      const r = exportModule(ed);
      if (r.error) { exErr.textContent = r.error; exErr.style.display = ''; return; }
      const warn = r.noStore ? 'ghostKit could not read the bot\'s variables, so the file only names them.' : (r.missing.length ? `Not on the bot, so only named in the file: ${r.missing.slice(0, 6).join(', ')}${r.missing.length > 6 ? ', …' : ''}.` : '');
      if (warn) { exErr.textContent = warn; exErr.style.display = ''; }
      if (how === 'file') { download(fileName(ed.module.name), r.text); toast('Exported.'); return; }
      (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(r.text) : Promise.reject(new Error('no clipboard'))).then(() => toast('Copied.'), () => { area.value = r.text; area.select(); exErr.textContent = 'Copying was blocked, so the JSON is in the box below. Select it and copy.'; exErr.style.display = ''; });
    };
    const exRow = pxEl('div', { class: 'gk-row2' }, [
      pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Download file', 'data-gk-export': 'file', onclick: () => doExport('file') }),
      pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Copy JSON', 'data-gk-export': 'copy', onclick: () => doExport('copy') }),
    ]);

    // Import
    const area = pxEl('textarea', { class: 'gk-in gk-area', spellcheck: 'false', placeholder: 'Paste module JSON here, or choose a file', 'data-gk-json': '' });
    const refresh = () => {
      const ed = live();
      const text = area.value.trim();
      state.info = null; prev.textContent = ''; err.style.display = 'none'; go.disabled = true;
      if (!text) { prev.textContent = 'Nothing to import yet.'; return; }
      if (!ed) { err.textContent = 'ghostKit could not reach the module editor. Reload the page and try again.'; err.style.display = ''; return; }
      const info = readImport(text);
      if (info.error) { err.textContent = info.error; err.style.display = ''; prev.textContent = ''; return; }
      state.info = info;
      const plan = importPlan(ed, info, state.mode, state.useName, state.addVars);
      const lines = [
        `${info.sections.length} section${info.sections.length === 1 ? '' : 's'}, ${info.count} setting${info.count === 1 ? '' : 's'}, ${info.vars.length} new variable${info.vars.length === 1 ? '' : 's'}.`,
        ...info.sections.map((s) => `• ${s.title || s.id}: ${s.fields.length}`),
      ];
      if (plan.addVars) {
        if (plan.noStore && info.bvars.length && state.addVars) lines.push(`ghostKit could not reach the bot's variables, so the ${info.bvars.length} variable${info.bvars.length === 1 ? '' : 's'} in the file will not be added.`);
        else if (plan.addVars.length) lines.push(`Added to Data Storage (${plan.addVars.length}): ${plan.addVars.slice(0, 8).map((v) => `${v.name} {BGVAR_${v.reference}}`).join(', ')}${plan.addVars.length > 8 ? ', …' : ''}. ${state.saveVars ? 'The bot is saved right after.' : 'Save the bot before you save the module.'}`);
        if (plan.already.length) lines.push(`Already on the bot, left as they are (${plan.already.length}): ${plan.already.slice(0, 8).map((v) => v.reference).join(', ')}${plan.already.length > 8 ? ', …' : ''}.`);
      }
      if (info.name && state.useName) lines.push(`Name becomes "${info.name}".`);
      if (info.old.length) lines.push(`Uses existing variables: ${info.old.slice(0, 8).join(', ')}${info.old.length > 8 ? ', …' : ''}. Make sure the bot has them.`);
      lines.push(state.mode === 'add' ? 'The settings are added after the current ones.' : `The ${ed.module.sections.reduce((n, s) => n + s.fields.length, 0)} current setting(s) are replaced. Undo is offered afterwards.`);
      prev.textContent = lines.join('\n');
      if (plan.problems.length) { err.textContent = plan.problems.join(' '); err.style.display = ''; return; }
      go.disabled = false;
    };
    area.addEventListener('input', refresh);
    const pick = pxEl('input', { type: 'file', accept: '.json,application/json', style: 'display:none', 'data-gk-file': '' });
    pick.addEventListener('change', () => { const f = pick.files && pick.files[0]; if (!f) return; if (f.size > 4e6) { err.textContent = 'That file is over 4 MB.'; err.style.display = ''; return; } f.text().then((t) => { area.value = t; refresh(); }); });
    const yn = [{ value: 'on', label: 'Yes' }, { value: 'off', label: 'No' }];
    const mode = segment([{ value: 'replace', label: 'Replace the current settings' }, { value: 'add', label: 'Add after the current ones' }], state.mode, (v) => { state.mode = v; refresh(); }, 'data-gk-mode');
    const useName = segment(yn, state.useName ? 'on' : 'off', (v) => { state.useName = v === 'on'; refresh(); }, 'data-gk-usename');
    const addVars = segment(yn, 'on', (v) => { state.addVars = v === 'on'; refresh(); }, 'data-gk-addvars');
    const saveVars = segment(yn, 'on', (v) => { state.saveVars = v === 'on'; refresh(); }, 'data-gk-savevars');
    const ask = (text, ctl) => pxEl('div', { class: 'gk-ask' }, [pxEl('span', { text }), ctl]);

    body.appendChild(out); body.appendChild(exNote); body.appendChild(exRow); body.appendChild(exErr); exErr.style.display = 'none';
    body.appendChild(pxEl('div', { class: 'gk-sech', text: 'Import' }));
    body.appendChild(area);
    body.appendChild(pxEl('div', { class: 'gk-row2' }, [pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Choose a file…', onclick: () => pick.click() }), pick]));
    body.appendChild(ask('When importing', mode));
    body.appendChild(ask('Also use the name and description from the file', useName));
    body.appendChild(ask('Add the variables the settings use to Data Storage', addVars));
    body.appendChild(ask('Save the bot after adding them (the module can only be saved once its variables are saved)', saveVars));
    body.appendChild(pxEl('div', { class: 'gk-sech', text: 'What it holds' }));
    body.appendChild(prev);
    body.appendChild(err);
    err.style.display = 'none';
    go.addEventListener('click', () => {
      const ed = live();
      if (!ed || !state.info) return;
      const plan = importPlan(ed, state.info, state.mode, state.useName, state.addVars);
      if (plan.problems.length) { err.textContent = plan.problems.join(' '); err.style.display = ''; return; }
      const undo = importApply(ed, plan, state.info);
      ioClose();
      const nv = plan.addVars.length;
      if (!undo.added) { toast('Imported.', undo); return; }
      if (!state.saveVars) { toast('Imported. Save the bot before the module.', undo); return; }
      toast('Imported. Saving the bot…');
      saveBot(ed).then((r) => {
        undo.saved = r.ok;
        toast(r.ok ? 'Imported, bot saved.' : 'Imported, but the bot was not saved. Use Save before saving the module.', undo);
      });
    });
    const ov = pxEl('div', { class: 'gk-ov', 'data-gk-io-modal': '' }, [
      pxEl('div', { class: 'gk-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Export or import module settings' }, [
        pxEl('header', {}, [pxEl('h3', { text: 'Export / Import' }), pxEl('p', { class: 'gk-sub', text: 'ghostKit, experimental. Move a module\'s settings between modules and bots as JSON.' })]),
        body,
        pxEl('footer', {}, [pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Close', onclick: ioClose }), go]),
      ]),
    ]);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) ioClose(); });
    ov._gkKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); ioClose(); } };
    document.addEventListener('keydown', ov._gkKey, true);
    document.body.appendChild(ov);
    refresh();
  }

export const IO_CSS = `
.gk-modal .gk-row2{display:flex;gap:8px;flex-wrap:wrap}
.gk-modal .gk-row2 .gk-cancel{all:unset;box-sizing:border-box;cursor:pointer;height:32px;padding:0 14px;border-radius:9px;font-size:12.5px;font-weight:700;display:inline-flex;align-items:center;background:#3a3d43;color:#fff}
.gk-modal .gk-area{height:130px;padding:8px 10px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;resize:vertical;white-space:pre}
.gk-modal .gk-ask{display:flex;flex-direction:column;gap:5px;font-size:12.5px;color:#dbdee1}
.gk-modal .gk-ask .gk-seg{align-self:flex-start}
.gk-modal .gk-rad{display:flex;align-items:center;gap:6px;font-size:12.5px;color:#dbdee1;cursor:pointer}
.gk-iobtn{all:unset;box-sizing:border-box;order:2;cursor:pointer;height:28px;padding:0 10px;border-radius:8px;font-size:12px;font-weight:700;display:inline-flex;align-items:center;background:#3a3d43;color:#fff;flex-shrink:0}
.gk-iobtn:hover{background:#44474e}
`;

export function moduleIOTick() {
    const input = document.querySelector('input[aria-label="Module name"]');
    const mine = document.querySelector('[data-gk-io]');
    if (!input || FEATURES.moduleIO === false) { if (mine) mine.remove(); return; }
    if (mine) return;
    const holder = input.closest('div.order-1') || (input.parentElement && input.parentElement.parentElement);
    if (!holder || !holder.parentElement) return;
    ftStyle();
    if (!document.getElementById('gk-io-css')) { const st = document.createElement('style'); st.id = 'gk-io-css'; st.textContent = IO_CSS; document.head.appendChild(st); }
    const b = pxEl('button', { type: 'button', class: 'gk-iobtn', 'data-gk-io': '', title: 'Export or import this module\'s settings as JSON (ghostKit)', text: 'Export / Import' });
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); ioOpen(input); });
    holder.after(b);
  }
