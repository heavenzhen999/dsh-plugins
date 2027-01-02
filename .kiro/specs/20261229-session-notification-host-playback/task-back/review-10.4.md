---
STATUS: APPROVED
TASK: 10.4
RC: 0
EVIDENCE: task-back/review-10.4.log
---

## 审查依据

按 `kiro-review` 口径评审任务 10.4（运行时人工核对 + 通知点击修复），本回执为整改后的复评结论并覆盖首轮 `REJECTED`。本轮仍为只读核对：未修改源码、测试、正式文档、配置、`tasks.md`、`spec.json` 或除本回执与本 `.log` 之外的任何文件，未提交。

核对对象：修复提交 `77b84b0`（父 `1537007`，5 文件 +24/−22，本轮未变）、未提交的 `spec.json` / `tasks.md` / `task-back/feat-go.md` / `task-back/impl-10.4.md` / `task-back/manual-verify-10.4.md`、`task-back/check-all-10.4.log`（926 行，被 gitignore），以及 `/tmp/dsh-notif-verify/` 下 `manual-*.json`、`osascript.log`、`click-red.log`、`click-green.log`、隔离 `DSH_HOME` 的会话日志与 `cordis.patch.yml`。

外部事实基准：`@deepseek-ai/dsh-client-ui-workspace@0.4.0-rc.2` 的 `src/client/navigation.ts:215` `super(ctx, 'uiWorkspace')`、`:352` `openSession(target: SessionTarget)`，`SessionTarget = SessionId | SubagentAddress`；`design.md:625` 规定客户端点击用 `uiWorkspace` 的 `openSession`、缺失时不跳转不报错。

## 机械检查

| 项 | 结果 |
| --- | --- |
| 回归安全 | PASS——`task-back/check-all-10.4.log` 15 项逐项 `ok`、末行 `RC=0`、926 行；代码面自 `77b84b0` 未再改动（`git status -- packages/ docs/` 空），证据仍新鲜，故未重跑 |
| 占位标记 | CLEAN——`77b84b0` 5 个改动文件无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` |
| 硬编码密钥 | CLEAN |
| 静态检查 | PASS——`check:all` 含 `typecheck`/`build` 均 `ok`；`node scripts/check/r-test/r-test-degrade-coverage.mjs` `RC=0` |
| 边界 | WITHIN——改动限于 `packages/dsh-session-notification`、两处 `docs/`、`docs/standards/05-测试与能力降级.md` 登记行与 spec 回写 |
| 边界审计 | CLEAN——`inject` 仍为 `['slots','locale','configForms']`，未新造跨边界耦合 |
| RED 阶段证据 | VERIFIED（仅存 `/tmp`，非仓内）——`click-red.log` 新用例 + 旧实现 1 failed/12 passed，失败断言 `expect(opened).toEqual(['s-missing'])` 实收 `[]`；`click-green.log` 13 passed/13 |

## 首轮结论复核（未变项）

1. **入口与降级**：`ctx.get('uiWorkspace').openSession(sessionId)` 是 `0.4.0-rc.2` 的真实入口（服务名 `uiWorkspace`，方法 `openSession`，参数接受会话 id 字符串），修复把实现对齐 `design.md:625`；`inject` 未新增，`src/client/index.ts:64-65` 走可选链、`notification-bridge.ts:129-132` 吞同步抛错与 Promise 拒绝，缺失/抛错均静默，与 `docs/limits` 及 `docs/projects/internal-contracts/session-notification.md:90` 一致。
2. **G14 红绿与登记**：红只可能由「旧实现读 `ctx.get('sessions')` + 只提供 `uiWorkspace` 替身」产生，绿为 13/13；本轮曾独立复跑同文件 `RC=0` 13/13。登记 `session-notification-ui-workspace` 符合 05 标准 `:165-168`，代码位实测为该读取行，标记紧贴用例上方，checker `RC=0`。
3. **门禁**：`check-all-10.4.log` 的 15/15 `RC=0` 与 25 文件/548 用例均属实，mtime 晚于最后一次代码提交，`find packages docs -newer <log>` 为空。

## 复评核对（首轮四条整改）

1. **Important（时戳错 1 小时）——已关闭**：`manual-verify-10.4.md` 第 2 条现为 `08:36:52.428` / `08:36:52.432`（与 `manual-two-pages.json` 逐值相符）；第 8 条改为「均 `08:36` 段」；附加事件覆盖现为 `08:36:19.632` 工具调用 / `08:36:19.639` 通知 / `08:36:19.665` 起播、`08:36:27.984` 完成通知 / `08:36:27.989` 起播，与 `manual-question-pending.json`、`manual-question-answered.json` 逐值相符。全 spec 目录内除本回执与本 `.log` 引用历史状态外已无 `09:36`。
2. **Suggestion（pre-fix 观测无留存证据）——已关闭**：`manual-verify-10.4.md:19` 现象段已就地注明「该失败观测只留在当时会话输出中，未单独落盘 JSON；修复后的成功结果已落盘 `manual-click.json`」，与 §5 的限制条不再冲突。
3. **Suggestion（`feat-go.md` 旧入口写法）——已关闭**：`:16` 现为「不存在的 `ctx.get('sessions').open`」与「已改为 `ctx.get('uiWorkspace').openSession`」；全 spec 目录内已无 `ctx.sessions.open`，`feat-go.md` 内亦无 `ctx.uiWorkspace`。
4. **Suggestion（`_Requirements` 与实测面不符）——已关闭**：`tasks.md:277` 现为 `1.1, 1.2, 2.6, 3.1, 3.3, 3.4, 3.7, 3.8, 3.10, 5.2, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 6.5, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6`：未实测的 `3.2` 已去掉，直接观测到的 `3.3`/`3.4`（等待成立与 30 s 超时，即 31,455 ms 的构成）已补入，与 §4.1/§4.2 的观测面一一对应。

## 残留说明（不阻塞）

- FYI｜`manual-verify-10.4.md:21` 的根因句仍用 `ctx.uiWorkspace.openSession(sessionId)` 记法描述运行时入口，而 `feat-go.md`、`impl-10.4.md` 与代码用 `ctx.get('uiWorkspace')` 记法；两者指同一能力，属表述不统一（本包内 `ctx.<service>` 属性形式在未声明 `inject` 时会抛错，故实现只能走 `ctx.get`），不影响结论。
- FYI｜`manual-verify-10.4.md:44` 的「工具调用 `08:36:19.632`」与宿主会话日志里 `ask_user_question` 的 `tool/call` 记录（epoch `1798792579635` = `08:36:19.635`）差 3 ms，属观测源差异；该次提问本身在会话日志中确证（同段另有 `.634` 记录），其余五个时刻与落盘 JSON 逐值一致。
- FYI｜`manual-subagent-wait.json` 的 `patch` 字段存的是「正则是否命中」布尔（`run-subagent-wait.mjs:13`），`waitForBackground: true` 的真实含义是「补丁里为 false」，与报告表述同向但易被反向误读。
- FYI｜05 标准 `:19`「降级点代码位置带 `// degrade: <key>` 标记」与全仓实践不符（`src` 侧 0 处、`tests` 侧 30 处，checker 只校验 spec 侧），本条沿既有口径。

## 结论

首轮的 1 条 Important 与 3 条 Suggestion 均已就地整改并与原始证据逐值对上；修复本身（入口、`inject`、静默降级、红绿回归、降级登记、文档口径）与门禁结论沿用首轮核对且代码面未再变化。无 Critical / Important 问题，**APPROVED**（任务 10.4）。
