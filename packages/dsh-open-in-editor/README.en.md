# dsh-open-in-editor

[简体中文](README.md) | English

A **host + client** plugin: through the host `ctx.contextMenus` it registers the same "Open in" submenu entry in the session header "More" menu (`sessionHeader` target) and the session row/title menu
(`session` target) (order 500), and registers a folded "Open in" submenu plus a top-level "Copy directory" row in the workspace row "…" menu (`workspace` target, order 400). The editor catalog (35 entries), three-platform locator and
launch implementation are owned by this package; at runtime it does not depend on any client component or route of the official `open-in-app`. Application icons are read at runtime from applications
installed on this machine and inlined into the list response as data URIs; the package ships only catalog line icons plus a fallback graphic. It only hands the workspace directory path to an external
program (the session menu uses the current session workspace: worktree binding first, otherwise the session cwd from the host session list snapshot; the workspace menu contribution uses the target
workspace entry's path), **does not read or modify workspace code contents**, and does not supervise editor processes or keep a recent-open list.

This plugin is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

Prerequisites: Node `^24.22.3 || >=26.13.1` (see [.nvmrc](../../.nvmrc)), pnpm 11.x, dsh CLI `>=0.4.0-rc.1 <0.5.0`;
the GUI address `http://127.0.0.1:3080` in the example below is the default dsh web listen address (it varies with launch arguments).

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-open-in-editor build

# 装进 dsh web profile（需 dsh CLI `>=0.4.0-rc.1 <0.5.0`）
dsh plugin --profile web add ./packages/dsh-open-in-editor

# 首次装入必须重启 dsh web（bundle 变更不热重载），再打开 http://127.0.0.1:3080

# 本包装入不修改官方 open-in-app 的启用状态；两者可同时启用
```

This package only inserts its own plugin row and does not modify the official `open-in-app` enabled state; both can be enabled together — see Features for coexistence and manual disable.

Rollback:

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-open-in-editor

# 重启 dsh web 生效
```

See the [root README](../../README.md) for repository-wide install / uninstall (`install:local` / `uninstall:local`).

### npm mode

After the plugin package is published to npm, run this from any directory (no local clone or build needed):

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-open-in-editor
```

Uninstall:

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-open-in-editor
```

## Features

- **Session menu contribution**: through the host `ctx.contextMenus` it registers the same "Open in" submenu on the session row/title menu (`session` target) and the session header "More" menu
  (`sessionHeader` target) (id `dsh-open-in-editor.openWith`, order 500, the same level as the official open plugin): the parent action has no direct behavior; when the open entry is on and visible
  installed editors exist, it lists them in the effective `editorPreferences` order, keeping the default-state variant and inline icon on editor rows; with no visible editor it shows neither the parent
  nor an empty submenu. "Copy directory" is not inside the submenu but a top-level row of each of the three menus, controlled solely by `showCopyDirectory`. In the session header target the parent and the
  copy row each carry a separator; in the session row/title menu only the copy row carries one. The dual-target session contribution is registered while `showMenuItems` or `showCopyDirectory` is on and
  removed when both are off; session open entries are provided only through these two host menu targets.
- **Coexistence with official open-in-app**: this package neither modifies the official plugin's enabled state nor writes its disable configuration; when both are enabled, the official and this package's
  session open entries appear together in the session header "More" menu and the session row/title menu, all visible, expandable and executable without overwriting each other (no fixed relative order is
  required), and the official file tree, document preview, deliverables open buttons and shortcuts remain available. To show only this package's entry, disable the official `open-in-app` plugin manually
  in the host plugin list; the official disable line already materialized in a historical profile (`ui-open-in-app` with `disabled: true`) is not cleaned up automatically by this package — re-apply this
  package's patch or manually re-enable the official plugin in the plugin list.
- **Workspace menu contribution**: registers a `workspace` contribution through the host `ctx.contextMenus` (order 400) that folds editor rows into the "Open in" submenu and keeps "Copy directory" at
  the top level: the plugin's first row (the parent, or the copy row when the parent is absent) carries a separator, and the copy row carries another one when the parent and copy row appear together. The
  "Workspace menu open entry" switch (`showWorkspaceMenu`) controls only the parent and the "Copy directory row" switch (`showCopyDirectory`) only the copy row; when both are off the whole contribution
  is not registered.
- **Installed app visibility and order**: `editorPreferences` stores the visibility and order of installed apps; the settings card table lists only apps installed on this machine, with a per-row "Show"
  switch and move up / move down (the first row cannot move up, the last row cannot move down), and a block-level "Restore default" that clears the preference. Installed apps not written into the
  preference are appended in catalog order and shown by default; ids that are not installed or not in the catalog are ignored, and duplicate ids take the first occurrence.
- **Editor catalog**: 35 entries: the first 34 match the official `open-in-app` 34 entries in items and order exactly (including the generic `terminal`, with `cursor` before `vscode`), with Qoder
  appended last. There is no grouping or in-group deduplication: when several applications of the same editor family or terminal family are installed, each shows its own row (for example, `terminal`
  and `ghostty` both appear on macOS). Menu items and the settings card table take their order from the effective `editorPreferences`, appending unlisted items in catalog order and showing them by
  default. On macOS `terminal` is always treated as installed by the official definition; on other platforms it appears only when the application can be located. Whether the
  Qoder row appears is decided only by installed detection, with no separate switch. Installed detection uses each platform's locator chain with first hit wins; if the whole chain misses, the row does
  not appear (treated as not installed); detection and launch share the same source.
- **Default editor and default state**: the default editor is the last successfully opened editor; the record is persisted server-side through the host persistence capability, so the menu, page refresh
  or host restart still marks that row as default. When there is no record, the record is empty, or the recorded editor is not in the current list, no entry is default (it never falls back to marking
  the first entry as default). After a successful open the frontend updates the default marker immediately; a failed or rejected open does not change the record. When the host does not provide the
  persistence capability or reads/writes fail, it degrades silently: menus and opening still work and no entry is default. The old browser local memory (`dsh.open-in-editor.openInApp.lastApp`) is
  removed and not migrated.
- **Copy directory and failure feedback**: all three menus provide "Copy directory" as a top-level row, controlled solely by `showCopyDirectory` (on by default) and independent of the open entry
  switches: the session menu contribution copies the current session workspace path, the workspace menu contribution copies the target workspace entry's own path. Action failures are surfaced by the host
  (opening failure calls `contextMenus.notify`, copy failure uses the action `failureLabel`); the cross-plugin reusable `OpenInAppMenu` component (the `openInEditorMenu` service, including its use in the
  `dsh-git-worktree` dialog) closes on success and shows an inline prompt in the current language while staying open on failure.
- **Editor icons**: the list response inlines the installed application's icon (PNG/SVG data URI) in each entry; when it cannot be obtained or extraction fails, `icon` is `null` and the UI falls back to
  the bundled line icon (or the generic fallback shape when there is no dedicated line icon) — the UI always shows a visible icon, never an empty box, and never logs `console.error`; there is no
  standalone icon route and the client makes no standalone requests for icons.
- **Full internationalization**: zh / en dictionaries following the application language.

### Usage

1. Open a session with a workspace directory and choose the "Open in" submenu from the session header "More" menu or the session row/title menu.
2. The submenu lists visible installed editors in the effective `editorPreferences` order (selecting one opens the current **workspace path** with that editor; there is no in-group deduplication, e.g.
   when both VS Code and Qoder are installed both appear). "Copy directory" is a top-level row of that menu writing the current session workspace path to the clipboard; with no visible installed editor
   the "Open in" parent is not shown and only "Copy directory" remains at the top level.
3. In the workspace row "…" menu, editor rows are folded into the "Open in" submenu and "Copy directory" is likewise a top-level row (copies the target workspace entry's own path); the two are controlled
   by the "Workspace menu open entry" and "Copy directory row" switches respectively.

### Internationalization

Full i18n: follows the application language (Settings → General → Language), taking effect immediately on switch without reload. All user-visible text (settings card, menu entries, error messages)
switches with the current language; error messages are generated by mapping stable error codes returned by the local service in the current language.

### Security model

- External processes are always launched via a `child_process.execFile` argument array: **never through a shell and never by string concatenation** (no injectable shell surface); at launch the
  environment is scrubbed and only a safe whitelist of variables is passed.
- The open path is resolved from the session workspace (explicit `path` → worktree binding (`worktreeSessionLookup`) → session cwd (the `sessionCwd` injected from the host `ctx.sessions.list` snapshot); a
  missing or failing worktree peer counts as a miss and falls through without error); in the session menu the open path equals the copy path (same definition); the workspace menu contribution does not do
  this resolution and takes the target workspace entry's path directly for both opening and copying.
- Only the workspace directory path is handed to the external program; no code contents are read or modified.

## Configuration

Settings page → plugin configuration area "Open in Editor" card, or edit the `heavenzhen999-dsh-open-in-editor` namespace in `$DSH_HOME/settings.yaml` directly (`$DSH_HOME` defaults to `~/.dsh`; when
a custom `DSH_HOME` is set the path follows it):

| Field               | Type    | Default | Description                                                                                                                       |
| ------------------- | ------- | ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `showMenuItems`     | boolean | `true`  | Settings label "Session menu open entry": show the "Open in" submenu (visible installed editors only) in the session header "More" menu and the session row/title menu; when off, neither menu shows this entry and the "Copy directory" row is unaffected |
| `showWorkspaceMenu` | boolean | `true`  | Settings label "Workspace menu open entry": show the "Open in" submenu in the workspace row "…" menu; when off, this entry is hidden and the "Copy directory" row is unaffected |
| `showCopyDirectory` | boolean | `true`  | Settings label "Copy directory row": show the top-level "Copy directory" row in all three menus; when off, none of them shows the row and the "Open in" entry is unaffected |
| `editorPreferences` | array   | `[]`    | Settings label "Editor visibility and order": visibility and order of installed apps (items `{ id, visible }`); an empty array shows all installed apps in catalog order, ids that are not installed or not in the catalog are ignored, and duplicate ids take the first occurrence |

The four keys are independent: the dual-target session contribution (`session` and `sessionHeader`) is registered while `showMenuItems` or `showCopyDirectory` is on and removed when both are off; the
workspace contribution is registered while `showWorkspaceMenu` or `showCopyDirectory` is on and removed when both are off; `editorPreferences` only affects the order and visibility of the submenu and the
table. All three kinds of change are observed through the settings snapshot, so contribution remounts or re-resolution happen only when a related switch or the preference changes, and the next opened menu
reflects the new value without restarting the host or session. The card shows three boolean field rows on top (shared field row: label above the control, control in the row, a persistent "Restore default"
text button on the right, disabled when the value equals the default) and the installed-app table below (installed apps only, a per-row "Show" switch and move up / move down, the first row cannot move up
and the last cannot move down, a block-level "Restore default" clearing the preference, plus loading, empty, error and read-only states). Editing only changes the draft, the single save entry is the action
row at the bottom of the host configuration page: the table draft and boolean fields are written in one save, and a failed save produces no partial write; the card does not render its own header, version
row or save row.

```yaml
# dsh-open-in-editor 配置片段（$DSH_HOME/settings.yaml）
heavenzhen999-dsh-open-in-editor:
  showMenuItems: true
  showWorkspaceMenu: true
  showCopyDirectory: true
  editorPreferences: []
```
