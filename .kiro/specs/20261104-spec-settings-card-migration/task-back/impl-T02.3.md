---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-T02.3.log
---

## 变更摘要

1. 卡文件：删 `INITIAL_DRAFT` / `UNAVAILABLE_SNAPSHOT` / 值订阅与 `current` 推导 / `buildOps` / `titleKey` / `descriptionKey`；render prop 面换为 `{ value, commit, statusOf, disabled }`，取值直读 `value.enabled`，写回 `commit('enabled', next)`。
2. 命名冲突按要求**先做**：既有 `statusTextOf(t, BridgeStatusSnapshot | null)` → `bridgeStatusTextOf`（同步 `:237` 调用点），再接模板 B 新增的 `rowStatusTextOf(t, FieldStatus)`。
3. 唯一豁免（特殊点 1）：`subscribeStatus` + `readStatus` 两个 `useCallback` 稳定引用 → `useSyncExternalStore` **只取 `status` 标量**；状态行改三段式 `statusRowTextOf(t, settingsStatus, bridgeStatus)`，注释写明豁免理由与两条形态纪律（不取 value、引用稳定）。
4. 类型面（模板 E）：`ConfigValues.enabled` 收必填（① `CONFIG_DEFAULTS` 有默认值 ② schema 侧 `z.boolean().default(CONFIG_DEFAULTS.enabled)` ③ 卡内不需区分「未写入」与「值为假」），`CONFIG_DEFAULTS: Required<ConfigValues>` → `ConfigValues`；删包内别名 `FigmaMcpSettings`。
5. 文案与注册点：`KEY` 常量对象 18 键 + `FigmaMcpKey = (typeof KEY)[keyof typeof KEY]` + `zh`/`en` 用 `[KEY.x]` 并以 `satisfies Record<FigmaMcpKey, string>` 收口；删 8 个壳 chrome 键；`src/client/index.ts` 实现与 `:10`/`:41` 两处注释改 `registerPluginLocale`（effect 内 `NOOP` disposer）。
6. 第七处例外 `tests/client/i18n/locales.spec.ts`：8 个 chrome 键移出必查清单并留「已由通用层自持」注释；`Object.hasOwn` 未降级、`KEY` 集合与被测键集未动。
7. 用例：补齐「实时写入 set」「零交互/同值零写入」「行内 `saved`/`error`」「status 只吃标量（改 value 不动状态行、改 status 卡体进出）」，删除 `buildOps` 与 Save-button 整块旧用例。

## 证据明细

RED → GREEN 全过程原始输出：`task-back/impl-T02.3.log`（按阶段分段，含 RC 与失败摘要）。

| 阶段 / 命令 | RC | 读数 |
| --- | --- | --- |
| 基线 `typecheck`（改动前） | 2 | 3 处 `error TS`（`draft`/`setDraft` 不存在、`buildOps` 不属壳 props） |
| 基线 `test`（改动前） | 1 | 9 failed / 418 passed（旧契约用例） |
| RED：用例改到新契约、实现未动 | 1 | **16 failed** / 414 passed；原因正确：卡仍按 `draft`/`setDraft` 解构（无 switch、无状态行）、`KEY` 尚未导出 |
| **`pnpm -C packages/dsh-figma-mcp typecheck`** | **0** | **0 处 `error TS`** |
| **`pnpm -C packages/dsh-figma-mcp test`** | **0** | **18 files / 430 tests 全绿**（基线 427，净 +3） |
| `rg -n "INITIAL_DRAFT\|UNAVAILABLE_SNAPSHOT\|makeFallbackScope\|buildOps" packages/dsh-figma-mcp/src/client/components/settings/` | **1** | 零命中（注释里的同词已一并清除） |
| `rg -n 'useSyncExternalStore' packages/dsh-figma-mcp/src/client/components/settings/` | 0 | **2 行 = 同一处订阅**：`:29` 模块导入行 + `:305` 唯一调用行；订阅点 1 处、只取 status 标量，注释已不含该标识符 |
| `npx oxlint --deny-warnings packages/dsh-figma-mcp` | 0 | 本包零告警 |
| `npx oxfmt --check packages/dsh-figma-mcp` | 0 | 卡文件已格式化（首检 1 处差异，已 `oxfmt` 后复检通过） |

改动文件（6 处，全部落在 `_Boundary`；`dsh-git-worktree` 的并行改动未触碰、未 stash/reset）：
`src/client/components/settings/figma-mcp-settings-card.tsx`、`src/client/i18n/index.ts`、`src/client/index.ts`、
`src/shared/config.ts`、`tests/client/components/settings/figma-mcp-settings-card.spec.tsx`、`tests/client/i18n/locales.spec.ts`（第七处例外）。

## 待评审确认的两处口径（非我方可单方裁决）

1. **`useSyncExternalStore` 命中数**：票面写「只允许 1 处命中」。本仓机械判据（需求 2.1 / tasks 2.3 / 4.3）的语义单位是「一处**订阅**」；ESM 下「导入 + 调用」必然各占一行，故实测 2 行、订阅点 1 处（注释已不含该标识符，无法再压到 1 行而不引入 `import * as React` 之类的 grep 导向写法）。若父控制器要求逐行 1 命中，可再裁决改写形态。
2. **三段式 ① 段在 DOM 级不可达**：`SettingsCardShell` 只在 `snapshot.status === 'ready'` 时挂载 children（壳内 `ready` 门控），故卡体拿到 `settingsStatus` 时它必为 `'ready'`；需求 7.1 仍要求本卡**自己**判 `status !== 'ready'`（不依赖壳的实现假设），故该段保留并注释说明，DOM 级由「status 离开 ready → 卡体卸载、回来 → 状态行恢复」覆盖。此为 spec 期望与壳实现的既有差异，建议在收口时回报需求侧（同 tasks.md「实测差异」惯例）。
