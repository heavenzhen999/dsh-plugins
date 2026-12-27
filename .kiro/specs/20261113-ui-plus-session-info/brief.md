# Brief: 20261113-ui-plus-session-info

## Problem

用户想随时知道当前会话用的是哪个模型、思考等级多少，以及 session id 是多少（要能复制出来排查）。

## Current State

- `packages/dsh-ui-plus` v0.3.0：只有 CSS 局部类名注入与一张设置卡，**没有任何展示块**，注入服务是 `['slots','locale','configForms']`。
- 配置面只有一个 `enabled` 总开关，`docs/limits/ui-plus.md` 明写「只提供总开关、不提供逐项开关」；schema 只 `.volatile()` 字段进表单，卡内 `commit` 实时写入、无保存按钮。
- `dsh-git-worktree` 的 `worktree-badge.tsx` 是复制徽章的现成样板：同一槽、`writeClipboard` 复制、1.5s 回显 `IconCheckOutlineRegular`、失败走 `aria-live` 隐藏 span、`inFlight` 防重复。

## Desired Outcome

会话头出现两枚徽章：模型（provider 显示名 + 模型名 + 思考等级，缺项整段省略）与 session id（截断展示 + 点击复制 + 成功/失败回显）。两枚徽章各有独立开关、默认开启；没有模型投影时模型徽章降级为不渲染或显示占位，不抛错、不阻塞会话头。

## Approach

- 在 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 注册一个 badge 组件（同一套 `data-dsh-plugin` 与样式纪律，参照 worktree-badge 的 `order` 与 `max-width` 形态），sessionId 来自槽 props，模型来自 sessions kit 的 `projectionValues.modelSelection`（`lastUsed ?? next`），provider 显示名走 `ctx.remote.llm.listProviders()` 异步替换并保留本地回退。
- 复制用 `writeClipboard` + `aria-live` 回显，1.5s 回 idle，`inFlight` 防抖，失败不静默。
- 配置：`shared/config.ts` 加两个布尔键（默认 true），`behaviors/config.ts` 两行 `.volatile()` schema，设置卡两个 `ToggleRow`，i18n zh/en 各两对键；`src/client/**` 不得 import `behaviors/config.ts`。
- `docs/limits/ui-plus.md` 里「只提供总开关」口径改写为「两个逐项开关 + 总开关」的事实，并登记槽类型只能 type-only 的约束。

## Scope

- **In**：徽章组件与样式、槽注册与开关挂摘、两个配置键的四处咬合、i18n、limits、版本 lockstep 五处、测试（组件渲染、复制、开关关掉后不挂载）。
- **Out**：用量 Tab、多级树、缓存回填与 `marker.cached`；不改会话头其它插件徽章；不做会话切换 UI。

## Boundary Candidates

- 徽章渲染面（组件 + 槽注册 + CSS）。
- 数据取值面（模型投影、provider 显示名解析与回退）。
- 配置面（两个开关的四处咬合）。

## Out of Boundary

- 不把模型信息做成可交互选择器。
- 不改 ui-plus 现有的 CSS 局部类名契约（`logoRow` / `newSession` / `footArea` / `footerActions`）。

## Upstream / Downstream

- **Upstream**：`dsh-git-worktree` 的 `worktree-badge` 形态；`@deepseek-ai/dsh-client-ui-primitives` 的 `writeClipboard` 与 `Icon*`；`@heavenzhen999/dsh-plugin-shared` 的槽常量。
- **Downstream**：将来若挂额度/成本徽章（与 cost-panel 联动），复用同一槽与同一开关风格。

## Existing Spec Touchpoints

- **Extends**：无。

## Constraints

- `src/client/**` 不得引用 `behaviors/config.ts`（含 `import type`，schemastery 会进 bundle）。
- `@deepseek-ai/dsh-client-ui-conversation` 未声明依赖，槽 props 类型只能 type-only 或走本地 `declare module` 镜像。
- 若改用 `ctx.sessions` 而非槽 props，`smoke.spec.ts` 的 `INJECTABLE_SERVICES` 白名单要同步改。
- 版本 lockstep 五处（`package.json` 为唯一真源）。
