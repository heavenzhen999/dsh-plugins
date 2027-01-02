---
STATUS: READY_FOR_REVIEW
TASK: 5.3
RC: 0
EVIDENCE: task-back/impl-5.3.log
---

## 变更摘要
- `packages/dsh-cost-panel/README.md` / `README.en.md`：就地改写 `session_usage` 段落，补齐两参数与缺省、只读无副作用/无金额、全部输出字段与省略条件、四桶来源优先级与事件流兜底（含事件不可读但投影可用、不可读 vs 真实空会话）、`coverage`/来源枚举/缺口码全表、完整轮 reasoning/routes、delta 语义与 256 LRU、`session-with-subagents` 合并规则，并新增旧→新对照与迁移影响表（含移除 `reasoningFromSeq`、`routes` 形状、`reasoningRatio` 条件）；隐私边界改为经宿主读取事件日志/投影、不直接读 JSONL。
- `docs/limits/cost-panel.md`：移除已消除的旧限制条目（冷会话降级、仅供加载后累积、逐槽内存线性累积、旧逐槽 reasoning 记账）；更新非公开契约面、`session_usage` 形状要点、A6/A2′ 数据源描述、后代枚举与未上报 reasoning 条目；新增「旧→新对照、仍有限制与人工验证项」一节，登记投影不含 reasoning、未结束轮不可补、缓存水位滞后/未挂载、事件不可读、单次读线性成本、无来源降级，并明确真实宿主运行期/人工验证项尚未自动化证实。
- `docs/projects/internal-contracts/cost-panel.md` §2.1：就地重写为完整新契约（参数/只读/来源选择与兜底、输出字段表、`UsageCoverage` 字段表、来源枚举与缺口码全表、完整轮规则、delta 限制、子代理合并、旧→新迁移影响）；§2.2 `cost_route_pick` 保持零改动。
- 仅改上述四个文档，未改源码/测试/spec，未提交 git；与 `session-usage.ts` 的 description/schema/白名单及 `usage-reader.ts`/`turn-usage.ts`/`rollup.ts` 实现逐项核对一致。

## 证据明细
- 四文档变更：`git diff --stat` = 4 files changed（README.md、README.en.md、docs/limits/cost-panel.md、docs/projects/internal-contracts/cost-panel.md）；`git status --porcelain` 仅这 4 个已跟踪修改（另新增本回执与日志，未跟踪）。
- §2.2 未改证据：`git show HEAD:docs/projects/internal-contracts/cost-panel.md` 与工作区各自抽取 `### 2.2` 到 `## 3 ` 的段落，`SECTION_2_2_EQUAL=True`（old/new sha256 见日志第 90-94 行）；diff 两个 hunk 均落在旧文件第 74 行 §2.2 之前（旧 2.2 标题行 74，新 126）。
- 一致性核对：四文档 grep `reasoningFromSeq|冷会话降级|订阅起点|内存线性累积|内存随轮数线性` 共 9 处命中，全部位于各文档的旧→新/迁移影响表（移除或对照语境），无残留旧口径；当前契约关键字段/缺口码/来源枚举在四文档 grep 计数均 >0；Markdown 表格列数检查 `TABLE_MISMATCHES=0`。
- 与实现一致：来源优先级 live projection > projection-cache（水位 >= 事件尾、不跨格式）> events；事件不可读→投影四桶 + `events-unavailable`；不可读形状 `seqFrom:0`/`seqTo:-1`/`sources:['none']`/`gaps:['unreadable-session']`/`complete:false`；完整轮全报才给 `reasoningTokens`/`routes`，排除轮入 `excludedTurns` 与 `incomplete-turns`/`unproven-turns`；delta LRU 256；`session-with-subagents` 合并与 `unresolvedParentId`。
- 命令 RC：`git diff -- docs/projects/internal-contracts/cost-panel.md` 已落盘（RC=0）；`node scripts/check/r-docs/index.mjs` RC=0（check:docs通过，扫描 12 项）；`node scripts/check/r-repo/index.mjs` RC=0（check:repo通过，扫描 6 项）；`scripts/check-repo.mjs` 不存在，改用 r-repo 门禁；`.oxfmtrc.json` 已忽略 `docs/**` 与 `README*.md`，故未跑 oxfmt。
- 人工验证项已列明未宣称通过：真实宿主 `ctx.sessionProjections` 挂载与真实冷会话 `getProjectionsFromCache` 命中、真实冷会话投影/日志读取、真实长会话运行期表现、disposer 卸载/热重载重复注册与人工验收。
- 原始输出日志：`task-back/impl-5.3.log`（21190 bytes）。
