# dsh-git-worktree

[简体中文](README.md) | English

Task-scoped git worktree isolation plugin (host + client): one independent checkout `<repo>/.dsh/worktree/<worktree-name>` (branch `worktree/<worktree-name>`) per task, so changes never touch the main
working tree. Adds an arming panel and badge to the right-side options of the official "Choose workspace" row on the new-session page (hero) (official slot `conversation.hero.options`) and to the
session header, with the management modal hosted by the root overlay slot `shell.overlay`; **isolation and record only** — finish / bring-back / remove never trigger automatically and are not exposed
as model tools.

This plugin is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

Prerequisites: Node `^24.22.3 || >=26.13.1` (this repo's `.nvmrc` is 24.22.3), pnpm 11.x, dsh CLI `>=0.3.0-rc.1 <0.4.0` (`package.json` `engines.dsh`). `$DSH_HOME` defaults to `~/.dsh` (after
customizing, the `~/.dsh/**` paths below change accordingly); `http://127.0.0.1:3080` = default dsh web listen address.

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-git-worktree build

# 装进 dsh web profile（需 dsh CLI `>=0.3.0-rc.1 <0.4.0`）
dsh plugin --profile web add ./packages/dsh-git-worktree
```

How it takes effect: **rebuild and then restart `dsh web`**, then open `http://127.0.0.1:3080` — this package is installed into the profile as a built bundle, and both host and client changes go
through this path; `client-hmr` only works when the repository is also running `pnpm run dev:web` and this package is rebuilt, which is not the default path. **Rebuild before restarting**: `tsdown`
uses `clean:false`, otherwise the old artifacts are loaded.

Rollback:

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-git-worktree
```

See the repository root [README.md](../../README.md) for repository-wide install / uninstall (`install:local` / `uninstall:local`).

### npm mode

After the plugin package is published to npm, run this from any directory (no local clone or build needed):

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-git-worktree
```

Uninstall:

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-git-worktree
```

## Features

The four GUI entries (hero arming panel / session badge / fork entries / sidebar management row) are controlled by the configuration card switches (all on by default; changes go to a draft first and
**take effect after clicking "Save"**, see "Configuration").

### Task isolation and lifecycle

- One independent git worktree checkout `<repo>/.dsh/worktree/<worktree-name>` (branch `worktree/<worktree-name>`) per task; changes never touch the main working tree
- Per-repo manifest `.dsh/worktree/manifest.json` is persistent and survives restarts; name limit 100 characters, checkout path limit 240 characters
- Creation can be **based on a local branch** (`/worktree mode-on --base <branch>` / the "Based on branch" dropdown; defaults to the current branch and passes no `baseCommit`)
- Reuse lists git worktrees (including unmanaged entries, **main checkout filtered out**); **choosing arms immediately** — the first user message gets the host-injected instruction "work inside the
  existing checkout path", with no creation, no workspace registration and no new session
- Arming **always carries a deterministic name**: empty input is backfilled with `worktree/auto-<8 lowercase hex chars>` (kept for the session, visible and editable); no AI naming
- Reserved names `manifest` / `manifest.json` are unavailable (they collide with the manifest file path)

### Model tools

The model side exposes only three tools: `worktree_create` (create an independent git worktree in the current Git repository; `name` is both the branch name and relative path, supporting
slash-separated segments), `worktree_list` (list all managed worktrees of the current repository with name, path, branch, commit and dirty), `worktree_status` (query one worktree's status; without
`name` returns the current session's worktree). Finishing actions (finish / bring-back / remove) are reachable only from human commands and the GUI and are not exposed as model tools.

### GUI workflow

The arming panel in the right-side options of the official "Choose workspace" row on the new-session page (hero) (main Switch + reuse/create): registered into the official slot
`conversation.hero.options` (item id `worktree-arming-panel`, order 100), placed after workspace and preset options and ordered by the host — **single horizontal row, no wrapping**; this package does
not write host DOM. The old "blank session dock panel" entry was removed together with the `conversation.input.dock` registration:

1. Trailing control order: vertical separator → "Worktree mode" `Switch` (**zero buttons**) → create/reuse segments → name input (create) or reuse dropdown (reuse); narrow windows absorb width by
   shrinking the name input / dropdown
2. Main Switch OFF → no controls on the right at all
3. Main Switch ON + create → input (placeholder auto-name) + "Based on branch" dropdown:
   - **ON arms immediately with a deterministic name**: empty input auto-fills `worktree/auto-<8 lowercase hex chars>` (kept for the session, visible and editable)
   - Typing re-arms within a 900ms debounce (at most 1 command line per input)
   - "Based on branch" dropdown (`BranchSelect`): defaults to the current branch (no `baseCommit`); explicitly picking a branch → the injected text carries `baseCommit` with `"<branch>"`, passed
     through by the model when creating
   - Sending the first message → injects the create instruction into the session (with the two sentences of injected text; branch name matches the backfill / input)
4. Main Switch ON + reuse → `ReuseSelect` (refreshes the list on entry; **main checkout filtered out, the main space cannot be selected**):
   - Lists git worktrees (including unmanaged, value = path); **selecting arms immediately**, and the first user message gets the host-injected instruction "work inside the existing checkout path" —
     no creation, no workspace registration, no new session, same session
   - **Selecting empty back** (empty option selectable, placeholder "Choose an existing worktree (empty = create)") = create a deterministic auto name (same as rule 3)
5. OFF → `/worktree mode-off` + clears staged state, branch and base

Failure hints no longer use an inline hint row; they became a `title` tooltip visible when hovering the root node / switch. The `/worktree` command itself remains (human command surface unchanged,
with the optional `mode-on [--base <branch>]` argument).

### Arming semantics

Creation and reuse **both skip workspace registration and session switching**. Both paths are "arming-style": after choosing a target (create = input name or auto-generated name; reuse = absolute path
of an existing checkout), the first user message gets the host-injected instruction according to the armed payload `kind` (`create` → call `worktree_create` and work in the returned checkout, passing
`baseCommit` when present; `reuse` → work directly in the existing checkout without creating); same session, messages preserved. After successful reuse arming, the badge shows that entry's name.

### Worktree management in the workspace menu

- A "Manage Worktrees" row appears in the ⋮ overflow menu of a git repository workspace row in the sidebar (a `workspace` contribution registered through the host context-menu service
  `ctx.contextMenus`: id `dsh-git-worktree.workspace-manage`, order 500; zero workspace registration, zero `startSession`); this row is controlled by the configuration card switch
  `showWorkspaceMenuRow`; when off, the contribution is unregistered and the management modal loses its UI entry (the `/worktree` command and `/host` endpoints still work)
- Clicking opens `WorktreeManagerModal` through an item registered into the root overlay slot `shell.overlay` (id `worktree-manager-modal`, order 100; rendered only while the modal is open, taking
  over pointer events, and rendering no node when closed): two header rows (title + name filter + refresh/close; repository root path + copy path button); the table area has a **fixed 480px height
  (about 10 rows)** (still the same height when there are fewer rows, so the modal never shrinks; empty / loading / error / hint states are centered in the same frame) + internal scrolling and a
  sticky header when overflowing
- **Three table columns**: Workspace / Status / Actions — the same checkout path occupies only one row; deletion applies per checkout path (removes the worktree and clears all binding records under
  that path; the `/worktree remove` command can still unbind a single record precisely)
- **Workspace column**: worktree name, followed by the `[Main workspace]` tag (main checkout row only) and the `Session: n` tag (number of sessions bound to this checkout; hidden when `n = 0`)
- **Status column**: all tags are DSH header chip outline tags, order = status tag → `[Dsh]` → `[Manifest]` → orange `[Dirty]`. Status tags mark **abnormal states only** (`[Stale]` / `[Invalid]` /
  `[Orphan]` / `[Locked]`; not shown on normal rows or the main workspace row); `[Dsh]` only appears when the `.dsh/worktree/xxx` directory exists; `[Manifest]` is a **presence-only** tag (appears
  when only a manifest record exists; the `state` field in manifest.json and the brought-back mechanism are still kept, just no longer displayed); orange `[Dirty]` appears only when dirty. Each tag
  has a `title` tooltip; below the table are two columns of 9 legend entries (filled per column: 5 status entries in the left column, 4 indicator/Session entries in the right column) explaining each
  one
- Row classification: the main checkout row is **included but not deletable** (`[Main workspace]` is only a marker); the three normal kinds — managed online / external online / manifest-record-only —
  **produce no status tags**; only stale / invalid / orphan / locked produce a status tag; non-git / subdirectory / bare workspace → hint card (success-state hint, not an error)
- Row actions: the "Open" dropdown (consumes the menu component provided by open-in-editor, same shape as the two editor menus, with a trailing "Copy absolute workspace path" row; disabled when the
  path does not exist) + "Clean (whole repo)" on `stale` rows; delete actions (Delete / Delete external / Delete orphan / Clear record / Clear stale) are red icon-only buttons (`aria-label` = `title`)
  that enter a risk confirmation (cannot confirm before checking the box; when `sessionCount > 0`, appends "N sessions under this worktree will be archived")
- **The create panel's "Reuse" dropdown deduplicates by checkout path**: one option per worktree (no duplicate entries when multiple sessions bind the same checkout)
- The "Open" dropdown depends on open-in-editor's `openInEditorMenu` service and is not rendered when that service is absent. All UI integration uses official host slots: hero panel =
  `conversation.hero.options`, management modal = `shell.overlay`, badge and fork entries = session-header slots and `ctx.contextMenus` contributions; the old injection directory was removed during
  migration with no fallback path — see [Known limitations](../../docs/limits/git-worktree.md) for the failure consequences of each slot

### Session header badge and copy

The worktree badge in the session header (`conversation.session.header.actions`) shows the worktree the current session belongs to.

A copy button is **added at the far right of the badge**: clicking copies the worktree name **verbatim**; on success the button icon briefly turns into a checkmark (about 1.5s) with an "Copied"
assistive-technology announcement; on failure the icon is unchanged and only a "Copy failed" announcement is made, with no overlay.

### Fork entries in the session header menu

The session header "⋯ More actions" dropdown shows two rows when **the current session belongs to a worktree**, provided by this package through a `sessionHeader` contribution registered with the host
context-menu service (id `dsh-git-worktree.fork-entry`, order 600; the contribution asynchronously looks up worktree ownership for the target `sessionId`, returning empty when unowned / failed /
cancelled):

- **Fork to new session**: opens a **brand-new blank session** in the workspace of that session's cwd (reuses an existing blank session if any), and automatically binds that worktree's ownership and
  reuse mode to the new session; it does **not** inherit the old session's history or prompts.
- **Fork session**: equivalent to the official "Fork session" — copies the current session history into a new session; the new session's worktree tag is automatically recorded by the host side.
- Both rows carry a branch icon (host `IconBranchOutlineRegular`, rendered through the `contextMenu.icon` slot key `dsh-git-worktree.fork`).

When the current session does not belong to any worktree, **neither row appears** and the rest of the host menu stays as is. Success and failure notices for both actions are presented through the host
menu notification (`contextMenus.notify`); this package draws no Toast of its own.

### Security model

- **Finishing actions are human-only**: finish / bring-back / remove can only be invoked via `/worktree` commands or the management modal; the model never prompts for or performs them
- **Injected copy discipline**: injected text contains only two sentences (create worktree + work inside the checkout), with no reminder / finish / bring-back / remove / clean up / task complete
  wording
- **Name validation**: accepts only a valid git ref subset; reserved names and a trailing `.` segment are rejected (mismatch → `INVALID_NAME`, nothing written to disk)
- **Concurrency safety**: concurrent creation is guarded by a file lock
- **Operation checkpoints**: `bring-back` requires a clean main working tree (`MAIN_DIRTY`); `remove` rejects the worktree of the current session (`IN_USE`); removing a worktree created by another
  session requires `--force` (`NOT_OWNER`)
- **Endpoint fence**: all host endpoints accept only local loopback calls.

### Commands

This package registers the `/worktree` slash command. Usage:

```text
/worktree mode-on [<worktree-name>] [--base <branch>]   武装会话（新建；无名 → host 掷 auto 名）
/worktree mode-on reuse <worktree-name> <path>          武装会话（复用已存在 checkout，path 可含空格）
/worktree mode-off                                      关闭 worktree 模式
/worktree create <worktree-name> [<base>] [--carry]     创建任务 worktree
/worktree list                                          列出所有 worktree
/worktree status [<worktree-name>]                      查询 worktree 状态
/worktree finish <worktree-name> <message>              在 worktree 分支上提交
/worktree bring-back <worktree-name> [<message>]        合并回主工作区（主区需干净）
/worktree remove <worktree-name> [--force|-f]           删除 checkout + 分支
/worktree prune                                         清理陈旧记录
```

Aliases: `ls` → `list`, `info` → `status`, `bringback` / `move-to-local` → `bring-back`, `delete` → `remove`, `-f` → `--force`, `-c` / `--carry` → `includeUncommitted`.

## Configuration

The configuration page lives on the package detail page of the plugin package (per-package configuration card): the card holds five switches — `showSessionBadge` (worktree badge and copy button),
`showForkEntries` ("⋯" menu fork entries), `forkInherit` (forked sessions inherit worktree), `showArmingPanel` (new-session page arming entry), `showWorkspaceMenuRow` (sidebar "Manage Worktrees" row)
— all on by default. Changes go to a draft first and are written together by the single "Save" button at the bottom of the host configuration page; each item has a persistent "Reset to default" text
button, disabled when the value equals the default; no "Overridden" badges are rendered. The card header / version row / save row are owned by the host.

`dirName` belongs to the profile patch composition configuration and does not appear on the configuration card:

| Field     | Type     | Default | Description                                                                                                                                            |
| --------- | -------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `dirName` | `string` | `.dsh`  | Worktree namespace directory (relative to repo root); empty after `trim()` falls back to the default. Changing it moves checkouts and `manifest.json`. |

```yaml
# dsh-git-worktree — profile patch 层（~/.dsh/profiles/web/cordis.patch.yml）
- id: heavenzhen999-dsh-git-worktree
  config:
    dirName: .dsh
```

Before customizing `dirName`, read the gitignore entry in [Known limitations](../../docs/limits/git-worktree.md).

## Other

> **Upgrade note**: the hero arming entry and management modal are now hosted by official slots (`conversation.hero.options` / `shell.overlay`), and "current session" / "open session" use the
> single formal-slot path. Host requirement is `>=0.3.0-rc.1 <0.4.0`; configuration keys, command surface and copy are unchanged, so rebuild and restart `dsh web` to take effect.
