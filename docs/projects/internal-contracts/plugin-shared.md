# 内部契约：dsh-plugin-shared

> 定位：共享库 `dsh-plugin-shared` 的源码与测试布局、内部实现契约，以及从包 README 下沉的实现事实——入口与产物形态、源码落点与视觉自持、测试环境、新增导出流程、依赖例外与入口约束。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 入口与产物形态

- `packages/dsh-plugin-shared/package.json` 的 `exports` 只有 `"."` 与 `"./client"` 两条，均直指源码：`"."` → `./src/index.ts`、`"./client"` → `./src/client/index.ts`。
- **无产物**：无 `lib/`、`tsdown.config.ts`、`tsconfig.build.json`、`cordis.patch.yml`，无 `dsh.bundle` 段；不发布 npm，不产出可被 `require` 的运行时包，构建期内联进各消费包。
- 本包只做 host 通用工具（回环判定 / JSON 信封 / 模板插值 / harness home 解析 / 错误消息）与 client 配置页控件，不做任何插件运行期功能。
- `package.json` 不设 `files` 字段，发布形态保持现状。
- `package.json` 的 `license` 为 `MIT`；包根 `LICENSE` 为 MIT 全文，第三方声明见包根 [THIRD-PARTY-NOTICES.md](../../../packages/dsh-plugin-shared/THIRD-PARTY-NOTICES.md)（来源登记见仓库根 [THIRD-PARTY-NOTICES.md](../../../THIRD-PARTY-NOTICES.md)）。

## 2 源码落点与视觉自持

- host 入口位于 `packages/dsh-plugin-shared/src/index.ts`；client 半区位于 `packages/dsh-plugin-shared/src/client/`。
- 槽名常量（13 条上游官方槽名，本仓没有自有槽常量）的唯一字面量落点是 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`，该文件零 import、零运行期逻辑；槽的语义（`kind` / `scope` / `order`）与座位类型不在此表，由声明包承担（本仓没有自有槽常量，也没有座位镜像文件）。
- 视觉自持一组件一份：`packages/dsh-plugin-shared/src/client/components/base/setting-row.module.css` 由同名同目录的 `SettingRow` 承载
  `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.module.css` 由
  `SettingsFieldRow` 承载、`packages/dsh-plugin-shared/src/client/components/settings/action-row.module.css` 由 `ActionRow` 承载（组件内部布局，不对消费包暴露类名）。
- `packages/dsh-plugin-shared/src/client/components/base/classes.ts` 把 `setting-row` module 的 8 个哈希类名以同名常量导出，作为消费包在自己节点 `className` 上复用行视觉的稳定选择器契约；消费包不得再以 `:global(.dsh-plugin-shared-*)` 复制
  chrome（`R-CLIENT-SHARED-STYLES`）。

## 3 测试环境与布局

- 测试环境：vitest 默认 node 环境，需要 DOM 的 spec 在文件头 `// @vitest-environment jsdom` 切换（`packages/dsh-plugin-shared/tests/client/*.spec.tsx` 即此形态）。
- spec 由 `packages/dsh-plugin-shared/vitest.config.ts` 的 `tests/**/*.spec.ts(x)` 递归匹配，新增子目录无需改配置。
- 单向依赖的测试期例外：`packages/dsh-plugin-shared/tests/host/i18n/error-message.spec.ts` 读两个消费包的 locale 字典做回归（仅测试期，不影响运行期）。
- 槽名常量与本仓钉值表的咬合用例位于 `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`。

## 4 新增导出与依赖例外

- 新增导出（上位 R17）：必须同时补 `packages/dsh-plugin-shared/tests/` 下同名 `.spec`，并补被消费包的消费点测试——目前 8 个消费包为 `dsh-cost-panel` / `dsh-figma-mcp` / `dsh-git-worktree` / `dsh-open-design-mcp` / `dsh-open-in-editor` /
  `dsh-prompt-hub` / `dsh-session-notification` / `dsh-ui-plus`；配置页注册一律经 `registerBundleConfigPage` 整包槽；卡体自持。使用方清单真源是包 README 的导出使用方清单：`dsh-prompt-hub` 消费 `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`、`CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`、`SettingsFieldRow`、`booleanOnlyFieldRowLabels` 等，设置卡遍历本地字段表、逐行用共享字段行渲染。
- 单向依赖：插件 → 共享库；本包不得依赖任何插件包的实现（上位 R16）。唯一例外为本包测试期对两个消费包 locale 字典的回归读取。

## 5 纯度门与入口约束的源码落点

- `packages/dsh-plugin-shared/src/index.ts` 不得静态 import `node:*`；读 `package.json` 只走 `process.getBuiltinModule`，且只许在测试侧。
- client 纯度门覆盖 `packages/dsh-plugin-shared/src/client/**`：不得 import 白名单外的 `@deepseek-ai/*` 值（白名单见包 README 的「设计约束」）；命中即构建期 throw，其余一律 `import type`。
