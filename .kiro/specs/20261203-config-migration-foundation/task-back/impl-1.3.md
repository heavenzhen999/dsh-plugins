---
STATUS: READY_FOR_REVIEW
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.log
---

## Task Brief

1. **任务原文**（`tasks.md` 第 23–28 行）
   - 字段规格覆盖八形态，携带默认值、枚举值域、数字上下界、密钥标记与不可用原因
   - 默认值比较与解析：非法或越界取值不进草稿；保存只写编辑过的路径，不整组清除
   - 可观察完成：默认态比较为真、偏离态为假；越界数字不落草稿；保存入参不含未编辑字段
   - `_Boundary: config-field-specs_`
   - `_Requirements: 3.3, 4.2, 4.3, 8.1, 8.2, 12.1_`
2. **边界**：主产物是新文件 `packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts`
   与其单测；允许的越界改动只有一种——把已写在别处的同源逻辑搬进来后原地改成从新模块导入。
   实际落点：`plugins-config-slot.ts`（`hostFieldSpecsOf` / `parseDraft` / 规格类型搬走）、
   `plugin-config-page.tsx`（规格类型、`draftTextOf`、`defaultValuesOf` 搬走）。未动其它文件。
3. **需求**：3.3（保存不整组清除）、4.2 / 4.3（默认态禁用、偏离可点）、8.1（八形态）、
   8.2（有限集合与值域校验）、12.1（密钥标记随规格携带）
4. **设计**：`§ Components and Interfaces → 共享 / 展示层 → config-field-specs`
   （三个导出名与语义）、`### 字段规格与宿主 model 的对应`（八形态 → 宿主渲染 / 复位按钮 / 反例约束）、
   `### 编辑、复位与保存`（复位只改草稿、保存单一入口）、`### File Structure Plan`
5. **可观察完成 → 用例**（`tests/client/components/settings/config-field-specs.spec.ts`，17 条）
   - 默认态比较为真 / 偏离态为假 / `undefined` 视同默认 → `isAtDefault · 默认值比较` 4 条
   - 越界数字不落草稿、非法枚举与非法布尔返回 `undefined` → `toHostFieldSpec · 非法与越界取值不进草稿` 9 条
   - 只读与分组不进保存路径 → `fieldPaths · 保存只写可编辑路径` 2 条
   - 八形态可构造、不可用态是叠加态、密钥标记不被转换函数丢掉 → `形态与宿主转换表` 3 条

## RED 证据

首轮（实现文件尚不存在）真实失败输出已落盘 `task-back/impl-1.3.log` §RED：

```
=== RED: pnpm -C packages/dsh-plugin-shared test → FAIL『Cannot find module ../../../src/client/components/settings/config-field-specs.ts』；Test Files 1 failed | 19 passed (20)，Tests 197 passed (217 未建)，RC=1 ===
 FAIL  tests/client/components/settings/config-field-specs.spec.ts
Error: Cannot find module '../../../src/client/components/settings/config-field-specs.ts' imported from .../tests/client/components/settings/config-field-specs.spec.ts
 Test Files  1 failed | 19 passed (20)
      Tests  197 passed (197)
```

即：测试文件先落地、模块先缺席，失败原因是唯一的「模块不存在」，不是形态断言归零。
另做两次判别力探针（实现完成后临时改坏一处、跑一次、立即回滚；探针未入库）：

- **PROBE A**：`isAtDefault` 改成 `if (!value) return true` 的真值判 → 1 红（`× 偏离态为假`）。
  说明「默认值 `false` / `0` 也算默认态」是被用例咬住的，不是顺带成立。
- **PROBE B**：`fieldPaths` 改成只看 `spec.field` 有没有填（丢掉形态判） → 2 红
  （`× 只读展示与分组标题不进保存路径（即使它们带了 field）`、`× 编辑过的可编辑路径都在列表里`）。
  说明「按形态排除」与「按字段名有没有填排除」在用例上确实分得开。

## 改动文件清单

新增：

- `packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts`（204 行）——
  规格类型 `ConfigFieldKind` / `ConfigFieldBase` / `ConfigFieldSpec`（`:29`–`:55`）、
  可编辑面 `EditableConfigFieldSpec` + `isEditableFieldSpec`（`:57`–`:70`）、
  `draftTextOf`（`:77`）、`parseDraft`（`:95`）、`toHostFieldSpec`（`:129`）、
  `hostFieldSpecsOf`（`:146`）、`isAtDefault`（`:164`）、`fieldPaths`（`:179`）、
  `defaultValuesOf`（`:197`）
- `packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts`（190 行，17 用例）

承接修改（同源逻辑搬迁，行为不变）：

- `packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts` ——
  `:23` 从新模块导入 `hostFieldSpecsOf` 与规格类型；`:43` 转出规格类型（既有导入路径不破）；
  原地删掉 `hostFieldSpecsOf` / `parseDraft` 两份定义（−45 行）
- `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx` ——
  `:34` 从新模块导入 `defaultValuesOf` / `draftTextOf` / 规格类型；`:37` 转出规格类型；
  原地删掉规格类型定义、`draftTextOf` 与 `defaultValuesOf`（−39 行）

未改：`tasks.md`、`index.ts`（公共导出面经上述两处转出后逐字不变，故无需改）、
各插件包、README、依赖清单、vitest 配置。未 `git add` / `git commit`。

## 验证读数

全部输出在 `task-back/impl-1.3.log`（首行 RED、其后 §1–§4、末行 EXIT）：

| # | 命令 | 读数 | RC |
| --- | --- | --- | --- |
| 1 | `pnpm -C packages/dsh-plugin-shared test` | Test Files 20 passed (20)；**Tests 214 passed (214)**（新增 17 条） | 0 |
| 2 | `pnpm -C packages/dsh-plugin-shared typecheck` | `tsc --noEmit` 无输出 | 0 |
| 3 | `pnpm lint` | `oxlint --deny-warnings packages scripts` 无告警 | 0 |
| 4 | `pnpm fmt:check` | `All matched files use the correct format.`（692 文件） | 0 |

`fmt:check` 首轮只红新测试文件一处排布，用 `pnpm exec oxfmt <该文件>` 修正后复跑为 0；
源码模块与两处承接文件首轮即通过格式检查。

## 自审结论

- **三个导出名与语义**：`isAtDefault` / `toHostFieldSpec` / `fieldPaths` 名字与语义同 design；
  偏差一处（`toHostFieldSpec` 少了 design 写的 `labels` 参数），理由见 CONCERNS。
- **八形态**：七种 `kind` + `disabledReasonKey` 叠加态在类型上可构造，用例里八形态同表
  （`SPECS` 覆盖五种可编辑形态 + `readonly` + `group` + 一条带不可用原因的数字字段）。
  默认值（`defaultValue`）、枚举值域（`options`）、数字上下界（`min` / `max`）、
  密钥标记（`secret`）、不可用原因（`disabledReasonKey`）都在规格上，且随规格被消费者读到。
- **越界与非法值**：`parseDraft` 返回 `undefined`（不抛错、不返回 `{kind:'set'}`），
  由 `toHostFieldSpec(...).parse` 这条宿主真实入口断言；空草稿统一 `{kind:'clear'}`。
- **无第二份同源实现**：`plugins-config-slot.ts` 与 `plugin-config-page.tsx` 里已无
  `parseDraft` / `hostFieldSpecsOf` / `ConfigFieldSpec` 的定义副本，只有 import 与 `export type ... from` 转出；
  `grep -rn 'TBD\|TODO\|FIXME'` 四个改动文件 0 命中；新模块 `\bany\b` 0 命中。
- **测试证明行为**：17 条里 4 条比较、9 条解析 / 格式、3 条形态与转换表、2 条路径，
  两次探针实测均能咬出改坏的实现（见 RED 证据）。

## CONCERNS

1. **`toHostFieldSpec` 少了 design 里的 `labels` 参数（按宿主契约实现）**。
   design §config-field-specs 写的是 `toHostFieldSpec(spec, labels): SettingsFieldSpec`，
   但宿主真实类型 `SettingsFieldSpec` 只有 `{ field, format, parse }`（`form-model.d.ts`），
   没有 label 位，`parse` 也不接收调用方词表：任何形态的解析都只依赖规格自带的
   `options` / `min` / `max`，`label` 与 `hint` 由展示层的字段行直接读原规格。
   硬塞一个未使用参数会让签名说谎，故按宿主契约实现为单参；若后续需要把
   label 传给宿主，应等宿主类型出现对应位再加，不在本模块预留空参数。
2. **`fieldPaths` 只给「可写路径全集」，不含「哪几条编辑过」**。
   design 的签名是单参 `fieldPaths(specs)`；「只写编辑过的路径」的执行者仍是宿主
   `SettingsFormModel` 的草稿计划（它只把 staged 的字段编进 `set`，复位字段编 `unset`），
   本模块的贡献是：保存可写的路径集合被限制在可编辑形态内，只读展示与分组标题
   即使误填了 `field` 也不会进入写入集合，且不存在「整组 unset」的入口（需求 3.3）。
3. **`isAtDefault` 只把 `undefined` 视同默认值，`null` 不算**（照 design 字面）。
   宿主段内若出现 `null`，复位按钮会呈可点；这与「取值等于默认值才禁用」（需求 4.2）
   一致，但与草稿面的「`null` 视同空草稿」（`draftTextOf`）在呈现上略有出入。
   本任务的取值只来自宿主已保存的段值，暂无 `null` 路径；若 1.4 实测出现，应回到本节调整。
4. **`defaultValuesOf` 不在 design 的导出清单里，但随「默认值登记」一并搬入本模块**。
   它是 1.2 已落地的不可用态回退分支的输入；留在 page 文件会形成第二份默认值口径，
   搬进来后 page 只 import。属于边界允许的「承接改动」。
5. **自然数没有整数约束**：`number` 形态只按 `min` / `max` + 有限性校验（本任务的书面包），
   宿主 `settingsNumberField` 是整数字段。若某包需要整数（如音量 0–100），
   当前规格表没有该位；这属 1.4 / 2.x 的形态细化面，本任务不擅自加字段。
