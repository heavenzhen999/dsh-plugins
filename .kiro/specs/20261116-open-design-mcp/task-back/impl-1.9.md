---
STATUS: READY_FOR_REVIEW
TASK: 1.9
RC: 0
EVIDENCE: task-back/logs/impl-1.9-{red-test,test,typecheck,lint,rg-order,check-repo}.log
---

# 任务 1.9 回执 · 本包 i18n 骨架、注册点与占位卡（包内）

## 变更摘要

按 RED → GREEN 落定三件产物（均在包内，未碰 shared、未改 tasks.md、未提交）。

### 1) RED：两份 spec 先红

- `packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts`（3 例）：`NS` 与 `cordis.patch.yml` 条目 id 逐字一致（从 patch 文件回读同判据，仓检 `R-1-CL-I18N-1` 的单测侧镜像）、zh/en 键集合一致、两侧取值非空。
- `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`（3 例，`// @vitest-environment jsdom` + `@testing-library/react`）：① `order` 按短名与 shared 常量表 `PLUGINS_SETTINGS_CARD_ORDER['open-design-mcp']` 逐值相等、`id` 为短名、`locale` 为 `NS`；② deps 的 `scope` 经注入面 `{ scope }` 原样透传；③ **用桩 `commit`** 走真实注册点取出卡组件并渲染，断言标题 `zh[KEY.title]` 与 `role="status"` 状态位文案就位、且桩未被调用（占位卡不写回，真实写回验收在 3.5）。
- RED 实测：两份 spec 均因源文件不存在而失败（`Test Files 2 failed | 3 passed`，日志见 `impl-1.9-red-test.log`）——先红后绿成立。

### 2) GREEN：三个源文件 + 一份样式

- `src/client/i18n/index.ts`：`NS = 'heavenzhen999-dsh-open-design-mcp'`（与 patch 条目 id 逐字一致，3.3 只填词不改它）；`KEY` 常量对象（`title` 用通用键名 `settings.title` 覆盖 shared 兜底值、`statusIdle`）；`zh` / `en` 以 `satisfies Record<OpenDesignMcpKey, string>` 做编译期锁，当前取设计稿文案（标题 `Open Design MCP`、空态 `未配置`）。
- `src/client/components/settings/register.ts`：导出 `registerSettingsCard(ctx, deps)` 与 `PLUGIN_SHORT = 'open-design-mcp'`；`order` 直接取 `PLUGINS_SETTINGS_CARD_ORDER[PLUGIN_SHORT]`，**包内无 order 字面量**；注册走 shared 的 `registerPluginsSettingsCard`（宿主席位协商由 shared 内部完成）、`locale: NS`、`tab: PluginsSettingsTab`；缺 `slots` 时 fail-open 返回 `undefined`。
- `src/client/components/settings/open-design-mcp-settings-card.tsx`：占位卡（本地 §SettingsCard 的最小子集）——`<h3>` 标题 + `<p role="status">` 状态位；props 面 `{ t?, commit }`，`t` 缺席时回落本包 zh 表（不落回 key 原文），`commit` 系写回通道的座位契约位（本票不接线）。`CommitChannel` 按 design §ConfigSchema 的两字段面自述（client 半区不得 import `behaviors/config.ts`）。
- `src/client/components/settings/open-design-mcp-settings-card.module.css`：标题/状态位两段；因仓内无全局 CSS reset，承载文本的元素显式 `margin: 0`、容器显式 `line-height: 1.6`；token 取官方 alias（`label-primary` / `label-secondary`），无 `!important`、无 `:global(.dsh-plugin-shared-*)` 复制。
- `tests/stubs/ui-primitives.ts`：**vitest 替身**（`vitest.config.ts` 早已声明 `stubs: ['ui-primitives', …]`，但替身文件按约定随首个用到的票据落盘）。本包用例经 `@heavenzhen999/dsh-plugin-shared/client` 间接加载 `select.tsx` / `settings-card-shell.tsx`，只需 `IconChevronDownOutlineRegular` 与 `Menu` 两个绑定；`Switch` / `Pill` / `StateDot` 留待首个真正渲染它们的票据（3.4 起）。

### 3) 边界内的两处取舍

1. **不动 `client/index.ts`**：本票可观察完成只要求「register 导出可被单测直接调用」，而 tasks.md 3.4 明确「填充 1.2 建的空占位 `src/client/index.ts` 的挂载段…引用 1.9 的注册点」。故本票只落注册助手，挂载归 3.4，避免与 3.4 的挂载段重复改同一文件。
2. **占位卡未接 shared 卡壳**：design §SettingsCard 的「经 shared 卡壳挂到设置列表」属完整卡（3.4），本票边界写明「不写完整设置卡」。

## 证据明细

| 项 | 命令 | 结果 |
|---|---|---|
| RED | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | RC=1，`Test Files 2 failed \| 3 passed`，失败原因：`src/client/i18n/index.ts` / `register.ts` 尚不存在 |
| GREEN 测试 | 同上 | **RC=0**，`Test Files 5 passed (5)` / `Tests 39 passed (39)`（新增 6 例全绿） |
| 类型 | `pnpm -C packages/dsh-open-design-mcp typecheck` | **RC=0**（`tsc --noEmit` 无输出） |
| lint | `./node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-open-design-mcp` | **RC=0**，`0 warnings and 0 errors`（17 files） |
| order 字面量 | `rg -n '\b100\b' packages/dsh-open-design-mcp/src` | **零命中**（RC=1 即无匹配，无豁免、无改注释） |
| 仓检 | `pnpm check:repo` | **RC=0**，`R-1-CL-I18N-1` 零命中；输出中 `open-design-mcp` 零命中 |

日志落点：`.kiro/specs/20261116-open-design-mcp/task-back/logs/impl-1.9-{red-test,test,typecheck,lint,rg-order,check-repo}.log`。

行为面证据：`tests/client/components/settings/register.spec.tsx` 的「order 按短名取自 shared 常量表」「占位卡渲染标题与状态位；桩 commit 不被触发」两例直接命中 tasks.md 1.9 的可观察完成；`tests/client/i18n/locales.spec.ts` 从 patch 文件回读条目 id，锁死「NS 逐字一致」。

## 未决/交由控制器裁决

- **shared 两处「9 张卡」注释已过期**（本票边界不含 `packages/dsh-plugin-shared/**`，未改）：`src/client/contracts/slot-names.ts:14`（「…与 9 张卡注册于此」）与 `src/client/behaviors/plugins-settings-seat.ts:26`（「9 张卡注册于此」）——`PLUGINS_SETTINGS_CARD_ORDER` 现为 10 条（含 `open-design-mcp`），应改为 10。
- `CommitChannel` 的字段面在 client 半区自述（`{ enabled?, rawConfig? }`），与 `behaviors/config.ts` 的 `Config` 同面但不同源（client 不得 import 那份 schema）。3.5 接真实通道时若把类型上提为跨半区共用文件，本处改 import、签名不变。
