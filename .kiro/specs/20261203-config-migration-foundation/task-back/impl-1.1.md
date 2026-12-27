---
STATUS: READY_FOR_REVIEW
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.log
---

# 1.1 按包配置槽注册器与命名空间映射

## 变更摘要

- `contracts/slot-names.ts` 新增 `PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config'`，头注释常量条数 11 → 12（实测 12 条）；旧子槽常量全部保留、语义未动。
- `client/index.ts` 的官方槽名清单加入新常量（注释 8 → 9，实测该块 9 条），并导出注册入口与相关类型。
- 新增 `behaviors/plugins-config-slot.ts`：`registerBundleConfigPage(ctx, options)` 一次完成「取 `configForms.get(namespace)`、造 `SettingsFormModel`、把卡包装成 `state/actions/t` props、注入 `plugins.bundle.config`」四件事。
- 槽 key 逐字取 `packageName`，取数用 `namespace`（profile 条目 id），映射只在注册入口出现一次；注册项不含 `order` / `priority`。
- 同 ctx 同包重复注册幂等（`WeakMap` 去重）：宿主 keyed 槽对同 key 第二条注册直接抛错，去重由注册器保证。
- 包装组件只按 `page` 视图派生卡状态；摘要分支与不可用态回退按设计归 1.2 承接（本票保证注册面与整页 props 面）。
- 测试新增：槽名钉值与 12 条互异；注册器的映射、幂等、模型构造、包装渲染各一条，共享包导出面一条；`tests/stubs/ui-primitives.ts` 增 `SettingsFormModel` 替身。
- `packages/dsh-plugin-shared/README.md` 导出使用方清单补两条（无消费包，登记为 `—`）。

## 证据明细

- 前置：`pnpm install --frozen-lockfile` RC=0（日志首段）；`task-back/` 已建立。
- RED：`pnpm -C packages/dsh-plugin-shared test --maxWorkers=1` RC=1，**2 个测试文件失败 / 1 条用例失败 / 179 条通过**。失败原因：`Cannot find module '../../../src/client/behaviors/plugins-config-slot.ts'`；`PLUGINS_BUNDLE_CONFIG_SLOT` 断言得到 `undefined`。
- GREEN 测试：同一命令 RC=0，**18 个文件 / 185 条用例全绿**。
- 类型：`pnpm -C packages/dsh-plugin-shared typecheck` RC=0。
- 全量门禁：`pnpm check:all` RC=0，**9/9 项通过**（共享包 test 段 185 passed）。
- 改动文件：
  - `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`
  - `packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`（新）
  - `packages/dsh-plugin-shared/src/client/index.ts`
  - `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`
  - `packages/dsh-plugin-shared/tests/client/behaviors/plugins-config-slot.spec.ts`（新）
  - `packages/dsh-plugin-shared/tests/stubs/ui-primitives.ts`
  - `packages/dsh-plugin-shared/README.md`

### 验收标准与断言逐条对应

| 任务/设计要求 | 测试 | 断言 |
| --- | --- | --- |
| 新槽名常量值正确 | `tests/client/contracts/slot-names.spec.ts` 首条 | `PLUGINS_BUNDLE_CONFIG_SLOT === 'plugins.bundle.config'` |
| 新常量与注册入口可从共享包导出面取到 | `plugins-config-slot.spec.ts`「共享包导出面」 | `client.PLUGINS_BUNDLE_CONFIG_SLOT` 有值、`typeof client.registerBundleConfigPage === 'function'` |
| 两处计数与真值相同 | `slot-names.spec.ts`「12 个槽名两两不同」+ 实测 | 12 个槽名互异且 `size === 12`；`slot-names.ts` 12 条常量、`index.ts` 官方槽名块 9 条（grep 实测） |
| 槽 key 取包名 | `plugins-config-slot.spec.ts`「槽 key 取包名…」 | `meta.name === PLUGINS_BUNDLE_CONFIG_SLOT`、`meta.key === '@heavenzhen999/dsh-cost-panel'` |
| 取数用 profile 条目 id | 同上 | `configForms.get` 只以 `heavenzhen999-dsh-cost-panel` 调用一次 |
| 注册项不带排序字段 | 同上 | `Object.hasOwn(meta, 'order') === false`、`Object.hasOwn(meta, 'priority') === false` |
| 同包重复注册不产生第二条 | `plugins-config-slot.spec.ts`「同包重复注册…」 | 注册两次后条目数 1、取数调用数 1 |
| 注册入口造表单模型 | `plugins-config-slot.spec.ts`「注册时…造表单模型」 | 构造 scope 与取数 scope 同一引用；模型字段为 `['enabled','threshold']`（分组/只读被跳过） |
| 注册入口包装卡组件 | `plugins-config-slot.spec.ts`「注册项包装卡组件…」 | 渲染出 `ready` 状态与 scope 取值；`actions.edit` 后模型 `dirty === true`、草稿文本 `'42'` |
| 旧子槽常量保留 | `slot-names.spec.ts` 原有 11 条钉值用例 | 全部继续通过，常量未改名/未改值 |

### 测试命令

- `pnpm install --frozen-lockfile` → RC=0
- `pnpm -C packages/dsh-plugin-shared test --maxWorkers=1` → RED RC=1，GREEN RC=0
- `pnpm -C packages/dsh-plugin-shared typecheck` → RC=0
- `pnpm check:all` → RC=0（9 项）
- 原始输出全部落盘于 `task-back/impl-1.1.log`
