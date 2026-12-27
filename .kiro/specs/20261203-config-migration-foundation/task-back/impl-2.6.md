# impl-2.6 · open-design 结构与偏差修正

任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 2.6
边界：`packages/dsh-open-design-mcp/**`
依赖：2.5（已 APPROVED）、1.6（共享面取词键 / 深路径 / `writable` 回执）

## 1. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求） | 实现位 | 用例（全绿） |
| --- | --- | --- |
| 三段顺序固定为参数、验证、状态；段数恰为三段；不加段标题（9.1） | `open-design-mcp-settings-card.tsx` 的 `sections`：三个 `<section data-config-section="parameters\|verify\|status">`，标题只在卡头（段外） | `settings-card.spec.tsx`「恰有三段，顺序固定为参数 → 验证 → 状态」「状态段不在参数段之前（文档顺序判据）」「段内不加段标题」 |
| 测试按钮与状态展示分两行；测试结果只在点过之后出现（9.2） | 验证段 = 测试按钮行（`data-verify-row`）+ `ProbeResult` 兄弟节点；状态段 = `data-status-row`（徽标 + 摘要） | 同上「测试按钮与状态展示分两行」「未点测试时没有结果行」；`probe-result.spec.tsx`「未点测试时没有结果行：点过之后才出现」 |
| 保存只写配置原文，不写启用字段；未编辑启用字段时保存入参不含它（7.2） | 保存的唯一入口是宿主 `SettingsForm` 的底部操作行；字段表交共享注册器造 `SettingsFormModel`，保存只写**编辑过**的字段（`plan()` 只含 staged） | `register.spec.tsx`「只改原文时保存入参只有 rawConfig」「保存后启用字段取值不变」 |
| 启用字段独立成行、带说明，不与保存按钮同排（7.4） | `fields.ts` 的 `ENABLED_FIELD`（`kind: 'boolean'`、`hintKey`）+ 参数段里的独立 `SettingsFieldRow`；保存按钮在宿主表单底部（卡外） | `parameters-section.spec.tsx`「启用字段独立成行、带说明」「两个字段都在参数段内…不与清除同排」 |
| `enabled` / `rawConfig` 进 `FIELDS`，由宿主字段行承载（布尔开关 / 多行文本），标签与说明以 `labelKey` / `hintKey` 登记（2.3、11.1） | `src/client/components/settings/fields.ts` 导出 `RAW_CONFIG_FIELD`（multiline）/ `ENABLED_FIELD`（boolean）/ `FIELDS`；`register.ts` 把 `FIELDS` 交给 `registerBundleConfigPage`；卡按同一份规格渲染两行 `SettingsFieldRow` | `register.spec.tsx`「两个字段进宿主字段体系：页面渲染两行字段与两枚「恢复默认」」；`settings-card.spec.tsx`「两个字段各成一行，各带一枚「恢复默认」，卡内没有自绘字段标签」；`locales.spec.ts` 键分组 |
| 卡内自绘的字段容器、字段标签与控件样式一并删除（2.3） | `open-design-mcp-settings-card.module.css` 删 `.field/.label/.textarea/.switch/.switchInput/.track/.row/.primary/.ghost/.secondary/.panelPrimary/.actions/.toggle/.chevron`；动作按钮改宿主 `Button` | `probe-result-css.spec.ts`「字段与控件类已随字段行化删除（2.6）」14 条；`settings-card.spec.tsx` 断言页面只有 1 个 textarea（共享字段行）、0 个 input、全部 `<label>` 都带 `data-settings-field-label` |
| 测试以编辑区草稿值发起（9.3） | 测试按钮 → `store.runTest(draft)`；`card-api.postTest(body?)` 把草稿原文作为请求体（空草稿保持空体） | `card-model.spec.ts`「POST /test 用调用方给的草稿原文作请求体」「没有草稿时不发请求体」；`settings-card.spec.tsx`「点测试把编辑区当前草稿作为请求体发出去」；`register.spec.tsx`「测试以编辑区草稿发起：请求体等于草稿」 |
| 测试失败只更新结果区、不写配置、不回填状态（9.4、9.8） | `ProbeResult` 读 `model.probe`；`runTest` 只 `publish({ probe, busy })`；不调 `actions.edit` / `commit` / `refreshStatus` | `settings-card.spec.tsx`「测试失败只更新结果区：不写配置、不回填也不替换状态」「状态读数不被测试结果替换」；`register.spec.tsx` 断言 `mutate` 零调用且已保存取值逐字段不变；`card-model.spec.ts` 网络失败支不碰 `status` |
| 保存 / 启用 / 清除之后各重拉一次状态读数（9.8） | 卡：`state.saving` 由真转假 → `refreshStatus()`；启用行 `editEnabled` → `refreshStatus()`；`clear()` 的 `finally` → `refreshStatus()`；挂载处 `useEffect` → `refreshStatus()` | `register.spec.tsx`「保存落定后重拉一次状态读数」（`before+1`）；`parameters-section.spec.tsx`「切换…随后重拉一次状态读数」「清除…重拉一次状态读数」（各 1→2，桩计数） |
| 每项配置带「恢复默认」文字按钮、默认态禁用（4.1） | 共享 `SettingsFieldRow` 的常驻复位按钮；`labels.reset` 取本包字典 `buttonReset`（zh 逐字「恢复默认」） | `settings-card.spec.tsx`「默认态两枚恢复默认都禁用」「取值偏离默认时对应那一枚可点」；`register.spec.tsx` 计数断言 |
| 保存、启用、清除的写盘边界（6.1、7.2） | 字段编辑 / 复位只调 `actions.edit` / `actions.reset`；清除走 `commit`（唯一直接写回）并同时复位草稿 | `parameters-section.spec.tsx` 编辑 / 自动填充 / 复位三条断言 `commit` 零调用、POST 路由为空 |

## 2. RED（先红后绿，失败输出）

先写测试（重写 / 新增 6 个用例文件，含结构性判据与 2.5 承接项），实现未动时：

```
Test Files  5 failed | 15 passed (20)
     Tests  36 failed | 199 passed (235)
RED_RC=1
```

完整日志：`logs/impl-2.6-red.log`。要点：旧卡仍是折叠态 + 自绘字段（`getByLabelText(配置 JSON)` 取不到、`data-config-section` 全无、`registerConfigPage` 不存在），失败集中在
`settings-card.spec.tsx`（12）、`parameters-section.spec.tsx`（13）、`register.spec.tsx`（9）、
`probe-result.spec.tsx`（6，旧卡 props 崩溃）、`parse-preview.spec.tsx`（8，旧卡 props 崩溃）、
`card-model.spec.ts`（1 条 body 断言）、`locales.spec.ts`（1 条键分组）。

## 3. GREEN 读数

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-open-design-mcp test` | **RC=0，20 files / 248 tests 全绿**（`logs/impl-2.6-green.log`） |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | **RC=0**（`logs/impl-2.6-typecheck.log`） |
| `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-open-design-mcp` | **RC=0**（0 problem） |
| `pnpm exec oxfmt packages/dsh-open-design-mcp` | 已格式化（56 files） |
| 变异自证（disposer 接线） | 把 `index.ts` 的 `ctx.effect(() => disposePage, …)` 换成 `ctx.effect(() => NOOP, …)` → `client-index.spec.ts` **1 failed / 6 passed**（红的恰是「disposer 真卸条目」）；复原后全绿 |

用例总数 235 → 248（重写与增删混合）：新增判据主要是「字段 / 控件类已删除」14 条与 disposer 判别 1 条，折叠态与保存前校验的用例随结构删除。

## 4. 改动文件与 diffstat

**实现（`packages/dsh-open-design-mcp/src`）**

- `client/settings/fields.ts`（新）— `RAW_CONFIG_FIELD` / `ENABLED_FIELD` / `FIELDS`；文字面只有 `labelKey` / `hintKey`，成品文案不进规格。
- `client/settings/register.ts` — 更名 `registerConfigPage` / `ConfigPageDeps`；`FIELDS` 由空表换成两项；座位透传共享页派生的 `{ state, actions, t }` 并补 `commit`。
- `client/settings/open-design-mcp-settings-card.tsx` — 三段结构；两行共享字段行；保存交给宿主表单；测试请求体取草稿；保存 / 启用 / 清除后重拉状态；删除折叠态、自绘字段与自绘保存键。
- `client/settings/open-design-mcp-settings-card.module.css` — 删字段 / 标签 / 控件 / 按钮类（-348 行级），只留布局与解析预览 / 结果区 / 状态徽标。
- `client/settings/card-model.ts` — 容器只留 `status/draft/busy/detect/probe`；`runTest(body?)` 用草稿作请求体；删除 `expanded / expand / collapse / toggleExpanded / actionsOf / parsed`。
- `client/settings/card-api.ts` — `postTest(body?)`：草稿原文作请求体，空草稿保持空体。
- `client/settings/parse-preview.tsx` / `probe-result.tsx` — 仅注释跟随新结构（行为未动）。
- `client/i18n/index.ts` — 新增 `labelEnabled / hintEnabled / buttonReset / fieldInvalid / secretConfigured / secretUnconfigured / secretShow / secretHide`；删去折叠态与保存前校验专用键（`buttonPaste / buttonEnable / buttonCancel / buttonSave / buttonTest / buttonExpand / buttonCollapse / hintPasteShort / parseError*`）；状态段的「展开配置区去改」改为「在配置原文里改好再保存」。
- `client/index.ts` — 换用 `registerConfigPage`；注释改为「该通道只服务清除配置」。
- `README.md` — 配置页描述从「折叠态 / 展开态」改为三段页（3.2 的机制叙述另票收口，不冲突）。

**测试（`packages/dsh-open-design-mcp/tests`）**

- `client/settings/settings-card.spec.tsx`（重写）— 三段结构、两行分离、无结果行、状态五支、字段行计数、测试草稿入参、字典取词。
- `client/settings/parameters-section.spec.tsx`（由 `expanded-config.spec.tsx` 重命名）— 参数段：编辑 / 自动填充 / 解析预览 / 启用字段 / 清除 / 复位；三条重拉计数。
- `client/settings/register.spec.tsx`（重写）— 真实注册点 + 真实共享页 + 宿主表单：字段行化、只写编辑过的字段、保存后启用不变、保存后重拉、测试草稿入参、失败零写入。
- `client/settings/card-model.spec.ts` — 容器面收窄后的快照与 `runTest(body)`。
- `client/settings/parse-preview.spec.tsx` / `probe-result.spec.tsx` — 去掉展开 / 收起步骤，改用新卡 props；集成断言改读三段。
- `client/settings/probe-result-css.spec.ts` — 新增 14 条「字段 / 控件类已删除」源码判据。
- `client/client-index.spec.ts` — fake `inject` 返回真会清条目的注销函数，新增「disposer 真卸条目」判别用例。
- `client/i18n/locales.spec.ts` — 键分组随 2.6 的增删同步。
- `tests/stubs/ui-primitives.ts` — 补 `Button / Switch / SettingsValueField / SettingsSecretField` 四个渲染期真正加载的替身；`SettingsFormModel` 补 `saving` 由真转假的官方语义（卡据此在保存落定后重拉）。

```
20 files changed, 1625 insertions(+), 1548 deletions(-)   # 对 HEAD 的累计值，含 2.5 的未提交改动（同 worktree 前序任务）
?? packages/dsh-open-design-mcp/src/client/components/settings/fields.ts
?? packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx（由 expanded-config 改名）
```

注：`register.ts`、`index.ts`、`client-index.spec.ts`、`register.spec.tsx`、`ui-primitives.ts`、`README.md` 在我开工前已带 2.5 的未提交改动，上面的 stat 是**对 HEAD 的累计值**；本任务的语义增量见本节清单。

## 5. 边界核对

- 只改 `packages/dsh-open-design-mcp/**`：✅（其余 6 个包的 `M` 是并行代理的改动，本任务未碰）。
- 未改 `packages/dsh-plugin-shared/**`：✅（`git status -- packages/dsh-plugin-shared` 的改动来自并行评审的变异测试，非本任务）。共享面缺口按 CONCERNS 上报，不动手。
- 未改 `docs/**`、`scripts/**`、`tasks.md`、`.kiro/**` 既有内容：✅（只在 `.kiro/.../task-back/` 新增本回执、`logs/` 新增日志）。
- 未创建提交：✅。未跑根级 `pnpm test` / `check:all`：✅（只跑本包 test / typecheck / oxlint / oxfmt）。
- 禁留标记：`TBD|TODO|FIXME|HACK|XXX`、`.only|.skip|it.todo|describe.todo|test.todo` 在 `src` + `tests` 均 0 命中。
- 无桩 / 假路径：字段表、宿主表单保存、测试草稿入参、三条重拉、disposer 都是真实实现并被用例守护；替身只补注册期与渲染期真正加载的最小面（`Button / Switch / SettingsValueField / SettingsSecretField` + `saving` 语义）。

## 6. CONCERNS（含 2.5 评审 4 条承接项的逐条结论）

1. **2.5 承接项①（空 `FIELDS` 副作用）— 已闭合。** `register.ts` 传 `FIELDS`（`enabled` + `rawConfig`），宿主表单与底部保存行真正生效：`register.spec.tsx` 用真实注册点 + 真实共享页 + 宿主表单点击「保存」，断言写入计划只含 `rawConfig`、保存后启用值不变。卡内那枚自绘保存按钮**去掉**（依据 design「保存的单一入口是宿主 `SettingsForm` 的底部操作行 … 卡内不出现第二枚保存键，也不出现放弃修改」与「底部保存行由宿主 `SettingsForm` 渲染」）。清除配置保留为卡内**非保存动作**（写回通道 `commit` 只服务它），与 6.1 的「改动先入草稿」不冲突：清除是注销动作，不是字段编辑。
2. **2.5 承接项②（名称漂移）— 已改。** 导出改为 `registerConfigPage` / `ConfigPageDeps`；`src/client/index.ts`、`register.spec.tsx` 调用点同步；包内 `registerSettingsCard` 0 命中。
3. **2.5 承接项③（disposer 无判别力用例）— 已做。** fake `slots.inject` 现在返回会清空条目的注销函数，新增「disposer 真卸条目：fiber 卸载后槽注册记录为空」；变异自证：effect 换成 NOOP 后该用例红（1 failed / 6 passed），复原后绿。
4. **2.5 承接项④（两次 `get(NS)`）— 保持两处。** 保存改走宿主表单后，`index.ts` 的 `get(NS)` 并非只为保存：清除配置仍经 `commit` 直接写回，需要同一 scope。宿主按 entryId 缓存同一只 form（2.5 评审已实测），两处不构成两份真相；若后续清除也改成草稿动作，可只留注册器那一次（不在本票展开）。
5. **折叠态整体删除（判断项）。** design 的 open-design 卡定义为「三段顺序固定、无段标题」，SC-02 是包详情页的配置页；「三段各一处」的可观察完成也要求三段常驻。折叠是聚合 Tab 列表的入口形态，迁到包详情页后没有承载位，故连同 `expanded / expand / collapse / toggleExpanded`、`buttonExpand / buttonCollapse / buttonPaste / buttonTest` 一并删除。旧的折叠态用例（`settings-card.spec.tsx`）与展开步骤（`parse-preview / probe-result`）已就地改写；`probe-result.spec.tsx` 的「折叠/展开共享状态」两条替换为「三段共享状态」断言。若评审认为折叠应保留，需要设计面先给出三段在折叠态里的呈现位，属设计缺口而非实现取舍。
6. **保存前本地校验随宿主单保存取消（行为差异，需规则面知晓）。** 3.5 的「保存前先 `parsePastedConfig`、失败就地报错、零请求」依赖卡自绘保存键；2.6 把保存交给宿主 `SettingsForm` 后，卡无法拦截宿主的 `onSave`（`ConfigCardActions.save` 不被卡消费），`parseError*` 四键与 `CmdModel.parsed` 一并删除。可解析性仍在两处可见：解析预览（合法才出七行）与状态段 `unparsed` 支。若「保存前必须本地校验」仍是硬契约，需要共享面补一个「保存前置钩子」的契约，超出 2.6 边界。
7. **「测试以草稿发起」只到请求入参面。** 按 design 的文件计划，本票只改 `card-api.postTest(body)` 把草稿原文作为 `POST /test` 的请求体；服务端 `routes/test.ts` 仍按已保存配置探测（design 未把该文件列入本票修改面）。需求 9.3 的字面「用草稿值发起测试」若要求服务端也按草稿探测，需另票改路由（把草稿原文与 `parsePastedConfig` 接线），本票不越 design 划定的文件面。
8. **7.3（插件行关闭且启用为真时禁用并就地提示）不在本票 `_Requirements` 内，且当前无信号面。** `ConfigCardProps` 只给宿主的文档可写位（`writable`），没有「插件行开关状态」；4.2 若要断言这一条，需要共享面补一个字段或宿主另注入口。本票未实现，避免自造第二条真相。
9. **状态段渲染色载体仍是卡内自绘徽标 / 状态点**（2.7 的活）：2.6 只搬运段位与结构，`data-tone` 与 CSS 保持原状；2.7 换成宿主 `Tag` / `StateDot` 时删 `.badge / .dot` 即可，结构断言（`[data-tone]`）届时随 2.7 更新。
10. **README 的配置页描述已就地改**（折叠态 → 三段），属 2.5 已在边缘改过的同一段机制叙述；3.2 的「旧 list 子槽 / 聚合 Tab / order 叙述删改」不受影响。

## 7. Status Report

```
STATUS: DONE_WITH_CONCERNS
TASK: 2.6 open-design 结构与偏差修正
TASK_BRIEF: 三段（参数→验证→状态）；测试与状态分两行、结果仅点后出现；保存只写原文、未编辑 enabled 不入参；enabled/rawConfig 进 FIELDS 由宿主字段行承载（labelKey/hintKey、布尔/多行）；删卡内字段容器与控件样式；测试用草稿、失败只写结果区；保存/启用/清除后重拉状态
FILES_CHANGED:
  - packages/dsh-open-design-mcp/src/client/components/settings/fields.ts（新）
  - packages/dsh-open-design-mcp/src/client/components/settings/register.ts
  - packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx
  - packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css
  - packages/dsh-open-design-mcp/src/client/components/settings/card-model.ts
  - packages/dsh-open-design-mcp/src/client/components/settings/card-api.ts
  - packages/dsh-open-design-mcp/src/client/components/settings/parse-preview.tsx
  - packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx
  - packages/dsh-open-design-mcp/src/client/i18n/index.ts
  - packages/dsh-open-design-mcp/src/client/index.ts
  - packages/dsh-open-design-mcp/README.md
  - packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx
  - packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx（改名自 expanded-config.spec.tsx）
  - packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx
  - packages/dsh-open-design-mcp/tests/client/components/settings/card-model.spec.ts
  - packages/dsh-open-design-mcp/tests/client/components/settings/parse-preview.spec.tsx
  - packages/dsh-open-design-mcp/tests/client/components/settings/probe-result.spec.tsx
  - packages/dsh-open-design-mcp/tests/client/components/settings/probe-result-css.spec.ts
  - packages/dsh-open-design-mcp/tests/client/client-index.spec.ts
  - packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts
  - packages/dsh-open-design-mcp/tests/stubs/ui-primitives.ts
REQUIREMENTS_CHECKED: 2.3, 4.1, 7.1, 7.2, 7.4, 9.1, 9.2, 9.3, 9.4, 9.8
DESIGN_CHECKED: Architecture「注册与首屏取数」「编辑、复位与保存」；Components「SettingsFieldRow / config-field-specs / 三包配置卡」；Data Models「字段规格与宿主 model 的对应」「状态档位」；Requirements Traceability 2.3 / 4.1–4.5 / 7.1–7.4 / 9.1–9.8；SC-02 核对要点①–⑤
RED_PHASE_OUTPUT: `pnpm -C packages/dsh-open-design-mcp test` → RC=1，5 failed files / 36 failed tests，15 passed files / 199 passed（235）；完整输出 logs/impl-2.6-red.log
TESTS_RUN:
  - pnpm -C packages/dsh-open-design-mcp test → RC=0，20 files / 248 tests 全绿
  - pnpm -C packages/dsh-open-design-mcp typecheck → RC=0
  - pnpm exec oxlint --deny-warnings packages/dsh-open-design-mcp → RC=0
  - pnpm exec oxfmt packages/dsh-open-design-mcp → 56 files formatted
  - 变异：disposer 接线换 NOOP → client-index.spec 1 failed / 6 passed；复原后绿
CONCERNS:
  - 折叠态整体删除（依 design 三段固定 + SC-02 包详情页定位；旧的折叠/展开用例已改写）
  - 保存前本地校验随宿主单保存取消（parseError* 四键与 CardModel.parsed 删除；解析预览与状态段仍可见不可解析）
  - 「测试以草稿发起」只到请求入参面；服务端仍按已保存配置探测（design 未列 routes/test.ts）
  - 7.3（行关时启用字段禁用 + 就地提示）不在本票 Requirements，且 ConfigCardProps 无行开关信号面
  - 状态段渲染色载体仍为自绘徽标/状态点，归 2.7
  - 2.5 承接项①–④：① 已闭合（宿主保存生效、自绘保存键去掉）② 已改名 ③ disposer 判别用例已补并变异自证 ④ 两次 get(NS) 保持（清除仍需 commit）
EVIDENCE:
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.6-red.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.6-green.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.6-typecheck.log
```
