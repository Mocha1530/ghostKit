import { findBuilder, isNode, markEl, selectedNode, usable } from '../core/react.js';
import { FEATURES } from '../core/config.js';
import { dash, loadDash, makeField } from '../core/dashField.js';
import { propsUp } from '../moduleMaker/fieldTools.js';
import { pxEl } from '../moduleMaker/partSettings.js';

  // API request block, Request Body > Raw: a "Form" view for multipart/form-data, like curl -F name=value.
  // The dashboard has no multipart body, so this writes the raw text a multipart request is made of and sets the Content-Type
  // header (with the boundary). The block stores it as an ordinary raw text body (contentType text/plain), and the form rows
  // are read back from that text, so nothing extra has to survive a save. Plain text only: no files.

export const FORM_ATTR = 'data-gk-form';
const CRLF = '\r\n';

export const isMulti = (v) => /^\s*multipart\/form-data\b/i.test(String(v || ''));
export const boundaryOf = (v) => { const m = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(String(v || '')); return m ? (m[1] || m[2]) : ''; };
export const newBoundary = () => `----ghostKit${Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;

const cleanType = (t) => String(t || '').replace(/[\r\n]/g, ' ').trim();
export const TYPES = ['application/json', 'text/plain', 'application/xml', 'text/html', 'text/csv', 'application/x-www-form-urlencoded', 'application/javascript'];
const cleanName = (n) => String(n).replace(/[\r\n]/g, ' ').replace(/"/g, '%22');

export function buildForm(rows, boundary) {
    const parts = rows.filter((r) => String(r.name).trim() !== '');
    if (!parts.length) return '';
    return parts.map((r) => `--${boundary}${CRLF}Content-Disposition: form-data; name="${cleanName(r.name.trim())}"${CRLF}${cleanType(r.type) ? `Content-Type: ${cleanType(r.type)}${CRLF}` : ''}${CRLF}${String(r.value).replace(/\r?\n/g, CRLF)}${CRLF}`).join('') + `--${boundary}--${CRLF}`;
  }

  // Rows of a plain text multipart body, or null when it holds anything else (files, other headers, no closing line).
export function parseForm(raw, boundary) {
    const text = String(raw || '');
    if (!text.trim()) return [];
    if (!boundary) return null;
    const lines = text.split(/\r?\n/);
    const rows = [];
    let i = 0;
    const open = `--${boundary}`, close = `--${boundary}--`;
    while (i < lines.length && lines[i] === '') i++;
    if (lines[i] !== open) return null;
    for (;;) {
      if (lines[i] !== open) return null;
      const head = /^Content-Disposition:\s*form-data;\s*name="([^"]*)"\s*$/i.exec(lines[i + 1] || '');
      if (!head) return null;
      let type = '', k = i + 2;
      const ty = /^Content-Type:\s*([^;\s][^\r\n]*)$/i.exec(lines[k] || '');
      if (ty) { type = ty[1].trim(); k++; }
      if (lines[k] !== '') return null;
      let j = k + 1;
      while (j < lines.length && lines[j] !== open && lines[j] !== close) j++;
      if (j >= lines.length) return null;
      rows.push({ name: head[1].replace(/%22/g, '"'), type, value: lines.slice(k + 1, j).join('\n') });
      if (lines[j] === close) { return lines.slice(j + 1).every((l) => l === '') ? rows : null; }
      i = j;
    }
  }

const FLAGS = new Map();   // block id -> 'form' | 'text' (what the person picked; otherwise the header decides)

const ctHeader = (ro) => (ro.headers || []).find((h) => String(h.key).toLowerCase() === 'content-type');
const withCT = (headers, value) => {
    const list = (headers || []).map((h) => ({ ...h }));
    const h = list.find((x) => String(x.key).toLowerCase() === 'content-type');
    if (h) h.value = value; else list.push({ key: 'Content-Type', value });
    return list;
  };

const live = (ta) => propsUp(ta, (p) => p.request_options && typeof p.updateData === 'function');
const keyOf = (props) => String(props.blockId == null ? 'x' : props.blockId);

function viewOf(props) {
    const ro = props.request_options || {};
    const ct = ctHeader(ro);
    const flag = FLAGS.get(keyOf(props));
    const multi = !!ct && isMulti(ct.value);
    const mode = flag || (multi ? 'form' : 'text');
    const rows = mode === 'form' ? (multi ? parseForm(ro.rawBody, boundaryOf(ct.value)) : (String(ro.rawBody || '').trim() ? [] : [])) : [];
    return { ro, ct, multi, mode, rows, odd: mode === 'form' && multi && rows === null, sig: `${mode}|${ct ? ct.value : ''}|${ro.rawBody || ''}|${dash.ver}` };
  }

function markSoon() {
    setTimeout(() => {
      try {
        const b = findBuilder();
        const node = b && selectedNode(b);
        if (!b || !usable(node)) return;
        const next = markEl(node, 'API form');
        if (next === node) return;
        b.setElements(b.elements.map((e) => (isNode(e) && e.id === node.id ? next : e)));
      } catch (err) { /* ignore */ }
    }, 150);
  }

// The classes of the API editor's own Key-Value rows, switch and Add button, so the Form view looks like the rest of it.
const UI = {
    seg: 'flex items-center bg-[#2A2A2A] rounded-md p-1',
    segBtn: 'px-3 py-1.5 text-sm font-medium rounded-md transition-colors',
    segOn: 'bg-[#EF4444] text-white on',
    segOff: 'text-[#9CA3AF] hover:text-white',
    card: 'bg-[#1E1E1E] rounded-lg p-4 relative',
    label: 'block text-[#E5E7EB] text-sm font-medium mb-2',
    input: 'w-full bg-[#2A2A2A] text-[#E5E7EB] border border-[#374151] rounded-md px-3 py-2 focus:outline-none focus:border-[#EF4444]',
    remove: 'absolute -right-1.5 -top-1.5 bg-[#EF4444] text-[#FFFFFF] p-1 rounded-full hover:bg-[#DC2626] transition-colors shadow-lg flex items-center justify-center w-5 h-5',
    add: 'bg-[#EF4444] text-[#FFFFFF] px-4 py-2 rounded-md hover:bg-[#DC2626] transition-colors font-medium shadow-lg',
  };
const TIMES = '<svg aria-hidden="true" class="w-2.5 h-2.5" viewBox="0 0 352 512" fill="currentColor"><path d="M242.7 256l100.1-100.1c12.3-12.3 12.3-32.2 0-44.5l-22.2-22.2c-12.3-12.3-32.2-12.3-44.5 0L176 189.3 75.9 89.2c-12.3-12.3-32.2-12.3-44.5 0L9.2 111.5c-12.3 12.3-12.3 32.2 0 44.5L109.3 256 9.2 356.1c-12.3 12.3-12.3 32.2 0 44.5l22.2 22.2c12.3 12.3 32.2 12.3 44.5 0L176 322.7l100.1 100.1c12.3 12.3 32.2 12.3 44.5 0l22.2-22.2c12.3-12.3 12.3-32.2 0-44.5L242.7 256z"></path></svg>';

export const FORM_CSS = `
[${FORM_ATTR}]{display:flex;flex-direction:column;gap:12px;margin-bottom:10px}
[${FORM_ATTR}] .gkf-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
[${FORM_ATTR}] .gkf-v{grid-column:1/-1;min-width:0}
[${FORM_ATTR}] .gkf-v textarea{background:#2A2A2A!important;border:1px solid #374151!important;color:#E5E7EB;min-height:84px;height:auto;resize:vertical;padding-top:8px}
[${FORM_ATTR}] .gkf-v textarea:focus{border-color:#EF4444!important}
`;

// The dashboard puts "Need help formatting JSON?", Validate JSON and its error under the raw box; none apply to a form.
function jsonExtras(wrap, hide) {
    for (let n = wrap.nextElementSibling; n; n = n.nextElementSibling) {
      if (hide && !n.hasAttribute('data-gk-hid')) { n.setAttribute('data-gk-hid', ''); n.style.display = 'none'; }
      else if (!hide && n.hasAttribute('data-gk-hid')) { n.removeAttribute('data-gk-hid'); n.style.display = ''; }
    }
  }

function dropFields(panel) {
    (panel._fields || []).forEach((f) => f.destroy());
    panel._fields = [];
  }

function build(ta, panel, view) {
    const rows = view.rows ? view.rows.map((r) => ({ ...r })) : [];
    dropFields(panel);
    panel.textContent = '';
    panel._sig = view.sig;
    const wrap = ta.parentElement;
    wrap.style.display = view.mode === 'form' && !view.odd ? 'none' : '';
    const pick = (mode) => {
      const l = live(ta); if (!l) return;
      FLAGS.set(keyOf(l.props), mode);
      tick();
    };
    const seg = (mode, text) => pxEl('button', { type: 'button', role: 'radio', class: `${UI.segBtn} ${view.mode === mode ? UI.segOn : UI.segOff}`, 'aria-checked': String(view.mode === mode), 'data-gkf-mode': mode, text, onclick: () => pick(mode) });
    panel.appendChild(pxEl('div', { class: UI.seg, role: 'radiogroup', 'aria-label': 'Body as', style: 'align-self:flex-start' }, [seg('text', 'Text'), seg('form', 'Form (multipart)')]));
    if (view.mode !== 'form') return;
    const noteCls = 'text-xs text-[#9CA3AF]';
    if (view.odd) {
      panel.appendChild(pxEl('p', { class: noteCls, text: 'This body is not a simple form (it may hold a file or extra headers), so it is shown as text.' }));
      return;
    }
    const l0 = live(ta);
    const body0 = l0 ? String(l0.props.request_options.rawBody || '').trim() : '';
    panel.appendChild(pxEl('p', { class: noteCls, text: `Sent as multipart/form-data, like curl -F name=value (or name=value;type=application/json). Text only, no files. ${!view.multi && body0 ? 'The text body is replaced as soon as you add a field.' : 'The Content-Type header is set for you.'}` }));
    const list = pxEl('div', { class: 'gkf-list', style: 'display:flex;flex-direction:column;gap:12px' });
    let boundary = view.ct && view.multi ? boundaryOf(view.ct.value) : '';
    const commit = () => {
      const l = live(ta); if (!l) return;
      if (!boundary) boundary = newBoundary();
      const ro = l.props.request_options;
      const raw = buildForm(rows, boundary);
      const ctv = `multipart/form-data; boundary=${boundary}`;
      panel._sig = `form|${ctv}|${raw}|${dash.ver}`;
      l.props.updateData({ ...ro, rawBody: raw, headers: withCT(ro.headers, ctv), options: { ...(ro.options || {}), bodyMode: 'raw', contentType: 'text/plain' } });
      const inst = l.fiber.stateNode;
      if (inst && typeof inst.setState === 'function') { try { inst.setState({ contentType: 'text/plain' }); } catch (err) { /* ignore */ } }
      markSoon();
    };
    const text = (i, key, label, placeholder, extra) => pxEl('div', {}, [
      pxEl('label', { class: UI.label, text: label }),
      pxEl('input', { type: 'text', class: UI.input, spellcheck: 'false', 'aria-label': label, placeholder, value: rows[i][key] || '', [`data-gkf-${key}`]: String(i), ...extra, oninput: (e) => { rows[i][key] = e.target.value; commit(); } }),
    ]);
    const drawRows = () => {
      dropFields(panel);
      list.textContent = '';
      rows.forEach((r, i) => {
        const slot = pxEl('div', { 'data-gkf-value': String(i) });
        const del = pxEl('button', { type: 'button', class: UI.remove, title: 'Remove', 'aria-label': 'Remove field', 'data-gkf-del': String(i), onclick: () => { rows.splice(i, 1); drawRows(); commit(); } });
        del.innerHTML = TIMES;
        list.appendChild(pxEl('div', { class: UI.card }, [
          pxEl('div', { class: 'gkf-row' }, [
            text(i, 'name', 'Name', 'name'),
            text(i, 'type', 'Type', 'none (default)', { list: 'gkf-types' }),
            pxEl('div', { class: 'gkf-v' }, [pxEl('label', { class: UI.label, text: 'Value' }), slot]),
          ]),
          del,
        ]));
        // the dashboard's own variable field ("{ }" picker and "{" autocomplete), a plain box if it can't be loaded
        panel._fields.push(makeField(slot, { ariaLabel: 'Value', placeholder: 'value', value: r.value, variables: true, multiline: true, onChange: (v) => { r.value = v; commit(); } }));
      });
    };
    panel.appendChild(pxEl('datalist', { id: 'gkf-types' }, TYPES.map((t) => pxEl('option', { value: t }))));
    panel.appendChild(list);
    drawRows();
    panel.appendChild(pxEl('div', { class: 'flex justify-end' }, [pxEl('button', { type: 'button', class: UI.add, 'data-gkf-add': '', text: 'Add Form Field', onclick: () => { rows.push({ name: '', type: '', value: '' }); drawRows(); const n = list.querySelectorAll('input[data-gkf-name]'); if (n.length) n[n.length - 1].focus(); } })]));
  }

let tick = () => {};

export function formBodyTick() {
    if (FEATURES.formBody === false) { document.querySelectorAll(`[${FORM_ATTR}]`).forEach((n) => { const w = n.nextElementSibling; if (w) { w.style.display = ''; jsonExtras(w, false); } dropFields(n); n.remove(); }); return; }
    const tas = document.querySelectorAll('textarea.font-mono');
    const seen = new Set();
    tas.forEach((ta) => {
      if (ta.closest(`[${FORM_ATTR}]`)) return;
      const wrap = ta.parentElement;
      if (!wrap || !wrap.parentElement) return;
      let panel = wrap.previousElementSibling;
      if (panel && !panel.hasAttribute(FORM_ATTR)) panel = null;
      const l = live(ta);
      if (!l || !l.props.request_options || !Array.isArray(l.props.request_options.headers)) { if (panel) { dropFields(panel); panel.remove(); wrap.style.display = ''; jsonExtras(wrap, false); } return; }
      if (!document.getElementById('gk-form-css')) { const st = document.createElement('style'); st.id = 'gk-form-css'; st.textContent = FORM_CSS; document.head.appendChild(st); }
      if (dash.status === 'idle') loadDash();
      const view = viewOf(l.props);
      if (!panel) { panel = pxEl('div', { [FORM_ATTR]: '' }); wrap.parentElement.insertBefore(panel, wrap); panel._sig = null; }
      seen.add(panel);
      if (panel._sig !== view.sig) build(ta, panel, view);
      jsonExtras(wrap, wrap.style.display === 'none');
    });
    document.querySelectorAll(`[${FORM_ATTR}]`).forEach((p) => { if (!seen.has(p)) { dropFields(p); p.remove(); } });
  }
tick = formBodyTick;
