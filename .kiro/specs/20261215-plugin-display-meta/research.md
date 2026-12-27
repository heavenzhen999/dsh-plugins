# 调研与设计决策

## 概要

- **功能**：`20261215-plugin-display-meta`
- **调研范围**：简单增补（既有八包元数据与清单补齐、包级断言与宿主实测）
- **关键发现**：
  - 宿主从包导出的 `locale/*.json` 读取 `meta.title` / `meta.description`；本仓已由规则面 spec `20261215-locale-meta-gates` 放行 `./locale/*.json` 导出键、`locale/` 存在时必齐、`files` 的 `locale` 项。
  - `git stash@{0}` 已存十六份 locale JSON 与八包 `exports` 增量，但 `en.json` 标题是 Title Case、`dsh-open-design-mcp` 描述与标题相同、`files` 缺 `locale`。
  - 包级断言可沿用既有 `tests/version.spec.ts` / `package-assets.spec.ts` 的 `node:fs` 读 JSON 模式，放 `tests/locale-meta.spec.ts`（不 import `src`，符合 `R-1-CM-TEST-8` 留根口径与 `R-1-CM-TEST-2` 命名）。
  - 打包清单检查用 `npm pack --dry-run --json`（不改仓库、无网络）核对 tarball 文件列表；宿主展示在 3081 实例用浏览器核对中英文标题与描述。

## 调研日志

### 规则面能力
- **背景**：确认本 feature 可以合法声明导出与 `files`。
- **参考来源**：`docs/standards/1-common-工程基线.md` 修订后的 `R-1-CM-RT-2` / `R-1-CM-RT-10`、`scripts/check-repo.mjs` 的 `checkPackageJson()`。
- **发现**：非共享包允许 `./locale/*.json` 指向自身、包内存在 `locale/` 时必齐；`files` 允许 `locale`。既有产物键与未知键判据未变。
- **影响**：八包清单只需增加 locale 导出与 `files` 项，无需改门禁脚本。

### 既有半成品与文案源
- **背景**：确定八包 locale 文件的内容与来源。
- **参考来源**：`git stash@{0}` 中 `packages/<pkg>/locale/{zh,en}.json`；设计稿 `~/Workspaces/open-design-workspace/dsh-plugins/` 的 01–04、06–09 稿面页头；`packages/dsh-open-design-mcp/README.md`。
- **发现**：八包 `zh.json` 的标题与描述已与稿面一致（`dsh-open-design-mcp` 描述为标题重复）；`en.json` 标题为 Title Case，需按宿主文档改为 sentence case；`dsh-open-design-mcp` 描述应改为真实能力说明。
- **影响**：设计给出八包两份文件的精确取值，测试直接断言这些值。

### 宿主展示与回落口径
- **背景**：需求 3 的页面显示与需求 4 的回落由宿主承担，需要明确的验证方式。
- **参考来源**：DSH 已安装文档 `host-plugin.md`（Display metadata 节）；旧 spec `20261214-config-page-design-alignment/task-back/measure-refresh.md` 的 3081 量测记录；`scripts/install-local.mjs`、`scripts/plugin-local-shared.mjs`。
- **发现**：宿主详情页标题/描述来自包导出的 locale 元数据，缺失 `meta.title` 回落 `package.json` 的 `name`，缺失 `meta.description` 不显示空行；3081 实例使用 `DSH_HOME=~/.dsh-plugins-workspace`、profile `web`，构建后用本地安装/链接，重启后浏览器可打开八包详情页。
- **影响**：验收需构建八包并在 3081 实测中英文展示；12.2 / 12.3 不在本仓改元数据触发，按宿主行为记录。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 每包独立 locale + 包级断言（选定） | 八包各放 `locale/{zh,en}.json`，`package.json` 补导出与 `files`，每包新增 `tests/locale-meta.spec.ts` | 与宿主契约和既有包结构一致；断言落在包内、可随包维护 | 8 个包各有一份重复断言 | 与既有 `version.spec.ts` 模式一致 |
| 共享包集中断言全部八包 | 在 `dsh-plugin-shared` 写一个跨包测试 | 断言只写一份 | 共享包需要读取他包路径，跨包耦合、违背包独立性；现有规则不鼓励 | 否决 |
| 只做宿主实测不进包级断言 | 不改测试 | 改动少 | 需求 5.2 要求包级断言；回归无守护 | 否决 |

## 设计决策

### 决策：locale 文案取值在设计中固定
- **背景**：需求 1 要求中文与稿面逐字、英文 sentence case、open-design 描述为能力说明；如果不固定确切文案，实现与测试会各自猜测。
- **选定做法**：在设计的数据模型中给出八包十六个文件的 `meta.title` / `meta.description` 精确值；中文沿用 stash/稿面，英文标题按 sentence case 修正，`dsh-open-design-mcp` 描述采用基于 README 的能力说明。
- **理由**：让断言可逐字校验，避免评审时对文案产生分歧。
- **取舍**：设计文档携带文案表；后续改稿需同步改设计/测试。
- **后续事项**：实测展示文案与设计表一致。

### 决策：包级断言放各包 `tests/locale-meta.spec.ts`
- **背景**：需求 5.2 要求八包各自有断言覆盖 locale 存在、字段非空与清单对齐。
- **选定做法**：每包新增 `tests/locale-meta.spec.ts`，用 `node:fs` 读 `package.json` 与两份 locale JSON，断言精确取值、导出键映射与 `files` 含 `locale`。
- **理由**：与 `version.spec.ts` / `package-assets.spec.ts` 同型；不 import `src` 面，按 `R-1-CM-TEST-8` 可留 `tests/` 根。
- **取舍**：八份同构测试，单测成本略增。
- **后续事项**：跑八包 `pnpm -C packages/<pkg> test` 与全量门禁。

### 决策：打包清单与宿主展示作为集成验证
- **背景**：需求 2.3–2.4 与需求 3 的验收需要真实打包与宿主运行。
- **选定做法**：对八包分别跑 `npm pack --dry-run --json` 检查 tarball 文件列表含 `locale/zh.json` / `locale/en.json`；构建后在 3081 实例逐页核对中英文展示名与描述；12.2 / 12.3 回落按宿主行为记录（不修改八包元数据触发）。
- **理由**：包级单测不证明发布包与运行期展示；宿主实测才能验证真实链路。
- **取舍**：依赖本机 3081 环境与浏览器；若环境不可用需标 `MANUAL_VERIFY_REQUIRED`。
- **后续事项**：证据落 `task-back/`。

## 风险与缓解

- 3081 实例仍指向旧 worktree 的构建产物 — 先按 `scripts/install-local.mjs` 流程构建并安装/链接当前 worktree，重启后核对页面。
- `npm pack --dry-run` 可能受本地 `.npmignore`/`files` 影响 — 以输出的实际文件列表为准，若 locale 未出现即视为不通过。
- 英文标题的 sentence case 与专有名词判断分歧 — 以设计表中的精确值为准。
- 修改 `locale` 后 `check:repo` 若报错 — 说明前驱规则面未落地或清单写错；先核对规则面提交与键名。

## 参考资料

- `docs/standards/1-common-工程基线.md`：`R-1-CM-RT-2`、`R-1-CM-RT-10`
- `docs/standards/1-common-测试形态.md`：`R-1-CM-TEST-2`、`R-1-CM-TEST-8`
- `.kiro/specs/20261214-config-page-design-alignment/task-back/measure-refresh.md`
- DSH 已安装文档 `host-plugin.md`：Display metadata 节
- `packages/dsh-open-design-mcp/README.md`
- `scripts/install-local.mjs`、`scripts/plugin-local-shared.mjs`
