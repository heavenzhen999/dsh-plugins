---
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/logs/impl-2.1-{red,test-green,typecheck}.log；本次评审实测 /tmp/r21-test.log、/tmp/r21-tc.log（原文不随仓提交）
---

## 发现明细

级别分布：Critical 0 / Important 0 / Suggestion 3 / FYI 4。无阻塞项。

### Suggestion

- **S-1 `command: ''` 归入 `invalid-field` 后 `actual` 读作 `'string'`**（`src/shared/paste.ts:83-86`）。
  `command` 为空串时走 `invalidField('servers.open-design.command', 'non-empty string', '')`，`describeValue('')` 返回 `'string'`。设计 `design.md:643` 把 `invalid-field` 定义为「字段类型不符」，空串并非类型不符，界面拼出的「期望非空字符串 / 实际 string」对排查略绕。需求 1.2 只要求「指明具体的字段」，点路径已满足，故不阻塞；后续卡片文案（3.x）若要显示 `actual`，建议空串场景以 `expected` 为准，或让 `actual` 对 `''` 报 `'empty string'`。
- **S-2 性能用例取单次 wall-clock 采样**（`tests/shared/paste.spec.ts:220-225`）。
  只测一次 `parsePastedConfig`，理论上受 JIT/GC 抖动影响。实测 30 次逐次采样：min 0.0020 ms / med 0.0023 ms / max 0.0160 ms，阈值 5 ms 有约 300 倍余量，当前不抖，故不升 Important。建议改为重复 N 次取中位数，或直接对批量总和设阈值，抗抖动更稳。
- **S-3 第 219 行「预热一次」的注释与实际略不符**：紧接着的计时那次才是被断言的那次，预热只跑了一次；行为无害，仅注释口径可更准。

### FYI

- **F-1 空白串命令被接受**：`command === ''` 是唯一的空值判定，`'   '`（空白）判为非空字符串并在实测中 `OK`（探针输出 `{"servers":{"open-design":{"command":" ","args":[],"env":{}}}}` → `OK`）。`design.md:281` 的原文是「非空字符串」，未写 trim，字面合规；若产品口径要求去空白，属后续需求细化，不在本票。
- **F-2 `formatPastedConfig` 的 `name` 取常量而非 `server.name`**（`paste.ts:139`）：`ParsedServer.name` 是字面量类型 `typeof SERVER_NAME`，二者恒等，无副作用。
- **F-3 `parseEntry` 在成功支先写 `ignored: []` 再由 `parsePastedConfig` 覆盖**（`paste.ts:96、126`）：重复赋值一次，属可读性瑕疵，不影响判定。
- **F-4 新增了一条 `paste.ts → server.ts` 的运行时值边**（取 `SERVER_NAME`）：设计 `design.md:316` 明确 `SERVER_NAME` 属 ServerShape，`paste` 的入向依赖已声明为 ServerShape；`server.ts:10` 仍是 `import type`，编译期抹除，无运行期环。模块头注释已如实登记该值面单向边，不构成隐藏耦合。

## 逐条核实

### 机械检查

| 检查 | 命令 | 结果 |
|---|---|---|
| 回归安全 | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | RC=0，`Test Files 6 passed (6)`、`Tests 53 passed (53)`，`tests/shared/paste.spec.ts (14 tests) 4ms` |
| 类型检查 | `pnpm -C packages/dsh-open-design-mcp typecheck` | RC=0，`$ tsc --noEmit` 无输出 |
| 静态分析 | `./node_modules/.bin/oxlint --config .oxlintrc.json` 两个改动文件 | `Found 0 warnings and 0 errors`，RC=0 |
| 占位标记 | grep `TBD|TODO|FIXME|HACK|XXX` 两个改动文件 | 零命中 |
| 硬编码凭据 | grep `sk-…|api_key|password|Bearer …` 两个改动文件 | 零命中 |
| 边界 | `git status --porcelain -uall` | ` M packages/dsh-open-design-mcp/src/shared/paste.ts`、`?? packages/dsh-open-design-mcp/tests/shared/paste.spec.ts`、`?? task-back/impl-2.1.md`；`git diff --stat` 只有 paste.ts（+121/−6）。src 下其它文件零改动，`server.ts` 未动 |
| RED 证据 | `task-back/logs/impl-2.1-red.log` | `Test Files 1 failed | 5 passed (6)`、`Tests 14 failed | 39 passed (53)`，14 处 `TypeError: parsePastedConfig is not a function`；落盘 13:02，早于 GREEN 13:04 与 typecheck 13:04 |

### 1. 五条校验与四类失败（互斥且不遗漏）

实现位置 `parsePastedConfig`（`paste.ts:107-126`）+ `parseEntry`（`paste.ts:70-102`），判定次序 `type → command → args → env → cwd`，与 `design.md:310`「先 JSON.parse 再逐字段判定，错误按发生顺序取第一个」一致。

- `type`：`type !== undefined && type !== 'stdio'` → `invalid-field`，点路径 `servers.open-design.type`，缺省放行（`design.md:281`「必须为 `stdio`（或缺省）」）。
- `command`：`typeof !== 'string' || === ''` → `invalid-field`，点路径 `.command`，`expected: 'non-empty string'`。
- `args`：非数组或含非字符串 → `invalid-field`，点路径 `.args`，`expected: 'string[]'`。
- `env`：非普通对象或值含非字符串 → `invalid-field`，点路径 `.env`，`expected: 'Record<string, string>'`；`isRecord` 排除数组与 `null`。
- `cwd`：仅「存在且非字符串」→ `invalid-field`，点路径 `.cwd`（设计只标 `cwd` 可缺省，未说类型，但漏判会让 `cwd: 7` 以非法类型进入 `ParsedServer`，补判正确）。

四类互斥性：`JSON.parse` 失败 → `invalid-json`；顶层非 JSON 对象或 `servers` 非普通对象 → `missing-servers`；`servers` 无 `open-design` 键 → `missing-entry`；键在但形态非法 → `invalid-field`。四条分支覆盖全部输入路径，无重叠、无遗漏。

实测边界归属（`node` 直调源码，16 形态）：

| 输入 | 归类 | 点路径/细节 |
|---|---|---|
| `null` / `undefined`（非字符串实参） | `missing-servers` / `invalid-json` | 均不抛；`undefined` 由 `JSON.parse` 抛 SyntaxError 被 catch |
| `''` / `'   '` / `'{'` | `invalid-json` | `detail` 带解析器原文 |
| `'[]'` / `'42'` / `'true'` / `'"s"'` | `missing-servers` | `detail: '顶层缺少 servers 对象'` |
| `'{"servers":[]}'` / `'{"servers":"x"}'` / `'{"servers":null}'` / `'{"servers":1}'` | `missing-servers` | 同上 |
| `'{"servers":{"open-design":null}}'` | `invalid-field` | `field: 'servers.open-design'`、`actual: 'null'` |
| `'{"servers":{"open-design":[1]}}'` | `invalid-field` | `actual: 'array'` |
| `'{"servers":{"open-design":{"type":"stdio","…","cwd":null}}}'` | `invalid-field` | `field: 'servers.open-design.cwd'`、`actual: 'null'` |
| 2000 层嵌套数组顶层 | `missing-servers` | 不抛（深层结构在 `isRecord` 首判即退出） |
| 合法条目（含空 `env`、空 `args`） | `ok: true` | `ignored: []`、`name: 'open-design'` |

**绝不抛异常**成立：探针遍历上述全部形态（含 `null`、`undefined` 这类非 `string` 实参）无一次 throw；单测 `tests/shared/paste.spec.ts:171-180` 另以 9 形态钉住后置条件。

### 2. `missing-entry.expected` 恒为 `'open-design'`

`paste.ts:123` 直接写 `expected: SERVER_NAME`，`SERVER_NAME` 为 `'open-design'` 字面量常量（`server.ts:18`），结构上无第二个取值来源；入口处未硬编码字符串，全文件无 `'open-design'` 字面量（条目路径前缀 `ENTRY_PATH` 亦由常量拼出）。实测四种缺失形态全部返回同名值：

```
{"servers":{}}                  → {"kind":"missing-entry","expected":"open-design"}
{"servers":{"a":1,"b":2}}       → {"kind":"missing-entry","expected":"open-design"}
{"servers":{"Open-Design":{}}}  → {"kind":"missing-entry","expected":"open-design"}
{"servers":{"open_design":{}}}  → {"kind":"missing-entry","expected":"open-design"}
```

单测 `paste.spec.ts:96-101` 用 `toEqual({ kind: 'missing-entry', expected: 'open-design' })` 整对象比对（不接受多余键、不接受别的值）。

### 3. 多条目时 `ignored`

`paste.ts:126`：`Object.keys(servers).filter((key) => key !== SERVER_NAME)` — 列全其余键、保原文键序、按定义不含 `open-design` 自身。单测 `paste.spec.ts:154-169` 以三条目输入断言 `ignored === ['other-server', 'another']`，并另断 `server.name === 'open-design'`、`server.command` 取本插件条目。合法输入一例另断 `ignored === []`（`paste.spec.ts:63`）。注意：被忽略条目的形态不被校验（`{"servers":{"a":1}}` 与 `{"servers":{"a":{"command":1}}}` 同样只进 `ignored`），与 `design.md:282`「`ignored` 列出 `servers` 下被忽略的其它键」一致，未越界校验他人条目。

### 4. `formatPastedConfig` 的键面与往返

- 只写 `name` / `command` / `args` / `env` 四键，`cwd` 存在才写（`paste.ts:135-146`），共五键上限；实测最小条目输出确认无 `scriptPath` / `dataDir` / `type` / 其它键。
- 派生字段不回写：`scriptPath`（`args[0]`）与 `dataDir`（`env.OD_DATA_DIR`）只在成功支派生（`paste.ts:88-89`），format 侧不读。
- 往返：`parse(format({name:'open-design',command:'od',args:['mcp'],env:{}}))` → `{"name":"open-design","command":"od","args":["mcp"],"env":{},"scriptPath":"mcp"}`，五键恒等，`scriptPath` 由 `args[0]` 复算得同一值。
- 测试是否「偷偷比派生字段」：`paste.spec.ts:192-196` 逐项只比五键；`:207` 一例比整个对象含 `scriptPath`/`dataDir`，二者由同一实现派生、恒等成立，属**加强**断言而非替五键打掩护，不构成作弊。
- **CONCERNS ①（不写 `type: 'stdio'`）判定：合规，不驳回。** 依据三条：`design.md:281` 明写「`type` 必须为 `stdio`（或缺省）」；`ParsedServer`（`server.ts:26-34`）无 `type` 字段，故 `parse(format(s)) ≡ s` 的恒等面本就不含 `type`；`design.md:282` 的不变量是「往返恒等」，写 `type` 反而会向 `ParsedServer` 引入不存在的事实。任务 2.1 原文亦只要求「只序列化五个字段」。下游注册所需的 `transport: 'stdio'` 由注册侧（3.x）拼装，不属本票。

### 5. CONCERNS ②（`invalid-field.actual` 取形态）

**判定：合规。** `design.md:296` 只声明 `actual: string`，语义由 `design.md:643` 的错误分类表钉住：`invalid-field` 的响应是「指出点路径、**期望类型**、**实际类型**」——`actual` 就是类型名，`describeValue` 归一为 `undefined` / `null` / `array` / `object` / `typeof` 五类，正对「实际类型」。对用户排查够用：`type: 'sse'` 报 `field: 'servers.open-design.type'`、`expected: 'stdio'`、`actual: 'string'`，可读且指到具体字段（需求 1.2 只要求指明具体字段）。实现者自述里「design 写的是『要求的形态与实测形态』」一句用词不严谨（design 无此原话），但落定行为符合 643 表；唯一可议处见 S-1（空串场景 `actual: 'string'` 与「类型不符」的口径错位）。

### 6. 性能断言

`paste.spec.ts:212-226`：夹具取实测形态条目（8 个 env 键、完整 `$TMPDIR` 侧端点），`formatPastedConfig` 写回 919 字符（断言 `> 850 && < 1000`），预热一次后 `performance.now()` 只包住 `parsePastedConfig(text)` 一次调用——**测的确实是解析本体**，不含 `stringify`、不含 format，结果另断 `result.ok`，不是空转计时。

脆弱性评估：单次 wall-clock 采样，理论受抖动影响。本次独立探针连测 30 次：min 0.0020 / med 0.0023 / max 0.0160 ms，相对 5 ms 阈值余量约 300 倍，实测不抖。**不判 Important**（评审口径「不稳定即 Important」的前提未成立），建议见 S-2。

### 7. RED 证据真实性与顺序

- 落盘 `task-back/logs/impl-2.1-red.log`（11.4 KB，13:02）内容为 `Test Files 1 failed | 5 passed (6)`、`Tests 14 failed | 39 passed (53)`、14 处 `TypeError: parsePastedConfig is not a function`，逐例点名 `tests/shared/paste.spec.ts` 各 `it`。
- 文件时间序：red 13:02 → green 13:04（`Tests 53 passed`）→ typecheck 13:04，与「先写测试跑红、再实现转绿」一致；两次运行总数同为 53，说明测试文件在 RED 阶段即已完整。
- RED 的失败原因是「函数不存在」而非断言不符，属新增纯函数的正常 TDD 形态（14 例全数落红、无一例因别的原因红），证据**有效**，不等同于空 RED。
- 局限（不构成驳回）：未留下「断言级」红（例如函数先返回桩值再逐条转绿），因此「测试能抓住错误实现」只由本轮复核（下段「12. 测试质量」实测推理）保证，不由 RED 日志保证。

### 8. 边界遵守

`_Boundary: PasteParser_` = `src/shared/paste.ts` 的解析面。实际改动面：`src/shared/paste.ts`（改）、`tests/shared/paste.spec.ts`（新建），外加回执 `task-back/impl-2.1.md`（未跟踪）。`src/shared/server.ts` 的类型面**零改动**（`git diff` 无该文件），未提前落地 2.2–2.5 的任何函数，未碰 client/router 面，未改 `tasks.md`。边界：**WITHIN**。

边界审计：无跨边界隐藏依赖，无「局部任务变质为集成任务」。新增的 `paste.ts → server.ts` 运行时值边（取 `SERVER_NAME`）在设计声明的入向依赖（ServerShape）之内，无运行期环（`server.ts:10` 为 `import type`），已在模块头注释登记（见 F-4）。

### 9. requirements 一致性（1.1 / 1.2 / 1.3）

- **1.1**：`parsePastedConfig` 返回 `command` / `args` / `env`（+ `name` / `cwd`）并派生 `scriptPath` / `dataDir`，供界面核对——解析面义务完成，显示属卡片（5.x）边界。
- **1.2**：非法结构 / 缺 `servers.open-design` / 缺命令字段三类都能拒绝并指名具体字段（四类失败 + 点路径），满足「拒绝保存并指明缺失或非法的具体字段」。
- **1.3**：只采用 `open-design` 条目，`ignored` 列全其余键，界面可据此「明示其余条目被忽略」。

### 10. design 一致性（`design.md:272-312`）

两个纯函数（无读文件、无 spawn、无环境变量访问，`paste.ts` 全文无 `fs` / `child_process` / `process.env`）；只识别 `servers.open-design`；字段规则逐条对得上 281；不变量三条（`name` 恒为 `open-design`、`ignored` 列其它键、往返恒等）全部成立；派生 `scriptPath` / `dataDir` 符合 283；后置条件「`invalid-field.field` 用点路径」与「不抛异常」成立；校验次序符合 310。无静默替换设计强制选项之处。

### 11. 错误处理（不静默吞）

`JSON.parse` 的异常被 catch 并转成 `invalid-json`（保留解析器 `message`），不是静默返回 `null`；字段错误逐条带 `field` / `expected` / `actual`；无空 `catch`，无 `any`，无被吞的失败支。`describeValue` / `isRecord` / `invalidField` 三个小助手把「归类」与「拼点路径」集中，重复点少。

### 12. 测试质量（会否因破坏实现而红）

14 例覆盖：合法输入（含 `type`/`cwd` 缺省两支）、四类失败各至少一例且多数为多变体循环、多条目、9 形态不抛异常、五键往返两支、性能一例。逐项对照实现可确认**移除实现即红**：删掉 `type` 判定 → `invalid-field：type 非 stdio` 红；删掉 `args` 元素类型检查 → `args` 循环用例红；删掉 `env` 值检查 → `env` 用例红；`ignored` 改为 `[]` → 多条目用例红；format 多写 `scriptPath` → 往返用例红。测试证明的是需求行为而非搭架子，且未出现「只断 `ok` 不断内容」的空壳断言（唯一例外是耗时例只断 `ok` + 阈值，属其目的本身）。
