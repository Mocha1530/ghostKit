import { FEATURES } from '../core/config.js';
import { el } from '../core/dashField.js';

  // The Module Maker's block list (a plain array of objects) already holds blocks the dashboard keeps hidden, among them
  // a block with element "message" (the editor that does both a plain message and an embed). The first time the dashboard
  // filters the list we un-hide them, rename the message one "Advanced message", and put each one next to the block it
  // belongs with, inside its own group (Discord, Words, Numbers). The group part kind picker lists 6 kinds and only shows
  // a hidden one once a part already has it; we add all the kinds the dashboard accepts to the picker.
export const PATCHED = new WeakSet();

  // hidden block -> block it goes after (same group)
export const AFTER = { channels: 'channel', voice: 'channels', category: 'voice', roles: 'role', members: 'member', text: 'line', times: 'time', days: 'times', dates: 'date' };

export function patchPalette(list) {
    if (!Array.isArray(list) || list.length < 20 || list.length > 120) return false;
    const first = list[0];
    if (!first || typeof first !== 'object' || typeof first.element !== 'string' || typeof first.group !== 'string' || typeof first.name !== 'string') return false;
    const find = (el, g) => list.findIndex((b) => b && b.element === el && (!g || b.group === g));
    const adv = list.find((b) => b && b.element === 'message' && b.group === 'words' && typeof b.name === 'string');
    if (!adv || find('embed', 'words') < 0) return false;
    if (PATCHED.has(adv)) return true;
    adv.name = 'Advanced message';
    adv.text = 'A message or an embed, or both. Pick the full editor';
    adv.hidden = false;
    PATCHED.add(adv);
    const place = (blk, afterEl) => {
      const from = list.indexOf(blk);
      list.splice(from, 1);
      const to = list.findIndex((b) => b && b.element === afterEl && b.group === blk.group);
      list.splice(to < 0 ? from : to + 1, 0, blk);
    };
    place(adv, 'embed');
    for (const blk of list.slice()) {
      if (!blk || blk === adv || blk.hidden !== true || !AFTER[blk.element]) continue;
      blk.hidden = false;
      PATCHED.add(blk);
      place(blk, AFTER[blk.element]);
    }
    return true;
  }

  // part kinds the dashboard accepts but its picker hides
export const EXTRA_KINDS = [['roles', 'Roles'], ['lines', 'Lines'], ['amounts', 'Amounts'], ['channels', 'Channels'], ['reactions', 'Reactions'], ['members', 'Members'], ['choice', 'One choice'], ['select', 'One choice (list)'], ['choices', 'Choices'], ['duration', 'A wait'], ['time', 'Time of day'], ['datetime', 'Date and time'], ['triggers', 'Triggers'], ['message', 'Message'], ['card', 'One of another list'], ['social_channel', 'Streamer or channel']];

export const SHOWN_KINDS = ['text', 'number', 'toggle', 'channel', 'role', 'picture'];

export const isKindList = (l, vals) => Array.isArray(l) && l.length === vals.length && l.every((k, i) => k && typeof k === 'object' && k.value === vals[i] && typeof k.label === 'string');

  // the picker's two lists: the 6 shown kinds, and the 16 that show only for a part that already has one
export function patchKinds(list) {
    if (isKindList(list, SHOWN_KINDS)) { EXTRA_KINDS.forEach(([value, label]) => list.push({ value, label })); return 'shown'; }
    if (Array.isArray(list) && list.length === EXTRA_KINDS.length && list[0] && list[0].value === 'roles' && list[list.length - 1] && list[list.length - 1].value === 'social_channel') { list.length = 0; return 'hidden'; }
    return false;
  }

  // The Module Maker's lists are patched the first time the dashboard filters / maps them; each hook then removes itself.
export const ARR_HOOK = { palette: false, hiddenKinds: false, shownKinds: false };

export function installModuleMakerHooks() {
    if (FEATURES.advancedMessage === false && FEATURES.partKinds === false) return;
    const put = (name, fn) => Object.defineProperty(Array.prototype, name, { value: fn, writable: true, configurable: true, enumerable: false });
    const origFilter = Array.prototype.filter, origMap = Array.prototype.map;
    if (origFilter.__ghostKit) return;
    const filter = function filter() {
      try {
        if (this.length > 15) {
          if (FEATURES.advancedMessage !== false && !ARR_HOOK.palette && patchPalette(this)) ARR_HOOK.palette = true;
          else if (FEATURES.partKinds !== false && !ARR_HOOK.hiddenKinds && patchKinds(this) === 'hidden') ARR_HOOK.hiddenKinds = true;
          if (ARR_HOOK.palette === (FEATURES.advancedMessage !== false) && ARR_HOOK.hiddenKinds === (FEATURES.partKinds !== false)) put('filter', origFilter);
        }
      } catch (e) { /* leave it */ }
      return origFilter.apply(this, arguments);
    };
    const map = function map() {
      try {
        if (this.length === 6 && !ARR_HOOK.shownKinds && FEATURES.partKinds !== false && patchKinds(this) === 'shown') {
          ARR_HOOK.shownKinds = true; put('map', origMap);
        }
      } catch (e) { /* leave it */ }
      return origMap.apply(this, arguments);
    };
    filter.__ghostKit = true; map.__ghostKit = true;
    put('filter', filter);
    if (FEATURES.partKinds !== false) put('map', map);
  }

installModuleMakerHooks();
