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
    // The server only accepts data storage references for the collection, so the typed Collection / Key field /
    // Value field boxes are switched off for now. The code stays in case that changes.
    lookupReference: false,
  };
