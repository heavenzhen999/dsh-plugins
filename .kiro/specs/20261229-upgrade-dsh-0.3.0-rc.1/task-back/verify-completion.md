STATUS=GO ｜ RC=0 ｜ 失败清单：无
# 任务 7.2 完成断言（用例：FEATURE_GO）

## 1. 断言与结论

- 断言：`FEATURE_GO`（本 feature 可交付）。
- 结论：**GO**。
- 判据：全量门禁、最终 HEAD 运行时冒烟、需求覆盖、跨任务集成、设计端到端对齐、阻塞任务六项要件均有新鲜一线证据；31 条需求无未满足 ID。第 5 轮真机发现的通知完成事件缺陷已修复并由第 6 轮真机复验确认。

## 2. 要件逐项核对与一线证据

| 要件 | 结果 | 一线证据 |
|---|---|---|
| 全量套件结果 | 通过 | `task-back/verify-full.md`（最终 `check:all` RC=0，15/15；同次日志 `verify-full.log` 807 行）：lint/fmt、9 项 check、typecheck 9 包 0 error、289 文件/5683 用例全 passed、build 8 包 16 半区 |
| 运行时冒烟 | 通过 | `task-back/verify-smoke-final.md`（最终 HEAD 重跑，CLI `/tmp/dsh-cli-rc1` = 0.3.0-rc.1）：6/6 步、8 条目全部激活、零未激活、HTTP 303 |
| 需求覆盖 | 通过，无未满足 ID | `task-back/validate-full.md` §1（31 条矩阵全满足）、§2（4.2 三不变量与 4.4 服务缺席由单测覆盖的真机观测边界说明） |
| 跨任务集成 | 通过 | `validate-full.md` §3 九项契约核对（槽位、ConfigFormSnapshot、`/client`、inject 双清单、mcpClientHost、Node/DSH 区间、文档现行描述、降级点登记、`uiSession.sessionStatus` 注入）；`verify-gui-r6.md` 真实会话/菜单/通知/cost-panel/OD/8 卡 |
| 设计对齐 | 通过 | `validate-full.md` §4 六组件（CompatBaseline / ClientRuntimeSurface / ProbeAdapter / EditorConfigReader / VerificationHarness / DocsSync）均有代码、测试或证据落点 |
| 阻塞任务 | 无未完成阻塞 | tasks.md 1.1–7.3 全部 `[x]`；6.3 第 4/5/6 轮证据已记录；6.4 边界通过；7.2 本文件；7.3 `verify-recheck.md` |
| 交付边界/规则面 | 通过（含用户批准例外） | `verify-boundary.md` §1–§5 无版本号/changeset/发布改动、无旧兼容分支、旧 spec 未改；用户 2026-12-29 批准 `docs/standards/05-测试与能力降级.md` 新增 3 行降级点登记，其余规则面未改 |

## 3. 缺陷闭环（第 5 轮 → 第 6 轮）

- 第 5 轮（`verify-gui-r5.md`，RC=1）：真实会话完成 3 次后 Web Audio 计数全 0，而「试听」对照计数为 1。
- 根因：0.3.0-rc.1 将 `sessionStatus` 提供为独立 Cordis 子服务 `uiSession.sessionStatus`；`dsh-session-notification` 既未在 `inject` 中声明该服务名，又在初始化竞态中读到 `undefined`，引擎未启动。修复为在 `inject` 补 `uiSession.sessionStatus`（与宿主 `ui-workspace` / `ui-conversation` 等同口径），并新增真实 `Service` tracker 形态的装配回归 `tests/client-inject.spec.ts` G1e。
- 第 6 轮（`verify-gui-r6.md`，RC=0）：两次真实会话完成 `starts=1→2`，试听对照 `starts=3`；8/8 active、8 卡正常、会话/工作区菜单、cost-panel 数值条、Open Design 成功连接（22 工具/0.4s）均通过；控制台 pageerror=0、React 报错=0。

## 4. 真机观测边界（非未满足项）

- 4.2 的「不注册工具/不影响已注册连接/日志不含 env」三项不变量：宿主无 `tools/list`/`mcpManager/list` 只读端点，无法从真机直接读取；由 `probe.spec.ts:231/244/280` 单测覆盖，真机已观测到结构化失败与成功结果。
- 4.4 的服务缺席 fail-open：禁用 `ui-settings` 会破坏宿主本体 UI，无法在不破坏宿主的前提下构造缺席场景；由 `client-index.spec.ts` 真实 Cordis 装配用例覆盖。
- 以上两项已在 `validate-full.md` §2 记录依据，不构成未满足需求。

## 5. 新鲜度声明

- 最后生产代码改动：`dsh-session-notification/src/client/index.ts` 的 `inject` 增 `uiSession.sessionStatus`（本断言提交内）。
- 其后全量门禁（`verify-full.md`）、最终冒烟（`verify-smoke-final.md`）、第 6 轮真机（`verify-gui-r6.md`）均在该最终代码上产生；随后仅追加 task-back 证据与 `tasks.md` 文本，无运行时代码改动。

退出码 0
