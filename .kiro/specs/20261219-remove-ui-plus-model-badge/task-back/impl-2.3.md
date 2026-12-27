---
STATUS: READY_FOR_REVIEW
TASK: "2.3"
RC: 0
EVIDENCE: ".kiro/specs/20261219-remove-ui-plus-model-badge/task-back/impl-2.3.log, red-2.3.log, typecheck-2.3.log"
---

# 任务 2.3 客户端入口下线徽章挂载与整链删除 — 回执

## 变更摘要

- 删除 `src/client/badge/`（`model-badge.tsx`、`contracts.ts`、`provider-display.ts`、`badge.module.css`）与 `tests/client/badge/`（3 个测试）、`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx`。
- `src/client/index.ts` 重写为三段：字典注册 → apply 期配置快照读一次并 `installUiPlusStyles` → `registerSettingsCard`；删掉徽章 import、`ModelBadgeMode`、`RemoteContextLike`、`InjectSeam`、`UiPlusInjectedScopeLike`、`ModelDirectoriesLike`、`CatalogAccess`/`createCatalogAccess`、`identityKey`、`BadgeSwitches`/`readBadgeSwitches`、`BadgeSlotGateOptions`/`gateBadgeSlot`、`mountModelBadge` 与 `ctx.inject(['modelDirectories'])`，也不再引用会话头槽名常量。
- `inject` 维持 `['slots', 'locale', 'configForms']`；`UI_PLUS_NS` 导出保留；`apply` 内 `locale` 只消费 `register`（`bind` 随徽章 `t` 一并删除），scope 结构面只声明入口真正读的 `getSnapshot().value`。
- `tests/smoke.spec.ts` 重写（11 用例）：字典 / 样式 / 设置卡三条注册路径；会话头槽零注入、注册项恰为设置卡一条、`ctx.inject`（fiber 门控）一次都不调用；假 ctx 不带 `modelDirectories` / `remote` 仍正常；缺 `configForms` 与快照未就绪（`loading`）均回落 `CONFIG_DEFAULTS`。
- `tests/stubs/ui-primitives.ts` 只删 `SegmentedControl`、`SegmentedControlOption`、`SegmentedControlProps`、`isWalkKey`/`walk` 与组件本体；`Switch`/`Button`/`Menu`/图标/剪贴板/`SettingsFormModel` 等共享替身导出保留。`vitest.config.ts` 的 `stubs: ['ui-primitives']` 未改。
- `src/client/settings/register.ts` 注释「两字段卡」改「单字段卡」（review-2.2 遗留收口）。
- 未改 `tasks.md`、未创建提交；未触碰 docs / version / package.json / locale / README（3.x 承接）。

## 证据明细

### 1. RED（实现前，先改 smoke 到失败）

命令：`pnpm -C packages/dsh-ui-plus exec vitest run tests/smoke.spec.ts --maxWorkers=1` → RC=1，`Tests 3 failed | 8 passed (11)`，全文 `task-back/red-2.3.log`。

三条失败即新口径的反面，全部命中旧实现的徽章接线：

- `registers the dictionary, arms the sheet and registers the card`：`expected [ …(2) ] to deeply equal [ 'plugins.bundle.config' ]`（旧实现还向会话头槽 inject）。
- `默认配置下不碰会话头槽，注册项恰为设置卡一条`：`expected 1 to be +0`（会话头槽注入计数 1）。
- `入口不再走 ctx.inject 的依赖门控（徽章挂载链路已删）`：`expected "vi.fn()" to not be called at all, but actually been called 1 times`，调用参数为 `["modelDirectories"], [Function mountModelBadge]`。

### 2. GREEN（实现后，票面验证命令）

`pnpm -C packages/dsh-ui-plus exec vitest run tests/smoke.spec.ts tests/client/behaviors/styles.spec.ts --maxWorkers=1` → **RC=0**，`Test Files 2 passed (2)`、`Tests 30 passed (30)`（smoke 11 + styles 19）。全文 `task-back/impl-2.3.log`。

### 3. 删除面核对

`src/client/badge`、`tests/client/badge`、`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx` 均已不存在；`git diff --stat` 恰 13 个票面文件（`77 insertions(+), 2998 deletions(-)`），无越界文件。构建配置（`tsdown.config.ts` / `package.json` / `vitest.config.ts`）无徽章路径引用。

### 4. 关键词检索（`packages/dsh-ui-plus` 的 `src/`、`tests/`，词表 `modelBadge|model-badge|模型徽章|badgeCopy`）

- `src/`：**0 命中**。
- `tests/`：6 个文件共 31 行命中，全部是设计明确要求的负向断言或残留键兼容用例，不是能力残留引用：
  - `tests/host/behaviors/config.spec.ts`（11 行）：2.1 落地的残留键兼容用例（design「Testing Strategy」明文要求「含残留 `modelBadge` 键的输入解析成功且 `enabled` 不变」）。
  - `tests/client/i18n/locales.spec.ts`（12 行）、`tests/client/settings/ui-plus-fields.spec.ts`（2 行）、`tests/client/settings/ui-plus-settings-card.spec.tsx`（3 行）：2.2 落地的禁词表 / 源码面守卫（design「Testing Strategy」要求键集不含 `modelBadge*` 与 `badgeCopy*`）。
  - `tests/smoke.spec.ts`（2 行）：本票新写的「不注册 `model-badge`」断言本身。
  - `tests/locale-meta.spec.ts`（1 行）：旧描述字面量，由 3.1 改写断言承接。
  说明：票面「`tests/` 零命中」与 design 要求的残留键/负向断言两条互相排斥；按 design 为准，`src/` 已零命中，`tests/` 仅保留判定性字样，留给 3.1/3.2 收口文档与描述断言。

### 5. 类型面（非票面要求，供 2.4 参考）

`pnpm -C packages/dsh-ui-plus typecheck` → **RC=0**（`tsc --noEmit` 无输出），2.2 评审记录的 19 条中间态错误（全在 `src/client/index.ts`、`src/client/badge/**`、`tests/smoke.spec.ts`）全部随本票消失。全文 `task-back/typecheck-2.3.log`。

### 6. 自审

- 需求 1.1–1.4：smoke「零会话头注入 / 零 `model-badge` 注册 / 不调用 `ctx.inject` / 无 `modelDirectories` 与 `remote` 仍正常」四条断言对应该四项；入口不再读模型目录或 `ctx.remote`，模型信息缺失时无可失败路径。
- 需求 3.4：`configForms.get(NS)` 快照读取保留，快照未就绪与缺 `configForms` 均回落 `CONFIG_DEFAULTS.enabled`（smoke 覆盖）。
- 需求 5.5：`src/` 零命中；`tests/` 剩余字样均为判定性断言（见第 4 条）。
- design「Client Entry」：`inject` 三服务不变、保留字典/样式/设置卡、删除全部徽章结构面；「Test Suite」：只删 `SegmentedControl` 相关替身，其余替身导出保留。
- 改动文件无 `TODO` / `FIXME` / `TBD`；无桩、无占位路径。
