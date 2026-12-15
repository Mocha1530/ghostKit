  // An object variable keeps its starting values as [{ key, value }]. A collection of objects keeps `itemKeys`
  // (the columns) and `defaultValue` (the starting items, plain objects). The same limits the dashboard uses.
export const OBJ_PROPS_MAX = 1000;

 // BotGhost's real limit for starting entries (objects, collections and collections of objects); the dashboard's Add property button stops at 100
export const OBJ_ITEMS_MAX = 1000;

export const objKey = (k) => String(k == null ? '' : k).substring(0, 100).split(' ').join('_').replace(/[^\p{L}\p{N}_\p{Emoji_Presentation}]+/gu, '');

export const colKey = (k) => {
    const t = String(k == null ? '' : k).trim().substring(0, 100).replace(/\s+/g, '_').replace(/[^\p{L}\p{N}_]+/gu, '');
    return t === '__proto__' || t === 'constructor' || t === 'prototype' ? '' : t;
  };

export const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function varKind(v) {
    const t = v && (v.dataType || v.type);
    return t === 'object' || t === 'object_array' ? t : null;
  }

export function varToJson(v) {
    const kind = varKind(v);
    const dv = Array.isArray(v.defaultValue) ? v.defaultValue : [];
    if (kind === 'object') {
      const o = {};
      dv.forEach((r) => { if (r && r.key) o[r.key] = r.value == null ? '' : r.value; });
      return JSON.stringify(o, null, 2);
    }
    const items = dv.filter(isPlain);
    let keys = Array.isArray(v.itemKeys) ? v.itemKeys.filter(Boolean) : [];
    if (!keys.length) { const seen = new Set(); items.forEach((it) => Object.keys(it).forEach((k) => seen.add(k))); keys = [...seen]; }
    return JSON.stringify({ keys, items }, null, 2);
  }

export function cell(val, where) {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string') return val;
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
    throw new Error(`${where} must be text, a number or true/false (nested objects and lists can't be stored here).`);
  }

  // Returns { value } (the new variable) or { error }.
export function varFromJson(text, v) {
    const kind = varKind(v);
    if (!kind) return { error: 'This variable is not an object.' };
    let data;
    try { data = JSON.parse(text); } catch (e) { return { error: `Not valid JSON: ${e.message}` }; }
    try {
      if (kind === 'object') {
        if (!isPlain(data)) return { error: 'Use an object like { "key": "value" }.' };
        const entries = Object.entries(data);
        if (entries.length > OBJ_PROPS_MAX) return { error: `An object can have up to ${OBJ_PROPS_MAX} properties.` };
        const seen = new Set();
        const rows = entries.map(([k, val]) => {
          const key = objKey(k);
          if (!key) throw new Error(`"${k}" is not a usable key (letters, numbers and _ only).`);
          if (seen.has(key)) throw new Error(`The key "${key}" is used twice.`);
          seen.add(key);
          return { key, value: cell(val, `"${k}"`) };
        });
        return { value: { ...v, defaultValue: rows } };
      }
      let keysIn; let itemsIn;
      if (Array.isArray(data)) { itemsIn = data; }
      else if (isPlain(data)) { keysIn = data.keys; itemsIn = data.items; }
      else return { error: 'Use { "keys": [...], "items": [...] }.' };
      if (itemsIn === undefined) itemsIn = [];
      if (!Array.isArray(itemsIn)) return { error: '"items" must be a list.' };
      if (itemsIn.length > OBJ_ITEMS_MAX) return { error: `At most ${OBJ_ITEMS_MAX} starting items.` };
      let keys;
      if (keysIn === undefined) {
        const seen = new Set();
        itemsIn.forEach((it) => { if (isPlain(it)) Object.keys(it).forEach((k) => seen.add(colKey(k))); });
        keys = [...seen].filter(Boolean);
      } else {
        if (!Array.isArray(keysIn)) return { error: '"keys" must be a list of names.' };
        keys = [];
        keysIn.forEach((k) => {
          const c = colKey(k);
          if (!c) throw new Error(`"${k}" is not a usable key (letters, numbers and _ only).`);
          if (keys.includes(c)) throw new Error(`The key "${c}" is listed twice.`);
          keys.push(c);
        });
      }
      if (keys.length > OBJ_PROPS_MAX) return { error: `At most ${OBJ_PROPS_MAX} keys.` };
      const items = itemsIn.map((it, i) => {
        if (!isPlain(it)) throw new Error(`Item ${i + 1} must be an object.`);
        const out = {};
        Object.entries(it).forEach(([k, val]) => {
          const c = colKey(k);
          if (!keys.includes(c)) throw new Error(`Item ${i + 1} has "${k}", which is not in "keys".`);
          out[c] = cell(val, `Item ${i + 1}, "${k}"`);
        });
        return out;
      });
      return { value: { ...v, itemKeys: keys, defaultValue: items } };
    } catch (e) { return { error: e.message }; }
  }
