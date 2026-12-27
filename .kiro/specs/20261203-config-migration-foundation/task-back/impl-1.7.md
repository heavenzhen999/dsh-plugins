# impl-1.7 · 共享面暴露逐字段草稿文本

任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 1.7
边界：`plugin-config-page`、`settings-field-row`、`config-field-specs`（另含注册期的 `plugins-config-slot` 接线）
依赖：1.1–1.4、1.6（均已完成）
需求：4.3、4.4、6.1、8.2

这一票修的是 2.2 评审实测的真实缺陷：卡只拿得到 `state.value`（已保存叶值），受控控件按已保存值渲染，选新值立刻回弹、复位按钮不转可点。宿主 `SettingsFormModel.field()` 早就有 `{ text, overridden, invalid }`，缺的只是共享页把它投影出来。

## 1. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求） | 实现位 | 用例 |
| --- | --- | --- |
| `ConfigCardState` 增加按字段名取草稿态的方法，返回 `text` / `overridden` / `invalid` | `plugin-config-page.tsx`：`ConfigCardState.field(field)`；`ConfigPageProjection.fields`（字段名 → `SettingsFieldState`）；`FormConfigPage` 的 `field: (f) => fieldStates.get(f) ?? EMPTY_FIELD_STATE` | `plugin-config-page.spec.tsx`「编辑后字段草稿文本立即变，`state.value` 仍是已保存叶值」「复位后草稿文本回默认值、复位按钮转禁用，且不写盘」「越界输入该字段 `invalid` 为真，保存被阻塞」「深路径项的草稿态按字段名暴露，`state.value` 仍是摊平后的叶值」 |
| 由**注册期的投影**从 `SettingsFormModel.field` 取值；草稿一变读数就变（靠 `bind` 重建，不加订阅、不轮询） | `configPageModelOf(model, scope, fields)` 的 project 回调里逐字段 `model.field(spec.field)`；`plugins-config-slot.ts` 注册期把 `options.fields` 传进去 | 同第一条（整页用例走真实注册入口 → `bind` 投影 → 卡的 `state.field`）；`config-field-specs.spec`/`plugins-config-slot.spec` 既有「注册期只 bind 一次」不回归 |
| `state.value` 语义不变：仍是**已保存**叶值（深路径按叶值取）；两个面不互相替代，草稿不塞进 `state.value` | 同上（投影只**加** `fields`，`snapshot` 仍是 `scope.getSnapshot()` 的摊平结果） | 「编辑后字段草稿文本立即变，`state.value` 仍是已保存叶值」（编辑后 `state.value` 逐键等于快照、`state.field(f).text` 变）；1.6 的 `projectConfigScope` 三条投影用例保持绿 |
| 字段行分清「草稿文本」与「已保存取值」：控件渲染草稿文本 | `settings-field-row.tsx`：新增可选 `text?: string`；`draft = text ?? draftTextOf(value)`，宿主字段 / 原生 `select` / `Switch` / `textarea` 一律收 `draft` | `settings-field-row.spec.tsx`「控件渲染草稿文本：取的是 `text` 而不是已保存取值」「下拉与开关同样按草稿文本渲染」 |
| 复位按钮启用态按「草稿 vs 默认值」比较（需求 4.3、4.4） | `config-field-specs.ts`：新增 `isDraftAtDefault(spec, text)`（先 `parseDraft` 再比 `defaultValue`；空草稿按清除记＝默认态；越界草稿不是默认态）；`settings-field-row.tsx` 的 `disabled = (text === undefined ? isAtDefault : isDraftAtDefault) \|\| disabled` | `config-field-specs.spec.ts`「isDraftAtDefault · 复位按钮的草稿判据」四条；`settings-field-row.spec.tsx`「复位启用态按草稿与默认值比较：已保存偏离但草稿回到默认时禁用」「已保存是默认值但草稿偏离时按钮可点」「空草稿按清除记（回落默认值），复位禁用；越界草稿则按钮保持可点」 |
| `invalid` 随解析结果（草稿非法时说明位换文案、页级非法位阻塞保存） | 卡的 `invalid` 取 `state.field(f).invalid`（宿主模型按 `parseDraft` 判）；字段行原样透传到宿主字段与说明位 | `settings-field-row.spec.tsx`「invalid 透传到宿主字段与说明位」（既有）+「空草稿…越界草稿则按钮保持可点」；`plugin-config-page.spec.tsx`「越界输入该字段 `invalid` 为真，保存被阻塞」（`shell.invalid` 为真 → 宿主保存键禁用 → 零写入） |
| 默认值回退分支（无宿主模型）：草稿文本取默认值的格式化文本，`overridden` / `invalid` 均为假 | `plugin-config-page.tsx` 的 `DefaultValuesPage.field`：`draftTextOf(draft ?? defaults[field])`、两个旗标恒假 | 「回退分支的草稿文本取默认值的格式化文本，`overridden` / `invalid` 均为假」「回退分支里编辑后的草稿文本随草稿走，`overridden` / `invalid` 仍为假」 |
| 深路径项与浅路径项一视同仁（1.6 的投影已把读写翻译好） | 投影字段表按 `isEditableFieldSpec` 收，深项与浅项同一个 `field()` 通道（路径翻译仍在 1.6 的 `projectConfigScope`） | 「深路径项的草稿态按字段名暴露，`state.value` 仍是摊平后的叶值」（`a.b.enabled`：草稿 `'true'`、`state.value.a === false`、零写入） |
| 凭据遮蔽不因「只判已保存取值」而漏（草稿面引入后的安全回归面） | `settings-field-row.tsx`：`secret` 判定并看 `value` 与 `draft`（任一命中即遮蔽）；「已配置」位仍取已保存取值 | `settings-field-row.spec.tsx`「凭据遮蔽同时看已保存取值与草稿文本：任一侧命中都走遮蔽控件」 |

## 2. RED（先红后绿，失败输出）

先只改测试与测试替身（不含任何实现），`pnpm -C packages/dsh-plugin-shared test`：

```
 Test Files  3 failed | 19 passed (22)
      Tests  20 failed | 299 passed (319)
```

`RED_RC=1`，完整日志 `logs/impl-1.7-red.log`。三条代表性失败：

```
 FAIL  tests/client/components/settings/config-field-specs.spec.ts > isDraftAtDefault · 复位按钮的草稿判据 > 草稿按解析后的值比较：等于默认值即默认态（前后空白不影响）
TypeError: isDraftAtDefault is not a function

 FAIL  tests/client/components/settings/settings-field-row.spec.tsx > SettingsFieldRow 草稿文本与已保存取值 > 控件渲染草稿文本：取的是 `text` 而不是已保存取值
AssertionError: expected '5000' to be '9000' // Object.is equality

TypeError: state.field is not a function
    at RowCard (…/tests/client/components/settings/plugin-config-page.spec.tsx:500:10)
```

失败面覆盖全部新增判据（`state.field` 缺失、`text` 位不被控件使用、复位仍按已保存取值、`isDraftAtDefault` 不存在），说明用例确实压在缺口上，而不是「改完再补断言」。

## 3. GREEN 读数

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | **22 files / 319 tests 全绿**，`TEST_RC=0`（`logs/impl-1.7-green.log`） |
| `pnpm -C packages/dsh-plugin-shared typecheck` | `RC=0`（`logs/impl-1.7-typecheck.log`） |
| `pnpm exec oxfmt packages/dsh-plugin-shared` | 已格式化（55 files，无再格式化差异） |
| `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-plugin-shared` | `RC=0`（0 warning / 0 error） |

基线 302 → **319**（+17 用例：`config-field-specs` +4、`settings-field-row` +7、`plugin-config-page` +6）。未跑根级 `pnpm test` / `check:all` / `pnpm -r typecheck`。

## 4. 改动文件与 diffstat

本任务动到的文件（8 个，全在 `packages/dsh-plugin-shared/**`）：

```
src/client/components/settings/config-field-specs.ts        isDraftAtDefault + 模块 doc
src/client/components/settings/plugin-config-page.tsx       ConfigCardState.field / 投影 fields / 两分支填充
src/client/components/settings/settings-field-row.tsx       text 入参 / 草稿判据 / 凭据遮蔽并看两侧
src/client/behaviors/plugins-config-slot.ts      注册期把字段表交给 configPageModelOf
tests/client/components/settings/config-field-specs.spec.ts        +4 用例
tests/client/components/settings/plugin-config-page.spec.tsx       +6 用例（rowCard 夹具改走 state.field）
tests/client/components/settings/settings-field-row.spec.tsx       +7 用例
tests/stubs/ui-primitives.ts                     替身保真：resetField 按 base 出文本、field() 覆盖位看 user 层存在性
```

工作树里 shared 的未提交改动**不是本任务独有**（1.6 余量 + 并行代理的 README 改动也在其中），故整棵树的 `git diff --stat` 不能当本任务的改动量读：

```
 packages/dsh-plugin-shared/README.md                        |  30 +-   ← 并行改动，非本任务
 .../src/client/i18n/plugin-config-page-text.ts              |  20 +    ← 1.6
 .../src/client/components/settings/config-field-specs.ts               |  93 +-
 .../src/client/components/settings/plugin-config-page.tsx              | 185 +-
 .../src/client/components/settings/settings-field-row.tsx              | 116 +-
 .../src/client/behaviors/plugins-config-slot.ts             |   8 +-
 .../tests/client/components/settings/config-field-specs.spec.ts        | 196 +-
 .../tests/client/components/settings/plugin-config-page.spec.tsx       | 485 +-
 .../tests/client/components/settings/settings-field-row.spec.tsx       | 293 +-
 .../tests/stubs/ui-primitives.ts                            |  12 +-
 .../tests/client/behaviors/plugins-config-slot.spec.ts      |  13 +   ← 1.6
```

实现位摘要：

- `config-field-specs.ts`：`isDraftAtDefault(spec, text)`——`parseDraft` 后与 `defaultValue` 比值，`clear` 记默认态，解析失败记非默认态；模块 doc 的「默认值比较」一条就地分写成「比已保存取值 / 比草稿文本」。
- `plugin-config-page.tsx`：`ConfigCardState.field`；`ConfigPageProjection.fields`（`ReadonlyMap<string, SettingsFieldState>`）；`configPageModelOf` 收第三参字段表并在 project 回调里逐字段 `model.field()`；`DefaultValuesPage` 的草稿文本取默认值格式化文本、两旗标恒假。
- `settings-field-row.tsx`：`text?: string`（草稿）；`value` 收窄为「已保存取值」（凭据已配置位与只读展示）；复位启用态走 `isDraftAtDefault`；遮蔽判定并看 `value` 与 `draft`。
- `plugins-config-slot.ts`：`configPageModelOf(model, scope, options.fields)`。

## 5. 边界核对

- 只动 `packages/dsh-plugin-shared/**`：✅（未碰三个消费包、`docs/**`、`scripts/**`；`.kiro/**` 只**新增**本回执与 `logs/impl-1.7-*.log`，`design.md` / `tasks.md` 的未提交改动是开工前既有、非本任务）。
- 未创建提交：✅（`git log -1` 仍是 `493d7570`，无 `git add` / `git commit`）。
- 无 `TBD` / `TODO` / `FIXME` / `HACK` / `XXX`、无 `.only` / `.skip` / `it.todo`：✅（8 个改动文件 + 全包 `src`/`tests` 的 `grep` 均 `RC=1`）。
- 未改宿主侧 `~/Workspaces/deepseek-harness`：✅（只读查阅 `form-model.ts` / `form-model.d.ts` / `config-form.ts` / `types.ts`）。
- 未跑根级 `pnpm test` / `check:all` / `pnpm -r typecheck`：✅（只跑本包 test / typecheck / oxlint / oxfmt）。
- 未留桩 / 占位：✅（草稿面、复位判据、回退口径都是真实实现，由渲染与保存用例守护）。

## 6. CONCERNS

1. **字段行入参的取舍：加可选 `text`，而不是让调用方把草稿塞进 `value`（本条是取舍说明，非缺陷）**
   - 去掉的选项：让调用方直接「传草稿值」当 `value`。否决理由——字段行还需要**已保存取值**：凭据「已配置」位必须看已存取值（草稿进不去，凭据草稿恒空，按草稿判会把已配置的密钥报成「未配置」），只读展示项也没有草稿面。一个 `value` 位装不下两件事。
   - 采用：`value` = 已保存取值（只用于已配置位与只读展示），新增 `text?: string` = 草稿文本（控件取值位 + 复位比较）。
   - 为什么 **可选** 而非必填：三个消费包此刻在迁移中间态，`grep` 出 4 个生产调用点只传 `value`（`dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx:296`、`config-provider-card.tsx:172`，`dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx:260,285`）；必填会让这 4 处 + 9 处测试夹具编译失败，而它们是各自任务的落点。可选位的语义是明确的——**没有草稿面时退回已保存取值的文本**，不是第二套真相（行不持有状态、不回读 DOM）。
   - 代价：忘了传 `text` 的卡会静默退回旧行为。判别力因此放在整页用例（`state.field` 的两条通路 + 复位/越界），并要求消费包在各自任务里改传 `state.field(f).text`（清单见 CONCERNS 2）。
2. **消费包的承接清单（本任务不动，供 2.2 复审修复与 2.9/2.6 落地时用）**
   - 生产调用点（仍按已保存值渲染，即 C-1 现场）：`cost-panel-settings-card.tsx:296`（`value={String(refreshMs)}`）、`config-provider-card.tsx:172`（`value={draft ?? value}`，实例字段的草稿面即可换成 `text`）。
   - 测试夹具构造 `ConfigCardState` 字面量，需补 `field`（9 处、全是测试文件）：
     `dsh-cost-panel/tests/client/components/settings/add-instance-chain.spec.tsx:237`、`delete-chain.spec.tsx:270`、`settings.spec.tsx:376`、`tests/recovery-three-face.spec.tsx:262`、`tests/three-face-consistency.spec.tsx:271`；
     `dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx:84`、`settings-card.spec.tsx:115`（这两个用 `Partial<ConfigCardState>` 展开，报的是 TS2322）、`parse-preview.spec.tsx:104`、`probe-result.spec.tsx:104`。
   - 实读（仅供控制器判断影响面，未掩饰读数）：`pnpm -C packages/dsh-cost-panel typecheck` → 5 处 TS2741（全是测试夹具，**生产代码零报错**）；`pnpm -C packages/dsh-open-design-mcp typecheck` → 4 处（2× TS2322 + 2× TS2741，同样全在测试夹具）。这两个包不在本任务的验证面内，迁移中间态红符合 `docs/规范维护.md` 6.4 的口径，但**必须**由承接票补齐，否则一路红到末批。
3. **`isDraftAtDefault` 对「空草稿」的口径：按清除记＝默认态**
   - 依据：`parseDraft` 把空草稿（判空前 `trim`）一律记 `clear`，字段回落组合层 / 声明默认值；清空控件与复位本就是同一个手势。
   - 后果：宿主 `resetField` 在组合层解析出默认值时给出默认文本（实测宿主 `base` 是「with defaults resolved」，`config-form.ts:197` 透传 `view.base`），复位后文本回默认、按钮转禁用；组合层无该键时草稿是空串，仍判默认态（否则复位后退不回禁用，正好复发 2.2 的缺陷形态）。
   - 测试替身同步改成官方口径（`resetField` 用 `base` 的 `format`、`field()` 的覆盖位看 `user` 层存在性），否则替身比宿主更宽松，用例会假绿。
4. **复位判据与宿主 `overridden` 的口径差异（有意保留）**
   - 宿主把「显式写入一个等于组合层默认的值」仍记 `overridden: true`（"an override equal to the composition default is still an override"）；需求 4.2 的复位启用态要求「取值等于默认值即禁用」，故复位按钮走 `isDraftAtDefault`（值比较），不看 `overridden`。两者不冲突：`overridden` 只进投影，不参与按钮启用态。
5. **`state.field` 对未登记字段返回空草稿态**（`EMPTY_FIELD_STATE`）：卡问了字段表以外的名字不抛错、也不编造取值。这是防御位，不是假路径——登记字段一律走宿主 `model.field()`。
6. **回退分支的 `field()` 在编辑后随页内草稿走**：需求原文只写「草稿文本取默认值的格式化文本」，那描述的是初态；该分支没有保存行，若不随草稿走，卡的编辑在控件上不可见（与 1.6「不可用分支不整页只读」的用例冲突）。`overridden` / `invalid` 恒假按原文执行。
7. **文档面（`.kiro/**`、`docs/**`）未同步**：`design.md` 的 `ConfigCardState` 片段与 `SettingsFieldRow` 入参片段仍是旧形状（无 `field` / `text`），本任务受边界限制未改，请设计面在同一 spec 内就地更新。

## 7. Status Report

```
STATUS: READY_FOR_REVIEW
TASK: 1.7 共享面暴露逐字段草稿文本
TASK_BRIEF: 卡拿不到草稿文本 → 受控控件按已保存值渲染（2.2 实测：选 15m 回弹 '300000'、复位按钮同刻仍 disabled）；宿主 SettingsFormModel.field() 已有 {text, overridden, invalid}，共享页把它投影出来
FILES_CHANGED:
  - packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts   (+isDraftAtDefault)
  - packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx   (+ConfigCardState.field / 投影 fields / 两分支)
  - packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx   (+text 入参 / 草稿判据 / 遮蔽并看两侧)
  - packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts  (注册期传字段表)
  - packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts   (+4)
  - packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx  (+6)
  - packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx  (+7)
  - packages/dsh-plugin-shared/tests/stubs/ui-primitives.ts                 (替身对官方口径保真)
REQUIREMENTS_CHECKED: 4.3, 4.4, 6.1, 8.2
DESIGN_CHECKED: 注册期 bind 一次的重建通路（不新增订阅/轮询）；state.value 仍是已保存叶值；深路径投影复用 1.6；无模型回退分支口径
RED_PHASE_OUTPUT: pnpm -C packages/dsh-plugin-shared test → 20 failed / 299 passed (319), RC=1（logs/impl-1.7-red.log；state.field is not a function / expected '5000' to be '9000' / isDraftAtDefault is not a function）
TESTS_RUN:
  - pnpm -C packages/dsh-plugin-shared test → 22 files / 319 tests 全绿, RC=0
  - pnpm -C packages/dsh-plugin-shared typecheck → RC=0
  - pnpm exec oxlint --deny-warnings packages/dsh-plugin-shared → 0/0
  - pnpm exec oxfmt packages/dsh-plugin-shared → 已格式化
  - 影响面旁证：pnpm -C packages/dsh-cost-panel typecheck → 5 处测试夹具缺 field；pnpm -C packages/dsh-open-design-mcp typecheck → 4 处（生产代码零报错）
CONCERNS:
  - 字段行入参取舍：value=已保存取值、text=草稿文本（可选，缺省退回已保存文本）；必填会让 4 个生产调用点 + 9 处测试夹具在不可改的包里编译失败（§6.1、§6.2）
  - 承接清单：cost-panel 2 个生产调用点仍按已保存值渲染（C-1 现场）；两包共 9 处 ConfigCardState 测试夹具需补 field（§6.2）
  - 空草稿按清除记＝默认态；复位判据按值比较、与宿主 overridden 口径有意分歧（§6.3、§6.4）
  - design.md 的 ConfigCardState / SettingsFieldRow 片段待设计面就地同步（§6.7）
EVIDENCE:
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-1.7-red.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-1.7-green.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-1.7-typecheck.log
  - .kiro/specs/20261203-config-migration-foundation/task-back/review-2.2.md（缺陷实测出处）
```
