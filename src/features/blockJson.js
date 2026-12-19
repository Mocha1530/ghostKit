import { FEATURES } from '../core/config.js';
import { fiberOf, liveFiber } from '../core/react.js';
import { toast } from '../core/toast.js';
import { ftStyle, propsUp } from '../moduleMaker/fieldTools.js';
import { IO_CSS, TOKEN_RE, clean, segment } from '../moduleMaker/moduleIO.js';
import { pxEl } from '../moduleMaker/partSettings.js';

  // Both message builders (classic and Components V2) have Copy JSON and Paste JSON, but those use a Discord-like shape.
  // This adds a "Block JSON" window to each that copies and reads the shape the message block itself stores, which is
  // also what a variable holding a message must contain:
  //   classic: { content, embeds: [{ title, description, author{name,url,icon_url}, color:"#hex", footer, footerIcon,
  //              timestamp, image{url}, thumbnail{url}, fields[], timestamp_variable }] }
  //   V2:      { useComponentsV2: true, componentsV2Data: { version: 2, components: [{ id, type, parent_id, data }] } }
  // Buttons and menus are blocks on the canvas, so neither side carries them. Experimental.

export const BJ_MAX_PARTS = 40;
export const BJ_V2_TYPES = ['container', 'section', 'text', 'thumbnail', 'media_gallery', 'file', 'separator'];
export const BJ_SKIP = new Set(['button', 'select_menu', 'action_row', 'kept_rows', 'adv_select_menu']);

// ---------------------------------------------------------------- finding the builder

export function findV2(el) {
    let f = liveFiber(fiberOf(el));
    for (let i = 0; f && i < 600; i++, f = f.return) {
      const n = f.stateNode;
      if (n && typeof n.importParts === 'function' && n.state && Array.isArray(n.state.components)) return n;
    }
    return null;
  }

export const findClassic = (el) => propsUp(el, (p) => p.message && typeof p.message === 'object' && Array.isArray(p.message.embeds) && typeof p.updateMessage === 'function');

// ---------------------------------------------------------------- classic

export const blankEmbed = () => ({ title: '', description: '', author: { name: '', url: '', icon_url: '' }, color: '', footer: '', footerIcon: '', timestamp: '', image: { url: '' }, thumbnail: { url: '' }, fields: [], timestamp_variable: '' });

export const str = (v, max) => (v === undefined || v === null ? '' : String(v)).slice(0, max);

export function hex(v) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return `#${Math.round(v).toString(16).padStart(6, '0').slice(-6)}`;
    const t = String(v == null ? '' : v).trim();
    if (/^#?[0-9a-f]{6}$/i.test(t)) return `#${t.replace('#', '').toLowerCase()}`;
    return t;
  }

export function classicExport(message) {
    const m = clean(JSON.parse(JSON.stringify(message)));
    return { content: String(m.content || ''), embeds: Array.isArray(m.embeds) ? m.embeds : [] };
  }

  // Read the classic block shape, tolerating missing keys. Anything the block would not hold is left out and said.
export function classicRead(data) {
    const warnings = [];
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { error: 'That JSON is not a message.' };
    if (data.useComponentsV2 === true || data.componentsV2Data || (Array.isArray(data.components) && data.version === 2)) return { error: 'This is a Components V2 message. Use Block JSON in the Components V2 builder.' };
    if (!('embeds' in data) && !('content' in data)) return { error: 'No "content" or "embeds" found.' };
    const content = str(data.content, 2000);
    if (typeof data.content === 'string' && data.content.length > 2000) warnings.push('The content was cut to 2000 characters.');
    const list = Array.isArray(data.embeds) ? data.embeds.filter((e) => e && typeof e === 'object') : [];
    if (list.length > 10) warnings.push('Only the first 10 embeds were kept.');
    const embeds = clean(list.slice(0, 10)).map((e) => {
      const o = blankEmbed();
      o.title = str(e.title, 256);
      o.description = str(e.description, 4096);
      if (e.url) o.url = str(e.url, 2000);
      o.color = hex(e.color);
      const a = e.author && typeof e.author === 'object' ? e.author : {};
      o.author = { name: str(a.name, 256), url: str(a.url, 2000), icon_url: str(a.icon_url || a.iconURL, 2000) };
      if (e.footer && typeof e.footer === 'object') { o.footer = str(e.footer.text, 2048); o.footerIcon = str(e.footerIcon || e.footer.icon_url, 2000); } else { o.footer = str(e.footer, 2048); o.footerIcon = str(e.footerIcon, 2000); }
      o.timestamp = e.timestamp === true ? 'true' : str(e.timestamp, 80);
      o.timestamp_variable = str(e.timestamp_variable, 200);
      o.image = { url: str(e.image && e.image.url, 2000) };
      o.thumbnail = { url: str(e.thumbnail && e.thumbnail.url, 2000) };
      const fields = Array.isArray(e.fields) ? e.fields.filter((x) => x && typeof x === 'object') : [];
      if (fields.length > 25) warnings.push('An embed can have 25 fields, so the extras were left out.');
      o.fields = fields.slice(0, 25).map((x) => ({ name: str(x.name, 256), value: str(x.value, 1024), inline: !!x.inline }));
      return o;
    });
    if (!content && !embeds.length) return { error: 'There is no content and no embed in it.' };
    if (Array.isArray(data.components) && data.components.length) warnings.push('Buttons and menus are blocks on the canvas, so they were not imported.');
    return { content, embeds, warnings: [...new Set(warnings)] };
  }

export function classicMerge(cur, read, mode) {
    if (mode === 'add') {
      const embeds = (cur.embeds || []).concat(read.embeds);
      if (embeds.length > 10) return { error: `The message has ${cur.embeds.length} embeds, so ${10 - cur.embeds.length} more fit and this adds ${read.embeds.length}.` };
      return { message: { ...cur, content: cur.content || read.content, embeds } };
    }
    return { message: { ...cur, content: read.content, embeds: read.embeds } };
  }

// ---------------------------------------------------------------- Components V2

export function v2Export(inst) {
    const comps = (inst.state.components || []).filter((c) => c && !BJ_SKIP.has(c.type));
    const keep = new Set(comps.map((c) => c.id));
    const skipped = (inst.state.components || []).length - comps.length;
    const list = comps.filter((c) => !c.parentId || keep.has(c.parentId)).map((c) => ({ id: c.id, type: c.type, parent_id: c.parentId || null, data: clean(JSON.parse(JSON.stringify(c.data || {}))) }));
    return { value: { useComponentsV2: true, componentsV2Data: { version: 2, components: list } }, skipped, count: list.length };
  }

export const PARENTS = { container: [null], section: [null, 'container'], text: [null, 'container', 'section'], thumbnail: ['section'], media_gallery: [null, 'container'], file: [null, 'container'], separator: [null, 'container'] };

export function v2Find(data) {
    if (Array.isArray(data)) return data;
    if (!data || typeof data !== 'object') return null;
    const d = data.useComponentsV2 === true && data.componentsV2Data && typeof data.componentsV2Data === 'object' ? data.componentsV2Data : data.version === 2 || data.version === '2' ? data : null;
    return d && Array.isArray(d.components) ? d.components : null;
  }

  // Read the V2 block shape. Returns { parts: [{id,type,parentId,data}], warnings } or { error }.
export function v2Read(data) {
    if (data && typeof data === 'object' && !Array.isArray(data) && (('embeds' in data) || ('content' in data)) && !data.componentsV2Data) return { error: 'This is a normal message (content and embeds). Use Block JSON in the normal builder.' };
    const list = v2Find(data);
    if (!list) return { error: 'No Components V2 message found. It needs "componentsV2Data" with a "components" list.' };
    if (list.some((c) => c && typeof c.type === 'number')) return { error: 'These parts use Discord\'s numbered types. Use the builder\'s own Paste JSON for that.' };
    const warnings = [], problems = [];
    const items = list.filter((c) => c && typeof c === 'object').map((c) => ({ id: c.id === undefined || c.id === null ? '' : String(c.id), type: c.type === 'text_display' ? 'text' : String(c.type || ''), parent: c.parent_id === undefined || c.parent_id === null || c.parent_id === '' ? null : String(c.parent_id), data: c.data && typeof c.data === 'object' && !Array.isArray(c.data) ? clean(c.data) : {} }));
    let dropped = 0;
    const kept = items.filter((c) => { if (BJ_SKIP.has(c.type)) { dropped++; return false; } return true; });
    if (dropped) warnings.push(`${dropped} button, menu or row part${dropped === 1 ? ' was' : 's were'} left out: those are blocks on the canvas.`);
    const ids = new Map();
    kept.forEach((c, i) => {
      if (!c.id) problems.push(`Part ${i + 1} has no id.`);
      else if (ids.has(c.id)) problems.push(`Two parts share the id "${c.id}".`);
      else ids.set(c.id, c);
      if (!BJ_V2_TYPES.includes(c.type)) problems.push(`Part "${c.id || i + 1}" has the type "${c.type}", which is not supported.`);
    });
    const parts = kept.filter((c) => !(c.parent && !ids.has(c.parent) && dropped && items.some((x) => x.id === c.parent && BJ_SKIP.has(x.type))));
    parts.forEach((c) => {
      if (problems.length > 12) return;
      if (c.parent && !ids.has(c.parent)) { problems.push(`Part "${c.id}" sits inside "${c.parent}", which is not in the list.`); return; }
      const pt = c.parent ? ids.get(c.parent).type : null;
      if (PARENTS[c.type] && !PARENTS[c.type].includes(pt)) problems.push(`A ${c.type.replace('_', ' ')} part can't sit ${pt ? `inside a ${pt.replace('_', ' ')}` : 'at the top level'} ("${c.id}").`);
    });
    // a part's parent chain must not loop
    parts.forEach((c) => { let p = c.parent, n = 0; while (p && ids.has(p) && n++ < 50) p = ids.get(p).parent; if (n >= 50) problems.push(`"${c.id}" is inside itself.`); });
    const sec = new Map();
    parts.forEach((c) => { if (c.parent && ids.has(c.parent) && ids.get(c.parent).type === 'section') { const s = sec.get(c.parent) || { t: 0, th: 0 }; if (c.type === 'text') s.t++; if (c.type === 'thumbnail') s.th++; sec.set(c.parent, s); } });
    sec.forEach((s, id) => { if (s.t > 3) problems.push(`Section "${id}" has ${s.t} texts and holds up to 3.`); if (s.th > 1) problems.push(`Section "${id}" has ${s.th} thumbnails and holds 1.`); });
    parts.forEach((c) => { if (c.type === 'media_gallery' && Array.isArray(c.data.items) && c.data.items.length > 10) problems.push(`Gallery "${c.id}" has more than 10 images.`); });
    if (!parts.length && !problems.length) problems.push('There are no parts in it.');
    if (parts.length > BJ_MAX_PARTS) problems.push(`It has ${parts.length} parts and a message can have up to ${BJ_MAX_PARTS}.`);
    return { parts: parts.map((c) => ({ id: c.id, type: c.type, parent: c.parent, data: c.data })), warnings, problems: [...new Set(problems)] };
  }

  // The part objects the builder's importParts() takes. In "add" mode, ids that clash are renamed.
export function v2Prepare(read, inst, mode) {
    const have = new Set(mode === 'add' ? inst.state.components.map((c) => String(c.id)) : []);
    const map = new Map();
    const mint = () => `comp_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
    read.parts.forEach((c) => { let id = c.id; if (have.has(id)) { do { id = mint(); } while (have.has(id)); } have.add(id); map.set(c.id, id); });
    return read.parts.map((c) => {
      const data = { ...c.data };
      if (c.type === 'text' && !Array.isArray(data.allowed_mentions)) data.allowed_mentions = [];
      if (c.type === 'section') { if (!Array.isArray(data.text_ids)) data.text_ids = []; if (!('accessory' in data)) data.accessory = null; }
      return { id: map.get(c.id), type: c.type, parentId: c.parent ? map.get(c.parent) : null, data, position: { x: 0, y: 0 } };
    });
  }

// ---------------------------------------------------------------- the window

export function bjClose() {
    const o = document.querySelector('[data-gk-bj-modal]');
    if (o) { if (o._gkKey) document.removeEventListener('keydown', o._gkKey, true); o.remove(); }
  }

function copyText(text, done, fail) {
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard'))).then(done, fail);
  }

export function bjOpen(from) {
    bjClose();
    ftStyle();
    if (!document.getElementById('gk-io-css')) { const st = document.createElement('style'); st.id = 'gk-io-css'; st.textContent = IO_CSS; document.head.appendChild(st); }
    const v2 = !!findV2(from);
    const live = () => (v2 ? findV2(from) : findClassic(from));
    const state = { mode: 'replace', read: null };
    const body = pxEl('div', { class: 'gk-body' });
    const err = pxEl('p', { class: 'gk-err' });
    const prev = pxEl('div', { class: 'gk-prev' });
    const go = pxEl('button', { type: 'button', class: 'gk-go', text: 'Import', disabled: 'true', 'data-gk-import': '' });
    const area = pxEl('textarea', { class: 'gk-in gk-area', spellcheck: 'false', placeholder: 'Paste the block JSON here', 'data-gk-json': '' });
    const exErr = pxEl('p', { class: 'gk-err' });
    exErr.style.display = 'none';

    const getExport = () => {
      const b = live();
      if (!b) return { error: 'ghostKit could not reach the builder. Close it and open it again.' };
      let value, note = '';
      if (v2) { const r = v2Export(b); value = r.value; if (!r.count) return { error: 'There is nothing in the message to copy yet.' }; if (r.skipped) note = `${r.skipped} button, menu or row part${r.skipped === 1 ? ' is' : 's are'} not included: those are blocks on the canvas.`; }
      else { const m = classicExport(b.props.message); if (!m.content && !m.embeds.length) return { error: 'There is nothing in the message to copy yet.' }; value = m; }
      return { value, note };
    };
    const doCopy = (compact) => {
      exErr.style.display = 'none';
      const r = getExport();
      if (r.error) { exErr.textContent = r.error; exErr.style.display = ''; return; }
      const text = JSON.stringify(r.value, null, compact ? 0 : 2);
      if (TOKEN_RE.test(text)) { exErr.textContent = 'Part of the message looks like a bot token, so nothing was copied.'; exErr.style.display = ''; return; }
      copyText(text, () => toast(`Copied.${r.note ? ` ${r.note}` : ''}`), () => { area.value = text; area.select(); exErr.textContent = 'Copying was blocked, so the JSON is in the box below. Select it and copy.'; exErr.style.display = ''; });
    };

    const refresh = () => {
      const b = live();
      const text = area.value.trim();
      state.read = null; prev.textContent = ''; err.style.display = 'none'; go.disabled = true;
      if (!text) { prev.textContent = 'Nothing to import yet.'; return; }
      if (!b) { err.textContent = 'ghostKit could not reach the builder. Close it and open it again.'; err.style.display = ''; return; }
      let data;
      try { data = JSON.parse(text); } catch (e) { err.textContent = 'That is not valid JSON.'; err.style.display = ''; return; }
      const lines = [];
      if (v2) {
        const r = v2Read(data);
        if (r.error) { err.textContent = r.error; err.style.display = ''; return; }
        const have = b.state.components.length;
        if (r.problems.length) { err.textContent = r.problems.join(' '); err.style.display = ''; return; }
        if (state.mode === 'add' && have + r.parts.length > BJ_MAX_PARTS) { err.textContent = `The message has ${have} parts, so ${Math.max(0, BJ_MAX_PARTS - have)} more fit and this adds ${r.parts.length}.`; err.style.display = ''; return; }
        const by = {}; r.parts.forEach((c) => { by[c.type] = (by[c.type] || 0) + 1; });
        lines.push(`${r.parts.length} part${r.parts.length === 1 ? '' : 's'}: ${Object.keys(by).map((k) => `${by[k]} ${k.replace('_', ' ')}`).join(', ')}.`);
        const texts = r.parts.filter((c) => c.type === 'text').map((c) => String(c.data.content || '').split('\n')[0].slice(0, 60)).filter(Boolean).slice(0, 5);
        texts.forEach((t) => lines.push(`• ${t}`));
        const inter = b.state.components.filter((c) => BJ_SKIP.has(c.type) && c.type !== 'action_row').length;
        if (state.mode === 'replace') lines.push(have ? `The ${have} current part${have === 1 ? '' : 's'} are replaced.${inter ? ` That includes ${inter} button${inter === 1 ? '' : 's'}/menu${inter === 1 ? '' : 's'} and their blocks, the same as the builder's own Paste JSON.` : ''} The builder's Undo button reverts it.` : 'Nothing is there yet.');
        else lines.push('Added after the current parts.');
        r.warnings.forEach((w) => lines.push(`⚠ ${w}`));
        state.read = r;
      } else {
        const r = classicRead(data);
        if (r.error) { err.textContent = r.error; err.style.display = ''; return; }
        const cur = b.props.message;
        const merged = classicMerge(cur, r, state.mode);
        if (merged.error) { err.textContent = merged.error; err.style.display = ''; return; }
        lines.push(`${r.content ? 'Message text, ' : ''}${r.embeds.length} embed${r.embeds.length === 1 ? '' : 's'}.`);
        r.embeds.slice(0, 5).forEach((e) => lines.push(`• ${e.title || e.description.split('\n')[0].slice(0, 50) || '(empty embed)'}`));
        lines.push(state.mode === 'add' ? 'The embeds are added after the current ones; the text stays if there is one.' : 'The current text and embeds are replaced. Undo is offered afterwards.');
        r.warnings.forEach((w) => lines.push(`⚠ ${w}`));
        state.read = r;
      }
      prev.textContent = lines.join('\n');
      go.disabled = false;
    };
    area.addEventListener('input', refresh);
    const pick = pxEl('input', { type: 'file', accept: '.json,application/json', style: 'display:none' });
    pick.addEventListener('change', () => { const f = pick.files && pick.files[0]; if (!f) return; if (f.size > 2e6) { err.textContent = 'That file is over 2 MB.'; err.style.display = ''; return; } f.text().then((t) => { area.value = t; refresh(); }); });

    body.appendChild(pxEl('div', { class: 'gk-sech', text: 'Copy' }));
    body.appendChild(pxEl('p', { class: 'gk-note', text: v2 ? 'The message as the block stores it: useComponentsV2 with a flat list of parts (id, type, parent_id, data). This is what a variable holding a message needs. Buttons and menus are blocks on the canvas and are not included.' : 'The message as the block stores it: content and embeds with the colour as #hex and the footer as text. This is what a variable holding a message needs.' }));
    body.appendChild(pxEl('div', { class: 'gk-row2' }, [
      pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Copy JSON', 'data-gk-copy': 'pretty', onclick: () => doCopy(false) }),
      pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Copy compact', 'data-gk-copy': 'compact', onclick: () => doCopy(true) }),
    ]));
    body.appendChild(exErr);
    body.appendChild(pxEl('div', { class: 'gk-sech', text: 'Import' }));
    body.appendChild(area);
    body.appendChild(pxEl('div', { class: 'gk-row2' }, [pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Choose a file…', onclick: () => pick.click() }), pick]));
    body.appendChild(pxEl('div', { class: 'gk-row2' }, [segment([{ value: 'replace', label: 'Replace the message' }, { value: 'add', label: v2 ? 'Add to the end' : 'Add the embeds' }], state.mode, (v) => { state.mode = v; refresh(); }, 'data-gk-mode')]));
    body.appendChild(pxEl('div', { class: 'gk-sech', text: 'What it holds' }));
    body.appendChild(prev);
    body.appendChild(err);
    err.style.display = 'none';

    go.addEventListener('click', () => {
      const b = live();
      if (!b || !state.read) return;
      if (v2) {
        const parts = v2Prepare(state.read, b, state.mode);
        if (b.importParts({ parts, interactive: [] }, state.mode === 'add' ? 'append' : 'replace') === false) return;
        bjClose();
        toast('Imported.');
      } else {
        const cur = b.props.message;
        const m = classicMerge(cur, state.read, state.mode);
        if (m.error) return;
        const before = JSON.parse(JSON.stringify(cur));
        b.props.updateMessage(m.message);
        bjClose();
        toast('Imported.', () => {
          const nb = document.body.contains(from) ? findClassic(from) : null;
          if (!nb) return 'Could not undo: it is closed.';
          if (JSON.stringify(nb.props.message) !== JSON.stringify(m.message)) return 'You changed the message after importing, so undo would lose that. Nothing was undone.';
          nb.props.updateMessage(before);
          return 'Undone.';
        });
      }
    });
    const ov = pxEl('div', { class: 'gk-ov', 'data-gk-bj-modal': '' }, [
      pxEl('div', { class: 'gk-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Block JSON' }, [
        pxEl('header', {}, [pxEl('h3', { text: 'Block JSON' }), pxEl('p', { class: 'gk-sub', text: 'ghostKit, experimental. The shape the message block stores, not Discord\'s.' })]),
        body,
        pxEl('footer', {}, [pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Close', onclick: bjClose }), go]),
      ]),
    ]);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) bjClose(); });
    ov._gkKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); bjClose(); } };
    document.addEventListener('keydown', ov._gkKey, true);
    document.body.appendChild(ov);
    refresh();
  }

export const BJ_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4C6 4 5 5 5 7v2c0 1.5-1 3-2 3 1 0 2 1.500 2 3v2c0 2 1 3 3 3"/><path d="M16 4c2 0 3 1 3 3v2c0 1.500 1 3 2 3-1 0-2 1.500-2 3v2c0 2-1 3-3 3"/></svg>';

export function blockJsonTick() {
    const paste = document.querySelectorAll('button[title="Paste JSON"]');
    if (FEATURES.blockJson === false) { document.querySelectorAll('[data-gk-bj]').forEach((n) => n.remove()); return; }
    paste.forEach((pb) => {
      const bar = pb.parentElement;
      if (!bar || bar.querySelector('[data-gk-bj]')) return;
      if (!findV2(pb) && !findClassic(pb)) return;
      const nb = pb.cloneNode(false);
      nb.removeAttribute('title');
      nb.setAttribute('title', 'Copy or import the message in the shape the block stores (ghostKit)');
      nb.setAttribute('data-gk-bj', '');
      nb.setAttribute('type', 'button');
      nb.innerHTML = `${BJ_ICON}<span class="hidden lg:inline">Block JSON</span>`;
      nb.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); bjOpen(pb); });
      const after = pb.nextElementSibling || pb;
      after.after(nb);
    });
  }
