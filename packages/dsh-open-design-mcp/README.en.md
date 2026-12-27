# dsh-open-design-mcp

[简体中文](README.md) | English

A plugin (**host + client**) that connects the local Open Design MCP server into DSH sessions: it reads the Open Design `servers.open-design` configuration from the local installation information and
resolves the entry, **registers it immediately** after saving (changing configuration does not require a DSH restart), and unregisters it when disabled or when the configuration is empty; the
configuration page can run a real connection test and show the result (tool count and duration), and both testing and saving always use the configuration read on the spot. **Loopback host endpoint
only**: configuration text is never sent out, and Open Design's own startup and health checks are not managed by this plugin.

This plugin is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

Prerequisites: Node `^22.19.0 || >=24.0.0` (`package.json` `engines`), pnpm 11.x, dsh CLI `>=0.2.2-rc.2 <0.3.0` (`dsh.engines.dsh`). When the host version falls outside this range it is judged
incompatible and `dsh plugin add` fails outright.

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-open-design-mcp build
dsh plugin --profile web add ./packages/dsh-open-design-mcp
```

- **How it takes effect**: after the first install you must **restart dsh web** and reopen the GUI; afterwards, configuration changes are driven as replays by the loader's volatile update, without
  remounting the plugin.
- **Where to configure**: Settings → Plugins → this package — the card in the first-level package detail page between the description and the row list.
- **Rollback**:

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-open-design-mcp
```

See the [root README](../../README.md) for repository-wide one-step install / uninstall (`install:local` / `uninstall:local`).

### npm mode

After the plugin package is published to npm, run this from any directory (no local clone or build needed):

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-open-design-mcp
```

Uninstall:

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-open-design-mcp
```

## Features

### Configuration card: enable switch and connection test

- **The configuration page has two sections**: the `enabled` field → the "Connection test" action row (left: title "Connection test" and description line; right: the single "Test" button, labeled
  "Testing…" and disabled while testing); no editable raw configuration, paste instructions, endpoint readings or "Sync" entry are shown, and the bottom save row is rendered by the host form.
- **The enable field**: on = the Open Design MCP tools are registered with the model, off = removed from the tool list; toggling only edits the draft, and only clicking the host's bottom "Save" writes
  it.
- **The description line** shows the latest connection test result or the current status reading: not configured, configuration saved but disabled, configuration unparseable, connecting, connected,
  connection failed; a successful test gives the tool count and duration, a failure gives the stage, whether it timed out, and the reason.
- **"Test"** first reads the latest Open Design installation information, then uses the latest configuration formatted from it to run a temporary connection (15-second limit), listing the tool count
  and duration; a read or test failure only updates the description line, never changing the saved configuration or the registered connection.

### Configuration reading, registration and auto-detection

- **Configuration text parsing**: only the `servers.open-design` entry is taken; other entries under `servers` are ignored and listed in `ignored`; failures give four readable reasons (invalid JSON,
  missing `servers`, missing entry for this plugin, invalid field).
- **Automatic endpoint detection**: reads the installation path from the local Open Design installation information, recomputes candidate sockets with the sidecar endpoint formula and checks that the
  adopted candidate is a connectable socket; the result is only used as the latest value before testing and saving, and is not written back to the configuration draft or to configuration.
- **Registration and unregistration**: saving registers `open-design` (tool prefix `mcp__open-design__`); configuration changes are replaced through the loader's volatile update replay, and disabling
  or an empty configuration unregisters it. Registration happens only when `enabled` is true, the configuration text is non-empty and parsing succeeds; otherwise the old registration is disposed.
- **Read before save**: before saving, the latest installation information is read first; on success the latest configuration text is written; on failure the host save is skipped, the failure reason
  is shown on the connection test description line, and the existing configuration is kept.

## Configuration

| Field       | Type    | Default | Description                                                                                                                                             |
| ----------- | ------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enabled`   | boolean | `false` | Master switch; on = Open Design MCP tools registered, off = removed from the tool list                                                                  |
| `rawConfig` | string  | `''`    | Open Design config text (only the `servers.open-design` entry); written before save from the latest local install info, not rendered on the config page |

```yaml
# settings.yaml
heavenzhen999-dsh-open-design-mcp:
  enabled: false
```

- Settings namespace = profile entry id (the `heavenzhen999-dsh-open-design-mcp` line in `cordis.patch.yml`).
- Both fields take effect immediately after saving without remounting the plugin.

## Other

- **Design draft**: not committed to this repository; it belongs to the Open Design project `dsh-plugins` as `02-open-design-mcp.html` (package detail page + configuration section + geometry table).
- **This plugin does not write** the profile's `cordis.patch.yml`: the MCP entry is registered only by plugin code.
