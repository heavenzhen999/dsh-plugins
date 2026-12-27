---
STATUS: REJECTED
VERDICT: REJECTED
TASK: "1.6 共享面补口：标签取词键、深路径字段与只读态"
RC: 0
EVIDENCE: task-back/review-1.6.md
---

# review-1.6 · 共享面补口：标签取词键、深路径字段与只读态

评审方式：独立取证。不采信回执读数，自行跑命令、自行读实现、再做变异自证；
实现者回执只当上下文。

## 1. 机械读数

| 检查 | 命令 | 读数 |
| --- | --- | --- |
| 共享包测试 | `pnpm -C packages/dsh-plugin-shared test` | 22 files / **303 tests 全绿**，`RC=0` |
| 共享包类型 | `pnpm -C packages/dsh-plugin-shared typecheck` | `RC=0` |
| 全仓类型 | `pnpm -r typecheck` | **10/10 通过**，`RC=0`（回执里 session-notification 的 `label` 已被控制器改掉，本评审复跑确认） |
| 占位标记 | diff 新增行 grep `TBD\|TODO\|FIXME\|HACK\|XXX` | 0 命中 |
| 测试跳过 | diff 新增行 grep `\.only\|\.skip\|it\.todo` | 0 命中 |
| 硬编码凭据 | diff 新增行 grep 密钥模式 | 0 命中 |
| 边界 | `git status` / `git diff --stat` | 源码仅 `packages/dsh-plugin-shared/**`（README 属并行文档任务，按题面不计） |

## 2. 判据 → 实现位 → 用例

| 判据 | 实现位 | 用例（实跑通过） |
| --- | --- | --- |
| `label→labelKey`、`hint→hintKey`、`options[].label→options[].labelKey`，规格无成品文案 | `config-field-specs.ts:47,49,72` | `config-field-specs.spec.ts`「标签与说明没有成品文案位（类型面锁住）」「下拉项同样按取词键携带」 |
| 渲染期由注册项的 `t` 取词，语言切换即换词 | `plugin-config-page-text.ts` 新增 `configFieldText`；`settings-field-row.tsx` 必填 prop `t` | `settings-field-row.spec.tsx:498,508`；`plugin-config-page.spec.tsx:729`（真实注册入口 → 卡 → 字段行，断言英文标签无中文字符） |
| 缺键不上屏键名 | `configFieldText`：`t(key)===key → ''` | `settings-field-row.spec.tsx:459,474,526` |
| `path?: readonly string[]`，缺省 `[field]` | `config-field-specs.ts:57,224 fieldPathOf` | `config-field-specs.spec.ts`「缺省取 `[field]`」「显式 `path` 原样返回」「宿主转换表仍按单段 `field` 登记」 |
| 投影读面：`value` / `base` / `user` 三处按 `path` 摊平，`status`/`writable`/`revision` 透传 | `plugin-config-page.tsx:210-244`（`flattenLayer`×2 + `flattenPresence`，`...snapshot` 透传其余） | 「快照把嵌套取值摊成模型可读的字段面：value / base / user 三处都摊」「叶值缺失时该字段在摊平面上缺席」 |
| 写入面：单段 op 还原深路径 op，`revision` 透传，浅路径/已深路径原样 | `plugin-config-page.tsx:234-242` | 「写入把单段 op 展开成深路径 op…」（含 `revision=7` 透传断言） |
| 草稿语义不变：编辑不写盘、点保存一次深路径写、复位只改草稿 | 模型建在投影 scope 上（`plugins-config-slot.ts:90-95`），不碰宿主 `SettingsFormModel` | 「编辑只进草稿…」「点保存才写入…（一次 mutate，`a.b.enabled`）」「复位只改草稿…（深路径 unset）」 |
| `fieldPaths` 全段 + 全段去重 | `config-field-specs.ts:239-252`（`JSON.stringify(path)` 去重） | 「深路径项按 `path` 出全段路径」「同一深路径重复登记只出现一次」「编辑过的可编辑路径都在列表里」 |
| `writable` 就绪分支取 `shell.writable` | `plugin-config-page.tsx:281` | 「宿主文档不可写时…为假」「可写时为真」 |
| `writable` 回退分支取真 | `plugin-config-page.tsx:329` | 「回退分支…状态位取真，不把整页渲染成只读」 |

## 3. 变异自证（cp → 改 → 跑 → cp 回 → md5 比对）

每个变异都跑全包测试；复原后逐文件核 md5 与变异前一致，最后复跑基线回 303 绿。

| # | 变异 | 期望 | 实测 |
| --- | --- | --- | --- |
| A | 只摊 `value`，`base`/`user` 原样透传（题面点名变异①） | 红 | **1 failed**：「快照…三处都摊」 |
| B | `mutate` 去掉单段→深路径还原 | 红 | **3 failed**：投影写入、点保存、复位 unset |
| C | 字段行把 `labelKey` 直接当文案上屏 | 红 | **8 failed**（含语言切换、中文标签、缺键） |
| D | `fieldPaths` 落回 `[spec.field]`（漏深路径） | 红 | **2 failed**：深路径全段、去重组 |
| E | `FormConfigPage` 的 `writable` 硬编码 `true` | 红 | **1 failed**：不可写断言 |
| F | `configFieldText` 缺键返回键名 | 红 | **3 failed**：原因/标签缺键组 |

复原核对（= 变异前）：
`plugin-config-page.tsx ba557e3cc07c9979d61e84eab7b29d4a`、
`settings-field-row.tsx ee825bc4a96335fda19eb2485aa2b84c`、
`config-field-specs.ts 00aba11c4c4722c6c9c80567a9299607`、
`plugin-config-page-text.ts 7182899ff3c8c2271e708c682872bb54`
（未用 `git checkout --`）。

**结论**：题面要求的两个变异（A、B）均变红 → 投影层的读摊平与写展开都是被测住的真实实现，
不是摆设。

## 4. 旧契约残留核对

| 旧面 | 核对 | 结果 |
| --- | --- | --- |
| `spec.label` / `spec.hint`（成品文案位） | `grep -rn "spec\.label\b\|spec\.hint\b" packages/dsh-plugin-shared/src` | 0 命中 |
| `options[].label` | `config-field-specs.ts` 已改 `labelKey`；类型面锁住 | 干净 |
| `labels.reasons` / `disabledFallback` | 声明与调用点均已删 | 干净 |
| 消费包调用点 | `pnpm -r typecheck` 10/10 | 干净 |
| 投影层 `status`/`writable`/`revision` | `...snapshot` 只覆盖 `value`/`base`/`user` 三键 | 干净 |

## 5. 边界

- 本票源码改动：`packages/dsh-plugin-shared/src` 5 个文件 + 该包 4 个测试文件。**在边界内**。
- `packages/dsh-plugin-shared/README.md` 的未提交改动：题面已声明属并行文档任务，**不计入本票**，也未见 1.6 触碰。
- `.kiro/specs/**/tasks.md` 有改动（新增 1.6、勾选 2.1/2.5）：属控制器动作，回执自称未碰且无提交；**不归 1.6**，但按规定报出。
- 三个消费包：`dsh-session-notification/.../notifications-section.tsx:82` 的 `label→labelKey` 是控制器代办（题面已注明），复跑 `-r typecheck` 确认未引入别的问题；cost-panel / open-design 的改动属 2.1/2.5/2.8，不是 1.6 所为。
- 未改宿主 `~/Workspaces/deepseek-harness`（只读查阅 `form-model.d.ts/.js`、`config-form.ts` 取证）。

## 6. 必修项

### 阻断（本票须改）

1. **`placeholder?: string` 仍是规格里的成品文案位，且真的上屏。**
   - 位置：`src/client/components/settings/config-field-specs.ts:75`（`kind:'text'` 分支声明）；`src/client/components/settings/settings-field-row.tsx:453`
     把 `spec.placeholder` 原样交给宿主 `SettingsValueField` 渲染。
   - 为什么阻断：任务原文是「字段规格的文字面一律按『键』携带……规格里不再出现任何一句成品文案」，且本票承载需求 11.1
     （可见文案必须能在该包字典逐条查到）。`placeholder` 是同一张规格上仅剩的文字面，绕过了 `t`：任何包写一句中文
     `placeholder` 都能通过 `tsc`，语言切换不生效、字典里查不到——正是本票要堵的那类洞。它还没有被任何用例锁住（变异
     C/F 都不覆盖它）。
   - 可执行整改：`placeholder?: string` → `placeholderKey?: string`；渲染处改
     `configFieldText(t, spec.placeholderKey)`（缺键即空，沿用既有通道）；补两条用例：
     ① 类型面 `@ts-expect-error` 锁 `placeholder`（与 label/hint 同法）；
     ② 渲染面断言 `placeholderKey` 经 `t` 取词、缺键时控件不带占位文案。
     若确认近期无人需要占位文案，删除该字段亦可（须说明后续需要时再按 key 引入）。

### 承接（非本票阻断，但特性级校验前须有人落）

2. **design.md 与实现漂移（`.kiro/**` 不在本票边界，须设计面/控制器就地改）**：
   `ConfigFieldSpec` 片段仍写 `label`/`hint`/`options[].label`；`fieldPaths(specs): readonly string[]` 签名未随全段路径更新；
   `path` 与 `projectConfigScope` 投影层未进 design。不补则在 feature 级校验时 spec 与实现自相矛盾。
3. **`fieldPaths` 无生产消费点**：宿主 `SettingsFormModel.plan()` 自己按草稿算编辑路径，`fieldPaths` 目前只被测试调用
   （1.2 起既有，非本票引入）。深层行为因此只由测试守护，需求 3.3 的「保存路径全集」并未真接进保存链——由设计面裁定
   是接线还是标注为预留导出。
4. **投影覆盖 `value[field]` 为叶值**：深路径项按首段登记时，卡面读到的是叶值，父对象不再可读（回执 CONCERNS 3）。
   建议在 `ConfigCardState.value` 契约或设计面写明；`dsh-session-notification` 现有 `configValuesOf` 以对象读
   `raw[kind]`，2.9 改卡时必须按叶值读，否则会静默回落默认值。
5. **测试名过强（Suggestion）**：`config-field-specs.spec.ts`「不同深路径即使首段相同也各留一条」的夹具首段其实是
   `completed` / `question`（不同首段），并未覆盖「首段相同、`field` 不同」（如 `field:'completedEnabled'` +
   `path:['completed','enabled']`）。改名或换夹具，否则名实不符。

## 7. 判断项结论

- **`writable` 回退分支取真：正确。** 该分支（命名空间不可用 / 注册期无 `configForms`）不挂宿主表单、不含保存行，
  `writable` 只被卡用来门控编辑控件；取假会把整页变成禁用态，直接违背 design「配置命名空间解析」的
  `unavailable → 回退默认值 → 非启用字段保持可编辑 不抛错`（design.md:235-236）与需求 3.4。就绪分支才是唯一有写入
  通道的分支，那里逐字取 `shell.writable` 已由用例守。
- **草稿语义：未被绕过。** 卡只拿到 `actions.edit/reset/save`，写入唯一入口是宿主模型的 `mutate`；实现没有让深路径项
  直连 scope。变异 B 变红进一步证明「保存时才发一条深路径 op」是真实路径。
- **键化：不彻底。** 三处枚举的改法与取词通道都对，但 `placeholder` 漏网（见阻断项 1）。

## 8. 一句话

投影层、草稿语义、`fieldPaths`、`writable` 都有真实实现与被证伪的用例撑着；唯一挡住结论的是共享字段规格上
还剩 `placeholder` 这一个成品文案位，它会上屏、会绕过 `t`、且无用例锁住。
