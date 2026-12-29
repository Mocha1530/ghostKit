# ghostKit

<img src="assets/icon.png" alt="ghostKit icon" width="64" height="64">

Extra controls for the [BotGhost](https://botghost.com) **command builder** and **event builder**. It adds things the dashboard can do but doesn't let you set, and it replaces a few "pick from the list only" fields with fields you can also type into.

> Unofficial. Not made by or affiliated with BotGhost. It only changes what you see and edit in your own browser, and nothing is saved until you press **Save** in the builder, as usual.

## Module Maker: part settings

Every part of a group field gets a settings box: the options for Choices / Triggers / One choice, the list for "One of another list", the platform for Streamer or channel, plus "show only when", limits and a starting value. `partSettings: false` in `FEATURES` turns it off.

## Module Maker: group rows (experimental)
Under the parts of a group there is a **Rows** box: what one row is called, a part no two rows can share, and a part that names the row. These come from the built-in modules, so the server might ignore them on a custom module; save and reload to check.

## Module Maker: panels for admins (experimental)
Two tools for letting admins create their own panels, each with its own settings:
- **Show when: "has a card where"**. For a list setting, a rule that waits for a row with a given value (for example a `slot` number part).
- **Duplicate with placeholders**. Copies a setting several times right below the original, with `{{number}}` (the original is 1, copies get 2, 3 ...) and `{{index}}` (always one less than the number: with the original as 1, it is 0 and copies get 1, 2 ...) filled in per copy.

Together: a list "Panels" where admins add a row, and one set of settings per slot that shows only while that slot has a row. The server might ignore the new rule on a custom module; save and reload to check. `fieldTools: false` in `FEATURES` turns both off.

## API block: Form body (experimental)
In the API block's Request Body > Raw, a **Form (multipart)** switch lets you add `name` / `value` fields (like `curl -F`). ghostKit writes the multipart text into the raw body and sets the Content-Type header with its boundary. Text only, no files. `formBody: false` in `FEATURES` turns it off.

## Builder: Multi-edit (experimental)
Select two or more blocks and press **Multi-edit** in the toolbar. It lists the text and number settings every selected block has and writes what you type into all of them. `{{number}}` (1, 2, 3 ...) and `{{index}}` (0, 1, 2 ...) count through the selection, left to right then top to bottom. `multiEdit: false` in `FEATURES` turns it off. A colour row sets the block colour of all of them at once.

## Data Storage: duplicate variables (experimental)
In a variable's window, **Duplicate with placeholders** makes several copies at once. The name and reference take `{{number}}` (2, 3, 4 ... for the copies) and `{{index}}` (one less). Stored values are not copied. `variableDuplicate: false` in `FEATURES` turns it off.

## Module Maker: Export / Import (experimental)

An **Export / Import** button in the Module Maker header saves a module's name, description and sections (with the new variables they use) as JSON, as a file or copied, and loads such JSON back. Import shows what the JSON holds first, then replaces the current settings or adds them after them, renaming ids that clash. The variables the settings use travel with the file (full Data Storage definition: name, reference, default value, and so on) and are added to the bot on import if it doesn't have them, like a command share. The bot is then saved with the dashboard's own Save button, because a module can only be saved once its variables are. Commands, events and ids of the module or bot are never exported, and an export that looks like it holds a bot token is refused.

## Message builders: Block JSON (experimental)

A **Block JSON** button next to Copy JSON in the classic and the Components V2 message builders copies and reads the message in the shape the message block stores (and a variable holding a message needs), instead of the Discord-like shape of the builders' own Copy / Paste JSON. Import previews what it holds and checks it first. Buttons and menus are canvas blocks and aren't included. `blockJson: false` in `FEATURES` (or the ghostKit settings window) turns it off.

## Undo, previews and settings

After Duplicate with placeholders, Multi-edit and Import, a message with **Undo** shows for 30 seconds. Their windows preview every change (old → new) before you apply it. A gear in the bottom-left corner (or **Ctrl+Alt+G**) opens ghostKit's settings, where each feature can be switched off. Changes are saved in this browser and apply after a reload.

## Module Maker: Advanced message block

The Module Maker's block list gets an **Advanced message** block right after Message. Message is the older embed editor (legacy messages only); Advanced message is the editor that does both. The dashboard has it built in but hidden; ghostKit shows it. Switch off with `advancedMessage: false` in `FEATURES`. The other hidden blocks (channels, voice, category, roles, members, Write a message, times, days, dates) are shown in their own groups, and a group's part kind picker lists every kind the dashboard accepts (`partKinds: false` turns that off).

## Features

### Only run when… (the hidden `run_if` setting)
Every block has a `run_if` setting that the dashboard never lets you edit. This adds it as a normal option under **Block options**, right below the block's label.

- Turn the switch on and add up to 10 conditions. The block only runs when **all** of them are true.
- Each condition has a value (a `{BGVAR_name}` variable or any text) and one of these checks:
  - has a value (not empty or false)
  - is empty or false
  - is one of (comma separated)
  - is not one of (comma separated)
- **Edit as JSON** lets you write the list by hand.
- The dashboard's own "Only runs when…" summary at the top of the block settings updates as you edit.
- Blocks that can't have a condition (root, options, groups and the like) don't show the option.

### Type the message variable
On **Send or Edit a Message**, when the message comes from **From your website**, the dashboard only lets you pick the variable from a list. There is now a **Message variable** text box above the picker, so you can type any variable such as `{BGVAR_welcome.message}`.

### More filters for Look up in a table
On **Manipulate some text** with **Look up in a table**, the "Only rows where" list stops at 4 filters. This replaces that editor with one that takes up to **8**, which is the most the dashboard's own matching code reads. It looks like the original: a field (a dropdown of the collection's fields when the dashboard knows them, otherwise a text box), how it compares, and a value that can hold variables. The dashboard's "Fix a filter" badge is only shown while one of your filters is really incomplete. Its own checker also says "Only 4 filters are read" for longer lists, so if Save ever refuses a block with more than 4 filters, please report it. The original editor also cuts the list back to its first 4 filters whenever you edit one, so with more than 4 filters the dashboard's own controls would lose some; the replacement doesn't.


### JSON editor for object variables
In Data Storage, open an object variable: a JSON box sits under the starting properties (collections of objects already have the dashboard's own JSON button). Edit it, press Apply JSON, then Save the variable.

## Deletable Else blocks
Select an Else block and use the Delete Block button (or the Delete key). A comparison block without an Else is fine; the built-in templates do the same.

## Loop-back connections
The builder refuses to connect a block to one that comes before it. The addon allows it, so a flow can loop back to an earlier block. A block still can't connect to itself, an If/Else branch can't connect straight back to its own comparison block, and the usual rules still apply: one connection out of a block (or out of each success/error handle), and no connections to a form block. Nothing in the dashboard or this script stops an endless loop at run time, so check what the server does with it before relying on it. Turn it off with `loopBack: false` in `FEATURES` at the top of the script.

### Saving blocks with more than 4 filters
The dashboard's own checker says "Only 4 filters are read" for longer lists and then refuses to save the block. The addon drops just that one warning, so blocks with 5 to 8 filters save. It does this while the page is running (by skipping that one entry when the checker adds it to its list of problems), so it doesn't matter when the script starts. Other problems are still reported. If the dashboard ever words the warning differently, the addon stops dropping it and the block is refused again; please report that.

### Real variable picker everywhere
Fields added by this script use the dashboard's own text field component:

- a **{ } Variables** button next to the label (or a **{ }** button inside the field when it has no label) opens the normal variable picker;
- typing `{` shows the dashboard's normal variable suggestions.

If the dashboard changes in a way that stops this from loading, the fields fall back to plain text inputs.

## Install
1. Install a userscript manager such as Tampermonkey or Violentmonkey.
2. Open [`ghostkit.user.js` from the latest release](https://github.com/Mocha1530/ghostKit/releases/latest/download/ghostkit.user.js) and confirm the install. The manager checks the same address for updates.
3. Open the command or event builder at `dashboard.botghost.com`, click a block, and open its settings.

## Using it
1. Select a block. The settings panel shows the new options.
2. Change what you want.
3. Press **Save** in the builder. Changes are written into the block's data, and the dashboard saves them with the rest of the command.

## Good to know
- Works the same in the command builder and the event builder, on desktop and in the mobile layout.
- The script makes no network requests of its own and sends nothing anywhere. To reuse the dashboard's field it loads the dashboard's own scripts from `dashboard.botghost.com`, which the page has already loaded.
- A condition row without a value (or without a compare value for "is one of" and "is not one of") isn't saved yet. An empty condition would stop the block from ever running.
- `run_if` is checked by BotGhost's servers when the bot runs. This script only edits the setting. Values it writes follow the format the dashboard itself understands.
- The typed message variable is saved exactly as you type it. BotGhost still decides whether they're valid when the command runs.
- BotGhost updates its dashboard often. If something stops showing up after an update, please report it.

## Troubleshooting
- **Nothing appears:** make sure the script is enabled for `dashboard.botghost.com`, then reload and select a block.
- **No `{ }` buttons, plain boxes instead:** the dashboard's scripts couldn't be reached or changed shape. Check the browser console for a line starting with `[ghostKit]`.
- Open the console and run `mhRunIf.find()` to see whether the script has found the builder, and `mhRunIf.dash()` to see whether the dashboard field loaded.

## Feedback
Found a bug or want another hidden setting exposed? Leave a message in the feedback section of this script's page.

## License
GPL-3.0-or-later. You can use, share and modify it, but modified versions you distribute must stay open under the same license.

## Repository layout
- `src/`: the source, plain JavaScript modules (`core/` shared plumbing, `features/` the builder and Data Storage features, `moduleMaker/` the Module Maker changes). `src/index.js` is the entry point.
- `meta/`: the userscript header template (`@version` is filled from `package.json`) and the license notice put at the top of the readable build
- `scripts/build.mjs`: bundles `src/` with esbuild
- `assets/icon.png`: the 128x128 pixel icon (the script embeds a 64x64 copy as its `@icon`)
- `.github/workflows/`: a build check on every push and pull request, and the release workflow
- `LICENSE`: GNU General Public License v3

## Building
```
npm ci
npm run build
```
This writes `dist/ghostkit.user.js` (minified) and `dist/ghostkit.readable.user.js` (not minified, same code) and checks nothing else; `dist/` is not committed.

## Releasing
1. Change `version` in `package.json` and add a `## x.y.z` entry to `CHANGELOG.md`.
2. Commit, then tag it: `git tag vx.y.z && git push origin main vx.y.z`.
3. The release workflow checks that the tag matches `package.json`, builds, and attaches both files to a GitHub Release. Installed copies update from there.

## Modified-by-ghostKit mark

Blocks ghostKit has written to carry `node_options.ghostKit` (a list of what changed them) and show a small "Modified with ghostKit" line in their options. It lives next to the block's title, which the builder saves and loads with the block.
