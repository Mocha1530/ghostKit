import { currentFiber, fiberOf } from './react.js';

  // The dashboard has one text field for everything that can hold variables: label + "{ } Variables" pill,
  // or a "{ }" button inside the field when there is no label, the variable picker, and the "{" autocomplete.
  // Instead of imitating it, load that very component from the dashboard's own bundles (the same module URLs,
  // so it is the same module instance) and render it in small React roots. Without it (bundle names or shapes
  // changed) every field falls back to a plain input, so nothing breaks.
export const dash = { status: 'idle', tries: 0, React: null, createRoot: null, Field: null, FieldPick: null, ZCtx: null, Boundary: null, ver: 0, error: null };

export function seenUrls() {
    const out = new Set();
    try { performance.getEntriesByType('resource').forEach((e) => out.add(e.name)); } catch { /* ignore */ }
    document.querySelectorAll('link[href],script[src]').forEach((e) => out.add(e.href || e.src));
    return [...out];
  }

export const chunkRe = (name) => new RegExp('/static/' + name + '-[\\w-]{8}\\.js(?:$|\\?)');

export async function resolveChunks() {
    const seen = seenUrls();
    const want = { react: 'react', dom: 'react-dom', kit: 'panelKit', docs: 'DocsLink', shared: 'errorsShared' };
    const urls = {};
    Object.keys(want).forEach((k) => { urls[k] = seen.find((u) => chunkRe(want[k]).test(u)) || null; });
    const missing = Object.keys(want).filter((k) => !urls[k] && k !== 'docs' && k !== 'shared');
    if (missing.length) {
      // Read the builder's own import list instead.
      const cb = seen.find((u) => chunkRe('CommandBuilder').test(u));
      if (cb) {
        const text = await (await fetch(cb)).text();
        Object.keys(want).forEach((k) => {
          if (urls[k]) return;
          const m = new RegExp('\\./(' + want[k] + '-[\\w-]{8}\\.js)').exec(text);
          if (m) urls[k] = new URL(m[1], cb).href;
        });
      }
    }
    return urls;
  }

  // Minified export names change with every dashboard build, so find a component by what its code mentions.
export function findExport(mod, test) {
    for (const k of Object.keys(mod)) {
      const f = mod[k];
      if (typeof f !== 'function') continue;
      let src = '';
      try { src = Function.prototype.toString.call(f); } catch { continue; }
      if (test(src)) return f;
    }
    return null;
  }

export async function loadDash() {
    if (dash.status !== 'idle') return;
    dash.status = 'loading';
    try {
      const u = await resolveChunks();
      if (!u.react || !u.dom || !u.kit) throw new Error('dashboard bundles not found: ' + JSON.stringify(u));
      const [rm, dm, km, dl, es] = await Promise.all([import(u.react), import(u.dom), import(u.kit), u.docs ? import(u.docs) : null, u.shared ? import(u.shared).catch(() => null) : null]);
      const React = rm.t();
      const DOM = dm.t();
      if (!React || !React.createElement || !DOM || typeof DOM.createRoot !== 'function' || typeof (findExport(km, (src) => /kit:!0,\.\.\./.test(src) && src.length < 300) || km.I) !== 'function') {
        throw new Error('dashboard bundles have an unexpected shape');
      }
      dash.React = React;
      dash.createRoot = DOM.createRoot;
      dash.Field = findExport(km, (src) => /kit:!0,\.\.\./.test(src) && src.length < 300) || km.I;
      dash.FieldPick = es ? findExport(es, (src) => /Pick a field/.test(src) && /Needed/.test(src) && /optional/.test(src)) : null; // the dashboard's "Pick a field" dropdown / text field
      dash.ZCtx = dl && dl.s && dl.s.Provider ? dl.s : null;
      dash.Boundary = class extends React.Component {
        constructor(p) { super(p); this.state = { bad: false }; }
        static getDerivedStateFromError() { return { bad: true }; }
        componentDidCatch(err) { console.warn('[ghostKit] dashboard field failed, using a plain input', err); if (this.props.onFail) this.props.onFail(); }
        render() { return this.state.bad ? null : this.props.children; }
      };
      dash.status = 'ready';
      dash.ver++;
    } catch (err) {
      dash.error = err;
      dash.status = 'failed';
      console.warn('[ghostKit] could not load the dashboard field, using plain inputs', err);
      if (++dash.tries < 3) setTimeout(() => { dash.status = 'idle'; }, 4000);
    }
  }

  // Every React context provider above an element, so the field works exactly as it does in the panel
  // (store, router, ...). Innermost first.
export function reactAncestor(el) {
    let n = el;
    while (n && !fiberOf(n)) n = n.parentElement;
    return n;
  }

export function providersAbove(el) {
    const out = [];
    const seen = new Set();
    const a = reactAncestor(el);
    let f = a ? currentFiber(fiberOf(a)) : null;
    for (let i = 0; f && i < 1000; i++, f = f.return) {
      const t = f.type;
      const ctx = f.tag === 10 && t && (t._context || null);
      if (ctx && !seen.has(ctx) && ctx !== dash.ZCtx) {
        seen.add(ctx);
        out.push([ctx, f.memoizedProps ? f.memoizedProps.value : undefined]);
      }
    }
    return out;
  }

export function slashOptionsAbove(el) {
    const a = reactAncestor(el);
    let f = a ? currentFiber(fiberOf(a)) : null;
    for (let i = 0; f && i < 400; i++, f = f.return) {
      const p = f.memoizedProps;
      if (p && Array.isArray(p.slashOptions)) return p.slashOptions;
    }
    return [];
  }

export const INPUT_CLS = 'm-[0px] block h-[38px] w-full min-w-0 rounded-lg !border !border-solid bg-[#1e1f22] pl-[10px] pr-[10px] text-[13px] text-[#ffffff] placeholder-[#6d7076] shadow-none transition-colors focus:outline-none focus:ring-2 focus:ring-[#ffffff]/10 !border-[#00000000] focus:!border-[#ffffff]/25';

export const LABEL_CLS = 'mb-[5px] flex min-h-[14px] items-center gap-[6px] text-[11px] font-semibold leading-none text-[#b5bac1]';

export const NEEDED_HTML = '<span style="color:#f5c95c">Needed</span>';

export const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // A text field in `slot`. opts: { label, ariaLabel, placeholder, value, needed, variables, onChange(v) }.
  // variables:true uses the dashboard's variable field; otherwise (or as a fallback) a plain input.
export function makeField(slot, opts) {
    const ctl = { slot, opts, root: null, input: null, destroyed: false };

    function renderDash() {
      if (!ctl.root || ctl.destroyed) return;
      const R = dash.React;
      const onChange = (v) => { opts.value = v; renderDash(); opts.onChange(v); };
      let tree = opts.picker
        ? R.createElement(dash.FieldPick, { label: opts.label, value: opts.value, fields: opts.fields || [], placeholder: opts.placeholder, needed: !!opts.needed, onChange })
        : R.createElement(dash.Field, {
          label: opts.label || undefined,
          ariaLabel: opts.ariaLabel || opts.label,
          placeholder: opts.placeholder,
          value: opts.value,
          needed: !!opts.needed,
          options: slashOptionsAbove(slot),
          multiline: opts.multiline || undefined,
          onChange,
        });
      tree = R.createElement(dash.Boundary, { onFail: () => setTimeout(() => { if (!ctl.destroyed) buildNative(); }, 0) }, tree);
      if (dash.ZCtx) tree = R.createElement(dash.ZCtx.Provider, { value: true }, tree);
      providersAbove(slot).forEach(([ctx, value]) => { tree = R.createElement(ctx.Provider, { value }, tree); });
      ctl.root.render(tree);
    }

    function buildNative() {
      if (ctl.root) { const r = ctl.root; ctl.root = null; setTimeout(() => { try { r.unmount(); } catch { /* ignore */ } }, 0); }
      slot.innerHTML = '';
      const wrap = el('div', 'relative min-w-0');
      if (opts.label) wrap.appendChild(el('div', LABEL_CLS, '<span class="min-w-0 truncate">' + esc(opts.label) + '</span><span data-needed></span>'));
      const input = el(opts.multiline ? 'textarea' : 'input', INPUT_CLS);
      if (opts.multiline) input.rows = 3; else input.type = 'text';
      input.placeholder = opts.placeholder || '';
      input.setAttribute('aria-label', opts.ariaLabel || opts.label || 'Value');
      input.value = opts.value == null ? '' : String(opts.value);
      input.addEventListener('input', () => { opts.value = input.value; syncNeeded(); opts.onChange(input.value); });
      wrap.appendChild(input);
      slot.appendChild(wrap);
      ctl.input = input;
      syncNeeded();
    }
    function syncNeeded() {
      const n = slot.querySelector('[data-needed]');
      if (n) n.innerHTML = opts.needed ? NEEDED_HTML : '';
    }

    ctl.set = (patch) => {
      Object.assign(opts, patch);
      if (ctl.root) renderDash();
      else if (ctl.input) {
        if (patch.value !== undefined && document.activeElement !== ctl.input) ctl.input.value = opts.value == null ? '' : String(opts.value);
        syncNeeded();
      }
    };
    ctl.destroy = () => {
      ctl.destroyed = true;
      if (ctl.root) { const r = ctl.root; ctl.root = null; setTimeout(() => { try { r.unmount(); } catch { /* ignore */ } }, 0); }
    };

    if ((opts.picker ? dash.FieldPick : opts.variables) && dash.status === 'ready') {
      try { ctl.root = dash.createRoot(slot); renderDash(); } catch (err) { ctl.root = null; buildNative(); }
    } else {
      buildNative();
    }
    return ctl;
  }
