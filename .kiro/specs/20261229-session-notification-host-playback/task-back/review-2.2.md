---
STATUS: APPROVED
TASK: 2.2
RC: 1
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要

APPROVED。独立复跑（21:2x）：包内 `test` **RC=1**，唯一失败 `tests/client/components/settings/settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5）`，即 review-2.1.md:28 在同一任务前记录的既有旧红（由 4.3/5.1 承接）；新增 `reminder-engine.spec.ts` 22 条全绿。`typecheck` RC=0、`node scripts/check/r-host/index.mjs` RC=0（`扫描 6 项`）、两文件 oxlint RC=0。边界 **WITHIN**：`git status --porcelain` 中包内只有两个新增文件，无 tracked 文件改动，`shared/**`、`host/index.ts`、`signal-source.ts` 未被触碰。状态机与需求 1.4 / 2.1 / 2.2 / 2.5 / 3.1–3.6 / 8.1–8.2 逐条对上；实现者请托的「后代在窗口到期仍运行按 System Flows 进等待而非取消」判断**成立**，取消面按需求 3.6 只认主会话重跑。

## 证据明细

### 1. 机械检查（本轮复跑，日志 `/tmp/r22/*.log`）

| 检查 | 命令 | 结果 |
|---|---|---|
| 包测试 | `pnpm -C packages/dsh-session-notification test` | RC=1；`Test Files 1 failed \| 22 passed (23)`、`Tests 1 failed \| 366 passed (367)`；`reminder-engine.spec.ts (22 tests)` 通过 |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0，无输出 |
| host 门禁 | `node scripts/check/r-host/index.mjs` | RC=0，`check:host通过（扫描 6 项）` |
| 静态抽查 | oxlint 两文件 | RC=0，0 warnings / 0 errors |
| 占位标记 / 密钥 | grep `TBD\|TODO\|FIXME\|HACK\|XXX`、`api_key\|secret\|token\|password\|bearer` | 均 0 处 |
| 全局计时器 | grep `setTimeout\|clearTimeout\|Date.now\|new Date` 于引擎 | 0 处（全部经 `TimerPort`） |
| 坐标/需求号注释 | grep `任务 ?N\|需求 ?N\|票 ?N` 两文件 | 0 处 |

旧红归因：失败断言比较客户端行为入口回落值与 `CONFIG_DEFAULTS`（`settings.spec.tsx:734`），本任务未改配置面（`shared/config.ts`/`fields.ts`/`types/config.ts` 无改动），与 2.2 无因果关系；同红在 review-2.1 已记录，属控制者声明范围。

### 2. 状态机独立核对（需求 → 实现位 → 用例）

| 需求 | 实现位（`reminder-engine.ts`） | 用例 |
|---|---|---|
| 3.1 等待子 Agent 全部结束后发一次 | `expireSettle:187` → `waiting`；`reconcileWaiting:241` → `emitCompleted` | 210 |
| 3.2 关闭等待子 Agent 不等待 | `armSettle:221`（`waitsSubagents=false` 恒 `SETTLE_MS`）、`expireSettle:187` | 228 |
| 3.3 等待后台任务 | `rootJobs:158` → `waitingJobs:188`、`244` | 239 |
| 3.4 后台 30 秒超时 | `armBackground:208` 从进入后台等待起算；`expireBackground:199` | 265、292 |
| 3.5 关闭等待后台不等待 | `expireSettle:188`（开关关则 `waitingJobs=false`） | 255 |
| 3.6 等待期主会话重跑取消、同段空闲不重复 | `applyRootActivity:291-298`（running→`resetCandidate`）、`done`+`armed=false`（`160-163`） | 178、308、195 |
| 1.4 首帧基线不补发 | `ingestSnapshot:303-319`（只登记、不开窗） | 342、354 |
| 2.1 / 2.2 主会话完成发一次、仅子 Agent 变动静默 | `armed` 只由根自身运行置位（`292`、`316`）；子会话活动只 `reconcileWaiting` | 139、354 |
| 2.5 不重复同一次提醒 | `phase='done'` + `armed=false`，重复 idle 信号不重开窗（`296-300`） | 195 |
| 8.2 信息缺失不额外等待 | `rootJobs` 不可用读 0（`158`）；无已知后代不延长（`hasDescendant`） | 282、366、377 |
| 8.1 静默不抛错 | `ingest` try/catch（`348-367`）、`configOf` 回落（`106-112`）、`emit` 吞错（`164-174`） | 无专测（见 F4） |

边界判断复核（实现者请托项）：

- `design.md:176` `Settling --> Waiting: settle window elapsed with child or jobs pending` 与 `requirements.md:45`（3.1）共同要求「窗口到期仍有子 Agent 运行」落 `waiting`；若按「后代计入树忙即取消」实现，该迁移不可达，3.1 只能靠重开窗口满足。
- 取消面 `requirements.md:50`（3.6）原文限定「**主会话**重新进入运行状态」；实现只对根自身 `running=true` 取消，符合需求原文。
- `design.md:183` 散文「等待期间**任一**会话重新运行则取消本次候选」与需求 3.6 字面冲突，且照该散文实现会让「后台等待中子会话启动」永不再提醒。以 requirements 为准 → 实现正确，偏差记 F1。取消后 `armed` 保留、下一次 busy→idle 重开窗口（`296-298`），满足 3.6「待再次空闲后重新判定」。

### 3. 测试质量

- 22 条用例均断言可观察输出（`decisions` 长度/字段）或计时器存量（`clock.pending()`），边界值取 249/250、1199/1200、29 999/30 000；窗口常量全部引用共享常量，未硬编码期望值。
- 破坏性验证：报告所述 RED（`impl-2.2-red.log`）为移除实现后 `Cannot find module .../reminder-engine.ts`，证明断言确实依赖实现而非搭架子；`dispose` 后 `pending()===0` 用例覆盖计时器清理。
- 覆盖缺口：`emit` 抛错、`readConfig` 抛错两条降级路径无用例（F4）。

### 4. Findings（余项均不阻塞）

- **F1（FYI）**：`design.md:183` 散文「任一会话」与 `requirements.md:50`（3.6）「主会话」冲突，实现按需求原文执行。建议 spec 侧把 design 散文改为「主会话重新运行」；本轮不改代码、不改设计。
- **F2（Suggestion）**：`emitCompleted:165-171` 的 `sound`/`system` 恒 `true`，未含事件开关、系统开关与静音门禁；`design.md:384` 要求决定已含门禁结果，任务卡把门禁留给 2.3。须在 2.3 收口、6.1 装配前落地，否则 4.6 / 5.3 / 6.2 无承载点。
- **F3（Suggestion）**：`handleConfigChange`（`368-371`）为空实现，`waiting` 候选在配置变更后要等下一个信号才重判；2.4 落地时需补「保存配置即重判等待条件」用例（含关闭 `waitForSubagents` 后立即发出）。
- **F4（Suggestion）**：8.1 的两条降级路径（`configOf:106-112`、`emit` 吞错 `164-174`）无用例，建议与 2.3 的门禁用例一并补。
- **F5（FYI）**：等待子 Agent 无上限计时（design 明确 30 秒超时只作用于后台任务）；子会话若永不收到 idle 信号会长期 `waiting`。8.2 的「信息缺失」在本任务只由「未知后代 = 0」间接满足，无显式可用性标记。
- **F6（FYI）**：`sessions` / `jobCounts` 无淘汰（实现者已自述）；design 未要求容量策略，长驻体积增长留待后续。
- **F7（FYI）**：RED 为「模块不存在」型，且首次 RED 日志被 GREEN 覆盖后用临时移出实现复现（`impl-2.2.md:29`）；与 review-2.1 F3 同形，接受为弱形态证据。
- **F8（FYI，非本任务引入）**：根目录 `.research/` 使 `node scripts/check/r-repo/index.mjs` RC=1（`R-REPO-LAYOUT`）；该目录 mtime 11:50 早于本任务 21:19，非 2.2 改动，但按交付物提交时会被全量门禁拦下，需控制者处置。
