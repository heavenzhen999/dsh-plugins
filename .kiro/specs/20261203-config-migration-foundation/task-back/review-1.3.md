---
STATUS: APPROVED
TASK: 1.3
RC: 0
EVIDENCE: task-back/review-1.3.log
---

## 变更摘要

- 判定 APPROVED：主产物 `config-field-specs.ts`（204 行）与 17 条单测成立；两处承接改动是纯搬迁，逻辑与搬走前逐字对得上，无第二份同源实现；四条指定命令由评审者独立复跑，RC 全 0（13:25–13:26，晚于最后一次代码改动 13:21:44）。
- 判别力：评审者把模块复制到 `/tmp` 做变异（工作树零改动），逐条点名会红的用例；实现者报告的两条探针按其原文变异后可逐字复现（1 红 / 2 红，用例名一致）。
- 偏差：`toHostFieldSpec` 单参成立（宿主 `SettingsFieldSpec` 只有 `field` / `format` / `parse`，`form-model.d.ts:66-76`，无 label 位，`labels` 参数无处可去）；`isAtDefault` 的 `null` 按 design 字面（「`undefined` 视同默认值」）；`defaultValuesOf` 搬入与 design 给该文件的定位「字段规格类型、**默认值登记**、取值比较」一致。
- 非阻塞缺口：`secret` / `disabledReasonKey` 那两条断言是对本地字面量的同义反复，运行时改坏零红，只有 tsc 拦得住（实测删 `secret?: boolean` → vitest 17 passed、tsc TS2353 + TS2339 RC=2）。遮蔽的实行为属 1.4（`tasks.md:33`）与 1.5（`:40`），故不阻断。
- 证据新鲜度：`.log` 首行为 RED、末行为 EXIT；评审者在代码未改动的前提下复跑全部四条命令，读数与报告一致（Tests 214、20 files）。

## 证据明细

### 机械检查

| 项 | 结果 |
| --- | --- |
| 回归 | PASS：`pnpm -C packages/dsh-plugin-shared test` → Test Files 20 passed，Tests 214 passed，RC=0（+17 条对得上） |
| 静态 | PASS：包级 `typecheck` RC=0；根 `pnpm lint` RC=0；`pnpm fmt:check` RC=0（692 文件） |
| 残留标记 | CLEAN：四个改动文件对 `TBD\|TODO\|FIXME\|HACK\|XXX\|.only(\|.skip(\|it.todo` 零命中 |
| 密钥 | CLEAN：`sk-` / `ghp_` / `PRIVATE` 模式零命中；模块只 import `type`，无运行时依赖 |
| 边界 | WITHIN：新增 2 文件在 `settings/config-field-specs.ts` 与其单测；改动 2 文件是父口径允许的「搬走后原地改成从新模块导入」，diff 只有删除 + import / `export type ... from`，无其它文件 |
| 边界审计 | CLEAN：未把下游行为推进本模块也未新增隐藏耦合；`config-field-specs` 不 import 任何同包模块（无环），`plugin-config-page` → `config-field-specs` 单向 |
| RED | VERIFIED（带注记）：RED 本身是「模块缺席」的导入红，报告未隐讳；判别力另以探针补齐，并由评审者复现（见下） |

### 1. 判别力（评审者独立变异，模块副本在 `/tmp/rv13`；基线 17 passed）

| 变异 | 红掉的用例（点名） | 读数 |
| --- | --- | --- |
| `isAtDefault` 恒真（`return true`） | 偏离态为假；按值判而不是按真值判：默认值 `false` / `0` 也算默认态 | 2 failed / 15 passed |
| `isAtDefault` 真值判 `if (!value) return true`（**报告 PROBE A 原文**） | 偏离态为假 | 1 failed / 16 passed（与报告一致） |
| 越界放行（删 `min` / `max` 两行） | 数字：越界（低于 `min`、高于 `max`）返回 `undefined`（`'4'` 与 `'301'` 各咬一侧） | 1 failed / 16 passed |
| `fieldPaths` 只看 `spec.field` 有没有填（**报告 PROBE B 原文**） | 只读展示与分组标题不进保存路径（即使它们带了 `field`）；编辑过的可编辑路径都在列表里，列表外没有别的路径 | 2 failed / 15 passed（与报告一致） |
| `hostFieldSpecsOf` 只看 `spec.field` 有没有填 | 八形态可构造：只有五种可编辑形态进宿主转换表，只读展示与分组标题不进 | 1 failed / 16 passed |
| 删 `ConfigFieldBase.secret` 类型位 | **运行时零红**（17 passed）；只有 tsc 红：`spec-d.spec.ts(86,7)` TS2353、`(90,19)` TS2339，RC=2 | vitest 17 passed / tsc RC=2 |

结论：默认比较两向、越界两向、形态过滤、枚举、布尔、空草稿清除都有能红的用例；唯一无运行时用例的承重项是「`secret` 随规格携带」（补救见建议 1）。

### 2. 搬家是否留下第二份同源实现

- `grep -rn 'function parseDraft\|function hostFieldSpecsOf\|function draftTextOf\|function defaultValuesOf\|function isAtDefault\|function fieldPaths\|export type ConfigFieldKind' packages/` → 每条定义只有 `config-field-specs.ts` 一处。
- `plugins-config-slot.ts`：删掉 `hostFieldSpecsOf` / `parseDraft` 两份定义（−45 行），改为 `import { hostFieldSpecsOf, type ConfigFieldSpec }`，另加一行 `export type { ConfigFieldBase, ConfigFieldKind, ConfigFieldSpec } from '../settings/config-field-specs.ts'`（既有导入路径不破）。
- `plugin-config-page.tsx`：删掉规格类型、`draftTextOf`、`defaultValuesOf`（−39 行），改为 `import { defaultValuesOf, draftTextOf, type ConfigFieldSpec }` + 一行 `export type ... from './config-field-specs.ts'`。
- 导出面：`ConfigFieldBase` / `ConfigFieldKind` / `ConfigFieldSpec` 可从三个模块到达（`config-field-specs` → `plugin-config-page` → `plugins-config-slot` → `client/index.ts`），但都是同一份声明的 `export type ... from` 链，不是两处定义；`index.ts` 未改，公共面逐字不变。
- 搬迁保真：旧 `hostFieldSpecsOf` 的 `kind === 'group' || kind === 'readonly' || field === undefined` 与新 `isEditableFieldSpec` 等价；旧 `parseDraft` 与新实现逐分支相同；旧 `draftTextOf` 相同。`defaultValuesOf` 的纳入规则由 `!('defaultValue' in spec)` 改为按形态判——只在「运行期非法形状（可编辑形态却缺 `defaultValue`）」上产生差异，类型上不可达，见 FYI 4。
- 生产消费者：`hostFieldSpecsOf`（slot `:90`）、`defaultValuesOf`（page `:183`）、`draftTextOf`（page `:237`）已接通；`isAtDefault` / `fieldPaths` / `toHostFieldSpec` 目前只有测试与模块内部使用者（1.4 / 1.5 承接）。

### 3. 八形态覆盖（需求 8.1 / 8.2）

- `readonly` / `group`：`isEditableFieldSpec` 按形态排除；`hostFieldSpecsOf` 与 `fieldPaths` 都走它；`defaultValuesOf` 也走它。用例 `SPECS` 刻意给 `version` / `legacy` 填了 `field`，断言 `hostSpecs.map(field)` 与 `fieldPaths` 都不含它们——过滤是「按形态」而不是「按有没有 `field`」，这两条在变异下会红（上表第 4、5 行）。
- `select`：`parseDraft` 只接受 `options` 里登记过的 `value`；用例覆盖 `'second'` 通过、`'third'` 返回 `undefined`。
- 数字上下界：`min` / `max` 双向校验，边界值本身可接受（5 / 300 通过，4 / 301 拒绝）；`Number.isFinite` 挡掉 `abc` / `Infinity` / `NaN`。
- `secret`：类型上随规格携带；`toHostFieldSpec` 只产出宿主契约的三个键，标记不被写进宿主表（宿主类型也没有该位），原规格对象上仍可取——遮蔽的消费者是 1.4 的字段行读原规格。用例对「转换后仍可取」的写法是对本地字面量断言，判别力为零（建议 1）。

### 4. 偏差判定

1. **`toHostFieldSpec` 单参 vs design `(spec, labels)`（design `:421`）——理由成立。** 宿主 `SettingsFieldSpec` 实测只有 `{ field, format, parse }`（`.../lib/types/settings-form/form-model.d.ts:66-76`），`parse` 只收 `text`，`format` 只收 `value`；design `:395` 的 `labels` 是 `SettingsResetButton` 的 props，与这里不是同一处。单参实现是唯一可行且不撒谎的形态，报告 CONCERNS 1 已登记。遗留：design 文本仍写两参，属文档面待收口（FYI 3，不在本任务边界内改）。
2. **`isAtDefault(null)` 判为偏离 —— 符合 design 字面。** design 「`undefined` 视同默认值」只说 `undefined`；需求 4.2 的判据是「取值**等于**默认值」，`null !== 默认值`，故按钮可点不违反字面。与草稿面 `draftTextOf(null) → ''`（渲染成空、看起来是默认）存在观感不一致，报告 CONCERNS 3 已登记并预留 1.4 复核（FYI 2）。
3. **`defaultValuesOf` 搬入 —— 与设计文件结构不冲突。** design File Structure Plan 给该文件的定位是「字段规格类型、默认值登记、取值比较」，默认值表正是此位；design 的组件小节没有逐字列这个名字，属「清单没写全」而非「禁止」。搬迁后 page 只 import，避免第二份默认值口径（FYI 4 的差异项在此）。
4. **保存只写编辑过的路径（需求 3.3）**：本模块不产生写入计划，`fieldPaths` 只给可写路径全集，且模块里不存在「整组 unset」的入口；真正「只写 staged」的执行者是宿主 `SettingsFormModel`（报告 CONCERNS 2）。该可观察项的端到端断言由 1.5 承接（`tasks.md:39`「保存入参路径三条」），本任务不重复（FYI 5）。

### 5. 证据面

- 报告的两条探针**可复现**：按报告原文变异（`if (!value) return true`、`fieldPaths` 只看 `field`），读数与用例名逐字一致（1 红 / 2 红）。评审者另加三种变异（恒真、越界放行、`hostFieldSpecsOf` 只看 `field`）均能点名红掉的用例（上表）。
- RED 阶段是「测试先写、模块缺席」的导入红，不是断言零红；报告在 `impl-1.3.md`「RED 证据」里明说了失败原因唯一是模块不存在，未把导入红说成行为红，且另附探针补判别力——按协议 RED 判 VERIFIED（带注记）。
- 读数一致性：评审者复跑的 Tests 214 / 20 files、typecheck / lint / fmt RC=0 与报告逐项相同；工作树在当前状态下无本任务之外的改动（`git status --short` 只有 2 个 M、2 个新文件与 `impl-1.3.md`）。

### 评审者提出的建议项（非阻塞）

1. **建议**：把 `config-field-specs.spec.ts:80-92` 的两条同义反复断言换成有判别力的形式——例如类型面用 `expectTypeOf<ConfigFieldBase>().toHaveProperty('secret')`（或 `satisfies` 断言），并在心里记下「遮蔽行为」由 1.4 的「切换不改草稿」与 1.5 的「遮蔽切换」用例承接；否则 `secret` 只有 tsc 单点守护。
2. **建议**：`parseDraft` 的空草稿判定与宿主同类字段不一致——宿主 `settingsNumberField` / `settingsTextField` 先 `trim()` 再判空（`lib/index.js:6910-6922`、`:6933-6943`），本模块用裸 `text === ''` 且文本形态原样写入。后果：纯空白草稿在数字形态落成 `0` 或越界 `undefined`（宿主会按清除记），在文本形态把空白写进配置。若要贴齐宿主口径，`trim()` 后判空即可；若有意保留原文，建议在模块注释里写明这处差异与理由。
3. **建议**：`number` 形态的 `Number(text)` 接受 `'0x10'`、`'1e3'`；当前只靠 `min` / `max` 挡，未设界的字段会落进十六进制/科学计数法取值。若目标表单只收十进制数字，建议加一条字符白名单或改为 `Number.parseFloat` + 校验（属 1.4 / 2.x 的形态细化面可选做）。
4. **建议**：`fieldPaths` 的「重复路径只留首次出现」无用例；1.5 补「保存入参路径三条」时顺带覆盖，可省一条回归风险。

### FYI

1. `secret` / `disabledReasonKey` 的断言是同义反复：删掉 `ConfigFieldBase.secret` 运行时 17 条全绿，只有 tsc 红（TS2353 / TS2339）。守护是有的，只是不在测试层。
2. `isAtDefault(null) === false` 与 `draftTextOf(null) === ''` 并存：段值是显式 `null` 时，控件看着是空（默认）而复位键可点。design 字面支持现状，1.4 若实测出现再回本节调整。
3. design `:421` 仍写 `toHostFieldSpec(spec, labels)`，与实现（单参）不符；属已批准文档的收口项，不在本任务边界内。
4. `defaultValuesOf` 的纳入规则从 `'defaultValue' in spec` 改为按形态判：运行期若出现「可编辑形态但缺 `defaultValue`」的非法形状，旧实现跳过、新实现登记 `undefined`。类型上不可达，无实际影响。
5. `fieldPaths` / `isAtDefault` 暂无生产消费者（1.4 / 1.5 承接）；「保存入参不含未编辑字段」的端到端断言在 1.5（`tasks.md:39`），本任务只提供可写路径全集与逐字段解析。
6. 三个模块可导出同一组类型名，但都是同一声明的 `export type ... from` 链；`index.ts` 未改，公共面逐字不变。若想让单一出处更显眼，后续可让 `index.ts` 直连 `config-field-specs.ts`（不改也可）。
