# impl-4.7 · session-notification 客户端类型与会话类型迁移

- 任务：4.7（`_Boundary: ClientRuntimeSurface (dsh-session-notification)_`）
- 需求：2.1、2.3、3.2、3.3、3.4、3.5、4.5
- 设计：Client / ClientRuntimeSurface；Compatibility / CompatBaseline
- 范围：仅 `packages/dsh-session-notification/**`（源码 + 测试）
- 日志：`task-back/impl-4.7.log`（基线 RED + GREEN 两次运行全文）

## 改动

| 文件 | 改动 |
| --- | --- |
| `packages/dsh-session-notification/src/client/index.ts` | `ClientContext` → `@deepseek-ai/cordis` 的 `Context`；服务增强按实际访问收口：`dsh-client-locale/client`（ctx.locale）、`dsh-client-ui-settings/client`（ctx.configForms）、`dsh-api-session-controller/client`（ctx.sessions）；删掉不再访问的 `dsh-client-ui-conversation/client` 类型引用；`declare module` 与 `import type` 从 `dsh-client-ui-slots` 改到 `dsh-client-ui-slots/client`；删除本地 `SessionListStateLike` 镜像（`SessionListState`/`SessionSummary` 由宿主包增强提供），去掉对应 `as` 断言；`registerBundleConfigPage` 入参按 `ConfigSlotContext` 一次结构收窄（对象身份不变，注册去重键仍是 ctx） |
| `packages/dsh-session-notification/src/client/contracts/slot-contract.ts` | 删除（`settings.plugin.item` 座位镜像；其注释与引用一并清理） |
| `packages/dsh-session-notification/src/client/components/settings/settings-card.tsx` | 补 `import type { JSX } from 'react'`（保留 `JSX.Element` 原写法） |
| `packages/dsh-session-notification/tests/stubs/ui-primitives.ts` | 同上 |
| `packages/dsh-session-notification/tests/client-inject.spec.ts` | 去掉 `SETTINGS_PLUGIN_ITEM_SLOT` 导入与「不属于旧座位」断言（正向 `toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])` 已独占钉死注册面）；`ClientContext` 注释改为 `Context` |
| `packages/dsh-session-notification/tests/index.spec.ts` | `LocaleNamespaceMap` 改从 `dsh-client-ui-slots/client` 导入 |

`package.json` 未改动：`dsh.client.inject` 四项（locale / ui-primitives / ui-conversation / ui-settings）在 0.3.0-rc.1 宿主侧均存在且版本为 `0.3.0-rc.1`，无已删包条目。

## 验证

- RED（改前）`pnpm -C packages/dsh-session-notification typecheck` → RC=2，11 个错误：`TS2307` 找不到 `@deepseek-ai/dsh-client-runtime/client`，`TS2503` 找不到命名空间 `JSX`（settings-card 1 处、stubs/ui-primitives 9 处）。
- GREEN（改后）`typecheck` → RC=0。
- GREEN（改后）`vitest run --maxWorkers=1` → RC=0，18 个测试文件 / 272 个用例全通过（通知触发、声音、语音、设置页断言未改）。
- 扫描（本包 `src` + `tests` + 清单）：`dsh-client-runtime`、`dsh-client-ui-settings-plugins`、`SETTINGS_PLUGIN_ITEM_SLOT`、`settings.plugin.item`、`from '@deepseek-ai/dsh-client-ui-slots'`（根名）、`ClientContext`、`SessionListStateLike`、`ReactDOM.render`、`findDOMNode`、`unmountComponentAtNode`、`react-dom/test-utils`、`defaultProps` 全部零命中；两个含 `JSX.Element` 的文件均带显式 `import type { JSX } from 'react'`。

## 未做 / 边界外

- 共享包的 `SETTINGS_PLUGIN_ITEM_SLOT` 常量与 `docs/projects/internal-contracts/**` 中 `slot-contract.ts` 的记述仍在（分别属任务 5.2 与文档同步面），本任务未触碰。
- 未跑 `pnpm install` / `check:pkg`（会改锁文件），未改其它包、未改 `tasks.md`、未建提交。
