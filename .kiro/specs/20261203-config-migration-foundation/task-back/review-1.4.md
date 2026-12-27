---
STATUS: APPROVED
TASK: 1.4
RC: 0
EVIDENCE: 命令读数见本回执 §1（logs/ 不入库，不引日志）
---

## 变更摘要

- 第三轮复核 **APPROVED**。整改历史一行：首轮判驳（12.1 识别无落点）→ 第二轮判驳（引用名豁免把「收窄」写成「自造命中」）→ 本轮通过。
- 读数（评审者独立跑，本轮未改任何实现）：`pnpm -C packages/dsh-plugin-shared test` **RC=0 / 21 files / 264 tests**；包级 `typecheck` **RC=0**；`pnpm check:all` **RC=0 / 9 项全通过**（lint、fmt:check、check:repo、check:standards、check:gate、check:git、typecheck、test、build）。
- 判断顺序实测通过：构造 8 组取值直跑 `isCredentialShaped`，结果与条款逐条相符（T/F/F/F/T/T/F/F，**MISMATCHES = 0**），其中 `endpoint` + `see Bearer x in docs` 为 **false**（条款「首段是 `Bearer `」已落实）。
- 测试真伪复核通过：把实现回退到第二轮形态（旧顺序 + `Bearer` 用 `includes`）后**精确复现 5 failed / 259 passed (264)**，红点正是新增的 3 条引用名反例、1 条 `Bearer` 中段边界行与 1 条组件级用例；只回退 `Bearer` 口径则 1 红（边界行）
- 导出口径已收口：`src/client/index.ts` 不再导出 `isCredentialShaped`，README 回到 **+2 行**（两行消费包列均为 `—`，与三包零导入一致，`check:repo` RC=0 即等集证明）。
- 4.1 计数口径按控制器裁定复核：新增用例把「原生控件自身不占 `data-settings-reset`」「同级恰一枚」「该枚禁用」三件事分开断言，不是一条模糊断言。
- 遗留 6 条**非阻断**建议（2.x 前裁定），见 §7；无必修项余量。

## 证据明细

### 1. 机械读数（评审者复跑）

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | **RC=0**，Test Files 21 passed，Tests **264** passed（第二轮 257 + 7：表驱动 19→24 行 +5、计数用例 +1、组件级反例 +1） |
| `pnpm -C packages/dsh-plugin-shared typecheck` | **RC=0**（`tsc --noEmit` 无输出） |
| `pnpm check:all` | **RC=0**，9/9 通过（含 check:repo ↔ `R-2-CM-SHARE-4`、check:standards、build） |
| 焦点标记 | `.only(` / `.skip(` / `it.todo` 零命中 |
| 工作树 | 新增 3 文件（字段行 474 行 / 复位按钮 42 行 / 单测 577 行）+ 修改 4 文件（README +2 / index.ts +8 / `config-field-specs.ts` 注释 1 处 / stubs +177）；`tasks.md` 的改动是控制器裁定 |
| 评审未改实现 | 变异检查前备份、逐条还原，末次 md5 `b9a9c5b6cd7fbf03b167d61ec8a7ad31` 与备份逐字相同 |

### 2. 判断顺序（逐条实测，不采信注释）

源码 `settings-field-row.tsx:221-231` 现为：

```ts
if (text !== '' && hasCredentialValueSignal(text)) return true   // ③
if (!hasCredentialNameSignal(tokens)) return false               // 名字命中为假即假
const lastToken = tokens[tokens.length - 1]
if (lastToken !== undefined && REFERENCE_SUFFIXES.has(lastToken)) {
  return text !== '' && !isReferenceShapedValue(text)             // 引用名收尾并看取值
}
return true                                                       // 其余为真
```

实测方法：把 `settings-field-row.tsx:78-232` 的**源文件原文**（只补 `draftTextOf`）落成临时 TS 在 Node 里直跑，不重写逻辑：

| fieldName | value | 实测 | 期望 |
| --- | --- | --- | --- |
| `apiKey` | `''` | **true** | T（字段名信号仍生效，写通道凭据不落明文控件） |
| `displayName` | `'John Doe'` | **false** | F |
| `name` | `'工作账号'` | **false** | F |
| `extraPath` | `'/srv/a b'` | **false** | F |
| `secretName` | `'sk-live-123'` | **true** | T |
| `apiKeyEnv` | `'sk-live-123'` | **true** | T |
| `apiKeyEnv` | `'MY_KEY'` | **false** | F |
| `endpoint` | `'see Bearer x in docs'` | **false** | F（`Bearer` 不在首段） |

`MISMATCHES = 0`。条款三处对应：`R-2-CL-CFG-16` 的「豁免只收窄字段名触发」（第 2 行）、「`apiKeyEnv` 误填成 `sk-…` 落回遮蔽」（第 6 行）、「③ 独立成立，不受豁免影响」（第 1 行先判）。

### 3. `Bearer ` 首段 / `-----BEGIN ` 含 + 边界行真红

- 代码：`VALUE_PREFIX_MARKERS = ['Bearer ']` 走 `startsWith`；`VALUE_INLINE_MARKERS = ['-----BEGIN ']` 走 `includes`（`settings-field-row.tsx:115-118`、`:185-190`），与条款「取值的**首段**是 `Bearer `，或取值**含** `-----BEGIN `」一致。
- 边界行确实在表里：`settings-field-row.spec.tsx:569` `['endpoint', 'see Bearer x in docs', false]`。
- 「旧口径下会红」的核对（评审者独立做三组变异，每次改后还原并校验 md5）：

  | 变异 | 读数 | 红点 |
  | --- | --- | --- |
  | 回退到第二轮实现（旧判定顺序 + `Bearer` 用 `includes`） | **5 failed / 259 passed (264)**，RC=1 | 组件级「引用名收尾但无凭据词元」＋ `displayName`/`name`/`extraPath` 三行 ＋ `endpoint + see Bearer x in docs` 一行 |
  | 只回退 `Bearer` 口径 | 1 failed / 263 passed | 仅 `endpoint + see Bearer x in docs → false` |
  | 只回退判定顺序 | 4 failed / 260 passed | 组件级反例 ＋ 三行引用名反例（`endpoint` 行仍绿，证两条整改各自独立设防） |

  第一组与实现者回执的「RED 5 failed | 259 passed」逐字对上，失败点也落在它声称的那几条上。

### 4. 导出口径 / README / `config-field-specs.ts`

- **index.ts**：`git diff` 仅新增 `SettingsFieldRow`（含两个 type）与 `SettingsResetButton`（含一个 type），`isCredentialShaped` 已撤回、不再是入口值导出；用例从模块路径 import（`settings-field-row.spec.tsx:24-29`），不依赖公开面。
- **README**：回到 **+2 行**（`SettingsFieldRow` / `SettingsResetButton`），消费包列均登记 `—`。与三包实际零导入一致——SHARE-4 判的是「清单 vs 实际 import 等集」，`check:repo` RC=0 就是等集证明；两个名字在 `tests/` 下有引用，spec 面成立。
- **`config-field-specs.ts`**（1.3 的文件，`git diff` 1 处注释）：
  - **内容准确**：新注释写「仅对单行文本生效——可编辑 `kind: 'text'` 与只读展示项；布尔/有限集合/数字/多行即使标了也按原形态渲染」。核对代码：可编辑分支 `const secret = spec.kind === 'text' && (spec.secret === true || isCredentialShaped(...))`（`:404`）；只读分支 `spec.secret === true || isCredentialShaped(...)`，只读没有形态区分（`:365`）。两处都与注释相符。
  - **边界判定**：严格说越出 1.4 的 `_Boundary_`（该文件属 1.3，1.5 的边界才含它）。但它只改类型注释、不碰类型面与行为，且修的是 1.4 引入的语义（`secret` 只对单行文本生效），属「同一事实的就地修正」，不构成越界落地。建议控制器追认；若要严格落位，这条注释可由 1.5 承接（`_Boundary: … config-field-specs …`）。**定级：建议（不阻断）**。

### 5. 测试真伪

- 规模：本文件 **50 条** = 26 条 `it` + 1 条 `it.each` 的 **24 行**（19 行旧 + 5 行新）；全包 264 条 = 第二轮 257 + 7，对得上。
- 新增 4 条表驱动反例：`displayName/John Doe`、`name/工作账号`、`extraPath//srv/a b`（`:565-567`）与空值 `secretName`（`:561`）；新增组件级用例 1 条（`:515-522`，断言不换密码控件、无切换节点、文本字段收到 `John Doe`）。两者都会红，见 §3 表。
- 空值两行**已注明依据**：`:545-547` 写明「空串只掐取值信号、字段名信号仍生效」，并说明 `secretName + ''` 判假的原因（引用名收尾须并看取值）。不再是「焊成期望值而无依据」。
- 未发现把错误规则焊进用例的情况：旧口径下的 5 个红点全部是新增行，没有旧行因为「跟着实现漂移」而继续为绿。
- 覆盖面仍是分层合理的：形态分派用真实 DOM 语义断言（`select.options`、`textarea.value`、`role=switch` + `aria-checked`），事件走 React 合成路径，计数与切换标记各有显式断言。

### 6. 4.1 计数口径（按控制器裁定复核）

- 裁定：「不可用态保留一枚禁用复位按钮」。实现侧对应 `disabled = isAtDefault(...) || disabled`（`:470`），只读项不出按钮。
- 用例把三件事**分开**断言，不是一条模糊断言（`settings-field-row.spec.tsx:325-337`）：
  1. `[data-settings-field-label]` 恰 1 枚，且该标签节点**不带** `data-settings-reset`；
  2. 原生控件 `[data-settings-select]` **不带** `data-settings-reset`；
  3. 全页 `[data-settings-reset]` **恰 1 枚**，且 `disabled === true`。
- 计数用例同时扩到原生形态：`:310-323` 用「文本 + 数字 + 凭据 + 不可用 `select` + 只读」五行，断言 `labels.length === resets.length === 4`。原生形态的标签确实被计入分母，与宿主字段各占一枚的口径一致。
- 结论：实现者 CONCERNS ① 的疑虑（不可用态是否该移除按钮）按裁定不影响 4.1；用例测的正是「保留一枚 + 禁用」，两条判据没有互相顶替。

### 7. 遗留建议（非阻断，逐条给落点）

1. **`value` 传草稿还是已保存值**（props 文档仍是「命名空间段里的当前取值」）：需求 4.3 要求偏离即启用，正文明细里 `isAtDefault` 必须读草稿；而遮蔽判定希望用稳定信号。2.2 接法要固定为「`value` 传草稿，遮蔽判定用字段名 + 已保存值」；若需第二入参，属本组件的 props 面变更，另立票。落点：2.2 开工前。
2. **原生三形态无样式来源**（`select` / `textarea` / `Switch`）：需求 8.5 对它们没有可对齐的宿主声明，同页会与宿主文本字段的边框/圆角/字号不一致；`R-2-CL-CFG-14` 的「字段标签类次数 = 复位按钮次数」在真机上对这三种形态会少计（无宿主 `.label` 类）。已在回执 CONCERNS 3 与 tasks.md 4.5 第四项登记，需在 4.5 的差异条目里**点名这三种形态**的实机表现。落点：4.5 / 规则面（补 `.module.css` 与 CSS 份数守卫同批）。
3. **重复实例行的 DOM id**：`id` 取 `spec.field`（`:292`、`:311`、`:326`），实例卡内同一字段重复渲染会产生重复 `id`、label 关联断掉。落点：2.3 前给行加 id 前缀入参。
4. **`SettingsResetButton` 仍只在用例头注释里被点名**：其行为由字段行用例间接覆盖（禁用态、点击只 `onReset`），SHARE-4 的机械判据过，但没有直接 import 它的用例。落点：1.5（边界含测试面）。
5. **`SettingsSecretSpec`（只写凭据通道 + 「已配置」来源）**：宿主凭据只写，本组件的「已配置」取自命名空间取值，cost-panel 的 `apiKey` 会恒显「未配置」且 `onEdit` 会把键入值当命名空间草稿落盘。落点：2.2 开工前裁定（回执 CONCERNS 11 已登记）。
6. **需求 12.2（键值集合概览只列键名）**：本层八形态里没有该形态，落 4.4。落点：4.4。

### 8. 结论

三处自陈偏差经复核成立（空值口径的读法正确、两张限定词清单与引用名豁免逐字来自 `R-2-CL-CFG-16`、只文本形态参与遮蔽符合 8.1/8.2 的形态表），判断顺序、`Bearer` 首段口径、导出面与 README 登记、4.1 计数口径、测试真伪六项全部核过，命令读数全绿。无必修项余量，判 **APPROVED**；§7 六条留给 2.x / 4.5 / 1.5 的承接，不构成 1.4 的未完成。
