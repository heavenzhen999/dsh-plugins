---
STATUS: DONE
TASK: 5.3
VERDICT: APPROVED
EVIDENCE: task-back/impl-5.3.md、impl-5.3.log、impl-5.3-red.log、impl-5.3-mutation.log（+ 本轮定向复跑：config.spec 10 passed / RC=0、oxfmt RC=0、oxlint RC=0、check:repo config 段 RC=0）
---

# 评审 · 5.3 配置 schema 面（`behaviors/config_`，需求 7.1 / 7.6）

## Review Verdict

- VERDICT: APPROVED
- TASK: 5.3
- MECHANICAL_RESULTS:
  - Tests: PASS（读落盘 `impl-5.3.log`：`Tests 457 passed (457)`、`RC=0`；本轮按最小用例集定向复跑 `vitest run tests/behaviors/config.spec.ts --maxWorkers=1` → `Tests 10 passed (10)`、`RC=0`；未重跑全量）
  - TBD/TODO grep: CLEAN（改动两文件 `TBD|TODO|FIXME|HACK|XXX` 零命中）
  - Secrets grep: CLEAN（`api[_-]?key|secret|token|password|sk-` 零命中）
  - Static checks: PASS（本轮独立复跑 `oxfmt --check` 两文件 `RC=0`、`oxlint --config .oxlintrc.json` 包内 29 文件 `RC=0`；`tsc -b packages/dsh-prompt-hub` 取 `impl-5.3.log` 的 `RC=0`；`node scripts/check-repo.mjs config` → `RC=0, check:repo通过`）
  - Boundary: WITHIN（仅 `src/behaviors/config.ts`、`tests/behaviors/config.spec.ts`；`src/shared/config.ts` 与 `requirements.md` / `design.md` / `tasks.md` 零改动）
  - Boundary audit: CLEAN（`src/client/**` 对 `behaviors/config` 零引用，进程侧面纯度未破；依赖方向仍是「schema 面 ← 值面」，无反向边）
  - RED phase: VERIFIED（`impl-5.3-red.log` 为断言级红：`3 failed | 454 passed (457)`、`RC=1`，失败行号 106 / 111 / 119 与当前测试文件一致）
- FINDINGS:
  1. `Suggestion`（非阻塞）——`config.spec.ts:115-122` 的「代码面计数」把写法钉得比仓内同类断言更窄，见下文 §3。
  2. `Suggestion`（非阻塞）——「一一对应」只覆盖带 `volatile` 签名的一侧，非 volatile 的多余字段逃过全部四条断言，见下文 §3 附条。
  3. `FYI`——`config.spec.ts:127` 的 `toBe` 是「原样再导出」的正当编码，但它在 RED 期即绿，不构成本票证据。
  4. `FYI`——`.default(x).volatile()` 的调用顺序未被钉住；反向写法运行期等价（仅静态类型退化），无注解故无可观察差异。
  5. `FYI`——`R-1-HS-CFG-5` 的门禁段尚未落地（`docs/standards/1-host-配置与设置.md:60` 记「待门禁落地」），本票的代码面断言当前是 7.6 唯一机械执法点；这也解释了它为何值得保留。
- REMEDIATION: 无（放行）。
- SUMMARY: 四字段 schema 逐键引用 `CONFIG_DEFAULTS`、零字面量缺省值，volatile 读法与宿主 `isVolatilePath` 同形且被双向差集关闭假绿，两条 Suggestion 均属加固而非缺口。

## 逐点核实（派发五项）

### 1. 默认值单一真源 —— 成立

`src/behaviors/config.ts:38-43` 四个字段全为 `.default(CONFIG_DEFAULTS.<key>).volatile()`，值导入 `CONFIG_DEFAULTS`（`:29`）；文件代码面（剥注释后）无 `true` / `false` / `''` / 数字字面量缺省值，四个键名与值面逐字对应（`provider` / `model` / `promptButtonEnabled` / `polishButtonEnabled`）。`CONFIG_DEFAULTS` 的声明仍只在 `src/shared/config.ts`（本票未改该文件），符合需求 7.6「三处取同一来源」的价值面归属。

### 2. volatile 判定方式 —— 可靠，且与宿主判据同形

- `@deepseek-ai/schemastery@3.18.4`：`Schema.prototype.volatile` = `this.extra('volatile', true)`（`src/index.ts:480-483`），即写 `meta.volatile = true`；`z.object` 的字段表是公开类型上的 `dict?: Dict<Schema>`（同文件 `:146`），`object` 扩展把字段 schema 逐键塞进 `dict`（`:812-816`）。故 `Config.dict[key].meta.volatile === true` 是合法读法。
- 宿主侧同形：`packages/settings/settings/src/schema.ts:74-79` 的 `isVolatilePath` 正是 `schema.meta.volatile` + `schema.dict?.[key]` 递归；`projectForm`（`:59-68`）同样遍历 `schema.dict`。测试读法与设置页投影**同一契约**，不是自造读法。
- 假绿风险已被双向差集关闭，正反两面均有据：
  - **反**：RED 期 schema 为空对象时，`volatileKeys()` 为空，`schema 减值面` 那条**绿**（空集无多余键），但对称那条红出 `[ 'model', 'polishButtonEnabled', 'promptButtonEnabled', 'provider' ]`（`impl-5.3-red.log`）——空集不可能整体变绿。
  - **正**：变异①去掉 `model` 的 `.volatile()` → 红出 `[ 'model' ]` + 计数 `3 to be 4`（`impl-5.3-mutation.log:43-70`），说明该过滤器确实能把「带 volatile 的字段必须出现」逐键检出。
  - **当下**：本轮定向复跑 10/10 绿，而 `missing = valueFaceKeys − volatileKeys` 为空蕴含 `volatileKeys ⊇ 四键`，`extra` 为空蕴含 `⊆ 四键`——两者合起来即「恰为这四键、且非空」。这条推理比再多一条计数断言更硬。
- 与仓内先例一致：`packages/dsh-ui-plus/tests/behaviors/config.spec.ts:21-38` 用同一 `dict()` + `meta.volatile` / `meta.default` 读法。

### 3. 变异②「代码面计数」的强度 —— 正当但有更稳的写法（Suggestion）

判断：**它不是「钉死实现细节」的坏断言，但写法比仓内同类判据更窄**，级别 `Suggestion`。理由分三层。

- **为何正当**：需求 7.6 要求默认态「三处取同一来源」。`.default(true)` 与 `.default(CONFIG_DEFAULTS.polishButtonEnabled)` 在运行期不可区分（变异②实测：运行期等值断言仍绿），因此**没有行为级断言能捕获它**——唯一可机械化的证据面就是源码面。且 `R-1-HS-CFG-5` 的 `check:repo` 段尚未落地（标准自记「待门禁落地」），本票这条是当前唯一执法点。就此看，保留它是对的。
- **为何仍要收紧写法**：现在的形态是**正向计数**——`total(/.default\(/) === fromConstant(/.default\(\s*CONFIG_DEFAULTS\./) === 4`。它对「值同源但写法变化」的无害重构会误红，例如 `import { CONFIG_DEFAULTS as DEFAULTS }`、`const { model } = CONFIG_DEFAULTS` 后 `.default(model)`、`.default(CONFIG_DEFAULTS['model'])`。仓内两处同类判据采用的却是**负向**形态：`packages/dsh-figma-mcp/tests/behaviors/config.spec.ts:96` 与 `packages/dsh-think-zh-expand/tests/behaviors/config.spec.ts:66` 都是 `expect(source).not.toMatch(/\.default\(\s*(?:true|false)\s*\)/)`——禁字面量，不禁写法。负向形态对变异②同样报红，却不会因别名/解构误红，且能顺手覆盖 `''` 与数字。
- **更强的替法（可选，不要求本票落地）**：真正「同源」的行为级证明只有一种——在导入 schema 前改写 `CONFIG_DEFAULTS` 的某键（`vi.resetModules()` 后重导入），断言该字段的 `meta.default` 跟着变；字面量写法会立刻露馅。但它要动共享 `const`、依赖模块重载，脆弱度高于收益（四字段文件），**不建议**作为强制项。

结论：`Suggestion`，不动放行。若要收，最小改法是把 `:115-122` 的计数换成负向字面量扫描（保留 `volatileMarked === 4` 亦可）。

**附条（第 2 条 Finding）**：四条断言只比对带 `volatile` 签名的键，而 `dict` 里若混入一个既无 `.default()` 也无 `.volatile()` 的多余字段（如 `debug: z.boolean()`），`extra` 为空、`missing` 为空、计数仍为 4——三条全绿。`dsh-ui-plus` 对此有正面判据（`:29 expect(Object.keys(dict())).toEqual(['enabled'])`，「多键即越界」）。建议补一条 `Object.keys(schemaDict())` 与四键等集，把 7.1「只提供三项配置」在 schema 面也钉住。

### 4. `src/index.ts` 的再导出 —— 成立（FYI 两条）

- 本票未改：`git status --porcelain` 只有两个 `M` 文件；`src/index.ts:29` 的 `export { Config } from './behaviors/config.ts'` 与 `git diff` 之外，属 1.1 已落的一行。`check:repo` 的 `R-1-HS-CFG-1` 导出形态判据本轮复跑零命中，形态本身另有门禁兜底。
- `toBe` 是否必要：**必要且不越权**。「原样再导出」的语义就是**同一实例**（`R-1-HS-CFG-1` 明确禁内联、禁 `as` 别名、禁 `export *`；静态门禁判文本形态，判不了运行期实例同一性）。若日后把 `Config` 改成包装导出（如 `export const Config = base.extend(...)`），该断言会红——这是**期望的**红：schema 唯一落点被 spec 钉在 `behaviors/config.ts`（`design.md:145`），包装会绕开落点约束，应当逼出一次显式决定，而不是静默通过。
- 唯一可记的是它的**证据属性**：RED 期此条即为绿（空 schema 与入口仍是同一实例），故它对「实现是否发生」不构成证据，只作回归钉。不影响验收。

### 5. 越界与门禁 —— WITHIN

- 改动面：`packages/dsh-prompt-hub/src/behaviors/config.ts`（+27/−9）与 `packages/dsh-prompt-hub/tests/behaviors/config.spec.ts`（+70/−1），与 `_Boundary: behaviors/config_` 相符；`shared/config.ts`、`requirements.md`、`design.md`、`tasks.md` 零改动（`tasks.md` 未翻勾，符合评审前状态）。
- 门禁四项：`impl-5.3.log` 内 `pnpm test`（457 passed）/`oxfmt --check`（604 文件）/`tsc -b`/`oxlint`（0/0）四行 `RC=0`；本轮独立复跑 oxfmt（两文件）、oxlint（包内）、`check:repo config`（RC=0）三项，与日志一致。
- 注释规范：改动两文件 `§` 零命中（不写裸 `§数字`，只写 `R-1-HS-CFG-*` 条款号）。

## 与 spec 的一致性

- **需求 7.1**（只提供三项配置）：schema 四字段 = 模型一行两段（`provider` + `model`）+ 两个按钮开关，三项语义成立；`provider` / `model` 的 `z.string()` 与按钮的 `z.boolean()` 与 `src/shared/config.ts:25-34` 的 `ConfigValues` 逐键同型。
- **需求 7.6**（默认态三处同源）：schema 侧 `.default(...)` 全部指向 `CONFIG_DEFAULTS`，值面仍为唯一声明处；`design.md:63` 的「值面 `shared/config.ts` → schema `behaviors/config.ts` → client `configForms.get(entryId)`」三段咬合中，本票负责前两段，第三段（client）属 5.4，未越界预做。
- **design §File Structure Plan**（`design.md:145` `behaviors/config.ts # schemastery schema（.volatile()）`）：落点、命名、形态一致。

## 新鲜度与证据完整性

- `src/behaviors/config.ts` 当前 sha256 = `3765e9be68eb…63aa069`，与 `impl-5.3-mutation.log` 的 `SHA_BEFORE/SHA_AFTER/RESTORED_OK` 逐字相同 —— 被评审内容就是两次变异还原后的内容。
- 时间序：`config.spec.ts` 04:22:44 → `config.ts` 04:23:27 → `impl-5.3.log` 04:23:39，绿色门禁晚于末次源改动，满足「证据产生于最后一次改动之后」。
- RED / 变异日志均为断言级失败（非模块加载失败），失败行号与当前测试文件对应，两处变异各自还原并经 sha256 复核。

## 结论

实现真实、边界内、与 requirements 7.1 / 7.6 与 design 前两段咬合一致，机械门禁四项全绿且证据新鲜。两条 `Suggestion`（代码面断言写法、非 volatile 多余字段的正面判据）属加固项，不阻塞接受；`src/index.ts` 未改、`toBe` 钉实例属正当回归钉。
