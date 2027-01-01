---
STATUS: APPROVED
TASK: 9.4
RC: 0
EVIDENCE: task-back/review-9.4.log
---

## 审查依据

对照 `requirements.md` 的 2.6、3.7、3.8、3.9、3.10、5.8、5.9、5.10、5.11；`design.md` 的 `Integration & Wiring`、`Data Contracts & Integration`（SSE 帧、通知内容契约）、`Testing Strategy` 集成测试中的「标题端到端」「等待端到端」；`tasks.md` 任务 9.4 及其 `_Boundary: Integration test_`。实际复阅：

- 真实 `git diff`：仅 `packages/dsh-session-notification/tests/host/routes/host-playback-notification.spec.ts`（+378/-7，10 → 21 例，新增 11 例）；另有无跟踪的 `task-back/impl-9.4.md`。生产源码、`tasks.md` 与其余测试均未改动；未提交。
- 新增用例分三组：「当前会话完成时的提示音与标题通知」5 例（参数化：有标题含换行/首尾空白、服务缺失、空标题、标题读取抛错、会话查找抛错）、「宿主标题到原生通知回退」2 例（有标题、标题读取抛错）、「等待后稳定期、唤醒取消与超时后新任务」4 例。
- 真实组件链路：`applyHost` 调真实 `src/host/index.ts` 的 `apply`，`makeHost` 只补 `sessions`/`sessionTitle` 两个宿主服务的 `ctx.get` 读取面；`openPage` 装配真实 `createPlaybackBridge` 与 `createNotificationBridge` 并各开一条角色连接；事件经真实 `createHostSignalSource` 的 `session/event`/`agent/status` 订阅、真实 `reminder-engine`、`dispatcher`、`system-notifier`、`createSessionTitleLookup` 与 `events` 路由处理，SSE 块回灌给真实客户端桥，仅以内存连接与 `FakeNotification`（既有）替代网络与平台通知构造。原生回退的 2 例因组合根原生平台探测依赖运行环境，手动装配真实 `createSessionTitleLookup` + `createSystemNotifier` + `createNativeNotifier`（Electron 替身）+ 真实集线器/路由/播放桥，实现者已如实披露。
- 等待用例的事件顺序均走真实信号映射：`subagentStatus` 载荷 `{ parentSession: 'main-1', origin: 'subagent' }` 命中 `signal-source.ts` 的 `identityOf` 委派判定；`emitJob` 经 `session/event` 的 `job/registered`/`job/settled` 更新活跃 jobId 集合并发布 `jobs` 信号；`job/settled` 归属回退到事件会话 `main-1`。
- 断言语义：声音以字面 `SoundRecord[]` 精确匹配、通知标题位与正文均按字面模板断言（如 `会话「修复 登录流程」已完成`、回落 `会话已完成`），不引用被测常量自证；断言标题读取次数（`sessions.get`/`sessionTitle.get` 各一次，会话查找抛错时不调用标题读取）；每个新增用例在 `finally` 关闭页面连接并卸载运行时，并在清理后断言 `vi.getTimerCount() === 0`。

## 机械检查结果（本轮独立复跑，日志见 `task-back/review-9.4.log`）

- 单文件：`pnpm -C packages/dsh-session-notification exec vitest run tests/host/routes/host-playback-notification.spec.ts --maxWorkers=1` → RC=0，1 file / 21 tests passed。
- 包全量：`pnpm -C packages/dsh-session-notification test`（附 `--maxWorkers=1`）→ RC=0，25 files / 548 tests passed。
- 类型检查：`pnpm -C packages/dsh-session-notification typecheck` → RC=0。
- oxlint（`--config .oxlintrc.json --deny-warnings`，改动文件）→ RC=0，0 warnings / 0 errors。
- `node scripts/check/r-host/index.mjs` → RC=0，`check:host通过（扫描 6 项）`。
- 占位标记（TBD/TODO/FIXME/HACK/XXX）：CLEAN（0 匹配）。
- 密钥/凭据模式：CLEAN（0 匹配）。
- 边界：WITHIN（仅集成测试文件；`task-back` 为报告产物；`tasks.md` 未动）。
- 边界审计：CLEAN（未改生产源码，未新增跨边界依赖；测试辅助函数局限于本测试文件）。
- RED 阶段：VERIFIED（`impl-9.4-red.log`：基线 `0cfd9be` 未接线标题 → 10 failed / 11 passed；`5923bae` 旧引擎 → 4 failed / 17 passed；失败项与断言差异均指向缺失的标题接线与后稳定期/超时等待，且原生回退与等待用例在缺口下失败）。

## 判断检查与发现

1. 2.6 / 5.10（当前查看会话完成仍同时发声与通知，声音不受标题路径影响）：5 个标题场景都经真实组合根打开同时持有播放桥与通知桥的「当前页面」，断言主会话完成后声音记录恰为一条 `completed/volume 80`、`FakeNotification` 恰有一条；推进 5 秒后两者数量不变。标题存在/缺失/空值/读取抛错/会话查找抛错下声音断言完全相同，证明通知标题路径未改变声音触发与播放；现有「播放实现抛错时通知照常送达」用例覆盖反向不阻塞。
2. 5.8 / 5.9 / 5.11（标题正文端到端、缺失/异常回落与内容边界）：`修复\n登录流程` 经真实 `normalizeNotificationTitle` 折叠为 `修复 登录流程` 后经 notify 帧进入真实通知桥，`FakeNotification.title` 为固定 `DeepSeek Harness`、正文为带标题模板；服务缺失、空标题、读取抛错、会话查找抛错均回落固定文案且仍投递；按字面精确匹配证明不含消息正文或凭据。标题只读取一次、会话查找抛错时不再读标题。
3. 3.7 / 3.8（后稳定期 1199/1200ms 边界）：子代理结束与后台任务结算两例均在解除后的 1199ms 断言无声音/通知、+1ms 断言恰一条；初始树稳定窗口与再空闲场景也按 `TREE_SETTLE_MS` 的 1199/1200 边界断言。
4. 3.9（等待/后稳定期唤醒取消）：后稳定期第 600ms 主会话转运行，越过原到期点推进 2000ms 无输出；再次空闲经 1199ms 无输出、满 1200ms 仅提醒一次。`agent/status` 真实事件映射驱动根状态取消本轮候选。
5. 3.10（后台超时只发一次、超时后新任务仍被等待）：主会话带 `job-1` 空闲，30 秒超时后进入后稳定期且无输出；窗口内第 400ms 注册 `job-2`，越过到期点后回到等待、推进 5 秒仍静默；`job-2` 结算后 1199/1200ms 仅提醒一次；随后结算已超时的 `job-1` 并再推进 30 秒不产生第二条声音/通知。该用例与设计「超时后新任务仍被等待」的可观察结果一致；是否需要单独断言「新任务不重置倒计时」属引擎单测覆盖（8.3 已有），本层不构成缺口。
6. 测试质量（无假绿/泄漏/竞态）：断言的输出均由真实链路产生，未 mock 掉引擎、分派器、通知通道或客户端桥；每个新增用例用 `try/finally` 保证连接与运行时释放，并验证假时钟下无残留定时器；RED 证据显示移除标题接线或后稳定期/超时逻辑时对应用例确实失败。新增用例与既有 10 例在场景上互补，未发现无意义的重复覆盖。
7. FYI（非阻塞）：标题端到端在 9.4 中以 `completed` 事件为主；`question`/`approval` 三类事件的带标题通知帧已由 9.3 的 `host-entry.spec.ts` 装配测试覆盖，本任务描述只点名完成场景，组合后满足 design 集成测试条目。原生回退 2 例手动装配同进程真实组件而非经 `applyHost`，与实现者披露一致，属可接受的环境限制。

## 结论

任务 9.4 的集成回归测试在「Integration test」边界内完整覆盖当前会话提示音与标题通知、标题异常回落、等待后稳定期边界、唤醒取消、超时后新任务等待与正文端到端一致性；独立复跑全部机械检查通过，RED 证据有效，无阻塞性缺陷。APPROVED。
