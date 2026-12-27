---
STATUS: READY_FOR_REVIEW
TASK: 3.7
RC: 0
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-3.7-*.log
---

# 3.7 展开态结果区（行为类 UI，RED → GREEN → REFACTOR）

## 变更摘要

本票只做**结果区渲染**与**展开态测试入口**，不接管折叠态按钮与展开逻辑（3.4 未改）。

1. **新增 `src/client/components/settings/probe-result.tsx`**：把 `CardModel.probe` 与
   `busy === 'testing'` 渲染成三态，自身不持状态、不发请求。
   - 进行中：`testRunningTitle` + `testRunningHint`（「最多等 15 秒」），`data-state="pending"`。
   - 成功：`testSuccessTitle` 插 `{count}`（`toolCount` 原值）与 `{duration}`（`durationMs/1000`
     一位小数）；工具名前 5 个逐个上 chips，其余折叠成一枚 `testMore`（`{n}`）；末行
     `testEndpointSuccess` + `endpoint`（等宽）。
   - 失败：`testFailedTitle` 插 `{stage}`（`connect` → `testStageConnect`，`list` →
     `testStageList`）；`timedOut` 时在同一标题后追加独立 `<span>` 的 `testTimedOut` 标记
     （未超时不出现该标记）；`testFailedBody` 插 `{message}`。
2. **`open-design-mcp-settings-card.tsx`**：展开态保存行新增「测试连接」入口
   （`styles.secondary`，`disabled={busy}`，`onClick → store.runTest()`——复用 3.4 的触达路径，
   不新造请求逻辑）；文案在途 `testRunning`、上次失败 `buttonRetest`、其余 `buttonTestConnect`。
   保存行下方挂 `<ProbeResult probe={probe} testing={busy === 'testing'} t={translate} />`。
   `probe` 直接读同一份 `state.model`，未另建状态。
3. **`src/client/i18n/index.ts`**：字典缺「失败支是否超时」的词条，最小补一条
   `testTimedOut`（zh「等待超时」/ en「Timed out」），中英等集、无空值。
4. **`open-design-mcp-settings-card.module.css`**：新增 `.result`（容器，`line-height: 1.6`）、
   `.resultHead`（h3，`margin: 0`）、`.resultText`（p，`margin: 0`）、`.chips` / `.chip` /
   `.chipMore` / `.mono` / `.timedOut` / `.spinner`；语义色只落在边框与标题（宿主无 `*-bg` 语义底
   token），`prefers-reduced-motion` 关掉 spinner 动画。
5. **`tests/client/i18n/locales.spec.ts`**：把新键 `KEY.testTimedOut` 登记进「测试结果区三态」
   分组（该 spec 的「没有未登记的键」判据要求新增键归组）。
6. **新增测试**：`tests/client/components/settings/probe-result.spec.tsx`（jsdom，组件三态 + 卡片集成 +
   字典联动）与 `tests/client/components/settings/probe-result-css.spec.ts`（node，CSS 源码正则）。

未改：`tasks.md`、`src/shared/**` 类型与路由、`behaviors/**`、`design/**` HTML、3.5 / 3.6 的
区块与 3.4 的折叠态逻辑；未提交。

## 证据明细

日志目录（绝对路径）：
`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-f24aa968/.kiro/specs/20261116-open-design-mcp/task-back/logs/`

### RED（测试先写，实现前跑）

| 步骤 | 命令 | 结果 | 日志 |
|---|---|---|---|
| 基线（改动前） | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | RC=0，17 文件 / 202 测试通过 | `impl-3.7-baseline.log` |
| RED-1 | 同上，加 `probe-result.spec.tsx` | RC=1，`probe-result.tsx` 模块不存在（收集失败） | `impl-3.7-red.log` |
| RED-2 | 空壳 `ProbeResult` 返回 `null` 后重跑 | RC=1，**12 failed / 1 passed**（唯一通过的是「无结果不渲染」） | `impl-3.7-red2.log` |

RED-2 的失败正是对行为的断言：找不到 `data-testid="open-design-mcp-probe"`、找不到
`buttonTestConnect` 入口、`zh[KEY.testTimedOut]` 未定义等。

### GREEN / REFACTOR

| 步骤 | 结果 | 日志 |
|---|---|---|
| 首轮 GREEN | RC=1，12/13 通过（1 条断言写错：成功支的展开按钮应为 `buttonTestConnect` 而非 `buttonRetest`） | `impl-3.7-green1.log` |
| 修正测试（CSS spec 注释里 `**/` 提前闭合、CSS 相对路径三级） | RC=1，15/16 | `impl-3.7-green2.log` |
| 定稿 | **RC=0，2 文件 / 16 测试通过** | `impl-3.7-green3.log` |

### 字典联动（改一条 → 验红 → 复原）

`impl-3.7-dict-mutation.log`：把 `zh[KEY.testSuccessTitle]` 改成「连接成功（已改）· …」后，
以旧字面量锚定的临时断言立刻变红（`Unable to find an element with the text: 连接成功 · 6 个工具 · 1.2 s`）；
复原字典后重跑转绿；临时 spec 已删除。
另在 `probe-result.spec.tsx` 里有常驻的 patched-`t` 用例：折叠态徽标与展开态按钮 / 结果区标题
在换字典后同时换成 `⟨key⟩`（折叠态摘要取 `StatusView.command` 真值，不经字典）。

### 验收逐条（本票）

| 验收项 | 断言位置（`probe-result.spec.tsx`） |
|---|---|
| 成功四字段：工具数 / 耗时 | `标题带工具数与耗时（数值逐项断言，措辞取自字典）`：`head.textContent` 含 `'6'` 与 `'1.2'` |
| 成功：工具名 | `工具名逐个上 chips，超出前五个折叠成「其余 N 个」`：前 5 个逐个可见、第 6 个不可见、`testMore` 为「其余 1 个」 |
| 成功：端点 | `端点单独一行…`：`testEndpointSuccess` + `ENDPOINT` 原值 |
| 失败：阶段 | `启动阶段失败…`（`testStageConnect`）/ `读工具阶段且超时…`（`testStageList`） |
| 失败：是否超时 | 同上：未超时时 `head.textContent` **不含** `testTimedOut`；超时时含 |
| 失败：message 摘要 | 同上：`fill(testFailedBody, { message })` 原值上屏 |
| 进行中 | `进行中显示状态标题与等待说明…`：`data-state=pending` + 标题 + 提示 |
| 展开态触发入口 | `展开态自带「测试连接」入口…`：点它 → `POST /test` 恰 1 次 → 结果区 pending |
| 进行中禁重复触发 | `进行中重复触发被禁用…`：按钮 `disabled`，再点后 `testCallCount === 1`；折叠态按钮同被 busy 门控 |
| 折叠态点测试 → 结果区进行中 | `折叠态点「测试」后结果区进入进行中…` |
| 失败不改写折叠态 | `测试失败不改写折叠态…`：徽标 `已连接 · 22 个工具`、摘要仍是 `command`；且入口换成 `buttonRetest` |
| 展开再收起不变 | `展开再收起后徽标与摘要不变…`：收起后徽标/摘要不变，再展开结果区仍是 ok |
| 词句来自字典 | patched-`t` 用例 + 字典联动实验 |
| 样式纪律 | `probe-result-css.spec.ts`：`.result` 有 `line-height: 1.6`；`.resultHead` / `.resultText` 有 `margin: 0` |

### 门禁

| 命令 | RC | 结果 | 日志 |
|---|---|---|---|
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0 | 19 文件 / **218 测试通过** | `impl-3.7-test.log` |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | `tsc --noEmit` 无输出 | `impl-3.7-typecheck.log` |
| `pnpm -C packages/dsh-open-design-mcp build` | 0 | `Build complete` | `impl-3.7-build.log` |
| `node_modules/.bin/oxfmt <本票 6 个文件>` | 0 | 6 files | `impl-3.7-oxfmt-write.log` |
| `node_modules/.bin/oxfmt --check packages` | 0 | 602 files，零命中 | `impl-3.7-oxfmt-check.log` |

未跑 `pnpm check:all`（按票面要求）。

### 改动文件面（`git status --porcelain -uall`）

```
 M packages/dsh-open-design-mcp/src/client/i18n/index.ts
 M packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css
 M packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx
 M packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts
?? packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx
?? packages/dsh-open-design-mcp/tests/client/components/settings/probe-result.spec.tsx
?? packages/dsh-open-design-mcp/tests/client/components/settings/probe-result-css.spec.ts
```

### 需评审关注（非阻塞）

- 设计稿失败态还有一行灰色「本次用到的端点」，但 `ProbeOutcome` 失败支不携带 `endpoint`，
  字典里的 `testEndpointFailed` 本票**未渲染**（不编造数据）。
- 设计稿的成功/失败浅色语义底（`--ok-bg` / `--danger-bg`）在宿主 token 里没有对应项，故底色
  统一 `bg-layer-2`、语义色只落在边框与标题。
- 进行中结果区与折叠态摘要同为 `role="status"`；测试按 DOM 顺序取第一个作为折叠态摘要。
