# 设计文档

## Overview

**Purpose**：彻底下线 `dsh-ui-plus` 的会话头模型徽章能力，让插件只保留侧栏展开态样式修正，并让配置面、文档、显示元数据、截图与版本号同步反映这一事实。
**Users**：安装并使用 `dsh-ui-plus` 的 DSH 用户，以及查看插件详情、README 与仓库文档的维护者。
**Impact**：删除模型徽章整链源码与测试，收缩配置 schema 与字段表到单键 `enabled`，同步文档口径并升版到 `0.17.0`；升级用户配置里残留的 `modelBadge` 键由 schemastery 非 strict 解析静默忽略，不迁移、不报错。

### Goals

- 会话头不再挂载模型徽章，设置卡只剩「启用侧栏样式修正」一行。
- 配置面只声明与读取 `enabled`，旧配置残留键不影响加载。
- 文档、locale 描述、共享包使用方清单、截图与版本 lockstep 全部与新能力边界一致。
- 全量门禁 `pnpm check:all` 保持全绿。

### Non-Goals

- 不改侧栏样式修正的选择器、几何、激活机制与 `enabled` 语义。
- 不改共享包源码或槽名常量（`CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 仍由 `dsh-git-worktree` 使用）。
- 不改写历史 spec 产物、roadmap 历史条目、`docs/todo/**` 历史记录与规则面文本。
- 不做旧配置键迁移代码或兼容层，不新增第三方依赖。

## Boundary Commitments

### This Spec Owns

- `dsh-ui-plus` 包内模型徽章源码、测试、配置键 `modelBadge`、相关 i18n 文案键与设置卡行的删除。
- 配置值面与 host schema 收缩为只含 `enabled` 的契约。
- 本包对外描述与文档口径：包 README 中英、locale meta 描述、`package.json` 描述、`docs/limits/ui-plus.md`、`docs/projects/内部契约-ui-plus.md`、`docs/projects/配置页整包配置槽契约.md`、根 README 中英包表。
- 共享包 README 中英使用方清单中 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 一行的同步（仅文档，不改共享源码）。
- 版本 `0.16.0` → `0.17.0` 的 6 处 lockstep 点位与概览截图替换。

### Out of Boundary

- 共享包 `packages/dsh-plugin-shared/src/**` 与测试的任何改动。
- 历史 spec、roadmap、`docs/todo/**` 的改写。
- 规则面：`docs/standards/**`、`scripts/**`（含规则文档中以 `badge/model-badge.tsx` 为举例的文本）。
- 侧栏样式修正的新功能、新开关或视觉调整；截图以外的发布资产（图标、LICENSE）不做无关改动。
- 发布 npm、推送远端。

### Allowed Dependencies

- 宿主配置解析：`@deepseek-ai/schemastery` 的非 strict object 解析（未声明键静默保留/忽略，不抛错）。
- 共享配置页与字段行：`@heavenzhen999/dsh-plugin-shared/client` 的 `registerBundleConfigPage`、`SettingsFieldRow`、`booleanOnlyFieldRowLabels`、`ConfigFieldSpec`（单字段先例已有 `dsh-prompt-hub`）。
- 共享包 README 使用方清单门禁 `R-PKG-33`、版本门禁 `R-PKG-20`、双语 README 门禁 `R-DOCS-14`、limits 骨架门禁 `R-DOCS-19` 与包内 `tests/locale-meta.spec.ts`。
- 宿主实测环境用于重拍概览截图。

不得违反的依赖约束：client 侧不得越界值导入 `CLIENT_EXTERNALS` 冻结表以外的 `@deepseek-ai/*` 包；本设计不新增任何依赖。

### Revalidation Triggers

- 共享包 `ConfigFieldSpec` / `SettingsFieldRow` 形态变化，或共享配置页改变单字段渲染方式。
- 宿主 `settings` / `configForms` 的 schema 解析改为 strict 或修改未知键处理语义。
- `conversation.session.header.actions` 槽名常量的导出名或消费方门禁规则变化。
- 截图资产规范（尺寸、`screenshots.json` 结构）变化。

## Architecture

### Existing Architecture Analysis

`dsh-ui-plus` 是纯 client 插件，入口 `apply(ctx)` 依次做：注册 locale 字典 → 读取配置快照并挂载侧栏样式 → 绑定 provider 注册表与模型目录并挂载模型徽章 → 注册设置卡。配置值面由 `shared/config.ts` 定义，host 侧 `host/behaviors/config.ts` 以 schemastery schema 声明，client 设置卡按 `UIPLUS_FIELDS` 字段表在共享配置页渲染。本次是删减式改造：不新增模块，只移除一条能力链并收缩既有契约。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    HostSettings[宿主配置服务] --> ConfigSchema[ui-plus host schema]
    HostSettings --> ClientEntry[ui-plus client 入口]
    ConfigSchema --> SharedValues[shared config 值面]
    ClientEntry --> Styles[侧栏样式修正]
    ClientEntry --> SettingsCard[ui-plus 设置卡]
    SettingsCard --> SharedPage[共享配置页组件]
    ClientEntry --> LocaleDict[ui-plus locale 字典]
    SharedValues --> SettingsFields[ui-plus 字段表]
```

**Architecture Integration**：
- 选定模式：原地删减（删除模型徽章链，保留既有样式修正与宿主配置契约）。
- 领域/功能边界：配置值面与 host schema 只描述 `enabled`；client 入口只做字典、样式开关与设置卡注册；设置卡仅渲染一行 `enabled`。
- 保留的既有模式：`shared/config.ts` 作为值面唯一真源、schema 与 `CONFIG_DEFAULTS` 联动、设置卡即时写入与 `useEffect` 纠偏、共享配置页按字段表遍历。
- 新组件：无。
- Steering 符合度：沿用六面布局（`client/` / `host/` / `shared/`），不改跨包依赖方向，不引入共享包新导出。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 | React 18.3 + TypeScript 5.7 | 设置卡与 client 入口删减 | 无新增依赖 |
| 配置 / 运行时 | `@deepseek-ai/schemastery` ^3.18.4 | host schema 收缩为单键；残留键静默忽略 | 依赖已存在 |
| 文档 / 门禁 | 仓库 `scripts/check-repo.mjs` 与包内 vitest | 版本、双语 README、共享使用方清单与测试收口 | 不改规则面 |

## File Structure Plan

### Directory Structure

```
packages/dsh-ui-plus/
├── src/
│   ├── index.ts                         # 包入口（不变）
│   ├── version.ts                       # 版本常量改为 0.17.0
│   ├── shared/config.ts                 # 仅保留 enabled 的值面
│   ├── host/behaviors/config.ts         # schemastery schema 仅声明 enabled
│   └── client/
│       ├── index.ts                     # 入口只保留字典、样式开关、设置卡注册
│       ├── behaviors/styles.ts          # 侧栏样式修正（不变）
│       ├── i18n/index.ts                # 字典删模型徽章与复制播报键
│       └── settings/
│           ├── register.ts              # 配置页注册（不变）
│           ├── ui-plus-fields.ts        # 字段表仅 enabled 一项
│           └── ui-plus-settings-card.tsx # 单字段配置卡
├── tests/
│   ├── host/behaviors/config.spec.ts    # 单键 schema 与残留键忽略
│   ├── client/settings/                 # 单字段字段表与渲染断言
│   ├── client/i18n/locales.spec.ts      # 键集删模型徽章与复制播报键
│   ├── client/behaviors/styles.spec.ts  # 不变
│   ├── smoke.spec.ts                    # 收敛为无徽章挂载
│   ├── locale-meta.spec.ts              # 中英描述同步
│   ├── version.spec.ts                  # 0.17.0
│   └── stubs/ui-primitives.ts           # 去掉 SegmentedControl 相关替身
├── locale/zh.json / locale/en.json      # meta 描述改写
├── README.md / README.en.md             # 只描述侧栏样式修正
├── package.json                         # 版本 0.17.0、description 改写
├── screenshots.json                     # 不变
└── assets/screenshots/overview.png      # 重拍替换
```

### Removed Files

- `packages/dsh-ui-plus/src/client/badge/model-badge.tsx` — 模型徽章组件，整文件删除。
- `packages/dsh-ui-plus/src/client/badge/contracts.ts` — 徽章入参与结构面，整文件删除。
- `packages/dsh-ui-plus/src/client/badge/provider-display.ts` — provider 显示名解析与目录绑定，整文件删除。
- `packages/dsh-ui-plus/src/client/badge/badge.module.css` — 徽章样式，整文件删除。
- `packages/dsh-ui-plus/tests/client/badge/contracts.spec.ts`、`model-badge.spec.tsx`、`provider-display.spec.ts` — 徽章专属测试，整文件删除。
- `packages/dsh-ui-plus/tests/stubs/model-catalog.ts` — 仅徽章测试消费的目录替身，整文件删除。
- `packages/dsh-ui-plus/tests/stubs/segmented-control.spec.tsx` — 徽章多选控件替身自检，删除后无消费方。

### Modified Files

- `packages/dsh-ui-plus/src/shared/config.ts` — 删除 `ModelBadgeMode`、`ConfigValues.modelBadge`、默认值与 `Config.modelBadge`，只保留 `enabled`。
- `packages/dsh-ui-plus/src/host/behaviors/config.ts` — schema 只保留 `enabled`，注释由「两键」改「一键」。
- `packages/dsh-ui-plus/src/client/settings/ui-plus-fields.ts` — 删除 `MODEL_BADGE_OPTIONS` 与 `modelBadge` 行，字段表只留 `enabled`。
- `packages/dsh-ui-plus/src/client/settings/ui-plus-settings-card.tsx` — 单字段渲染；保留 `draftSpecOf` 的假态说明与样式同步 effect，注释改单行口径。
- `packages/dsh-ui-plus/src/client/i18n/index.ts` — 删除 5 个 `modelBadge*` 键、`badgeCopyDone`、`badgeCopyFailed` 及其 zh/en 文案。
- `packages/dsh-ui-plus/src/client/index.ts` — 删除徽章 import、`ModelBadgeMode`、`RemoteContextLike`、目录注入结构面、`identityKey`、`BadgeSwitches`/`readBadgeSwitches`/`gateBadgeSlot`、`mountModelBadge` 与 `inject(['modelDirectories'])`；保留 locale 注册、配置快照读取、`installUiPlusStyles` 与 `registerSettingsCard`，`inject` 维持 `['slots', 'locale', 'configForms']`。
- `packages/dsh-ui-plus/src/version.ts`、`packages/dsh-ui-plus/package.json` — 版本改 `0.17.0`；`package.json` 的 `description` 去掉模型徽章与两行卡描述。
- `packages/dsh-ui-plus/tests/host/behaviors/config.spec.ts` — 键集改 `['enabled']`，补「含残留 `modelBadge` 键仍通过解析且不改变 `enabled`」用例。
- `packages/dsh-ui-plus/tests/client/settings/ui-plus-fields.spec.ts`、`ui-plus-settings-card.spec.tsx`、`register.spec.ts`、`register-render.spec.ts` — 断言改为单字段、单行、无选择控件，保留默认/恢复默认/假态说明与样式同步断言。
- `packages/dsh-ui-plus/tests/client/i18n/locales.spec.ts` — 移除 `modelBadge*` 与 `badgeCopy*` 键的键集断言。
- `packages/dsh-ui-plus/tests/smoke.spec.ts` — 收敛为：字典注册、样式开关生效、设置卡注册、配置快照缺失回落默认值；断言不注入会话头槽、不注册 `model-badge`、不依赖模型目录与 `ctx.remote`。
- `packages/dsh-ui-plus/tests/locale-meta.spec.ts` — 中英描述与 `package.json` 描述逐字断言改为新文案。
- `packages/dsh-ui-plus/tests/version.spec.ts` — 断言 `0.17.0`。
- `packages/dsh-ui-plus/tests/stubs/ui-primitives.ts` — 删除 `SegmentedControl`、其选项/属性类型与辅助函数；保留共享组件与测试仍在使用的替身导出；`vitest.config.ts` 的 `stubs: ['ui-primitives']` 不变。
- `packages/dsh-ui-plus/locale/zh.json`、`locale/en.json` — `meta.description` 改为只描述侧栏样式修正。
- `packages/dsh-ui-plus/README.md`、`README.en.md` — 删除模型徽章与显示方式说明、配置示例的 `modelBadge` 行；版本行改 `v0.17.0`；保持双语标题层级、代码块与节骨架一致。
- `docs/limits/ui-plus.md` — 版本行改 `v0.17.0`；删除三条仅徽章可用的限制行（槽 props 形状、模型投影形状、`modelDirectories` 依赖）；`enabled` 描述改为只控制样式修正；「已知功能缺口」段中描述 `modelBadge` 三值语义的文案改写为仅 `enabled` 口径；保留三节骨架。
- `docs/projects/内部契约-ui-plus.md` — 重写为仅样式修正契约：删除第 2 节徽章契约、徽章配置项与源码/测试目录条目；总控段与历史键段改为仅 `enabled` 口径并写明旧键残留不参与读取。
- `docs/projects/配置页整包配置槽契约.md` — `enabled` 说明改为只决定侧栏展开态样式修正。
- `README.md`、`README.en.md`（根）— 包表中 `dsh-ui-plus` 一行描述改为纯样式修正插件。
- `packages/dsh-plugin-shared/README.md`、`README.en.md` — 使用方清单中 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 一行改为仅 `dsh-git-worktree` 消费并同步消费处计数，使 `R-PKG-33` 保持绿。
- `packages/dsh-ui-plus/assets/screenshots/overview.png` — 在宿主实测环境重拍并替换为不含模型徽章与「显示模型徽章」设置行的画面。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 / 验证 |
| --- | --- | --- | --- | --- |
| 1.1 | 插件启用且有模型信息时主会话与子代理会话都不显示徽章 | Client 入口、模型徽章删除 | `apply(ctx)` 不再注册槽 | smoke 断言无 `model-badge` 槽注册 |
| 1.2 | 会话头无占位与残影、其它内容可用 | Client 入口、模型徽章删除 | 不再注入 `conversation.session.header.actions` | smoke 断言不注入槽 |
| 1.3 | 开关切换、会话切换或卸载时不挂载、无错误提示 | Client 入口 | `apply(ctx)` 生命周期只挂样式与设置卡 | smoke 生命周期与卸载用例 |
| 1.4 | 模型信息缺失或读取异常不影响会话头 | Client 入口 | 不再读取模型目录与 `ctx.remote.llm` | smoke 在无 `modelDirectories`/`remote` 时正常 |
| 2.1 | 设置卡只呈现「启用侧栏样式修正」一行 | 设置卡、字段表、字典 | `UIPLUS_FIELDS` 仅 `enabled` | 设置卡渲染用例 rows=1 |
| 2.2 | 中英文设置卡无模型徽章文案或未翻译键 | 字典、设置卡 | `KEY` 删模型徽章键 | `locales.spec.ts` 键集断言 |
| 2.3 | 切换 `enabled` 即时生效并保持既有语义 | 设置卡、样式行为 | `setUiPlusStylesEnabled` 既有契约 | 设置卡与 styles 用例 |
| 2.4 | 重新打开或重启后保留既有配置值与默认值 | 设置卡、配置值面 | `CONFIG_DEFAULTS.enabled = true` | 设置卡恢复默认/缺键回落用例 |
| 2.5 | 单行卡片正常呈现，无空白行或渲染错误 | 设置卡 | 共享配置页单字段布局 | 设置卡渲染用例 |
| 3.1 | 不再提供模型徽章显示方式配置项 | 配置值面、host schema、字段表 | `ConfigValues` / `Config` 仅 `enabled` | `config.spec.ts` 键集断言 |
| 3.2 | 残留 `modelBadge` 键不报错、不阻断、不改 `enabled` | host schema、配置值面 | schemastery 非 strict 忽略未声明键 | `config.spec.ts` 残留键用例 |
| 3.3 | 残留键不触发迁移提示或错误、不改写 | Client 入口、host schema | 无迁移路径 | `config.spec.ts` 往返与前端加载断言 |
| 3.4 | 只保存 `enabled` 时正常读取并呈现 | 设置卡、Client 入口 | `configForms.get(NS)` 快照读取 | 设置卡与 smoke 用例 |
| 4.1 | 中英文展示描述与包描述一致且只描述样式修正 | locale meta、`package.json` | `locale/*.json` description 与 `package.json` description 相等 | `locale-meta.spec.ts` |
| 4.2 | 包 README 中英删旧能力并保持骨架一致 | 包 README 中英 | 双语 README 骨架与围栏约束 | `R-DOCS` 双语门禁 |
| 4.3 | README 与 limits 只列 `enabled`、无徽章限制行 | 包 README、`docs/limits/ui-plus.md` | limits 三节骨架 | `docs` 门禁 |
| 4.4 | 内部契约、配置槽契约、根 README、共享 README 同步 | 内部契约、配置槽契约、根 README、共享 README | 共享使用方清单与 `R-PKG-33` 一致 | `check:repo` shared 段 |
| 5.1 | 概览截图不含模型徽章与设置行 | 截图资产 | `assets/screenshots/overview.png` | 宿主重拍人工核对 |
| 5.2 | 截图清单保持有效并与资源路径一致 | `screenshots.json` | 清单条目与路径不变 | `check:repo` 截图门禁 |
| 5.3 | 版本由 0.16.0 升 0.17.0 并在 6 处一致 | 版本 lockstep 点位 | `package.json` / `version.ts` / 测试 / 双 README / limits | `R-PKG-20` 与 `version.spec.ts` |
| 5.4 | 类型检查、测试、构建与相关门禁通过 | 全包与门禁 | `pnpm check:all` 与包测试 | 验证证据落盘 |
| 5.5 | 除历史记录与规则面外无残留引用 | 全仓清扫 | 搜索 `modelBadge` / 模型徽章等关键词 | 实现收口时全仓检索零命中 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| 配置值面与 host schema | shared / node | 配置模型收缩为单键 `enabled` | 3.1, 3.2, 3.3, 3.4, 2.4 | schemastery（P0） | State |
| Client 入口 | client | 去掉徽章槽门控与模型目录注入，保留样式与设置卡 | 1.1, 1.2, 1.3, 1.4, 3.3, 3.4 | 配置值面（P0）、共享配置页（P0） | State |
| 设置字段表与设置卡 | client | 单字段配置卡渲染 `enabled` | 2.1, 2.2, 2.3, 2.4, 2.5 | 共享 `SettingsFieldRow`（P0）、字典（P1） | State |
| Locale 字典 | client | 只保留样式修正相关文案键 | 2.2, 4.1 | 共享 `SHELL_TEXT_*`（P1） | State |
| 文档与显示元数据 | docs / metadata | 对外口径同步为纯样式修正 | 4.1, 4.2, 4.3, 4.4, 5.3, 5.5 | 门禁脚本（P0） | — |
| 截图资产 | assets | 替换为下线后的界面截图 | 5.1, 5.2 | 宿主实测环境（P1） | — |
| 测试套件 | tests | 覆盖删减后的行为与兼容性 | 1.x, 2.x, 3.x, 4.x, 5.x | vitest、共享替身（P0） | — |

### Config and Schema

#### Config Value Surface & Host Schema

| 字段 | 细节 |
| --- | --- |
| Intent | 定义 `dsh-ui-plus` 唯一配置项 `enabled` 的值面、默认值与解析 schema |
| Requirements | 2.4, 3.1, 3.2, 3.3, 3.4 |

**Responsibilities & Constraints**
- `CONFIG_DEFAULTS.enabled = true` 是默认值唯一真源，schema 的 `.default()` 与字段表 `defaultValue` 都取自此对象。
- 不声明、不读取 `modelBadge`；旧配置中该键由 schemastery 非 strict 解析静默保留/忽略，不进入 `ConfigValues`。

**Dependencies**
- 外部：`@deepseek-ai/schemastery` — 解析与 `.volatile()` 支持（P0）。
- 入向：无；出向：client 字段表与入口读取 `CONFIG_DEFAULTS`（P1）。

**Contracts**：State ☑

##### State Management
```typescript
export interface ConfigValues {
  /** 是否启用侧栏展开态样式修正（默认 true）。 */
  enabled: boolean
}

export const CONFIG_DEFAULTS: ConfigValues = { enabled: true }

export interface Config {
  enabled: Volatile<boolean>
}
```
- 前置条件：schema 注册的键集恰为 `enabled`。
- 后置条件：`z.object({ enabled: z.boolean().default(CONFIG_DEFAULTS.enabled).volatile() })` 解析含未知键的输入不抛错，未知键不影响 `enabled`。
- 不变量：无迁移代码；不修改用户配置文件中的残留键。

**Implementation Notes**
- 集成：`src/host/behaviors/config.ts` 引用 `src/shared/config.ts` 的默认值；client 侧不直接读 host schema。
- 校验：补残留键用例（`modelBadge: 'always' | 'mainOnly' | 'never' | 任意值` 均解析成功）。
- 风险：若未来宿主改为 strict 解析，残留键可能报错——列入 Revalidation Triggers。

### Client Runtime

#### Client Entry

| 字段 | 细节 |
| --- | --- |
| Intent | 注册字典、挂载样式开关、注册设置卡；不再挂载模型徽章 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 3.3, 3.4 |

**Responsibilities & Constraints**
- `inject = ['slots', 'locale', 'configForms']` 保持不变（`slots` 仍被配置页注册使用）。
- 不再 import 徽章模块与共享会话头槽名常量；不再读取 `ctx.remote` 或 `ctx.modelDirectories`，不调用 `ctx.inject`。
- 缺 `configForms` 或快照未就绪时沿用 `CONFIG_DEFAULTS` 回落（fail-open）。

**Dependencies**
- 入向：`shared/config.ts` 的 `CONFIG_DEFAULTS`（P0）、`registerSettingsCard`（P0）、`installUiPlusStyles`（P0）。
- 出向：`locale.register`、`configForms.get`、`slots`（经配置页注册）（P1）。

**Contracts**：State ☑

##### State Management
- 状态模型：无新增状态；`apply` 读一次配置快照作为样式初始值，其后由设置卡内 effect 同步。
- 不变量：会话头槽不出现本包注册项；卸载时不残留监听或订阅。

**Implementation Notes**
- 集成：删除 `identityKey`、`RemoteContextLike`、`InjectSeam`、`ModelDirectoriesLike`、`CatalogAccess`、`BadgeSwitches`、`gateBadgeSlot`、`mountModelBadge` 等徽章专用结构面。
- 校验：smoke 用假 ctx 断言不调用 `slots.inject` / `slots.register`、无 `model-badge` 注册、样式与设置卡照常注册。
- 风险：若误删 `slots` 注入或配置页注册，设置页会消失——以登记渲染测试守护。

#### Settings Fields & Card

| 字段 | 细节 |
| --- | --- |
| Intent | 单字段配置卡只渲染「启用侧栏样式修正」，保留即时写入、恢复默认与样式同步 |
| Requirements | 2.1, 2.2, 2.3, 2.4, 2.5 |

**Responsibilities & Constraints**
- `UIPLUS_FIELDS` 恰一项：`{ kind: 'boolean', field: 'enabled', labelKey: KEY.enabledLabel, hintKey: KEY.enabledHint, defaultValue: CONFIG_DEFAULTS.enabled }`。
- 卡片沿用共享 `SettingsFieldRow` 与 `booleanOnlyFieldRowLabels`；保留 `draft === 'false'` 时切换 `enabledOffHint`、`useEffect` 同步 `setUiPlusStylesEnabled`。
- 不新写卡片样式或第二套布局；单字段布局由共享配置页承接。

**Dependencies**
- 入向：共享配置页与字段行（P0）、`shared/config.ts`（P0）、字典 `KEY`（P1）。
- 出向：`setUiPlusStylesEnabled`（P0）。

**Contracts**：State ☑

##### State Management
- 状态模型：只消费 `ConfigCardProps` 的 `state.value.enabled` 与 `draft`；缺键回落 `CONFIG_DEFAULTS.enabled`。
- 不变量：任何渲染路径都不出现 `modelBadge` 字段、选项或文案；模型徽章键不在字段表内。

**Implementation Notes**
- 集成：`register.ts` 不变，仍传 `fields: UIPLUS_FIELDS` 与 `card: UiPlusSettingsCard`。
- 校验：设置卡渲染用例断言行数 1、无 select 控件、文案仅 `enabledLabel` / `hint` / `offHint`。
- 风险：无。

#### Locale Dictionary

| 字段 | 细节 |
| --- | --- |
| Intent | 只保留样式修正相关的自定义文案键 |
| Requirements | 2.2, 4.1 |

**Responsibilities & Constraints**
- 保留 `title`、`description`、`enabledLabel`、`enabledHint`、`enabledOffHint`、`settingsResetDefault`、`settingsInvalidValue`。
- 删除 `modelBadgeLabel`、`modelBadgeDescription`、`modelBadgeOptionAlways`、`modelBadgeOptionMainOnly`、`modelBadgeOptionNever`、`badgeCopyDone`、`badgeCopyFailed` 的键与 zh/en 文案。
- `zh` 与 `en` 键集严格一致。

**Dependencies**
- 外部/共享：`SHELL_TEXT_ZH` / `SHELL_TEXT_EN`（P2）。

**Contracts**：State ☑

**Implementation Notes**
- 校验：`locales.spec.ts` 断言键集与文案一致且无模型徽章键。
- 风险：`i18n/index.ts` 中既有 `enabledOffHint` 文案提到「本插件的工具未注册给模型」，与本包实际能力不符；本次不改该句，仅保持既有键不变（如后续清理另立需求）。

### Documentation, Metadata & Assets

#### Docs & Display Metadata

| 字段 | 细节 |
| --- | --- |
| Intent | 对外文档、描述与共享使用方清单与下线后事实一致 |
| Requirements | 4.1, 4.2, 4.3, 4.4, 5.3, 5.5 |

**Responsibilities & Constraints**
- 包 README 中英、limits、内部契约、配置槽契约、根 README 中英包表、共享包 README 中英使用方清单按 File Structure Plan 所列内容改写。
- locale zh/en description 与 `package.json` description 三者内容一致（`tests/locale-meta.spec.ts` 逐字断言）。
- 双语 README 的标题层级序列与围栏代码块正文逐字一致；删除 `modelBadge: always` 示例行时中英同删。
- 共享包 README 使用方清单只把 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 一行改为仅 `dsh-git-worktree` 并同步处数，不改共享包源码与测试。
- 历史 spec、roadmap、`docs/todo/**` 与规则面文本不进入改动面。

**Dependencies**
- 门禁：`check-repo` 的 `R-PKG-20` / `R-PKG-33` / `R-DOCS-*`（P0）；包内 `locale-meta.spec.ts`（P0）。

**Contracts**：—（文档交付）

**Implementation Notes**
- 集成：版本 6 处点位同批改 `0.17.0`。
- 校验：`pnpm check:all`、`pnpm -C packages/dsh-ui-plus test`；全仓关键词检索零残留（排除历史记录与规则面文本）。

#### Screenshot Asset

| 字段 | 细节 |
| --- | --- |
| Intent | 用下线后的界面截图替换含模型徽章的概览图 |
| Requirements | 5.1, 5.2 |

**Responsibilities & Constraints**
- 替换 `packages/dsh-ui-plus/assets/screenshots/overview.png`，画面不得出现会话头模型徽章与「显示模型徽章」设置行，展示设置卡只剩「启用侧栏样式修正」。
- `screenshots.json` 条目与资源路径保持有效（条数 1）。

**Dependencies**
- 宿主实测环境（P1）。

**Contracts**：—

**Implementation Notes**
- 集成：需在已安装本包的宿主界面重拍，尺寸/分辨率沿用既有截图基线（实现时确认真实基线与窗口状态）。
- 校验：人工核对截图画面 + `check:repo` 截图段通过。
- 风险：宿主环境未就绪时需要一次人工往返；不阻塞代码删减与门禁收口，但属于需求 5 的验收项。

### Tests

#### Test Suite

| 字段 | 细节 |
| --- | --- |
| Intent | 守护删减后的行为、兼容性与文档/版本一致性 |
| Requirements | 1.1–1.4, 2.1–2.5, 3.1–3.4, 4.1–4.4, 5.2–5.5 |

**Responsibilities & Constraints**
- 删除徽章专属测试与孤儿替身；改写受影响断言为单字段/无徽章口径。
- `tests/stubs/ui-primitives.ts` 保留共享组件与其它测试所需导出，只删 `SegmentedControl` 相关部分。

**Dependencies**
- vitest 共享基座、`stubs: ['ui-primitives']` 别名（P0）。

**Contracts**：—

**Implementation Notes**
- 集成：`smoke.spec.ts` 改为验证「无徽章挂载、样式与设置卡照常」；`config.spec.ts` 新增残留键忽略用例。
- 校验：包全量测试 + 全量门禁。

## Data Models

### Domain Model

配置域只剩一个布尔值 `enabled`。`modelBadge` 三值（`always` / `mainOnly` / `never`）不再属于本插件的领域模型。

### Logical Data Model

| 字段 | 变更前 | 变更后 | 规则 |
| --- | --- | --- | --- |
| `enabled` | `boolean` 默认 `true` | 保持 | 唯一配置项，控制侧栏样式修正 |
| `modelBadge` | `'always' \| 'mainOnly' \| 'never'` 默认 `'always'` | 移出 schema 与值面 | 旧配置残留键不读取、不迁移、不改写 |

**一致性与完整性**
- 配置快照缺 `enabled` 时客户端回落到 `CONFIG_DEFAULTS.enabled`。
- 残留键由 schemastery 非 strict 解析忽略，不参与任何运行时分支。

## Error Handling

- **旧配置残留键**：不抛错、不提示、不改写；解析输出中保留原键但不进入 `ConfigValues` 使用路径。
- **配置服务缺失或快照未就绪**：沿用既有 fail-open，回落 `CONFIG_DEFAULTS` 并正常渲染设置卡。
- **截图重出失败或环境不可用**：不产生运行期错误；作为需求 5.1 验收缺口记录并由实现期补齐。
- **门禁失败**：按各段输出修复（版本/双语/共享使用方清单/残留引用），不在本设计层静默豁免。

## Testing Strategy

- **单元测试**：
  - `config.spec.ts`：schema 键集仅 `['enabled']`、默认值 `true`、`enabled` 往返、含残留 `modelBadge` 键的输入解析成功且 `enabled` 不变。
  - `ui-plus-fields.spec.ts`：字段表恰一项 `enabled`。
  - `locales.spec.ts`：zh/en 键集一致且不含 `modelBadge*` 与 `badgeCopy*` 键。
  - `styles.spec.ts`：保持不变并全绿。
- **集成 / 渲染测试**：
  - `ui-plus-settings-card.spec.tsx`：单行渲染、无选择控件、假态说明切换、恢复默认、样式同步。
  - `register-render.spec.ts` / `register.spec.ts`：配置页传入单字段表，只渲染 `enabled` 标签。
  - `smoke.spec.ts`：apply 注册字典、样式与设置卡；不注入会话头槽、不注册 `model-badge`、不读取 `modelDirectories` / `remote`。
- **文档与门禁测试**：
  - `locale-meta.spec.ts`：zh/en 描述与 `package.json` description 一致。
  - `version.spec.ts`：`0.17.0`。
  - `pnpm check:all` 9 项全绿（含 `spec` 段对 `ui_design.required: false` 与阶段自洽的校验）。
- **E2E / 人工确认**：
  - 宿主设置页打开 `dsh-ui-plus` 设置卡，确认只显示「启用侧栏样式修正」一行且切换生效。
  - 会话头确认不再出现模型徽章（主会话与子代理会话）。
  - 重拍 `overview.png` 并核对画面。
