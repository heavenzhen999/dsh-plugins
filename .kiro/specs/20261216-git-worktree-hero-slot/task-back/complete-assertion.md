---
STATUS: DONE
TASK: 6.2
RC: 0
EVIDENCE: task-back/complete-assertion.md
---

# 6.2 完成断言

- 用例：`FEATURE_GO`（本 feature `20261216-git-worktree-hero-slot` 可交付）
- 断言对象：代码与证据 HEAD `9fe77cebf601967ae5e822609a62920a886c39a9`（整改提交），`validate-full.log` 取证时工作区干净
- 执行目录：`.dsh/worktree/worktree/auto-9662995c`
- **结论：`FEATURE_GO` 成立，DECISION: GO。**

五要件全部成立：全量套件、真实宿主冒烟、需求覆盖（40/40）、跨任务集成、设计对齐。初验的 `2.6`/`4.2` 未满足与 `1.2`/`1.4`/`4.3`/`4.4`/`8.1` 部分项均已由整改提交 `9fe77ceb` 与实机复验关闭，无未满足、无部分项、无阻断。

## 新鲜性声明

- 全量套件与八项门禁证据：`task-back/validate-full.log`，首行记 `HEAD=9fe77cebf601967ae5e822609a62920a886c39a9`、采集时刻 `2026-12-18T19:22:32+08:00`；末行 `EXIT_CODE=0`。
- `9fe77ceb` 之后到本断言落盘时的差异仅限本 spec 的 `.md` 说明文档（`impl-5.2.md`、`validate-full.md`、`complete-assertion.md`、`impl-6.3.md`、`tasks.md`），未改产品源码/测试/配置。
- 初验证据（HEAD `71d8ed91`，全量 299/5747）因整改改动源码与测试已过期；本轮已按判据重跑全量套件与八项门禁后再判，故证据与当前代码一致。

## 要件一 · 全量套件结果：满足

- 一线证据：`task-back/validate-full.log` 首行 `RC=0 | 失败清单：无 | 段 1 全量测试 9/9 包、299 文件/5755 用例全绿（失败 0）；段 2 八项门禁补跑 8/8 RC=0`，末行 `EXIT_CODE=0`。
- 命令 `pnpm --workspace-concurrency=1 -r test`（与根 `pnpm test` 等价，仅压包间并发）；9 包读数：shared 23/329、cost-panel 88/2005、figma-mcp 21/489、git-worktree 45/921、open-design-mcp 25/296、open-in-editor 34/592、prompt-hub 30/638、session-notification 19/276、ui-plus 14/209 → **299 文件 / 5755 用例 / 失败 0**。
- 八项门禁（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / build）**8/8 RC=0**，同一日志段 2。
- 本轮新增 8 个用例：2.6 `remote.commands` 回执/回退 4 例 + forkInherit 子会话继承 4 例。

## 要件二 · 运行时冒烟 / 真实宿主实机：满足

- 一线证据：`task-back/impl-5.2.md`（整改后逐项表 25 行全部通过），环境为既有 3081 实例（PID 41186，宿主 `0.2.2-rc.5-9c2670d`，`DSH_HOME=~/.dsh-plugins-workspace`）；未启动替代实例，仅在 worktree 内重新构建客户端并 hard reload，3081 未停未重启。
- 关键实机观察：
  - `2.6`：manifest 注入非法记录 `worktree/verify52-bad`（path 指向主 checkout）后从复用下拉选中，面板 `title` 实测 `cannot bind the main checkout; reuse requires a task worktree checkout`，修复前为空；根因是 `session.command()` 只有 admission 语义，整改后 `runWorktreeCommand` 读取可选 `remote.commands` 完整回执并已登记降级。
  - `4.2`：临时拒绝 `/api/dsh-git-worktree/activate` 与 `api/session/fork`，两路失败 Toast 实际出现，文案逐字匹配 `errorActivateFailed` / `errorForkFailed`，`--dsh-toast-hold: 3000ms`；promise resolve，无未捕获异常；拦截已恢复。
  - `4.3`：Toast 约 `3856ms` 后 `role=alert` 归 0，中心 `elementFromPoint` 命中下层 `DIV.AtWkpq_tabs`，指针释放。
  - `1.4`：在线改宿主按钮文案、私有属性、增删/重排节点后 300ms，hero 面板仍 1 个、可见、rect 不变。
  - `8.1`：`forkInherit` 关闭→子会话「更多操作」仅宿主 3 行、manifest 不新增；开启→子会话恢复分叉两行并新增继承记录（父绑定+子记录；基线 2 条）。配置五键名称/默认/保存均实测；需求「四个」措辞口径已在 `validate-full.md` §4.1 说明，不构成行为缺口。
- 清理与恢复：manifest 逐次恢复到 2 条基线；5 个开关最终 `true`；DOM 改动已 reload 清除；3081 上新增测试会话已在 `impl-5.2.md` 登记。无剩余缺件。

## 要件三 · 需求覆盖：满足（40/40）

- 40 条需求 ID 与 `tasks.md` 一致；逐条实现位与测试位见 `validate-full.md` §3 矩阵（40 行齐全），全部为「通过」：
  - `1.1–1.6`、`2.1–2.7`、`3.1–3.6`、`4.1–4.4`、`5.1–5.5`、`6.1–6.3`、`7.1–7.5`、`8.1–8.4`。
- 初验的 `2.6`（handler 错误提示）已修复并实机复验；`4.2`（两路失败 Toast）已构造并实机复验；`1.2` 以非 hero/无 hero 行页面与宿主槽门控说明关闭；`1.4` 以在线 DOM 改动对照关闭；`4.3` 以淡出时刻与指针穿透关闭；`4.4` 由成功+失败实机 Toast 关闭；`8.1` 由 `forkInherit` 开/关实测与五键配置核对关闭。
- 未满足 0 条、部分 0 条；判定规则（未满足/部分不因全绿改判）已遵守：本轮先关闭缺口再判 GO。

## 要件四 · 跨任务集成：满足

- 一线证据：`validate-full.md` §4 七条契约的「实现 / 测试 / 文档」三处对照表，逐条一致：
  - 槽名常量、槽条目身份、`run` 守卫生命周期保持原契约。
  - 分叉提示成功/失败分流：`fork-entry-actions.ts` 的 `showNotice`/`showError` 经 `notify`；`forkInherit` 开启时 `forkSession` 经既有 `/activate` 补记，关闭时零额外请求；测试与实机一致。
  - 2.6：`client/index.ts` 的 `runWorktreeCommand` 读取可选 `remote.commands` 完整回执，服务缺席回退 `session.command`；新增降级登记行 `git-worktree-remote.commands` 与治理标记；`check:repo` / `check:standards` 通过。
  - 版本 lockstep：两包观测值 0.17.0，其它包维持原值；`R-2-CM-DEP-2` RC=0。
- 无契约矛盾。需求 8.1「四个」与配置卡五键仅为措辞口径差异（§4.1），不影响实现/测试/文档一致。

## 要件五 · 设计端到端对齐：满足

- 一线证据：`validate-full.md` §5 对照表——`design.md` 的 9 个组件（SharedSlotNames、HeroArmingSlot、WorktreePanel、ManagerModalState、ManagerModalHolder、ForkEntryActions、PluginWiring、DocsAndVersion、DegradeRegistry）在代码与测试中各有落点，无悬空组件。
- 整改仅在既有职责内：2.6 在 `runWorktreeCommand` 内补回执判定与可选降级；forkInherit 在 `forkSession` 内按既有开关与 worktree 归属调用既有 `/activate`；未改变槽位/弹窗/分叉主路线与设计边界。
- 证据复用：全量测试 1 份（`validate-full.log` 段 1）、门禁 1 份（段 2）、实机 1 份（`impl-5.2.md`）；6.2 不重跑全量。

## 要件六 · 阻塞任务与状态

- `tasks.md` 内 `_Blocked:_` 标记 **0 处**；任务 1–6 全部勾选 `[x]`，6.2 本断言、6.3 证据落盘已完成。
- `spec.json`：`requirements.approved=true`、`design.approved=true`、`tasks.approved=true`、`ready_for_implementation=true`、`phase=tasks-generated`、`ui_design.required=false`（仅替换宿主承载面，未改屏级界面结构）。

## 缺件、承接方与下一步

| 缺件 | 现状 | 承接方 / 解除条件 |
| --- | --- | --- |
| 无 | 全部需求 40/40 通过，真实宿主 25/25 通过 | — |

- 无阻断、无未完成项；本 feature 可交付。后续可选整理：需求 8.1 的「四个配置开关」措辞可在下一次规格批准变更时改为明确口径，不影响当前 GO。
- 上游说明：宿主普通 `sessions.fork` 的 `api-session/added` 摘要不携父会话，插件 client 已在 `forkInherit` 开启时用既有 `/activate` 补记；若宿主后续补上父信息，`bindExisting` 按 `createdBy` 幂等不重复。

## 复跑方式

见 `task-back/validate-full.md` §7（段 1 `pnpm --workspace-concurrency=1 -r test`；段 2 八项门禁循环）。期望两条 RC 均为 0；若代码在 `9fe77ceb` 之后有改动，先在干净工作区复跑再引用本断言。
