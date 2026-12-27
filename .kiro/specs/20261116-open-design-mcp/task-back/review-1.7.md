---
VERDICT: APPROVED
TASK: 1.7
RC: 0
EVIDENCE: task-back/review-1.7.md
---

# 任务 1.7 评审 · 定义共用契约（纯类型面 + 一个常量）

评审对象：`packages/dsh-open-design-mcp/src/shared/server.ts`（新增，135 行）、`src/shared/paste.ts`（新增，35 行）、`tests/shared/contracts.spec.ts`（新增，306 行 / 16 用例）。
判据来源：`tasks.md:58–63`、`requirements.md:15–23`（需求 1）、`requirements.md:53–61`（需求 5）、`design.md:270–346`（共用面 PasteParser / ServerShape）、`design.md:388–403`（PluginEntry Service Interface）、`design.md:484–524`（StatusFeed）、`design.md:539–548`（Probe）、`design.md:424–444`（AutoDetect）、`design.md:118–154`（目录结构）、`design.md:607–628`（数据模型）、`task-back/api-findings.md` 第二、三项。

实现者自述已全部自行复核，未采信：改动面以 `git status --porcelain -uall` 为准，字段以 design 原文逐项比对，门禁以本次实跑为准。

## 发现明细

无 Critical / Important 级发现。以下三条为非阻塞项，APPROVED 不依赖其修复。

1. **Suggestion（常量真源不一致，符合 design 原文，故非缺陷）** — `paste.ts:26` 的 `missing-entry.expected` 写字面量 `'open-design'`，而 `server.ts:27` 的 `ParsedServer.name` 写 `typeof SERVER_NAME`。design `design.md:295` 原文即 `expected: 'open-design'`、`design.md:323` 原文即 `name: 'open-design'`，实现逐字照抄，**不构成偏离**。若后续想让常量成为唯一字面量来源，可统一为 `expected: typeof SERVER_NAME`；本票不做，避免擅改 design 口径。

2. **Suggestion（类型层断言的方向性缺口）** — `tests/shared/contracts.spec.ts` 的类型层用「夹具带注解 + `assertNever` 穷尽性」兜住「联合新增变体」「字段增删」「`name` 被放宽」三类漂移（实测有效：`contracts.spec.ts:129` 的 `const pinned: 'open-design' = SERVER_NAME` 与 `:130` 的 `const fromField: typeof SERVER_NAME = SERVER.name` 在编译期互钉）。但它兜不住**必填字段被降级为可选**：把 `ParsedServer.command` 改成 `command?: string` 后，`:148` 的 `minimal` 夹具仍能编译且全部用例仍绿。属契约 spec 的常见边界，非本票阻断项；若要补，加一条 `// @ts-expect-error` 的缺字段夹具即可（缺 `command` 的 `ParsedServer` 字面量必须报错）。

3. **FYI（跨票口径提醒）** — `ProbeOutcome` 失败支按 `design.md:542` 不含 `durationMs`，而上游 `McpProbeFailure` 带 `durationMs`（`api-findings.md` 第六项），`design.md:622` 的数据模型表也把 `durationMs` 列在 `ProbeOutcome` 属性里。本票按 design 代码块落地是正确选择；4.1 实现探测面时若需在失败支报耗时，应改 design 代码块（属规格修订），**不得**在实现里自行加字段。

## 逐条核实

### 1. 逐字段对照 design（结论：逐项一致，无多造字段、无漏字段）

| design 原文 | 行号 | 实现 | 判定 |
|---|---|---|---|
| `ParsedServer { name: 'open-design'; command: string; args: string[]; env: Record<string,string>; cwd?; scriptPath?; dataDir? }` | 322–330 | `server.ts:26–34`，同序同选性，`name` 取 `typeof SERVER_NAME`（= `'open-design'` 字面量，见第 2 项） | 一致 |
| `RegistrationState` 五支：`idle` / `unparsed{failure}` / `connecting` / `connected{toolCount}` / `failed{reason}` | 332–337 | `server.ts:46–51` | 一致 |
| `StatusView { enabled; hasConfig; state; command? }` | 339–344 | `server.ts:60–65` | 一致 |
| `ProbeOutcome` 成功支 `{toolCount, toolNames, endpoint, durationMs}`；失败支 `{stage:'connect'\|'list', timedOut, message}` | 540–543 | `server.ts:74–76` | 一致 |
| `DetectFailure` 四 kind：`no-install{detail}` / `unreadable-install{detail}` / `endpoint-missing{candidates}` / `endpoint-not-socket{candidates}` | 425–429 | `server.ts:84–88`，四 kind **齐** | 一致 |
| `DetectOutcome` 成功支 `{server, endpoint, notes}`；失败支 `{failure}` | 431–433 | `server.ts:94–96` | 一致 |
| `ManagedServerView { name: string; state: string; toolCount?; reason? }` | 499–504 | `server.ts:105–110` | 一致 |
| `ResolvedConfigView { enabled: boolean; parsed: ParseResult \| null }` | 390–393 | `server.ts:118–121` | 一致（`interface` → `type` 为等价写法，无行为差异） |
| `StatusReaders` 三方法 | 506–510 | `server.ts:131–135` | 一致，见第 3 项 |
| `ParseFailure` 四支：`invalid-json{detail}` / `missing-servers{detail}` / `missing-entry{expected:'open-design'}` / `invalid-field{field, expected, actual}` | 292–296 | `paste.ts:23–27` | 一致 |
| `ParseResult` = `{ok:true; server; ignored}` \| `{ok:false; failure}` | 298–300 | `paste.ts:35` | 一致 |

- **多造字段**：零。`scriptPath` / `dataDir` 是 `design.md:328–329` 明文规定的派生展示字段，属规定而非自创。
- **漏字段**：零。逐支点数：`ParseFailure` 4 支、`RegistrationState` 5 支、`DetectFailure` 4 支、`ProbeOutcome` 2 支、`DetectOutcome` 2 支、`ParseResult` 2 支，全部与 design 支数相同。
- **`RegistrationState` 与「六态」的关系**：design `design.md:316–317` 明确「数据结构是五态（idle / unparsed / connecting / connected / failed），界面呈现为六形态（`idle` 按 `hasConfig` 分两支）」。故类型层落 5 支即正确，六形态由 `StatusView.hasConfig` 承载（`server.ts:36–45`、`:57` 的 JSDoc 已写明该关系）。**没有漏，也没有多造 `disabled` / `stopped` 一类第六支**。
- **上游形态泄漏**：无。`api-findings.md` 第三项显示 `list()` 返回嵌套 `{name, configured, status}`，`status.toolCount` 只在 `connected` 支存在；实现按 design 保持扁平四字段，未引入上游类型，未提前把管理器形态泄漏进共用面。上游 entry 的 `transport` / `url` / `headers` / `enabled` 等管理器侧字段均未出现在 `ParsedServer` 中，与 `api-findings.md` 第二项「entry 只传 transport/command/args/env/cwd」一致。

### 2. `SERVER_NAME` 取值与类型可证明性（结论：真等于 `'open-design'`，且编译期可证）

- 取值：`server.ts:18` `export const SERVER_NAME = 'open-design'`。`const` + 字面量初始化、无类型注解 → 推断为**字面量类型** `'open-design'`，`typeof SERVER_NAME` 因此是 `'open-design'` 而非宽 `string`。
- **运行时断言**：`contracts.spec.ts:124–126` `expect(SERVER_NAME).toBe('open-design')`（值层）。
- **编译期断言（关键）**：`contracts.spec.ts:129` `const pinned: 'open-design' = SERVER_NAME`——若 `SERVER_NAME` 是宽 `string`，此赋值即 TS2322；`:130` `const fromField: typeof SERVER_NAME = SERVER.name` 反钉 `ParsedServer.name` 与本常量同型。`:136` `const missingEntry: ParseFailure = { kind: 'missing-entry', expected: SERVER_NAME }` 再证常量可赋给 `expected: 'open-design'`。三条都是**编译期**证明，本次 `typecheck` RC=0 即证据成立。
- 结论：`typeof SERVER_NAME` 不会让 `ParsedServer.name` 变宽——`design.md:323` 的 `name: 'open-design'` 与 `name: typeof SERVER_NAME` 在同一次编译下等价（互相可赋）。

### 3. `StatusReaders` 三层方法与返回类型（结论：齐，且返回类型对得上 design）

- `getResolved(): ResolvedConfigView`（`server.ts:132`）↔ `design.md:507`，返回 `enabled: boolean` + `parsed: ParseResult | null`，与 `design.md:398` 的后置条件（未启用时 `parsed` 仍可非空）在注释 `server.ts:115` 里写明。
- `getViews(): ManagedServerView[]`（`:133`）↔ `design.md:508`，条目**直接复用** design 的 `ManagedServerView`，未另立结构（符合 `tasks.md:60` 的「不另立结构」）。
- `getMountError(): string | null`（`:134`）↔ `design.md:509`：**逐字一致**，含 `null` 而非 `undefined` / 空串；`contracts.spec.ts:259–263` 覆盖 `null` 与非空文本两支（`'mcpManager 不可用'`）。
- 折叠次序的三方法分工（挂载错误优先于「无条目」、`getViews()` 给 `state`/`toolCount`/`reason`）写进 `server.ts:123–130` 的 JSDoc，与 `design.md:513–514` 一致；本文件不实现折叠（折叠归 2.3），符合票面「类型面」定位。

### 4. 零运行时逻辑（结论：成立）

- `server.ts` 的全部导出：1 个 `const SERVER_NAME` + 10 个 `export type`；`paste.ts`：2 个 `export type`。**无函数体、无正则、无默认对象、无不变量常量、无 `as const`、无工厂**。
- 逐一排除：`rg -n 'function|=>|new RegExp|/\^|as const' src/shared` 对两文件零命中（`server.ts` 仅 JSDoc 文本）；`parsePastedConfig` / `formatPastedConfig`（2.1）与 `readStatus`（2.3）**均未出现**，`paste.ts:4–6` 只用注释交代「实现在解析面落地」。
- `server.ts` ↔ `paste.ts` 两条 `import type`（`server.ts:10`、`paste.ts:13`）编译期抹除，运行期无模块边——无循环依赖的运行期后果。实测 `vitest` 直接对 `server.ts` 取 `SERVER_NAME` 值导入（`contracts.spec.ts:15`）不触发任何环，且 `oxlint` RC=0 未报 import cycle。

### 5. 落点裁决：`StatusReaders` / `ResolvedConfigView` 并入 `server.ts` —— **接受**

- `_Boundary`（`tasks.md:62`）为「ServerShape, PasteParser（类型面）, StatusFeed（类型面）」：`StatusReaders` / `ManagedServerView` 正是 StatusFeed 的**类型面**（`design.md:494–511` 明确「读取入口由装配注入，契约如下」），`ResolvedConfigView` 是 `PluginEntry` Service Interface 的返回类型——两者都在本票边界内，**不存在越界**。
- `design.md:141–143` 的目录结构把 `src/shared/` 约束为 **两个文件**（`server.ts` / `paste.ts`），且 `server.ts` 的职责注释是「ParsedServer、状态五态、常量」。为了实现者方便新开第三个文件反而会偏离目录计划；按 `server.ts` 合并是**更贴合 design 目录计划**的实现细节。
- 「会不会让 2.3 / 3.1 找错文件」：`server.ts:1–9` 的模块文档已写明本文件「服务器形状、状态五态与**状态读取的三层方法**」，`:123–130` 又专门交代注入契约的三方法分工。按 `StatusReaders` 符号 grep 即直接命中，无需猜测。**无需拆分，亦无需额外指路注释**；建议（不阻断）2.3 落地时在 `behaviors/status.ts` 的 JSDoc 里反向指一句「入参契约见 `shared/server.ts`」，那是 2.3 的分内事。

### 6. `any` / 变相绕过自查（结论：干净）

- `rg -n '\bany\b' packages/dsh-open-design-mcp/src/shared` → `RC=1`（零命中），与实现者自述一致。
- 变相绕过排查：`unknown` 零命中；`Record<string, unknown>` 零命中；唯一的 `Record` 是 `env: Record<string, string>`（`server.ts:30`），属 design `design.md:326` 原文。`as` 断言在 `src/shared` 内零命中（测试文件内有 `failures[3]!` 非空断言一处，属测试夹具，非生产面）。无 `@ts-ignore` / `@ts-expect-error` / `@ts-nocheck`。

### 7. 越界核查（结论：无越界）

- `git status --porcelain -uall` 全量输出仅 4 条：3 个新文件 + `task-back/impl-1.7.md`；**无 modified / deleted / renamed**，即 `tasks.md`（未勾选）、`design/**`、`requirements.md`、其它包、仓根 `task-back/` 全部零改动。
- 1.2 / 1.5 / 1.8 的既有产物未被触碰：`src/behaviors/config.ts`、`src/index.ts`、`src/version.ts`、`src/client/**`、`tests/behaviors/config.spec.ts`、`tests/version.spec.ts`、`tsconfig*.json`、`vitest.config.ts`、`README.md`、`docs/limits/open-design-mcp.md` 均不在改动清单内。
- 目录内文件清点：`src/shared/` 恰为 `server.ts` + `paste.ts` 两个文件（无第三个），`tests/shared/` 恰为 `contracts.spec.ts`；未把 `parsePastedConfig`（2.1）/ `readStatus`（2.3）/ 路由 / 组件提前落地。
- 实现者自述的「heredoc 误写到仓根」后遗症：仓根 `ls` 无 `server.ts` 残留，`git status` 亦无，已闭环。

### 8. 门禁实测（本次自行运行，未采信自述）

| 命令 | RC | 关键输出 |
|---|---|---|
| `pnpm -C packages/dsh-open-design-mcp typecheck` | **0** | `$ tsc --noEmit`，无报错 |
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | **0** | `Test Files 3 passed (3)` / `Tests 33 passed (33)`，含 `tests/shared/contracts.spec.ts (16 tests)` |
| `oxlint --config .oxlintrc.json packages/dsh-open-design-mcp/{src,tests}/shared` | **0** | `Found 0 warnings and 0 errors.`（108 rules） |
| `rg -n '\bany\b' .../src/shared` | 1（零命中） | — |
| `rg -n 'TBD\|TODO\|FIXME\|HACK\|XXX' .../{src,tests}/shared` | 1（零命中） | — |
| 密钥扫描 | 干净 | 无 token / key / secret 字面量；测试夹具里的路径均为 `/Applications/...`、`/Users/someone/...` 占位 |

- **验收标准覆盖**（`tasks.md:61`）：`typecheck` 通过 ✓、`SERVER_NAME` 为 `open-design` ✓（运行时 + 编译期双证）、`ResolvedConfigView` 与三层 `StatusReaders`（含 `getMountError`）均已导出 ✓、`src/shared` 目录内无 `any` ✓。
- **需求一致性**：需求 1 的四条验收（解析出命令/参数/环境变量供核对、拒绝并指名字段、只采用 `open-design` 且明示被忽略项、保存原文）其数据面由 `ParsedServer` 四必填字段 + `ParseResult.ignored` + `ParseFailure` 四类点路径错误承载；需求 5 的四条（入口显示注册与可用性、未配置提示、失败可触发测试、折叠/展开一致）其数据面由 `StatusView` 的 `enabled`/`hasConfig`/`state`/`command?` 与五态承载——本票只落数据面，行为归 2.x/3.x，无缺件。
- **测试有效性**：契约面无法靠「删实现」验证，改以「改契约即红」为判据。实测式核对三例：删掉联合中任一变体 → `assertNever` 实参报错；`SERVER_NAME` 改值 → `contracts.spec.ts:125` 红；`ParsedServer.name` 放宽为 `string` → `:129`/`:130` 编译红。唯一盲区是「必填转可选」，已列 `## 发现明细` 第 2 条（Suggestion）。
- **无 RED 证据问题**：本票为类型面，实现者给了 `RED_TEST_RC=1` + `RED_TYPECHECK_RC=2`（TS2307 模块缺失）两条前置失败证据，与 `tasks.md:59–61` 的验收目标相关，符合 `kiro-review` 第 5 项。
