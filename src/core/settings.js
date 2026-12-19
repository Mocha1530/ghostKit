import { FEATURES, FEATURE_INFO, defaults, saveFeatures } from './config.js';
import { FT_CSS } from '../moduleMaker/fieldTools.js';
import { pxEl, pxStyle } from '../moduleMaker/partSettings.js';
import { toggleHtml } from './ui.js';

  // ghostKit's own settings: which features are on. Saved in this browser (localStorage, key mh.features) and read
  // again when the page loads, so a change applies after a reload.

export function settingsClose() {
    const o = document.querySelector('[data-gk-settings-modal]');
    if (o) { if (o._gkKey) document.removeEventListener('keydown', o._gkKey, true); o.remove(); }
  }

export function settingsOpen() {
    settingsClose();
    pxStyle();
    if (!document.getElementById('gk-field-css')) { const st = document.createElement('style'); st.id = 'gk-field-css'; st.textContent = FT_CSS; document.head.appendChild(st); }
    const want = {};
    FEATURE_INFO.forEach((i) => { want[i.key] = FEATURES[i.key] !== false; });
    const live = {};
    FEATURE_INFO.forEach((i) => { live[i.key] = FEATURES[i.key] !== false; });
    const note = pxEl('p', { class: 'gk-note' });
    const reload = pxEl('button', { type: 'button', class: 'gk-go', text: 'Save and reload', 'data-gk-save': '' });
    const refresh = () => {
      const changed = FEATURE_INFO.filter((i) => want[i.key] !== live[i.key]);
      note.textContent = changed.length ? `${changed.length} change${changed.length === 1 ? '' : 's'} waiting. They apply after the page reloads.` : 'Nothing changed yet.';
      reload.disabled = !changed.length;
    };
    const body = pxEl('div', { class: 'gk-body' });
    // one header per group, whatever order the rows are listed in
    const groups = [...new Set(FEATURE_INFO.map((i) => i.group))];
    const ordered = groups.flatMap((g) => FEATURE_INFO.filter((i) => i.group === g));
    let group = '';
    ordered.forEach((i) => {
      if (i.group !== group) { group = i.group; body.appendChild(pxEl('div', { class: 'gk-sech', text: group })); }
      const row = pxEl('div', { class: 'gk-srow' });
      row.innerHTML = `<div class="gk-stext"><div class="gk-stitle"></div><div class="gk-sdesc"></div></div>${toggleHtml(want[i.key], i.label)}`;
      row.querySelector('.gk-stitle').textContent = i.label;
      row.querySelector('.gk-sdesc').textContent = i.desc;
      const sw = row.querySelector('button');
      sw.setAttribute('data-gk-feature', i.key);
      sw.addEventListener('click', () => {
        want[i.key] = !want[i.key];
        sw.setAttribute('aria-checked', want[i.key] ? 'true' : 'false');
        sw.style.backgroundColor = want[i.key] ? '#23a55a' : '#4e5058';
        sw.firstElementChild.style.transform = `translateX(${want[i.key] ? 22 : 4}px)`;
        refresh();
      });
      body.appendChild(row);
    });
    body.appendChild(note);
    reload.addEventListener('click', () => { saveFeatures(want); location.reload(); });
    const reset = pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Back to defaults', onclick: () => { saveFeatures({ ...defaults }); location.reload(); } });
    const ov = pxEl('div', { class: 'gk-ov', 'data-gk-settings-modal': '' }, [
      pxEl('div', { class: 'gk-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'ghostKit settings' }, [
        pxEl('header', {}, [pxEl('h3', { text: 'ghostKit settings' }), pxEl('p', { class: 'gk-sub', text: 'Switch features on or off. Saved in this browser.' })]),
        body,
        pxEl('footer', {}, [reset, pxEl('button', { type: 'button', class: 'gk-cancel', text: 'Close', onclick: settingsClose }), reload]),
      ]),
    ]);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) settingsClose(); });
    ov._gkKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); settingsClose(); } };
    document.addEventListener('keydown', ov._gkKey, true);
    document.body.appendChild(ov);
    refresh();
  }

export const GEAR = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6a.5.5 0 0 0 .1-.6l-2-3.5a.5.5 0 0 0-.6-.2l-2.5 1a7.4 7.4 0 0 0-1.7-1l-.4-2.6a.5.5 0 0 0-.5-.4h-4a.5.5 0 0 0-.5.4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1a.5.5 0 0 0-.6.2l-2 3.5a.5.5 0 0 0 .1.6L4.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6a.5.5 0 0 0-.1.6l2 3.5c.1.2.4.3.6.2l2.5-1c.5.4 1.1.7 1.7 1l.4 2.6c0 .2.2.4.5.4h4c.3 0 .5-.2.5-.4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1c.2.1.5 0 .6-.2l2-3.5a.5.5 0 0 0-.1-.6zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/></svg>';

export const GEAR_CSS = `
.gk-srow{display:flex;gap:12px;align-items:center;justify-content:space-between}
.gk-stext{min-width:0}
.gk-stitle{font-size:13px;font-weight:600}
.gk-sdesc{font-size:11.5px;line-height:1.4;color:#949ba4}
.gk-gear{all:unset;box-sizing:border-box;position:fixed;left:10px;bottom:10px;z-index:2147482000;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#2b2d31;color:#b5bac1;border:1px solid #3f4147;cursor:pointer;opacity:.45;transition:opacity .15s}
.gk-gear:hover,.gk-gear:focus-visible{opacity:1;color:#fff}
`;

export function settingsTick() {
    const mine = document.querySelector('[data-gk-gear]');
    if (FEATURES.settingsButton === false) { if (mine) mine.remove(); return; }
    if (mine || !document.body) return;
    if (!document.getElementById('gk-gear-css')) { const st = document.createElement('style'); st.id = 'gk-gear-css'; st.textContent = GEAR_CSS; document.head.appendChild(st); }
    const b = pxEl('button', { type: 'button', class: 'gk-gear', 'data-gk-gear': '', title: 'ghostKit settings', 'aria-label': 'ghostKit settings', onclick: settingsOpen });
    b.innerHTML = GEAR;
    document.body.appendChild(b);
  }

export function settingsKeys() {
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.altKey && !e.shiftKey && !e.metaKey && (e.key === 'g' || e.key === 'G')) { e.preventDefault(); settingsOpen(); }
    }, true);
    window.ghostKitSettings = settingsOpen;
  }
