---
STATUS: APPROVED
TASK: "2.3"
RC: 0
EVIDENCE: task-back/impl-2.3.log, task-back/review-2.3.md
---

## 变更摘要

独立复核真实工作区改动（`git diff HEAD`，HEAD=`6d50db1a`；本票改动尚未提交，与回执「未创建提交」一致）。票面验证命令 RC=0、30 通过；包全量 10 文件 / 104 用例 RC=0；包级 typecheck RC=0。改动恰 13 个票面文件，无越界。`src/` 旧能力关键词零命中，`tests/` 余 31 行均为判定性字样。**结论 APPROVED**：实现与 design 一致、删除完整、smoke 覆盖四项判据；票面「tests/ 零命中」子判据与同一票「smoke 断言不注册 model-badge」及 design 的残留键/禁词用例互斥，属 spec 文本缺陷（见 F1），需控制器走 spec 链路改写判据口径，非本票实现缺口。

## 证据明细

### 1. 机械检查

- **Tests**：`pnpm -C packages/dsh-ui-plus exec vitest run tests/smoke.spec.ts tests/client/behaviors/styles.spec.ts --maxWorkers=1` → RC=0，`Test Files 2 passed (2)`、`Tests 30 passed (30)`（独立跑，非回执抄录）。另跑包全量 `vitest run --maxWorkers=1` → RC=0，`Test Files 10 passed (10)`、`Tests 104 passed (104)`，说明删替身导出未破坏其它套件。
- **静态检查**：`pnpm -C packages/dsh-ui-plus typecheck`（`tsc --noEmit`，`tsconfig.json` include 覆盖 `tests/**/*.ts(x)`）→ RC=0。包内无独立 lint 脚本，按 diff 抽查运行时敏感模式：`ClientContext` 为 type-only 且仅用于类型位、`CONFIG_DEFAULTS`/`registerPluginLocale` 为值导入、无未解析全局、无 type-only 当值用。
- **占位标记**：改动文件 `TBD|TODO|FIXME|HACK|XXX` 零命中。
- **密钥**：diff `api_key|apikey|secret|passwd` 零命中。
- **Boundary**：`git diff HEAD --name-status` 恰 13 项，与票面清单逐项一致（4 源文件删除 + 3 测试删除 + 2 替身删除 + `index.ts`、`register.ts`、`smoke.spec.ts`、`ui-primitives.ts` 修改），无越界；`test-back/{baseline.sha,impl-2.3.md}` 为未跟踪产物，`*.log` 保持未跟踪（符合回执落盘约定）。
- **RED 证据**：`task-back/red-2.3.log` 非空且与验收项对应——旧实现下 3 条失败：`injected` 多出 `conversation.session.header.actions`、会话头槽计数 1≠0、`ctx.inject` 被以 `["modelDirectories"], [mountModelBadge]` 调用一次。即新判据的反面。

### 2. 删除完整性

- `src/client/badge/`（4 文件）、`tests/client/badge/`（3 文件）、`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx` 实测均不存在。
- 已退役结构面 `CatalogAccess|createCatalogAccess|identityKey|BadgeSwitches|readBadgeSwitches|BadgeSlotGateOptions|gateBadgeSlot|mountModelBadge|ModelDirectoriesLike|RemoteContextLike|InjectSeam|UiPlusInjectedScopeLike|modelDirectories` 在 `src/`、`tests/` 零命中；`src/` 也不再引用 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT`。
- 无残留接线：包内 `.ts/.tsx/.json/.mjs` 不含 `client/badge`、`model-catalog`、`segmented-control` 路径引用；`scripts/**` 亦不引用徽章文件（规则面无连带改动压力）。

### 3. 入口与 smoke 断言核对

- `src/client/index.ts:18`：`inject = ['slots', 'locale', 'configForms']`，与 design「inject 保持不变」逐字一致。
- 入口现有段落：字典 `ctx.effect` → `configForms?.get(NS)` 快照读一次 `?? CONFIG_DEFAULTS` → `installUiPlusStyles` → `registerSettingsCard`；无 `ctx.inject`、无 `ctx.remote`、无会话头槽注册。
- smoke 覆盖回执所列四项：不注入会话头槽（`headerSlotHits===0` 且 `injected` 恰为 `[PLUGINS_BUNDLE_CONFIG_SLOT]`）、不注册 `model-badge`（`registered.map(meta.id)` 恰为 `[undefined]`，并叠加退役 id 过滤断言）、缺 `configForms` 回落 `CONFIG_DEFAULTS.enabled`、快照 `loading` 回落、假 ctx 无 `modelDirectories`/`remote` 仍正常、`fiberInject` 一次都未调用。
- 测试有效性：删/破坏入口任一段（不注册字典、不挂样式、不注册卡）都会使对应断言失败；RED 证据已实证「旧实现的会话头接线」会被这组断言抓住。

### 4. 发现

1. **Important（spec 面，需控制器裁决，不构成本票驳回）**：票面 `tasks.md:40`「`src/` 与 `tests/` 检索零命中」与同一票 `tasks.md:39`「smoke 断言不注册 `model-badge`」、`design.md:414/416`「残留 `modelBadge` 键解析用例」「键集不含 `modelBadge*`/`badgeCopy*` 守卫」互斥——满足 design 的测试必然写出这些字面量。实测 `tests/` 31 行：`host/behaviors/config.spec.ts` 11（2.1 残留键兼容）、`client/i18n/locales.spec.ts` 12 + `client/settings/ui-plus-fields.spec.ts` 2 + `ui-plus-settings-card.spec.tsx` 3（2.2 禁词/键集守卫）、`smoke.spec.ts` 2（本票反断言，含注释）、`locale-meta.spec.ts` 1（旧描述字面量，由 3.1 改写断言承接）。按 requirements 5.5「不存在对模型徽章能力与 `modelBadge` 配置的残留引用」与 design Testing Strategy 口径，这些是判定性字样而非能力残留（`src/` 已零命中），本票可接受；但该子判据在当前 spec 文本下不可满足，且 `tasks.md:47`（2.4「包内 `tests/` 零命中」）与 `tasks.md:69`（3.2 全仓检索，排除清单未含 `packages/dsh-ui-plus/tests`）会按字面必然判红。需在 spec 链路（`kiro-spec-tasks` 修订）把判据改写为「能力残留引用、排除判定性断言与残键用例」，或在收口时明确该口径；不应由实现者删守卫或改 `tasks.md` 来迎合。
2. **Suggestion**：需求 1.3 的「插件卸载」分支在 smoke 无显式用例（`createFakeContext` 收集 `disposers` 但从未调用），而 `design.md:168` 追溯表写「生命周期与卸载用例」。因入口对会话头槽零注册，卸载路径无对象可观察，语义上已被「零注册」不变量覆盖；若要求字面对齐，可在 2.4 前补一条 dispose 后无残留的用例。
3. **Suggestion**：`tests/smoke.spec.ts:179/235` 用 `.toBe(CONFIG_DEFAULTS.enabled)` 断言 `ARMED_CLASS`，断言目标与被测默认值同源——默认值真翻转为 `false` 时该断言会随之翻转而失去守护力。建议写死 `true` 并单独断言 `CONFIG_DEFAULTS.enabled` 本身。

### 5. 边界审计

无隐藏耦合：入口不再触达模型目录/`ctx.remote`/会话头槽；`tests/stubs/ui-primitives.ts` 只删 `SegmentedControl` 相关（3 个导出 + `isWalkKey`/`walk` + 组件本体），其余 30 个替身导出保留，`vitest.config.ts` 的 `stubs: ['ui-primitives']` 未改；无跨包源码改动，未把下游行为推入上游边界。本票未新增依赖、未改文档/版本/locale（3.x 承接）。
