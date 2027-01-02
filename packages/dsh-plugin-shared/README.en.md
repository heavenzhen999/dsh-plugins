# dsh-plugin-shared

[简体中文](README.md) | English

Source-only shared library: host utilities and client config-page controls shared by the plugin packages in this repository; it provides no plugin runtime features, is not published to npm, and does
not produce a runtime package that can be `require`d..

This package is an unofficial community project, not affiliated with DeepSeek or the products mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

Prerequisite: Node `^24.22.3 || >=26.13.1` (`engines`), pnpm 11.x. This package has no build output (source-only); "installing" it means making a consumer
package reference it: add `"@heavenzhen999/dsh-plugin-shared": "workspace:*"` to `devDependencies` in the consumer package's `package.json`, then sync the workspace at
the repository root:

```sh
# 仓库根
pnpm install
```

**`devDependencies` only**: putting it in `dependencies` / `peerDependencies` marks it as a production dependency and externalizes it, so a bare runtime `require`
fails. This package has **no build step**.

### npm mode

This package is not published to npm and has no npm installation entry; it is only referenced locally by consumer packages in this repository with `workspace:*`.

## Features

The two entry points expose seven capability groups:

- **host 通用工具**
  - Entry：`@heavenzhen999/dsh-plugin-shared`
  - Exports：请求信任围栏（`isIPv4Loopback` / `isLoopbackAddress` / `isLoopbackHostname` / `isTrustedRequest`）、JSON 请求 / 响应工具（`readJsonBody` / `writeJson` / `writeBytes` / `writeEmpty` / `JSON_HEADERS` /
    `JSON_BODY_MAX_BYTES`）、文本（`fmt` / `trimmedText`）、harness home 解析（`DSH_HOME_DIR_NAME` / `DSH_HOME_ENV` / `expandTildePath` / `resolveDshHome`）、错误消息（`messageOf` / `openErrorMessage` /
    `worktreeErrorMessage` / `errorHttp` + `ErrorLike` / `ErrorDetailLike` 类型）
- **client 配置页控件**
  - Entry：`@heavenzhen999/dsh-plugin-shared/client`
  - Exports：`SettingRow`（左文案 + 右控件，可选整行点击、行内写入反馈）、`classes`（`setting-row` 模块的 8 个哈希类名常量）、`SettingsFieldRow`（取值控件 + 同级常驻复位按钮）、`SettingsResetButton`（复位文字按钮）、`ActionRow`（动作行：标题 + 描述 + 行内唯一动作按钮）、
    `createBooleanOnlySettingsCard`（布尔单行卡工厂）、`Select`（官方 `Menu` 封装）、配置作用域类型 `SettingsPathOp` / `SettingsPathTarget` / `SettingsScopeFace` / `SettingsScopeSnapshotFace`
- **配置页注册（整包配置槽）**
  - Entry：`@heavenzhen999/dsh-plugin-shared/client`
  - Exports：`registerBundleConfigPage`（整包配置槽的注册入口：槽 key 取包名、取数用 profile 条目 id、注册项不带排序字段）、`PluginConfigPage`（注册点包装组件：摘要 / 整页两个视图分支，把注册期绑好的表单投影派生成卡自有 props，命名空间不可用时按字段默认值回退）、`CONFIG_PAGE_KEY` /
    `CONFIG_PAGE_TEXT_ZH` / `configPageText`（整页宿主表单的框架文案键、中文默认字典与缺键兜底取词）；卡片只渲染自有段面
- **通用文案层**
  - Entry：`@heavenzhen999/dsh-plugin-shared/client`
  - Exports：`SHELL_KEY` / `SHELL_TEXT` / `SHELL_TEXT_ZH` / `SHELL_TEXT_EN` / `registerPluginLocale`：`settings.*` 7 个键、标题 / 描述默认值与 zh / en 两份字典，并把本包字典注册进平台（自动垫底）；消费包只维护自定义层
- **槽名常量表**
  - Entry：`@heavenzhen999/dsh-plugin-shared/client`
  - Exports：thirteen official slot names `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` / `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` /
    `CONVERSATION_VIEW_SLOT` / `CONVERSATION_CHAT_NODE_SLOT` / `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT` / `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` / `CONVERSATION_INPUT_LEFT_SLOT` / `SIDEBAR_FOOTER_ACTION_SLOT` / `CONTEXT_MENU_ICON_SLOT` /
    `CONVERSATION_INPUT_OVERLAY_SLOT` / `CONVERSATION_HERO_OPTIONS_SLOT` / `SHELL_OVERLAY_SLOT` / `PLUGINS_BUNDLE_CONFIG_SLOT`：the single literal source of these thirteen slot names (`src/client/contracts/slot-names.ts`，零 import、零运行期逻辑）；
    槽的语义（`kind` / `scope` / `order`）不在此表，由声明包承担

- `Switch` is **intentionally not part of the export surface**: packages use the official `@deepseek-ai/dsh-client-ui-primitives` `Switch` directly (rationale in
  [Known limitations](../../docs/limits/plugin-shared.md)).

## Usage

Consumer packages declare this package in `devDependencies` as described in "Installation"; imports go only through the two `exports` entry points:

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

The upstream source of truth is this package's `package.json` `exports` (only `"."` and `"./client"` are exposed, with no deep links into internal files), so consumers **must not** import this
package's source files directly.

**Export consumer list** (export → consumer package; consumer files are listed below). The shared-export gate checks
the consumer package column against actual imports; exports with no consumer are registered as `—`; `export type`
faces are not registered.

| Export                                       | Consumer packages                                                                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `ActionRow`                                  | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`                                                             |
| `AtomicWriteError`                           | `dsh-prompt-hub`                                                                                                     |
| `CONFIG_PAGE_KEY`                            | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-session-notification`             |
| `CONFIG_PAGE_TEXT_ZH`                        | `dsh-cost-panel`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-session-notification`                              |
| `CONTEXT_MENU_ICON_SLOT`                     | `dsh-git-worktree`、`dsh-open-in-editor`                                                                             |
| `CONVERSATION_CHAT_NODE_SLOT`                | —                                                                                                                    |
| `CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`   | `dsh-prompt-hub`                                                                                                     |
| `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`    | `dsh-prompt-hub`                                                                                                     |
| `CONVERSATION_HERO_OPTIONS_SLOT`             | `dsh-git-worktree`                                                                                                   |
| `CONVERSATION_INPUT_LEFT_SLOT`               | `dsh-prompt-hub`                                                                                                     |
| `CONVERSATION_INPUT_OVERLAY_SLOT`            | `dsh-prompt-hub`                                                                                                     |
| `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` | `dsh-git-worktree` |
| `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` | `dsh-git-worktree`                                                                             |
| `createRouteErrorWriter`                     | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub` |
| `guardRoute`                                 | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub` |
| `isDirectoryPath`                            | `dsh-git-worktree`、`dsh-open-in-editor`                                                                             |
| `readObjectBody`                             | `dsh-cost-panel`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`                  |
| `SHELL_OVERLAY_SLOT`                         | `dsh-git-worktree`                                                                                                   |
| `writeErrorEnvelope`                         | `dsh-git-worktree`                                                                                                   |
| `writeFileAtomic`                            | `dsh-git-worktree`、`dsh-prompt-hub`                                                                                 |
| `writeFileAtomicSync`                        | `dsh-cost-panel`                                                                                                     |
| `CONVERSATION_VIEW_SLOT`                     | —                                                                                                                    |
| `DOT_STATE_OF_TIER`                          | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`                                                             |
| `DSH_HOME_DIR_NAME`                          | `dsh-cost-panel`、`dsh-prompt-hub`                                                                                   |
| `DSH_HOME_ENV`                               | `dsh-cost-panel`、`dsh-prompt-hub`                                                                                   |
| `JSON_BODY_MAX_BYTES`                        | `dsh-figma-mcp`、`dsh-open-design-mcp`                                                                               |
| `JSON_HEADERS`                               | —                                                                                                                    |

| Export                          | Consumer packages                                                                                                                                               |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PLUGINS_BUNDLE_CONFIG_SLOT`    | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `PluginConfigPage`              | —                                                                                                                                                               |
| `SHELL_KEY`                     | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `SHELL_TEXT`                    | —                                                                                                                                                               |
| `SHELL_TEXT_EN`                 | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `SHELL_TEXT_ZH`                 | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` |
| `SIDEBAR_FOOTER_ACTION_SLOT`    | `dsh-cost-panel`                                                                                                                                                |
| `Select`                        | `dsh-cost-panel`                                                                                                                                                |
| `SettingRow`                    | —                                                                                                                                                               |
| `SettingsFieldRow`              | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`                     |
| `SettingsResetButton`           | —                                                                                                                                                               |
| `TAG_TONE_OF_TIER`              | `dsh-cost-panel`                                                                                                                                                |
| `booleanOnlyFieldRowLabels`     | `dsh-figma-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-ui-plus`                                                                                          |
| `classes`                       | —                                                                                                                                                               |
| `configPageText`                | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-session-notification`                                                                            |
| `createBooleanOnlySettingsCard` | `dsh-git-worktree`                                                                                                                                              |
| `errorHttp`                     | —                                                                                                                                                               |
| `expandTildePath`               | `dsh-cost-panel`                                                                                                                                                |
| `fmt`                           | `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-session-notification`                                  |
| `isIPv4Loopback`                | —                                                                                                                                                               |
| `isLoopbackAddress`             | —                                                                                                                                                               |
| `isLoopbackHostname`            | —                                                                                                                                                               |
| `isTrustedRequest`              | —                                                                                                                                                               |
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

**Consumer files**

- **`ActionRow`**: `packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx`
- **`AtomicWriteError`**: `packages/dsh-prompt-hub/src/host/behaviors/store.ts`
- **`CONFIG_PAGE_KEY`**: `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`、`packages/dsh-cost-panel/tests/client/i18n/config-page-keys.spec.ts`、
  `packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts` 等 7 处
- **`CONFIG_PAGE_TEXT_ZH`**: `packages/dsh-cost-panel/tests/client/i18n/config-page-keys.spec.ts`、`packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`、
  `packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx` 等 5 处
- **`CONTEXT_MENU_ICON_SLOT`**: `packages/dsh-git-worktree/src/client/components/menu/context-menu-register.ts`、
  `packages/dsh-git-worktree/tests/client/components/menu/context-menu-register.spec.ts`、 `packages/dsh-git-worktree/tests/client-index.spec.ts`、
  `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts`、 `packages/dsh-open-in-editor/tests/client/components/menu/context-menu-register.spec.ts`、
  `packages/dsh-open-in-editor/tests/client-index.spec.ts`、 `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`、
  `packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts`
- **`CONVERSATION_CHAT_NODE_SLOT`**: —
- **`CONVERSATION_CHAT_SELECTION_ACTIONS_SLOT`**: `packages/dsh-prompt-hub/src/client/components/panels/clip-selection-action.ts`、`packages/dsh-prompt-hub/src/client/components/panels/register.ts`、
  `packages/dsh-prompt-hub/tests/client/components/panels/clip-selection-action.spec.ts`、`packages/dsh-prompt-hub/tests/index.spec.ts`、
  `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`、`packages/dsh-plugin-shared/tests/client/contracts/client-entry.spec.ts`
- **`CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`**: `packages/dsh-prompt-hub/src/client/components/panels/register.ts`、`packages/dsh-prompt-hub/src/client/components/panels/clip-interaction.ts`、
  `packages/dsh-prompt-hub/tests/client/components/panels/register.spec.ts`、`packages/dsh-prompt-hub/tests/client/components/panels/clip-interaction.spec.ts`、`packages/dsh-prompt-hub/tests/index.spec.ts`
- **`CONVERSATION_HERO_OPTIONS_SLOT`**: `packages/dsh-git-worktree/src/client/index.ts`、`packages/dsh-git-worktree/tests/client-index.spec.ts`、
  `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`
- **`CONVERSATION_INPUT_LEFT_SLOT`**: `packages/dsh-prompt-hub/src/client/components/panels/register.ts`、`packages/dsh-prompt-hub/tests/index.spec.ts`
  `packages/dsh-prompt-hub/tests/client/components/panels/register.spec.ts`
- **`CONVERSATION_INPUT_OVERLAY_SLOT`**: `packages/dsh-prompt-hub/src/client/components/panels/register.ts`、
  `packages/dsh-prompt-hub/tests/client/components/panels/register.spec.ts`
- **`CONVERSATION_SESSION_HEADER_ACTIONS_SLOT`**: `packages/dsh-git-worktree/src/client/index.ts`、`packages/dsh-git-worktree/tests/client-index.spec.ts` 等 2 处
- **`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT`**: `packages/dsh-git-worktree/tests/client-index.spec.ts`
- **`createRouteErrorWriter`**: `packages/*/src/host/routes/route-face.ts`、`packages/dsh-open-in-editor/src/host/routes/route-error.ts`
- **`guardRoute`**: `packages/*/src/host/routes/**` 的围栏首段
- **`isDirectoryPath`**: `packages/dsh-git-worktree/src/host/routes/route-face.ts`、`packages/dsh-open-in-editor/src/host/routes/route-deps.ts`
- **`readObjectBody`**: `packages/*/src/host/routes/route-face.ts`
- **`SHELL_OVERLAY_SLOT`**: `packages/dsh-git-worktree/src/client/index.ts`、`packages/dsh-git-worktree/tests/client-index.spec.ts`、
  `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`
- **`writeErrorEnvelope`**: `packages/dsh-git-worktree/src/host/routes/route-face.ts`
- **`writeFileAtomic`**: `packages/dsh-git-worktree/src/host/behaviors/manager.ts`、`packages/dsh-prompt-hub/src/host/behaviors/store.ts`
- **`writeFileAtomicSync`**: `packages/dsh-cost-panel/src/host/behaviors/balance-cache.ts`
- **`CONVERSATION_VIEW_SLOT`**: —
- **`DOT_STATE_OF_TIER`**: `packages/dsh-cost-panel/src/client/behaviors/status-tier.ts`、`packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx` 等 4 处
- **`DSH_HOME_DIR_NAME`**: `packages/dsh-cost-panel/src/host/behaviors/harness-providers.ts`、`packages/dsh-prompt-hub/src/host/behaviors/store.ts`
- **`DSH_HOME_ENV`**: `packages/dsh-cost-panel/src/host/behaviors/harness-providers.ts`、`packages/dsh-prompt-hub/src/host/behaviors/store.ts`
- **`JSON_BODY_MAX_BYTES`**: `packages/dsh-figma-mcp/src/host/routes/test.ts`、`packages/dsh-figma-mcp/tests/host/routes/index.spec.ts`、
  `packages/dsh-open-design-mcp/src/host/routes/detect.ts` 等 5 处
- **`JSON_HEADERS`**: —
- **`PLUGINS_BUNDLE_CONFIG_SLOT`**: `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`、
  `packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts`、 `packages/dsh-git-worktree/tests/client-index.spec.ts` 等 13 处
- **`PluginConfigPage`**: —
- **`SHELL_KEY`**: `packages/dsh-cost-panel/src/client/i18n/index.ts`、`packages/dsh-figma-mcp/src/client/i18n/index.ts`、`packages/dsh-git-worktree/src/client/i18n/index.ts` 等 12 处
- **`SHELL_TEXT`**: —
- **`SHELL_TEXT_EN`**: `packages/dsh-cost-panel/src/client/i18n/index.ts`、`packages/dsh-figma-mcp/src/client/i18n/index.ts`、`packages/dsh-open-design-mcp/src/client/i18n/index.ts`
  等 13 处
- **`SHELL_TEXT_ZH`**: `packages/dsh-cost-panel/src/client/i18n/index.ts`、`packages/dsh-figma-mcp/src/client/i18n/index.ts`、`packages/dsh-git-worktree/src/client/i18n/index.ts` 等
  22 处
- **`SIDEBAR_FOOTER_ACTION_SLOT`**: `packages/dsh-cost-panel/src/client/components/panels/register.ts`、
  `packages/dsh-cost-panel/src/client/components/panels/sidebar-strip-panel.tsx`
- **`Select`**: `packages/dsh-cost-panel/src/client/components/settings/add-provider-dialog.tsx`、`packages/dsh-cost-panel/src/client/components/settings/route-panel.tsx`
- **`SettingRow`**: —
- **`SettingsFieldRow`**: `packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx`、
  `packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx`、`packages/dsh-prompt-hub/src/client/components/settings/settings-card.tsx` 等 8 处
- **`SettingsResetButton`**: —
- **`TAG_TONE_OF_TIER`**: `packages/dsh-cost-panel/src/client/behaviors/status-tier.ts`、`packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx`、
  `packages/dsh-cost-panel/tests/client/components/panels/instance-strip-card.spec.tsx` 等 6 处
- **`booleanOnlyFieldRowLabels`**: `packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-open-in-editor/src/client/components/settings/settings-card.tsx`、`packages/dsh-prompt-hub/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-ui-plus/src/client/components/settings/settings-card.tsx`
- **`classes`**: —
- **`configPageText`**: `packages/dsh-cost-panel/tests/client/i18n/config-page-keys.spec.ts`、`packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts`、
  `packages/dsh-open-design-mcp/tests/client/i18n/config-page-keys.spec.ts` 等 5 处
- **`createBooleanOnlySettingsCard`**: `packages/dsh-git-worktree/src/client/components/settings/settings-card.tsx`
- **`errorHttp`**: —
- **`expandTildePath`**: `packages/dsh-cost-panel/src/host/behaviors/amr-config.ts`
- **`fmt`**: `packages/dsh-cost-panel/src/client/components/settings/settings-model.ts`、`packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`、
  `packages/dsh-git-worktree/src/client/i18n/index.ts` 等 8 处
- **`isIPv4Loopback`**: —
- **`isLoopbackAddress`**: —
- **`isLoopbackHostname`**: —
- **`isTrustedRequest`**: —
- **`messageOf`**: `packages/dsh-cost-panel/src/client/behaviors/api.ts`、`packages/dsh-cost-panel/src/client/behaviors/route-api.ts`
  `packages/dsh-cost-panel/src/client/components/settings/route-panel.tsx` 等 12 处
- **`openErrorMessage`**: `packages/dsh-open-in-editor/src/client/components/menu/editor-failure.ts`、`packages/dsh-open-in-editor/tests/client/i18n/error-message.spec.ts`
- **`readJsonBody`**: `packages/dsh-cost-panel/src/host/routes/entries.ts`、`packages/dsh-cost-panel/src/host/routes/instance-collection.ts`、
  `packages/dsh-cost-panel/src/host/routes/instance-item.ts` 等 13 处
- **`registerBundleConfigPage`**: `packages/dsh-cost-panel/src/client/components/settings/register.ts`、`packages/dsh-figma-mcp/src/client/components/settings/register.ts`、
  `packages/dsh-git-worktree/src/client/components/settings/register-settings-card.ts` 等 8 处
- **`registerPluginLocale`**: `packages/dsh-cost-panel/src/client/index.ts`、`packages/dsh-cost-panel/tests/client/i18n/config-page-keys.spec.ts`、
  `packages/dsh-figma-mcp/src/client/index.ts` 等 11 处
- **`resolveDshHome`**: `packages/dsh-cost-panel/src/host/behaviors/harness-providers.ts`、`packages/dsh-prompt-hub/src/host/behaviors/store.ts`
- **`rowStatusTextOf`**: `packages/dsh-cost-panel/src/client/components/settings/settings-card.tsx`
- **`trimmedText`**: `packages/dsh-cost-panel/src/host/behaviors/amr-config.ts`、`packages/dsh-open-in-editor/src/client/behaviors/session-path.ts` 等 4 处
- **`worktreeErrorMessage`**: `packages/dsh-git-worktree/src/client/behaviors/worktree-api.ts`、`packages/dsh-git-worktree/tests/client/i18n/error-message.spec.ts`
- **`writeBytes`**: `packages/dsh-session-notification/src/host/routes/voice.ts`
- **`writeEmpty`**: `packages/dsh-open-in-editor/src/host/routes/editors.ts`、`packages/dsh-session-notification/src/host/routes/voice.ts`
- **`writeJson`**: `packages/dsh-cost-panel/src/host/routes/route-face.ts`、`packages/dsh-figma-mcp/src/host/routes/route-face.ts`、
  `packages/dsh-figma-mcp/src/host/routes/status.ts` 等 19 处

## Design constraints

- **One-way dependency**: plugins → shared library; this package **must not** depend on any plugin package's implementation . The only exception is the test-time regression that reads the locale
  dictionaries of two consumer packages; it does not affect runtime.
- **No build output, no build entry**: **must not** add `lib/`, `tsdown.config.ts`, `tsconfig.build.json`, `cordis.patch.yml`, or a `dsh.bundle` section — their appearance means positioning drift.
- **One module per component**: each `.module.css` in this package is paired with the component of the same name in the same directory; the current three are carried by `SettingRow` (row visuals),
  `SettingsFieldRow` (row layout), and `ActionRow` (row layout). Consumer packages **must not** copy chrome with `:global(.dsh-plugin-shared-*)`. A CSS virtual id's `tagId` is
  `<package name>/<css file name>`, so it never collides across packages; "duplicate injection across packages on one page" does not hold.
- **client purity gate**: `client` source **must not** import `@deepseek-ai/*` **values** outside the whitelist . A hit throws at build time; the whitelist is the platform module table (`PLATFORM_MODULES` in `tsdown-base.ts`): `react` / `react/jsx-runtime` /
  `react-dom` / `react-dom/client` / `@deepseek-ai/cordis` / `zod` / `@tanstack/react-virtual` / `@deepseek-ai/dsh-client-store` / `@deepseek-ai/dsh-client-ui-slots` / `@deepseek-ai/dsh-client-ui-primitives` /
  `@deepseek-ai/dsh-client-ui-dockkit`; everything else is `import type` only.
- **Entries must not carry node built-ins**: the host entry and version constant exit **must not** statically import `node:*` — the host entry is also value-imported by the client half (`fmt` /
  `messageOf`), and a static node built-in import pollutes the browser bundle; reading `package.json` only goes through `process.getBuiltinModule`, and only on the test side.
