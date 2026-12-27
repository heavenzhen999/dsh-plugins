---
STATUS: DONE
VERDICT: APPROVED
TASK: 1.7 共享面暴露逐字段草稿文本
RC: 0
EVIDENCE: task-back/review-1.7.md；命令原始输出 logs/review-1.7-baseline.log
---

# review-1.7 · 独立评审

范围：任务 1.7 的共享面改动（`ConfigCardState.field` / 字段行 `text` 入参 / `isDraftAtDefault` / 注册期投影接线）。实现者回执只作上下文，所有读数由本轮独立复跑或变异自证。不重做 1.6 已批准面（`projectConfigScope`、`writable`、文字键化）的整体评审，只在 1.7 新增语义穿过它时抽查。

## 1. 机械读数

| 检查 | 命令 / 方法 | 读数 |
| --- | --- | --- |
| 回归 | `pnpm -C packages/dsh-plugin-shared test` | `RC=0`，**22 files / 319 tests 全绿**，与回执口径一致 |
| 类型 | `pnpm -C packages/dsh-plugin-shared typecheck` | `RC=0` |
| 静态 | `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-plugin-shared` | 0 warning / 0 error，`RC=0` |
| `.only` / `.skip(` / `it.todo(` | `grep -rnE` 于本包 `src` + `tests` 及 10 个改动文件 | 零命中（`RC=1`） |
| `TBD/TODO/FIXME/HACK/XXX` | 同上 | 零命中（`RC=1`） |
| 密钥形态 | `sk-…` / `AKIA…` / `ghp_…` 于 10 个改动文件 | 零命中（`RC=1`） |
| 边界 | `git diff --name-only -- packages/dsh-plugin-shared` | 10 文件全在 `packages/dsh-plugin-shared/**`；消费包零改动（其工作树改动属 2.x 并行票） |
| RED 证据 | `logs/impl-1.7-red.log`（17:06） | `3 failed / 20 failed (319)`、`RC=1`；失败文本为 `state.field is not a function` / `isDraftAtDefault is not a function` / `expected '5000' to be '9000'`，与任务缺口同面，非事后补断言 |
| 新鲜度 | 本包源码当前 md5 与变异后复原 md5 逐一比对 | 一致；本轮末次复跑仍 22/319 绿 |

## 2. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求） | 实现位 | 用例 | 判 |
| --- | --- | --- | --- |
| `ConfigCardState` 增 `field(field)` 返回 `{text, overridden, invalid}` | `plugin-config-page.tsx` `ConfigCardState.field`；`ConfigPageProjection.fields: ReadonlyMap`；`FormConfigPage` 的 `field: (f) => fieldStates.get(f) ?? EMPTY_FIELD_STATE` | `plugin-config-page.spec.tsx`「编辑后字段草稿文本立即变…」「越界输入…」 | ✅（M1/M3 转红） |
| 投影随草稿重建（靠 `bind`，不加订阅） | `configPageModelOf` 的 project 回调逐字段 `model.field(spec.field)`；`plugins-config-slot.ts:96` 注册期传入 `options.fields` | 同上（用例走真实 `registerBundleConfigPage` → 宿主 `bind` → 卡） | ✅（M1 转红 4 条） |
| `state.value` 仍是**已保存**叶值，草稿不塞进去 | `value: snapshot.value ?? {}` 与 `fields` 并列、互不派生 | 「编辑后…`state.value` 仍是已保存叶值」「深路径项的草稿态按字段名暴露」 | ✅（M6 转红 5 条） |
| 控件渲染草稿文本；`value` 只留已配置位与只读展示 | `settings-field-row.tsx` `text?: string`；`draft = text ?? draftTextOf(value)`；宿主字段/`select`/`Switch`/`textarea` 一律收 `draft`；`readonly` 分支改用 `savedText` | 「控件渲染草稿文本」「下拉与开关同样按草稿文本渲染」 | ✅（M4 转红 8 条） |
| 复位启用态按「草稿 vs 默认值」（需求 4.2–4.4） | `config-field-specs.ts` `isDraftAtDefault`；字段行 `disabled = (text === undefined ? isAtDefault : isDraftAtDefault) \|\| disabled` | `config-field-specs.spec` 4 条 + 字段行 3 条 + 页面「复位后…转禁用」 | ✅（M4 转红） |
| 复位只改草稿、不写盘（需求 4.4、6.1） | `cardActionsOf.reset` 只调 `draft.resetField(field)`；字段行 `onClick: props.onReset` | 页面「复位后…且不写盘」（`writes` 长度 0）、深路径「复位只改草稿…保存时才落 unset」、字段行「点击只触发 onReset，不触发 onEdit」 | ✅（M2 转红 2 条） |
| `invalid` 随解析结果、越界阻塞保存（需求 8.2 侧） | 卡的 `invalid` 取 `state.field(f).invalid`；字段行原样透传 | 「越界输入该字段 `invalid` 为真，保存被阻塞」（`shell.invalid` → 保存键禁用 → 零 `mutate`） | ✅（M3 转红；仅 1 条把守） |
| 无模型回退分支：草稿取默认格式化文本、两旗标恒假 | `DefaultValuesPage.field`：`draftTextOf(drafts[field] ?? defaults[field])`，`overridden/invalid` 恒假 | 「回退分支的草稿文本取默认值的格式化文本…」「…编辑后随草稿走…仍为假」 | ✅（M5 转红 2 条） |
| 深路径与浅路径同通道 | 投影按 `isEditableFieldSpec` 收；路径翻译仍在 1.6 的 `projectConfigScope` | 「深路径项的草稿态按字段名暴露，`state.value` 仍是摊平后叶值」 | ✅ |
| 凭据遮蔽不因只看已保存值而漏（需求 12.1 回归面） | `secret` 判定并看 `value` 与 `draft`；「已配置」位仍取 `value` | 「凭据遮蔽同时看已保存取值与草稿文本」 | ✅（M4 转红） |
| 测试替身与宿主同口径 | `tests/stubs/ui-primitives.ts`：`resetField` 用 `base` 的 `format`、`field()` 覆盖位看 `user` 层 `Object.hasOwn` | 全包用例；与宿主 `form-model.ts:253-267,290-296` 逐行比对一致 | ✅ |

## 3. 变异自证

全部变异只落在 `packages/dsh-plugin-shared/**`；每个变异 `cp → 改 → 跑全包 → cp 回 → md5 比对`，复原后复跑基线回到 22/319 绿。

| # | 变异 | 结果 | 把守的用例 |
| --- | --- | --- | --- |
| M1 | 投影改为直接读已保存值（`text: draftTextOf(scope.value[field])`） | `RC=1`，**4 failed** | 页面「编辑后…」「复位后…」「越界…」+ 深路径「草稿态按字段名暴露」 |
| M2 | `cardActionsOf.reset` 里顺手 `draft.save()` | `RC=1`，**2 failed** | 「复位后…且不写盘」、深路径「复位只改草稿」 |
| M3 | 投影里 `invalid` 恒置假 | `RC=1`，**1 failed** | 「越界输入…`invalid` 为真，保存被阻塞」 |
| M4 | 字段行 `draft = draftTextOf(value)` 且复位态退回 `isAtDefault(spec, value)` | `RC=1`，**8 failed** | 字段行 4 条 + 遮蔽 1 条 + 页面 2 条 + 深路径 1 条 |
| M5 | 回退分支只取默认文本、`overridden`/`invalid` 恒真 | `RC=1`，**2 failed** | 回退分支 2 条 |
| M6 | 把草稿文本并进 `state.value` | `RC=1`，**5 failed** | 「一律两处取值不互相替代」四类断言 |

结论：六条主判据都有用例真的压在实现上，不是「改完再补断言」。复原后 `md5` 三文件逐一与变异前一致，基线回到 `RC=0` / 22 files / 319 tests。

## 4. 边界

- 本票改动面：`packages/dsh-plugin-shared/**` 10 文件（4 源 + 5 测试 + 1 替身）。未碰三个消费包、`docs/**`、`scripts/**`、根配置。
- `.kiro/**` 只新增本回执与 `impl-1.7.md`（`logs/` 按既有惯例不入库）；`design.md` / `tasks.md` 的未提交改动是开工前既有（1.6 面），非本票产物。
- 未创建提交：`git log -1` 仍为 `493d7570`，工作树无 `git add`。
- 未跑根级 `pnpm test` / `check:all` / `pnpm -r typecheck`：按要求执行，消费包读数不受本轮影响。
- 边界审计：无跨边界隐藏依赖。`field()` 是纯投影方法，不把下游包的语义上推；`isDraftAtDefault` 是纯函数放在规格模块，未引入对展示层的反向依赖。

## 5. 必修项

### 阻断（0 条）

无。

### 承接（非本票阻断，须在后续票闭环）

| # | 项 | 证据 / 现状 | 承接动作 |
| --- | --- | --- | --- |
| R1 | `text` 可选、缺省退回已保存文本——**这是本票唯一残留的旧缺陷复制面** | 字段行 `draft = text ?? draftTextOf(value)`；类型面不阻止调用方只传 `value`。实测已出现一个真实占用：`dsh-session-notification/src/client/components/settings/notifications-section.tsx:316` 传 `value={numericDraftValue(volumeDraft)}`、不传 `text`，而其文件头注释自称「卡不持有第二份草稿真相…取 `state.field(field).text`（任务 1.7）」——注释与代码相左且编译通过 | ① 5.1 覆盖核对加一条静态断言：生产 `SettingsFieldRow` 调用点必须传 `text=`，且 `value=` 不得是草稿（`grep` + 人工逐点）；② 2.8 复审时点名核 `state.field` 消费；③ 三包迁移完成后把 `text` 翻成必填（届时可整体去 `isAtDefault` 回退支） |
| R2 | 消费包 `ConfigCardState` 夹具承接清单 | 回执点名 9 处，行号核对无误（cost-panel `add-instance-chain:236`、`delete-chain:269`、`settings:376`、`recovery-three-face:261`、`three-face-consistency:270`；open-design-mcp `parameters-section:83`、`settings-card:114`、`parse-preview:103`、`probe-result:103`）。受理时实数：其中 2 处已被并行 2.x 补齐（`three-face-consistency`、`settings.spec`），**仍缺 `field:` 7 处** | 2.2 / 2.6 / 2.9 各自收口时补齐；本票不动（边界正确） |
| R3 | `design.md` 的契约片段未同步 | `design.md:365-373` 的 `ConfigCardState` 无 `field`；`design.md:401` 仍写 `disabled = isAtDefault(spec, value)`；`SettingsFieldRow` 表无 `text` 入参 | 设计面就地更新（同一 spec 内），属文档面，非本票边界 |
| R4 | `EMPTY_FIELD_STATE` 分支零用例 | 未登记字段返回空草稿态（`plugin-config-page.tsx:164,318`），`grep` 无任何用例触达 | 建议二选一：改为未知字段抛错（与宿主 `form-model.ts:361` 「wiring mistake must not degrade into a silently inert control」同口径），或补 1 条用例把该防御位固定成显式契约 |
| R5 | `invalid` 面把守偏薄 | M3 只红 1 条；字段行「invalid 透传」是显式入参用例，不覆盖投影来源 | 5.1 覆盖矩阵里把「需求 8.2 越界阻塞」指向该条并注明单点把守 |

## 6. 对三个点名问题的答复

1. **投影真的随草稿重建**：是。`bind` 的 listener 在 `stage()` / `publish()` 时重跑 project，`fieldStates` 逐次重建；M1 变异 4 条转红，`state.value` 不动（M6 变异 5 条转红）。
2. **缺省 `text` 会不会让「忘记传 text」的调用方静默回到旧缺陷**：**会**，且这不是假想——已有一个在改的消费包正踩在这个缺省上（R1）。但这是 1.7 在「不许改消费包」边界下的让步，且回执把它作为取舍显式声明、判别力放在整页用例；本票范围内不构成阻断。真正的问题在于**不对称**：`ConfigCardState.field` 被设为必填、已让两包测试夹具编译失败，而缺陷发生地（字段行的取值位）反而留了可选回退。既然同一票已经制造了中间态红（按 6.4 口径可接受），把 `text` 设为必填在可行性上与 `field` 同级。建议按 R1③ 在消费包迁移完成后立刻收紧，不要长期停在可选。
3. **回退分支**：核实成立。初态取默认格式化文本、两旗标恒假；「编辑后随草稿走」是对任务原文的必要补全（否则回退分支里的卡编辑不可见，与 1.6「不可用分支不整页只读」冲突），回执 CONCERN 6 已声明，M5 两条用例把守。

## 7. 复核限制

- 消费包 `typecheck` 未复跑：两包正被并行代理整改，读数不可信；R2 的「仍缺 7 处」是文件级静态核对的结果，不是编译读数。
- 宿主侧只读比对 `form-model.ts`（`field()` / `resetField()` / `publish()`）与 `config-form.ts`，未改宿主。
