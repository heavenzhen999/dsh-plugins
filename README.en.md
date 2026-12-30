# dsh-plugins

[简体中文](README.md) | English

DSH Web plugin source repository (pnpm monorepo): plugins can be built and installed from the local source repository, or installed from npm once published.

This repository is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices, asset provenance, and compliance guidance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Package list

| Directory | Role | One-line summary |
| --- | --- | --- |
| [packages/dsh-open-in-editor](packages/dsh-open-in-editor/README.md) | Plugin (host+client) | Open-in-editor menu backed by its own roster of 35 editors and inline icons: session menu Open with contribution (session header and session rows) + workspace context-menu contribution + copy directory |
| [packages/dsh-session-notification](packages/dsh-session-notification/README.md) | Plugin (host+client) | Session-tree sound alerts for completion, questions, and authorization |
| [packages/dsh-git-worktree](packages/dsh-git-worktree/README.md) | Plugin (host+client) | git worktree isolation: `/worktree` command + session panel |
| [packages/dsh-cost-panel](packages/dsh-cost-panel/README.md) | Plugin (host+client) | Read-only usage and balance panel + `session_usage` tool |
| [packages/dsh-ui-plus](packages/dsh-ui-plus/README.md) | Plugin (client only) | Pure runtime style injection: tighter vertical footprint for the expanded sidebar + one plugin per row in the footer action slot; the settings card exposes only the "enable sidebar style fix" switch |
| [packages/dsh-prompt-hub](packages/dsh-prompt-hub/README.md) | Plugin (host+client) | Prompt library: input button + session overlay + clipped text |
| [packages/dsh-figma-mcp](packages/dsh-figma-mcp/README.md) | Plugin (host+client) | Figma read/write tools + local Figwright bridge + config card |
| [packages/dsh-open-design-mcp](packages/dsh-open-design-mcp/README.md) | Plugin (host+client) | Open Design MCP registration + endpoint probe + config card |
| [packages/dsh-plugin-shared](packages/dsh-plugin-shared/README.md) | Source-only shared library | Shared host/client utilities, config page registrar and field rows |

Repository directory layout and file naming scheme are documented in [Project structure](docs/项目结构.md).

Installation, features, configuration, and `/host` surfaces of each package are documented in its own README; where each package can fail and how failures manifest are collected in
`<plugin-short>.md` under [docs/limits/](docs/limits/).

The bundle config slot contract shared by the 8 plugin packages (registration items, card surface, copy, visual source of truth, shared `Select`, and the division of the two switches) is in
[Bundle config slot contract](docs/projects/配置页整包配置槽契约.md).

## Installation

### Local mode

This repository is a **plugin source repository** (pnpm workspace); local mode builds from source and adds the packages to a `dsh web` profile.

Install all plugins with one command (run from the repository root):

```sh
# 仓库根
DSH_HOME=~/.dsh-plugins-workspace pnpm install:local

# 重启 dsh web 后打开 http://127.0.0.1:3080
```

Install into another profile:

```sh
# 仓库根
DSH_HOME=~/.dsh-plugins-workspace pnpm install:local --profile <name>
```

Uninstall all plugins from this repository with one command (run from the repository root):

```sh
# 仓库根
DSH_HOME=~/.dsh-plugins-workspace pnpm uninstall:local

# 卸载其他 profile
DSH_HOME=~/.dsh-plugins-workspace pnpm uninstall:local --profile <name>
```

`DSH_HOME` and profile locations, interactive/non-interactive selection rules, the two profile candidates, the internal flow and output of `install:local` / `uninstall:local`, and `--help` are
documented in [Installation and isolated environments](docs/projects/安装与隔离环境.md).

If you changed only one plugin and do not want a full reinstall, install and uninstall it individually following the Installation section of that package README, for example
[`dsh-ui-plus`](packages/dsh-ui-plus/README.md); single-package commands also run from the repository root and look like `pnpm -C packages/<dir> build` +
`dsh plugin --profile web add ./packages/<dir>`.

### npm mode

After plugin packages are published to npm, install them one by one as needed (package name = `@heavenzhen999/<directory under packages>`):

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-open-in-editor
```

The other plugin packages follow the same pattern; to uninstall, replace `add` with `remove` in the command.

## Environment

- Node: `24.22.3` (see [.nvmrc](.nvmrc); package-level engines requires `^24.22.3 || >=26.13.1`)
- dsh CLI: `>=0.4.0-rc.1 <0.5.0` (unified `engines.dsh` range across packages)
- pnpm: 11.x (the project-level store lives in `.pnpm-store/` at the repository root and is gitignored)
