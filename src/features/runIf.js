import { MAX } from '../core/config.js';
import { dash, el, esc, makeField } from '../core/dashField.js';
import { usable, writeRunIf } from '../core/react.js';
import { C, ICON_FILTER, ICON_PLUS, ICON_TRASH, toggleHtml } from '../core/ui.js';
import { CMP, OPS, fromRows, normalize, rowHint, toRow } from './runIfModel.js';

export const RI = { id: null, card: null, rows: [], forceOpen: false, confirmClear: false, json: false, jsonText: '', jsonError: '', lastCommitted: 'null', fields: [], dashVer: -1 };

export function destroyFields() {
    RI.fields.forEach((f) => f.destroy());
    RI.fields = [];
  }

export function destroyCard() {
    destroyFields();
    if (RI.card) RI.card.remove();
    RI.card = null;
    RI.id = null;
  }

export function riCommit(list) {
    RI.lastCommitted = JSON.stringify(list.length ? list : null);
    return writeRunIf(RI.id, list);
  }

export const riCommitRows = () => riCommit(fromRows(RI.rows));

export function riLoad(node) {
    RI.id = String(node.id);
    const list = normalize(node.data.data.run_if);
    RI.rows = list.map(toRow);
    RI.lastCommitted = JSON.stringify(node.data.data.run_if === undefined ? null : node.data.data.run_if);
    RI.jsonText = list.length ? JSON.stringify(list, null, 2) : '[]';
    RI.jsonError = '';
    RI.json = false;
    RI.forceOpen = false;
    RI.confirmClear = false;
  }

export function riRender() {
    const card = RI.card;
    if (!card) return;
    destroyFields();
    const on = RI.rows.length > 0 || RI.forceOpen;
    card.innerHTML =
      `<div class="flex items-center gap-[12px]">${ICON_FILTER}` +
      `<div class="min-w-0 flex-1"><div class="${C.title}">Only run when</div>` +
      `<div class="${C.desc}">Skip this block unless the conditions you add are true, like a variable being on or equal to a value.</div></div>` +
      toggleHtml(on, 'Only run when conditions are true') + '</div>' +
      (on ? '<div class="mt-[10px] grid gap-[8px]" data-body></div>' : '');
    if (on) riBody(card.querySelector('[data-body]'));
  }

export function riBody(body) {
    if (RI.json) {
      body.innerHTML =
        `<div class="${C.note}" style="margin-top:0">Edit the run_if value directly: a list of conditions, or empty to remove it.</div>` +
        `<textarea data-f="json" spellcheck="false" rows="8" class="${C.area}" style="font-family:ui-monospace,Menlo,Consolas,monospace">${esc(RI.jsonText)}</textarea>` +
        (RI.jsonError ? `<div class="${C.warn}" style="color:#ff8a8c">${esc(RI.jsonError)}</div>` : '') +
        `<div class="flex flex-wrap items-center gap-[8px]"><button type="button" class="${C.btnPrimary}" data-act="json-apply">Apply</button>` +
        `<button type="button" class="${C.btn}" data-act="json-off">Back to editor</button></div>`;
      return;
    }

    RI.rows.forEach((r, i) => {
      const row = el('div', C.inner);
      row.setAttribute('data-i', String(i));
      row.innerHTML =
        '<div class="flex items-end gap-[8px]"><div class="min-w-0 flex-1" data-slot="value"></div>' +
        `<button type="button" data-act="rm" title="Remove this condition" aria-label="Remove condition ${i + 1}" class="${C.rm}">${ICON_TRASH}</button></div>` +
        `<div class="mt-[8px]"><select data-f="op" aria-label="Condition" class="${C.select}">` +
        OPS.map((o) => `<option value="${o.v}"${o.v === r.op ? ' selected' : ''}>${esc(o.t)}</option>`).join('') + '</select></div>' +
        (CMP.has(r.op) ? '<div class="mt-[8px]" data-slot="compare"></div>' : '') +
        `<div class="${C.warn}" data-hint style="margin-top:6px"></div>`;
      body.appendChild(row);

      const refresh = () => {
        const h = row.querySelector('[data-hint]');
        const t = rowHint(r);
        if (h) { h.textContent = t; h.style.display = t ? '' : 'none'; }
      };
      const vf = makeField(row.querySelector('[data-slot="value"]'), {
        label: i === 0 ? 'Run only when' : 'And',
        ariaLabel: 'Condition ' + (i + 1) + ' value',
        placeholder: '{BGVAR_name} or any text',
        value: r.value,
        needed: !String(r.value).trim(),
        variables: true,
        onChange: (v) => { r.value = v; vf.set({ needed: !String(v).trim() }); refresh(); riCommitRows(); },
      });
      RI.fields.push(vf);
      const cs = row.querySelector('[data-slot="compare"]');
      if (cs) {
        const cf = makeField(cs, {
          ariaLabel: 'Condition ' + (i + 1) + ' compare to',
          placeholder: r.op === 'is' ? 'yes, on' : 'no, off',
          value: r.compare,
          needed: !String(r.compare).trim(),
          variables: true,
          onChange: (v) => { r.compare = v; cf.set({ needed: !String(v).trim() }); refresh(); riCommitRows(); },
        });
        RI.fields.push(cf);
      }
      refresh();
    });

    const actions = el('div', 'flex flex-wrap items-center gap-[8px]');
    const full = RI.rows.length >= MAX;
    if (RI.confirmClear) {
      actions.innerHTML =
        `<div class="w-full text-[12px] font-semibold leading-snug" style="color:#ff8a8c">Remove all ${RI.rows.length} condition${RI.rows.length === 1 ? '' : 's'} from this block?</div>` +
        `<button type="button" class="${C.danger}" data-act="clear-yes">Yes, remove all</button>` +
        `<button type="button" class="${C.btn}" data-act="clear-no">Cancel</button>`;
    } else {
      actions.innerHTML =
        `<button type="button" class="${C.btn}" data-act="add"${full ? ' disabled title="You can add up to ' + MAX + ' conditions"' : ''}>${ICON_PLUS}Add a condition</button>` +
        (RI.rows.length ? `<button type="button" class="${C.btn}" data-act="clear">Remove all</button>` : '') +
        `<button type="button" class="${C.btn}" data-act="json-on">Edit as JSON</button>`;
    }
    body.appendChild(actions);
    body.appendChild(el('div', C.note, 'The block runs only when every condition is true. Press Save in the builder to keep the change.'));
  }

export function riFocusLast() {
    const inputs = RI.card && RI.card.querySelectorAll('[data-slot="value"] input');
    if (inputs && inputs.length) inputs[inputs.length - 1].focus();
  }

export function riClick(e) {
    const b = e.target.closest && e.target.closest('[data-act]');
    if (!b || !RI.card || !RI.card.contains(b)) return;
    const act = b.dataset.act;
    const blank = () => ({ value: '', op: 'on', compare: '', extra: {} });
    if (act !== 'clear') RI.confirmClear = false;
    if (act === 'toggle') {
      if (RI.rows.length > 0 || RI.forceOpen) {
        RI.rows = []; RI.forceOpen = false; RI.json = false;
        riCommit([]);
        riRender();
      } else {
        RI.forceOpen = true;
        RI.rows.push(blank());
        riRender();
        riFocusLast();
      }
    } else if (act === 'add') {
      if (RI.rows.length < MAX) RI.rows.push(blank());
      riRender();
      riFocusLast();
    } else if (act === 'rm') {
      RI.rows.splice(Number(b.closest('[data-i]').dataset.i), 1);
      if (!RI.rows.length) RI.forceOpen = false;
      riCommitRows();
      riRender();
    } else if (act === 'clear') {
      RI.confirmClear = true;
      riRender();
    } else if (act === 'clear-no') {
      riRender();
    } else if (act === 'clear-yes') {
      RI.rows = []; RI.forceOpen = false;
      riCommitRows();
      riRender();
    } else if (act === 'json-on') {
      const list = fromRows(RI.rows);
      RI.jsonText = list.length ? JSON.stringify(list, null, 2) : '[]';
      RI.jsonError = '';
      RI.json = true;
      riRender();
    } else if (act === 'json-off') {
      RI.json = false;
      riRender();
    } else if (act === 'json-apply') {
      try {
        const list = normalize(JSON.parse(RI.card.querySelector('[data-f="json"]').value || '[]'));
        RI.rows = list.map(toRow);
        riCommit(list);
        RI.jsonText = list.length ? JSON.stringify(list, null, 2) : '[]';
        RI.json = false;
        if (!list.length) RI.forceOpen = false; // an empty list means no condition: switch the option off
      } catch (err) {
        RI.jsonError = 'Not valid JSON: ' + err.message;
      }
      riRender();
    }
  }

export function riChange(e) {
    const t = e.target;
    if (!t || t.dataset.f !== 'op') return;
    const row = t.closest('[data-i]');
    if (!row) return;
    RI.rows[Number(row.dataset.i)].op = t.value;
    riCommitRows();
    riRender();
  }

export function runIfTick(b, node, grid) {
    let card = grid ? grid.querySelector(':scope > [data-mh-runif]') : null;
    if (!grid || !usable(node)) {
      // Root, options, groups and the like have no Run if: show nothing at all.
      if (RI.card) destroyCard();
      return;
    }
    const cur = JSON.stringify(node.data.data.run_if === undefined ? null : node.data.data.run_if);
    const typing = card && card.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (!card || RI.card !== card || RI.id !== String(node.id) || RI.dashVer !== dash.ver) {
      if (RI.card && RI.card !== card) destroyCard();
      if (card && RI.card === card) destroyFields();
      if (!card) {
        card = el('div', C.card);
        card.setAttribute('data-mh-runif', '1');
        card.addEventListener('click', riClick);
        card.addEventListener('change', riChange);
        // right below the Label option (first card of Block options)
        grid.insertBefore(card, grid.children[1] || null);
      }
      RI.card = card;
      RI.dashVer = dash.ver;
      riLoad(node);
      riRender();
    } else if (cur !== RI.lastCommitted && !typing) {
      riLoad(node);
      riRender();
    }
  }
