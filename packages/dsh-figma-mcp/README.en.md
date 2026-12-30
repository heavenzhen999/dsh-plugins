# dsh-figma-mcp

[简体中文](README.md) | English

Figma read/write plugin (**host + client**): connects the local Figwright bridge (`@figwright/mcp`) into DSH sessions as a child process, so the model can read and write the Figma canvas with 5 native
`figma_*` tools. The only configuration item is `enabled` (whether the tools are registered to the model, default true): installing or not is controlled by the row switch in the plugin list, and the
bridge starts lazily on the first call that needs it (or the "test" action on the configuration card).

This plugin is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

Prerequisites: Node `^24.22.3 || >=26.13.1` (`package.json` `engines`), pnpm 11.x, dsh CLI `>=0.4.0-rc.1 <0.5.0` (`engines.dsh`). `<dir>` = the package directory name under the repository
`packages` directory (this package = `dsh-figma-mcp`).

**Usage prerequisites** (if any is missing, none of the Figma tools work):

1. Figma **desktop** — the web version cannot connect to the local bridge.
2. [Figwright plugin v0.6.0](https://github.com/awdr74100/figwright/releases/tag/v0.6.0) downloaded and imported (Figma → Plugins → Development → Import plugin from manifest…);
   Figma saves a copy taken at import time, so **you must re-import after upgrading**.
3. Run the plugin in the target file — the plugin is only visible to the file it runs in.

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-figma-mcp build

# 装进 dsh web profile（需 dsh CLI `>=0.4.0-rc.1 <0.5.0`）
dsh plugin --profile web add ./packages/dsh-figma-mcp
```

- **How it takes effect**: after the first install (or after changing the host half), **restart dsh web**, then open `http://127.0.0.1:3080`; after that, changing only the client half and rebuilding
  is hot-reloaded by the official `dsh-client-hmr` without a restart.
- **Where the configuration entry lives**: Settings → Plugins → this package — the card in the first-level package detail page between the description and the row list.
- **Rollback**:

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-figma-mcp
```

See the [root README](../../README.md) for repository-wide one-step install / uninstall (`install:local` / `uninstall:local`).

### npm mode

After the plugin package is published to npm, run this from any directory (no local clone or build needed):

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-figma-mcp
```

Uninstall:

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-figma-mcp
```

## Features

### Model tools: read and write the Figma canvas

The 5 tools are registered natively by this package and their names carry **no** `mcp__` prefix: `figma_status` (bridge and plugin state, reachable file count, current bound file, bridge entry path),
`figma_files` (list reachable files / bind a write target; a write operation requires a bound target first), `figma_read` (read design data), `figma_edit` (edit designs), `figma_delete` (delete and
batch rewrite).

- **All write operations pass through**: every kind of `figma_edit` / `figma_delete` executes directly with no approval prompt; the only way to undo is Figma's own undo stack. When multiple files are
  connected and this session has no bound target, write operations report `multi-file-unbound` and list the candidates instead of guessing.
- Read / write results pass through the upstream text directly; a single return over 120,000 bytes is truncated with a hint to continue with `figma_read kind=node` + `nodeId`. When a `figma_read`
  return exceeds 24,000 bytes, an extra hint is appended: use `kind=context` + `detail=compact` for exploration (`depth` / `dedupeComponents` are also accepted) and keep `kind=node` for targeted
  verification — `kind=node` is a full-fidelity read of the whole subtree and is not truncated (truncating would break targeted verification).
- **`batch.ops` is capped at 20 entries**: exceeding the cap is rejected with a hint to split the batch.
- **Screenshots (`kind=screenshot`) return an image attachment reference** (no inline base64): `scale` is passed through as the upstream raster scale (when omitted the upstream auto-fits the long edge
  to 512–2576px); the returned text includes actual and original dimensions — host normalization and model vision projection both downsample, so unreadable small text / color values are normal; read
  exact values with `kind=node` / `kind=variables`.
- When not connected, call `figma_status` first; open the target file in Figma desktop and run the Figwright plugin.

### Bundled skill: figma-draw

The package root ships a `SKILL.md` (Figma drawing procedure: standard parsing, clone + batch variants, binding drift, measured hard constraints and troubleshooting reference). The skill is **reusable
across projects** and writes only tool calls and workflow, with no project specs or presets; project specs come from each repository's design standard file (path declared in the project `AGENTS.md`).
When the host has the `skills` service assembled, the plugin registers it as the skill **`figma-draw`**, which **appears when enabled and updates on upgrade**, without copying anything into
`~/.dsh/skills`.

- **Follows the row switch**: turning the row off unloads the whole package and the skill disappears with it, so no non-functional Figma skill is left in the model's skill directory.

### Configuration card: enable switch and connection test

- **The configuration section, top to bottom**: the `enabled` field → the "Connection test" action row (left: title "Connection test" and description line — status dot + status sentence; right: the
  single "Test" button, labeled "Testing…" and disabled while testing); a single divider between the two sections; no separate status section or status badge, and no section heading.
- **The enable field has only `enabled`**: true = 5 `figma_*` tools registered to the model, false = 0; toggling only edits the draft, and only clicking the host's bottom "Save" writes it, after which
  the tools are re-mounted with the new value.
- **The description line** shows the latest test result or the status reading tier sentence (`unmounted` gray "Status unknown" / `dependency-missing` cannot find the `@figwright/mcp` entry /
  `plugin-disconnected` bridge started but the Figma plugin is not connected / `ready` connected, Figma plugin online); there is no longer a "disabled" tier (row off means the whole package is not
  loaded).
- **"Test" reuses the persistent bridge**: one click first ensures the bridge is mounted (starting it on first use), then runs `ping` + `list_files` on it, covering the bridge process, MCP handshake
  and plugin connection in one go; timeout budget 15 seconds, never starting a second bridge instance; success shows connection readings, failure shows the reason and next step; testing does not write
  configuration — saving, drafts and reset-to-default remain with the host form and shared field row.
- When the row is off, no child process is started and the 5 tools and bundled skill disappear from the host.

### Command surface

This package registers no slash commands (zero human command surface) and, apart from the 5 `figma_*` tools above, registers no model tools.

## Configuration

The only configuration item is `enabled` (boolean, default true): whether the 5 `figma_*` tools are registered to the model after the package loads. The outer layer is the row switch in the plugin
list — row off = the whole package is not loaded (tools, skill and configuration card disappear together), row on = loaded, and this field then decides the tool surface; the bridge is mounted lazily
under both values.

| Field     | Type    | Default | Description                                         |
| --------- | ------- | ------- | --------------------------------------------------- |
| `enabled` | boolean | `true`  | Master switch; true = 5 tools registered, false = 0 |

```yaml
# settings.yaml
heavenzhen999-dsh-figma-mcp:
  enabled: true
```

- Turning it off only withdraws the tools (both status routes still answer).

## Other

- Local loopback bridge only: no canvas data leaves the machine, the Figma-side plugin is not managed, connection state is not polled, and no Personal Access Token is needed — this package has no
  secret surface.
