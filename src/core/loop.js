import { FEATURES } from './config.js';
import { dash, loadDash } from './dashField.js';
import { findBuilder, selectedNode } from './react.js';
import { elseTick } from '../features/elseDelete.js';
import { FL, filtersTick, flRemove } from '../features/filters.js';
import { jsonTick } from '../features/jsonEditor.js';
import { lookupTick } from '../features/lookup.js';
import { loopTick } from '../features/loopBack.js';
import { MV, msgVarTick } from '../features/msgVar.js';
import { RI, destroyCard, runIfTick } from '../features/runIf.js';
import { markTick } from '../features/mark.js';
import { variableDuplicateTick } from '../features/variableDuplicate.js';
import { multiEditTick } from '../features/multiEdit.js';
import { fieldToolsTick } from '../moduleMaker/fieldTools.js';
import { moduleIOTick } from '../moduleMaker/moduleIO.js';
import { settingsTick } from './settings.js';
import { formBodyTick } from '../features/formBody.js';
import { blockJsonTick } from '../features/blockJson.js';
import { PXC, groupTick, partsTick } from '../moduleMaker/partSettings.js';

  // Time spent in ghostKit's own passes, readable from the console (ghostKitStats()) to tell whether a slowdown is ours.
export const STATS = {};

export function timed(name, fn) {
    const t0 = performance.now();
    try { fn(); } finally {
      const d = performance.now() - t0;
      const st = STATS[name] || (STATS[name] = { calls: 0, ms: 0, max: 0 });
      st.calls++; st.ms += d; if (d > st.max) st.max = d;
    }
  }

PXC.wrap = (fn) => timed('slice.parts', fn);

export function tickAll() {
    if (FEATURES.partSettings !== false) { try { timed('tick.parts', partsTick); if (FEATURES.groupSettings !== false) timed('tick.group', groupTick); } catch (err) { console.warn('[ghostKit] part settings', err); } }
    if (FEATURES.fieldTools !== false) { try { timed('tick.fields', fieldToolsTick); } catch (err) { console.warn('[ghostKit] field tools', err); } }
    try { timed('tick.form', formBodyTick); } catch (err) { console.warn('[ghostKit] form body', err); }
    try { timed('tick.bj', blockJsonTick); } catch (err) { console.warn('[ghostKit] block json', err); }
    try { timed('tick.io', moduleIOTick); } catch (err) { console.warn('[ghostKit] export/import', err); }
    try { settingsTick(); } catch (err) { console.warn('[ghostKit] settings', err); }
    if (FEATURES.multiEdit !== false) { try { timed('tick.multi', multiEditTick); } catch (err) { console.warn('[ghostKit] multi-edit', err); } }
    if (FEATURES.variableDuplicate !== false) { try { timed('tick.vardup', variableDuplicateTick); } catch (err) { console.warn('[ghostKit] duplicate variable', err); } }
    try { timed('tick.else', elseTick); } catch (err) { console.warn('[ghostKit] delete else', err); }
    try { timed('tick.json', jsonTick); } catch (err) { console.warn('[ghostKit] JSON editor', err); }
    try { timed('tick.loop', loopTick); } catch (err) { console.warn('[ghostKit] loop connections', err); }
    const props = document.getElementById('command-builder-properties');
    if (!props) {
      if (RI.card) destroyCard();
      try { markTick(null, null); } catch (err) { /* ignore */ }
      if (MV.field) { MV.field.destroy(); MV.field = null; }
      if (FL.box) flRemove();
      return;
    }
    if (dash.status === 'idle') loadDash();
    const b = findBuilder();
    if (!b) return;
    const node = selectedNode(b);
    const grid = props.querySelector('[role="group"][aria-label="Block options"] .grid');
    try { runIfTick(b, node, grid); } catch (err) { console.warn('[ghostKit] Run if', err); }
    try { markTick(node, grid, props); } catch (err) { console.warn('[ghostKit] mark', err); }
    try { msgVarTick(b, node, props); } catch (err) { console.warn('[ghostKit] message variable', err); }
    if (FEATURES.lookupReference) {
      try { lookupTick(b, node, props); } catch (err) { console.warn('[ghostKit] lookup table', err); }
    } else {
      const old = props.querySelector('[data-mh-lookup]');
      if (old) old.remove();
    }
    try { filtersTick(b, node, props); } catch (err) { console.warn('[ghostKit] lookup filters', err); }
  }

  // React to page changes right away instead of waiting for the timer.
export let pending = 0;

export function schedule() {
    if (pending) return;
    pending = setTimeout(() => { pending = 0; tickAll(); }, 30);
  }

export function boot() {
    // Delete buttons for Else blocks are kept in step with the dashboard's own render before the browser paints.
    let inFast = false;
    new MutationObserver(() => {
      if (inFast) return;
      inFast = true;
      try { timed('fast.else', elseTick); } catch (err) { console.warn('[ghostKit] delete else', err); }
      try { timed('fast.json', jsonTick); } catch (err) { console.warn('[ghostKit] JSON editor', err); }
      if (FEATURES.partSettings !== false) { try { timed('fast.parts', partsTick); if (FEATURES.groupSettings !== false) timed('fast.group', groupTick); } catch (err) { console.warn('[ghostKit] part settings', err); } }
      if (FEATURES.fieldTools !== false) { try { timed('fast.fields', fieldToolsTick); } catch (err) { console.warn('[ghostKit] field tools', err); } }
      try { timed('fast.bj', blockJsonTick); } catch (err) { console.warn('[ghostKit] block json', err); }
      try { timed('fast.io', moduleIOTick); } catch (err) { console.warn('[ghostKit] export/import', err); }
      if (FEATURES.multiEdit !== false) { try { timed('fast.multi', multiEditTick); } catch (err) { console.warn('[ghostKit] multi-edit', err); } }
      if (FEATURES.variableDuplicate !== false) { try { timed('fast.vardup', variableDuplicateTick); } catch (err) { console.warn('[ghostKit] duplicate variable', err); } }
      inFast = false;
    }).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    setInterval(tickAll, 500);
    tickAll();
  }
