---
STATUS: DONE
TASK: 7.3
RC: 0
EVIDENCE: task-back/logs/impl-7.3-acceptance.log; task-back/logs/impl-7.3-lint.log
---

# 回执：7.3 dsh-figma-mcp 组合入口去掉默认值兜底

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-figma-mcp/src/behaviors/config.ts` | 删 `defaultConfig` 导出与其 import 中的 `type ConfigValues`；JSDoc 就地改写为「schema 是默认值唯一落点、组合入口交 `{}`」 |
| `packages/dsh-figma-mcp/src/index.ts` | import 去掉 `defaultConfig`；`apply` 改 `config ?? ConfigSchema({})`；`apply` JSDoc 补「未传 config 交空对象、默认值只由 schema 给」；文件头默认值归属描述就地改写 |
| `packages/dsh-figma-mcp/src/shared/config.ts` | JSDoc 首段去掉 `defaultConfig` 表述（改为「schema 之外不另立默认值常量，组合入口直接交 `{}`」） |
| `packages/dsh-figma-mcp/tests/behaviors/config.spec.ts` | 删 `defaultConfig` import 与「defaultConfig 键集」用例；取值面用例改 `parse({})`；新增 1 条源码级用例（组合入口 `ConfigSchema({})`，且入口与 schema 面两文件内 `defaultConfig` 零命中）；「schema 面导入行」断言同步为删掉 `type ConfigValues` 后的实况 |
| `packages/dsh-figma-mcp/tests/tools/index.spec.ts` | 新增 1 条装配面用例：`apply(ctx)`（不传 config）按 schema 默认值装配 |

未改 `tasks.md`、未 `git add` / `git commit`、未动其它包、未动 8.1 / 8.2 的状态读数与桥档断言。

## 改法说明

1. **默认值只留 schema**：`behaviors/config.ts` 只剩 schema 一项导出，`enabled` 的默认值仍由 `.default(CONFIG_DEFAULTS.enabled)` 引用值面真源 `CONFIG_DEFAULTS`，未新增第二处字面量。
2. **组合入口**：`apply` 由 `config ?? ConfigSchema(defaultConfig)` 改为 `config ?? ConfigSchema({})`——未传 config 时把空对象交给 schema，缺省值由 `.default(...)` 补齐，不再有第二个默认值来源。
3. **口径落实**：票面写 `ConfigSchema.parse(config ?? {})`，但本包 schema 来自 `@deepseek-ai/schemastery`，其 schema 是**可调用对象**、没有 `.parse` 方法（实测 `typeof S.parse === 'undefined'`）。故按同仓已迁包的先例落成 `ConfigSchema({})`（`packages/dsh-open-design-mcp/src/behaviors/assembly.ts:85` 同形），语义与票面等值。票面的 `.parse(...)` 是通用写法，未按字面套用。
4. **行为等价**：`ConfigSchema({})` 与旧 `ConfigSchema({ enabled: false })` 产出的都是 `{ enabled: Volatile<boolean> }` 且 `.get()` 为 `false`；`enabled` 默认关 → 未传 config 时不造桥客户端、不注册 5 个工具、不注册随包技能，2 条路由照常注册（与显式传默认值同形）。

## 受影响用例

- `tests/behaviors/config.spec.ts`
  - 删除：「defaultConfig 键集恰一键且值等同 CONFIG_DEFAULTS」（符号已不存在）。
  - 改写：「恰好单键 enabled，且键集与默认值同 shared 真源」→「未传 config（组合入口交 `{}`）时恰好单键 enabled，且默认值同 shared 真源」，入参由 `defaultConfig` 改为 `{}`，正好覆盖新的入口路径。
  - 新增：「组合入口未传 config 时交 `{}` 给 schema，src 内无 defaultConfig 兜底」——断言 `index.ts` 含 `ConfigSchema({})`、不含 `defaultConfig`，`behaviors/config.ts` 不再导出 `defaultConfig`。
  - 同步：「默认值表只有一份」用例中的导入行断言改为 `import { CONFIG_DEFAULTS } from '../shared/config.ts'`（本票删了未再使用的 `type ConfigValues`）。
- `tests/tools/index.spec.ts`
  - 新增：「未传 config 时按 schema 默认值装配（未启用：不造桥、不注册工具，2 条路由照常注册）」。

净计数：删除 1 条 + 新增 2 条 → 全包用例 475 → 476（文件数不变）。

证据新鲜度：日志里有 18:22 / 18:24 / 18:24:47 三次读数。18:22 是本票全部实现改动的读；18:24 只改了一句 JSDoc（去掉残留字样）；18:24:47 只改了一条用例标题措辞。三次读数相同（`test` 19 文件 / 476 用例、`typecheck` / `oxfmt` / `oxlint` 全 `RC=0`、两处 grep 均 0 命中），终次之后代码面再无改动。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `grep 'ConfigSchema(defaultConfig)' -r packages/dsh-figma-mcp/src` | **0 命中**，`RC=1`（grep 无匹配的退出码）。注：票面逐字命令未带 `-r`，对目录报 `Is a directory`（`RC=2`，用法错误而非命中），判定口径取递归形式 | `task-back/logs/impl-7.3-acceptance.log` |
| `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=0**（`tsc --noEmit` 无输出） | 同上 |
| `pnpm -C packages/dsh-figma-mcp test` | **RC=0**，`Test Files 19 passed (19)`、`Tests 476 passed (476)`（基线 19 文件 / 475 用例，净 +1） | 同上 |
| `grep -rn 'defaultConfig' packages/dsh-figma-mcp/src` | **0 命中**，`RC=1`（注释也一并清掉，标识符在 src 内零残留） | 同上 |
| `oxfmt --check`（5 个改动文件） | **RC=0**，`All matched files use the correct format.` | `task-back/logs/impl-7.3-lint.log` |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings`（5 个改动文件） | **RC=0**，0 warning / 0 error | 同上 |
| `pnpm check:repo`（参考读数，非本票验收项） | RC=1，18 处；其中提到 `figma` 的仅 1 行且为 `packages/dsh-plugin-shared/README.md` 的 `R-2-CM-SHARE-4`（`registerBundleConfigPage` 使用方清单），该行在 HEAD 已存在，非本票产物 | 未单独落日志（既有并行会话面） |

## 边界与疑点

1. **边界**：只动 `packages/dsh-figma-mcp/{src,tests}` 与 spec `task-back/**`；未动 8.1 / 8.2 的状态读数重拉与桥档断言（`card-api` / 卡面未碰）；未改 `tasks.md`；未 `git add` / `git commit`；未碰其它包。
2. **`lib/` 旧产物**：`packages/dsh-figma-mcp/lib/index.js` 里仍有 `defaultConfig`（上次构建的产物，未重建）。验收 grep 按票面只查 `src`，0 命中；`lib/` 属构建面，本次未重建、未提交，消费者重新构建后自然消失。
3. **票面 API 口径（需评审确认）**：票面写 `ConfigSchema.parse(config ?? {})`，schemastery 无 `.parse`，本票取同仓先例 `ConfigSchema({})`。若评审坚持 `.parse` 形态，需先给 schemastery schema 加包装（越出本票边界），不建议。
4. **规则面残余（不在本票边界）**：`docs/standards/1-host-配置与设置.md` 的 `R-1-HS-CFG-1` 条文仍把 `defaultConfig` 列为 `behaviors/config.ts` 的落点，`R-1-HS-CFG-5` 的违规示例也点名该常量——删掉导出后包侧已符合 CFG-5（判据只在「当值取用」时报），但条款文字仍暗示该常量合法存在。本 spec 的 `tasks.md` 里 grep `R-1-HS-CFG-1` / `R-1-HS-CFG-5` 均 0 命中，即没有承接票；规则面不在本票 boundary，需集成方另行承接（或确认留待后续 spec）。
5. **`shared/config.ts` 的既有 diff**：该文件在本票开工前已有 6.x 的未提交改动（第二处 hunk：`SettingsCardShell` → 「配置页按字段默认值成页」）。本票只改了首段 JSDoc 的 `defaultConfig` 表述，`git diff` 中其余 hunk 非本票所改。
6. **`CONFIG_DEFAULTS` 未动**：仍是值面唯一数值落点，schema 的 `.default(...)`、`cordis.patch.yml` 的 `insert.config`、卡 `initialDraft` 三处同源，符合 7.2 的同口径。
