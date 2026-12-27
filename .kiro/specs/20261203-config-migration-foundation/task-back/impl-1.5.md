---
STATUS: DONE
TASK: 1.5
RC: 0
EVIDENCE: logs/impl-1.5-loop-red.log, logs/impl-1.5-loop-gate.log（logs/ 不入库，读数见正文 §8）
---

# 任务 1.5 实现报告：共享面单元测试

- 任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 第 40–48 行
- 边界（`_Boundary_`）：`registerBundleConfigPage`、`config-field-specs`、`SettingsFieldRow`
  （测试面按任务要求新增；`SettingsResetButton` 只有直接 import 的用例新增，组件本身未改）
- 需求：2.1、4.2、4.4、5.1、8.5、12.1

## 1. 任务摘要

本任务是「补测试 + 补 1.3 遗留的解析缺口」，没有重写 1.1/1.3/1.4 的实现：

1. **解析口径补缺（RED→GREEN，属 `config-field-specs` 边界）**：`parseDraft` 判空前
   `trim()`（判空口径与宿主 `settingsNumberField` / `settingsTextField` 对齐），纯空白草稿按
   `{ kind: 'clear' }` 记——数字不落成 `0`、单行文本不把空白写进配置；落进草稿的取值按形态分：
   单行文本去首尾空白，多行原文照存（`textarea` 没有宿主字段组件可比对，裁定见第 8 节）；
   数字再收窄到十进制字面量，`0x` / `0b` / `0o` 前缀与 `1e3` 指数写法不进草稿。这两条是 1.3
   提交说明里点明由 1.5 承接的。
2. **保存入参去重用例**：`fieldPaths` 同一路径重复登记只出现一次（首次声明顺序）。
3. **注册入口的映射补一条交叉用例**：两个包各用各的槽 key 与命名空间，取数只认命名空间
   （把包名当命名空间传会红）。
4. **`SettingsResetButton` 直接 import 的用例**（新文件）：文案/形态、计数标记常驻、
   `disabled` 透传、点击只回调一次、禁用态点击不回调。
5. **类型面守护**：`ConfigFieldBase.secret` 改用 `expectTypeOf` 断言（替换 1.3 评审点名的
   同义反复），遮蔽的实行为由字段行用例承接，注释里写明。
6. **字段行补两条缺口**：默认值 `false` / `0` 在行上也算默认态（守「字段行真接 `isAtDefault`」）、
   只读遮蔽项的切换节点不参与 4.1 计数。

1.3 / 1.4 已覆盖的「默认值比较」「越界解析」「复位启用态」「只读不计数」「遮蔽切换不改草稿」
未重复抄一遍，沿用既有用例；本报告第 3 节逐条给出承载位置。

## 2. 改动文件

| 文件 | 类型 | 说明 |
| --- | --- | --- |
| `packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts` | 修改（+30/−12 行，225 行） | `parseDraft` 补 `trim()` 判空与十进制字面量校验，多行取值不剪裁；模块头与函数注释同步口径 |
| `packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts` | 修改（+90/−5 行，275 行） | 新增 10 条用例（判空 trim / 单行剪裁 / 多行原文 / 十进制 / 去重），删 1 条无独立判别力的千分位与单位用例；`secret` 改为类型断言并注明遮蔽行为的承接方 |
| `packages/dsh-plugin-shared/tests/client/components/settings/settings-reset-button.spec.tsx` | 新增（102 行） | `SettingsResetButton` 直接 import 的 5 条用例 |
| `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx` | 修改（+28 行，605 行） | 新增 2 条（比较面 `false`/`0`；只读遮蔽项不计数），补 `ZERO_DEFAULT_SPEC` |
| `packages/dsh-plugin-shared/tests/client/behaviors/plugins-config-slot.spec.ts` | 修改（+27 行，229 行） | 新增 1 条双包映射交叉用例 |

未改：`docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`docs/limits/**`、`scripts/**`、
`docs/todo/**`；`settings-reset-button.tsx` / `settings-field-row.tsx` / `plugins-config-slot.ts` 的实现零改动。

## 3. 需求核对

| 需求 | 共享面落点 | 承载用例（文件：用例名） |
| --- | --- | --- |
| 2.1 卡序由宿主决定、注册经宿主按包配置槽 | 槽名常量 + 注册项无排序字段 + 包名/命名空间映射 | `plugins-config-slot.spec.ts`：「槽 key 取包名、取数用 profile 条目 id，注册项不带排序字段」（含 `order` / `priority` 缺席断言；1.1 起）＋本轮新增「映射：两个包各用各的槽 key 与命名空间，不串台」 |
| 4.2 默认值相等时复位按钮禁用 | `isAtDefault` + 字段行 `disabled` 判定 | `config-field-specs.spec.ts`：`isAtDefault · 默认值比较` 组（1.3 起，含「按值判而不是按真值判」）；`settings-field-row.spec.tsx`：本轮新增「比较面：默认值 false / 0 在行上也算默认态，复位按钮禁用」；`settings-reset-button.spec.tsx`：本轮新增「默认态禁用：disabled 透传到宿主按钮」 |
| 4.4 复位只回草稿、保存前不写盘 | 按钮只把意图交回调用方；字段行点击只调 `onReset` | `settings-field-row.spec.tsx`：「偏离态下复位按钮可点，点击只触发 onReset，不触发 onEdit」（1.4 起）；`settings-reset-button.spec.tsx`：本轮新增「偏离态可点：点击把复位意图交回调用方一次」「禁用态点击不触发回调」 |
| 5.1 不出现覆盖徽章 | 字段行 `overridden: false`、页面无徽章节点；偏离只用复位启用态表达 | `settings-field-row.spec.tsx`：「默认态下复位按钮常驻且禁用，宿主字段收到 overridden: false」（断言 `data-overridden=false` 且 `[data-host-field-badge]` 为 `null`；1.4 起） |
| 8.5 同形态几何一致 | 字段行一律走宿主字段组件 / 宿主元素，不自绘几何、无样式类 | `settings-field-row.spec.tsx` 的「控件形态分派」组（数字走宿主数字字段、布尔走宿主开关、有限集合原生下拉、多行 `textarea`；1.4 起）——本任务未新增自绘几何，故不新增大表 |
| 12.1 凭据默认遮蔽 + 显示/隐藏切换 | 类型面 `ConfigFieldBase.secret` + 字段行遮蔽派生与切换 | `config-field-specs.spec.ts`：本轮新增类型断言（`expectTypeOf<ConfigFieldBase>().toHaveProperty('secret')`、`ConfigFieldBase['secret']` = `boolean \| undefined`）；行为面由 `settings-field-row.spec.tsx` 的「凭据遮蔽」10 条 + 「isCredentialShaped 机械判据」24 行表驱动承接（1.4 起），其中「apiKey 只靠字段名也默认遮蔽并可切换」断言切换不触发 `onEdit`；本轮补「只读遮蔽项的切换节点不参与计数」 |

任务单列的「解析口径」两条无独立需求号，挂在 8.5 的形态面（值域）与 4.2 的比较面之间，
按 tasks.md 第 44 行的原文设防：`trim` 后判空 + 只收十进制。

## 4. RED 阶段输出

先写用例、后补实现。RED 读数（`logs/impl-1.5-red.log`）：

```
 Test Files  1 failed | 21 passed (22)
      Tests  6 failed | 276 passed (282)
RED_RC=1
```

6 条红全在 `config-field-specs.spec.ts` 的两组新用例，失败点逐条能点名：

| 用例 | 失败读数 |
| --- | --- |
| 数字：纯空白草稿按清除记，不落成 0 | `expected { kind: 'set', value: +0 } to deeply equal { kind: 'clear' }` |
| 文本：纯空白草稿按清除记，不把空白写进配置 | `expected { kind: 'set', value: '   ' } to deeply equal { kind: 'clear' }` |
| 多行：整段纯空白同样按清除记 | `expected { kind: 'set', value: ' \n\n ' } to deeply equal { kind: 'clear' }` |
| 文本：前后空白在写入前去掉，行内空白原样保留 | `expected { kind: 'set', value: '  hello  ' } to deeply equal { kind: 'set', value: 'hello' }` |
| 0x / 0b / 0o 前缀不进草稿 | `expected { kind: 'set', value: 16 } to be undefined` |
| 指数写法不进草稿 | `expected { kind: 'set', value: 1000 } to be undefined` |

其余新增用例（去重、双包映射、复位按钮、字段行两条）在 RED 阶段即绿：它们守护的是 1.1/1.3/1.4
已落地的行为，属回归保险，不是本次的实现缺口。**没有把现状写成期望值**：实现按需求补齐后才转绿。

## 5. 测试读数（末轮，代码最后一次改动之后重跑）

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | **RC=0，22 个文件 / 282 条用例全绿**（本任务前 21 文件 / 264 条；+1 文件 / +18 条） |
| `pnpm -C packages/dsh-plugin-shared typecheck` | **RC=0**（`tsconfig.json` 的 include 含 `tests/**`，类型断言受 tsc 守护） |
| `pnpm lint` | **RC=0** |
| `pnpm fmt:check` | **RC=0**（696 文件） |
| `pnpm check:all` | **RC=0，9/9 项通过**（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build；组内 `dsh-plugin-shared test` 读数同为 22 files / 282 tests） |

**类型面守护的实测**（不是只看注释）：临时把 `ConfigFieldBase.secret` 改名为 `secretRenamed`，
跑包级 `typecheck`（`tsconfig` 的 include 含 `tests/**`）得到 **RC=2 与 7 条错误**：字段行
`(365,41)` / `(404,48)` TS2339，`config-field-specs.spec.ts` `(91,52)` TS2345、`(92,34)` TS2339、
`(100,7)` TS2353，`settings-field-row.spec.tsx` `(116,3)` / `(125,3)` TS2353；恢复原文后重跑
`typecheck` RC=0，文件 md5 与基线一致。探针日志 `logs/impl-1.5-loop-probe.log`。

## 6. CONCERNS

1. **修的是 1.3 的实现缺口，不是测试迁就现状**：`trim()` 与十进制字面量校验落在
   `config-field-specs`（本任务 `_Boundary_` 之内），已按「先红后绿」补齐；1.3 评审的
   建议 2/3 与提交说明点名的「1.5 承接」在此收口。
2. **`multiline` 落库取原文**（评审裁定 A）：`trim` 只用于判空（纯空白仍按 `clear` 记），
   首尾空白按原样落库——多行是原生 `textarea`，宿主没有可比对的字段组件，「与宿主对齐」
   不适用；原文编辑器（YAML/JSON）按逐字保真，需求 12.3 只谈遮蔽、没有授权改落库字节。
   反向用例「多行：首尾空白不做剪裁，原文照存」守着；旧的「多行被 trim」断言已删除。
3. **十进制收窄比宿主更严**：宿主 `settingsNumberField` 的 `Number(text)` 同样接受
   `0x10` / `1e3`；本任务按 tasks.md 第 44 行「数字只收十进制字面量」收紧。因此 8.5 的
   「与宿主字段声明一致」在数字字面量这一维上是有意的更严，不是偏离。
4. **`isAtDefault` 不做 trim 归一**（评审裁定 B，已核销）：写入口 `parseDraft` 判空前 `trim()`，
   宿主 `plan()` 落库的 `set.value` 已是归一后的值，行上读的是宿主已接受的快照
   （`state.value`），不是用户正在敲的草稿——本页写出→读回的闭环两侧都已收口。残余仅两类
   极窄形状：1.5 之前写入的旧值、带外写入（手改 `cordis.patch.yml` 等）；且只有「文本默认值
   为空串、存储值纯空白」这一形状会把默认态误显成偏离，点一次复位即回默认（`onReset` 只调
   `resetField`，不写盘）。故实现零改动。
5. **类型断言在运行期恒真**：`expectTypeOf` 只由 `tsc --noEmit` 承担判别力，`vitest run`
   不报类型错。回执第 5 节的探针即为此留证；若后续把 `tests/**` 移出 typecheck 范围，
   这条守护会静默失效。
6. **两处轻微重叠是有意的**：`settings-reset-button.spec.tsx`（直测按钮）与
   `settings-field-row.spec.tsx`（测行）都覆盖「禁用态 / 点击只回调」，前者是任务点名要的
   直接 import 用例，后者守字段行的接线，不合并。
7. **8.5 的几何一致性没有像素级用例**：共享面只保证「一律用宿主字段组件 / 宿主元素、不自绘
   样式类」，跨包的真机对照按 spec 的 E2E/UI 人工核对项执行，不在单测层假装覆盖。

## 7. 证据

- RED：`logs/impl-1.5-red.log`（`RED_RC=1`，`6 failed | 276 passed (282)`）
- GREEN：`logs/impl-1.5-green.log`（`TEST_RC=0`，`22 passed (22)` / `282 passed (282)`）
- 门禁末轮：`logs/impl-1.5-final.log`（`TEST_RC=0` / `TYPECHECK_RC=0` / `LINT_RC=0` /
  `FMTCHECK_RC=0` / `CHECK_ALL_RC=0`）与 `logs/impl-1.5-gate.log`（`check:all 通过（9 项）`）
- 评审后回环：`logs/impl-1.5-loop-red.log`（`RED_RC=1`，`1 failed | 281 passed (282)`）、
  `logs/impl-1.5-loop-green.log`（`TEST_RC=0`，22 / 282）、`logs/impl-1.5-loop-gate.log`
  （`CHECK_ALL_RC=0`，9 项）、`logs/impl-1.5-loop-m6.log`（M6 变异，`4 failed | 278 passed`）、
  `logs/impl-1.5-loop-probe.log`（类型探针，RC=2 / 7 条）
- 类型面探针：见第 5 节末段（临时改名 → RC=2 / 7 条错误；已恢复源码、md5 与基线一致）
- `logs/` 按 `.git/info/exclude` 不入库，读数已写进本回执正文。

## 8. 评审后回环（裁定 A/B 与 S1–S3）

评审结论 APPROVED、必修 0 条（`task-back/review-1.5.md`）；控制器对两处疑点做裁定，并点名三条
建议。本轮回环只动这几处，不扩大边界。

### 8.1 裁定 A：`multiline` 的 trim 回退

- 实现：`parseDraft` 把 `text` 与 `multiline` 拆开——单行文本 `{ kind: 'set', value: trimmed }`，
  多行 `{ kind: 'set', value: text }`；判空仍用 `trim` 结果，纯空白多行照旧记 `clear`。
- 依据：宿主没有可比对的多行字段组件，「解析口径与宿主对齐」不适用于多行；需求 12.3 只谈
  遮蔽，没有授权改落库字节；原文编辑器（YAML/JSON）按逐字保真。
- 用例：删掉原来断言「多行被 trim」的那一半（原在「文本：前后空白在写入前去掉…」内），新增
  「多行：首尾空白不做剪裁，原文照存」（`'  x\ny  '`、`'\n  {"a": 1}\n'` 原样落库）；同一事实
  只留一种期望，旧的 trim 断言不做注释式保留。
- 先红后绿：新用例先落 → **RC=1，`1 failed | 281 passed (282)`**，失败读数
  `expected { kind: 'set', value: 'x\ny' } to deeply equal { kind: 'set', value: '  x\ny  ' }`
  （`logs/impl-1.5-loop-red.log`）；改实现后 22 文件 / 282 条全绿。

### 8.2 裁定 B：`isAtDefault` 不加 trim

按评审 §5.b 的调用链结论就地改写 CONCERNS 第 4 条（见第 6 节）：写入口 `parseDraft` 已做
normalize，行上比的是宿主已接受的快照，残余只有「1.5 前旧值 / 带外写入」两类极窄形状。
实现零改动、用例零新增。

### 8.3 S1–S3

| # | 处理 |
| --- | --- |
| S1 | `settings-field-row.spec.tsx` 的注释改成它真正守的坏实现（把 `true` / `1` 硬编码成默认态，即评审的 M6），并注明 `!value` 的守卫在「默认态下复位按钮常驻且禁用」那条（默认值非空）。夹具未动、未新增用例。自测 M6 变异：`4 failed \| 278 passed`，其中「比较面…」变红；源码还原后 md5 与基线 `b9a9c5b6…` 逐字相同（`logs/impl-1.5-loop-m6.log`）。 |
| S2 | 删除「带千分位分隔符或单位的不进草稿」：`Number('1,000')` / `Number('42ms')` 本来就不是有限值，同族判据由「非有限值返回 undefined」覆盖，它不担十进制收窄的判别力。 |
| S3 | `:172` 改名为「单行文本与多行文本收任意内容（首尾空白口径见 trim 组）」。 |

第 4 节的 RED 表保留首次 RED 时的用例名原文；其中「文本：前后空白在写入前去掉，行内空白
原样保留」在本轮拆成「单行文本：前后空白在写入前去掉，行内空白原样保留」与「多行：首尾空白
不做剪裁，原文照存」两条。

### 8.4 回环读数（代码最后一次改动之后重跑）

| 命令 | RC | 计数 |
| --- | --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | 0 | 22 文件 / **282 条** |
| `pnpm -C packages/dsh-plugin-shared typecheck` | 0 | — |
| `pnpm lint` | 0 | — |
| `pnpm fmt:check` | 0 | 696 文件 |
| `pnpm check:all` | 0 | **9/9 项** |

条数仍是 282：新增「多行：首尾空白不做剪裁，原文照存」1 条、删除「千分位 / 单位」1 条，净 0。
