# 设计文档：20261215-config-page-form-revision

## Overview

本功能把 `dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-session-notification` 三屏的配置节与 2026-12-15 批准稿面对齐：figma 页调整启用 / 连接测试 / 使用前置的次序并改为单行操作行；open-design 页去掉可编辑配置原文与手动同步，测试与保存均先读取本机安装信息的最新配置；声音提醒页音量改为滑块并移除说明句与独立试听行。共享层提供这次三屏共用的操作行形态、滑块字段形态与保存前读取钩子，其余五屏与宿主表单语义保持不变。

**用户**：在 DSH 插件详情页调整这三个插件配置的用户。

**影响**：共享 `ActionRow` 增加 `split` 形态、共享 `SettingsFieldRow` / `ConfigFieldSpec` 增加滑块形态、共享配置页包装层增加可选 `prepareSave`；三个包只改各自客户端设置卡、字典、测试与文档，不改宿主。

### Goals

- 三屏配置节的结构、状态承载与文案入口符合已批准 `ui-design.md` 与需求 1–5。
- 共享层改动保持向后兼容，07 及其他未点名页面的配置节形态零变化。
- open-design 的自动读取链路在测试、保存、失败三路都有可观察结果，失败路径不写配置。
- 三包测试覆盖每一条验收标准，`pnpm check:all` 保持全绿。

### Non-Goals

- 不改宿主 `SettingsForm`、字段组件、`SettingsValueField`、`Switch`、`Button` 等平台包行为。
- 不改 Open Design 安装信息格式、自动探测算法、Figma 桥协议与声音播放引擎。
- 不改 04 / 06 / 07 / 08 / 09 五屏，不做需求 12 的展示名 / 描述元数据，不做像素级视觉回归。
- 不新增第三方依赖，不改服务端口路由集合，不迁移已保存配置结构。

## Boundary Commitments

### This Spec Owns

- 三包客户端设置卡的结构、状态句选择、草稿与动作接线：`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-session-notification`。
- 共享包的三个有限扩展：`ActionRow` 的 `split` 形态、`ConfigFieldSpec` / `SettingsFieldRow` 的滑块形态、`PluginConfigPage` 的可选保存前准备钩子。
- open-design 客户端从 `/detect` 读取最新安装信息、把最新结果交给 `/test` 测试或交给宿主保存的流程，以及读取失败在操作行描述行的呈现。
- 三包各自的字典键、相关测试与包 README / `docs/limits/*.md` 的现状说明更新。

### Out of Boundary

- 宿主 `SettingsForm` 的保存键禁用规则（`dirty / invalid / saving`）、底部保存按钮布局与保存状态文案。
- 服务端自动探测算法（`behaviors/autodetect.ts`）、路由器实现（`routes/detect.ts`、`routes/test.ts`）、`behaviors/probe.ts` 的探测实现与配置 schema 字段语义；本 spec 只复用它们。
- figma 桥状态读取协议、`dsh-figma-mcp/src/routes/*` 与 `card-api.ts` 的返回契约。
- 声音播放、试听、上传落库与事件开关的宿主行为。
- 04 / 06 / 07 / 08 / 09 五屏配置节、需求 12 的展示名与描述、稿面生成与像素级视觉回归。
- Open Design 项目内的 `screens.md` 与稿面文件（由设计侧维护；本 spec 只读引用）。

### Allowed Dependencies

- 宿主平台组件：`@deepseek-ai/dsh-client-ui-primitives` 的 `SettingsForm`、`SettingsValueField`、`Switch`、`Button`、`StateDot` 等现有导出。
- 共享包 `@heavenzhen999/dsh-plugin-shared` 已有的 `ConfigCardProps`、`SettingsFieldRow`、`ActionRow`、`SettingsResetButton`、`projectConfigScope`、`SettingsFormModel` 绑定约定与现成 i18n 工具。
- open-design 现有共享路由：`POST /api/dsh-open-design-mcp/detect`、`POST /api/dsh-open-design-mcp/test`、`GET /api/dsh-open-design-mcp/status`，以及 `formatPastedConfig` / `parsePastedConfig` 纯函数。
- figma 现有 `card-api.ts` 的 `readBridgeStatus` / `runProbe` 与桥状态、探测结果类型。
- 不新增第三方库；不把包内逻辑反向依赖到 `dsh-host-webserver` 等宿主私有实现。

### Revalidation Triggers

- 宿主 `SettingsForm` 的保存回调、字段草稿模型（`SettingsFormModel` / `SettingsFormActions`）或字段规格转换契约变化。
- 共享 `ActionRowProps`、`ConfigFieldSpec`、`SettingsFieldRow` 或 `BundleConfigPageOptions` 的形状变化。
- open-design `/detect`、`/test` 响应结构或 `DetectFailure` / `ProbeOutcome` 联合变化。
- 配置 schema 的 `enabled` / `rawConfig` 字段或保存路径变化。
- 任一被点名屏的稿面结构、屏 ID 或 `ui-design.md` 覆盖矩阵变化。

## Architecture

### Existing Architecture Analysis

- 配置页由 `registerBundleConfigPage` 在注册期按包名、命名空间、字段规格与卡组件装配；`projectConfigScope` 把深路径字段投影成宿主字段模型，`SettingsFormModel` 负责草稿解析与 `mutate`；`PluginConfigPage` 在 `SettingsForm` 外渲染注册的卡并接到宿主槽。
- 既有共享组件是三屏改动的复用面：`SettingsFieldRow` 负责字段标签 / 宿主字段类 / 控件 / 复位；`ActionRow` 负责动作按钮与说明，现为「按钮行首 + 说明同行右侧 + 结果句行下」的旧形态；`status-tier.ts` 与宿主 `StateDot` 负责档位色。
- 宿主底部保存键经 `SettingsForm` 的 `onSave` 触发 `PluginConfigPage` 调 `actions.save()`；卡无法看到或拦截这个调用，需要包装层提供一个保存前入口。
- Open Design 自动读取链路：`behaviors/autodetect.ts` 从安装目录读 `install.json` 并 `stat` 候选套接字，`routes/detect.ts` 产出 `DetectOutcome`；`routes/test.ts` 对请求体的 `servers` 草稿做解析后探测，不写配置；无请求体时才回退已保存配置。三个包都不需要新增路由或改动 host schema。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
  Host[Host SettingsForm] --> SharedPage[Shared PluginConfigPage]
  SharedPage --> FieldRow[Shared SettingsFieldRow]
  SharedPage --> ActionRow[Shared ActionRow]
  SharedPage --> PrepareSave[Optional prepareSave hook]
  FieldRow --> FigmaCard[Figma settings card]
  FieldRow --> OpenCard[OpenDesign settings card]
  FieldRow --> NotifCard[Notifications settings card]
  ActionRow --> FigmaCard
  ActionRow --> OpenCard
  PrepareSave --> OpenRegister[OpenDesign register and SaveGate]
  OpenRegister --> OpenApi[OpenDesign card api]
  OpenApi --> DetectRoute[POST detect]
  OpenApi --> TestRoute[POST test]
  FigmaCard --> BridgeApi[Figma card api]
  BridgeApi --> StatusRoute[GET bridge status]
  BridgeApi --> FigmaTest[POST probe]
```

**Architecture Integration**：

- 选定模式：在既有「宿主表单 + 共享包装 + 包卡」三层上做最小扩展，不新增运行时层。
- 领域边界：共享包拥有操作行、滑块字段与保存前钩子的可复用形态；三个包拥有各自的卡结构、状态句选择与业务接线；宿主拥有保存按钮、表单状态与配置写入口。
- 保留的既有模式：卡通过 `state.field()` 读取草稿、`actions.edit()` / `actions.reset()` 改草稿、`state.value` 读取已保存值；请求集中在各包 `card-api.ts`，字典键集中在各包 `i18n/index.ts`。
- 新组件的理由：open-design 的 `SaveGate` 是注册期保存流程与卡状态显示之间的唯一共享状态容器（不引入全局 store）；其余能力都落在既有共享组件与既有卡片上。
- Steering 符合度：遵循 `design-principles.md` 的边界优先、类型安全、依赖方向与最小设计；不新增平台依赖。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / UI | React 18、TypeScript 5.7、宿主 UI primitives | 三包设置卡、共享字段行 / 操作行 / 配置页包装 | 沿用现有依赖，无新增 |
| 共享层 | `@heavenzhen999/dsh-plugin-shared` workspace 包 | `ActionRow` 形态、滑块字段形态、`prepareSave` 钩子 | 包内导出面按现有 barrel 转入 |
| 服务端复用 | `@deepseek-ai/dsh-host-webserver` 接口、Open Design 既有路由 | 读取安装信息、临时探测；保存仍走宿主配置写入口 | 路由与 schema 不改 |
| 测试 / 校验 | Vitest、jsdom、Testing Library、`pnpm check:all` | 组件结构、交互、字典与门禁验证 | 单包测试无过滤；收尾跑全量 |

## File Structure Plan

### Directory Structure

```
packages/
├── dsh-plugin-shared/
│   ├── src/client/components/settings/
│   │   ├── action-row.tsx              # ActionRowProps 增 split 分支与渲染
│   │   ├── action-row.module.css       # 增 split 布局类，保留 inline 布局
│   │   ├── config-field-specs.ts       # ConfigFieldSpec 增 slider 种类与解析
│   │   ├── settings-field-row.tsx      # 原生滑块控件与读数节点
│   │   └── settings-field-row.module.css # 滑块控件 / 读数样式
│   ├── src/client/components/settings/plugin-config-page.tsx # prepareSave 钩子与保存前处理
│   ├── src/client/behaviors/plugins-config-slot.ts # 选项透传 prepareSave
│   ├── src/client/index.ts             # 相关类型导出
│   └── tests/client/components/settings/
│       ├── action-row.spec.tsx         # 保留 inline 用例，增 split 用例
│       ├── config-field-specs.spec.ts  # 滑块规格默认值 / 解析
│       ├── settings-field-row.spec.tsx # 滑块渲染、读数、复位、禁用
│       ├── plugin-config-page.spec.tsx # prepareSave 成功 / 失败 / 无钩子
│       └── behaviors/plugins-config-slot.spec.ts # 选项透传
├── dsh-figma-mcp/
│   ├── src/client/components/settings/
│   │   ├── connection-view.ts          # 描述行取句与按钮态的纯函数（新建）
│   │   ├── figma-mcp-settings-card.tsx # 重排布局、移除状态段、接入 split 行
│   │   └── figma-mcp-settings-card.module.css # 清理不再使用的旧状态样式
│   ├── src/client/i18n/index.ts        # 未测试 / 测试中 / 描述句字典键整理
│   └── tests/client/components/settings/
│       ├── connection-view.spec.ts     # 新建：优先取句与档位
│       ├── figma-mcp-settings-card.spec.tsx # 结构 / 顺序 / 状态句 / 按钮
│       └── integration-save.spec.tsx   # 保存、草稿、恢复默认回归
├── dsh-open-design-mcp/
│   ├── src/client/components/settings/
│   │   ├── connection-view.ts          # 新建：测试 / 保存读取失败与状态取句
│   │   ├── save-gate.ts                # 新建：注册期读取保存失败的唯一状态容器
│   │   ├── card-model.ts               # 去同步与自动填充态，保留状态 / 测试流
│   │   ├── card-api.ts                 # 复用 detect/test 与错误映射
│   │   ├── open-design-mcp-settings-card.tsx # 仅启用字段 + split 操作行
│   │   ├── open-design-mcp-settings-card.module.css # 清理旧区段样式与滑块无关样式
│   │   └── register.ts                 # 建 SaveGate / CardApi，传 prepareSave
│   ├── src/client/i18n/index.ts        # 删除不再渲染的同步 / 配置原文 / 端点 / 徽章键
│   ├── src/client/components/settings/probe-result.tsx # 删除（结果只落描述行）
│   └── tests/client/components/settings/
│       ├── connection-view.spec.ts     # 新建：取句优先级与失败映射
│       ├── save-gate.spec.ts           # 新建：失败 / 清除 / 订阅
│       ├── settings-card.spec.tsx      # 两段结构、无旧块、测试流程
│       ├── register.spec.tsx           # prepareSave 成功与失败、卡片接线
│       ├── card-model.spec.ts          # 模型去同步后的测试流
│       ├── card-api.spec.ts            # detect / test 请求契约
│       ├── draft-invalid-route.spec.ts # 旧草稿拒绝路径更新
│       ├── parameters-section.spec.tsx # 启用字段与恢复默认
│       ├── status-tone.spec.ts         # 四档描述句与旧徽章去除
│       └── i18n/                       # 字典键覆盖与文案审计
├── dsh-session-notification/
│   ├── src/shared/config.ts            # volume 字段表改滑块形态、去说明键
│   ├── src/client/components/settings/notifications-section.tsx # 滑块规格、删独立试听行
│   ├── src/client/components/settings/notifications-section.module.css # 清理旧试听行样式
│   ├── src/client/i18n/index.ts        # 删除音量说明与独立试听键
│   └── tests/client/
│       ├── settings/settings.spec.tsx  # 滑块读数 / 无说明 / 三事件行动作同排
│       └── i18n/                       # 字典键与文案审计
└── docs/limits/
    ├── figma-mcp.md                    # 配置页现状说明同步
    ├── open-design-mcp.md              # 自动读取与保存口径同步
    ├── session-notification.md         # 音量滑块与试听现状同步
    └── plugin-shared.md                # 操作行 / 滑块 / 保存前钩子说明同步
```

### Modified Files

- `packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts` — 增加 `slider` 字段种类、规格字段与 `parseDraft` 分支；字段路径 / 默认值 / 范围仍由同一处声明。
- `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx` 与 `.module.css` — 增加滑块的原生 `input[type="range"]` 与读数节点渲染，保留宿主字段类、复位按钮与禁用态；其余字段形态渲染不变。
- `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx` 与 `.module.css` — 将 props 改为 `inline` / `split` 判别联合；`split` 渲染标题行、描述行（状态点 + 状态句）、右侧动作按钮；默认 `inline` 渲染路径不变。
- `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx` 与 `behaviors/plugins-config-slot.ts` — 增加可选 `prepareSave`：保存前等待准备结果，成功则把返回的 `edits` 写入字段草稿后调用宿主保存，失败则跳过保存；增加页内防重入。
- `packages/dsh-plugin-shared/src/client/index.ts` — 导出新增的公开类型（如滑块字段规格所需类型、`SavePreparer` / `SavePreparation`，按实际使用点导出）。
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx` — 配置节顺序改为参数段 → 验证段操作行 → 使用前置；移除状态段、`Tag` 徽章与旧三段落点；验证段用 `ActionRow` 的 `split` 形态，标题与描述句由 `connection-view.ts` 与字典提供；测试进行中按钮文案 / 禁用与测试结果档位由该纯函数给出。
- `packages/dsh-figma-mcp/src/client/components/settings/connection-view.ts`（新建） — 把桥状态读数、加载 / 测试中、最近测试结果收成唯一的描述行视图（档位、状态句、按钮文案、禁用）；测试结果优先于状态读数，测试读数刷新不覆盖已有结果。
- `packages/dsh-figma-mcp/src/client/i18n/index.ts` — 字典键与稿面描述句对齐，移除不再渲染的徽章键，保留启用说明与使用前置内容不变。
- `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx` — 只渲染启用字段与验证段的 split 操作行；删除配置原文、同步行、端点摘要、状态段、徽章与 `ProbeResult` 详情；测试按钮走「先 detect 最新配置，再以最新配置作为测试体调 test」；描述行展示测试 / 读取 / 保存读取失败 / 状态读数四类句。
- `packages/dsh-open-design-mcp/src/client/components/settings/card-model.ts` — 移除同步（detect）与自动填充状态；保留状态读数与测试结果模型，补充测试前读取失败状态与取句所需字段。
- `packages/dsh-open-design-mcp/src/client/components/settings/save-gate.ts`（新建） — 注册期 `prepareSave` 与卡片共享的失败状态容器：`getSnapshot` / `subscribe` / `setFailure` / `clear`，失败类型覆盖 `DetectFailure` 与网络层 / 传输错误。
- `packages/dsh-open-design-mcp/src/client/components/settings/register.ts` — 创建注册期 `SaveGate` 与 `CardApi`，向共享注册器传入 `prepareSave`（`/detect` 成功返回 `rawConfig` 草稿文本，失败置 gate 并返回 `proceed: false`），并用包装组件把 gate 传给卡。
- `packages/dsh-open-design-mcp/src/client/components/settings/card-api.ts` — 保持 `getStatus` / `postDetect` / `postTest` 路由契约；更新注释与错误键以匹配新流程（不新增路由）。
- `packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx` — 删除；结果句统一由 `connection-view.ts` 生成，不再渲染独立结果 / 端点详情。
- `packages/dsh-open-design-mcp/src/client/i18n/index.ts` — 删除配置原文、同步、端点摘要、徽章、旧结果详情等不再渲染的键，补充测试 / 读取 / 保存读取失败描述句键。
- `packages/dsh-session-notification/src/shared/config.ts` — 音量字段从数字形态改为滑块形态（保留 `min` / `max` / 默认值），移除音量说明键。
- `packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx` 与 `.module.css` — 音量规格使用滑块并删除独立试听动作行；三个事件行保持开关加「试听 / 上传」动作同排与错误行。
- `packages/dsh-session-notification/src/client/i18n/index.ts` — 移除音量说明与音量区独立试听相关不再渲染的键，保留事件行试听 / 上传文案。
- 测试文件按上节目录树新增 / 修改 / 删除；三包 `README.md` 与 `docs/limits/*.md` 同步配置页现状说明（不声称未实现的宿主行为）。

## System Flows

```mermaid
sequenceDiagram
  participant User as User
  participant Card as OpenDesign card
  participant Api as card-api
  participant Detect as POST detect
  participant Test as POST test

  User->>Card: click Test
  Card->>Api: postDetect
  Api->>Detect: read latest install info
  alt detect ok
    Detect-->>Card: DetectOutcome ok with server
    Card->>Api: postTest formatted server draft
    Api->>Test: probe draft without writing config
    Test-->>Card: ProbeOutcome
    Card->>Card: show test result sentence in description line
  else detect failure or unreadable install
    Detect-->>Card: DetectOutcome failure
    Card->>Card: show failure reason and next step; no test, no write
  end
```

```mermaid
sequenceDiagram
  participant User as User
  participant Form as Host SettingsForm
  participant Page as Shared PluginConfigPage
  participant Register as OpenDesign register
  participant Api as registration CardApi
  participant Detect as POST detect
  participant Gate as SaveGate

  User->>Form: click Save
  Form->>Page: onSave
  Page->>Register: await prepareSave
  Register->>Api: postDetect
  Api->>Detect: read latest install info
  alt detect ok
    Detect-->>Register: DetectOutcome ok
    Register->>Gate: clear failure
    Register-->>Page: proceed true with rawConfig draft
    Page->>Page: stage edits then actions.save
    Page->>Form: host writes latest rawConfig and enabled draft
  else detect failure or transport error
    Detect-->>Register: failure
    Register->>Gate: set failure
    Register-->>Page: proceed false
    Page->>Card: skip save; description line reads Gate failure
  end
```

- 描述行取句优先级：测试进行中（按钮禁用、文案「测试中…」）> 最近一次测试结果（成功读数或失败原因与下一步）> 尚无测试结果时的状态读数档位句（含未测试说明）。保存前读取失败作为一次保存尝试的失败结果立即覆盖描述行，直到下一次测试 / 保存尝试或重新进入页面；状态读数刷新不覆盖已有测试结果或保存读取失败。
- open-design 测试与保存各触发一次最新安装信息读取，互不共用缓存结果；读取失败路径都不发测试请求、不调用配置写入；保存成功只保留宿主 `actions.save()` 一条写入口。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | figma 配置节按启用、连接测试、使用前置排列 | FigmaMcpSettingsCard | 卡片 JSX 段序 / 验证段 split 操作行 | figma 配置节渲染 |
| 1.2 | 使用前置位于测试之后、保存之前 | FigmaMcpSettingsCard + 宿主 SettingsForm 底部 | 卡片子节点顺序与宿主保存 footer 关系 | figma 配置节渲染 |
| 2.1 | 两页连接测试为一条操作行（左标题与描述行，右按钮） | ActionRow（split）、FigmaMcpSettingsCard、OpenDesignMcpSettingsCard | `ActionRowProps` split 分支 | 两页操作行渲染 |
| 2.2 | 操作行外无第二份状态、无独立状态徽章 | FigmaMcpSettingsCard、OpenDesignMcpSettingsCard、连接视图 | 移除状态段与 `Tag` 徽章渲染 | 两页描述行渲染 |
| 2.3 | 尚未测试时描述行显示未测试说明 | 两包 connection-view / 字典 | 描述行取句函数的状态读数分支 | 无测试结果时的描述行取句 |
| 2.4 | 测试进行中按钮禁用且文案为「测试中…」，描述行显示进行中句 | ActionRow（split）、两卡 | `action.disabled` / `action.label` 测试态 props | 测试进行中 |
| 2.5 | 测试结束同描述行显示成功读数 / 失败原因与下一步，状态点切换 | 两卡、connection-view、`StateDot` 档位表 | `ProbeOutcome` → 描述句与 `statusTier` | 测试完成 |
| 2.6 | 操作行上方不加段落标题 | 两卡结构 | 卡片仅保留参数 / 验证段，不渲染段标题 | 两页操作行渲染 |
| 3.1 | open-design 配置节仅启用、连接测试、保存；无配置原文 / 粘贴说明 / 端点读数 | OpenDesignMcpSettingsCard、register 字段表 | 卡仅渲染启用 `SettingsFieldRow` 与 split 操作行；`rawConfig` 仅留宿主保存 | open-design 配置节渲染 |
| 3.2 | 不提供手动同步入口 | OpenDesignMcpSettingsCard、字典 | 删除同步 ActionRow 与同步流程 | open-design 配置节渲染 |
| 3.3 | 测试先重读最新安装信息与配置再发起 | OpenDesignMcpSettingsCard、card-model、card-api、`SaveGate` 读取结果 | `postDetect` → `formatPastedConfig` → `postTest(body)` | 点击测试 |
| 3.4 | 保存先重读最新配置再以最新值写入 | register `prepareSave`、SaveGate、共享 `PluginConfigPage` | `SavePreparation` 的 `edits.rawConfig` 交给宿主 `actions.save()` | 点击保存 |
| 3.5 | 重读失败 / 安装信息不可识别当场在描述行报原因与下一步，不沿用旧值测试或写入 | 两处读取结果分支、connection-view、SaveGate | `DetectFailure` 映射与 `proceed: false`；测试失败不发 `/test` | 测试 / 保存读取失败 |
| 3.6 | 仅启用字段提供恢复默认 | OpenDesignMcpSettingsCard、注册字段表 | 只渲染启用字段的 `SettingsFieldRow`；`rawConfig` 不呈现 | open-design 配置节渲染 |
| 4.1 | 音量用滑块 0–100 并显示当前读数 | 共享 `ConfigFieldSpec`（slider）、`SettingsFieldRow`、音量规格 | `input[type="range"]`、`min` / `max`、读数节点 | 声音提醒配置节渲染 |
| 4.2 | 音量不显示说明句、无独立试听动作行 | `CONFIG_FIELDS.volume`、NotificationsSection、字典 | 去掉说明键与独立试听块 | 声音提醒配置节渲染 |
| 4.3 | 拖动滑块只改草稿读数，保存前不写盘 | SettingsFieldRow `onEdit`、NotificationsSection | 滑块 `onChange` → `actions.edit('volume', text)`；宿主保存写 | 拖动与保存 |
| 4.4 | 音量保留恢复默认 | SettingsFieldRow 复位按钮、滑块规格默认值 | 复位按钮 + `defaultValue` | 声音提醒字段复位 |
| 4.5 | 完成 / 提问 / 授权三行保持开关加试听 / 上传同排且不补说明 | NotificationsSection 事件行 | 事件行字段规格与 subactions 渲染 | 声音提醒事件行 |
| 5.1 | 其余五屏配置节不变 | ActionRow 默认 inline、共享字段行默认分支、文件边界 | 无 `variant` 的 `ActionRow` 走原渲染；其他包不改 | 回归校验 |
| 5.2 | 三屏既有保存 / 草稿 / 恢复默认行为不变（除需求 1–4） | 三卡、共享 `PluginConfigPage` | `state.field` / `actions.edit` / `actions.reset` / 宿主保存；仅 open-design 增加 save 前读取 | 三屏回归 |
| 5.3 | figma 启用说明与使用前置内容不变 | FigmaMcpSettingsCard、figma 字典 | 保留 `hintEnabled` 与 guide 文案键 / 链接 | figma 配置节渲染 |

## Components and Interfaces

| 组件 | 领域 / 分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| ActionRow（split） | Shared UI | 统一连接测试操作行：左标题与描述行、右侧一枚动作按钮 | 2.1、2.2、2.4、2.5、5.1 | host Button / StateDot（P0） | State |
| ConfigFieldSpec（slider）+ SettingsFieldRow | Shared UI | 共享滑块字段形态、读数与复位 | 4.1、4.2、4.3、4.4、5.2 | host 字段类、共享复位按钮（P0） | State |
| PluginConfigPage / registerBundleConfigPage（prepareSave） | Shared settings | 在宿主保存前提供可选异步准备入口，保持无钩子页面不变 | 3.3、3.4、3.5、5.2 | 宿主 SettingsFormModel（P0） | Service |
| FigmaMcpSettingsCard + connection-view | Figma client | 重排小节、移除状态段、提供连接测试描述行视图 | 1.1、1.2、2.1–2.6、5.2、5.3 | 现有 figma card-api（P0）、ActionRow split（P0） | State |
| OpenDesignMcpSettingsCard + connection-view | Open Design client | 精简配置节、测试先读取最新配置、显示读取 / 测试结果 | 2.1–2.6、3.1–3.5、5.2 | 现有 detect/test 路由与 card-api（P0）、SaveGate（P0） | Service, State |
| SaveGate + register prepareSave | Open Design client | 在注册期读取最新配置并把失败结果传给卡，成功时提供 rawConfig 草稿 | 3.3、3.4、3.5 | CardApi（P0）、共享 prepareSave（P0） | Service, State |
| OpenDesign card-model | Open Design client | 保存测试过程状态与结果，去掉同步态，供描述行取句 | 3.3、3.4、3.5、2.4、2.5 | card-api（P0） | State |
| NotificationsSection + 音量滑块规格 | Notifications client | 用共享滑块承载音量，移除说明与独立试听行，保持事件行动作 | 4.1–4.5、5.2 | SettingsFieldRow（P0） | State |

### Shared UI：ActionRow

| 字段 | 细节 |
| --- | --- |
| Intent | 为连接测试操作行提供 `split` 形态，同时保留 07 页使用的默认 `inline` 形态。 |
| Requirements | 2.1, 2.2, 2.4, 2.5, 5.1 |

**Responsibilities & Constraints**

- 默认 `variant` 缺省为 `inline`，渲染结果与当前位置、类名、DOM 顺序保持不变。
- `split` 形的最近公共祖先同时包含标题行、描述行（状态点 + 状态句）与动作按钮；标题与描述在左列，按钮在右列。
- 按钮只接收 `action.label`、`action.disabled`、`action.onClick`，不内建状态文案；状态点档位由 `statusTier` 交给 `DOT_STATE_OF_TIER`。
- 不写盘、不改草稿、不管理状态。

**Dependencies**

- 入向：`StatusTier`（P0）；宿主 `Button`、`StateDot`（P0）。
- 出向：无。

**Contracts**：State [x]

```typescript
export type ActionRowProps =
  | {
      variant?: 'inline'
      description?: string
      result?: string
      statusTier?: StatusTier
      action: ActionRowAction
    }
  | {
      variant: 'split'
      title: string
      description: string
      statusTier: StatusTier
      action: ActionRowAction
    }
```

- 前置条件：`split` 分支的 `title` 与 `description` 由调用方从字典取词；`action` 已按当前状态给出标签与禁用位。
- 后置条件：`split` 渲染一个操作行根容器，内含标题、描述行状态点与状态句、动作按钮。
- 不变量：`inline` 渲染行为、DOM 标记与样式入口不变。

**Implementation Notes**

- 集成：figma / open-design 两卡传 `variant: 'split'`；`dsh-cost-panel` 与旧测试不传 `variant`。
- 校验：新增 split 用例，断言标题、描述、状态点、按钮在同一操作行根内且按钮在右列；保留旧用例通过。
- 风险：双分支 props 需保持类型收窄；旧调用方多传的 `title` 字段只存在于兼容约定中，不进入渲染。

### Shared UI：ConfigFieldSpec 与 SettingsFieldRow

| 字段 | 细节 |
| --- | --- |
| Intent | 共享层支持滑块字段形态，并将音量渲染为带读数与复位的滑块。 |
| Requirements | 4.1, 4.2, 4.3, 4.4, 5.2 |

**Responsibilities & Constraints**

- `ConfigFieldKind` 增加 `slider`；`ConfigFieldSpec` 增加 `{ kind: 'slider'; defaultValue: number; min: number; max: number; unit?: string }`，`parseDraft` 按数字范围规则校验；`isEditableFieldSpec`、`defaultValuesOf`、`hostFieldSpecsOf`、`isAtDefault`、`isDraftAtDefault` 自动覆盖该形态。
- `SettingsFieldRow` 的 native 分支新增滑块：`input[type="range"]` 带 `min` / `max`、当前草稿值与 `disabled`；相邻读数节点显示当前值 + `unit`（如 `80%`）；容器、标签、说明仍用宿主字段类，滑块控件与读数用共享模块样式。
- 草稿唯一来源仍是宿主 `state.field` 文本：滑块 `onChange` 将新数值字符串交 `onEdit`，不直接写盘；复位沿用 `SettingsResetButton` 与默认值比较。
- 不在共享行内渲染新字段文案；音量说明句由包字段规格不再声明 `hintKey`、字典删除相应键来移除。

**Dependencies**

- 入向：宿主字段类借用（P0）、`SettingsResetButton`（P0）；React 原生 range 输入（P1）。
- 出向：无。

**Contracts**：State [x]

```typescript
export type ConfigFieldKind =
  | 'boolean'
  | 'select'
  | 'text'
  | 'number'
  | 'slider'
  | 'multiline'
  | 'readonly'
  | 'group'

export type SliderFieldSpec = ConfigFieldBase & {
  kind: 'slider'
  defaultValue: number
  min: number
  max: number
  unit?: string
}
```

- 前置条件：调用方提供合法 `min` / `max` 与数值默认值；宿主保存仍经 `format` / `parse` 得到数字。
- 后置条件：滑块草稿变化仅更新共享字段模型；读数与控件值一致。
- 不变量：其他字段形态渲染与宿主字段类归属不变；滑块控件与读数节点是 `R-2-CL-CFG-14′` 允许的例外。

**Implementation Notes**

- 集成：`CONFIG_FIELDS.volume` 改为 `kind: 'slider'`，`unit: '%'`，删 `hintKey`；声音提醒卡只传 `VOLUME_SPEC` 与 `actions.edit/reset`。
- 校验：共享测试断言 range 的 `min` / `max` / `value`、读数文本、禁用态与复位；声音提醒测试断言配置节无音量说明句、无独立试听行且三个事件行保持动作同排。
- 风险：空 / 非法草稿的读数回落已保存值，避免范围控件显示 `NaN`；滑块只产生合法数字，非法输入只来自外部草稿。

### Shared Settings：PluginConfigPage 的 prepareSave

| 字段 | 细节 |
| --- | --- |
| Intent | 在不改宿主保存按钮协议的前提下，给需要保存前读取外部最新配置的插件一个可选准备入口。 |
| Requirements | 3.3, 3.4, 3.5, 5.2 |

**Responsibilities & Constraints**

- `BundleConfigPageOptions` 与 `PluginConfigPageProps` 增加可选 `prepareSave?: SavePreparer`；缺省时保存流程与现状完全相同。
- `FormConfigPage` 的 `onSave`：若存在 `prepareSave`，先等待它；返回 `proceed: false` 则直接结束、不调用宿主 `actions.save()`；返回 `proceed: true` 时把 `edits` 中的字段文本按宿主字段动作写进草稿，再调用 `actions.save()`。
- 页内用一个在途标志 / ref 阻止准备阶段重复触发保存；准备失败不产生写入。
- 不把插件失败文案硬编码进共享包：失败由插件 gate / 卡在自身状态中显示。

**Dependencies**

- 入向：`SettingsFormModel` 的 `actions()` / 宿主字段规格（P0）。
- 出向：无。

**Contracts**：Service [x] / State [x]

```typescript
export interface SavePreparation {
  /** false 时跳过宿主保存；插件自行在卡片中呈现失败。 */
  readonly proceed: boolean
  /** 保存前写入的字段草稿文本（字段名 → 文本）。 */
  readonly edits?: Readonly<Record<string, string>>
}
export type SavePreparer = () => Promise<SavePreparation>

export interface BundleConfigPageOptions {
  packageName: string
  namespace: string
  fields: readonly ConfigFieldSpec[]
  card: ComponentType<ConfigCardProps>
  prepareSave?: SavePreparer
}
```

- 前置条件：`edits` 的键是注册字段表中的字段名；准备函数负责读取与错误上报。
- 后置条件：`proceed: true` 时先应用 `edits` 再触发一次宿主保存；`proceed: false` 时配置写入调用计数为 0。
- 不变量：无 `prepareSave` 的页面不产生额外请求、不改变保存顺序；宿主 `SettingsForm` 的禁用与失败状态仍由宿主管理。

**Implementation Notes**

- 集成：`plugins-config-slot.ts` 把选项中的 `prepareSave` 放进 `pageProps`；`register.ts` 提供函数并用包装组件把 `SaveGate` 传给卡。
- 校验：共享 `plugin-config-page.spec.tsx` 覆盖成功准备（edits 先入草稿、保存只一次）、失败跳过、无钩子回归；open-design `register.spec.tsx` 覆盖 detect 成功 / 失败的读取次数与写入调用次数。
- 风险：准备阶段宿主按钮尚未进入 `saving`，用页内防重入避免双击；该阶段不显示宿主保存中标签，属局部体验限制。

### Figma Client：FigmaMcpSettingsCard 与 connection-view

| 字段 | 细节 |
| --- | --- |
| Intent | 重排 figma 配置节并让连接测试只有一条操作行、一份状态描述。 |
| Requirements | 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 5.2, 5.3 |

**Responsibilities & Constraints**

- 配置节渲染顺序：`SettingsFieldRow(enabled)` → `ActionRow(split)`（标题、描述行、测试按钮）→ 使用前置提示块；不渲染状态段，不渲染 `Tag` 徽章与第二份状态句。
- `connection-view.ts` 是描述句与按钮态唯一解析处：输入桥状态读数、加载 / 测试中、最近测试结果；按「测试进行中 > 最近测试结果 > 状态读数档位句」给出 `{ description, statusTier, buttonLabel, buttonDisabled }`。
- 测试按钮在测试中禁用且文案取「测试中…」；非测试态文案取动作词「测试」并受 `state.writable` / `state.saving` 禁用控制。
- 保留启用字段的说明、恢复默认与使用前置块内容 / 链接 / 文案键不变；测试只调用现有探测 API，不调用 `actions.edit` / `actions.reset` 去写配置。
- 状态读数刷新只在没有测试结果时影响描述句；测试结果保留到下一次测试或重新进入页面。

**Dependencies**

- 入向：`card-api.ts` 的 `readBridgeStatus()` / `runProbe()`（P0）、共享 `ActionRow(split)` 与 `SettingsFieldRow`（P0）、`StatusTier`（P1）。
- 出向：无（配置保存由宿主 `SettingsForm` 触发）。

**Contracts**：State [x]

```typescript
export interface ConnectionView {
  description: string
  statusTier: StatusTier
  buttonLabel: string
  buttonDisabled: boolean
}

export function figmaConnectionViewOf(input: {
  bridgeStatus: BridgeStatusSnapshot | null
  loading: boolean
  testing: boolean
  result: FigmaMcpProbeResult | null
  controlsDisabled: boolean
  t: ConfigPageTranslate
}): ConnectionView
```

- 前置条件：`result` 仅在一次测试返回后非空；`t` 能取到本包字典的测试 / 状态句键。
- 后置条件：同一时刻只返回一条描述句与一个档位；测试中返回禁用按钮与「测试中…」文案。
- 不变量：测试进行中优先；已有测试结果不被 `bridgeStatus` / `loading` 刷新覆盖；不使用状态徽章或第二份状态节点。

**Implementation Notes**

- 集成：`FigmaMcpSettingsCard` 删除 `StatusBranch` 的徽章键与 `Tag` / 状态段渲染；`ActionRow` 传 `variant: 'split'`、`title: t(KEY.verifyTitle)`、`description`、`statusTier`、`action`；guide 节点移到操作行之后。
- 校验：新 `connection-view.spec.ts` 覆盖四态与读数刷新不覆盖结果；`figma-mcp-settings-card.spec.tsx` 调整旧三段 / 徽章断言为两段 / 单描述行 / 顺序断言；`integration-save.spec.tsx` 保留保存、草稿与恢复默认。
- 风险：未测试说明需在无测试结果且状态读数未给出可用档位句时仍可读；把这句归入状态读数分支并保留旧键回退。

### Open Design Client：SaveGate、register 与 prepareSave

| 字段 | 细节 |
| --- | --- |
| Intent | 保存前读取最新安装信息，成功则把最新 `rawConfig` 交宿主保存，失败则在卡片描述行显示原因且不写。 |
| Requirements | 3.3, 3.4, 3.5, 5.2 |

**Responsibilities & Constraints**

- `SaveGate` 是注册期创建的订阅式小状态：保存失败时 `setFailure` 把失败类型（`DetectFailure` 或网络层错误）交给卡；下一次保存 / 测试开始或保存成功时 `clear`；不持久化、不写配置。
- `register.ts` 创建 `SaveGate` 与 `CardApi`，`prepareSave` 每次被调用执行一次 `postDetect()`：成功则清 gate、返回 `{ proceed: true, edits: { rawConfig: formatPastedConfig(outcome.server) } }`；`DetectOutcome` 失败、网络层失败或安装信息不可识别则置 gate 失败、返回 `{ proceed: false }`。`prepareSave` 不直接发 `/test`、不直接写配置。
- 包装注册卡组件，把 gate 作为额外 props 传给 `OpenDesignMcpSettingsCard`；卡仍通过 `ConfigCardProps` 接收宿主状态与动作。
- 注册字段表保留 `rawConfig` 供宿主保存解析与写入，但 `rawConfig` 不渲染、不计入配置项、不提供复位；配置节呈现字段只有 `enabled`。
- 保存成功后，宿主写入 `rawConfig`（以及与草稿不同的 `enabled`）；`prepareSave` 返回的 `rawConfig` 文本等于当次 `/detect` 的最新结果，不读旧快照。

**Dependencies**

- 入向：`card-api.ts` 的 `postDetect()`（P0）、共享 `prepareSave`（P0）、宿主字段模型 `actions.save()`（P0）。
- 出向：Open Design 现有 `/detect` 路由（P0）。

**Contracts**：Service [x] / State [x]

```typescript
export type SaveFailure =
  | { kind: 'detect'; failure: DetectFailure }
  | { kind: 'transport'; message: string }

export interface SaveGateSnapshot {
  failure: SaveFailure | null
}

export interface SaveGate {
  getSnapshot(): SaveGateSnapshot
  subscribe(listener: () => void): () => void
  setFailure(failure: SaveFailure): void
  clear(): void
}
```

- 前置条件：`CardApi` 的 `postDetect()` 返回 `DetectOutcome` 或抛网络层错误；`formatPastedConfig` 接受 `DetectOutcome.ok` 的 `server`。
- 后置条件：`prepareSave` 成功时只有宿主 `actions.save()` 一次写入；失败时 gate 非空、`proceed: false`、写入调用 0 次。
- 不变量：不保存“读取中”的旧配置；不把失败写入配置字段；`SaveGate` 只在注册项生命周期内存在。

**Implementation Notes**

- 集成：共享 `PluginConfigPage` 负责 `proceed` 判定与 `edits` 写入；open-design 卡订阅 gate 在描述行显示失败句并清除时机跟随下一次测试 / 保存尝试。
- 校验：`save-gate.spec.ts` 覆盖失败 / 清除 / 订阅；`register.spec.tsx` 断言成功调一次 detect、一次宿主保存且 rawConfig 为最新文本，失败不调保存；卡测试断言失败句出现在连接测试描述行。
- 风险：宿主保存按钮在无草稿时可能禁用（宿主所有），此设计不改变该行为；只在宿主触发 `onSave` 时运行准备链路。

### Open Design Client：OpenDesignMcpSettingsCard 与连接流程

| 字段 | 细节 |
| --- | --- |
| Intent | 配置节只保留启用、连接测试操作行与保存按钮；测试先读取最新配置并以最新值探测；描述行统一承载测试 / 读取 / 状态句。 |
| Requirements | 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.5, 3.6, 5.2 |

**Responsibilities & Constraints**

- 配置节只渲染启用字段的 `SettingsFieldRow`（保留说明、复位、单页不可用态逻辑）与验证段 `ActionRow(split)`；不渲染「配置 JSON」、粘贴说明、端点读数、「同步」动作按钮、状态段、状态徽章、`ProbeResult` 详情或任何块标题。
- 测试点击流程：若当前忙则不重复发；置测试中并清旧读取 / 测试显示；调用 `postDetect()`；若 detect 返回 `ok: false` 或抛网络层错误则落读取失败结果并结束（不发 `/test`）；成功则以 `formatPastedConfig(outcome.server)` 作为请求体调 `postTest(body)`，结束后落 `ProbeOutcome` / `ProbeError`。
- 卡订阅注册期 `SaveGate`：gate 有失败时描述行显示失败句；下一次测试开始或保存准备开始时清除旧 gate，下一次成功保存也会清除。
- 描述行取句由 `connection-view.ts` 纯函数给出，优先级：测试进行中（按钮禁用、文案「测试中…」）> 保存读取失败 > 测试读取失败 / `probeError` / 测试结果 > 状态读数档位句（无测试结果时含未测试说明）；状态读数刷新只在无测试结果且无 gate 失败时影响描述句。
- 按钮在非测试态文案为动作词「测试」，受 `busy` 与 `controlsDisabled` 控制；测试中禁用；按钮不因状态变化改为「重新测试」。
- 删除旧同步流程、自动填充状态、配置原文草稿回填与端点摘要；保留 `/status` 读数刷新作为无测试结果时的描述句来源。

**Dependencies**

- 入向：`card-api.ts`（P0）、`SaveGate`（P0）、共享 `ActionRow(split)` / `SettingsFieldRow`（P0）、`ProbeOutcome` / `DetectFailure` 类型（P0）。
- 出向：无（配置写入只在宿主保存，由 `prepareSave` 提供最新 `rawConfig` 草稿）。

**Contracts**：State [x]

```typescript
export function openDesignConnectionViewOf(input: {
  busy: 'idle' | 'testing' | 'detecting' | 'saving' | string
  probe: ProbeOutcome | null
  probeError: OpenDesignMcpKey | null
  readFailure: SaveFailure | null
  saveFailure: SaveFailure | null
  status: StatusView
  t: ConfigPageTranslate
}): ConnectionView
```

- 前置条件：`saveFailure` / `readFailure` 的失败对象来自 `DetectFailure` 或网络层错误；`status` 是最后一次 `/status` 快照。
- 后置条件：任意时刻返回至多一条描述句、一个四档档位、一个按钮标签与禁用位；测试中按钮文案为「测试中…」且禁用。
- 不变量：测试 / 保存的读取失败都不转成写入；`rawConfig` 不出现在渲染树；不渲染状态徽章、旧同步行、端点读数或结果详情块。

**Implementation Notes**

- 集成：卡只保留两段结构与启用字段；测试调用 `postDetect` 与 `postTest`；保存由注册期 `prepareSave` 处理；`card-model.ts` 去掉同步状态与 `detect` 状态，保留状态 / 测试流程并把读取失败作为可显示结果；删除不再引用的 `probe-result.tsx`。
- 校验：`settings-card.spec.tsx` 断言无原文 / 同步 / 端点 / 徽章 / 段标题，测试成功路径发 detect 后以最新配置发 test、detect 失败不发 test 且不写；`parameters-section.spec.tsx` 断言仅启用字段复位；`connection-view.spec.ts` 覆盖取句优先级与失败映射；`register.spec.tsx` 覆盖保存钩子。
- 风险：测试与保存并发时各自独立读取，描述行可能被后到结果更新；按「测试进行中优先」与下一动作清除旧失败，避免把旧失败当新结果。

### Notifications Client：音量滑块

| 字段 | 细节 |
| --- | --- |
| Intent | 把音量改为共享滑块字段，移除说明句与独立试听行，同时保留事件行动作布局与既有保存模型。 |
| Requirements | 4.1, 4.2, 4.3, 4.4, 4.5, 5.2 |

**Responsibilities & Constraints**

- `CONFIG_FIELDS.volume` 改为滑块规格：`kind: 'slider'`、`min: 0`、`max: 100`、`defaultValue: 80`、读数后缀 `%`，删除音量说明键；`NotificationsSection` 不再传音量 `hintKey`。
- 音量 `SettingsFieldRow` 走共享滑块分支：拖动只通过 `actions.edit('volume', text)` 更新草稿，读数随之变化；保存仍由宿主 `SettingsForm` 触发，复位按钮沿用共享共享复位行为且只改草稿。
- 删除音量区下方独立「试听」动作行与相应样式 / 字典键；事件行的「试听」「上传」小动作保持与各自开关同排，上传态、错误提示与 `previewKindSound` / 上传落库逻辑不变。
- 三个事件行不新增说明句；`VOLUME_SPEC` 不再声明 `hintKey`，音量配置节不渲染「0 – 100。」之类说明。

**Dependencies**

- 入向：共享 `SettingsFieldRow` 滑块分支（P0）、`SettingsResetButton`（P1）、既有试听 / 上传行为（P1）。
- 出向：无。

**Contracts**：State [x]

```typescript
// shared config field table entry for volume
const VOLUME_FIELD = {
  key: 'volume',
  shape: 'slider',
  defaultValue: 80,
  min: 0,
  max: 100,
  unit: '%',
  labelKey: 'volume',
} as const
```

- 前置条件：保存模型按既有数字 / 数值草稿保存；音量字段有效草稿为 0–100。
- 后置条件：拖动滑块更新当前读数与草稿，保存前不写盘；恢复默认只改草稿；事件行布局与动作行为不变。
- 不变量：不新增音量说明句或音量区独立试听行；事件行不补说明句。

**Implementation Notes**

- 集成：`notifications-section.tsx` 使用共享滑块规格与三个事件字段规格；字段行内文案仍由包字典传入；清理 `notifications-section.module.css` 中不再使用的音量试听行样式。
- 校验：`tests/client/components/settings/settings.spec.tsx` 断言滑块 `min` / `max` / 读数、无说明句、无独立试听行、三行动作同排、拖动不写盘与恢复默认；i18n 测试确保删除未渲染键后字典仍锁步。
- 风险：滑块读数在空 / 非法草稿时回落已保存值；格式化与保存仍由共享规格的数值解析保证。

## Data Models

### Domain Model

- 配置页面模型由宿主 `SettingsFormScope` 与字段规格表驱动；`enabled`、`volume` 与事件开关是呈现且可编辑的配置项，`open-design.rawConfig` 是只由插件内部读取与写入的配置值，不作为呈现配置项。
- 所有草稿仍集中在宿主字段模型；卡不持有第二份草稿副本。open-design 保存前读取结果只把最新 `rawConfig` 作为一次性草稿文本交给宿主保存，不存入卡状态、不进入 `state.value` 直到宿主写入成功。

### Logical Data Model

- 无持久化结构变更：figma 的 `enabled`、open-design 的 `enabled` + `rawConfig`、声音提醒的 `volume` + 三个事件行 schema 与默认值保持既有含义；`rawConfig` 由 `formatPastedConfig(latest server)` 生成。
- 临时状态：`SaveGate` 保存一次失败结果（`DetectFailure` 或传输错误消息）；`connection-view` 是纯函数，不保存状态；测试结果与状态读数由卡内既有模型管理，描述行只取一条。

### Data Contracts & Integration

- 复用 open-design `POST /api/dsh-open-design-mcp/detect` 请求（无请求体）与响应 `DetectOutcome`；`POST /api/dsh-open-design-mcp/test` 请求体仍是可解析的 `servers` 配置 JSON，成功 / 失败响应 `ProbeOutcome`。
- 保存侧的新契约是共享层内部类型 `SavePreparation`（`proceed` + 可选 `edits`）与 `SavePreparer`；不经过网络，不新增 HTTP 端点。
- figma 侧继续使用现有 `GET` 桥状态与探测 API；本 spec 只改响应到描述句 / 状态的映射与布局。

## Error Handling

### Error Strategy

- **读取失败**：`/detect` 返回 `DetectOutcome` 失败四支（`no-install`、`unreadable-install`、`endpoint-missing`、`endpoint-not-socket`）或网络层错误时，测试流程不发起 `/test`、保存流程不发起宿主保存；失败原因与下一步以字典句显示在连接测试描述行，状态点用失败档（红；`no-install` / `unreadable-install` 也可按状态读数语义归灰 / 黄，但必须属于四档且有句）。下一次测试 / 保存尝试开始时清除旧读取失败。
- **测试失败**：探测 `ProbeOutcome` 失败按 `stage` / `timedOut` / `message` 生成原因与下一步，落同一描述行并保持到下一次测试或重新进入页面；不写配置。
- **保存读取失败**：`prepareSave` 返回 `proceed: false` 并置 gate；宿主保存不调用，写入计数为 0；卡片描述行显示 gate 失败句。
- **字段无效 / 只读**：继续由宿主 `SettingsForm` 负责保存键禁用与失败文案，本 spec 不改其语义。

### Error Categories and Responses

- 用户可自修（安装信息可识别但端点不可用、探测失败需启动 Open Design 等）：黄 / 红按标准四档判据归属，描述句给“原因 + 下一步动作”。
- 环境缺失（未安装 / 未找到安装信息 / 无法读取安装信息）：描述句说明原因与下一步，不沿用旧配置；不调用测试和保存写入。
- 网络层 / 超时：保留既有 `CardApiError` 可读键或 `messageOf` 文本作为失败原因，不暴露未处理异常。

### Monitoring

- 复用既有探测与状态日志入口，不新增日志字段；读取失败不写配置，不把 `env` 取值写进日志；验证由测试断言 API 调用序列与写入次数。

## Testing Strategy

### Default sections (adapt names/sections to fit the domain)

- **单元测试**：共享 `config-field-specs` 滑块默认值 / 越界 / 草稿解析；`ActionRow` split 与 inline 分支；两包 `connection-view` 取句优先级（测试中 > 结果 > 状态读数，读取失败覆盖旧结果）；`SaveGate` 失败 / 清除 / 订阅；open-design 读取失败映射四支。
- **集成测试**：共享 `PluginConfigPage` 的 `prepareSave` 成功写草稿并调一次宿主保存、失败调用 0 次、无钩子保持旧行为；open-design `register` + 卡：测试顺序为 `postDetect` → `postTest`（请求体为最新配置）、detect 失败不发 test 且不写、保存成功写入最新 `rawConfig`、保存失败不写且描述行显示失败；figma 卡状态刷新不覆盖已有测试结果；声音提醒滑块拖动只改草稿，保存才写。
- **E2E/UI 测试（jsdom 组件级）**：三屏配置节渲染树断言：figma 顺序启用 → 操作行 → 使用前置、无状态段 / 徽章、split 行标题与按钮；open-design 仅启用 + 操作行 + 保存按钮、无配置原文 / 同步 / 端点读数 / 徽章；声音提醒音量滑块读数、无说明句 / 独立试听行、三事件行动作同排。宿主表单保存按钮只经 `SettingsForm`，不新增保存入口。
- **回归 / 门禁**：各包全量 `pnpm -C packages/<pkg> test`；`pnpm check:all`；07 页与其余五屏相关测试保持通过；字典 zh / en 锁步与文案审计通过；不新增依赖。收尾按仓库约定跑全量套件并保留证据。

## Migration Strategy

- 无持久化数据迁移：三包配置 schema 与默认值不变，已保存配置可直接加载；open-design 下游读取 `enabled` / `rawConfig` 的现有契约不变，保存时刷新 `rawConfig` 最新值。
- 无宿主契约迁移：宿主 `SettingsForm`、字段组件、配置槽不自带版本迁移；新增共享形态默认向后兼容，其他调用方不传新字段即保持旧行为。
- 发布验证：三包构建与类型检查通过；全量测试与 `pnpm check:all` 通过；门禁全绿后由后续任务更新对应文档与版本面。
