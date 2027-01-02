# dsh-plugin-shared

简体中文 | [English](README.en.md)

源码直出共享库：本仓各插件包共用的 host 通用工具与 client 配置页控件；不做任何插件运行期功能，不发布 npm，不产出可被 `require` 的运行时包。

本包为非官方社区项目，与 DeepSeek 及文内提及的产品无关联；相关名称与商标归各自权利人所有。第三方声明与素材来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)，完整合规提醒见仓库根同名文件。

## 安装

### 基于本地

前置：Node `^24.22.3 || >=26.13.1`（`engines`）、pnpm 11.x。本包无产物（源码直出），"安装"即让消费包引用它：在消费包 `package.json` 的 `devDependencies` 加一条 `"@heavenzhen999/dsh-plugin-shared": "workspace:*"`，再在仓库根同步 workspace：

```sh
# 仓库根
pnpm install
```

**只许放 `devDependencies`**：放进 `dependencies` / `peerDependencies` 会被判为生产依赖而标记 external，运行期裸 `require` 失败。本包**无 build 步骤**。

### 基于 npm

本包不发布 npm，无 npm 安装入口；仅支持本仓消费包以 `workspace:*` 本地引用。

## 功能

本包两个入口共暴露六组能力：

- **host 通用工具**
  - 入口：`@heavenzhen999/dsh-plugin-shared`
  - 导出：请求信任围栏（`isIPv4Loopback` / `isLoopbackAddress` / `isLoopbackHostname` / `isTrustedRequest`）、JSON 请求 / 响应工具（`readJsonBody` / `writeJson` / `writeBytes` / `writeEmpty` / `JSON_HEADERS` /
    `JSON_BODY_MAX_BYTES`）、文本（`fmt` / `trimmedText`）、harness home 解析（`DSH_HOME_DIR_NAME` / `DSH_HOME_ENV` / `expandTildePath` / `resolveDshHome`）、错误消息（`messageOf` / `openErrorMessage` /
    `worktreeErrorMessage` / `errorHttp` + `ErrorLike` / `ErrorDetailLike` 类型）
- **client 配置页控件**
  - 入口：`@heavenzhen999/dsh-plugin-shared/client`
  - 导出：`SettingRow`（左文案 + 右控件，可选整行点击、行内写入反馈）、`classes`（`setting-row` 模块的 8 个哈希类名常量）、`SettingsFieldRow`（取值控件 + 同级常驻复位按钮）、`SettingsResetButton`（复位文字按钮）、`ActionRow`（动作行：标题 + 描述 + 行内唯一动作按钮）、
    `createBooleanOnlySettingsCard`（布尔单行卡工厂）、`Select`（官方 `Menu` 封装）、配置作用域类型 `SettingsPathOp` / `SettingsPathTarget` / `SettingsScopeFace` / `SettingsScopeSnapshotFace`
- **配置页注册（整包配置槽）**
  - 入口：`@heavenzhen999/dsh-plugin-shared/client`
  - 导出：`registerBundleConfigPage`（整包配置槽的注册入口：槽 key 取包名、取数用 profile 条目 id、注册项不带排序字段）、`PluginConfigPage`（注册点包装组件：摘要 / 整页两个视图分支，把注册期绑好的表单投影派生成卡自有 props，命名空间不可用时按字段默认值回退）、`CONFIG_PAGE_KEY` /
    `CONFIG_PAGE_TEXT_ZH` / `configPageText`（整页宿主表单的框架文案键、中文默认字典与缺键兜底取词）；卡片只渲染自有段面
- **通用文案层**
  - 入口：`@heavenzhen999/dsh-plugin-shared/client`
  - 导出：`SHELL_KEY` / `SHELL_TEXT` / `SHELL_TEXT_ZH` / `SHELL_TEXT_EN` / `registerPluginLocale`：`settings.*` 7 个键、标题 / 描述默认值与 zh / en 两份字典，并把本包字典注册进平台（自动垫底）；消费包只维护自定义层
- **槽名常量表**
  - 入口：`@heavenzhen999/dsh-plugin-shared/client`
  - 导出：十三条官方槽名 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` / `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` / `CONVERSATION_VIEW_SLOT` /
    `CONVERSATION_CHAT_NODE_SLOT` / `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` / `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` / `CONVERSATION_INPUT_LEFT_SLOT` / `SIDEBAR_FOOTER_ACTION_SLOT` / `CONTEXT_MENU_ICON_SLOT` /
    `CONVERSATION_INPUT_OVERLAY_SLOT` / `CONVERSATION_HERO_OPTIONS_SLOT` / `SHELL_OVERLAY_SLOT` / `PLUGINS_BUNDLE_CONFIG_SLOT`：十三条槽名的唯一字面量落点（`src/client/contracts/slot-names.ts`，零 import、零运行期逻辑）；
    槽的语义（`kind` / `scope` / `order`）不在此表，由声明包承担

- `Switch` **刻意不在导出面内**：各包直接使用官方 `@deepseek-ai/dsh-client-ui-primitives` 的 `Switch`（理由见[已知限制](../../docs/limits/plugin-shared.md)）。

## 消费方式

消费包按「安装」节的 `devDependencies` 声明引用本包；导入只经 `exports` 的两个入口：

```ts
// host 侧（cordis / node 半区）：只经本入口，不得 import 其内部文件路径
import { isTrustedRequest, readJsonBody, writeJson, writeBytes, fmt, messageOf } from '@heavenzhen999/dsh-plugin-shared'

// client 侧（浏览器半区）：配置页控件、槽字面量与通用文案
import {
  Select,
  SettingRow,
  SettingsFieldRow,
  SettingsResetButton,
  createBooleanOnlySettingsCard,
  registerBundleConfigPage,
  PluginConfigPage,
  registerPluginLocale,
} from '@heavenzhen999/dsh-plugin-shared/client'
```

上游真源是本包 `package.json` 的 `exports`（只开放 `"."` 与 `"./client"` 两个入口，无内部文件深链），故消费方**不得**直接 import 包内源码文件。

**导出使用方清单**（导出 → 消费包；消费文件列在表下逐项列出，`declare module` 的合并键不在本清单内，保留字面量，与本表靠钉值 spec 咬合）。门禁的共享导出判据核对**消费包列**与各包实际 `import` 语句是否等集（单向：清单声明什么就须真导入什么，无消费方的导出登记为 `—`）；`export type` 面不登记——编译期面没有运行时行为可断言。

| 导出                                         | 消费包                                                                                                               |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `ActionRow`                                  | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`                                                             |
| `AtomicWriteError`                           | `dsh-prompt-hub`                                                                                                     |
| `CONFIG_PAGE_KEY`                            | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-session-notification`             |
| `CONFIG_PAGE_TEXT_ZH`                        | `dsh-cost-panel`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-session-notification`           |
| `CONTEXT_MENU_ICON_SLOT`                     | `dsh-git-worktree`、`dsh-open-in-editor`                                                                             |
| `CONVERSATION_CHAT_NODE_SLOT`                | 无                                                                                                                   |
| `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`   | `dsh-prompt-hub`                                                                                                     |
| `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`    | `dsh-prompt-hub`                                                                                                     |
| `CONVERSATION_HERO_OPTIONS_SLOT`             | `dsh-git-worktree`                                                                                                   |
| `CONVERSATION_INPUT_LEFT_SLOT`               | `dsh-prompt-hub`                                                                                                     |
| `CONVERSATION_INPUT_OVERLAY_SLOT`            | `dsh-prompt-hub`                                                                                                     |
| `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` | `dsh-git-worktree` |
| `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` | `dsh-git-worktree`                                                                             |
| `createRouteErrorWriter`                     | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification` |
| `guardRoute`                                 | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification` |
| `isDirectoryPath`                            | `dsh-git-worktree`、`dsh-open-in-editor`                                                                             |
| `readObjectBody`                             | `dsh-cost-panel`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`                  |
| `SHELL_OVERLAY_SLOT`                         | `dsh-git-worktree`                                                                                                   |
| `writeErrorEnvelope`                         | `dsh-git-worktree`                                                                                                   |
| `writeFileAtomic`                            | `dsh-git-worktree`、`dsh-prompt-hub`                                                                                 |
| `writeFileAtomicSync`                        | `dsh-cost-panel`                                                                                                     |
| `CONVERSATION_VIEW_SLOT`                     | 无                                                                                                                   |
| `DOT_STATE_OF_TIER`                          | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`                                                             |
| `DSH_HOME_DIR_NAME`                          | `dsh-cost-panel`、`dsh-prompt-hub`                                                                                   |
| `DSH_HOME_ENV`                               | `dsh-cost-panel`、`dsh-prompt-hub`                                                                                   |
| `JSON_BODY_MAX_BYTES`                        | `dsh-figma-mcp`、`dsh-open-design-mcp`                                                                               |
| `JSON_HEADERS`                               | 无                                                                                                                   |

| 导出                            | 消费包                                                                                                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PLUGINS_BUNDLE_CONFIG_SLOT`    | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `PluginConfigPage`              | 无                                                                                                                                                              |
| `SHELL_KEY`                     | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `SHELL_TEXT`                    | 无                                                                                                                                                              |
| `SHELL_TEXT_EN`                 | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `SHELL_TEXT_ZH`                 | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `SIDEBAR_FOOTER_ACTION_SLOT`    | `dsh-cost-panel`                                                                                                                                                |
| `Select`                        | `dsh-cost-panel`                                                                                                                                                |
| `SettingRow`                    | 无                                                                                                                                                              |
| `SettingsFieldRow`              | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`                     |
| `SettingsResetButton`           | `dsh-open-in-editor`、`dsh-session-notification`                                                                                                                |
| `TAG_TONE_OF_TIER`              | `dsh-cost-panel`                                                                                                                                                |
| `booleanOnlyFieldRowLabels`     | `dsh-figma-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-ui-plus`                                                                                          |
| `classes`                       | 无                                                                                                                                                              |
| `configPageText`                | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-session-notification`                                                                            |
| `createBooleanOnlySettingsCard` | `dsh-git-worktree`                                                                                                                                              |
| `errorHttp`                     | 无                                                                                                                                                              |
| `expandTildePath`               | `dsh-cost-panel`                                                                                                                                                |
| `fmt`                           | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-session-notification`                                  |
| `isIPv4Loopback`                | 无                                                                                                                                                              |
| `isLoopbackAddress`             | 无                                                                                                                                                              |
| `isLoopbackHostname`            | 无                                                                                                                                                              |
| `isTrustedRequest`              | 无                                                                                                                                                              |
| `messageOf`                     | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`                                                              |
| `openErrorMessage`              | `dsh-open-in-editor`                                                                                                                                            |
| `readJsonBody`                  | `dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-in-editor`                                                                                                       |
| `registerBundleConfigPage`      | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `registerPluginLocale`          | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `resolveDshHome`                | `dsh-cost-panel`、`dsh-prompt-hub`                                                                                                                              |
| `rowStatusTextOf`               | `dsh-cost-panel`                                                                                                                                                |
| `trimmedText` | `dsh-cost-panel`、`dsh-open-in-editor` |
| `worktreeErrorMessage`          | `dsh-git-worktree`                                                                                                                                              |
| `writeBytes` | `dsh-session-notification` |
| `writeEmpty` | `dsh-open-in-editor`、`dsh-session-notification` |
| `writeJson`                     | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`                                            |

**消费文件明细**

- **`ActionRow`**：`packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx`、`packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx`
- **`AtomicWriteError`**：`packages/dsh-prompt-hub/src/host/behaviors/store.ts`
- **`CONFIG_PAGE_KEY`**：`packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`、`packages/dsh-cost-panel/tests/client/i18n/config-page-keys.spec.ts`、
  `packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts` 等 7 处
- **`CONFIG_PAGE_TEXT_ZH`**：`packages/dsh-cost-panel/tests/client/i18n/config-page-keys.spec.ts`、`packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`、
  `packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx`、
  `packages/dsh-open-in-editor/tests/client/components/settings/settings-card.spec.tsx` 等 6 处
- **`CONTEXT_MENU_ICON_SLOT`**：`packages/dsh-git-worktree/src/client/components/menu/context-menu-register.ts`、`packages/dsh-git-worktree/tests/client/components/menu/context-menu-register.spec.ts`、
  `packages/dsh-git-worktree/tests/client-index.spec.ts`、`packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts`、
  `packages/dsh-open-in-editor/tests/client/components/menu/context-menu-register.spec.ts`、`packages/dsh-open-in-editor/tests/client-index.spec.ts`、
  `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`、`packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts`
- **`CONVERSATION_CHAT_NODE_SLOT`**：—
- **`CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`**：`packages/dsh-prompt-hub/src/client/components/panels/clip-selection-action.ts`、`packages/dsh-prompt-hub/src/client/components/panels/register.ts`、
  `packages/dsh-prompt-hub/tests/client/components/panels/clip-selection-action.spec.ts`、`packages/dsh-prompt-hub/tests/index.spec.ts`、
  `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`、`packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts`
- **`CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`**：`packages/dsh-prompt-hub/src/client/components/panels/register.ts`、`packages/dsh-prompt-hub/src/client/components/panels/clip-interaction.ts`、
  `packages/dsh-prompt-hub/tests/client/components/panels/register.spec.ts`、`packages/dsh-prompt-hub/tests/client/components/panels/clip-interaction.spec.ts`、`packages/dsh-prompt-hub/tests/index.spec.ts`
- **`CONVERSATION_HERO_OPTIONS_SLOT`**：`packages/dsh-git-worktree/src/client/index.ts`、`packages/dsh-git-worktree/tests/client-index.spec.ts`、
  `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`
- **`CONVERSATION_INPUT_LEFT_SLOT`**：`packages/dsh-prompt-hub/src/client/components/panels/register.ts`、`packages/dsh-prompt-hub/tests/index.spec.ts`
  `packages/dsh-prompt-hub/tests/client/components/panels/register.
  spec.ts`
- **`CONVERSATION_INPUT_OVERLAY_SLOT`**：`packages/dsh-prompt-hub/src/client/components/panels/register.ts`、`packages/dsh-prompt-hub/tests/client/components/panels/register.spec.ts`
- **`CONVERSATION_SESSION_HEADER_ACTIONS_SLOT`**：`packages/dsh-git-worktree/src/client/index.ts`、`packages/dsh-git-worktree/tests/client-index.spec.ts` 等 2 处
- **`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT`**：`packages/dsh-git-worktree/tests/client-index.spec.ts`
- **`createRouteErrorWriter`**：`packages/*/src/host/routes/route-face.ts`、`packages/dsh-open-in-editor/src/host/routes/route-error.ts`
- **`guardRoute`**：`packages/*/src/host/routes/**` 的围栏首段
- **`isDirectoryPath`**：`packages/dsh-git-worktree/src/host/routes/route-face.ts`、`packages/dsh-open-in-editor/src/host/routes/route-deps.ts`
- **`readObjectBody`**：`packages/*/src/host/routes/route-face.ts`
- **`SHELL_OVERLAY_SLOT`**：`packages/dsh-git-worktree/src/client/index.ts`、`packages/dsh-git-worktree/tests/client-index.spec.ts`、`packages/dsh-plugin-shared/tests/client/contracts/slot-names.
  spec.ts`
- **`writeErrorEnvelope`**：`packages/dsh-git-worktree/src/host/routes/route-face.ts`
- **`writeFileAtomic`**：`packages/dsh-git-worktree/src/host/behaviors/manager.ts`、`packages/dsh-prompt-hub/src/host/behaviors/store.ts`
- **`writeFileAtomicSync`**：`packages/dsh-cost-panel/src/host/behaviors/balance-cache.ts`
- **`CONVERSATION_VIEW_SLOT`**：—
- **`DOT_STATE_OF_TIER`**：`packages/dsh-cost-panel/src/client/behaviors/status-tier.ts`、`packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx` 等 4 处
- **`DSH_HOME_DIR_NAME`**：`packages/dsh-cost-panel/src/host/behaviors/harness-providers.ts`、`packages/dsh-prompt-hub/src/host/behaviors/store.ts`
- **`DSH_HOME_ENV`**：`packages/dsh-cost-panel/src/host/behaviors/harness-providers.ts`、`packages/dsh-prompt-hub/src/host/behaviors/store.ts`
- **`JSON_BODY_MAX_BYTES`**：`packages/dsh-figma-mcp/src/host/routes/test.ts`、`packages/dsh-figma-mcp/tests/host/routes/index.spec.ts`、`packages/dsh-open-design-mcp/src/host/routes/detect.ts` 等 5 处
- **`JSON_HEADERS`**：—
- **`PLUGINS_BUNDLE_CONFIG_SLOT`**：`packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`、`packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts`、
  `packages/dsh-git-worktree/tests/client-index.spec.ts` 等 13 处
- **`PluginConfigPage`**：—
- **`SHELL_KEY`**：`packages/dsh-cost-panel/src/client/i18n/index.ts`、`packages/dsh-figma-mcp/src/client/i18n/index.ts`、`packages/dsh-git-worktree/src/client/i18n/index.ts` 等 12 处
- **`SHELL_TEXT`**：—
- **`SHELL_TEXT_EN`**：`packages/dsh-cost-panel/src/client/i18n/index.ts`、`packages/dsh-figma-mcp/src/client/i18n/index.ts`、`packages/dsh-open-design-mcp/src/client/i18n/index.ts` 等 13 处
- **`SHELL_TEXT_ZH`**：`packages/dsh-cost-panel/src/client/i18n/index.ts`、`packages/dsh-figma-mcp/src/client/i18n/index.ts`、`packages/dsh-git-worktree/src/client/i18n/index.ts` 等 22 处
- **`SIDEBAR_FOOTER_ACTION_SLOT`**：`packages/dsh-cost-panel/src/client/components/panels/register.ts`、`packages/dsh-cost-panel/src/client/components/panels/sidebar-strip-panel.tsx`
- **`Select`**：`packages/dsh-cost-panel/src/client/components/settings/add-provider-dialog.tsx`、`packages/dsh-cost-panel/src/client/components/settings/route-panel.tsx`
- **`SettingRow`**：—
- **`SettingsFieldRow`**：`packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx`、`packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx`、`packages/dsh-prompt-hub/src/client/components/settings/settings-card.tsx` 等 8 处
- **`SettingsResetButton`**：`packages/dsh-open-in-editor/src/client/components/settings/editor-preferences-table.tsx`、`packages/dsh-session-notification/src/client/components/settings/settings-card.tsx`
- **`TAG_TONE_OF_TIER`**：`packages/dsh-cost-panel/src/client/behaviors/status-tier.ts`、`packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx`、
  `packages/dsh-cost-panel/tests/client/components/panels/instance-strip-card.spec.tsx` 等 6 处
- **`booleanOnlyFieldRowLabels`**：`packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-open-in-editor/src/client/components/settings/settings-card.tsx`、`packages/dsh-prompt-hub/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-ui-plus/src/client/components/settings/settings-card.tsx`
- **`classes`**：—
- **`configPageText`**：`packages/dsh-cost-panel/tests/client/i18n/config-page-keys.spec.ts`、`packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts`、
  `packages/dsh-open-design-mcp/tests/client/i18n/config-page-keys.spec.ts` 等 5 处
- **`createBooleanOnlySettingsCard`**：`packages/dsh-git-worktree/src/client/components/settings/settings-card.tsx`
- **`errorHttp`**：—
- **`expandTildePath`**：`packages/dsh-cost-panel/src/host/behaviors/amr-config.ts`
- **`fmt`**：`packages/dsh-cost-panel/src/client/components/settings/settings-model.ts`、`packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`
  `packages/dsh-git-worktree/src/client/i18n/index.
  ts` 等 8 处
- **`isIPv4Loopback`**：—
- **`isLoopbackAddress`**：—
- **`isLoopbackHostname`**：—
- **`isTrustedRequest`**：—
- **`messageOf`**：`packages/dsh-cost-panel/src/client/behaviors/api.ts`、`packages/dsh-cost-panel/src/client/behaviors/route-api.ts`
  `packages/dsh-cost-panel/src/client/components/settings/route-panel.tsx` 等 12 处
- **`openErrorMessage`**：`packages/dsh-open-in-editor/src/client/components/menu/editor-failure.ts`、`packages/dsh-open-in-editor/tests/client/i18n/error-message.spec.ts`
- **`readJsonBody`**：`packages/dsh-cost-panel/src/host/routes/entries.ts`、`packages/dsh-cost-panel/src/host/routes/instance-collection.ts`、`packages/dsh-cost-panel/src/host/routes/instance-item.ts` 等
  13 处
- **`registerBundleConfigPage`**：`packages/dsh-cost-panel/src/client/components/settings/register.ts`、`packages/dsh-figma-mcp/src/client/components/settings/register.ts`、
  `packages/dsh-git-worktree/src/client/components/settings/register-settings-card.ts` 等 8 处
- **`registerPluginLocale`**：`packages/dsh-cost-panel/src/client/index.ts`、`packages/dsh-cost-panel/tests/client/i18n/config-page-keys.spec.ts`、`packages/dsh-figma-mcp/src/client/index.ts` 等 11 处
- **`resolveDshHome`**：`packages/dsh-cost-panel/src/host/behaviors/harness-providers.ts`、`packages/dsh-prompt-hub/src/host/behaviors/store.ts`
- **`rowStatusTextOf`**：`packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx`
- **`trimmedText`**：`packages/dsh-cost-panel/src/host/behaviors/amr-config.ts`、`packages/dsh-open-in-editor/src/client/behaviors/session-path.ts` 等 4 处
- **`worktreeErrorMessage`**：`packages/dsh-git-worktree/src/client/behaviors/worktree-api.ts`、`packages/dsh-git-worktree/tests/client/i18n/error-message.spec.ts`
- **`writeBytes`**：`packages/dsh-session-notification/src/host/routes/voice.ts`
- **`writeEmpty`**：`packages/dsh-open-in-editor/src/host/routes/editors.ts`、`packages/dsh-session-notification/src/host/routes/voice.ts`
- **`writeJson`**：`packages/dsh-cost-panel/src/host/routes/route-face.ts`、`packages/dsh-figma-mcp/src/host/routes/route-face.ts`、`packages/dsh-figma-mcp/src/host/routes/status.ts` 等 19 处

## 设计约束

- **单向依赖**：插件 → 共享库；本包**不得**依赖任何插件包的实现。例外仅为测试期读取两个消费包 locale 字典做回归，不影响运行期。
- **无产物、无构建入口**：**不得**新增 `lib/`、`tsdown.config.ts`、`tsconfig.build.json`、`cordis.patch.yml`、`dsh.bundle` 段——出现即说明定位漂移。
- **一组件一份 module**：本包的每份 `.module.css` 都与同名同目录的组件成对，当前三份分别由 `SettingRow`（行视觉）、`SettingsFieldRow`（行布局）、`ActionRow`（行布局）承载。消费包**不得**再以 `:global(.dsh-plugin-shared-*)` 复制 chrome。CSS 虚 id 的 `tagId` 取
  `<包名>/<css 文件名>`，跨包天然不冲突，故「同页多包重复注入」不成立。
- **client 纯度门**：`client` 侧源码**不得** import 白名单外的 `@deepseek-ai/*` **值**。命中即构建期 throw；白名单即平台模块表（`tsdown-base.ts` 的 `PLATFORM_MODULES`）：`react` / `react/jsx-runtime` / `react-dom` / `react-dom/client` / `@deepseek-ai/cordis` / `zod` /
  `@tanstack/react-virtual` / `@deepseek-ai/dsh-client-store` / `@deepseek-ai/dsh-client-ui-slots` / `@deepseek-ai/dsh-client-ui-primitives` / `@deepseek-ai/dsh-client-ui-dockkit`，其余一律 `import type`。
- **入口不得带 node 内建**：host 入口与版本常量出口**不得**静态 import `node:*`——host 入口同时被 client 半区值 import（`fmt` / `messageOf`），静态 node 内建 import 会污染浏览器 bundle；读 `package.json` 只走 `process.getBuiltinModule`，且只许在测试侧。
