import { FEATURES } from '../core/config.js';
import { el } from '../core/dashField.js';
import { currentFiber, fiberOf } from '../core/react.js';

  // The builder refuses a connection whose target is already somewhere before the source (it would loop). Here
  // such a connection is allowed, as long as it isn't the block itself.
  // Buttons and select menus are fine as a source: a click starts a new run at the target, it can't spin on its own.
export const LOOP_NO_SOURCE = new Set(['root', 'error', 'blockGroup']);

export const LOOP_TARGET = new Set(['action', 'condition']);

export const isEdgeEl = (e) => !!e && e.source != null && e.target != null;

export const handleKey = (h) => h || 'action';

  // Is `anc` anywhere before `node` (following the connections backwards)?
export function isBefore(elements, anc, node) {
    const parents = new Map();
    elements.forEach((e) => { if (isEdgeEl(e)) { if (!parents.has(e.target)) parents.set(e.target, []); parents.get(e.target).push(e.source); } });
    const seen = new Set([node]);
    const queue = [node];
    while (queue.length) {
      const x = queue.shift();
      for (const p of parents.get(x) || []) {
        if (p === anc) return true;
        if (!seen.has(p)) { seen.add(p); queue.push(p); }
      }
    }
    return false;
  }

  // The new connection to add, or null when this isn't a loop-back the addon should allow.
export function loopBackEdge(elements, conn) {
    if (!Array.isArray(elements) || !conn || !conn.source || !conn.target || conn.source === conn.target) return null;
    const node = (id) => elements.find((e) => e && e.id === id && !isEdgeEl(e));
    const src = node(conn.source);
    const tgt = node(conn.target);
    if (!src || !tgt || LOOP_NO_SOURCE.has(src.type) || !LOOP_TARGET.has(tgt.type)) return null;
    const tdata = tgt.data && tgt.data.data;
    if (tdata && tdata.type === 'modal') return null; // a form has to be the first response; the dashboard explains that itself
    const multi = !!(src.data && src.data.data && src.data.data.success_handles);
    const sh = handleKey(conn.sourceHandle);
    // Same rule as the dashboard: one connection out of a block (out of each handle, for blocks with success/error).
    if (elements.some((e) => isEdgeEl(e) && e.source === conn.source && (!multi || handleKey(e.sourceHandle) === sh))) return null;
    // A branch (If / Else) can't go straight back to the comparison block it hangs off.
    if (src.type === 'conditionChild' && tgt.type === 'condition' && elements.some((e) => isEdgeEl(e) && e.source === conn.target && e.target === conn.source)) return null;
    if (!isBefore(elements, conn.target, conn.source)) return null;
    return {
      id: `reactflow__edge-${conn.source}${conn.sourceHandle || ''}-${conn.target}${conn.targetHandle || ''}`,
      source: conn.source,
      sourceHandle: conn.sourceHandle,
      target: conn.target,
      targetHandle: conn.targetHandle,
      animated: false,
      arrowHeadType: 'arrowclosed',
      type: 'custom',
    };
  }

  // The builder's own connect handler is left in charge. When it has had its say and did not make the connection,
  // and the connection is a valid loop-back, the addon adds it the same way the builder adds its own.
export function findBuilderInstance() {
    const el = document.querySelector('.react-flow');
    if (!el) return null;
    let f = fiberOf(el);
    for (let i = 0; f && i < 500; i++, f = f.return) {
      const inst = currentFiber(f).stateNode;
      if (inst && typeof inst.onConnect === 'function' && inst.props && Array.isArray(inst.props.elements)) return inst;
    }
    return null;
  }

export function addLoopBack(inst, c) {
    const els = inst.props.elements;
    if (els.some((e) => isEdgeEl(e) && e.source === c.source && e.target === c.target && handleKey(e.sourceHandle) === handleKey(c.sourceHandle))) return; // the builder made it itself
    if (typeof inst.canEdit === 'function' && !inst.canEdit()) return;
    const edge = loopBackEdge(els, c);
    if (!edge) return;
    inst.props.setElements([...els, edge]);
    if (typeof inst.props.setBuilderSaveRequired === 'function') inst.props.setBuilderSaveRequired(true);
  }

export function loopTick() {
    if (!FEATURES.loopBack) return;
    const inst = findBuilderInstance();
    if (!inst || inst.__ghostKitLoop) return;
    const orig = inst.onConnect;
    const wrapped = function (conn) {
      const result = orig.apply(this, arguments);
      const c = conn && { source: conn.source, sourceHandle: conn.sourceHandle, target: conn.target, targetHandle: conn.targetHandle };
      if (c) setTimeout(() => { try { addLoopBack(inst, c); } catch (err) { console.warn('[ghostKit] loop connection', err); } }, 80);
      return result;
    };
    inst.onConnect = wrapped;
    inst.__ghostKitLoop = true;
    try { inst.forceUpdate(); } catch { /* the next render picks it up */ }
  }
