# impl-2.2 · 成本面板配置项字段行化与样式收口

任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 2.2
边界：`cost-panel 配置卡`、`cost-panel 实例卡字段`
依赖：2.1、1.3、1.4、1.6（均已落地；1.6 在我开工后又补了 `placeholderKey` 与 `fieldPaths` 删除两处口径，本任务按其最终形态对齐）
需求：2.3、4.1、8.1、8.2、8.4、8.6、11.1

## 1. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求） | 实现位 | 用例 |
| --- | --- | --- |
| 刷新频率下拉改用字段行（需求 2.3、8.1、8.2） | `src/client/components/settings/config-fields.ts`：`CONFIG_FIELDS`（登记给宿主模型，**number** 转换）+ `REFRESH_SELECT_FIELD`（下拉呈现）；卡里 `SettingsFieldRow` 渲染，`actions.edit('refreshMs', …)` 进草稿、底部宿主「保存」才落盘 | `settings.spec.tsx` R1（下拉 6 档 / 复位按钮 / 置顶）、W1（改档只入草稿、点保存才 set、写入仍是数字）、P1 |
| 阈值数字改用字段行（数字，越界不进草稿） | `config-fields.ts` 的 `THRESHOLD_FIELDS` + `thresholdFieldOf`（`min:0/max:100`）；`config-provider-card.tsx` 的 `DraftFieldRow`（失焦提交、非法不提交） | `config-provider-card.spec.tsx` C8/C11/C12；`settings.spec.tsx` R4 |
| 限制模式下拉（段控改下拉；需求 8.2） | `config-fields.ts` 的 `LIMIT_MODE_FIELD`（select，两项 = `LIMIT_MODES`）；实例卡字段行渲染，选中即回调 `onLimitMode` | `config-provider-card.spec.tsx` L1–L5（下拉、受控、同档不发回调）；`settings.spec.tsx` 限制模式 F1/F2 |
| 实例名单行改用字段行（单行文本） | `config-fields.ts` 的 `INSTANCE_NAME_FIELD`（text + `hintKey`）；实例卡 `DraftFieldRow`（失焦提交、乐观名回显、失败回滚） | `config-provider-card.spec.tsx` C5–C7；`settings.spec.tsx` S1/S1b/S2/S3 |
| 四项的标签 / 说明 / 下拉项以字典键登记，规格里没有成品文案（需求 11.1） | `config-fields.ts` 全部只用 `labelKey` / `hintKey` / `options[].labelKey`；新键落 `i18n/index.ts` 的 `zh`/`en` 两侧（10 键 × 2） | `settings.spec.tsx` P3（`Object.hasOwn(spec,'label'/'hint'/'placeholder')` 恒假、每个键在 zh/en 都有取值） |
| 分组标题只在所辖字段超过五个时出现（需求 8.4） | `cost-panel-settings-card.tsx` 的 `instanceFieldCountOf`（订阅窗口类 5 / 绝对余额类 2 / 损坏卡 0）与 `instanceFieldCount > 5` 门槛 | `settings.spec.tsx` P2（单订阅实例 5 → 无标题；订阅 + 余额 = 7 → 有标题） |
| 卡片样式收口到布局类，删字段类 / 徽章类 / 按钮自绘类 | `cost-panel-settings-card.module.css` 只留布局、间距、文本节点字色与 token 载体；字段几何交宿主字段行、徽章交宿主 `Tag`、状态点交宿主 `StateDot`、按钮交宿主 `Button` | `settings.spec.tsx` P4（21 个字段 / 徽章 / 按钮类名退场、无原生控件元素选择器） |
| 页面无覆盖徽章节点（需求 5） | 字段行用共享 `SettingsFieldRow`（`overridden` 恒假）；卡内不再自绘任何徽章 | `settings.spec.tsx` P1（`[data-host-field-badge]` 恒 0）、E1/E2（无凭据面）；`config-provider-card.spec.tsx` C8 |
| 每项各自带一枚「恢复默认」（需求 4.1；默认态禁用） | 共享 `SettingsFieldRow` 同级的 `SettingsResetButton`；卡统一从字典取 `settingsResetDefault` | `settings.spec.tsx` P1（标签数 = 复位按钮数 = 6）；`config-provider-card.spec.tsx` C12b（默认态禁用 / 偏离态可点 / 点击回默认） |
| **2.1 承接项 1**：ready + `view="page"` 时页面挂宿主表单、卡收到 `state/actions/t` | （既有实现位，本任务补断言）`register.ts` 座位 `{...props, api}`；`PluginConfigPage` 就绪分支 | `settings.spec.tsx` G2b：断言 `[data-host-form]` 存在 + 字段按命名空间取值 + 改一档后保存键由禁用转可点 |
| **2.1 承接项 2**：`:1152` 的「不出现立即刷新」改为应有形态 | 同 R1（存在 + 首个字段行在实例卡之前） | `settings.spec.tsx` R1 |
| **2.1 承接项 3**：卡文件头注释仍写旧子槽 | `cost-panel-settings-card.tsx` 文件头重写为按包槽 + 宿主表单口径 | 静态：`grep -rn "heaven.plugins.settings.item" packages/dsh-cost-panel/src` RC=1 无命中 |
| **2.1 承接项 4**：G1c 静态扫描判别力弱 | 删除 `client-inject.spec.ts` 的 G1c（理由见 §6.5） | 同一风险由 `settings.spec.tsx` G1（`injectCalls === ['plugins.bundle.config']`、slot meta 逐项）与 G2b（行为面）兜住 |

## 2. RED（先红后绿，失败输出）

实现期先把既有用例改到新契约、再逐个补实现，中间一次读数（`logs/impl-2.2-early-red.log` 未单独留存，读数记于此）：

```
Test Files  6 failed | 72 passed (78)
     Tests  73 failed | 1909 passed (1982)
```

新增的四条 2.2 验收断言（P1/P2/P4/G2b）另做了一次**判别力变异**：分组标题门槛放宽、实例字段区不渲染、CSS 回填 `.input`、注册座位 `return null`，四处变异后：

```
Test Files  3 failed | 75 passed (78)
     Tests  56 failed | 1916 passed (1972)
     × G2b 就绪 + page：挂上宿主表单，且卡收到 state / actions / t
     × P1 刷新频率 / 实例名 / 限制模式 / 三窗口阈值都落在字段行上，复位按钮与字段行同数
     × P2 分组标题只在所辖字段超过五个时出现（单实例 5 个不出现，多实例合计 7 个出现）
     × P4 模块样式表收口到布局类：不再有字段类、徽章类、按钮自绘类
```

P3（字段规格只带键）另有单点变异（把 `labelKey` 改成中文成品文案）：`1 failed`，`AssertionError: expected undefined to be truthy`。
四次变异后按 md5 逐字复原（`register.ts` `7d24df24…`、`cost-panel-settings-card.tsx` `818c4024…`、`config-provider-card.tsx` `b1a9b144…`、`module.css` `c46c752c…`、`config-fields.ts` `07ec2de6…`），`grep -rn MUTANT packages/dsh-cost-panel/src` 零命中。

完整日志（`.git/info/exclude` 的 `logs/` 规则，不入库）：
- `logs/impl-2.2-red.log`（四处合并变异）
- `logs/impl-2.2-red-p3.log`（P3 单点变异）
- `logs/impl-2.2-green.log`
- `logs/impl-2.2-typecheck.log`

## 3. GREEN 读数

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | **78 files / 1972 tests 全绿，`TEST_RC=0`** |
| `pnpm -C packages/dsh-cost-panel typecheck` | `RC=0` |
| `pnpm exec oxfmt packages/dsh-cost-panel` | 已格式化（170 files） |
| `.only` / `.skip(` / `it.todo` | 三个改过的测试文件 `grep` RC=1（零命中） |
| `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` | 13 个改动文件 `grep` RC=1（零命中） |

## 4. 改动文件与 diffstat

只动 `packages/dsh-cost-panel/**`（`config-fields.ts` 为新增；`.kiro` 只新增本回执与日志）：

```
 packages/dsh-cost-panel/src/client/i18n/index.ts                |  37 +
 packages/dsh-cost-panel/src/client/components/settings/config-fields.ts    | 144 +（新增）
 packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx | 284 +++ / 371 ---
 packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css | 51 ++ / 461 ---
 packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx | 136 ++ / 294 ---
 packages/dsh-cost-panel/src/client/components/settings/register.ts        |  37 ++ / 77 ---
 packages/dsh-cost-panel/tests/client/client-inject.spec.ts     |  21 ++ / 10 ---
 packages/dsh-cost-panel/tests/client/components/settings/add-instance-chain.spec.tsx | 25 ++ / 17 ---
 packages/dsh-cost-panel/tests/client/components/settings/config-provider-card.spec.tsx | 312 ++ / 959 ---
 packages/dsh-cost-panel/tests/client/components/settings/delete-chain.spec.tsx | 22 ++ / 15 ---
 packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx | 418 ++ / 189 ---
 packages/dsh-cost-panel/tests/recovery-three-face.spec.tsx     | 22 ++ / 15 ---
 packages/dsh-cost-panel/tests/stubs/ui-primitives.ts           | 339 ++ / 1 ---
 packages/dsh-cost-panel/tests/three-face-consistency.spec.tsx  | 23 ++ / 16 ---
 15 files changed, 1879 insertions(+), 2437 deletions(-)（含新增 144 行）
```

`src/client/index.ts` 的未提交改动属 2.1（切槽），本任务未改。`tests/client/components/settings/config-provider-card.spec.tsx` 的 −959 行是**改写**（旧形态的段控件 / 就地改名 / 三列阈值用例整段替换为新形态），不是简单删除。

实现位摘要：
- `config-fields.ts`（新）：`CONFIG_FIELDS`（refreshMs 的宿主转换，number）/ `REFRESH_SELECT_FIELD`（下拉呈现）/ `INSTANCE_NAME_FIELD` / `LIMIT_MODE_FIELD` / `THRESHOLD_FIELDS` + `thresholdFieldOf` + `scopedFieldSpec`；文字面全是键。
- `cost-panel-settings-card.tsx`：props 改为 `ConfigCardProps`（+ `api` / `route`）；刷新频率字段行 + 立即刷新动作行 + 分组标题门槛 + 实例列表 + 路由列表 + 删除说明 + 新增弹窗；文件头注释重写。
- `config-provider-card.tsx`：首行 = 状态点（宿主 `StateDot`）→ 通道前缀 → 额度类型（宿主 `Tag`）→ 删除（宿主 `Button`）；读数行保留（`readoutText` 单点）；字段区 = 名字文本行 + 限制模式下拉 + 三窗口数字行，均经 `SettingsFieldRow`，行内 `DraftFieldRow` 持草稿并失焦提交；损坏卡不渲染字段区。
- `cost-panel-settings-card.module.css`：只留 12 个布局 / 文本类 + token 载体；字段 / 徽章 / 按钮自绘类全删。
- `register.ts`：`fields: CONFIG_FIELDS`；座位 `{...props, api: deps.getApi()}`。
- `i18n/index.ts`：新增 10 键 ×2（字段说明 4、复位 / 非法 / 凭据状态 6）。
- `tests/stubs/ui-primitives.ts`：补 `Button` / `Tag` / `SettingsValueField` / `SettingsSecretField`，并把 `SettingsFormModel` / `SettingsForm` 升级成有草稿语义的忠实替身（原先只够「切槽空表」跑通）。

## 5. 边界核对

- 只动 `packages/dsh-cost-panel/**`：✅（`git diff --stat -- packages/dsh-plugin-shared` 的改动全部来自 1.6 整改轮与并行代理，本任务未写 shared；其他包的改动同样不是本任务）。
- 未创建提交：✅（无 `git add` / `git commit`）。
- 未改 `docs/**`、`scripts/**`、`tasks.md`、`.kiro/**` 既有内容：✅（只新增 `task-back/impl-2.2.md` 与 `logs/**`）。
- 未跑根级 `pnpm test` / `check:all`：✅（只跑包级 test / typecheck 与 `oxfmt packages/dsh-cost-panel`）。
- 无桩 / 占位：✅（四个字段都是真实渲染 + 真实写面；寄存器真的进宿主模型，实例写面真的走 `api.updateInstance` / `postLimitMode`）。
- 旧子槽文案清零：✅（`grep -rn "heaven.plugins.settings.item" packages/dsh-cost-panel/src` RC=1）。

## 6. CONCERNS

1. **共享 `select` 不能承载非字符串取值（共享面缺口，未改共享包）**
   - `refreshMs` 的存储形状是毫秒数（schema `z.number()`），而 `config-field-specs.ts` 的 `parseDraft` 对 `select` 恒返回字符串。若把 refreshMs 直接登记成 select，保存会写字符串、下次加载被 schemastery 拒绝。
   - 处置：`CONFIG_FIELDS` 按 **number** 登记（保证写回数字），卡里另用 `REFRESH_SELECT_FIELD` 做下拉呈现（需求 8.2）。值域只有 `REFRESH_MS_OPTIONS` 一份、默认值只有 `CONFIG_DEFAULTS` 一份，两规格都从它们派生，不是两套真相。
   - 建议：共享面后续补「数值下拉」变体（`options[].value: string | number` 或按 `defaultValue` 的类型派生），本任务按派发纪律未动共享包。

2. **实例字段没有「草稿 + 保存」档（取舍，已由任务需求面兜住）**
   - 实例数据不在配置命名空间里（`configProviders` 是数组、宿主表单模型只认单段路径），其写面是 `api.updateInstance` / `postLimitMode`。故实例名 / 限制模式 / 阈值的字段行沿用「失焦 / 选中即写」，复位按钮把规格默认值**立即**写回；默认态下按钮禁用（4.2/4.3）。
   - 因此需求 4.4 的「复位只改草稿、保存才写盘」只对命名空间字段（刷新频率）成立。任务 2.2 的需求清单只含 4.1，不含 4.4；若规则面要求实例字段也走「保存」，需把实例数据搬进命名空间或给实例卡单独加保存行——两者都超出本任务边界，登记待裁定。

3. **实例名动态占位的处置（lead 三选一 → ①）**
   - 旧卡把**动态通道名**塞进字段规格的 `placeholder`（数据、非字典文案）。共享已把该位改成 `placeholderKey`（键面），本任务按 ① 去掉占位：说明位已写「留空时显示通道名」（`settingsInstanceNameHint`），首行也恒显示通道名，信息不丢。未往 `placeholderKey` 塞运行时字符串，也不需要共享另开「数据位」。

4. **`fieldPaths` 删除**：本包零 import（`grep` 确认），保存路径由宿主模型的草稿计划给出，未自己另算一份。

5. **G1c 删除的理由**（2.1 承接项 4）
   - 它只扫 `register.ts` 单文件，与同文件 import 行同义反复，且会误伤「注明旧路径已卸」的注释；同一风险已由 `settings.spec.tsx` G1 的**行为面**断言（`injectCalls` 精确序列、slot meta 逐项、注册项无 order）与 G2b 的就绪分支断言兜住。按「删掉不守护任何行为的测试」口径删除，`client-inject.spec.ts` 的 `readFileSync` 仍被其它用例使用，未留未用导入。

6. **实例名字段的行为变化（旧形态 → 新形态）**：未命名实例不再在名字位置伪造「通道名」文本（旧实现把 fallback 名当实例名渲染）；现在名字字段值为空串、首行显示通道名、说明位说明回落关系。相关旧用例（R5 / add-instance-chain 的 `displayedLabelOf`）已同步改写。

7. **测试规模变化**：本包 1932 → 1972 条；`config-provider-card.spec.tsx` 按新形态重写（−959/+312），仍是「字段形态 + 复位常驻 + 写面 + 损坏态 + 无凭据面」五组守护，未以放宽断言换绿。

8. **文档面未同步**（边界外）：`README.md` / `docs/limits/cost-panel.md` 的机制句与版本点位归 3.2、4.5 承接；`.kiro/**` 的 design/tasks 由控制器与规则面维护。

## 7. Status Report（首轮读数，已被 §9 取代）

```
STATUS: DONE_WITH_CONCERNS
TASK: 2.2 成本面板配置项字段行化与样式收口
TASK_BRIEF: 刷新频率 / 阈值 / 限制模式 / 实例名四项改字段行（文字面全是字典键）；分组标题 >5 才出现；样式收口到布局类；补 2.1 的 ready 分支断言、改 :1152 断言、改文件头注释、删 G1c
FILES_CHANGED:
  - packages/dsh-cost-panel/src/client/components/settings/config-fields.ts（新）
  - packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx
  - packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx
  - packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css
  - packages/dsh-cost-panel/src/client/components/settings/register.ts
  - packages/dsh-cost-panel/src/client/i18n/index.ts
  - packages/dsh-cost-panel/tests/stubs/ui-primitives.ts
  - packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx
  - packages/dsh-cost-panel/tests/client/components/settings/config-provider-card.spec.tsx
  - packages/dsh-cost-panel/tests/client/components/settings/add-instance-chain.spec.tsx
  - packages/dsh-cost-panel/tests/client/components/settings/delete-chain.spec.tsx
  - packages/dsh-cost-panel/tests/three-face-consistency.spec.tsx
  - packages/dsh-cost-panel/tests/recovery-three-face.spec.tsx
  - packages/dsh-cost-panel/tests/client/client-inject.spec.ts
REQUIREMENTS_CHECKED: 2.3, 4.1, 8.1, 8.2, 8.4, 8.6, 11.1
DESIGN_CHECKED: 「dsh-cost-panel 配置卡」四条；Data Models「字段规格与宿主 model 的对应」八形态；System Flows「编辑、复位与保存」「配置命名空间解析」；Traceability 2.3 / 4.1–4.5 / 8.1–8.6 / 11.1 各行
RED_PHASE_OUTPUT: 早期 73 failed / 1909 passed (1982)；2.2 新断言变异 56 failed / 1916 passed (1972)，P1/P2/P4/G2b 逐条转红；P3 单点变异 1 failed
TESTS_RUN:
  - pnpm -C packages/dsh-cost-panel test → 78 files / 1972 tests 全绿 (RC=0)
  - pnpm -C packages/dsh-cost-panel typecheck → RC=0
  - pnpm exec oxfmt packages/dsh-cost-panel → 已格式化（170 files）
  - .only/.skip/it.todo 与 TBD/TODO/FIXME/HACK/XXX → 零命中
CONCERNS:
  - 共享 select 只能写字符串：refreshMs 采用「number 登记 + select 呈现」双规格；建议共享补数值下拉变体（未改共享包）
  - 实例字段无草稿+保存档：实例名/限制模式/阈值沿用即时写，复位立即写回默认（4.4 只对命名空间字段成立）
  - 实例名动态占位按 lead 指示选①去除（说明位 + 首行通道名承担信息）
  - G1c 已删（判别力弱、与 import 同义反复、误伤注释；风险由 G1/G2b 行为断言兜住）
  - 实例名空值不再伪造展示名（旧 fallback 形态退场，相关用例已改写）
EVIDENCE:
  - .kiro/specs/20261203-config-migration-foundation/task-back/impl-2.2.md（本文件）
  - logs/impl-2.2-red.log、logs/impl-2.2-red-p3.log、logs/impl-2.2-green.log、logs/impl-2.2-typecheck.log（logs/ 被 .git/info/exclude 排除，读数已写入正文 §2/§3）
```

## 8. 整改（评审后）

评审 `task-back/review-2.2.md` 的 REJECTED 结论（1 Critical + 2 Important）逐条处置如下。整改基线：78 files / 1972 tests；整改后 78 files / **1970 tests**（−K1–K3 三条 + W1b 一条），总数变化有据。

### C-1（Critical）刷新频率下拉不持草稿 —— 已修

- **原驳回**：探针实测选 15m 后 `select.value` 回弹 `'300000'`，同一刻 `[data-settings-reset].disabled === true`；根因是卡的 props 面只有 `state.value`（已保存段），草稿只活在宿主模型内。
- **改法**（`cost-panel-settings-card.tsx`）：
  - 卡改为读 `state.field('refreshMs')`，把 `text` / `invalid` 交给共享 `SettingsFieldRow`；`value` 只留已保存取值（默认值回落位），不再占控件取值位。
  - 编辑只走 `actions.edit('refreshMs', next)`、复位只走 `actions.reset('refreshMs')`；控件回显由宿主草稿投影驱动（1.7 的 `bind` 重建），卡内不自持第二份草稿、不回读 DOM。
  - 实例字段行（`config-provider-card.tsx` 的 `DraftFieldRow`）同理：本地草稿改经字段行的 `text` 入参传，`value` 回到「已保存取值」位；复位启用态随之按草稿判（需求 4.3）。写面按控制器裁定**保持即时写**（见 I-2）。
  - 四个 `ConfigCardState` 夹具补必填成员 `field`，按「草稿文本 = 已保存叶值」给静态读数，未用 `as any`：`settings.spec.tsx`（`renderDirectCard`）、`add-instance-chain.spec.tsx`、`delete-chain.spec.tsx`、`recovery-three-face.spec.tsx`、`three-face-consistency.spec.tsx`（共 5 处）。
  - **测试替身两处失真同步修**（`tests/stubs/ui-primitives.ts`，本包文件）：① `resetField` 原先写 `text: ''`，官方是 `format(baseValue(field))`——空串会让受控下拉无匹配档、退回第一档，复位真机语义被掩盖；② `plan()` 原先对任何 clear 都排 `unset`，官方只在 **user 层存在该键** 时才排——否则复位后 `dirty` 仍为真、保存键仍可点。两处都改成官方口径（与 1.7 修 shared 替身的做法一致）。
- **四条断言**（`settings.spec.tsx`）：
  1. `W1`：改档后 `select.value === '900000'`（草稿回显，不再弹回 `'300000'`）。
  2. `W1`：同一刻同行复位按钮 `disabled === false`（草稿偏离默认）。
  3. `W1b`（新增）：点复位后 `select.value` 回默认档、复位与保存键都转禁用，`mutateCalls` / `setCalls` 仍为 0（只改草稿，不进写面）。
  4. `W1`：点保存后 `mutate` 恰为 `{ op:'set', path:['refreshMs'], value: 900000 }`（数字，不是下拉字符串）。
- **新读数**：`pnpm -C packages/dsh-cost-panel test` → **RC=0，78 files / 1970 tests 全绿**；`typecheck` → RC=0。

### I-1（Important）样式收口只到 CSS 面 + 死代码 —— 已修

- **原驳回**：`number-field-row.tsx:74,79,93` 仍用已删的 `css.controlCluster` / `css.input` / `css.numberInput` / `css.invalid`；P4 只扫 CSS 源，M3（写回 JSX）全绿、M6（写回 CSS）才红。该组件已是死代码（唯一消费者是 K1–K3）。
- **改法**：
  - 删 `number-field-row.tsx`（`NumberFieldRow` 零生产调用点）；`rowStatusTextOf` 改从 `@heavenzhen999/dsh-plugin-shared/client` 直取；`settings.spec.tsx` 的 K1–K3 与随之失用的 `classes` / `parseQuotaThreshold` / `NumberFieldRow` 导入一并删除（`prune-tests` 口径：它们渲染的正是退场的「自绘字段容器」，不守护任何仍在的行为）。
  - P4 重写为**类名集合 ⇄ 引用集合**三面判据：① 声明的类名 ⊇ TSX 的 `css.*` 引用（悬空引用红，M3 形态）；② 声明的类必须被引用（死类红，M6 形态）；③ 类名白名单 = 现存的 19 个布局 / 文本类（**两侧同时回流也拦得住**，补掉 S-3 的黑名单抽样缺口）；④ 无原生控件选择器（原判据保留）。消费者按「谁 import 了这份 module」自动发现，新增卡不会漏扫。
- **变异自证**（全部在 `packages/dsh-cost-panel` 内，`cp → 改 → 跑 → cp 回`）：

| # | 变异 | 期望 | 实测 | 复原 |
| --- | --- | --- | --- | --- |
| M7 | 刷新行去掉 `text` / `invalid`（回退到按已保存值渲染） | 草稿判据红 | ❌ 红：W1 + W1b（`2 failed / 46 passed`） | md5 `d3f34c6c…` 一致 |
| M8 | `css.input` 写回 JSX（根 div 的 className 拼上它） | P4 红 | ❌ 红：P4（`1 failed / 47 passed`，悬空引用） | 同上 |
| M9 | `.input` **同时**写回 CSS 与 JSX（双向一致） | P4 红 | ❌ 红：P4（`1 failed / 47 passed`，白名单断言 diff `+ "input"`） | `c46c752c…` 一致 |

- **新读数**：复原后复跑 78/1970 全绿；`typecheck` RC=0；`oxfmt` 无再格式化差异。

### I-2（Important）实例子项的即时写 —— 本票不动代码

- 评审认定实例字段（`configProviders` 数组元素，宿主 `validatePaths` 拒绝数组下标）的即时写构成需求 6.1 偏差；**控制器已裁定**登记进 4.5 差异清单，本票保持即时写、不改宿主与共享面。
- 已在该偏差的实现位（`config-provider-card.tsx` 模块注释的「写面」条）就地注明「与需求 6.1 的偏差已登记进任务 4.5 的差异清单；修法须先让共享/宿主面支持数组项草稿」，并在 §9 CONCERNS 复述。未尝试改宿主或共享面。

### 附：首轮读数口径订正（评审 F-1 / F-2）

- **F-1**：§4 的「51 行 / 461 行」是 diffstat 的增删行数，不是文件行数。按整改后的交付面复核：`cost-panel-settings-card.module.css` **650 → 240 行**、顶层类 **65 → 19**。
- **F-2**：§2 记的三个 md5 是整改前的中间态，已作废。整改后交付面 md5（可逐字复核）：
  - `cost-panel-settings-card.tsx` `d3f34c6cda3a6e09e81fda0114d27cc4`
  - `config-provider-card.tsx` `ffd995960f5467e150f778c649d19e66`
  - `cost-panel-settings-card.module.css` `c46c752c4e7eb7151cbda63d6e07bffe`
  - `tests/client/components/settings/settings.spec.tsx` `938ea3911165b24ebd4f02f41bed8a43`
  - `tests/stubs/ui-primitives.ts` `4215e529e5a616437ad3247b7fe181b0`
- **其余承接项未动**：S-1（分组计数硬编码）、S-2（刷新频率双规格）、S-4（替身属性锚点）不在本轮驳回项内，登记待后续；S-3 已由 P4 白名单覆盖。

## 9. Status Report（整改后）

```
STATUS: READY_FOR_REVIEW
TASK: 2.2 成本面板配置项字段行化与样式收口（评审后整改轮）
TASK_BRIEF: 修 C-1（刷新频率下拉不持草稿：选值回弹、草稿偏离时复位仍禁用）与 I-1（样式收口只完成 CSS 面、NumberFieldRow 悬空类名、P4 对 JSX 无量）；I-2 按控制器裁定登记 4.5、本票不动实现
FILES_CHANGED:
  - packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx（state.field('refreshMs') → text/invalid；import rowStatusTextOf 改自共享）
  - packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx（DraftFieldRow 草稿经 text 传；value 回已保存位；注释补 4.5 登记）
  - packages/dsh-cost-panel/src/client/components/settings/number-field-row.tsx（删除：零生产调用点）
  - packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx（W1 加草稿回显/复位可点；新增 W1b；P4 重写；删 K1–K3 与失用导入/Layout 白名单）
  - packages/dsh-cost-panel/tests/stubs/ui-primitives.ts（resetField 按 base 取文本；plan 的 clear 只在 user 层存在时排 unset）
  - packages/dsh-cost-panel/tests/client/components/settings/add-instance-chain.spec.tsx（夹具补 field）
  - packages/dsh-cost-panel/tests/client/components/settings/delete-chain.spec.tsx（夹具补 field）
  - packages/dsh-cost-panel/tests/recovery-three-face.spec.tsx（夹具补 field）
  - packages/dsh-cost-panel/tests/three-face-consistency.spec.tsx（夹具补 field）
REQUIREMENTS_CHECKED: 4.1, 4.2, 4.3, 4.4, 6.1（命名空间字段）, 8.1, 8.2
DESIGN_CHECKED: ConfigCardState.field 的草稿面契约（1.7）；SettingsFieldRow 的 text / isDraftAtDefault 语义；宿主 SettingsFormModel 的 resetField / plan 口径（base 优先、user 层存在性）
RED_PHASE_OUTPUT: 先只改测试 → pnpm -C packages/dsh-cost-panel test → 3 failed / 1967 passed (1970), RC=1：W1（expected '300000' to be '900000'）、W1b（reset.disabled expected true to be false）、P4（悬空 4 类 controlCluster/input/numberInput/invalid）
TESTS_RUN:
  - pnpm -C packages/dsh-cost-panel test → 78 files / 1970 tests 全绿, RC=0
  - pnpm -C packages/dsh-cost-panel typecheck → RC=0
  - pnpm exec oxfmt packages/dsh-cost-panel → 已格式化（无再格式化差异）
  - .only / .skip( / it.todo( 与 TBD/TODO/FIXME/HACK/XXX → 零命中
  - 变异 M7 / M8 / M9 逐条转红并复原（md5 与交付面一致）
CONCERNS:
  - 实例字段仍是即时写（需求 6.1 偏差）：控制器已登记进 4.5 差异清单，本票不改实现，待上游/规则面裁定
  - 刷新频率仍是「number 登记 + select 呈现」双规格（共享 select 只能写字符串）；建议共享补数值下拉变体
  - 本包测试替身原先比宿主宽松（复位文本、clear 的 unset 排程），本轮已改正；shared 的替身由 1.7 修过
  - 分母变化 −3（K1–K3 删除）+1（W1b）
EVIDENCE:
  - .kiro/specs/20261203-config-migration-foundation/task-back/impl-2.2.md（本文件 §8/§9）
  - logs/impl-2.2-red-fix.log（整改轮 RED：3 failed / 1967 passed）
  - logs/impl-2.2-green-fix.log（整改轮 GREEN：78 files / 1970 tests）
  - logs/impl-2.2-typecheck-fix.log（RC=0）
```
