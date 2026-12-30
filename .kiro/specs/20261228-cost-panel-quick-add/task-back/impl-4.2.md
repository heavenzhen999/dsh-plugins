---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/validate-full.log, task-back/impl-3.2.md
DECISION: MANUAL_VERIFY_REQUIRED
---

## 结论

- **断言**：`FEATURE_GO`——「本 feature（`20261228-cost-panel-quick-add`）可交付」。
- **判定**：**`MANUAL_VERIFY_REQUIRED`**。不是 `GO`（需求 4.4「部分失败重试只处理失败项」缺运行时证据，`tasks.md` 3.2 的可观察完成未达成）；不是 `NOT_VERIFIED`（没有任何失败证据：全量门禁 `RC=0`、15/15 项、290 文件 / 5797 例全绿，运行时 6 条路径 5 条通过，评审 4.1 `APPROVED` 且无必需整改）。
- **缺哪个要件**：唯一阻断 GO 的是**运行时冒烟对需求 4.4 部分失败路径的覆盖**（隔离宿主仅 1 条官方候选，造不出「≥1 成功 + ≥1 失败」）；其余为已登记的表述 / 观感项，不阻断交付。
- **归属**：LOCAL（缺件属本特性的验证环境，非上游 spec 缺陷、非实现缺陷）。承接方与关闭判据见 `docs/todo/20261229-cost-panel-quick-add收口遗留项.md` 第 2.1 条与第 4 节。
- **阻断性**：阻断「可宣布特性完成（GO）」，**不**构成 `NO-GO`、不阻断代码面合入；本档存续期间 4.1 / 4.2 结论均为 `MANUAL_VERIFY_REQUIRED`。
- 本轮未重跑全量、未重跑包测试、未重新装载运行时，也未改任何源码 / 测试 / 文档 / `tasks.md`；本文件是唯一产出。

## Verification Result

```md
## Verification Result
- STATUS: MANUAL_VERIFY_REQUIRED
- CLAIM_TYPE: FEATURE_GO
- CLAIM: 20261228-cost-panel-quick-add 可交付（FEATURE_GO）
- EVIDENCE: 全量 `pnpm check:all` RC=0（15/15、290 文件 / 5797 例，task-back/validate-full.log 首行 RC=0 ｜ 失败清单=无 ｜ HEAD=280ce93，末行 # exit: 0）；运行时 = 3.2 隔离宿主（DSH_HOME=/tmp/dsh-verify-qa + web profile + headless CDP）6 条路径 5 过、SC-1 8/8、SC-2 7/8（第 6 条宽 380 判非缺陷）；需求 27/27 有实现位与测试位；运行时证据限于 3.2 六条路径对应的可观察面（按两份记录点名并集 16 条，4.4 仅「全部失败」变体），2.1–2.6 / 3.1–3.3 / 3.6 与未按 ID 点名的 1.4 只有静态与组件测试证据；跨任务 = 3.1 Q1–Q7 + 2.x 单测/路由/归一 + 3.2 运行时；设计落点逐项对齐、4 处表述漂移已登记
- GAPS: 需求 4.4 的「部分失败」运行时路径未覆盖（唯一阻断 GO 的要件）；运行时语言 en-US，中文文案只有字典 + 单测证据；运行时证据形态为「回执记录 + 临时目录产物」（隔离 profile 已销毁，截图 31 张仍在 /tmp/qa/shots）
- NOTES: 需在具备 ≥2 条可用官方通道（其中一条可令 POST /instances 失败）的环境重跑该路径，或由契约把该路径明确改为仅由组件测试承担并同步 ui-design.md 覆盖矩阵与 tasks.md 3.2；在补齐前不得把本结论升级为 GO
```

## 完成断言表（FEATURE_GO 五要件逐项）

| # | 要件 | 判据 | 结论 | 一线证据 |
| --- | --- | --- | --- | --- |
| 1 | 全量测试套件结果 | `check:all` 全绿且证据新鲜（证据后代码无改动） | **满足** | `task-back/validate-full.log`：首行 `RC=0 ｜ 失败清单=无 ｜ 命令=pnpm check:all ｜ HEAD=280ce93 ｜ 完成于 2026-12-28T17:28:21Z`；第 907–921 行 15 项逐行 `ok`；末行 `# exit: 0`。本轮复算：9 组 `Test Files … passed` 求和 = **290**，`Tests … passed` 求和 = **5797**，与回执读数一致 |
| 2 | 运行时冒烟启动结果 | 构建产物到达第一个可用状态，并被真实界面驱动 | **满足**（冒烟本身通过） | `task-back/impl-3.2.md`：`pnpm install:local --profile web`（8 插件）→ `dsh --profile web --port 0` → headless CDP 驱动真实页面；插件装入后正常渲染、开窗、创建实例、侧栏出现额度条；`/tmp/qa/shots` 现存 **31 张**截图（本轮实测 `ls | wc -l = 31`）、7 份 `report*.json` DOM/网络采样 |
| 3 | 需求覆盖评估 | 27 条需求逐条有实现位与测试位，未满足项点名 | **27/27 有实现位与测试位；4.4 运行时未覆盖（唯一缺件）** | `task-back/validate-full.md` §2 矩阵（27 行逐条给实现位 + 测试位）；§3 未满足项仅 4.4 一行；抽查 `settings.spec.tsx:2666` 的 Q4「部分失败：保留弹窗并点名失败通道…再次确认只提交失败项」真实存在（该文件 `it(` 共 81 处） |
| 4 | 跨任务集成评估 | 2.x（协议/文案/匹配/弹窗/路由）× 3.1（编排）× 3.2（运行时）缝合处无矛盾 | **满足** | `task-back/impl-3.2.md` 运行时表（打开前刷新 `stateGets=1`、取消 `POST=0` 且卡片 `outerHTML` 逐字节不变、全部成功 `POST=1` 关窗 + 重读 1 次 + 实例 0→1、全部失败注入 500 后告警 + 不重读、手动两级选择未预填）；`task-back/impl-3.1.md` Q1–Q7（顺序创建、仅选中项、部分失败重试、重读失败本地剔除、连点防重）；抽查 `quick-add.ts:21/37/53/70/91` 五个导出与 `state.ts:222` 单一快照调用、`settings-card.tsx:700`（`data-instance-actions`）/`:717`（`data-instance-quick-add`）落点 |
| 5 | 设计端到端对齐评估 | `design.md` 落点逐项成立；漂移登记且不与实现矛盾 | **满足**（4 处表述漂移登记在案） | `task-back/validate-full.md` §6 落点表（`instance-collection.ts` / `add-provider-dialog.tsx` 未动，边界守住；`shared/types/domain.ts` 一行必填归属漂移）；§7 四处漂移 = `design.md:145` 必填归属、`design.md:409` DOM 顺序措辞、`ui-design.md:16` 行号、`ui-design.md:52` 宽 480（宿主 `Modal` 固定 380、无宽度入参，评审判**非缺陷**）；环境语言 en-US 致中文文案无运行时渲染（登记 todo 2.6） |

**运行时覆盖计数（按两份记录可点名的 ID，不按「实现位齐全」折算）**：

- **有运行时证据（16 条）**：1.1、1.2、1.3、2.7、3.4、3.5、4.1、4.2、4.3、4.4、4.5、4.6、5.1、5.2、5.3、5.4——来源为 `validate-full.md` §2 矩阵中 8 行点名运行时证据（3.4 / 3.5 / 4.5 / 4.6 / 5.1 / 5.2 / 5.3 / 5.4）与 `impl-3.2.md:102` 声明的 11 个 ID（1.1 / 1.2 / 1.3 / 2.7 / 4.1 / 4.2 / 4.3 / 4.4 / 4.5 / 5.1 / 5.2）的并集；**其中 4.4 只覆盖「全部失败」变体，部分失败重试无运行时证据**。
- **无运行时证据（11 条，由单测 / 组件测试 / 静态证据覆盖）**：1.4、2.1、2.2、2.3、2.4、2.5、2.6、3.1、3.2、3.3、3.6。1.4 的「取消不创建」在 3.2 的「取消不变更」路径中有截图记录，但该记录未按需求 ID 点名，故不计入上组。

## 缺要件与承接

| 缺要件 | 现状 | 承接方 | 是否阻断交付 |
| --- | --- | --- | --- |
| **需求 4.4 的运行时「部分失败重试只处理失败项」**（`tasks.md` 3.2 六条路径的第 4 条；设计侧 `design.md:509`） | 隔离 profile 仅 1 条官方候选（`deepseek-account` 可选、`deepseek-official` 无凭据进 `providerUnavailable`），造不出「成功 + 失败」并存；该路径仅有组件测试（`settings.spec.tsx` Q4 / Q6），无运行时证据 | 具备 ≥2 条可用官方通道且其中一条可令 `POST /instances` 失败的宿主环境重跑；或由契约改判为「仅由组件测试承担」并同步 `ui-design.md` 覆盖矩阵与 `tasks.md` 3.2 判据（todo 2.1 的关闭判据） | **阻断 GO**，不阻断代码面合入 |
| 规格文档表述 / 观感漂移 4 项（`design.md:145`、`design.md:409`、`ui-design.md:16` 行号、`ui-design.md:52` 宽 480 已判非缺陷） | 均只在文档表述面，实现与意图无矛盾；按 `kiro-heaven-custom`「规格产物由对应 `kiro-spec-*` 生成」，本票不改规格产物 | 控制器 / `kiro-spec-design`、`kiro-spec-ui-design` 流程一次性收口（todo 2.2–2.5） | 不阻断 |
| 中文文案运行时逐字证据（宿主 en-US，改语言偏好不生效） | 中文键与英文逐条同键，由 `quick-add-locales.spec.ts` + `copy-audit.spec.ts`（分母 107）承担 | 语言可切换宿主或安装后人工核对（todo 2.6） | 不阻断 |
| 截图未入 Open Design 资产目录（沙箱拒绝写工作区外路径） | 截图留在 `/tmp/qa/shots`（31 张），隔离 profile `DSH_HOME` 已销毁 | 有工作区外写权限的会话搬运，或按 `impl-3.2.md` 命令重跑（todo §3 已知外置项） | 不阻断 |

- 评审侧：`review-4.1.md` = `VERDICT: APPROVED`（`REMEDIATION: 无必需整改`），仅 6 条建议 / FYI 项（按该档 FINDINGS 原编号：1 README 未写需求 2.1 / 3.1 / 3.4 的用户可观察行为；2 `ui-design.md:16` 应为 `:17`/`:18`；3 `quick-add-locales.spec.ts` 无 Q1–Q4 编号；4 两处 README 的「新增实例」标签；5 「唯一未满足项 = 需求 4.4」记法偏严，本档已按软口径表述；6 可选：矩阵给 5.3 / 5.4 标注「继承证据」），不构成阻塞性发现。
- 3.x 逐任务评审同样 `APPROVED`（`review-3.1.md:2`、`review-3.2.md:2`）。

## 已核实项（本轮只读核对）

- **证据新鲜度**：`HEAD=3bdf02b`；`git status --porcelain` 为空；证据基线 `280ce93` 之后只有 1 个提交 `3bdf02b`，其 9 个改动文件全在规格与文档面——`.kiro/specs/…/task-back/{impl-4.1,review-4.1,validate-full}.md`、`tasks.md`、`docs/limits/cost-panel.md`、`docs/projects/internal-contracts/cost-panel.md`、`docs/todo/…md`、`packages/dsh-cost-panel/README{,.en}.md`，**`src/**` 与 `tests/**` 零改动**。故代码面在证据产生后未变，全量证据对当前代码仍有效。
- **证据内的文档面**：上列 README / limits / contracts 的改动按 `impl-4.1.md` 记法在 `check:all` 之前完成（提交只是落库），`check:docs` 覆盖的即当前内容；`tasks.md` 的 1 行复选框改动不在 `check:all` 覆盖面内。
- **读数复算**：见要件 1（290 / 5797 与回执一致）；`/tmp/qa/shots` 31 张与 `impl-3.2.md` 记载一致，`/tmp/dsh-verify-qa` 已为空（0 项），与「隔离环境已清理」一致。
- **运行时证据形态（如实说明）**：3.2 **未**跑 `pnpm smoke`；其形态是 `install:local` 装配 web profile + `dsh --profile web` 启动 + playwright `chrome-headless-shell` 经 CDP 驱动真实页面（浅/深经 `Emulation.setEmulatedMedia`），产出 31 张截图与 7 份 DOM/网络采样。覆盖范围 = 六条回归路径的 5 条 + 加载中 / 空态 / 未勾选禁用 / Esc 关闭四项附带观测；**不含**部分失败重试；语言为 en-US。仓内标准 `pnpm smoke`（根 `scripts/install/smoke.mjs`，判据为「零未激活条目」，不进 `check:all`）只验证装到宿主后可用；3.2 以 CDP 端到端真机驱动替代，覆盖了真实界面交互，属更强的替代证据，故不判漏跑。据此，运行时冒烟可支撑「构建产物到达可用状态」，但不能支撑「需求 4.4 运行时成立」。
- **未做的事**：未重跑 `check:all`、未重跑包级 test/typecheck/build、未重跑运行时、未改 `tasks.md`、未提交。

## 证据路径

| 证据 | 路径 | 性质 |
| --- | --- | --- |
| 全量门禁原始输出 | `.kiro/specs/20261228-cost-panel-quick-add/task-back/validate-full.log`（924 行，不跟踪） | 命令输出 |
| 特性级校验与覆盖矩阵 | `.kiro/specs/20261228-cost-panel-quick-add/task-back/validate-full.md` | 只读核对产物 |
| 运行时回归记录 | `.kiro/specs/20261228-cost-panel-quick-add/task-back/impl-3.2.md` | 运行时证据（同一份，未重跑） |
| 包级测试 / 类型检查 / 构建 | `.kiro/specs/20261228-cost-panel-quick-add/task-back/impl-3.1.log` | 3.1 落盘证据（引用） |
| 登记项 | `docs/todo/20261229-cost-panel-quick-add收口遗留项.md` | 承接与关闭判据 |
| 运行时产物 | `/tmp/qa/shots/*.png`（31 张）、`/tmp/qa/report*.json`（7 份） | 临时目录，非长期归档 |

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 4.2
- TASK_BRIEF: 特性级完成断言 FEATURE_GO——按新鲜证据逐项核对全量套件、运行时冒烟、需求覆盖、跨任务集成、设计对齐五要件，各附一线证据；MANUAL_VERIFY_REQUIRED 时写明缺哪个要件，不得降级为 GO
- FILES_CHANGED: .kiro/specs/20261228-cost-panel-quick-add/task-back/impl-4.2.md（唯一产出；未改源码 / 测试 / 文档 / tasks.md，未提交）
- CLAIM: FEATURE_GO（20261228-cost-panel-quick-add 可交付）
- DECISION: MANUAL_VERIFY_REQUIRED（LOCAL；非 GO：需求 4.4 缺运行时证据；非 NOT_VERIFIED：无失败证据）
- FRESHNESS: HEAD=3bdf02b，worktree 干净；证据基线 280ce93 之后仅 1 个提交且只动规格与文档面（src/**、tests/** 零改动）→ 全量证据对当前代码仍有效
- MECHANICAL: check:all RC=0，15/15 项 ok，290 文件 / 5797 例（本轮对日志复算求和一致）；首行 RC=0 ｜ 失败清单=无 ｜ HEAD=280ce93，末行 # exit: 0
- RUNTIME: 引用 3.2 同一份记录（非 pnpm smoke：install:local + web 启动 + headless CDP 驱动真实 UI）——6 条路径 5 过、SC-1 8/8、SC-2 7/8（宽 380 判非缺陷）、31 张截图仍在 /tmp/qa/shots
- REQUIREMENTS: 27/27 有实现位与测试位（validate-full.md §2）；运行时证据点名并集 16 条（4.4 仅「全部失败」变体），1.4 / 2.1–2.6 / 3.1–3.3 / 3.6 共 11 条只有静态与组件测试证据；未满足仅 4.4 运行时部分失败
- CROSS_TASK: 3.1 Q1–Q7 编排 + 2.x 单测/路由/归一 + 3.2 运行时；抽查 quick-add.ts:21/37/53/70/91、state.ts:222、settings-card.tsx:700/717、settings.spec.tsx:2666 落点成立
- DESIGN_ALIGNMENT: File Structure Plan 逐项落点；4 处表述漂移登记（design:145 / design:409 / ui-design:16 / ui-design:52 非缺陷）；边界无越界；en-US 环境致中文文案无运行时渲染
- MISSING: 需求 4.4 部分失败重试的运行时覆盖（唯一阻断 GO）；中文文案运行时逐字证据；截图入 OD 资产目录
- RECEIVER: 具备 ≥2 条可用官方通道且一条可令 POST /instances 失败的宿主环境；或契约改写 + 同步 ui-design.md 矩阵与 tasks.md 3.2 判据（todo 2.1）
- REVIEW: review-4.1 / review-3.1 / review-3.2 均 APPROVED，4.1 无必需整改（5 条建议项）
- NOT_RERUN: 未重跑 check:all、未重跑包级 test/typecheck/build、未重跑运行时
- MODEL: model=deepseek-v4.1-flash，reasoning_effort=high
- EVIDENCE: task-back/validate-full.log、task-back/validate-full.md、task-back/impl-3.2.md、task-back/impl-3.1.log、docs/todo/20261229-cost-panel-quick-add收口遗留项.md
```
