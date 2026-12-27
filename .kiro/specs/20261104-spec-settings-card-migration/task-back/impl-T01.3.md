---
STATUS: READY_FOR_REVIEW
TASK: 1.3
RC: 2
EVIDENCE: task-back/impl-T01.3.log
---

> **RC**：三包 `tsc --noEmit` 实测 `RC=2`（基线旧契约红仍在），报错条数 4 / 6 / 5 与剥行列号后逐行 diff = 0；
> 按派发口径「无新增」记实测值。C1（tasks.md:122 口径）已由控制器裁决修正，本节保留即记录。

## 变更摘要（含整改轮）

- `dsh-cost-panel/src/shared/config.ts`：`providerRowDefaults` 类型 + `rowDefaults()` 工厂 + `export const CONFIG_DEFAULTS`
  （`satisfies ConfigValues`；三行**每次独立构造**，`progress` / `quota` 逐层新对象，行间不共享嵌套引用）＋新增 `DEFAULT_REFRESH_MS` 导入。
- `dsh-cost-panel/src/behaviors/config.ts`：9 处 `.default(...)` 全指 `CONFIG_DEFAULTS`；`defaultRow()` 由该常量派生并对 `progress` / `quota` 再展开一层；
  `defaultConfig` 的 **`refreshMs` 改为 `CONFIG_DEFAULTS.refreshMs`（F1 已修，对象字面量内零同值字面量残留）**；删随之无用的 4 个 `DEFAULT_*` 与 `DEFAULT_QUOTA_THRESHOLDS` 导入。
- `dsh-open-in-editor/src/shared/config.ts`：新增 `export const CONFIG_DEFAULTS`（四键）＋ `type ConfigPlain = { [K in keyof Config]: Config[K] extends Volatile<infer U> ? U : never }`，
  以 `satisfies ConfigPlain` 收口（C4：类型保护与另两包对齐，不新增导出面、不改 `Config` 必填性）。
- `dsh-open-in-editor/src/behaviors/config.ts`：4 处配置键 `.default(...)` 指 `CONFIG_DEFAULTS`；`customCommandSchema` 的 3 处元素形状默认保留并加注（C2 判为正确取舍）。
- `dsh-session-notification/src/shared/config.ts`：新增 `export const CONFIG_DEFAULTS = {…} satisfies Required<Config>`（C4：可挡漏事件键；`satisfies` 而非注解，避免逐键退化成可空）。
- `dsh-session-notification/src/behaviors/config.ts`：7 处 `.default(...)` 指 `CONFIG_DEFAULTS`；`defaultConfig` 逐键由该常量派生（`volume` + 四行 spread），无第二份字面量。
- 未触碰卡文件 / render prop 面 / 任何 `ConfigValues`·`Stored*` 可选性；改动仍只落 6 个文件，留工作区未提交。

## 证据明细

| 步骤 | 结果 |
| --- | --- |
| 改动后 typecheck（票面形态） | cost-panel **RC=2 · 4 条**；open-in-editor RC=2 · 6 条；session-notification RC=2 · 5 条 |
| 新增判定（剥行列号后 `diff`，含整改后复跑） | 三包 `diff_lines=0`（旧红未消失、新红未冒出） |
| 归点机检 `rg 'export const CONFIG_DEFAULTS'` | 三包 `src/shared/config.ts` 各 1 行（cost-panel:96 / open-in-editor:42 / session-notification:63），`RG_RC=0` |
| F1 机检 `rg 'refreshMs' …/behaviors/config.ts` | `:164 refreshMs: CONFIG_DEFAULTS.refreshMs`（组合入口）＋ `:141 .default(CONFIG_DEFAULTS.refreshMs)`（schema） |
| F1 同类扫描 `rg '300_000' packages/dsh-*/src/behaviors/config.ts` | 零命中（退出码 1）；`defaultConfig` 逐键复查：providers 三键经 `defaultRow()` 派生、`refreshMs` 指常量 |
| 默认值面回归 `tests/behaviors/config.spec.ts` | 36 / 7 / 20 全绿，三包 vitest RC=0（钉键集 / volatile / 有效默认值） |
| 卡渲染面（非本任务面） | `git stash` 掉本任务 6 文件前后同命令：34/30/16 failed → 34/30/16 failed，**零新增**；失败因旧 render prop 面 vs 新壳契约 |
| 格式 / lint | `oxfmt --check` 六文件全通过；`oxlint --deny-warnings` 0 warnings / 0 errors |

**CONCERN / FYI 处置**：C1 由控制器裁决（tasks.md:122 已改，回执保留 `RC: 2`）；C2 属 tasks.md 计数口径（`9 / 7 / 7` 应写作「指向配置键默认值的 `.default(...)`」）→ **不属本任务代码面，留给控制器/tasks.md**；
C3 / C4 已在本任务修（见摘要）；FYI-1（`shared/config.ts → behaviors/quota.ts` 反向边会让 B 批卡 import 时把 `behaviors/quota.ts` 拉进 browser bundle）→ **不属本任务，留给 3.2 与 B 批判裁决**；
FYI-2（提交时勿裹入 1.1 的 tasks.md）→ 提交动作在控制器，本任务未提交。

原始输出：`task-back/impl-T01.3.log`（`.log` 不提交，重跑命令可复现）。
