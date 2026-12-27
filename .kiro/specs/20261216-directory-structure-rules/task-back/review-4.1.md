---
STATUS: DONE
TASK: 4.1
VERDICT: APPROVED
EVIDENCE: task-back/review-4.1.md
---

## 变更摘要

- 本任务只产出 `task-back/validate-full.md`、`impl-4.1.md` 与 gitignored 的 `impl-4.1.log`，未改规则代码、标准文档、`packages/**`、`docs/limits/**`、spec 产物，未提交；工作区跟踪面与 HEAD `99b46008` 一致（仅既有 `.kiro/steering/roadmap.md` 修改与两个未跟踪 spec 目录）。
- 独立核对全量 `pnpm test` 读数：日志 1–785 行（RC_TEST=0），9 个包 284 test files / 5559 tests，分包计数逐项相加吻合，失败清单为空，退出码落末行；`pnpm check:standards`（149 条 / 31 规则，RC=0，较基线 145 条 +4 与新增 PKG-9/10、RT-16、DOC-10 吻合）、`pnpm lint` RC=0、`pnpm fmt:check` RC=0（758 files）读数与报告一致。
- `node scripts/check-repo.mjs` RC=1 的 284 条输出经机械计数确认为 NAME-6 128、TEST-1 113、CFG-1 16、NAME-5 11、PKG-1 8、PKG-2 7（合计 283，均属需求 7.1/7.2 存量旧布局与包级 `.gitignore` 迁移边界）+ 1 条外部项（迁移 spec 缺 `spec.json`，目录内仅 `brief.md` 证实）；新条款 PKG-9/10、RT-2/10/13/16、DOC-10 零命中；与 `impl-3.5.log` before/after（284、分布一致）一致。
- 40 条需求 ID（1.1–7.3）逐条给出条款位、测试/证据位与结论；抽查条款存在性与内容映射（PKG-3、NAME-3、RT-11、PKG-10、DOC-10 等）、切片 A/B 探针日志（86 探针/210 断言 failures=0；51 探针 failures=0）、设计端到端落点（src-scan 导出与行号、check-repo 函数行号、oxlint 路由正则、cfg-ast 标签、README §3 七行、门禁规范/规范维护同步、SEGMENTS 25 段、旧常量清除）均属实；两提交仅规则面文件。
- 未运行 `pnpm check:all` 已如实说明；运行时冒烟不适用理由成立；跨任务一致性与设计端到端对齐结论有据；`GO` 结论仅基于充分证据。发现两项非阻塞文档瑕疵（见证据明细），不影响行级结论。

## 证据明细

- 工作区/提交：`git rev-parse --short HEAD` = `99b46008`；`git status --porcelain` = ` M .kiro/steering/roadmap.md` + 两个未跟踪 spec 目录；`git diff --name-only 99b46008` 仅 roadmap.md；`git diff --name-only df09e04d..99b46008` 为 16 个规则面文件（docs/standards/**、README、门禁规范、规范维护、scripts/**），无 `packages/**`、`docs/limits/**`、`docs/plans/**`、版本/UI/既有 spec。
- `validate-full.md`：首行含 RC 与失败清单，末行 `EXIT=0 ｜ 结论=GO ｜ 未满足需求 ID=无`；§1 行区间 1–785 / 786–789 / 790–792 / 793–799 / 800–1086 与 `.log` 实际行号及 RC 标记一致。
- 日志计数复核：`sed -n '800,1085p' impl-4.1.log | grep -oE 'R-[0-9]-[A-Z]+-[A-Z0-9]+-[0-9]+' | sort | uniq -c` = 128/113/16/11/8/7；非条款行仅 1 条迁移 spec 缺 `spec.json` 与节首/汇总行；新条款编号命中 0。
- 需求映射抽查：所有矩阵引用条款编号在 `docs/standards/` 均存在；`1.4→PKG-3`（client 十二类别与根 `index.ts`）、`1.7→NAME-3`（深度 6 含 `host/`）、`4.1→RT-11+DOC-10`（五目录十根文件）、`2.5/6.2→PKG-10`（人工三步骤、check-repo 出现 0 次）、`4.2→规范维护 §1.5/§4`（projects 人工巡检、plans 冻结）均对应。
- 切片证据：`impl-2.4.log:1066` `probes_total=86 assertions_OK=210 failures=0`；`impl-3.5.log:778` `SUMMARY probes=51 failures=0`，`:825-826` before/after 284 分布一致；基线 `verify-baseline.md` 仅 1 条外部项。
- 设计对齐抽查：`src-scan.mjs` 导出 `PLUGIN_TOP_DIRS:24`、`SHARED_LIB_DIRS:27`、`SRC_ROOT_FILES:30`、`CLIENT_TABLE_DIRS:37`、`NODE_FACE_DIRS:53`、`allowedTopDirs:61`、`srcPositionOf:78`、`isAllowedBarrel:148`、`resolveImporterTarget:175`；旧 `FACE_DIRS`/`DELIVERY_FACE_DIRS`/`srcTop` 0 命中；`check-repo.mjs` 函数行号抽查一致、`SEGMENTS` 25 段；`oxlint-plugin-dsh/index.mjs:795` 路由面 `/^packages\/[^/]+\/src\/node\/routes\//`；`cfg-ast.mjs:500` 标签 `host/behaviors/config.ts`；`README.md` §3 七行入口；`.kiro` 根仅三目录；`spec.json.ui_design` `required:false` 带理由。
- 当前条款旧 Node 路径扫描：仅遗留于 `**负例复验**`、`立据核查`、`注释与文档` 原口径括注（需求 5.5 允许）与 `能力降级`/`规则集承载` 源码引用表（设计 Out of Boundary 指定迁移 spec 刷新），无现行规范条款/示例残留。
- 机械项：改动文件占位标记（TBD/TODO/FIXME/HACK/XXX）0 命中；密钥模式 0 命中；RED 阶段 N/A（本任务仅取证报告，无行为代码改动）；边界 WITHIN。
- 非阻塞建议（Suggestion）：
  1. `validate-full.md` §9 第 119 行「旧布局 277 处（合计 283 处条款红）」算术与 §2 表不一致：切结红为 276 + PKG-2 7 = 283（277+7=284）；§2 表与日志计数正确，仅该备注笔误。
  2. 矩阵中标注为 `C` 的若干核对（5.1 静态扫描、5.5 目录文件数、6.6 `git show`、7.1 diff 范围）未以命令节落入 `impl-4.1.log`，仅以报告结论呈现；建议后续把这类命令输出同批追加到日志以便按路径复验（本次已独立复跑上述核对，结论属实）。另 5.1 的说明「仅 能力降级/规则集承载 源码引用表」未提 `2-client-配置页形态.md:258` 的 `立据核查` 快照（设计 Out of Boundary 已允许保留，不构成未满足项）。
- 运行时冒烟：未伪造输出；不适用理由（仅规则面改动、无运行期行为变化、`pnpm test` 全绿）成立。
