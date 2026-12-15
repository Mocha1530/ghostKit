import { MAX } from '../core/config.js';

export const OPS = [
    { v: 'on', t: 'has a value (not empty or false)' },
    { v: 'off', t: 'is empty or false' },
    { v: 'is', t: 'is one of (comma separated)' },
    { v: 'is_not', t: 'is not one of (comma separated)' },
  ];

export const CMP = new Set(['is', 'is_not']);

  // Node types that are not runnable blocks.
export const SKIP = new Set(['root', 'blockGroup', 'option', 'conditionChild', 'error']);

  // Mirrors the builder's own reader: list -> objects, scalar -> one condition, empty -> none.
export function normalize(runIf) {
    if (Array.isArray(runIf)) {
      return runIf.slice(0, MAX).map((e) => (e && typeof e === 'object' ? { ...e } : { value: e }));
    }
    if (runIf == null || runIf === '') return [];
    return [{ value: runIf }];
  }

export function toRow(c) {
    const op = c.off === true ? 'off' : c.is !== undefined ? 'is' : c.is_not !== undefined ? 'is_not' : 'on';
    const { value, is, is_not, off, ...extra } = c;
    return {
      value: value == null ? '' : String(value),
      op,
      compare: op === 'is' ? String(is == null ? '' : is) : op === 'is_not' ? String(is_not == null ? '' : is_not) : '',
      extra,
    };
  }

  // Only complete rows are written. An empty value is "falsy", so an unfinished row would
  // silently stop the block from ever running; keep those in the editor only.
export function fromRows(rows) {
    const out = [];
    for (const r of rows) {
      const v = String(r.value).trim();
      if (!v) continue;
      const c = { ...(r.extra || {}), value: v };
      if (r.op === 'off') c.off = true;
      else if (r.op === 'is' || r.op === 'is_not') {
        const cmp = String(r.compare).trim();
        if (!cmp) continue;
        c[r.op] = cmp;
      }
      out.push(c);
    }
    return out.slice(0, MAX);
  }

export function rowHint(r) {
    if (!String(r.value).trim()) return 'Not applied until it has a value.';
    if (CMP.has(r.op) && !String(r.compare).trim()) return 'Add what to compare it with. Not applied yet.';
    return '';
  }
