# Changelog

## 1.8.0

_Form bodies for API requests._

- **Form view for the API block.** In Request Body > Raw, a **Text / Form (multipart)** switch appears. In Form view you add fields as name and value, like `curl -F name=value`, and ghostKit writes the multipart text and sets the `Content-Type: multipart/form-data; boundary=...` header for you. The block stores it as an ordinary raw text body (`text/plain`), so there is nothing new for the dashboard to accept or drop on save; when the block is opened again, the fields are read back from that text. Each field also has a **Type** (its own `Content-Type`, like `curl -F 'data=...;type=application/json'`; leave it empty for none, or pick or type any type), and the value gets a full-width box. The view uses the API editor's own look (the Key-Value rows, red delete badge, switch and Add button), and each value box is the dashboard's variable field, with its `{ }` picker and `{` autocomplete. In Form view, the JSON help line and **Validate JSON** button under the box are hidden. Plain text only: no files. A body that holds a file part or anything else that isn't a simple form is shown as text and left alone. Nothing is written until you type a field, so switching to Form doesn't erase an existing text body until then. Values can hold `{variables}` and several lines. Edited blocks get the "Modified with ghostKit" note. Turn it off with `formBody` in the settings window.

## 1.7.1

_Block colour in Multi-edit, the note on buttons, and the windows on phones._

- **Note on every block.** Blocks whose panel has no Block options section (buttons, for one) now show "Modified with ghostKit" at the end of the scrolling settings, above the Delete Block bar.
- **Block colour in Multi-edit.** A colour row (Keep, None and the builder's eight colours) sets the canvas colour of all selected blocks. It writes `block_colour` on the block, the same key the builder's own Colour option uses; None removes it; Undo puts back what was there. It works even when the blocks share no text setting.
- **Windows on phones.** ghostKit's windows follow the visible screen height (so the browser's address bar no longer cuts them off), use less padding, and keep the preview pinned just above the buttons with a visible border and room for a few lines.

## 1.7.0

_A mark on changed blocks, and more settings in Multi-edit._

- **"Modified with ghostKit" note.** When ghostKit writes to a block (Run if, Multi-edit, message variable, lookup table and its filters), it adds `ghostKit: [...]` to the block's `node_options`, the same place the builder keeps the block's title and description. The builder keeps those through save and load, so the mark stays; a small "Modified with ghostKit" line (hover for what changed it) then shows at the bottom of the block's options. Blocks without a `node_options` object are left unmarked, because the builder treats those as blocks saved without their settings. Copy and paste carries the mark along.
- **Multi-edit lists more settings.** It no longer lists only the settings every selected block has filled in. When the selected blocks are all the same kind, it also offers, under "Other settings of this kind of block", settings only some of them have ("set on 2 of 3") and settings that other blocks of that kind in the same builder have. Typing one adds it to every selected block, and Undo removes it again from the blocks that didn't have it. The dashboard keeps no list of what a block can hold (each form is written by hand), so a setting nobody has filled in anywhere can't be offered. Mixed kinds still show the shared settings only, and only text and number settings are offered.

## 1.6.1

_Selectable choices, one Builder group, and new variables on import._

- **Shorter messages.** The messages with Undo now say only what happened ("Duplicated.", "Edited.", "Imported.") and Undo answers "Undone." (or "Undone, except N you changed."). Details stay in the previews.
- **Selectable choices.** Replace / Add to the end in Block JSON and in Export / Import are now segmented buttons, the same as the part settings, instead of plain radio buttons. "Also use the name and description" is a Yes / No pair.
- **One Builder group** in the ghostKit settings. Block JSON now sits with Loop back and Multi-edit, and the window groups rows by name so a group can't appear twice.
- **Export / Import carries the variables the settings use.** Like a command share does with its custom variables: Export writes the full Data Storage variable (name, reference, type, default value, description and every other property as set up) for each variable the settings save into, without the ids of your bot or the module that made it. Import adds the ones the bot doesn't have yet exactly as they are, the same way the command importer does (the bot then needs saving; the toast says so), and leaves a variable alone when the bot already has one with that reference. The preview lists what is added and what already exists, and Undo removes the variables it added (unless you changed them since). A setting that uses `name:key` of an object variable brings the whole variable. Export tells you when a used variable isn't on the bot. A switch in the window turns adding off. Older exports still import.
- Nothing is made up from setting names any more: variables are only ever the ones from the file. (The "make new variables" option from the first draft of this version was removed.)

## 1.6.0

_Block JSON: copy and import a message in the shape the message block stores._

- A **Block JSON** button next to Copy JSON in both message builders (classic and Components V2). The builders' own Copy / Paste JSON use a Discord-like shape; this one uses what the block itself stores, which is also what a variable holding a message must contain.
  - Classic: `{ "content", "embeds": [{ title, description, author{name,url,icon_url}, color "#hex", footer, footerIcon, timestamp, image{url}, thumbnail{url}, fields[], timestamp_variable }] }`.
  - Components V2: `{ "useComponentsV2": true, "componentsV2Data": { "version": 2, "components": [{ id, type, parent_id, data }] } }`. A bare `{ "version": 2, "components": [...] }` is read too.
  - **Copy** as formatted or compact JSON. **Import** shows what the JSON holds, any warnings and problems (missing parents, duplicate ids, parts in the wrong place, more than 40 parts, section limits), then replaces the message or adds to it (ids that clash are renamed).
  - The classic import also accepts Discord-style input (a numeric colour, `footer` as an object) and fills in missing keys. The classic import offers Undo.
  - Buttons and menus are blocks on the canvas, so they aren't copied or imported. Importing a V2 message with Replace removes the current buttons and menus, exactly like the builder's own Paste JSON; the builder's Undo button reverts a V2 import.
  - Anything that looks like a bot token stops the copy.
- New feature switch: `blockJson` (also in the ghostKit settings window). Experimental.

## 1.5.0

_Undo, full previews, a settings window, and Export / Import for modules._

- **Undo.** After Duplicate with placeholders (settings and variables), Multi-edit and an Import, a message appears at the bottom with an **Undo** button for 30 seconds. Undo only touches what ghostKit changed: a copy, variable or setting you edited afterwards is left alone and counted in the message. An import is only undone if you haven't changed the module since.
- **Full before / after previews.** Multi-edit now lists every selected block with each setting as old → new (and "no change" where nothing changes), in a box you can scroll. The duplicate windows for settings and variables list every copy instead of the first few.
- **ghostKit settings.** A small gear in the bottom-left corner (or **Ctrl+Alt+G**, or `ghostKitSettings()` in the console) opens a window with a switch for every ghostKit feature. What you switch is saved in this browser (`mh.features`) and applies after the page reloads. "Back to defaults" clears it. The gear itself can be switched off; the shortcut still works.
- **Export / Import for Module Maker.** An **Export / Import** button in the Module Maker header. Export writes the name, description, every section with its settings and the new variables they use, as a file or as copied JSON. Commands, events, ids of the module or bot are not included, and an export that contains something shaped like a bot token is refused. Import checks the JSON (format, ids, 40-letter names, 350 settings) and shows what it holds before doing anything, then either replaces the current settings or adds them after them (ids that clash are renamed and the rules and boxes that point at them follow). Experimental.
- **Fixed:** opening Duplicate with placeholders a second time on the same setting could read the module as it was before the first one, so ids of copies you had just made looked free, or the copies couldn't be written. ghostKit now always reads the copy of the component that is on screen.
- New feature switches: `undoToast`, `moduleIO`, `settingsButton`.

## 1.4.2

_Performance: fewer freezes in the Module Maker settings panels on slower devices._

- When a change touches many part panels (for example renaming one toggle or choice, which every other panel lists in its condition dropdown), ghostKit used to rebuild all of them in one go. It now rebuilds a few at a time, panels you have open first, and carries on a moment later. Nothing is changed about what the panels contain.
- On an emulated phone (6x slower CPU) with 24 parts: the longest freeze dropped from about 120 ms to about 57 ms, and the number of panel rebuilds fell by about a fifth. Panels further down may take a few extra frames to catch up after a big change.

## 1.4.1

- **Loop-back from buttons.** A button (and a select menu or one of its options) can now connect back to a block further up. They were left out of loop-back by mistake: a click starts a new run at the target, so it can't loop on its own. This also covers buttons inside Components V2 messages. Found with a real template: "Post an introduction" could not go back to the channel check.

## 1.4.0

_Data Storage: **Duplicate with placeholders** for variables (experimental), and an icon on the builder's Multi-edit button._

- Open a variable and press **Duplicate with placeholders** under the dashboard's own Duplicate. Say how many copies and what the original's number is. The name and (optionally) the reference can use `{{number}}` (the original is 1, copies get 2, 3 …) and `{{index}}` (always one less than the number). A reference left empty is made from the name the way the dashboard does it (lower case, up to 32, letters, numbers and _).
- Copies keep the original's settings and start empty (stored values are not copied), go right below the original in the list, and are checked for clashing references and names over 32 letters before anything is written.
- Switch it off with `variableDuplicate: false` in `FEATURES`.
- The Multi-edit button in the builder toolbar now has a pencil icon like the other buttons.

## 1.3.0

_Builder: **Multi-edit** (experimental). Select two or more blocks and a Multi-edit button joins the toolbar, next to Duplicate Blocks._

- The window lists the settings **every selected block has** (same name, same kind of value, text or number; settings inside a block's own object are included as "operation › variable"). Only the ones you type in are changed; everything else is left alone.
- `{{number}}` counts through the selection, left to right and then top to bottom, starting from the first block (1, 2, 3 …), and `{{index}}` is always one less (0, 1, 2 …). "First block is number" changes the start.
- A number setting stays a number (a result that isn't a number is refused). The builder's own bookkeeping and `type` / `kind` settings are never offered. A setting that only accepts certain words can break a block if you type something else.
- Switch it off with `multiEdit: false` in `FEATURES`.

## 1.2.0

_Module Maker: two experimental tools for settings, made for an admin-side "create your own panels" layout (a list where admins add a panel, and each panel's own settings appear only once it exists). Whether the server keeps the new rule on a custom module is not confirmed yet, so check after saving and reload._

- **Show when: "has a card where".** For a list (group) setting, the rule's "how" menu gains "has a card where (ghostKit)". Pick a part of the list and a value: the setting shows while any row has that part set to that value. The dashboard already knows this rule (the built-in Sticky module uses it) but hides it. A number part set to "fills itself with the next free number" gives each row its own number to wait for.
- **Duplicate with placeholders.** A new button under the setting's own Duplicate. It asks how many copies and what the original's number is, then fills `{{number}}` (the original is 1, copies get 2, 3 …) and `{{index}}` (always one less than the number: with the original as 1, it is 0 and copies get 1, 2 …) in the id, variable, name, help text, starting value, text, link and the values of its Show when rules. Copies go right below the original, in the same section or box, counting on from the original. A setting that has its own new variable gets a new variable per copy. Ids and variables that clash are refused.
- Switch it off with `fieldTools: false` in `FEATURES`.

## 1.1.0

_Module Maker: a **Rows** box under the parts of a group (experimental). Found by reading the bundles: the built-in modules' group fields accept more than the Module Maker lets you set. Whether the server keeps these on a custom module is not confirmed yet, so check after saving and reload. The fewest/most rows and full width are not repeated here, because the Module Maker already has them._

- **What a row is called** (`noun`): one and many, lower case letters and spaces, up to 24. The Module Maker's own preview already uses it ("Add a reward").
- **No two rows can share** (`unique_part`): pick a Words, Number, Channel, Role or One choice (list) part.
- **Name a row by** (`id_key`): another part that names the row.
- Switch it off with `groupSettings: false` in `FEATURES` if the server turns out to drop these.

## 1.0.0

_First stable version. The Module Maker and builder features from 0.3 to 0.13 are treated as the 1.0 feature set; the script behaves the same as 0.13.0._

- **Source split into modules.** `src/` now holds plain JavaScript modules, bundled by esbuild into the single userscript. No behavior changes.
- **GitHub Actions.** A build check runs on every push and pull request. Pushing a `v*` tag builds and publishes a GitHub Release with the minified `ghostkit.user.js` and a readable (unminified) `ghostkit.readable.user.js`.
- **Auto update.** The header now has `@updateURL`, `@downloadURL`, `@homepageURL` and `@supportURL`, pointing at the latest release.
- The version in the header is read from `package.json`.

## 0.13.0

_Part settings are faster: a part's box is rebuilt only when that part (or an on/off or choice part its condition can use) changes, not every box on any change; idle passes do nothing when the part list hasn't changed; changes show up in the same frame as the dashboard's own redraw; the on/off and platform switches react at once; the list of the module's other lists is looked up once every few seconds instead of on every rebuild._

_Part settings redesigned: Key / Label rows for options (add, move up/down, remove; a half-filled row is kept until it is complete), a Ready / Needs… status, pill buttons and segmented switches instead of checkboxes, a sentence-style condition ("Show this part [Mode] when it is [Easy] [Hard]"), optional settings folded away with a count of how many are set. Amounts has no starting value (the dashboard drops it), so there is no box for it._

_The on/off choices in the part settings are pill buttons (a ticked pill is filled blue), because the dashboard hides native checkboxes and you couldn't see what was selected._

- **Module Maker: settings under every group part.** Each part of a list-of-cards / table field gets a small box under its name and kind, written through the editor's own state so the dashboard's Save sends it:
  - **Needed to save** (shown straight away, red when missing): the **options** of Choices, Triggers, One choice and One choice (list) (one per line, `id: Label` or just `Label`, up to 25); the **list** a "One of another list" part picks from (suggests the module's other lists); the **platform** (Twitch or YouTube) of Streamer or channel.
  - **More settings** (folded): **Show this part only when** an on/off or choice part is set to one or more values (`when`); **Starts as** for text, lines, number, a wait, time of day, on/off, one choice and choices; smallest and largest for numbers and waits (seconds); the **most** for roles, channels, members, reactions, choices, triggers, and the longest for text and lines; channel types for Channel and Channels; ping roles; fill the next free number; the part of the other list to show for a card part.
  - Turn it off with `partSettings: false` in `FEATURES`.

## 0.12.0

- **Module Maker: "Advanced message" block.** The block list now has a second message block right after Message, in the same group (Words). Message uses the older `embed` editor, which only lets you set up a legacy message; Advanced message uses the `message` editor, which does both. The dashboard already ships this block but keeps it hidden, so ghostKit just un-hides it and renames it the first time the dashboard filters the list (the filter hook removes itself straight after). It shows up in the "add a block" screens and in a block's Block dropdown. Turn it off with `advancedMessage: false` in `FEATURES`.
- **Module Maker: the other hidden blocks are shown too**, each in its own group next to its relatives: Pick several channels, Pick a voice channel and Pick a category (Discord, after Pick a channel); Pick several roles (after Pick a role); Pick several members (after Pick a member); Write a message (Words, after Short text); Times of day, Days of the week and Dates (Numbers, after Time of day / A date). The dashboard uses all of these in its own modules; ghostKit just stops hiding them. I couldn't check that the server saves every one of them from a custom module.
- **Module Maker: every part kind is selectable.** A group's part kind picker offered 6 kinds and showed a hidden one only for a part that already had it. It now lists all 22 the dashboard accepts: the 6 plus Roles, Lines, Amounts, Channels, Reactions, Members, One choice, One choice (list), Choices, A wait, Time of day, Date and time, Triggers, Message, One of another list, Streamer or channel. Note: the part editor has no boxes for the extra settings some kinds need (the options of One choice / Choices / Triggers, the list for One of another list, the platform for Streamer or channel), so those kinds may be refused on save. Turn it off with `partKinds: false` in `FEATURES`.

## 0.11.0

_Debugging: `ghostKitStats()` in the browser console shows how much time ghostKit's own passes have taken (`ghostKitStats(true)` also resets it)._

_JSON editor: the box now disappears in the same frame when the variable type is switched away from object (the grace period only applies to passing re-renders)._

_JSON editor: reads the variable from React's shared update queue instead of the fiber copy it happened to reach. That copy can be one render behind, which made the count flip between two values and kept the box busy rewriting itself (slow Add/Remove, flicker) inside the builder._

_JSON editor: the property count is centred beside Add property; large objects (hundreds of properties) are cheaper to follow (the box only re-reads the variable when it changes, and the Add property button is found without scanning every row); the box is found anywhere on the page and put back in the same frame if the dashboard re-creates its fields (the Data Storage tab inside the builder), keeping any unapplied text._

- **JSON editor for object variables.** In the Data Storage variable editor, object variables get a JSON box under the starting properties: `{ "key": "value" }`. Values can be text, numbers or true/false and are stored as text; nested objects and lists are refused. Same limits as the dashboard (100 properties, keys cleaned up the same way). Apply JSON writes into the editor's own state, so the dashboard's Save works as usual. The box follows the dashboard's fields until you edit it; Reset reloads from the fields. A small gray count of the properties sits beside Add property. The dashboard's Add property button stops at 100 on screen only (saving and storing more works fine), so past 100 ghostKit adds the row itself, and the JSON box accepts up to 1,000 properties (BotGhost's own limit of 1,000 starting entries). Collections of objects are left alone: the dashboard's own JSON button already covers them.

## 0.10.0

_Delete buttons for Else blocks are added and removed in the same frame as the dashboard's own render (no flash of two buttons), and the desktop row sits inside Block options with the dashboard's spacing._

- **Loop-back:** an Else (or If) branch can no longer connect straight back to the comparison block it belongs to. Looping back to a block further up still works.
- **Else blocks can be deleted.** The Delete Block button now shows for Else blocks (built from the dashboard's own markup: the "Delete block" row under Block options on desktop, the footer button in the mobile sheet, and the round red trash button on the mobile canvas), and the Delete key works on a selected Else. Deleting goes through the dashboard's own delete routine, so connections, the confirmation prompt and undo behave as for any other block. A comparison block without an Else is valid; the dashboard's saver already handles it.

## 0.9.0
- **Loop-back connections.** You can now connect a block's output to a block that comes before it, so the flow loops. It still refuses to connect a block to itself.
- The builder's own handler stays in charge. When it refuses a connection, the addon checks that the target is somewhere before the source, that the source's output is free (one connection out of a block, or out of each success/error handle), that the target is a normal action or condition block (not a form) and that the builder is editable, and then adds the connection the same way the builder does.
- Turn it off with `loopBack: false` in `FEATURES` at the top of the script.

## 0.8.0
- **Removed the redirect patch** (added in 0.5.0, reworked in 0.6.x) now that the run-time hook from 0.7.0 does the job reliably. This takes out the code that fetched and rewrote the dashboard's checker file, the `@grant unsafeWindow` and in-page injection, the synchronous request at page start, the automatic page reload, and the amber "4-filter check is still on" note. The header is back to `@grant none`.
- The hook is now the only mechanism: it drops the "Only 4 filters are read" problem when the checker reports it. Nothing about the filter editor or the 8-filter limit changed.
- `mhRunIf.check()` now only returns `{ hook: { on, skipped } }`. `live`, `state`, `at` and the rest no longer exist.

## 0.7.0
- **Reliable fix for the "Only 4 filters are read" block.** The script no longer depends on beating the dashboard to its checker file. It now hooks `push()` at run time and drops that one problem when the checker reports it, so it works whenever the script starts, even after the dashboard has loaded. Other problems are untouched.
- The redirect patch from 0.5.0 is still there as a second layer. The automatic page reload and the amber "4-filter check is still on" note are off while the hook is active.
- `mhRunIf.check()` shows `hook: { on, skipped }`; `skipped` counts how many times the problem was dropped.

## 0.6.1
- Starting before the dashboard loads its checker file is a race, and Firefox sometimes loses it. If the patch turns out ignored right after a page opens (nothing edited yet, not in the builder), the page now reloads itself, at most twice per tab, until it wins.

## 0.6.0
- **Starts early on Firefox.** The script now declares `@grant unsafeWindow` instead of `@grant none`. Tampermonkey starts a granted script at the very beginning of the page, while a `@grant none` script was starting after the page had begun loading (which made the filter-check patch get ignored). The early part only injects the script's own code into the page, where it runs exactly as before. If the page refuses inline scripts, it runs in the manager's sandbox instead, without the filter-check patch.

## 0.5.3
- `mhRunIf.check()` now also reports `sync` (whether the patch was applied at the very start of the page, or why not), `boot` (what the page looked like when the script started) and `remembered` (the chunk it has verified). Diagnostics only; nothing else changed.

## 0.5.2
- Fixed the filter Field box showing "You have no collections of objects yet": the script found the dashboard's "Pick a field" component by its minified export name, which changes between dashboard builds. It now finds it by what the component does (same for the variable field), and falls back to a plain box if it can't.
- The patch check now confirms the patch with a marker in the patched copy instead of comparing modules, and runs on every dashboard page, not only after opening a block.
- `mhRunIf.check()` now also shows `at` (whether the patch went in `early` or `late`), `supports` (whether the browser supports import maps) and `scriptsBefore` (how many dashboard scripts had loaded first), to help find why a patch is ignored.

## 0.5.1
- Fixed the "is the patch really working" check. `mhRunIf.check()` could report `live: false` even when the patch was active. It now checks by itself and retries for a few seconds after page load.

## 0.5.0
- **Lifts the dashboard's "Only 4 filters are read" check to 8**, so blocks with 5 to 8 filters can be saved. It serves a patched copy of the dashboard's checker file through an import map, so the script now runs at `document-start`.
- Remembers a checker file it has already verified, so the patch applies from the start of later page loads. After a dashboard update, the first load may need one reload.
- If anything fails, nothing is changed. The filter editor shows a note when the check is still active.
- Waits for the patch before loading the dashboard's own field components, so the two don't conflict.

## 0.4.1
- The "Fix a filter" badge only shows while one of your filters is really incomplete.
- Matched the dashboard's sizes: 32px buttons with 12px text, a 28px remove button, and its gray note colour.
- Plus icon on Add buttons and trash icon on remove buttons (filters and Run if). The Run if card icon has explicit dimensions so it can't render oversized.
- The "Is empty or…" note appears only once there is a filter.
- The filter Field box uses the dashboard's "Pick a field" dropdown, filled from the chosen collection's fields, with a text box as fallback.

## 0.4.0
- **Up to 8 filters in "Only rows where"** on Look up in a table, with an "N of 8" counter. The limit comes from the dashboard's matching code. The dashboard's own editor cut the list back to 4 on every edit, so the addon replaces it.
- The "A collection of objects" typed-field editor (Collection, Key field, Value field) is switched off, because the server only accepts data storage references. The code stays behind a flag.

## 0.3.1
- "Add a condition" is grayed and disabled at the maximum instead of disappearing.
- "Remove all" asks for a red confirmation first.
- Applying `[]` in the JSON editor switches Run if off.

## 0.3.0
- **Run if editor** (`run_if`) in Block options: a switch, up to 10 conditions (`has a value`, `is empty or false`, `is one of`, `is not one of`) and an "Edit as JSON" view. It sits under the Label card, and skipped block types show nothing.
- **Message variable text box** on Send or Edit a Message with "From your website": type a variable instead of only picking one.
- **Dashboard-native fields:** the `{ } Variables` pill on labelled fields, the inner `{ }` button on unlabelled ones, and the dashboard's own `{` autocomplete. Plain inputs are used if the dashboard's components can't be loaded.
- Reads builder state from the page and saves through the dashboard's own save path.
- GPL-3.0-or-later licence and a pixel-ghost icon. Renamed from "BotGhost Addon" to "BotGhost Addons", and later to ghostKit.
