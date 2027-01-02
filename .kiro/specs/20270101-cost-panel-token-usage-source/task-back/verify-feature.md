# 完成断言（task 6.2）· 20270101-cost-panel-token-usage-source

## Verification Result
- STATUS: VERIFIED
- CLAIM_TYPE: FEATURE_GO
- CLAIM: 本 feature（cost-panel 以 tokenUsage 投影与缓存冷读为主、事件流兜底，接入完整轮 reasoning/routes，并同步 session_usage 语义、测试、工具文档、内部契约 §2.1 与 limits）可交付。
- EVIDENCE: `task-back/validate-full.md`（V1 四项结论 + 24/24 需求矩阵，结论 GO；首行 `RC=0 ｜ 失败清单=无`，末行 `0`）＋ `task-back/validate-full.log`（`pnpm check:all` RC=0，15/15 ok，全 workspace 测试通过）＋ `task-back/smoke.log`（`pnpm smoke` RC=0，8 个 bundle 产物齐全、零未激活条目、HTTP 根路径 303）＋ `task-back/review-1.1.md`…`review-5.4.md`（逐任务评审 APPROVED）。
- GAPS: 自动化无法证实的真实宿主运行期事项按需求 5.5 如实登记、未宣称已证实：真实宿主 projcache 是否挂载、真实冷会话投影读取命中、真实长会话运行期表现、宿主 disposer/热重载下订阅自动解绑的实际运行。它们不是已通过的结论，也不作为自动化 GO 断言的一部分。
- NOTES: 证据产生于当前代码状态（HEAD `ec03518`）的最后一次代码改动之后；此后工作区仅新增本断言与证据文档，未改动源码/测试/配置。逐任务评审与 V1/V2 读取同一份全量门禁证据（未重复跑全量套件）。

## 要件逐项核对（各附一线证据）

| 要件 | 结论 | 一线证据 |
| --- | --- | --- |
| 全量套件结果 | 通过 | `task-back/validate-full.log`：`pnpm check:all` RC=0，15/15 ok；本包 94 files / 2332 tests passed |
| 运行时冒烟启动 | 通过 | `task-back/smoke.log`：`pnpm smoke` RC=0，dsh 0.4.0-rc.2 临时 DSH_HOME 隔离，8 bundle 零未激活，服务 URL 可达（303） |
| 需求覆盖 | 24/24，无未满足 | `task-back/validate-full.md` 需求矩阵（1.1–1.6、2.1–2.5、3.1–3.5、4.1–4.3、5.1–5.5 全部满足） |
| 跨任务集成 | 一致 | `task-back/validate-full.md`：fold/projection/turn/reader/rollup/tool/host 契约、枚举、delta/覆盖合并与不可读形状一致；实现/测试/文档三处表述一致；内部契约 §2.2 未改 |
| 设计端到端对齐 | 对齐 | `task-back/validate-full.md`：组件落点、依赖方向（纯模块不依赖编排器、仅 host/index.ts 装配、不 import 宿主 d.ts）、File Structure Plan（旧 usage-index/旧测试已删除、新文件齐备）、Testing Strategy 1–8 与文档 9–10 全部落点 |
| 阻塞任务 | 无 | `tasks.md` 1.1–5.4 均 `[x]`，无 `_Blocked:_` 任务；无上游契约回退需求 |
| 证据新鲜度 | 有效 | `git status` 在 V1 证据产生后仅新增 `task-back/validate-full.md`；源码/测试/配置与 HEAD `ec03518` 一致，未重跑全量套件 |
