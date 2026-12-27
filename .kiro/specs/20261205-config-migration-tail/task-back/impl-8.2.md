---
STATUS: DONE
TASK: 8.2
RC: 0
EVIDENCE: task-back/logs/impl-8.2-acceptance.log; task-back/logs/impl-8.2-typecheck.log; task-back/logs/impl-8.2-focused.log; task-back/logs/impl-8.2-lint.log
---

# 回执：8.2 桥档读数直接断言与计数用例（dsh-figma-mcp）

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-figma-mcp/tests/client/components/settings/card-api.spec.ts` | **新增**（94 行）：`readBridgeStatus` 四条取数路径的直接断言，`fetch` 用 `vi.stubGlobal` 替身，不依赖真实桥进程 |
| `packages/dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx` | +4 处：文件头补 8.2 口径；新增结构异常读数用例组（3 条）与三处调用面成功 / 失败用例组（3 条）；新增 `malformedReading` 辅助与缺 `state` 读数常量 |

未改 `src/**`（本票无需实现改动：8.1 已把读数收敛到唯一通道，取数面的 fail-open 与卡面默认分支均为既有实现）；未改 `tasks.md`、未 `git add` / `git commit`、未碰其它包。本票的改动只在 `tests/**` 与 `task-back/**`。

## 1. 取数面四条路径直接断言（`card-api.spec.ts`，4 条用例）

| 路径 | 替身形态 | 断言 |
| --- | --- | --- |
| 成功 | `fetch` 返回 `{ json: async () => STATUS_READY }` | `readBridgeStatus()` **同一引用**返回快照（`toBe`，证明不复制、不改写）；`fetch` 恰调 1 次、URL 为 `FIGMA_MCP_ROUTES.status`、第二参数 `undefined`（只读 GET，不带方法与请求体） |
| 错误信封 | `json()` 返回 `{ error: { code, message } }` | `resolves.toBeNull()`（不抛错） |
| 网络异常 | `fetch` 自身抛 `Error('offline')` | `resolves.toBeNull()`（fail-open） |
| 非 JSON | `fetch` 成功但 `json()` 抛 `SyntaxError` | `resolves.toBeNull()` |

文件头同时写明：结构异常读数**不在本文件断言**（取数面盲转、不校验），该行为落在卡面渲染层，避免把 `card-api` 锁进「合法快照」之外的第二份契约、也不为此扩导出面。

## 2. 结构异常分支：断言落点与理由

**落点**：`figma-mcp-settings-card.spec.tsx:569–598` 的 `· 结构异常读数：取数面不校验、卡面落灰档「状态未知」`，三条用例分别以替身 `api` 返回三种结构异常读数：

1. **缺 `state`**（`READING_WITHOUT_STATE`，其余 6 字段齐全的合法 JSON）；
2. `state` **类型不符**（`state: 42`）；
3. `state` 在四态闭集外（`state: 'reconnecting'`）。

三条都断言：状态段的行 / 状态点 / 徽章三处档位均为 `gray`，`DOT_STATE_OF_TIER.gray` 与 `TAG_TONE_OF_TIER.gray` 同档取色（不造第五档），徽章文本逐字等于 `settings.status.unknown`、说明句逐字等于 `settings.status.unknownSummary`（zh / en 各渲染一次），且两串不相等（双键、不拼接）。三条同走 `bridgeStatusBranchOf` 的 `default` 分支——闭集四态之外唯一出口，因此「缺 state」与「闭集外」共用同一断言面。

**理由**：票面明确要求「取数面不校验、原样下发；断言落在卡面渲染层，以替身 `api` 返回快照渲染卡」，并限定「不为此扩导出面」。替身 `api` 直接给出畸形快照，既不依赖真实桥，也不改 `card-api` 的签名或导出；三种异常一起钉住默认分支不依赖特定畸形形态（缺键、错类型、越界值任一出现都落灰档而不是抛错 / 误落绿档）。

**类型面**：畸形读数经测试内 `malformedReading(reading as unknown as BridgeStatusSnapshot)` 注入（`figma-mcp-settings-card.spec.tsx:87–99`）。这是测试侧对 wire 畸形数据的模拟，不新增生产类型、不扩导出面；`oxlint` 的 `dsh/no-any` 与 `dsh/no-as-never` 均未命中。

## 3. 三处调用面：成功 / 失败两类结果都进状态段（`figma-mcp-settings-card.spec.tsx:642–725`）

只断言状态段的档位与双键文本，**不做调用次数计数**（计数归 8.1 的唯一计数用例，`api.calls.status` 在本组零断言，避免重复）。

| 调用面 | 成功类读数 | 失败类读数（`readBridgeStatus` 回 `null`） |
| --- | --- | --- |
| 挂载 | 首读 `ready` → 绿档，徽章 / 说明句逐字等于 `status.ready` / `.readySummary` | 首读 `null` → 灰档「读数缺失」，徽章 / 说明句逐字等于 `status.noSurface` / `.noSurfaceSummary`，且不等于「状态未就绪」（`state.status` 已是 `ready`，不回落到快照未就绪分支） |
| 保存落定（`saving` 真→假） | 第二轮落定读到 `plugin-disconnected` → 黄档，双键逐字匹配；失败档不残留 | 第一轮落定读到 `null` → 灰档「读数缺失」双键 |
| 启用切换（`onEdit`） | 第二次切换读到 `dependency-missing` → 红档，双键逐字匹配 | 第一次切换读到 `null` → 灰档「读数缺失」双键；同时断言两次切换 `actions.edit` 各一次、`actions.save` 零次（不写盘） |

保存落定用例通过 `rerenderCard` 走两轮 `saving: true → false`，启用切换用例通过两次真实 `click()`（异步 `act`），失败 → 成功的档位迁移证明「读数结果确实写进状态段」，而不是停留在挂载时的那一次。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-figma-mcp test` | **RC=0**，`Test Files 20 passed (20)`、`Tests 487 passed (487)`（基线 19 文件 / 477 用例，净 +1 文件 / +10 用例：card-api 4 + 结构异常 3 + 三处调用面 3） | `task-back/logs/impl-8.2-acceptance.log` |
| `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=0**（`tsc --noEmit` 无输出） | `task-back/logs/impl-8.2-typecheck.log` |
| `pnpm exec vitest run tests/client/components/settings/card-api.spec.ts tests/client/components/settings/figma-mcp-settings-card.spec.tsx` | **RC=0**，`Test Files 2 passed (2)`、`Tests 33 passed (33)`（card-api 4 + 卡面 29） | `task-back/logs/impl-8.2-focused.log` |
| `pnpm exec oxfmt --check`（两个改动文件） | **RC=0**，`All matched files use the correct format.` | `task-back/logs/impl-8.2-lint.log` |
| `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（两个改动文件） | **RC=0**，0 warning / 0 error | 同上 |

终次读数在 `oxfmt` 落格式之后重跑取（format 只调整 `card-api.spec.ts` 的换行），此后代码面无改动；最终 `typecheck` 与全量 `test` 都在该次格式落定之后执行。

## 边界与疑点

1. **文件数 19 → 20 属预期**：票面「新增 card-api 用例」按仓内「一源文件一 spec」惯例落成新文件 `tests/client/components/settings/card-api.spec.ts`（既有 `figma-mcp-fields.spec.ts` / `register.spec.ts` 同形）。基线 19 文件 / 477 用例只在回执里作对照，不当作不得增长的上限。
2. **挂载失败档的判别力**：首读回 `null` 时，卡面灰档「读数缺失」与「读数尚未落定」的初始值同档同文案，单看档位无法区分「读失败」与「还没读」。本票以两处收口：同一用例先断言成功首读进绿档（证明挂载通道确实把读数写进状态段），失败半段再断言不回落「状态未就绪」并把 `state.status` 固定为 `ready`；计数不在此断言（归 8.1）。未为此在卡面加 loading 中间态——那会改 8.1 已定的实现与需求 9.x 的「fail-open 落未知态」口径。
3. **结构异常只做卡面断言、未做真实 `fetch` 贯穿**：票面把该行为的断言面定在卡面层（替身 `api`），故未用 `createFigmaMcpCardApi` + `fetch` 替身再把畸形 payload 走一遍 `card-api`。理由是：那等于要求取数面对畸形 payload 也必须有稳定契约（`as` 盲转是既有实现），而需求只要求「卡面不因畸形读数抛错 / 不误落绿档」。若评审希望连「取数面原样下发」也上锁，可在 `card-api.spec.ts` 增一条畸形 payload 同一引用返回的断言；本票按票面口径未加。
4. **测试侧类型断言**：`malformedReading` 用 `as unknown as BridgeStatusSnapshot` 注入畸形 wire 数据，属测试替身对非法输入的模拟；`oxlint` RC=0，未触碰生产类型与导出面。
5. **未做负例注入复验**：本票三条结构异常与三处调用面的断言都是逐字键值 + 精确档位（不是「非空 / 不抛」类弱断言），不存在空转空间；未像 8.1 那样临时改 `src` 做注入，以免在共享 worktree 留下中间态（本票无 src 改动，`git status` 中 `dsh-figma-mcp/src/**` 的改动全部早于本票开工，来自 7.3 / 8.1）。
