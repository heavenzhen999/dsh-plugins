---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: task-back/logs/impl-2.3-{red,green,test,typecheck}.log
---

# 任务 2.3 回执 · 实现状态聚合（行为类，标准 RED → GREEN → REFACTOR）

## 变更摘要

两个新文件，都在 `_Boundary: StatusFeed_` 内：

- `packages/dsh-open-design-mcp/src/behaviors/status.ts`（新建）：落地 design.md:484–523 的 StatusFeed 契约，唯一导出 `readStatus(readers)`，入参即 1.7 落好的 `StatusReaders`（`getResolved()` / `getViews()` / `getMountError()`），由装配侧注入，路由不另读配置。
- `packages/dsh-open-design-mcp/tests/behaviors/status.spec.ts`（新建，10 例）：三个读取器一律以字面量桩注入，不碰真实配置与管理器。

未改 `tasks.md`、未改 `src/shared/server.ts`（只值导入 `SERVER_NAME`，类型导入 `ManagedServerView` / `RegistrationState` / `ResolvedConfigView` / `StatusReaders` / `StatusView`）、未写 2.4 / 2.5 / 3.2 / 3.4–3.7、未碰 client 面、未提交、未跑 `pnpm check:all`。

### 1) 折叠次序（逐条照 `tasks.md:103` 与 `:106`，次序即契约）

| 次序 | 判据（全部来自注入读数） | 产出 | 对应用例 |
|---|---|---|---|
| ① | `getMountError()` 非 `null` 且非空串 | `failed`，`reason` 用该错误 | ① 三例：压过 `connecting`（已启用 + 解析成功 + 无条目）、压过 `idle`（`parsed === null`）、管理器读到视图即抛错时仍判 `failed` |
| ② | `getResolved().parsed === null`（无配置或原文为空） | `idle`，`hasConfig = false` | ②（管理器已报 `connecting`，仍判 `idle`） |
| ③ | 已配置但 `enabled === false` | `idle`，`hasConfig = true` | ③（管理器已报 `connected` + `toolCount`，仍判 `idle`） |
| ④ | `parsed.ok === false` | `unparsed`，携 `failure`，`command` 缺省 | ④ |
| ⑤ | `getViews()` 无 `name === 'open-design'` 的条目，或该条目 `state === 'connecting'` | `connecting` | ⑤ 三支：空数组、`connecting`、同名不匹配（别的服务器 `connected` 不算数） |
| ⑥ | 条目 `state === 'connected'` | `connected`，带 `toolCount` | ⑥ |
| ⑦ | 其余（`failed` / `reconnecting` / `closed` / `waiting-credentials` / `disabled`） | `failed`，`reason` 取条目 `reason`，缺失留空串 | ⑦ 两例：`reconnecting` 带 reason、上游 `failed` 的 `load` 支带 `lastError`（已扁平化为 `reason`）；另加 `cleanup` 支无 `lastError` → `reason: ''` |

`command`：启用且解析成功时取 `parsed.server.command`；未启用或未解析时该键不出现（缺省），由界面显示「未配置」。两向断言各一例（⑥ 附带值断言、③ 与独立用例断言缺省）。

### 2) 三处落地取舍

- **管理器视图惰性取**：`getResolved()` 与 `getMountError()` 先取，`getViews()` 只在走到第 ⑤ 条时才调用。这样 ① 分支完全不依赖管理器——装配侧管理器缺席时 `getViews()` 读不到东西（甚至直接抛错）也不会把「挂载失败」误报成 500。已加用例钉住（读视图抛错仍 `failed`）。
- **`reason` 缺失的标记**：留空串 `''`（不做 `reason ?? '未知原因'` 一类的兜底）。空串即「上游没给原因」，与「上游给了原因」可区分；兜底文案按 3.4 / 3.7 的 state 分支从 3.3 字典取，本函数不拼任何面向用户的文字（`tasks.md:106` 末句、`design.md:522`）。
- **`hasConfig` 独立派生**：`hasConfig = parsed !== null`，不受折叠优先级影响——故 ① 分支下 `failed` + `hasConfig=false` 是合法组合（挂载失败且从未配置）。停用不清除原文，③ 的 `idle` 才是 `hasConfig=true`。

## 证据明细

### RED（先写测试、实现之前跑出的失败）

```bash
pnpm -C packages/dsh-open-design-mcp exec vitest run tests/behaviors/status.spec.ts --maxWorkers=1
# RC=1 → task-back/logs/impl-2.3-red.log
 FAIL  tests/behaviors/status.spec.ts
Error: Cannot find module '../../src/behaviors/status.ts' imported from …/tests/behaviors/status.spec.ts
 ❯ tests/behaviors/status.spec.ts:24:1
 Test Files  1 failed (1)   Tests  no tests
```

`src/behaviors/status.ts` 当时尚不存在：10 条断言全部无从判定，失败原因为模块缺失（未用桩函数顶替，避免「先绿后红」）。

### GREEN（实现到测试通过）

```bash
pnpm -C packages/dsh-open-design-mcp exec vitest run tests/behaviors/status.spec.ts --maxWorkers=1
# RC=0 → task-back/logs/impl-2.3-green.log
 ✓ tests/behaviors/status.spec.ts (10 tests) 3ms
 Test Files  1 passed (1)   Tests  10 passed (10)
```

### 全包与类型

```bash
pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1   # RC=0 → task-back/logs/impl-2.3-test.log
#  Test Files  8 passed (8)   Tests  88 passed (88)
pnpm -C packages/dsh-open-design-mcp typecheck             # RC=0 → task-back/logs/impl-2.3-typecheck.log
#  $ tsc --noEmit（无输出）
```

### 逐条验收对照

| 票面要求 | 落点 |
|---|---|
| 单测覆盖六条折叠规则各一条 | `② idle(hasConfig=false)` / `③ idle(hasConfig=true)` / `④ unparsed` / `⑤ connecting` / `⑥ connected + toolCount` / `⑦ failed + reason`，规则 ① 另计 |
| 「`getMountError()='boom'` 且 `getViews()` 为空 → `failed` 且 `reason='boom'`（优先于 `idle` 与 `connecting`）」 | 第一个 ① 用例：同一桩里 `parsed` 解析成功但无条目（本应 `connecting`），且 `parsed === null` 一支（本应 `idle`），两支均 `{ kind:'failed', reason:'boom' }` |
| `command` 两条断言 | 独立用例「command 两向」：`enabled && parsed.ok` → `/custom/bin/od`；`enabled=false` → `undefined`；另在 ③ 与 ① 用例中复证 |
| 上游 `failed` 的 `cleanup` 支缺 `lastError` 时的行为 | ⑦ 后一例：条目 `{ name, state:'failed' }` 无 `reason` → `{ kind:'failed', reason:'' }`，并断言空串即「缺失」标记 |
| 不订阅 `watch`、不做推送 | `readStatus` 只读三份同步快照，全文件无 `watch` / `AsyncIterable` / 定时器 |
| 不改 `src/shared/server.ts` 既有类型 | 未改动该文件；`RegistrationState` 的 `failed` 只带 `reason: string`，缺省以空串表达，未新增字段（故无需裁决） |
| 不越界 | `git status --porcelain -uall` 只多出本票两个新文件（其余为 2.2 票遗留的既有条目）；两文件 `grep -n 'TBD\|TODO\|FIXME'` 零命中 |

### 自审

- 折叠次序按 `tasks.md:103` 行文由前到后的**判定先后**实现，不是按「态的排列」实现：停用（③）确实压过解析失败（④），故「停用且原文非法」判 `idle` 而非 `unparsed`；无配置（②）压过 `connecting`（⑤）。
- 无常量表、无兜底文案表、无 `watch` 订阅、无 `ctx` 依赖——本函数是纯折叠，运行时只依赖三个注入读数。
- 每个用例都构造成「若次序写反就会判成另一态」的输入（② 给了管理器 `connecting`、③ 给了 `connected`、④ 给了 `connected`），避免测试只能证明 happy path。

### CONCERNS（非阻断，供评审裁决）

1. `toolCount` 的 `?? 0`：上游 `connected` 支必带 `toolCount`（`api-findings.md` 第三项），票面未规定其缺失时的行为。现按 0 兜底并保持 `connected` 不降级——若评审认为应判 `failed` 或另立标记，需改一行（且可能要动 `shared/server.ts` 的类型，属越界，故未擅自改）。
2. 管理器下发的 `disabled` 态按 ⑦ 归 `failed`：这是 `tasks.md:103`「其余 → `failed`」的字面结果；本插件注册时恒 `enabled=true`，实践中不可达，未擅自并入 `idle`。
3. 挂载错误的判据取「非 `null` 且非空串」，即空串视为无错误（装配侧若写空串不会把状态锁死在 `failed`）。
4. 未在 `src/index.ts` 增加导出：`readStatus` 由 3.2 的动作文件直连 `behaviors/` 引用（`tasks.md:144` 的同一面动作策略），装配与包根导出归 3.1。
