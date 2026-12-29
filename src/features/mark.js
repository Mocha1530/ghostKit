import { usable } from '../core/react.js';

  // Blocks ghostKit has written to carry node_options.ghostKit (see markEl). When the selected block has it, a small
  // note shows at the top of its options.
export const MARK_ATTR = 'data-gk-mark';

export const markOf = (node) => {
    const m = node && node.data && node.data.node_options && node.data.node_options.ghostKit;
    return Array.isArray(m) ? m.filter((x) => typeof x === 'string').slice(0, 8) : [];
  };

  // The part of the panel that scrolls (the settings), not the bar with Delete Block. The biggest scrolling element wins.
export function scrollHost(props) {
    let best = null, bestH = 0;
    props.querySelectorAll('*').forEach((el) => {
      if (el.hasAttribute(MARK_ATTR) || el.scrollHeight <= 0) return;
      const oy = getComputedStyle(el).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > bestH) { best = el; bestH = el.scrollHeight; }
    });
    return best || props;
  }

  // Line the note up with the settings cards: the left edge of the last card that doesn't run the full width of the panel.
function inset(host, note) {
    const hr = host.getBoundingClientRect();
    let el = [...host.children].filter((c) => c !== note).pop();
    while (el && el.getBoundingClientRect().width >= hr.width - 2 && el.lastElementChild) el = [...el.children].filter((c) => c !== note).pop() || null;
    const left = el ? Math.round(el.getBoundingClientRect().left - hr.left) : 0;
    const px = `${Math.max(0, Math.min(left, 80))}px`;
    if (note.style.marginLeft !== px) { note.style.marginLeft = px; note.style.marginRight = px; }
  }

export function markTick(node, grid, props) {
    const scope = props || document;
    const old = scope.querySelector(`[${MARK_ATTR}]`);
    scope.querySelectorAll(`[${MARK_ATTR}]`).forEach((x) => { if (x !== old) x.remove(); });
    const list = (grid || props) && usable(node) ? markOf(node) : [];
    if (!list.length) { if (old) old.remove(); return; }
    const title = `Changed with ghostKit: ${list.join(', ')}`;
    // With a Block options grid the note sits at its end. Without one (buttons...) it goes at the end of the scrolling settings.
    const ok = old && (grid ? old.parentNode === grid : old.isConnected);
    if (ok) { if (old.title !== title) old.title = title; if (!grid) inset(old.parentNode, old); return; }
    if (old) old.remove();
    const host = grid || scrollHost(props);
    const el = document.createElement('div');
    el.setAttribute(MARK_ATTR, '1');
    el.title = title;
    el.textContent = 'Modified with ghostKit';
    el.style.cssText = grid ? 'grid-column:1/-1;font-size:11px;line-height:1.3;color:#949ba4;margin:0 0 2px' : 'font-size:11px;line-height:1.3;color:#949ba4;margin:12px 0 16px;box-sizing:border-box';
    host.appendChild(el);
    if (!grid) inset(host, el);
  }
