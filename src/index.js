import './core/pushHook.js';
import './moduleMaker/palette.js';
import { dash } from './core/dashField.js';
import { STATS, boot } from './core/loop.js';
import { HOOK } from './core/pushHook.js';
import { findBuilder, isNode, writeRunIf } from './core/react.js';
import { normalize } from './features/runIfModel.js';
import { settingsKeys } from './core/settings.js';

settingsKeys();

window.ghostKitStats = (reset) => {
    const out = Object.fromEntries(Object.entries(STATS).map(([k, v]) => [k, { calls: v.calls, totalMs: Math.round(v.ms), avgMs: +(v.ms / Math.max(1, v.calls)).toFixed(2), maxMs: +v.max.toFixed(1) }]));
    if (reset) Object.keys(STATS).forEach((k) => delete STATS[k]);
    return out;
  };

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // Console helpers for debugging.
window.mhRunIf = {
    find: findBuilder,
    read: (id) => { const b = findBuilder(); const n = b && b.elements.find((e) => isNode(e) && String(e.id) === String(id)); return n && n.data && n.data.data && n.data.data.run_if; },
    write: (id, list) => writeRunIf(id, normalize(list)),
    dash: () => ({ status: dash.status, error: dash.error && String(dash.error) }),
    check: () => ({ hook: { on: HOOK.on, skipped: HOOK.skipped } }),
  };
