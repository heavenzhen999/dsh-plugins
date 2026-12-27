---
STATUS: READY_FOR_REVIEW
TASK: "2.4"
RC: 0
EVIDENCE: ".kiro/specs/20261219-remove-ui-plus-model-badge/task-back/impl-2.4.log, red-2.4.log, impl-2.4.md"
---

# 任务 2.4 集成：包级类型检查与全量测试收口 — 回执

## 变更摘要

- 唯一改动文件 `packages/dsh-ui-plus/tests/smoke.spec.ts`（review-2.3 F2 的卸载断言补强）：假 ctx 的 `slots.inject` 记录注销轨迹（`unregistered`），并新增 1 条用例（本文件 11 → 12，全包 104 → 105）。
- 新用例「卸载（跑完 effect disposer）后不残留会话头槽注册、样式与设置卡」：`apply` 后恰 3 个 effect disposer；逐个执行后断言 `<html>` 激活类名撤回、配置槽注销函数被调用、注册项仍无退役 id、会话头槽在安装与卸载两头均零注册；随后同一 ctx 可重新注册（证明共享注册表未留旧卡）。
- 未改任何产品源码、配置、locale、docs、README、版本号与 `tasks.md`；未创建提交。
- 集成验证：`pnpm -C packages/dsh-ui-plus typecheck` RC=0；`pnpm -C packages/dsh-ui-plus test` RC=0（10 文件 / 105 用例）。
- 删除件齐全：`src/client/badge/`、`tests/client/badge/`、`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx` 均不存在。
- 关键词核对（按 Implementation Notes 口径）：`src/` 零命中；`tests/` 33 行全部为判定性字面量（残键兼容 11、禁词/键集守卫 18、smoke 反断言 2、`locale-meta` 旧描述快照 2，后者由 3.1 改写）。
- 交接给 3.x：`tests/locale-meta.spec.ts:30,38` 仍以旧插件描述（含「在会话头显示模型徽章」「两行设置卡」）为期望值，属需求 4.1 的改写面，不在本票边界内。

## 证据明细

### 1. RED（先让新断言有牙，再确认实现满足）

本票为集成收口 + 测试补强，新用例在既有实现上直接为绿，故 RED 以变异测试取证，证明断言不是摆设（两处变异均只改一行、跑完即还原，`git status -- packages/dsh-ui-plus/src` 为空）：

- 变异 A：`src/client/behaviors/styles.ts` 卸载 disposer 置空 → `Tests 1 failed | 11 passed (12)`，失败点 `AssertionError: expected true to be false`（卸载后 `<html>` 仍带激活类名）。
- 变异 B：`src/client/settings/register.ts` 的注销函数不调用 `registerBundleConfigPage` 返回的 unregister → `Tests 1 failed | 11 passed (12)`，失败点 `AssertionError: expected [] to deeply equal [ 'plugins.bundle.config' ]`（注销未发生）。首次变异脚本漏删 `return` 致使补丁无效（12 通过），修正后取得上述失败输出，两次过程都记在日志里。

全文：`task-back/red-2.4.log`。

### 2. 集成验证（票面命令，输出全文落盘）

| 命令 | RC | 证据 |
| --- | --- | --- |
| `pnpm -C packages/dsh-ui-plus typecheck`（`tsc --noEmit`，`tsconfig.json` include 覆盖 `tests/**/*.ts(x)`） | 0 | `impl-2.4.log` 命令 1 段，无诊断输出 |
| `pnpm -C packages/dsh-ui-plus test`（`vitest run`） | 0 | `impl-2.4.log` 命令 2 段：`Test Files 10 passed (10)`、`Tests 105 passed (105)`、`Duration 446ms` |

日志首行给出生成时间与 HEAD（`6df559f5`），每段命令后紧跟 `RC_1=` / `RC_2=` 实测退出码；本回执 YAML 的 `RC: 0` 与两段一致。未重复跑全量：本次只跑了这 1 次包全量（RED 阶段是单文件 smoke，不占全量额度）。

### 3. 删除完整性

- `src/client/badge/`、`tests/client/badge/`、`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx`：`[ -e ]` 四项实测 `GONE`。
- 包内二次收口核对：`src/client/index.ts` 仍为三段（字典 → 快照读一次并 `installUiPlusStyles` → `registerSettingsCard`），`inject = ['slots', 'locale', 'configForms']` 未变，`smoke` 的零注入 / `fiberInject` 未被调用断言全绿。

### 4. 关键词残留核对（Implementation Notes 口径）

- `src/`：`modelBadge|model-badge|模型徽章|ModelBadge|显示模型徽章|badgeCopy|model badge|SegmentedControl|model-catalog|client/badge` → **0 行**。
- `tests/`：**33 行**，逐条归入允许类：
  - `tests/host/behaviors/config.spec.ts` 11 行 —— 需求 3.2 残留键兼容用例（`modelBadge` 三历史取值与任意非法值解析、不改写原对象）。
  - `tests/client/i18n/locales.spec.ts` 13 行、`tests/client/settings/ui-plus-fields.spec.ts` 2 行、`tests/client/settings/ui-plus-settings-card.spec.tsx` 3 行 —— 禁词与键集守卫（断言这些键/文案已不存在），需求 2.2 / 3.1 的必要字面量。
  - `tests/smoke.spec.ts` 2 行 —— 本文件的反断言与注释（`RETIRED_REGISTRATION_IDS = ['model-badge']`），需求 1.1–1.3 的判定性字样。
  - `tests/locale-meta.spec.ts` 2 行 —— 旧插件描述的期望值快照，属需求 4.1 改写面（见交接）。
  - 结论：无「能力残留引用」，全部为守卫/兼容所必需的字面量。

### 5. 边界审计

- `git status --porcelain` 非日志改动仅 `M packages/dsh-ui-plus/tests/smoke.spec.ts`；`task-back/*.log` 与 `impl-2.4.md` 为既定未跟踪产物。
- 未改 `tasks.md`、docs、版本、`package.json`、`src/`、locale；未新增依赖；未创建提交。
- 改动文件内无 `TBD|TODO|FIXME`；新增用例无 mock 桩、无只跑 happy path 的壳（卸载 + 重注册两条路径都断言）。

### 6. 发现与交接

1. **交接 3.1**：`tests/locale-meta.spec.ts:30,38` 硬编码旧描述（含「在会话头显示模型徽章（点击复制）…两行设置卡」）；3.1 改 `locale/zh.json`、`locale/en.json` 与 `package.json` description 时必须同批改这两处期望值，否则包测试转红。
2. **未落实的既有建议（review-2.3 第 3 条）**：`smoke.spec.ts:183/266`（本票改动前为 179/235）以 `.toBe(CONFIG_DEFAULTS.enabled)` 断言 `ARMED_CLASS`，断言目标与默认值同源；改写成硬编码 `true` 更稳，但超出本票「仅在需要补卸载断言时改 smoke」的边界，留待控制器裁决。
3. **spec 面口径**：`tasks.md` 2.4 的「`tests/` 零命中」子判据与 design 的残键/禁词用例互斥（review-2.3 F1 已记录）；本票按 Implementation Notes 的收窄口径判定，不改任务文本。
