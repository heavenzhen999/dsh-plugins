---
STATUS: DONE
TASK: 1.3 模型徽章配置三值化并改造设置卡模型行
RC: 0
EVIDENCE: task-back/impl-1.3.log
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 1.3 模型徽章配置三值化并改造设置卡模型行
- MECHANICAL_RESULTS:
  - Tests: PASS（读 `task-back/impl-1.3.log`：GREEN `RC=0`，`Test Files 14 passed (14)`、`Tests 158 passed (158)`，Start at 18:36:02；最后代码改动的文件 mtime 为 18:35:56，证据产生于其后，无需重跑）
  - TBD/TODO grep: CLEAN（改动文件零命中）
  - Secrets grep: CLEAN（diff 零命中 `sk-*` / `api_key` / `secret` / `password`）
  - Static checks: PASS（`typecheck` RC=0 取自证据；另自跑 `oxlint -c .oxlintrc.json` 覆盖 7 个 ts/tsx 改动文件 → `Found 0 warnings and 0 errors`，RC=0；`oxfmt --check` 8 文件 RC=0 取自证据）
  - Boundary: WITHIN（8 文件全部落在 `BadgeSwitches` / `SettingsCard` 与票面点名的值面、schema 面）
  - Boundary audit: CLEAN（无下游行为被提前拉入；入口 per-session 判定与徽章渲染未被触碰）
  - RED phase: VERIFIED（`RC=1`，3 文件 21 条失败，失败项直接对应新键 / 三选一控件）
- FINDINGS:
  1. [FYI] `src/client/index.ts:216` 门控由 `switches.showModelBadge` 改为 `switches.modelBadge !== 'never'`：属改名后**编译必需**的同步，且与 `design.md:124`（index.ts「三值门控」职责）、`design.md:141`（`BadgeSwitches` 收敛为 `{ enabled, modelBadge }`）逐字一致；未提前实现 4.1 的 per-session 判定与目录注入，故不判越界。
  2. [Suggestion] `tests/smoke.spec.ts:204,209,238,246,257,268` 的入口门控用例仍引用旧需求编号（「需求 5.1–5.4 / 5.6」「需求 5.3 / 5.4 / 5.6」），而 requirements 已修订为 3.x / 6.x。这些用例归 `BadgeSlotGate`（4.1）重写，编号刷新应在 4.1 一次做完；本票只替换了夹具字面量，未放宽断言，故不阻塞。
  3. [Suggestion] 文档面仍残留旧布尔键：`packages/dsh-ui-plus/README.md:88,102`、`docs/limits/ui-plus.md:23`。`docs/limits` 已被 5.1 票面点名改写，但 5.1 的「可观察完成」只判 `0\.4\.0` 零命中，未判旧键零命中——5.1 需把 README 配置表纳入判据（见 REMEDIATION 第 3 条）。
- REMEDIATION: 无（本票放行）。以下 3 条为后续票的整改要求，非 1.3 的返工项：
  1. 4.1 重写入口用例时，同步把 `tests/smoke.spec.ts:204–268` 的需求编号刷到 3.1 / 3.4 / 3.6（按修订后 requirements 逐条对号），不得沿用 5.x。
  2. 4.1 实现清单中「不显示时不注册」已被本票的 `modelBadge !== 'never'` 覆盖，4.1 只做目录注入、`mainOnly` 的 per-session 判定与「三种显示方式」用例扩写，不要重复改门控表达式。
  3. 5.1 的可观察完成追加判据：`grep -rn 'showModelBadge' packages/dsh-ui-plus/README.md docs/limits/ui-plus.md` 零命中，把包 README 的配置表（`:88` 表行与 `:102` 片段）显式写进票面改写范围。
- SUMMARY: 三值键在值面 / schema 面 / 卡面三处咬合，默认值取 `CONFIG_DEFAULTS.modelBadge`，session id 面零改动，卡内三行与顺序不变，证据新鲜且净增 4 条真行为用例——放行，仅余两处文档/编号漂移待 4.1 与 5.1 收口。

## 变更摘要

- 结论：`APPROVED`。本票的四处（值面、schema 面、卡面、门控值面）咬合，无性能/契约/越界问题。
- 值面 `src/shared/config.ts`：新增 `ModelBadgeMode`；`ConfigValues` / `CONFIG_DEFAULTS` / `Config` 的 `showModelBadge: boolean` → `modelBadge: ModelBadgeMode`，默认值只写在 `CONFIG_DEFAULTS`（`'always'`），接口引用 `Volatile<ModelBadgeMode>`。
- schema 面 `src/behaviors/config.ts`：`z.union([z.const('always'), z.const('mainOnly'), z.const('never')]).default(CONFIG_DEFAULTS.modelBadge).volatile()`，与 `design.md:140` 逐字一致；无裸默认字面量。
- 卡面：模型行换 `SegmentedControl`（`MODE_OPTIONS` 三段文案取自 `KEY.modelBadgeOption*`，`onChange` 直写 `commit('modelBadge', next)`，保留该行 `desc`），`SWITCH_FIELDS` 只剩 session id 行与总开关行 → 卡内仍三行、顺序 `modelBadge → showSessionIdBadge → enabled`。
- 门控值面 `src/client/index.ts`：`BadgeSwitches` 收敛为 `{ enabled, modelBadge, showSessionIdBadge }`，缺省落回 `CONFIG_DEFAULTS.modelBadge`，槽门控 `enabled && modelBadge !== 'never'`；`showSessionIdBadge` 及其注册项原样保留（4.2 承接）。
- 用例：154 → 158（净增 4，无删除、无 skip/only），`config.spec` 10→13、卡用例 16→17、`smoke.spec` 19→19（仅字面量替换，断言未放宽）。

## 证据明细

### 机械检查（本评审实测与取值）

- 改动面（`git status --porcelain -uall`）：8 个代码/测试文件 + `task-back/impl-1.3.md`；`tasks.md` 未改（`git diff --stat -- .kiro/specs` 只列 `impl-1.3.md`）。
- 证据新鲜度：`impl-1.3.log` mtime 18:36:16；GREEN 段 `Start at 18:36:02`；最晚代码改动 `ui-plus-settings-card.tsx` mtime 18:35:56（`oxfmt` 回写已在 GREEN 之前完成）。判据成立，未重跑全量。
- 净增用例核对：`git show HEAD:...spec` 的 `it(` 计数 config.spec 10 → 13（+3，默认值拆两条、非法值拆三条）、卡用例 16 → 17（+1，三选一逐段往返）、`smoke.spec` 19 → 19。合计 +4 = 158 − 154。
- 占位标记 / 密钥：改动文件零命中。
- 旧键残留（源码面）：`grep -rn 'showModelBadge' packages/dsh-ui-plus/src` 只剩 i18n 的**文案键前缀** `settings.showModelBadge.label|description`（键名沿用，属文案命名，非配置键）；`lib/**` 为构建产物。

### 判据逐条

1. 边界越界嫌疑（`src/client/index.ts`、`tests/smoke.spec.ts`）——逐行核对后判 WITHIN：
   - `index.ts` 只改三处：类型别名 `BadgeSwitches.showModelBadge: boolean` → `modelBadge: ModelBadgeMode`；`readBadgeSwitches` 的缺省表达式；槽门控的 `isEnabled`。三处都是「旧布尔键在入口被引用，改名必须同步」的直接产物，不改则 `tsc` 必红（`showModelBadge` 在值面已不存在）。门控取值 `!== 'never'` 是布尔 `true` 的唯一可译形态（`mainOnly` 仍须挂载），且 `design.md:124` / `:141` 已把「三值门控」与 `BadgeSwitches` 的收敛写进入口职责。未触碰 `modelDirectories` 注入（4.1）、未触碰 `index.ts` 的 session id 注册项（4.2）、未做 per-session `mainOnly` 判定（3.2 / 4.1）。
   - `tests/smoke.spec.ts`：只做夹具字面量替换（`showModelBadge: false` → `modelBadge: 'never'`、`true` → `'always'`）与一条用例标题改名；断言、组合与「非默认组合」注释全部保留，`it` 数 19 → 19。
2. session id 面零改动——`src/shared/config.ts` 保留 `showSessionIdBadge: boolean` 与默认 `true`；`BadgeSwitches` 保留该键；卡内该行仍在（`SWITCH_FIELDS[0]`）；`src/client/i18n/index.ts` 整文件未改（`sessionIdBadgeLabel` / `sessionIdBadgeDescription` 原样）；`index.ts` 的 session id 槽注册项原样。
3. 卡内三行且顺序不变——渲染次序为 `<SettingRow>`(模型行，`first`) → `SWITCH_FIELDS`(session id → enabled，末行 `last`)；用例 `卡体首行带 data-first…`（`:231` 起）追加了「首行含 `[role=tablist]`、次行 `aria-label === SESSION_ID_BADGE_LABEL`、末行 `=== ENABLED_LABEL`」三断言，直接钉住身份与顺序。
4. 默认值引用值面常量——schema 用 `.default(CONFIG_DEFAULTS.modelBadge)`，client 门控用 `value?.modelBadge ?? CONFIG_DEFAULTS.modelBadge`，卡面 `initialDraft` 交 `CONFIG_DEFAULTS`；`'always'` 字面量只出现在值面常量、`ModelBadgeMode` 类型、schema 的 `z.const` 取值集合（design 逐字写法）与卡内选项表（选项值本就须字面量）。非法值有真用例：`'yes' / 'main-only' / 'toggle' / ''` 与布尔 `true/false` 各自 `toThrow`。
5. 既有 154 条不减少不放宽——总数 158、无删除、无 `skip/only`；被改写的 4 条基线断言均一一对应换成等价或更强的断言（默认全 true → 默认拆三键；两枚开关 false 往返 → 徽章三值往返 + 布尔两键 false 往返；单条非法值 → 三组非法值）。`smoke.spec` 的「非默认组合」用例（`modelBadge: 'never'` + sid 开 → 重开后只剩 sid）对「取值不清零」仍有区分力。
6. 运行时敏感静态检查（skill §6）——`SegmentedControl` 是真实导出：`packages/dsh-ui-plus/node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/types/index.d.ts:20` 导出，`SegmentedControl.d.ts` 的 props 面（`id` / `value` / `options` / `onChange` / `label` / `disabled` / `className`）与卡内用法逐项吻合，无「type-only import 当值用」或未解析符号；`oxlint` 0 warning 0 error。
7. 验收标准覆盖（3.1 / 3.5 / 5.1 / 5.2 / 5.4）——3.1 三值键 + 三选一三段文案；3.5 `CONFIG_DEFAULTS.modelBadge = 'always'` 与卡内默认选中（`aria-selected = ['true','false','false']`）各一条；5.1 行 label + 行 desc（`modelBadgeDescription`）；5.2 `setCalls` 逐段断言 `{ field: 'modelBadge', value }` 三取值往返；5.4 三行身份/顺序用例。
8. 未做而应留给后续票的（已核，未提前实现）：`mainOnly` 的 `row.parentId` 判定、目录订阅与兜底接线、session id 下线的删除——分别属 3.2 / 4.1 / 4.2。

### 非阻塞发现明细

- 发现 2（编号漂移）：`tests/smoke.spec.ts:204`、`:209`、`:238`、`:246`、`:257`、`:268` 仍写「需求 5.x」。这些用例的断言对象是入口槽注册，属 `BadgeSlotGate`，由 4.1 重写时统一刷新；本票不宜顺手改，改了会与 4.1 的改动面交叠。
- 发现 3（文档漂移）：`packages/dsh-ui-plus/README.md:88`（配置表 `showModelBadge | boolean | true`）、`:102`（配置片段）、`docs/limits/ui-plus.md:23`（「两枚徽章各一个布尔开关」）。5.1 票面只点名「限制文档配置面口径」与「README 本包描述」，其可观察完成只判 `0\.4\.0` 零命中，未判旧键零命中；若不补判据，README 配置表可能漏改。整改见 REMEDIATION 第 3 条。
