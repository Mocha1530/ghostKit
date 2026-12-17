import { currentFiber, fiberOf } from '../core/react.js';

  // The part editor only has a name and a kind. Several kinds need more to save (the options of Choices / Triggers / One
  // choice, the list a card part picks from, the platform of Streamer or channel) and every kind has optional settings
  // (a "when" condition, limits, a starting value). This adds a small settings box under each part and writes through
  // the editor's own set() so the dashboard's Save sends them.
export const PX = { open: new Set() };

export const PX_CHANNEL_KINDS = [['text', 'Text'], ['announcement', 'Announcement'], ['voice', 'Voice'], ['stage', 'Stage'], ['forum', 'Forum'], ['media', 'Media'], ['category', 'Category']];

export const PX_MAX = { roles: 10, channels: 25, members: 10, reactions: 20, choices: 25, triggers: 50, lines: 4000, text: 1000 };

export const PX_MAX_LABEL = { roles: 'Most roles', channels: 'Most channels', members: 'Most members', reactions: 'Most reactions', choices: 'Most choices', triggers: 'Most triggers', lines: 'Longest (characters)', text: 'Longest (characters)' };

export const PX_OPTION_KINDS = ['choice', 'choices', 'triggers', 'select'];

export const PX_DEFAULT_KINDS = ['text', 'lines', 'number', 'duration', 'time', 'toggle', 'choice', 'choices'];

export function slugId(t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'option'; }

  // One option per line: "id: Label", or just "Label" and the id is made from it.
export function parseOptions(text, old) {
    const out = [], used = new Set();
    for (const raw of String(text || '').split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || out.length >= 25) continue;
      const m = line.match(/^([a-z0-9_-]{1,24})\s*:\s*(.+)$/);
      let id = m ? m[1] : '', label = (m ? m[2] : line).replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!label) continue;
      if (!id) { const same = (old || []).find((o) => o && o.label === label && !used.has(o.id)); id = same ? same.id : slugId(label); }
      let base = id, n = 2;
      while (used.has(id)) id = `${base.slice(0, 21)}_${n++}`;
      used.add(id);
      out.push({ id, label });
    }
    return out;
  }

export const optionsText = (opts) => (opts || []).map((o) => `${o.id}: ${o.label}`).join('\n');

  // The group field's editor: its props hold the field (with its parts) and set().
export function partsCtx(from) {
    let f = fiberOf(from);
    for (let i = 0; f && i < 400; i++, f = f.return) {
      if (typeof f.type !== 'function') continue;
      const p = currentFiber(f).memoizedProps;
      if (p && typeof p.set === 'function' && p.f && p.f.element === 'group' && Array.isArray(p.f.parts)) return { parts: p.f.parts, set: p.set, field: p.f };
    }
    return null;
  }

  // Other list fields of the module (for the "one of another list" part), if the editor's state can be reached.
export const MLC = { at: 0, v: null };

export function moduleLists(from) {
    if (MLC.v && performance.now() - MLC.at < 3000) return MLC.v;
    const found = [];
    let f = fiberOf(from);
    for (let i = 0; f && i < 600 && !found.length; i++, f = f.return) {
      if (typeof f.type !== 'function') continue;
      let h = currentFiber(f).memoizedState;
      for (let n = 0; h && n < 60; n++, h = h.next) {
        const st = h.queue && 'lastRenderedState' in h.queue ? h.queue.lastRenderedState : h.memoizedState;
        if (st && typeof st === 'object' && Array.isArray(st.sections)) {
          st.sections.forEach((s) => (s && Array.isArray(s.fields) ? s.fields : []).forEach((fl) => { if (fl && fl.element === 'group' && typeof fl.id === 'string') found.push({ id: fl.id, label: fl.label || fl.id, parts: fl.parts || [] }); }));
          break;
        }
      }
    }
    MLC.at = performance.now(); MLC.v = found;
    return found;
  }

export function pxCommit(row, a, patch) {
    const ctx = partsCtx(row);
    if (!ctx || !ctx.parts[a]) return;
    const next = { ...ctx.parts[a] };
    for (const k of Object.keys(patch)) {
      const v = patch[k];
      if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || v === false) delete next[k]; else next[k] = v;
    }
    ctx.set({ parts: ctx.parts.map((p, i) => (i === a ? next : p)) });
  }

export const numOr = (v, int) => { const s = String(v).trim(); if (s === '') return undefined; const n = Number(s); return Number.isFinite(n) && (!int || Number.isInteger(n)) ? n : undefined; };

export function pxEl(tag, attrs, kids) {
    const e = document.createElement(tag);
    Object.keys(attrs || {}).forEach((k) => {
      if (k === 'style') e.style.cssText = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach((c) => c && e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
    return e;
  }

  // ---- look ----
export const PX_CSS = `
.gk-box{margin-top:8px;border-radius:12px;background:#17181b;border:1px solid #2b2d31;overflow:hidden;font-size:12px;color:#dbdee1}
.gk-box *{box-sizing:border-box}
.gk-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;background:#1e1f22;border-bottom:1px solid #2b2d31}
.gk-title{display:flex;align-items:center;gap:8px;font-weight:700;color:#fff;font-size:12px}
.gk-kind{border-radius:999px;background:#5865f226;color:#c9cdfb;padding:2px 9px;font-size:11px;font-weight:600}
.gk-state{font-size:11px;font-weight:600;border-radius:999px;padding:2px 9px}
.gk-state.bad{background:#ed424526;color:#ff8a8c}
.gk-state.ok{background:#23a55a26;color:#6fdc9a}
.gk-sec{padding:12px;display:flex;flex-direction:column;gap:9px}
.gk-sec+.gk-sec{border-top:1px solid #26282c}
.gk-h{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#949ba4}
.gk-hint{font-size:11px;line-height:1.45;color:#80848e;margin:0}
.gk-warn{font-size:11px;line-height:1.45;color:#ff8a8c;margin:0}
.gk-cols,.gk-orow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr) auto;gap:8px;align-items:center}
.gk-cols{font-size:11px;font-weight:600;color:#949ba4;padding:0 2px}
.gk-orow .gk-key{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.gk-acts{display:flex;gap:2px}
.gk-ib{all:unset;box-sizing:border-box;width:28px;height:28px;border-radius:8px;display:grid;place-items:center;color:#b5bac1;cursor:pointer;transition:background .12s,color .12s}
.gk-ib:hover{background:#2b2d31;color:#fff}
.gk-ib.del:hover{background:#ed424526;color:#ff8a8c}
.gk-ib[disabled]{opacity:.3;cursor:default;pointer-events:none}
.gk-ib svg,.gk-add svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.gk-add{all:unset;box-sizing:border-box;align-self:flex-start;display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 14px;border-radius:9px;background:#2b2d31;color:#fff;font-size:12px;font-weight:700;cursor:pointer;transition:background .12s}
.gk-add:hover{background:#3a3d43}
.gk-add[disabled]{opacity:.4;cursor:default}
.gk-bad{border-color:#ed4245 !important}
.gk-pills{display:flex;flex-wrap:wrap;gap:6px}
.gk-pill{all:unset;box-sizing:border-box;cursor:pointer;border-radius:999px;padding:5px 12px;font-size:12px;line-height:1.2;border:1px solid #3f4147;background:#222428;color:#b5bac1;transition:background .12s,border-color .12s,color .12s}
.gk-pill:hover{border-color:#5a5d66;color:#fff}
.gk-pill.on{background:#5865f2;border-color:#5865f2;color:#fff;font-weight:600}
.gk-seg{display:inline-flex;align-self:flex-start;padding:3px;border-radius:10px;background:#111214;gap:2px}
.gk-seg button{all:unset;box-sizing:border-box;cursor:pointer;padding:5px 14px;border-radius:8px;font-size:12px;color:#b5bac1;transition:background .12s,color .12s}
.gk-seg button:hover{color:#fff}
.gk-seg button.on{background:#5865f2;color:#fff;font-weight:600}
.gk-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.gk-f{display:flex;flex-direction:column;gap:5px;min-width:0}
.gk-f>span{font-size:11px;font-weight:600;color:#949ba4}
.gk-sum{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:10px 12px;cursor:pointer;color:#b5bac1;font-size:12px;font-weight:600;list-style:none;width:100%}
.gk-sum::-webkit-details-marker{display:none}
.gk-sum:hover{color:#fff;background:#1c1d20}
.gk-sum svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .15s}
details[open]>.gk-sum svg{transform:rotate(90deg)}
.gk-count{margin-left:auto;border-radius:999px;background:#5865f2;color:#fff;font-size:10px;font-weight:700;padding:1px 7px}
.gk-when{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.gk-when>.gk-lead{font-size:12px;color:#b5bac1}
`;

export const PX_ICON = {
    trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12l7 7 7-7"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  };

export function pxStyle() {
    if (document.getElementById('gk-part-css')) return;
    const st = document.createElement('style'); st.id = 'gk-part-css'; st.textContent = PX_CSS; document.head.appendChild(st);
  }

export const pxIcon = (name) => { const s = document.createElement('span'); s.style.display = 'contents'; s.innerHTML = PX_ICON[name]; return s; };

export const KIND_NAMES = { text: 'Words', number: 'Number', toggle: 'On or off', channel: 'Channel', role: 'Role', picture: 'Picture', roles: 'Roles', lines: 'Lines', amounts: 'Amounts', channels: 'Channels', reactions: 'Reactions', members: 'Members', choice: 'One choice', choices: 'Choices', duration: 'A wait', time: 'Time of day', datetime: 'Date and time', triggers: 'Triggers', message: 'Message', card: 'One of another list', select: 'One choice (list)', social_channel: 'Streamer or channel' };

PX.draft = new Map();

export const cleanId = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);

  // Key / Label rows for the options of a choice-like part. Half-filled rows live in a draft and are saved once complete.
export function pxOptions(row, a, part, cls, refresh) {
    const cur = (part.options || []).map((o) => ({ id: o.id, label: o.label }));
    let rows = PX.draft.get(part.key);
    const complete = (r) => r.id && r.label;
    if (!rows || JSON.stringify(rows.filter(complete)) !== JSON.stringify(cur)) { rows = cur.length ? cur : [{ id: '', label: '' }]; PX.draft.set(part.key, rows); }
    const save = () => pxCommit(row, a, { options: rows.filter(complete).map((r) => ({ id: r.id, label: r.label })) });
    const dupe = (i) => rows.some((r, j) => j !== i && r.id && r.id === rows[i].id);
    const wrap = pxEl('div', { style: 'display:flex;flex-direction:column;gap:7px;' });
    const warn = pxEl('p', { class: 'gk-warn', style: 'display:none;', text: 'Two options share a key. Keys have to be different.' });
    // flag half-filled and repeated keys in place, so the field you tab into keeps focus
    const mark = () => {
      let dup = false;
      rows.forEach((r, i) => {
        const k = wrap.querySelector(`[data-gk-row="${i}:key"]`), l = wrap.querySelector(`[data-gk-row="${i}:label"]`);
        const d = dupe(i); dup = dup || d;
        if (k) k.classList.toggle('gk-bad', d || !!(r.label && !r.id));
        if (l) l.classList.toggle('gk-bad', !!(r.id && !r.label));
      });
      warn.style.display = dup ? '' : 'none';
    };
    wrap.appendChild(pxEl('div', { class: 'gk-cols' }, [pxEl('span', { text: 'Key' }), pxEl('span', { text: 'Label' }), pxEl('span', { style: 'width:86px;' })]));
    rows.forEach((r, i) => {
      const key = pxEl('input', { type: 'text', class: `${cls} gk-key${(r.label && !r.id) || dupe(i) ? ' gk-bad' : ''}`, value: r.id, placeholder: r.label ? slugId(r.label) : 'key', maxlength: '24', spellcheck: 'false', style: 'width:100%;', 'data-gk-row': `${i}:key`,
        onchange: (e) => { r.id = cleanId(e.target.value) || (r.label ? slugId(r.label) : ''); e.target.value = r.id; save(); mark(); } });
      const label = pxEl('input', { type: 'text', class: `${cls}${r.id && !r.label ? ' gk-bad' : ''}`, value: r.label, placeholder: 'Label', maxlength: '60', style: 'width:100%;', 'data-gk-row': `${i}:label`,
        onchange: (e) => { r.label = e.target.value.replace(/\s+/g, ' ').trim().slice(0, 60); if (!r.id && r.label) { let id = slugId(r.label), n = 2; while (rows.some((o, j) => j !== i && o.id === id)) id = `${slugId(r.label).slice(0, 21)}_${n++}`; r.id = id; const ki = wrap.querySelector(`[data-gk-row="${i}:key"]`); if (ki) ki.value = id; } e.target.value = r.label; save(); mark(); } });
      const btn = (icon, title, fn, extra, dis) => { const b = pxEl('button', { type: 'button', class: `gk-ib${extra ? ` ${extra}` : ''}`, title, 'aria-label': title, ...(dis ? { disabled: '' } : {}), onclick: (e) => { e.preventDefault(); e.stopPropagation(); fn(); } }); b.appendChild(pxIcon(icon)); return b; };
      const move = (d) => { const j = i + d; [rows[i], rows[j]] = [rows[j], rows[i]]; save(); refresh(); };
      wrap.appendChild(pxEl('div', { class: 'gk-orow' }, [key, label, pxEl('div', { class: 'gk-acts' }, [
        btn('up', 'Move up', () => move(-1), '', i === 0), btn('down', 'Move down', () => move(1), '', i === rows.length - 1),
        btn('trash', 'Remove', () => { rows.splice(i, 1); if (!rows.length) rows.push({ id: '', label: '' }); save(); refresh(); }, 'del')])]));
    });
    const add = pxEl('button', { type: 'button', class: 'gk-add', ...(rows.length >= 25 ? { disabled: '' } : {}), onclick: (e) => { e.preventDefault(); e.stopPropagation(); rows.push({ id: '', label: '' }); refresh(`${rows.length - 1}:key`); } });
    add.appendChild(pxIcon('plus')); add.appendChild(document.createTextNode(rows.length >= 25 ? 'That is 25, the most' : 'Another option'));
    wrap.appendChild(add);
    wrap.appendChild(warn); mark();
    return wrap;
  }

export function pxBuild(row, a, part, parts, cls, refresh) {
    const kind = part.kind;
    const f = (label, control, hint) => pxEl('label', { class: 'gk-f' }, [pxEl('span', { text: label }), control, hint ? pxEl('p', { class: 'gk-hint', text: hint }) : null]);
    const input = (value, on, ph, extra) => pxEl('input', { type: 'text', class: cls, value: value === undefined ? '' : String(value), placeholder: ph || '', style: 'width:100%;', onchange: (e) => on(e.target.value), ...(extra || {}) });
    const select = (value, opts, on, bad) => {
      const s = pxEl('select', { class: `${cls}${bad ? ' gk-bad' : ''}`, style: 'width:100%;', onchange: (e) => on(e.target.value) }, opts.map(([v, t]) => pxEl('option', { value: v, text: t })));
      s.value = value === undefined ? '' : String(value);
      return s;
    };
    // pills: multi (any number on) or single (one on, click again to clear)
    const pills = (items, selected, on, single) => {
      const wrap = pxEl('div', { class: 'gk-pills' });
      const paint = () => [...wrap.children].forEach((b) => b.classList.toggle('on', selected.includes(b.getAttribute('data-v'))));
      items.forEach(([v, t]) => wrap.appendChild(pxEl('button', { type: 'button', class: 'gk-pill', 'data-v': v, text: t, onclick: (e) => {
        e.preventDefault(); e.stopPropagation();
        const was = selected.includes(v);
        selected = single ? (was ? [] : [v]) : (was ? selected.filter((x) => x !== v) : selected.concat(v));
        paint(); on(v, !was, selected.slice());
      } })));
      paint();
      return wrap;
    };
    const seg = (items, value, on) => {
      const wrap = pxEl('div', { class: 'gk-seg' });
      items.forEach(([v, t]) => wrap.appendChild(pxEl('button', { type: 'button', class: v === value ? 'on' : '', text: t, onclick: (e) => { e.preventDefault(); e.stopPropagation(); [...wrap.children].forEach((b) => b.classList.toggle('on', b === e.currentTarget)); on(v); } })));
      return wrap;
    };
    const sec = (title, kids, hint) => pxEl('div', { class: 'gk-sec' }, [title ? pxEl('div', { class: 'gk-h', text: title }) : null, hint ? pxEl('p', { class: 'gk-hint', text: hint }) : null, ...kids]);
    const need = [], more = [];
    let missing = '';
    // ---- needed to save ----
    if (PX_OPTION_KINDS.includes(kind)) {
      if (!(part.options || []).length) missing = 'Needs an option';
      need.push(sec('Options', [pxOptions(row, a, part, cls, refresh)], 'The key is what gets stored (a to z, 0 to 9, _ and -, up to 24), the label is what people see. Keep a key once servers have picked it.'));
    }
    if (kind === 'card') {
      if (!part.field) missing = 'Needs a list';
      const lists = moduleLists(row);
      const picked = lists.find((l) => l.id === part.field);
      const dl = lists.length ? pxEl('datalist', { id: `gk-lists-${a}` }, lists.map((l) => pxEl('option', { value: l.id, label: l.label }))) : null;
      need.push(sec('Pick from', [f('List (its field id)', input(part.field, (v) => pxCommit(row, a, { field: cleanId(v) }), 'a-z, 0-9, _ and -', { list: dl ? `gk-lists-${a}` : null, class: `${cls}${part.field ? '' : ' gk-bad'}` }), 'The id of another list (group) field in this module.'), dl]));
      const dl2 = picked && picked.parts.length ? pxEl('datalist', { id: `gk-show-${a}` }, picked.parts.map((p) => pxEl('option', { value: p.key, label: p.label }))) : null;
      more.push(sec('', [f('Part to show (its key)', input(part.show, (v) => pxCommit(row, a, { show: v.trim() }), 'optional', { list: dl2 ? `gk-show-${a}` : null }), 'Which part of that list names each card.'), dl2]));
    }
    if (kind === 'social_channel') {
      if (!part.platform) missing = 'Pick a platform';
      need.push(sec('Platform', [seg([['twitch', 'Twitch'], ['youtube', 'YouTube']], part.platform || '', (v) => pxCommit(row, a, { platform: v }))], 'Only one Streamer or channel part is allowed per group.'));
    }
    // ---- optional ----
    if (kind === 'channel' || kind === 'channels') more.push(sec('Channel types', [pills(PX_CHANNEL_KINDS, part.kinds || [], (v, on, sel) => pxCommit(row, a, { kinds: PX_CHANNEL_KINDS.map((c) => c[0]).filter((c) => sel.includes(c)) }))], 'None picked means any channel.'));
    if (kind === 'roles') more.push(sec('Pings', [pills([['p', 'Ping the roles']], part.pings ? ['p'] : [], (v, on) => pxCommit(row, a, { pings: on }))]));
    if (kind === 'number' || kind === 'duration') {
      const unit = kind === 'duration' ? ' (seconds)' : '';
      const kids = [pxEl('div', { class: 'gk-grid' }, [
        f(`Smallest${unit}`, input(part.min, (v) => pxCommit(row, a, { min: numOr(v, kind === 'duration') }), 'no limit')),
        f(`Largest${unit}`, input(part.max, (v) => pxCommit(row, a, { max: numOr(v, kind === 'duration') }), 'no limit'))])];
      if (kind === 'number') kids.push(pills([['f', 'Fill the next free number']], part.fill ? ['f'] : [], (v, on) => pxCommit(row, a, { fill: on ? 'next_free' : undefined })), pxEl('p', { class: 'gk-hint', text: 'Needs whole smallest and largest numbers, at most 1000 apart.' }));
      more.push(sec('Limits', kids));
    }
    if (PX_MAX[kind]) more.push(sec('Limit', [f(PX_MAX_LABEL[kind], input(part.max, (v) => pxCommit(row, a, { max: numOr(v, true) }), `up to ${PX_MAX[kind]}`))]));
    if (PX_DEFAULT_KINDS.includes(kind)) {
      const optsPairs = (part.options || []).map((o) => [o.id, o.label]);
      let ctl, hint;
      if (kind === 'toggle') ctl = seg([['', 'Not set'], ['true', 'On'], ['false', 'Off']], part.default || '', (v) => pxCommit(row, a, { default: v }));
      else if (kind === 'choice') ctl = optsPairs.length ? pills(optsPairs, part.default ? [part.default] : [], (v, on) => pxCommit(row, a, { default: on ? v : undefined }), true) : pxEl('p', { class: 'gk-hint', text: 'Add options first.' });
      else if (kind === 'choices') {
        const order = optsPairs.map((p) => p[0]);
        ctl = optsPairs.length ? pills(optsPairs, String(part.default || '').split(',').filter(Boolean), (v, on, sel) => pxCommit(row, a, { default: order.filter((id) => sel.includes(id)).join(',') })) : pxEl('p', { class: 'gk-hint', text: 'Add options first.' });
      } else if (kind === 'lines') {
        ctl = pxEl('textarea', { class: cls, rows: '3', spellcheck: 'false', style: 'width:100%;height:auto;min-height:72px;padding:6px 8px;resize:vertical;font-size:13px;line-height:1.5;', placeholder: 'one per line', onchange: (e) => pxCommit(row, a, { default: e.target.value.replace(/\r/g, '').replace(/\n+$/g, '') }) });
        ctl.value = part.default || '';
      } else { ctl = input(part.default, (v) => pxCommit(row, a, { default: v.trim() === '' ? undefined : v }), kind === 'time' ? '09:00' : kind === 'number' || kind === 'duration' ? 'a number' : 'empty'); if (kind === 'time') hint = 'Hours and minutes, 24-hour, like 18:30.'; }
      more.push(sec('Starts as', [ctl, hint ? pxEl('p', { class: 'gk-hint', text: hint }) : null]));
    }
    // when: show this part only when a toggle / choice part has one of these values
    const sources = parts.map((p, i) => [p, i]).filter(([p, i]) => i !== a && ['toggle', 'choice', 'choices'].includes(p.kind) && p.key);
    if (sources.length || part.when) {
      const w = Array.isArray(part.when) ? part.when : null;
      const src = w && parts.find((p) => p.key === w[0]);
      const sel = select(w ? w[0] : '', [['', 'Always'], ...sources.map(([p]) => [p.key, p.label || p.key])], (v) => {
        if (!v) { pxCommit(row, a, { when: undefined }); return; }
        const sp = parts.find((p) => p.key === v);
        const first = sp.kind === 'toggle' ? 'true' : ((sp.options || [])[0] || {}).id;
        if (first) pxCommit(row, a, { when: [v, [first]] });
      });
      sel.style.width = 'auto'; sel.style.minWidth = '160px';
      const kids = [pxEl('div', { class: 'gk-when' }, [pxEl('span', { class: 'gk-lead', text: 'Show this part' }), sel])];
      if (w && src) {
        const items = src.kind === 'toggle' ? [['true', 'On'], ['false', 'Off']] : (src.options || []).map((o) => [o.id, o.label]);
        kids.push(pxEl('div', { class: 'gk-when' }, [pxEl('span', { class: 'gk-lead', text: 'when it is' }), pills(items, w[1] || [], (v, on, selected) => {
          const next = items.map((p) => p[0]).filter((id) => selected.includes(id));
          if (next.length) pxCommit(row, a, { when: [w[0], next] }); else refresh();
        })]));
      }
      kids.push(pxEl('p', { class: 'gk-hint', text: sources.length ? 'A part can only depend on an on/off or choice part in this same group.' : 'Add an on/off or choice part to this group to use this.' }));
      more.push(sec('Condition', kids));
    }

    const box = pxEl('div', { class: 'gk-box' });
    const active = ['default', 'min', 'max', 'when', 'kinds', 'pings', 'fill', 'show'].filter((k) => part[k] !== undefined && part[k] !== '' && !(Array.isArray(part[k]) && !part[k].length)).length;
    const folded = (label) => {
      const sum = pxEl('summary', { class: 'gk-sum' }, [pxIcon('chev'), pxEl('span', { text: label }), !need.length ? pxEl('span', { class: 'gk-kind', text: KIND_NAMES[kind] || kind }) : null, active ? pxEl('span', { class: 'gk-count', text: `${active} set` }) : null]);
      return pxEl('details', { ...(PX.open.has(part.key) ? { open: '' } : {}), ontoggle: (e) => { if (e.target.open) PX.open.add(part.key); else PX.open.delete(part.key); } }, [sum, pxEl('div', {}, more)]);
    };
    if (need.length) {
      box.appendChild(pxEl('div', { class: 'gk-top' }, [
        pxEl('div', { class: 'gk-title' }, [pxEl('span', { text: 'Settings' }), pxEl('span', { class: 'gk-kind', text: KIND_NAMES[kind] || kind })]),
        missing ? pxEl('span', { class: 'gk-state bad', text: missing }) : pxEl('span', { class: 'gk-state ok', text: 'Ready' })]));
      need.forEach((n) => box.appendChild(n));
      if (more.length) box.appendChild(folded('More settings'));
    } else if (more.length) box.appendChild(folded('Settings'));
    else return pxEl('div', { style: 'display:none;' });
    return box;
  }

  // What a part's panel depends on: the part itself and the on/off / choice parts that its condition can point at.
export function pxSig(parts, a) {
    let out = JSON.stringify(parts[a]);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (i !== a && (p.kind === 'toggle' || p.kind === 'choice' || p.kind === 'choices')) out += `|${p.key}\u0001${p.kind}\u0001${p.label}\u0001${(p.options || []).map((o) => o.id + o.label).join(',')}`;
    }
    return out;
  }

  // Panels are rebuilt a few at a time (about PXC.budget ms per pass, open ones first) so a change that touches many parts,
  // like renaming a choice that every condition lists, doesn't freeze a slow device. The rest follow on a short timer.
export const PXC = { parts: null, n: -1, cls: '', budget: 10, timer: 0, wrap: (fn) => fn() };

export function partsTick(fromTimer) {
    const first = document.getElementById('mm-part-name-0');
    if (!first) { PXC.parts = null; return; }
    if (PXC.timer && !fromTimer) return; // the rest of an earlier rebuild is already scheduled
    const inputs = document.querySelectorAll('input[id^="mm-part-name-"]');
    const row0 = first.parentElement && first.parentElement.parentElement;
    const ctx = row0 && partsCtx(row0);
    if (!ctx) return;
    const parts = ctx.parts;
    // nothing changed since the last pass and every part still has its panel: nothing to do
    if (parts === PXC.parts && inputs.length === PXC.n && document.querySelectorAll('[data-gk-part]').length === inputs.length) return;
    pxStyle();
    const cls = first.className.replace(/(^|\s)flex-1(?=\s|$)/g, ' ').replace(/(^|\s)!border-\[#ed4245\]\/70(?=\s|$)/g, ' ').replace(/(^|\s)min-w-0(?=\s|$)/g, ' ').replace(/h-\[32px\]/g, 'h-[34px]');
    const ae = document.activeElement;
    let skipped = false;
    const stale = [];
    inputs.forEach((inp) => {
      const a = Number(inp.id.slice('mm-part-name-'.length));
      const row = inp.parentElement && inp.parentElement.parentElement;
      const part = parts[a];
      if (!row || !part) return;
      const panel = row.querySelector(':scope > [data-gk-part]');
      const sig = pxSig(parts, a);
      if (panel && panel.getAttribute('data-gk-sig') === sig) return;
      if (panel && ae && panel.contains(ae) && (ae.tagName === 'TEXTAREA' || (ae.tagName === 'INPUT' && ae.type === 'text'))) { skipped = true; return; }
      stale.push({ a, row, part, panel, sig });
    });
    // panels with something open are the ones being looked at: first
    if (stale.length > 1) stale.sort((x, y) => (PX.open.has(y.part.key) ? 1 : 0) - (PX.open.has(x.part.key) ? 1 : 0));
    const t0 = performance.now();
    let done = 0;
    for (const w of stale) {
      if (done > 0 && performance.now() - t0 > PXC.budget) break;
      const { a, row, part, panel, sig } = w;
      const refresh = (focus) => {
        const c = partsCtx(row);
        const p = c && c.parts[a];
        if (!p) return;
        const old = row.querySelector(':scope > [data-gk-part]');
        const nx = pxBuild(row, a, p, c.parts, cls, refresh);
        nx.setAttribute('data-gk-part', '');
        nx.setAttribute('data-gk-sig', pxSig(c.parts, a));
        if (old) old.replaceWith(nx); else row.appendChild(nx);
        if (typeof focus === 'string') { const t = nx.querySelector(`[data-gk-row="${focus}"]`); if (t) t.focus(); }
      };
      const next = pxBuild(row, a, part, parts, cls, refresh);
      next.setAttribute('data-gk-part', '');
      next.setAttribute('data-gk-sig', sig);
      if (panel) panel.replaceWith(next); else row.appendChild(next);
      done++;
    }
    const deferred = done < stale.length;
    // a skipped (focused) panel is revisited on the next pass
    PXC.parts = skipped || deferred ? null : parts; PXC.n = inputs.length;
    if (deferred && !PXC.timer) PXC.timer = setTimeout(() => { PXC.timer = 0; try { PXC.wrap(() => partsTick(true)); } catch (err) { console.warn('[ghostKit] part settings', err); } }, 20);
  }

  // ---- group settings (experimental) ----
  // The built-in modules' group fields accept more than the Module Maker offers: noun (what a row is called),
  // unique_part (one part that must differ between rows) and id_key (a part that names the row). The Module
  // Maker already has controls for the row limits and full width, so those are not repeated here.
export const GX = { sig: '' };
export const GX_NOUN = /^[a-z][a-z ]{0,22}[a-z]$|^[a-z]$/;
export const GX_UNIQUE_KINDS = ['text', 'number', 'channel', 'role', 'select'];

export function groupBuild(row, ctx, cls) {
    const field = ctx.field;
    const parts = ctx.parts;
    const set = (patch) => {
      const c = partsCtx(row);
      if (!c) return;
      const clean = {};
      Object.keys(patch).forEach((k) => { clean[k] = patch[k]; });
      c.set(clean);
    };
    const noun = Array.isArray(field.noun) ? field.noun : ['', ''];
    const nounInput = (i, label, ph) => pxEl('label', { class: 'gk-f' }, [pxEl('span', { text: label }), pxEl('input', { type: 'text', class: cls, 'data-gk-noun': String(i), value: noun[i] || '', placeholder: ph, maxlength: '24', style: 'width:100%;', onchange: (e) => {
      const read = (j) => {
        const el = e.target.closest('[data-gk-group]').querySelector(`[data-gk-noun="${j}"]`);
        return el ? el.value.toLowerCase().replace(/\s+/g, ' ').trim() : '';
      };
      const n = [read(0), read(1)];
      e.target.classList.remove('gk-bad');
      if (!n[0] && !n[1]) { set({ noun: undefined }); return; }
      if (GX_NOUN.test(n[0]) && GX_NOUN.test(n[1])) set({ noun: n });
      else if (!n[0] || !n[1]) return;
      else e.target.classList.add('gk-bad');
    } })]);
    const sel = (label, key, kinds, hint) => {
      const opts = [['', 'None']].concat(parts.filter((q) => q.key && kinds.includes(q.kind)).map((q) => [q.key, q.label || q.key]));
      const s2 = pxEl('select', { class: cls, style: 'width:100%;', onchange: (e) => set({ [key]: e.target.value || undefined }) }, opts.map(([v, t]) => pxEl('option', { value: v, text: t })));
      s2.value = field[key] || '';
      return pxEl('label', { class: 'gk-f' }, [pxEl('span', { text: label }), s2, hint ? pxEl('p', { class: 'gk-hint', text: hint }) : null]);
    };
    return pxEl('div', { class: 'gk-box', style: 'margin-top:12px;' }, [
      pxEl('div', { class: 'gk-top' }, [pxEl('div', { class: 'gk-title' }, ['Rows ', pxEl('span', { class: 'gk-kind', text: 'ghostKit, experimental' })])]),
      pxEl('div', { class: 'gk-sec' }, [
        pxEl('div', { class: 'gk-h', text: 'What a row is called' }),
        pxEl('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;' }, [nounInput(0, 'One', 'like reward'), nounInput(1, 'Many', 'like rewards')]),
        pxEl('p', { class: 'gk-hint', text: 'Lower case letters and spaces only, up to 24. Used in "Add a ..." and the row count.' }),
      ]),
      pxEl('div', { class: 'gk-sec' }, [
        pxEl('div', { class: 'gk-h', text: 'Parts that identify a row' }),
        sel('No two rows can share', 'unique_part', GX_UNIQUE_KINDS, 'Words, number, channel, role or one choice (list) parts.'),
        sel('Name a row by', 'id_key', ['text', 'number', 'channel', 'role', 'select', 'choice'], 'Another part, shown to name the row.'),
      ]),
    ]);
  }

export function groupTick() {
    const first = document.getElementById('mm-part-name-0');
    if (!first) { GX.sig = ''; return; }
    const row0 = first.parentElement && first.parentElement.parentElement;
    const ctx = row0 && partsCtx(row0);
    const host = row0 && row0.parentElement;
    if (!ctx || !host) return;
    const f = ctx.field;
    const sig = JSON.stringify([f.noun, f.unique_part, f.id_key, ctx.parts.map((q) => `${q.key}|${q.kind}|${q.label}`)]);
    const old = host.parentElement && host.parentElement.querySelector(':scope > [data-gk-group]');
    if (old && GX.sig === sig) return;
    const ae = document.activeElement;
    if (old && ae && old.contains(ae) && ae.tagName === 'INPUT') return;
    pxStyle();
    const cls = first.className.replace(/(^|\s)flex-1(?=\s|$)/g, ' ').replace(/(^|\s)!border-\[#ed4245\]\/70(?=\s|$)/g, ' ').replace(/(^|\s)min-w-0(?=\s|$)/g, ' ').replace(/h-\[32px\]/g, 'h-[34px]');
    const box = groupBuild(row0, ctx, cls);
    box.setAttribute('data-gk-group', '');
    GX.sig = sig;
    if (old) old.replaceWith(box); else host.after(box);
  }
