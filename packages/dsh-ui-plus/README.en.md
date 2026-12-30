# dsh-ui-plus

[简体中文](README.md) | English

Pure client plugin: trims the vertical footprint of the expanded sidebar and fixes footer action slot layout in the DeepSeek Harness Web GUI (logo row, New Session button, one plugin per row in the
footer action slot); the settings card exposes only the overall style-fix switch. It relies on the shared package `@heavenzhen999/dsh-plugin-shared` for the card shell and field rows and does not
modify DSH core.

This plugin is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

The first time this package is added to a profile, `dsh web` must be restarted once (bundles are composed into the cordis graph at startup); after that, style-only changes do not need a restart.

Prerequisites: Node `^24.22.3 || >=26.13.1` (`package.json` `engines`), pnpm 11.x, dsh CLI `>=0.3.0-rc.5 <0.4.0` (`engines.dsh`).

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-ui-plus build
# 装入 dsh web profile（需 dsh CLI `>=0.3.0-rc.5 <0.4.0`）
dsh plugin --profile web add ./packages/dsh-ui-plus
dsh web          # 首次新增插件必须重启一次，然后刷新 http://127.0.0.1:3080
```

`http://127.0.0.1:3080` is the default listening address of `dsh web`.

**How it takes effect**: edit styles → `pnpm -C packages/dsh-ui-plus build` → client-hmr polls `lib/client.js` every 500ms and pushes SSE to trigger a browser hot reload; there is **no need** to
rebuild `apps/web/dist` and **no need** to restart `dsh web`.

**Rollback**:

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-ui-plus
dsh web          # 重启后样式修正消失，几何回到上游值
```

See the [root README](../../README.md) for repository-wide install/uninstall (`install:local` / `uninstall:local`).

### npm mode

After the plugin package is published to npm, run this from any directory (no local clone or build needed):

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-ui-plus
```

Uninstall:

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-ui-plus
```

## Features

### Expanded-sidebar style fixes

- Trims the vertical footprint of the expanded sidebar: the logo row sizes to its content with zero bottom margin, and the New Session button is more compact with a tightened outer margin.
- Stacks the footer action slot vertically: one plugin per row with a 4px gap between rows, so multiple plugins do not get squeezed into half-width rows.
- Applies to the expanded state only; the collapsed rail geometry is left to the core (this package does not override it).
- Controlled by the settings card's enable switch (on by default): turning it off reverts all style fixes to upstream values.


## Configuration

Settings → Plugins → `dsh-ui-plus` package detail page → settings card.

The card has a single row: the "Enable sidebar style fixes" switch.

| Field     | Type      | Default | Description                                                                                     |
| --------- | --------- | ------- | ----------------------------------------------------------------------------------------------- |
| `enabled` | `boolean` | `true`  | Whether to enable the expanded-sidebar style fixes; when off, styles revert to upstream values. |

Equivalent form for editing `$DSH_HOME/settings.yaml` directly (`$DSH_HOME` defaults to `~/.dsh`):

```yaml
dsh-ui-plus:
  enabled: true
```
