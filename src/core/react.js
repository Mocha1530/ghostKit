import { el } from './dashField.js';
import { SKIP } from '../features/runIfModel.js';

export function fiberOf(el) {
    const k = Object.keys(el).find((x) => x.startsWith('__reactFiber$'));
    return k ? el[k] : null;
  }

  // React keeps two copies (alternates) of every fiber and the DOM node can point at the stale one.
  // The current copy is the one whose parent chain ends at the root's current fiber.
export function currentFiber(f) {
    if (!f) return f;
    let top = f;
    for (let i = 0; top.return && i < 2000; i++) top = top.return;
    if (top.stateNode && top.stateNode.current === top) return f;
    return f.alternate || f;
  }

  // The builder component receives { elements, setElements, selected, ... } as props.
export function findBuilder() {
    const el = document.querySelector('.react-flow') || document.querySelector('[class*="react-flow"]');
    if (!el) return null;
    let f = fiberOf(el);
    for (let i = 0; f && i < 500; i++, f = f.return) {
      const p = f.memoizedProps;
      if (p && Array.isArray(p.elements) && typeof p.setElements === 'function' && p.elements.some((e) => e && e.id === 'root')) {
        const cur = currentFiber(f);
        const st = cur.stateNode && cur.stateNode.props;
        return st && Array.isArray(st.elements) ? st : cur.memoizedProps || p;
      }
    }
    return null;
  }

export function domSelectedId() {
    const n = document.querySelector('.react-flow__node.selected');
    return n ? n.getAttribute('data-id') : null;
  }

export function isNode(e) {
    return e && e.id != null && e.source == null && e.target == null;
  }

export function usable(node) {
    return node && node.data && node.data.data && typeof node.data.data === 'object' && !SKIP.has(node.type);
  }

  // Same pattern the builder itself uses to replace a block's data.
export function writeRunIf(id, list) {
    const b = findBuilder();
    if (!b) return false;
    const node = b.elements.find((e) => isNode(e) && String(e.id) === String(id));
    if (!usable(node)) return false;
    const data = { ...node.data.data };
    if (list.length) data.run_if = list;
    else delete data.run_if;
    try {
      b.setElements(b.elements.map((e) => (e === node ? { ...e, data: { ...e.data, data } } : e)));
    } catch (err) {
      if (typeof b.updateElementData !== 'function') throw err;
      b.updateElementData({ data, id: node.id });
    }
    if (typeof b.setBuilderSaveRequired === 'function') b.setBuilderSaveRequired(true);
    return true;
  }

  // Set or clear one key of a block's data object (same pattern as writeRunIf).
export function writeField(id, key, value) {
    const b = findBuilder();
    if (!b) return false;
    const node = b.elements.find((e) => isNode(e) && String(e.id) === String(id));
    if (!usable(node)) return false;
    const data = { ...node.data.data };
    if (value === '' || value == null) delete data[key]; else data[key] = value;
    b.setElements(b.elements.map((e) => (e === node ? { ...e, data: { ...e.data, data } } : e)));
    if (typeof b.setBuilderSaveRequired === 'function') b.setBuilderSaveRequired(true);
    return true;
  }

  // Write one key of the lookup-table operation (or of the block itself for old-style blocks).
export function writeOpField(id, key, value) {
    const b = findBuilder();
    if (!b) return false;
    const node = b.elements.find((e) => isNode(e) && String(e.id) === String(id));
    if (!usable(node)) return false;
    const data = { ...node.data.data };
    const target = data.operation && typeof data.operation === 'object' ? (data.operation = { ...data.operation }) : data;
    // An empty table_reference would flip the block back to "Typed rows"; the builder itself uses a space there.
    if (key === 'table_reference' && value === '') value = ' ';
    target[key] = value;
    b.setElements(b.elements.map((e) => (e === node ? { ...e, data: { ...e.data, data } } : e)));
    if (typeof b.setBuilderSaveRequired === 'function') b.setBuilderSaveRequired(true);
    return true;
  }

  // Replace the "Only rows where" filter list of the lookup operation (or of the block for old-style blocks).
export function writeOpWhere(id, list) {
    const b = findBuilder();
    if (!b) return false;
    const node = b.elements.find((e) => isNode(e) && String(e.id) === String(id));
    if (!usable(node)) return false;
    const data = { ...node.data.data };
    const target = data.operation && typeof data.operation === 'object' ? (data.operation = { ...data.operation }) : data;
    if (list.length) target.only_where = list; else delete target.only_where;
    b.setElements(b.elements.map((e) => (e === node ? { ...e, data: { ...e.data, data } } : e)));
    if (typeof b.setBuilderSaveRequired === 'function') b.setBuilderSaveRequired(true);
    return true;
  }

export function selectedNode(b) {
    const sel = b.selected != null && typeof b.selected !== 'object' ? String(b.selected) : domSelectedId();
    return sel ? b.elements.find((e) => isNode(e) && String(e.id) === sel) : null;
  }
