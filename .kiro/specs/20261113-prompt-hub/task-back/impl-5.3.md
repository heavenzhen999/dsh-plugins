---
STATUS: READY_FOR_REVIEW
TASK: 5.3
RC: 0
EVIDENCE: task-back/impl-5.3.log（package test 457 passed / oxfmt / tsc / oxlint 四项 RC=0）、task-back/impl-5.3-red.log（3 条断言级红，RC=1）、task-back/impl-5.3-mutation.log（两处变异各自 RC=1、各自 RESTORED_OK 且 sha256 一致、还原后 RC=0）
---

## 变更摘要

- `src/behaviors/config.ts`：schema 从骨架的空对象补齐四个字段——`provider` / `model` 用 `z.string()`，`promptButtonEnabled` / `polishButtonEnabled` 用 `z.boolean()`，每个字段都是 `.default(CONFIG_DEFAULTS.<key>).volatile()`；新增值导入 `CONFIG_DEFAULTS`，本文件零字面量缺省值。
- 同文件头部注释：删掉「骨架期由后续票补齐字段集」的过期说明，换成两条 schema 硬约束（漏 `.volatile()` = 空表单；漏 `.default()` 会得到 `Volatile<… | undefined>`），并点名 `dsh-ui-plus` 同款样板与运行期咬合用例。
- `tests/behaviors/config.spec.ts`：新增 5 条用例——volatile 键集的两个方向差集、每字段缺省值等于 `CONFIG_DEFAULTS` 同名键、代码面无字面量缺省值且字段全标 volatile、宿主入口再导出同一实例。
- `src/index.ts` **未改**：`export { Config } from './behaviors/config.ts'` 一行在票 1.1 已落，本票新增用例把它钉成同一实例（`toBe`）。
- 未改 `src/shared/config.ts`、未改 `tasks.md` / `design.md` / `requirements.md`、未建提交。

## 证据明细

### 1. RED（断言级，非模块缺失）

`impl-5.3-red.log`：schema 还是 `z.object({})` 时先跑新用例，`RC=1`、`Tests 3 failed | 454 passed (457)`。

```
     × 值面没有漏标 volatile 的键（值面减 schema 的差集为空） 3ms
     × 每个 volatile 字段的缺省值等于 CONFIG_DEFAULTS 的同名键 0ms
     × 缺省值只引自 CONFIG_DEFAULTS：代码面没有字面量，字段全部标了 volatile 0ms
AssertionError: expected [ Array(4) ] to deeply equal []
AssertionError: expected undefined to be '' // Object.is equality
AssertionError: expected +0 to be 4 // Object.is equality
```

红的是断言本身：`src/behaviors/config.ts` 模块加载正常（同文件的既有 7 条值面 / 纯度用例与包内另外 454 条全绿），空 schema 的 `dict` 读出零个 volatile 键，失败落在差集与计数断言上。反向差集那条（schema 减值面）在 RED 期是**通过**的——空 schema 没有多余键；正是它的对称那条先红，标明缺的是 schema 侧字段而不是值面。

### 2. 两次变异自检（各自还原，sha256 复核）

`impl-5.3-mutation.log`，两处变异都落在 `src/behaviors/config.ts`：

```
# 变异 1：去掉 model 字段的 .volatile() 标记
SHA_BEFORE=3765e9be68eb…63aa069
$ pnpm -C packages/dsh-prompt-hub test
     × 值面没有漏标 volatile 的键（值面减 schema 的差集为空） 3ms
     × 缺省值只引自 CONFIG_DEFAULTS：代码面没有字面量，字段全部标了 volatile 0ms
AssertionError: expected [ 'model' ] to deeply equal []
AssertionError: expected 3 to be 4 // Object.is equality
RC=1
SHA_AFTER=3765e9be68eb…63aa069
RESTORED_OK

# 变异 2：.default(CONFIG_DEFAULTS.polishButtonEnabled) -> .default(true)
SHA_BEFORE=3765e9be68eb…63aa069
$ pnpm -C packages/dsh-prompt-hub test
     × 缺省值只引自 CONFIG_DEFAULTS：代码面没有字面量，字段全部标了 volatile 3ms
AssertionError: expected 3 to be 4 // Object.is equality
RC=1
SHA_AFTER=3765e9be68eb…63aa069
RESTORED_OK
$ pnpm -C packages/dsh-prompt-hub test   # 还原后复跑
RC=0    Tests  457 passed (457)
```

变异 2 里运行期那条「缺省值等于 `CONFIG_DEFAULTS` 同名键」仍然是绿的——`true` 与 `CONFIG_DEFAULTS.polishButtonEnabled` 值相等，运行期无法区分；红的是代码面扫描（`.default(` 总数 4 而 `.default(CONFIG_DEFAULTS.` 只有 3）。这正是需求 7.6 单一真源需要源码面断言的原因，也说明该用例不是「有 4 个键」式的表面计数。

### 3. volatile 键集与 `ConfigValues` 键集的比对方式

`ConfigValues` 是接口，没有运行期形态；它的键集在运行期由 `CONFIG_DEFAULTS` 投影，而 `CONFIG_DEFAULTS: ConfigValues` 让「缺键 / 多键」在 `tsc` 阶段就过不去（全键必填 + 对象字面量多余属性检查）。因此键集比对取三条路：

1. **schema 侧读法**：`(Config as unknown as { dict: Record<string, SchemaField> }).dict` 直接读 schemastery 的字段定义表，筛 `meta.volatile === true`。刻意不走 `toJSON()`——它只序列化 `default` 等可传输字段，不携带 `meta.volatile`（正是 `dsh-settings` 的 `isVolatilePath` 判的那一位）。
2. **双向差集**：`volatileKeys − Object.keys(CONFIG_DEFAULTS)` 必须为空，`Object.keys(CONFIG_DEFAULTS) − volatileKeys` 也必须为空，两条各自一条 `it`；任一侧漏键 / 多键都直接给出差额键名（变异 1 的 `[ 'model' ]` 即此形态）。
3. **代码面扫描**：剥注释后断言 `.default(` 出现次数 === `.default(CONFIG_DEFAULTS.` 出现次数 === `.volatile()` 出现次数 === 4，用于挡住「运行期等值但复了字面量」的写法。

### 4. `src/index.ts` 的再导出形态

票面要求「原样再导出」，实现就是既有的一行值再导出（本票未改动）：

```ts
export { Config } from './behaviors/config.ts'
```

用例以 `expect(hostEntry.Config).toBe(schemaFace.Config)` 钉住它原样转发的是**同一个 schema 实例**（不是重新 `z.object({})` 造的第二份）。命名空间导入而非具名导入的原因同上：schema 面还没落导出时失败落在断言上，不会被模块解析挡在加载阶段。

### 5. 验证日志与时间序

`impl-5.3.log` 四条命令各带命令回显与 `RC=`：package test `457 passed` / `RC=0`、oxfmt `All matched files use the correct format` / `RC=0`、`tsc -b` 空输出 / `RC=0`、oxlint `Found 0 warnings and 0 errors` / `RC=0`。日志落盘时间（04:23:39）晚于末次源改动（`behaviors/config.ts` 04:23:27 的变异还原、`tests/behaviors/config.spec.ts` 04:22:44），且四条命令是在还原之后整段重跑的。
