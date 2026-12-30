---
STATUS: DONE
TASK: 4.3
RC: test=0 typecheck=0（评审独立复跑）; check:all=0（读落盘证据）
EVIDENCE: task-back/impl-4.3.log, task-back/impl-4.3.md
---

# 任务 4.3 评审回执

评审对象：`_Boundary: dsh-open-in-editor tests_`、`_Requirements: 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 4.6, 6.3, 6.7_`、`_UI: SC-1_`。改动集为 22 个 tracked 文件（+72/−77）与 1 个新文件 `src/shared/types/editor-preference.ts`；零暂存、零提交（HEAD 仍为 `e599d60`）。改动可分三层：测试面（6 个 spec）、门禁收口面（`shared/types/config.ts`、`host/behaviors/config.ts`、`settings/fields.ts` + `register.ts`、共享 README 与内部契约文档）、导入改指与格式化面（8 个源文件的 import 改指 + 4 个文件的 `oxfmt` 收口）。

## Review Verdict
- VERDICT: APPROVED
- TASK: 4.3
- MECHANICAL_RESULTS:
  - Tests: PASS（评审独立复跑 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，`Test Files 40 passed (40)` / `Tests 776 passed (776)`；落盘证据新鲜，`impl-4.3.log` 生成于 00:58:40，晚于最后一个 tracked 改动（内部契约 00:56:33）与最后一个源文件改动（`settings/register.ts` 00:52:14））
  - TBD/TODO grep: CLEAN（diff 内 `^\+.*(TBD|TODO|FIXME|HACK|XXX)` 0 命中）
  - Secrets grep: CLEAN（diff 内 key/token/secret/password/BEGIN 0 命中；新增内容只有标识符改名、类型搬迁、默认值取用形式与断言）
  - Static checks: PASS（`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0，仅 `$ tsc --noEmit`；`pnpm check:all` 读 `impl-4.3.log:57-70`：15 项全绿、RC=0，评审未重复全量。运行时敏感面抽查：`editor-preference.ts` 只被 `import type` 引用，`types/index.ts` 为纯类型再导出，无新增运行时依赖）
  - Boundary: 溢出 14 文件（`tests` 之外）：`src/shared/types/{config,index}.ts` + 新增 `types/editor-preference.ts`、`src/shared/config.ts`、`src/host/behaviors/config.ts`、`src/client/components/settings/{fields,register}.ts`、6 个源文件与 3 个 spec 的 import 改指、`docs/projects/internal-contracts/open-in-editor.md`、`packages/dsh-plugin-shared/README.md`。两类来自任务卡外：`fields/register` 与共享 README（回执已披露），其余来自门禁收口与 import 改指（回执「变更摘要」已逐条列出，但「边界核对」节只按 2 处披露，见发现 1）
  - Boundary audit: CLEAN（无新耦合、无隐藏共享所有权：`EditorPreference` 只是**搬家 + 再导出**，消费方仍从 `types/index.ts` 或新文件取同一形状；`R-CONFIG-SETTINGS-REGISTER-FILE` 要求的 `fields: FIELDS` 标识符收口只换名，`settings-card.tsx:25` 仍按 `kind === 'boolean'` 过滤，卡面行数、顺序与文案不变；`docs/projects/internal-contracts/open-in-editor.md` 的 §6 改名同步使文档与代码仍单一事实源；共享 README 只登记两格使用方与两条消费明细，不触碰共享包代码。未把下游语义推入上游，未把本票伪装成集成任务）
  - RED phase: N/A（本票为回归/核对票，无新行为；证据形态为「基线红点 → 复跑转绿」，`impl-4.3.log:6-41` 逐条记录 6 处开工基线 RC=1 与规则原文，非空壳声明）
- FINDINGS:
  1. （FYI，需控制器记录）任务的字面边界是 `dsh-open-in-editor tests_`，实际溢出 14 个非测试文件；回执「已披露的边界外改动（2 处）」只覆盖 `fields.ts`/`register.ts` 与共享 README，其给的回滚方式（「各自单文件 `git checkout --`」）也只覆盖这 2 处。回执的「变更摘要」与「红点收口」两节实际已把类型拆分、`.default` 取用形式、4 文件 `oxfmt`、导入改指与内部契约改名逐条列出，不存在隐瞒；缺的是「边界外清单」这一处计数与回滚口径。建议控制器在置勾时把完整溢出清单作为显式边界例外留档（本回执「机械检查 · Boundary」已列全），不要让后续审计按「2 处」理解。
  2. （Suggestion，不阻断）`CONFIG_DEFAULTS.editorPreferences` 由 `[] as readonly EditorPreference[]` 放宽为 `[] as EditorPreference[]`（`src/shared/config.ts:21`），类型上允许写入共享默认值数组；与 review-4.1 发现 1（共享数组未冻结）叠加成同一风险面。已核当前无变异路径：3 个消费点（`host/behaviors/config.ts:21`、`menu/session-menu-contribution.ts:71`、两个 spec）全为读，`resolveEditorPreferences` 声明不改输入，`settings` 目录无 `.push(`。改写本身必要且与仓内先例一致（`packages/dsh-cost-panel/src/shared/config.ts:58` 同为 `[] as ConfigProviderInstance[]` 配 `.default(CONFIG_DEFAULTS.configProviders)`），且正是 design `design.md:261`「默认值直接引用 `CONFIG_DEFAULTS.editorPreferences`」的口径——原 `[...]` 拷贝反而不合 design。建议在 `shared/config.ts` 补一句「元素可变是 schemastery `.default` 的签名要求，禁止就地变异」的注释，与冻结诉求一并在 5.1 收口。
  3. （FYI）`design.md:125,161` 仍把 `EditorPreference` 记在 `shared/types/config.ts`，实现按 `R-CODE-SHARED-TYPES-CONFIG-FILE`（`scripts/check/r-code/r-code-shared-types-config-file.mjs` 只允许按序两个接口）搬到 `types/editor-preference.ts`。这是被仓级门禁强制的改动，回执已披露，但属对 design 文件结构承诺的偏离；建议收口时补一条偏离记录或就地更正 design，避免 5.x 设计对齐核对把它判成漂移。
  4. （FYI）`ui-design.md` SC-1 核对要点 1 的字段行措辞是旧名（「会话菜单打开方式」「工作区菜单打开行」），而实际稿 `06-open-in-editor.html:158,166` 与实现均为「会话菜单打开入口」「工作区菜单打开入口」。回执「文案实值……与稿一致」成立，偏差在 `ui-design.md` 文本本身（「打开方式」正是需求 1 改掉的旧父项名）。本票按稿核对无误，但这条文本会在 5.1 的 SC-1 复读里继续误导，建议收口时更正该行。
  5. （FYI）任务卡「可观察完成」写「无越界改动」，按字面被本票的门禁收口集否证；实际未越的是它真正指向的那一组（官方插件、宿主源码、包名、locale 展示名、包图标、版本号），已核 `git status` 无 `package.json`/`locale/**`/`icon*`/`CHANGELOG` 改动。建议置勾时按后者记录，并在 5.1 覆盖矩阵里沿用同一口径。
  6. （FYI）本票重跑 `pnpm check:all` 与 5.1「跑一次全量门禁」重复一次全量；回执已自陈「5.1 仍需以自己那次运行为新鲜证据」，属已知成本、非判据问题，不阻断。
  7. （FYI）需求 6.3（与官方 `open-in-app` 共存）的证据写的是「未改官方插件、未新增检测/停用逻辑」，更硬的一条已存在：`tests/cordis-patch.spec.ts:10-11` 断言 patch 不含 `ui-open-in-app` 停用条目与 enabled/disabled 改写。建议 5.1 的需求覆盖矩阵直接引该用例，而非仅凭 diff 缺席。
- REMEDIATION: 无（本票通过）。发现 2 为可选加固；发现 1、3、4、5 属边界与规格文本留档，交控制器在置勾/收口时按上述口径记录，不阻断。
- SUMMARY: 回归证据独立复跑成立（776/776、typecheck RC=0，落盘证据新鲜）、SC-1 八条核对要点逐条有实现落点与组件级断言、六类回归关注面均有可指名的用例，门禁收口改动虽溢出 `tests` 边界但逐项必要且最小、行为中立并已披露；仅需在置勾时把溢出清单与三处规格文本偏差显式留档。

## 证据明细

### 1 机械检查的复跑与新鲜度

- 包测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，40 文件 / 776 例（评审独立跑，晚于最后一个源文件改动 00:52:14）。
- 包类型检查：同命令 `typecheck` → RC=0。
- 全仓门禁：读 `impl-4.3.log:57-70`（`check:all 通过（15 项）`、RC=0）；按「同一验证命令一个 feature 只跑一次全量」不复跑，5.1 需自跑新鲜证据。

### 2 边界外改动逐项判定（必要性 / 最小性）

| 改动 | 依据 | 判定 |
| --- | --- | --- |
| `fields.ts` 改名 `FIELDS`/`BOOLEAN_FIELDS`、`register.ts` 写 `fields: FIELDS` | `R-CONFIG-SETTINGS-REGISTER-FILE` 硬编码两项要求（`fields.ts` 必须导出 `FIELDS`；options `fields` 必须引用 `FIELDS`） | 必要；改名最小，条目集合/顺序未变，`settings-card.tsx:25` 的布尔过滤保持卡面三行 |
| `EditorPreference` 拆到 `types/editor-preference.ts` + 9 处 import 改指 + `types/index.ts` 再导出 | `R-CODE-SHARED-TYPES-CONFIG-FILE` 只允许 `ConfigValues → Config` 两接口 | 必要；纯类型搬家，无运行时面 |
| `.default(CONFIG_DEFAULTS.editorPreferences)`（删 `[...]`）与默认值 `as EditorPreference[]` | `R-HOST-CONFIG-FILE`「`.default(...)` 实参必须直接取用 `CONFIG_DEFAULTS.<路径>`」；design `design.md:261` 同口径 | 必要；行为等价（`.volatile()` 默认值经 schemastery `createVolatile` 派生，不与常量共享实例；`tests/host/behaviors/config.spec.ts:46-49` 断言 `.meta.default` 取自常量） |
| 共享 README 两格使用方 + 两条消费明细 | `R-PKG-SHARED-USAGE` 要求使用方清单同批登记 | 必要；只登记消费事实，未改共享包代码 |
| `docs/projects/internal-contracts/open-in-editor.md` §6 改名 | 跟随 `FIELDS` 改名 | 必要；文档与代码保持单一事实源 |
| `editors-api.ts`、`tests/host/behaviors/index.spec.ts`、`tests/shared/editor-preferences.spec.ts`、`host/behaviors/config.ts` 格式化 | `fmt:check` 4 文件 RC=1 | 必要；纯空白/换行 |

### 3 SC-1 逐条核对（评审独立复核）

1. 顺序：`settings-card.tsx:99-136` 先按 `FIELDS` 键序渲染三行布尔（经 `CARD_FIELDS` 过滤），`:124` 紧随渲染表格，卡返回 fragment、不自渲染卡壳与保存行；用例 `settings-card.spec.tsx:205`。
2. 只列已安装：`editor-preferences-table.tsx:48-51` 以「已安装 id + 当前偏好」走 `resolveEditorPreferences`；行结构 `:99-138`（软件名 + 「显示」开关 + 上移/下移）；用例 `editor-preferences-table.spec.tsx:96`、`:104`（本票新增边界例）。
3. 首末行禁用与隐藏联动：`:118`（`index === 0` 禁用）、`:129`（末行禁用）；隐藏经 `editor-actions.ts` 只取 `resolved.visible`；用例表格 spec `:131`、动作 spec `:243` 一带。
4. 四项恢复默认 + 表格回到名册顺序 + 保存前不写盘：字段行复位由共享 `SettingsFieldRow` + `booleanOnlyFieldRowLabels`（`settings-card.tsx:52`）常驻；表格块 `table.tsx:84`；表格复位 = `stage([])`（`:131-134`），改表格只 `actions.edit(标记字段, 1)`（`:93-97`）；用例 `settings-card.spec.tsx:241`、`:484`、`:413`。
5. 空态与错误态不阻塞其余项：`table.tsx:39-43` 三态文案、`:53` 复位禁用；用例 `settings-card.spec.tsx:362`、`:371`，表格 spec `:229`、`:220`。
6. 加载中与只读：`:40` 加载态不阻塞字段行；只读时行开关/上下移/复位全禁用（`:53`、`:109`、`:118`、`:129`），文案切只读说明（`:86`）；用例 `settings-card.spec.tsx:269`、`:337`，表格 spec `:236`、`:211`。
7. 无新增卡壳/标题/保存按钮：卡体无壳层（`settings-card.tsx:99` 直接 fragment）；表格块用共享 `SettingsResetButton` 与宿主 `Button`/`Switch`；用例 `settings-card.spec.tsx:316`（无徽章）、`:553`（注册形状）。
8. 文案全命中字典：表格与字段行全部经 `t(KEY.*)`，复位取共享 `SHELL_TEXT_ZH.resetDefault`；用例表格 spec `:254`、`settings-card.spec.tsx:291`、`:304`。
   说明：核对要点 1 的字段行旧措辞偏差见发现 4，实现与**稿**一致。

### 4 六类回归关注面的用例落点（抽检通过）

- 四个配置项：`tests/host/behaviors/config.spec.ts:32,38,42,46,51,63,77,94,101`（四键/volatile/默认值/写入形状/非法拒绝/旧键忽略）。
- 三个菜单目标父项与复制行：`editor-actions.spec.ts:195`、`session-menu-contribution.spec.ts:475,504`、`workspace-menu-contribution.spec.ts:320,330`。
- 分隔线规则：`editor-actions.spec.ts:304,344`（构造器去重）、`workspace-menu-contribution.spec.ts:434,448,463,499,508,525`、`session-menu-contribution.spec.ts:439-446,492,508`。
- 设置卡表格显隐与排序：表格 spec 14 例（`:96`–`:254`）、`settings-card.spec.tsx:349,413,433`。
- 探测失败：`settings-card.spec.tsx:371`、表格 spec `:220`。
- 开关独立性：`settings-card.spec.tsx:256`、`config.spec.ts` 四键独立、两个贡献 spec 的开关组合用例。
