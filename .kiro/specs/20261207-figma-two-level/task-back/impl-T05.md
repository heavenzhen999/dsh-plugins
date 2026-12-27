---
STATUS: READY_FOR_REVIEW
TASK: T05
RC: 1
EVIDENCE: task-back/logs/impl-T05-client.log
---

## 变更摘要

1. `FILES_CHANGED`（7 项）：`src/client/components/settings/register.ts`（重写）、`src/client/components/settings/figma-mcp-settings-card.tsx` → `figma-mcp-component-page.tsx`（改名 + 重写）、同名 `.module.css` 同步改名、`src/client/components/settings/card-api.ts`（注释随 6 字段收敛）、`src/client/components/settings/figma-mcp-fields.ts`（删）、`src/client/i18n/index.ts`（增删键）、`src/client/index.ts`（inject / 装配 / 注释）。
2. 注册点：`registerRowConfigPage(ctx, { packageName: PLUGIN_PACKAGE_NAME, rowId: ENTRY_ID, namespace: NS, card: seat })`；座位 `({ t }) => <FigmaMcpComponentPage t={t} api={getApi()} />`；`registerBundleConfigPage`、`FIGMA_MCP_FIELDS`、`fields` / `state` / `actions` props 适配全删（`registerBundleConfigPage` 在 `src` 0 命中）。
3. 组件页段结构：`verify` → `status` → 说明块（`data-guide`，无段标记、不计段数）；参数段、段标题、第四段 0；`[data-settings-field-row]` 0、`SettingsFieldRow`/`SettingsForm`/`SettingsResetButton`/`booleanOnlyFieldRowLabels` 仅注释负例出现、渲染树 0 节点；无「保存」「恢复默认」节点。
4. 四档映射落点 `statusBranchOf`（`figma-mcp-component-page.tsx`）：`testing` 优先灰「测试中」；`status === null` → 灰 `statusNoSurface`；`ready` → 绿；`plugin-disconnected` → 黄「桥已启动」；`dependency-missing` → 红；`unmounted` → 灰 `statusNotMounted`（说明句写「首次调用工具或点测试后启动」）；闭集外 → 灰 `statusUnknown`。取色经 `TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER`，包内 0 色值。测试完成后重拉读数（挂载 1 + 测试后 1），结果不回填状态段。
5. i18n：删 `enabledLabel` / `enabledDesc` / `settingsResetDefault` / `settingsInvalidValue` / `statusSnapshotPending*` / `statusUnmounted*` / `statusBridgeNotStarted*`（12 键，zh/en 双侧等键由 `satisfies` 锁）；黄档徽章改「桥已启动」并补说明句；新增 `statusNotMounted*`（徽章「状态未知」）与 `guidePort`（3055 提示）；`statusNoSurface` 徽章改「状态未知」；`statusUnknown*` 保留给闭集外读数；`testFail` 补下一步、`testHint` 改懒挂载口径、`statusPluginDisconnectedSummary` / `statusDependencyMissingSummary` 去掉已退场的「启用」话术。
6. CSS：删除字段行相关叙述与参数段口径，保留验证段 / 状态段 / 说明块布局（无字段行、复位按钮样式）。
7. 改名理由：`FigmaMcpComponentPage` 与文件名必须同义（`dsh(component-file-case)` / `R-1-CL-VIEW-1`），故文件名随组件名改为 `figma-mcp-component-page.tsx`（+ 同名 CSS module）；仍在 `src/client/components/settings/` 边界内，`git mv` 保留历史。
8. RC：`vitest run tests/client` **RC=1**（`4 failed | 1 passed` 文件、`5 failed | 9 passed` 用例，全部旧断言/旧 import）；`typecheck` **RC=2**（78 错**全在 `tests/**`**，`^src/` 错误 **0**）；`oxfmt --check` RC=0、`oxlint --deny-warnings` RC=0。

## 证据明细

**RED（实现前，临时自验用例，跑完即删）** `vitest run tests/client/tmp-t05-sc20.spec.tsx --maxWorkers=1` → RC=1，`Test Files 1 failed`，`Tests no tests`：旧卡体在 T03 之后**根本装载不起来**——`TypeError: Cannot read properties of undefined (reading 'enabled')` at `figma-mcp-fields.ts:29`（参数段唯一数据源 `CONFIG_DEFAULTS.enabled` 已随 `config.enabled` 退场）。同日志附静态证据：旧卡 `[SECTION_ATTR]: 'parameters' | 'verify' | 'status'` 三段（顺序错、多参数段）、`FIGMA_MCP_FIELDS.map` + `SettingsFieldRow` 渲染字段行、字典残留 `statusUnmounted*` / `statusBridgeNotStarted*` / `statusSnapshotPending*` / `enabledLabel`。全文 `task-back/logs/impl-T05-red.log`。

**GREEN（实现后，同一断言集，只把 render 的 props 换成 `{ t, api }`）** → RC=0，`13 passed`，覆盖：段恰为 verify/status + 文档序 verify→status→guide；字段行 0 / 无保存与恢复默认；唯一按钮 + 提示句 + 结果 0 条；说明块三行 + 3055 + 链接且无段标记；四档徽章文本 / 档位 / tone / dot（`neutral` 灰）；灰档说明含「首次调用工具」；徽章不含分隔符；点测试三态（禁用 + 「测试中…」+ 旧结果清空 → 结果恰 1 条 → 读数 1→2 且状态段取重拉读数）；失败行含 code + reason + 下一步。临时用例已删（`git status` 无 `tests/**` 变更）。全文 `task-back/logs/impl-T05-green.log`。

**typecheck 红点归属**：`78 error TS`，按文件全部落在 6/7 号票承接面——`tests/tools/index.spec.ts`(22)、`tests/client/components/settings/figma-mcp-settings-card.spec.tsx`(21，旧 `FIGMA_MCP_FIELDS`/`CONFIG_DEFAULTS`/旧组件名/旧路径)、`tests/client/components/settings/figma-mcp-fields.spec.ts`(20，随源文件删除)、`tests/client/i18n/locales.spec.ts`(6，旧分支键名)、`tests/routes/index.spec.ts`(4)、`tests/tools/tool-registry.spec.ts`(2)、`tests/client/components/settings/register.spec.ts`(1，`registerSettingsCard` 更名)、`tests/client/components/settings/card-api.spec.ts`(1)、`tests/bundle-entry-id.spec.ts`(1)。`grep 'error TS' … | grep -c '^src/'` = **0**。

**tests/client 红点归属**：`figma-mcp-fields.spec.ts`（模块已删，6 号票删文件）、`figma-mcp-settings-card.spec.tsx`（旧 import 无法解析，6 号票改写）、`locales.spec.ts`（1 例：旧分支键 `statusSnapshotPending` / `statusUnmounted` / `statusBridgeNotStarted` 不在字典里）、`register.spec.ts`（4 例：`registerSettingsCard is not a function` + 旧 `plugins.bundle.config` 断言）。无一条指住本票实现缺陷（本票新增的段位 / 四档 / 三态 / 读数计数由已删的临时用例 13/13 判绿）。

**SC-20 逐条达标**（ui-design.md:43-51）
1. 段序验证段 → 状态段 → 说明块；`[data-config-section]` 恰 `verify` / `status`，无 `parameters`、无段标题：临时用例 1、4 判绿。
2. 本包行槽注册 1 条、包槽 0 条（`registerBundleConfigPage` 0 命中），故 `[data-plugin-config]` 包页 0 / 行页 1 由宿主按注册项渲染；`[data-settings-field-row]` 0；无保存 / 恢复默认 / 草稿控件：临时用例 2 判绿。
3. 验证段唯一按钮、未测试仅提示句、进行中禁用 + 「测试中…」+ 清旧结果、完成后恰 1 条：临时用例 3、11 判绿。
4. 状态点 + 徽章 + 说明句，四档徽章逐档可判、无第五档：临时用例 5–9 判绿（`unmounted` / `null` 同落灰但说明句不同）。
5. 状态段只随读数变化、测试结果不进状态段、读数 挂载 1 + 测试后 +1：临时用例 11 判绿（`calls.status` 1→2，徽章取重拉后的黄档）。
6. 说明块「使用前置」标题 + 三行前置 + 3055 另一行、不带段标记：临时用例 4 判绿。
7. 页内文案全部取自 `src/client/i18n/index.ts`（临时用例用纯字典 `t` 逐字比对，组件内 0 硬编码文案；zh/en 双侧等键由 `satisfies Record<FigmaMcpKey, string>` 编译期锁）。
8. 页头（面包屑 / 图标 / 行开关 / 标题 / 行 id / 模块名 / 描述）由宿主绘制：组件页不渲染其中任何一项，只渲染两段 + 说明块。

**自验读数（已并入 `impl-T05-client.log` 尾部）**：`figma-mcp-fields|FIGMA_MCP_FIELDS`（src）= **0**；`plugins.row.config|registerRowConfigPage`（src）= 8（注册器调用 1、注释 7）；`data-config-section` 读到 `verify` / `status` 两段；`rowId: ENTRY_ID` 与 `ENTRY_ID = 'heavenzhen999-dsh-figma-mcp'` 逐字一致；`inject = ['locale', 'slots']`；`src/client` 内 `enabled` = 0。

**预期中间态**：`tests/client/**` 的红与 typecheck 的 `tests/**` 红全部承接 6 号票（同票改写旧 import / 旧断言 / 删 `figma-mcp-fields.spec.ts`）；本票未改 `tests/**`、未改 `tasks.md`、未提交。

**两处待评审确认（非阻断）**：
- `KEY.title` / `KEY.description` 仍保留、组件页不渲染：票面 i18n 删除清单未含这两个键（页头标题 / 描述由宿主绘制），本票按票面执行、未自作删除。
- 注册点导出更名 `registerSettingsCard` → `registerComponentPage`（deps 类型同步 `FigmaMcpComponentPageDeps`）：与两级页口径一致，6 号票改写 `register.spec.ts` 时按新名接线。
