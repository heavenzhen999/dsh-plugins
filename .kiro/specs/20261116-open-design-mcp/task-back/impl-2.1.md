---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/logs/impl-2.1-{red,test-green,typecheck}.log
---

# 任务 2.1 回执 · 实现粘贴解析（行为类，标准 RED → GREEN → REFACTOR）

## 变更摘要

两个文件，都在 `_Boundary: PasteParser_` 内：`src/shared/paste.ts`（在 1.7 的类型面上追加实现）、`tests/shared/paste.spec.ts`（新建）。未改 `tasks.md`、未提交、未碰 client 面、未写 2.2–2.5 的任何函数。

### 1) RED（先写测试并跑出失败）

`tests/shared/paste.spec.ts` 14 例，覆盖需求 1.1 / 1.2 / 1.3 的可观察面：合法输入、四类失败、多条目取舍、不抛异常、五键往返、900 字符耗时。此时源文件尚未导出这两个函数，实测 `TypeError: parsePastedConfig is not a function`（14 处），`Tests 14 failed | 39 passed (53)`，RC=1（`impl-2.1-red.log`）。

### 2) GREEN（实现到测试通过）

`src/shared/paste.ts` 追加三件东西，类型面（`ParseFailure` / `ParseResult`）逐字保留 1.7 的落定内容，只把模块头改写为「类型 + 两个纯函数」（原文写「只放类型，不含实现」已不成立）：

- `parseEntry(entry)`：判定次序 `type` → `command` → `args` → `env` → `cwd`，按发生顺序取第一个错误；`type` 取值非 `stdio`（缺省通过）、`command` 非空字符串、`args` 为全字符串数组、`env` 为值全字符串的映射、`cwd` 缺省或字符串。点路径前缀由常量 `SERVER_NAME` 拼出（`servers.${SERVER_NAME}`），不硬编码 `open-design`。
- `parsePastedConfig(text)`：先 `JSON.parse`（失败 → `invalid-json`，`detail` 取解析器 `message`），再判顶层 `servers` 是否为对象（否则 `missing-servers`），再判条目键存在（否则 `missing-entry`，`expected` 恒取 `SERVER_NAME` 常量），最后交 `parseEntry`。成功支同时派生 `scriptPath = args[0]`、`dataDir = env.OD_DATA_DIR`（缺则不出现在对象上），`ignored` = `servers` 下除本插件键以外的键（保持原顺序）。全程无 `throw`，畸形输入一律返回结果对象。
- `formatPastedConfig(server)`：写 `{ servers: { open-design: { name, command, args, env, cwd? } } }`（2 空格缩进），只这五键；`scriptPath` / `dataDir` 不回写，`cwd` 缺省时不写键。

### 3) REFACTOR

一次落定，无需重构：两个函数各自纯、无共享可变状态，错误构造集中在 `invalidField()` / `describeValue()` 两个小助手，重复点只有这两个调用点。

### 4) 边界内的三处取舍（供评审核对契约）

1. **`formatPastedConfig` 不写 `type: 'stdio'`**：本票要求「只序列化五键」，且 design §PasteParser 允许 `type` 缺省即 stdio，故写回文本不带 `type`，往返仍恒等。
2. **`invalid-field.actual` 取形态而非值**：design 契约写的是「要求的形态与实测形态」，故 `type: 'sse'` 报 `actual: 'string'`（`describeValue()` 归一成 `undefined` / `null` / `array` / `object` / `typeof`）。
3. **`args` / `env` 必填**：design §PasteParser 只给 `cwd` 标了「可缺省」，故二者缺席按 `invalid-field` 拒（点路径 `servers.open-design.args` / `.env`）；`cwd` 另补一条「非字符串 → `invalid-field`」，否则 `cwd: 7` 会以类型不合法的方式漏进 `ParsedServer`。

## 证据明细

| 命令 | RC | 关键输出 |
|---|---|---|
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`（RED，`impl-2.1-red.log`） | 1 | `Tests 14 failed \| 39 passed (53)`；`TypeError: formatPastedConfig is not a function` @ `tests/shared/paste.spec.ts:194`（14 例全红，均因函数不存在） |
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`（GREEN，`impl-2.1-test-green.log`） | 0 | `Test Files 6 passed (6)`；`Tests 53 passed (53)`；其中 `✓ tests/shared/paste.spec.ts (14 tests) 4ms` |
| `pnpm -C packages/dsh-open-design-mcp typecheck`（`impl-2.1-typecheck.log`） | 0 | `$ tsc --noEmit`，无输出 |

逐条验到（剧本验收项 → 用例）：

- 四类失败：`invalid-json`（`'{ "servers": '`）、`missing-servers`（`{}` / `[]` / `42` / `"servers"` / `{"servers":[]}` 五形态）、`missing-entry`、`invalid-field`（`type` / `command` 缺失·空串·数字 / `args` 缺失·非数组·含非字符串 / `env` 值非字符串 / `cwd` 非字符串 / 条目本身非对象），点路径逐条断言（如 `servers.open-design.args`）。
- `missing-entry.expected`：用 `toEqual({ kind: 'missing-entry', expected: 'open-design' })` 精确钉住，不接受别的取值。
- 多条目：三条目输入只取 `open-design`，`ignored` 断言为 `['other-server', 'another']`（顺序即原文键序）。
- 合法输入：五键断言 + 派生 `scriptPath`（`args[0]`）与 `dataDir`（`env.OD_DATA_DIR`）断言；另一例验 `type` 缺省与 `cwd` 缺省时结果对象上不出现该键。
- 五键往返：`parsePastedConfig(formatPastedConfig(SERVER))` 的 `name` / `command` / `args` / `env` / `cwd` 逐项相等；并断言写回文本**不含** `"scriptPath"` / `"dataDir"`；`cwd` 缺省一例断言写回文本不含 `"cwd"` 且回读 `cwd` 为 `undefined`。
- 不抛异常：`''` / 空白 / `'null'` / `'{'` / `'[[['` / `'{"servers":null}'` / `'0'` / `'true'` / `'{"servers":1}'` 九形态逐个断言返回结果对象。
- 900 字符耗时：夹具取实测形态条目（8 个 env 键、完整 `$TMPDIR` 侧端点路径），`formatPastedConfig` 写回 **919 字符**；预热一次后用 `performance.now()` 包单次 `parsePastedConfig`（不含序列化），断言 `< 5` ms，实测远低于阈值（断言通过即证据）。
