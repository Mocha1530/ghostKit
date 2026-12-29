export const MAX = 10;

  // "Only rows where" filters on Look up in a table. The dashboard stops at 4, but the shared matching code in
  // its bundles (textMatch: LIMITS.filters, applied by filtersOf) reads up to 8, so 8 is the real limit.
export const FILTER_MAX = 8;

export const FEATURES = {
    // Let a block connect back to an earlier block (not to itself).
    loopBack: true,
    // Module Maker: show the hidden "message" block as "Advanced message" next to Message.
    advancedMessage: true,
    // Module Maker: every part kind the dashboard accepts shows in the kind picker of a group's parts.
    partKinds: true,
    // Module Maker: a settings box under each group part (options, platform, list, when, limits, starting value).
    partSettings: true,
    // Module Maker: a Rows box under the parts of a group (names for a row, row limits, unique and naming parts, full width). Experimental.
    groupSettings: true,
    // Module Maker: a "has a card where" Show when option for lists, and Duplicate with {{number}} / {{$index}} placeholders. Experimental.
    fieldTools: true,
    // Builder: a Multi-edit button in the toolbar that appears when several blocks are selected. Experimental.
    multiEdit: true,
    // Data Storage: "Duplicate with placeholders" in the variable window. Experimental.
    variableDuplicate: true,
    // A toast with Undo after ghostKit's duplicate, multi-edit and import actions.
    undoToast: true,
    // Module Maker: Export / Import of a module's settings as JSON. Experimental.
    moduleIO: true,
    // The small gear in the corner that opens ghostKit's settings (Ctrl+Alt+G opens them too).
    settingsButton: true,
    // Both message builders: a Block JSON window that copies and reads the shape the message block stores. Experimental.
    blockJson: true,
    // API request block: a Form view for the raw body that writes a multipart/form-data body (curl -F style). Experimental.
    formBody: true,
    // The server only accepts data storage references for the collection, so the typed Collection / Key field /
    // Value field boxes are switched off for now. The code stays in case that changes.
    lookupReference: false,
  };

export const FEATURES_KEY = 'mh.features';

  // What the settings window can switch, in the order it lists them. (lookupReference stays off for now, so it isn't listed.)
export const FEATURE_INFO = [
    { group: 'Builder', key: 'loopBack', label: 'Loop back', desc: 'Let a block connect back to an earlier one.' },
    { group: 'Builder', key: 'multiEdit', label: 'Multi-edit', desc: 'A toolbar button to change a setting in several selected blocks at once.' },
    { group: 'Builder', key: 'formBody', label: 'Form body for API requests', desc: 'A Form view in the API block\'s raw body that writes a multipart/form-data body.' },
    { group: 'Builder', key: 'blockJson', label: 'Block JSON for messages', desc: 'Copy and import a message in the shape the block stores, in both message builders.' },
    { group: 'Module Maker', key: 'advancedMessage', label: 'Advanced message block', desc: 'Show the hidden message block in the block list.' },
    { group: 'Module Maker', key: 'partKinds', label: 'All part kinds', desc: 'Every part kind the dashboard accepts, in a group\'s kind picker.' },
    { group: 'Module Maker', key: 'partSettings', label: 'Part settings', desc: 'A settings box under each part of a group.' },
    { group: 'Module Maker', key: 'groupSettings', label: 'Rows box', desc: 'Names and unique/naming parts for the rows of a group.' },
    { group: 'Module Maker', key: 'fieldTools', label: 'Show rule and Duplicate', desc: '"Has a card where" and Duplicate with placeholders for settings.' },
    { group: 'Module Maker', key: 'moduleIO', label: 'Export / Import', desc: 'Save a module\'s settings as JSON, or load them from JSON.' },
    { group: 'Data Storage', key: 'variableDuplicate', label: 'Duplicate variables', desc: 'Duplicate with placeholders in the variable window.' },
    { group: 'ghostKit', key: 'undoToast', label: 'Undo messages', desc: 'A message with Undo after Duplicate, Multi-edit and Import.' },
    { group: 'ghostKit', key: 'settingsButton', label: 'Gear button', desc: 'The small gear in the corner. Ctrl+Alt+G opens these settings even when it is off.' },
  ];

export function saved() {
    try { const v = JSON.parse(localStorage.getItem(FEATURES_KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (err) { return {}; }
  }

export function saveFeatures(over) {
    try {
      const keep = {};
      Object.keys(over).forEach((k) => { if (FEATURE_INFO.some((i) => i.key === k) && typeof over[k] === 'boolean' && over[k] !== defaults[k]) keep[k] = over[k]; });
      if (Object.keys(keep).length) localStorage.setItem(FEATURES_KEY, JSON.stringify(keep)); else localStorage.removeItem(FEATURES_KEY);
      return true;
    } catch (err) { return false; }
  }

export const defaults = { ...FEATURES };

  // What you switched in the settings window is applied before anything else reads FEATURES.
(() => { const o = saved(); Object.keys(o).forEach((k) => { if (FEATURE_INFO.some((i) => i.key === k) && typeof o[k] === 'boolean') FEATURES[k] = o[k]; }); })();
