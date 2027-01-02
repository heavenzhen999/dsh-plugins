## Review Verdict
- VERDICT: APPROVED（修复后校验收口文档与证据复核通过；增量复核后维持；特性结论仍为 MANUAL_VERIFY_REQUIRED，仅原生桌面 4.1–4.4 待实测）
- TASK: 8.1–8.3 修复后收口
- SCOPE: 只复核文档与证据，不改实现、不重跑全量测试。核对对象：`validate-full.md`、`complete-assertion.md`、`spec.json.validation`、`host-verification-result.md`、`docs/limits/prompt-hub.md`、`docs/projects/internal-contracts/prompt-hub.md`、`design.md`，以及修复提交 `0bb8c09` 的源码/测试 diff、`task-back/validate-full.log`、`task-back/smoke.log`、`requirements.md` 需求 ID；本次增量复核 `design.md`、limits 第55行与 `validate-full.md` §6 的修订。
- MECHANICAL_RESULTS:
  - Tests: 未重跑（按指令复用 `task-back/validate-full.log`：852 行，首行 `RC=0 ｜ 失败清单=无`、末行 `退出码：0`，`check:all` 15 项全过；9 包 304 文件、各包用例数复加为 6247；prompt-hub 30/720；`smoke.log` 13 行，首行 RC=0、末行退出码 0，8 bundle、零未激活、根路径 303）
  - 需求矩阵复算: 37 行、37 个唯一 ID、无重复；33 满足 / 0 未通过 / 4 部分满足（4.1–4.4）；与 `validate-full.md` 顶部、`complete-assertion.md`、`spec.json.validation`、limits 口径一致
  - `spec.json`: 有效 JSON；`final_verdict=MANUAL_VERIFY_REQUIRED`；`final_closeout=task-back/validate-full.md`（相对规格目录存在）；无 `blocking_failures`；`pending_manual_checks` 仅原生桌面 4.1–4.4
  - 边界: 生产代码/测试改动均在 `0bb8c09` 内（源码 2 文件、测试 4 文件、文档 2 文件）；工作区未提交改动仅规格文档（含 `design.md` 同步）与 `docs/limits` 文档，无未提交代码/测试改动
  - 增量核对: `design.md` 已无旧 `snapshot.open` 信号措辞（组件的 `recomputeSignal`、流程图、Props/校验与测试策略均改为完整输入快照 `heightSignal`/`recomputeSignal`；`snapshot.open` 仅保留用于渲染条件与打开焦点）；`docs/limits/prompt-hub.md` 第55行已改为「独立实例 50920」；`validate-full.md` §6 已写明 pre-commit 钩子在生成提交对象前运行、`check:gov` 的 `HEAD` 为提交前基线 `b39036b`、随后生成 `0bb8c09`
- FINDINGS:
  1. [Verified] 修复提交 `0bb8c09` 口径忠实：`PromptHubOverlay` 用宿主 `useInput` 订阅完整输入快照（`INPUT_SIGNAL_SELECTOR` 返回快照本身）并把快照作 `heightSignal` 传给面板；`PromptHubPanel` 以 `snapshot.open ? (heightSignal ?? true) : false` 作 `useAnchoredMaxHeight` 的 `signal`。未新增探针、`ResizeObserver`、window 监听或 portal；`1.6` 的源码守卫/删除文件断言仍在全量通过记录内。新增 overlay 行为测试断言草稿与 `attachmentIds` 换引用时信号变化、关闭回到 `false`，与修复前 `expected true not to be true` 的 RED 证据一致。
  2. [Verified] 真实宿主修复后复验记录（独立临时 `DSH_HOME`、端口 50920、`0bb8c09` 构建产物）与 `validate-full.md` 引用一致：Greeting 卡片 `h=116→212→260` 时 `maxHeight=378.5→330.5→306.5px`、`top=12`、`gap=8`；收起回 `378.5px`；展开态重开 `306.5px`；1000×800 → `300px`、1200×450 → `125px` 无横向溢出；消息会话 `h=100→260` 时 `663→503px`，会话滚动 `scrollTop 0→38` 时 `maxHeight 503→481px`、`gap=8`。修复前 51709 实例的失败记录已明确标为「修复前补验」，不再被当作当前结论。
  3. [Verified] 37 条需求状态与旧结论清理：1.3/1.4 均改为「满足（修复后复验）」，3.4 保持「满足（2027-01-02 补验闭环）」，仅 4.1–4.4 为「部分满足（原生桌面未验证）」。当前 canonical 文档（validate-full、complete-assertion、spec.json、limits、internal-contracts、design）无残留的 `NO-GO`、`6245`/`30/718`、1.3/1.4 未通过/未满足结论；`review-9.md` 与 host 回执中的旧失败记录、validate-full §1.3 中修复前根因描述里的 `snapshot.open` 均属明确标注的历史记录。
  4. [Verified] 残留边界如实：host 回执、validate-full、complete-assertion、limits 均写明真实宿主未单独操作附件上传、附件等输入态仅由组件测试覆盖，以及若宿主新增不经 `InputState` 发布且不触发 resize/scroll 的卡片高度变化仍可能滞后；原生桌面 4.1–4.4 仍为未验证，桌面分支模拟/测试提供者不被当作原生桌面或生产第三方插件证据。
  5. [Resolved] 增量已处理：`design.md` 已同步为完整输入快照 `heightSignal`/`recomputeSignal`（第162/243/320/337/347/527行等），不再有旧 `signal = snapshot.open` 措辞；`design.md` 与实现、`docs/projects/internal-contracts/prompt-hub.md`、limits、validate-full §4 口径一致，`complete-assertion.md` 的「设计对齐 PASS」与设计落点一致。
  6. [Resolved] 增量已处理：`docs/limits/prompt-hub.md` 第55行已改为「独立实例 50920」，与 `host-verification-result.md` 的独立临时 `DSH_HOME`/端口 50920 记录一致。
  7. [Resolved] 增量已处理：`validate-full.md` §6 已明确 pre-commit 钩子在生成提交对象前运行、日志内 `check:gov` 的 `HEAD` 是提交前基线 `b39036b`，随后生成 `0bb8c09`；出处说明与日志主语一致。日志测试时间戳晚于 commit 时间的记录时点细节不影响证据新鲜度（新增测试计入 720 例，代码/测试自 `0bb8c09` 后未改），不构成阻断。
- REMEDIATION: 无阻断项，也无遗留必须整改项。特性层面仍为 `MANUAL_VERIFY_REQUIRED`：补齐原生桌面 4.1–4.4 实测并按新鲜证据重出 V1/V2 后才能复判 `GO`。
- SUMMARY: 修复后 canonical 文档与设计/限制/证据出处已一致（本轮增量三项均已 Resolved），37 条需求计数与状态无误、1.3/1.4 修复后通过、3.4 闭环、残留边界如实，复核维持 APPROVED。
