---
STATUS: APPROVED
TASK: "2.4"
RC: 0
EVIDENCE: task-back/impl-2.4.log, task-back/red-2.4.log, task-back/review-2.4.md
---

## 变更摘要

独立复核真实工作区（HEAD=`6df559f5`，本票未提交）：`git status` 仅 `M packages/dsh-ui-plus/tests/smoke.spec.ts` 一项，`git diff -- packages/dsh-ui-plus/src` 为 0 行、`git status -- src` 为空——**变异无残留**。独立重跑票面命令：`typecheck` RC=0（无诊断）、`test` RC=0（10 文件 / 105 用例）。自造两处变异独立复现了 RED 声称的失败（`expected true to be false`、`expected [] to deeply equal [ 'plugins.bundle.config' ]`），断言有牙成立，随后 `git checkout` 还原并复跑 smoke 12/12 绿。删除件四项实测 `GONE`；`src/` 旧能力关键词零命中，`tests/` 33 行按 Implementation Notes 收窄口径逐类归入判定性字面量。**结论 APPROVED**。

## 证据明细

### 1. 机械检查

- **Tests**：`pnpm -C packages/dsh-ui-plus typecheck` RC=0；`pnpm -C packages/dsh-ui-plus test` RC=0，`Test Files 10 passed (10)`、`Tests 105 passed (105)`、`Duration 447ms`（独立执行，非抄录回执）。
- **占位标记 / 密钥**：`git diff` 检索 `TBD|TODO|FIXME|HACK|XXX|api[_-]?key|secret|passwd|token` 零命中。
- **静态检查**：`tsc --noEmit` 覆盖 `tests/**/*.ts(x)` 且 RC=0；包内无独立 lint 脚本，diff 抽查无 type-only 当值用、无未解析全局、未新增依赖。
- **Boundary**：改动仅 `tests/smoke.spec.ts`（属票面「测试套件」边界）；未改 `src/`、`locale/`、`package.json`、`tasks.md`、docs；未创建提交。`task-back/*.log`、`impl-2.4.md`、`baseline.sha` 为既定未跟踪产物。
- **Boundary audit**：无跨包改动、无跨边界隐藏依赖；断言全部落在本包入口的可观察面（`<html>` 激活类名、配置槽注销、会话头槽零注册、字典命名空间）。
- **RED phase**：VERIFIED。`red-2.4.log`（20 行）给出两处单行变异的失败输出；我用同两点位自行变异复现出逐字一致的断言消息（`smoke.spec.ts` 单文件 1 failed | 11 passed），还原后 12/12 绿。

### 2. 断言有效性（review-2.3 F2 的补强）

- 假 ctx 的 `slots.inject` 由 `return () => {}` 改为记录 `unregistered.push(slot)`（第 87–93 行），使「卸载是否真的调用注销函数」可观察，而非只数 disposer。
- 新用例（`smoke.spec.ts:216` 起）：`apply` 后 `disposers` 恰 3 条（字典 / 样式 / 设置卡，与 `index.ts:46/57/60` 三段逐一对应）→ 逐个执行 → 断言 `<html>` 撤回 `ARMED_CLASS`、`unregistered` 恰为 `[PLUGINS_BUNDLE_CONFIG_SLOT]`、`headerSlotHits(injected)=0` 且 `headerSlotHits(unregistered)=0`、注册项仍无退役 id。
- 与 design 对齐：`design.md:168` 追溯表要求「smoke 生命周期与卸载用例」、`design.md:264` 不变量「卸载时不残留监听或订阅」；需求 1.3 明确含「插件卸载」分支——本条正是该分支的首个显式用例。
- 独立性验证：变异 A（`styles.ts` 卸载 disposer 置空）→ 类名断言失败；变异 B（`register.ts` 不返回上游注销函数）→ `unregistered` 断言失败。两处均由本用例单独抓住，仍未破坏其余 11 条。

### 3. 删除与关键词口径

- `src/client/badge/`、`tests/client/badge/`、`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx`：`[ -e ]` 四项实测 `GONE`。
- `src/` 检索 `modelBadge|model-badge|模型徽章|ModelBadge|显示模型徽章|badgeCopy|model badge|SegmentedControl|model-catalog|client/badge` → **0 行**。
- `tests/` → **33 行**，分布与回执一致：`host/behaviors/config.spec.ts` 11（需求 3.2 残键兼容）、`client/i18n/locales.spec.ts` 13 + `client/settings/ui-plus-fields.spec.ts` 2 + `ui-plus-settings-card.spec.tsx` 3（禁词/键集守卫）、`smoke.spec.ts` 2（文件头注释与 `RETIRED_REGISTRATION_IDS = ['model-badge']` 反断言）、`locale-meta.spec.ts` 2（旧描述快照，3.1 改写面）。按 `tasks.md:115` Implementation Notes 口径，均属判定性字面量，不构成能力残留引用。

### 4. 发现

1. **Important（spec 面，控制器裁决，不驳回本票）**：`tasks.md:47` 字面「包内 `src/`、`tests/` 旧能力关键词零命中」与同一 spec 的残键兼容（需求 3.2）、禁词守卫（需求 2.2/3.1）用例互斥，字面不可满足。本票按 `tasks.md:115` 的收窄口径判定为合规；建议在 spec 链路把 2.4/3.2 子判据改写为「能力残留引用、排除判定性断言与残键用例」，与 review-2.3 F1 同一事项。
2. **Suggestion**：新用例末段注释「共享注册表里的同包条目已被清掉（不残留旧卡）」略超断言实际证明力——`injected` 变长只证明二次注入发生，假 ctx 的 `registered` 并不因注销而回滚；可改注释口径，或对 `registerBundleConfigPage` 的注销补一条可观察回滚断言。
3. **FYI**：review-2.3 第 3 条建议（`smoke.spec.ts` 既有用例以 `.toBe(CONFIG_DEFAULTS.enabled)` 断言 `ARMED_CLASS`，新用例已改用字面 `true`）仍未处理，属既有用例口径，不阻塞本票。
4. **交接 3.1**：`tests/locale-meta.spec.ts:30,38` 以旧插件描述为期望值，3.1 改 `locale/*.json` 与 `package.json` description 时须同批改写，否则包测试转红。

## 机械检查结论表

| 项 | 结果 |
| --- | --- |
| Tests | PASS（typecheck RC=0；test RC=0，10 文件 / 105 用例） |
| TBD/TODO grep | CLEAN |
| Secrets grep | CLEAN |
| Static checks | PASS |
| Boundary | WITHIN（仅 `tests/smoke.spec.ts`） |
| Boundary audit | CLEAN |
| RED phase | VERIFIED（独立复现两处变异失败） |
