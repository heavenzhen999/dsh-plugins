# dsh-open-in-editor

[简体中文](README.md) | English

A **host + client** plugin: through the host `ctx.contextMenus` it registers the same "Open with" submenu entry in the session header "More" menu (`sessionHeader` target) and the session row/title menu
(`session` target) (order 500), and registers open rows and a copy row in the workspace row "…" menu (`workspace` target, order 400). The editor catalog (35 entries), three-platform locator and
launch implementation are owned by this package; at runtime it does not depend on any client component or route of the official `open-in-app`. Application icons are read at runtime from applications
installed on this machine and inlined into the list response as data URIs; the package ships only catalog line icons plus a fallback graphic. It only hands the workspace directory path to an external
program (the session menu uses the current session workspace: worktree binding first, otherwise the session cwd from the host session list snapshot; the workspace menu contribution uses the target
workspace entry's path), **does not read or modify workspace code contents**, and does not supervise editor processes or keep a recent-open list.

This plugin is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

Prerequisites: Node `^24.22.3 || >=26.13.1` (see [.nvmrc](../../.nvmrc)), pnpm 11.x, dsh CLI `>=0.3.0-rc.1 <0.4.0`;
the GUI address `http://127.0.0.1:3080` in the example below is the default dsh web listen address (it varies with launch arguments).

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-open-in-editor build

# 装进 dsh web profile（需 dsh CLI `>=0.3.0-rc.1 <0.4.0`）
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

- **Session menu contribution**: through the host `ctx.contextMenus` it registers the same "Open with" submenu on the session row/title menu (`session` target) and the session header "More" menu
  (`sessionHeader` target) (id `dsh-open-in-editor.openWith`, order 500, the same level as the official open plugin): when any editor is installed, it lists all installed editors in catalog order and ends
  with one "Copy directory" row, keeping the default-state variant and inline icon on editor rows; when none is installed, it provides only "Copy directory" and shows no empty submenu. The parent action
  has no direct behavior; the session header entry and copy row carry separator markers. The entry and "Copy directory" are controlled by the "Session menu Open with" (`showMenuItems`) switch; when
  off, neither menu shows this package's entry, independent of the workspace-row menu. Session open entries are provided only through these two host menu targets.
- **Coexistence with official open-in-app**: this package neither modifies the official plugin's enabled state nor writes its disable configuration; when both are enabled, the official and this package's
  session open entries appear together in the session header "More" menu and the session row/title menu, all visible, expandable and executable without overwriting each other (no fixed relative order is
  required), and the official file tree, document preview, deliverables open buttons and shortcuts remain available. To show only this package's entry, disable the official `open-in-app` plugin manually
  in the host plugin list; the official disable line already materialized in a historical profile (`ui-open-in-app` with `disabled: true`) is not cleaned up automatically by this package — re-apply this
  package's patch or manually re-enable the official plugin in the plugin list.
- **Workspace menu contribution**: registers a `workspace` contribution through the host `ctx.contextMenus` (order 400) that provides all installed editor rows and one "Copy directory" row in catalog
  order; the whole contribution is controlled solely by the "Workspace menu open row" switch (`showWorkspaceMenu`): on = provided, off = the whole block (including the "Copy directory" row) does not
  appear.
- **Editor catalog**: 35 entries: the first 34 match the official `open-in-app` 34 entries in items and order exactly (including the generic `terminal`, with `cursor` before `vscode`), with Qoder
  appended last. There is no grouping or in-group deduplication: when several applications of the same editor family or terminal family are installed, each shows its own row (for example, `terminal`
  and `ghostty` both appear on macOS). On macOS `terminal` is always treated as installed by the official definition; on other platforms it appears only when the application can be located. Whether the
  Qoder row appears is decided only by installed detection, with no separate switch. Installed detection uses each platform's locator chain with first hit wins; if the whole chain misses, the row does
  not appear (treated as not installed); detection and launch share the same source.
- **Default editor and default state**: the default editor is the last successfully opened editor; the record is persisted server-side through the host persistence capability, so the menu, page refresh
  or host restart still marks that row as default. When there is no record, the record is empty, or the recorded editor is not in the current list, no entry is default (it never falls back to marking
  the first entry as default). After a successful open the frontend updates the default marker immediately; a failed or rejected open does not change the record. When the host does not provide the
  persistence capability or reads/writes fail, it degrades silently: menus and opening still work and no entry is default. The old browser local memory (`dsh.open-in-editor.openInApp.lastApp`) is
  removed and not migrated.
- **Copy directory and failure feedback**: the session menu contribution provides "Copy directory" at the end of the submenu (or at the top level when no editor is installed), copying the current session
  workspace path; the workspace menu contribution provides a "Copy directory" row at the end, copying the target workspace entry's own path. Action failures in the session menu contribution and the
  workspace menu contribution are surfaced by the host (opening failure calls `contextMenus.notify`, copy failure uses the action `failureLabel`); the cross-plugin reusable `OpenInAppMenu` component
  (the `openInEditorMenu` service, including its use in the `dsh-git-worktree` dialog) closes on success and shows an inline prompt in the current language while staying open on failure.
- **Editor icons**: the list response inlines the installed application's icon (PNG/SVG data URI) in each entry; when it cannot be obtained or extraction fails, `icon` is `null` and the UI falls back to
  the bundled line icon (or the generic fallback shape when there is no dedicated line icon) — the UI always shows a visible icon, never an empty box, and never logs `console.error`; there is no
  standalone icon route and the client makes no standalone requests for icons.
- **Full internationalization**: zh / en dictionaries following the application language.

### Usage

1. Open a session with a workspace directory and choose this package's "Open with" submenu from the session header "More" menu or the session row/title menu.
2. The submenu lists all locally installed editors in catalog order (selecting one opens the current **workspace path** with that editor; there is no in-group deduplication, e.g. when both VS Code and
   Qoder are installed both appear), with a "Copy directory" row at the end that writes the current session workspace path to the clipboard; when no supported editor is installed only "Copy directory" is
   shown.
3. The end of the workspace row "…" menu holds the rows provided by the context-menu contribution: all installed editors in catalog order, ending with a "Copy directory" row (copies the target
   workspace entry's own path). The rows are controlled solely by the "Workspace menu open row" switch; when off, the whole block (including the "Copy directory" row) does not appear.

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

| Field               | Type    | Default | Description                                                                                                                         |
| ------------------- | ------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `showMenuItems`     | boolean | `true`  | Settings label "Session menu Open with": show this package's "Open with" submenu (installed editors and "Copy directory") in the session header "More" menu and the session row/title menu; when off, neither menu shows this package's entry |
| `showWorkspaceMenu` | boolean | `true`  | Settings label "Workspace menu open row": show this package's whole open menu (all installed app rows and the "Copy directory" row) in the workspace row "…" menu |

The two switches are independent; when "Session menu Open with" is on, the dual-target session contribution (`session` and `sessionHeader`) is registered and removed when off; when "Workspace menu open row" is
on, the whole workspace menu contribution (all installed app rows and the trailing "Copy directory" row) is provided, and when off the whole block does not appear; changes re-register only when a switch value
actually changes. The two field rows of the settings card use the shared field row (label above the control, control in the row, a persistent "Restore default" text button on the right, disabled when the
value equals the default); editing only changes the draft, the single save entry is the action row at the bottom of the host configuration page, and the card does not render its own header, version row or
save row.

```yaml
# dsh-open-in-editor 配置片段（$DSH_HOME/settings.yaml）
heavenzhen999-dsh-open-in-editor:
  showMenuItems: true
  showWorkspaceMenu: true
```
