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
    // The server only accepts data storage references for the collection, so the typed Collection / Key field /
    // Value field boxes are switched off for now. The code stays in case that changes.
    lookupReference: false,
  };
