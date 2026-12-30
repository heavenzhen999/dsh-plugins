---
STATUS: APPROVED
TASK: 6.3
RC: 0
EVIDENCE: task-back/review-6.3.log
---

## 变更摘要（裁决）

通过。改动面只有 `tests/host/behaviors/reminder-engine.spec.ts`（+115 行，6 条迁移用例 + 一个 `sessionMeta` 助手 + 模块综述一行）；`git diff -- src` 为空，生产代码零改动；`tasks.md` 的 9 行是控制器补的 6.4 票面，不计本任务。独立复跑：包测试 RC=0（24 文件 / 451 条，本 spec 63 条）、typecheck RC=0、`check:test` RC=0，占位与密钥各 0 命中。6 条用例逐条读码核对，断言咬住真实行为而非搭架子。旧配置四键、音量、三事件、试听/上传、语音缓存、自定义音频的既有证据抽样核对为真（个别行号漂移，见 F4）。映射表覆盖 engine 套件的绝大多数规则，status-frame 规则经核对均有落点或已被现行需求取代；遗留为记录完整性问题与三条窄覆盖建议，均不阻塞本票。

## 机械检查（reviewer 自跑）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test --maxWorkers=1` | RC=0；24 文件 / 451 条 |
| 类型 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0 |
| 测试门禁 | `node scripts/check/r-test/index.mjs` | RC=0（扫描 5 项） |
| 静态分析 | `oxlint --deny-warnings <改动 spec>` | RC=0（0 warning / 0 error） |
| 占位 / 密钥 | 改动 spec grep | 0 / 0 |
| 边界 | `git diff --stat` | **WITHIN**：仅 `tests/host/behaviors/reminder-engine.spec.ts`（+tasks.md 属控制器） |
| 生产代码 | `git diff --stat -- src` | 空（零改动） |
| 格式化 | `pnpm fmt:check` | RC=1，但 9 个失败文件中 8 个未改动；改动文件的 oxfmt 差异经 diff 定位全在既有行 → 既有环境态，不计 6.3 |
| RED / 敏感性 | `impl-6.3.log`（只有绿跑）+ 读码 `reminder-engine.ts:432-447` | 迁移任务无 RED（行为已在位）；改用两次变异叙述，读码核对与实现一致，判定断言非空 |

## 证据明细（独立核对）

### 1. 新增 6 条迁移用例是否有效

`reminder-engine.ts:432-447` 是判据核心：`applyRootActivity` 只在 `wasRunning && armed` 时 `armSettle`，`armed` 只由根自身 running（或首帧 running）置位。据此逐条核对：

- `:242` 两轮运行与空闲：第二段空闲依赖 `armed = true` 的重新置位；去掉该赋值即只剩 1 条决定，与报告变异 1 的失败形态一致。
- `:290` 关闭等待时主会话先提醒、子 Agent 后停不补发：窗口应取 `SETTLE_MS=250`，子 Agent 后停时 `phase='done'` 使 `reconcileWaiting` 直接返回，断言成立。
- `:431` 多个子 Agent 逐个结束、主会话最后停下只提醒一次：子 Agent 停下只走 `reconcileWaiting`（phase 为 idle 时返回），只有根转闲才开窗；去掉开窗即全零。
- `:454` 主会话仍运行时子 Agent 停下不提醒：同上，并额外断言整树转闲恰好一次。
- `:467` 两棵主会话树各自转闲各一次：`roots` 按 main 根分治，`sessionId` 归属断言能抓住单根实现。
- `:493` 来源非主会话不提醒：`rootOf` 对非 main 且无 main 祖先返回 `undefined`，断言成立。

结论：6 条均有效、非空断言、无同义重复。就 6.3 列出的需求（1.4、2.1、2.2、5.4、7.1、7.6）无遗漏；E19 属旧套件边缘规则（对应需求 1.5，不在本票需求清单），见 F2。

### 2. 旧 engine / status-frame 规则映射

- engine 套件（E1–E20、T1–T11、W1–W5、P1–P3、shouldPlay 矩阵）：映射表覆盖 E1–E18/E20、T1–T11、W1–W5、P1–P2；未列 **E19、P3、shouldPlay 矩阵**（F1）。
- status-frame 套件（25 例）：映射表无任何行（F1）。逐条核对落点：来源 main/subagent/unknown、父标识透传、running 缺失按空闲、question/approval 挂起 → `signal-source.spec.ts:97/176/191/204/235/251`；旧「列表行存在但 origin 缺失仍按 main」的 fail-open 已被需求 2.4 的 fail-closed 取代（`signal-source.ts:51`）；`kindOfPending` 随旧文件退场，`plan-review` 现以 `ask_user_question` 的 intent 形态经工具白名单归入 question（宿主 app.asar 仍含该字面量，归属 `dsh-client-ui-user-questions`），有行为落点、无独立分支。
- 逐条处置的合理性：E7/E17/E18/E20（已播记忆窗口）、E8（同 key 更 kind 再发）、E16a/b（2048 容量）不迁移的理由与 design 的去重口径（`design.md:380` 同 key 只发一次初始提醒、occurrenceId 每次唯一）一致；T5/T7/T8/T10、W4 属帧差分形态，事件驱动引擎无此形态；T2 与需求 2.2 的冲突判断与 2.2 评审已裁定的 armed 口径一致（`review-2.2.md:39`），见 F6。

### 3. 旧配置与既有行为证据

- 旧配置四键 + 默认新增项：`tests/host/behaviors/config.spec.ts:246`（C7，旧值原样保留、五项取默认）、`tests/shared/config.spec.ts:58`（旧键并入值面）——真实存在且断言到值。
- 音量：`sounds.spec.ts:247/316-325`（0 不发声、masterGain、越界收敛）、`settings.spec.tsx:386`（滑块 0–100、默认 80、只进草稿）——成立。
- 三事件开关：`settings.spec.tsx:448`（三行各成 group、按已保存值显示）、引擎输出门禁 `:731/:740/:750`（逐类别零输出）——成立；「其余类别不受影响」无交叉断言（F3）。
- 试听 / 上传：`settings.spec.tsx:490`（只传音量）、`:551`（一步式上传）、`:918`（原有试听/上传未回归）——成立。
- 语音缓存 / 自定义音频：`sounds.spec.ts:262`（槽缺失回内置语音）、`:291`（上传优先）、`:443-450`（缓存按语言）、`custom-audio.spec.ts:83/103/113/168`（往返、kind 隔离、2MB）——成立。

## FINDINGS

- **F1（Suggestion）** 映射表未列 E19、P3、shouldPlay 矩阵，status-frame 25 例整文件无行；独立核对确认其中规则均有落点或已被现行需求取代，属记录不完整、非覆盖缺口。建议补行（规则 → 保留位置 / 废止理由），供 7.1 逐条追溯。
- **F2（Suggestion）** 旧 E19「首帧外新出现会话的挂起」路径无用例：现有 `pending` 用例的会话都已在首帧快照内。引擎实现支持（activity 首见 `createRootState(running)` 置 `armed`），补一条即绿；该规则对应需求 1.5，不在本票需求清单，故不阻塞。
- **F3（Suggestion）** 旧 E14 引擎侧两个子规则未测：重复 `dispose` 不抛、`dispose` 清重复计时（`:555` 只覆盖稳定窗口计时）；`dispatcher.spec.ts:345` 的重复释放不等价。E12「剩余类别不受影响」同样缺一条交叉断言（关一个类别时另一类别仍发）。
- **F4（Suggestion）** 映射表 3 处证据指针指向无关行：W1/W2 标 `:161`（实为 `localAt` 助手，用例在 `:173/:186`）；P1/P2 标 `:470 段`（该处是新增多根用例，挂起用例自 `:586` 起）；E10/E11 的 `:600` 是「同键重复上报」，来源静默用例在 `:419/:693`。其余指针（`:229`、`:263`、`:407`、`:730`、`dispatcher.spec.ts:222/345`、`settings`/`sounds` 各点）核对成立。
- **F5（Suggestion）** 两次变异只有叙述，`impl-6.3.log` 仅含绿跑；读码核对变异描述与实现一致（见 `review-6.3.log`），不影响结论，建议后续把变异输出另存。
- **F6（FYI）** T2 不迁移的理由与 2.2 评审裁定一致，不构成 6.3 缺陷；`design.md:173` 的「Busy→Settling: tree idle」在「只有子 Agent 停下」时不可达，属 2.2 已记录的偏差。
- **F7（FYI）** 既有态：`fmt:check` 9 文件红（8 个未改动，含 `src/host/behaviors/reminder-engine.ts`、`src/shared/fields.ts`）与 6.4 列的静态门禁红同批，非 6.3 引入。
