---
STATUS: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/review-3.1.log
---

## 评审结论

任务 3.1（单播播放集线器与事件流路由）在边界内实现，需求 1.1 / 1.3 / 5.4 / 5.7 / 8.3 各有可观察行为与独立用例承载；单播、按角色分道、写失败换链、无连接不缓存不重放、断开注销、心跳停表全部有测试证明，且移除实现即红。设计偏差（SSE 响应写落在新增模块、未注入 hub 的自建分支）均已由实现者在 CONCERNS 披露，不等于静默替换。包测试 RC=1 的唯一失败为既有旧红（settings.spec「默认值单一真源」），由 4.3 / 5.1 承接，非本任务引入。

## 证据明细

### 机械检查（评审者自跑，见 `task-back/review-3.1.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | RC=1；`Test Files 1 failed | 24 passed (25)`、`Tests 1 failed | 421 passed (422)`；唯一失败为既有旧红 |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0 |
| host 门禁 | `node scripts/check/r-host/index.mjs` | RC=0 |
| 测试门禁 | `node scripts/check/r-test/index.mjs` | RC=0 |
| 文档门禁 | `node scripts/check/r-docs/index.mjs` | RC=0 |
| lint | `npx oxlint --deny-warnings packages/dsh-session-notification` | RC=0 |
| 格式 | `npx oxfmt --check`（8 个改动文件） | RC=0 |
| 占位标记 | 6 个新增/改动源码与测试文件 | 0 命中 |
| 凭据 | 同上 | 0 命中 |
| RED | `task-back/impl-3.1-red.log` | 4 文件失败，含 dispatcher/events 的 module-not-found；新用例一条未绿 |

旧红归属核实：失败断言为 `getConfig()` 返回 4 键 vs `CONFIG_DEFAULTS` 8 键（缺 `quietHours` / `repeatIntervalMinutes` / `systemNotification` / `waitForBackground` / `waitForSubagents`），即任务 1.5 已提交的配置面与尚未迁移的客户端行为入口之间的差异，与本任务改动路径（host 播放/路由面）无交集。

### 判断检查

- **验收标准覆盖**：任务四条可观察完成项逐条命中——两同角色连接只收一份帧（`dispatcher.spec.ts:56`、`events.spec.ts:112`）、notify 不落仅播放连接（`dispatcher.spec.ts:69`、`events.spec.ts:126`）、断开按角色清理（`events.spec.ts:151`）、无角色连接不报错且不补发（`dispatcher.spec.ts:131`）。
- **设计一致性**：`PlaybackHub` 四方法签名与 design §PlaybackHub 一致；`register` 形参放宽为 `PlaybackSink`（`ReminderSink` + 可选 `close`）由 design §Error Handling「dispose 清空…SSE 连接」推出，属必要扩展而非替换；路由契约（`role` 白名单、`200 text/event-stream`、事件名 `play`/`notify`/`ping`、405/403/400）逐项对齐；`guardRoute` 为 handler 第一段（围栏先于头部与 URL 读取），403/400 走满键表 + 共享错误信封，405 裸响应 + `Allow` 与本包既有语音端点同形。
- **边界审计**：新增/改动 6 个文件全部落在 `PlaybackHub` + `Event route` 面；仅 `tests/client/behaviors/e2e-playback.spec.ts` 属 client 侧，改动为路由清单增长的必然同步（注册计数 1→2），未触生产客户端代码。依赖方向仍为 `routes → behaviors`，共享包未改，无新跨边界耦合。
- **安全性**：围栏（`guardRoute`）先于一切读取；非法/缺失 `role`、跨站标记、非 loopback 均就地拒绝且不留连接。
- **测试质量**：用例断言的是可观察行为（帧落点、`hasSink`、状态码与信封、心跳停表），非结构搭架；hub 与 route 双层各测一遍，写失败换链同时断言 `closes === 1`。

### 发现

1. **Suggestion · 响应 IO 的治理面**：SSE 的 `writeHead` / 逐帧 `write` 落在新增的 `src/host/behaviors/event-stream.ts`，该模块不在 design File Structure Plan 的文件表内，且 design §PlaybackHub 要求路由「使用…共享响应 IO」；`R-HOST-IO-HELPERS` 条款正文为「响应写必须经共享包助手…禁止 `res.writeHead`」，其机械判定面仅 `src/host/routes/**`。共享包当前只有一次性写出口（`dsh-plugin-shared/src/host/routes/http.ts` 的 `writeJson` / `writeEmpty` / `writeBytes`），无流式形态，故本任务内无合规落点。现状属「判定面内合规、条款实质偏离」，已披露且给出了正确修法；后续归口 6.1 或规则面（按 AGENTS.md 须单独成 spec）。
2. **Suggestion · 未注入 hub 的分支无覆盖**：`createEventsHandler()` 自建集线器的路径（`events.ts:71`）无任何用例，而当前装配 `host/index.ts` → `makeRoutes()` 无 deps 正走该分支：客户端能连上并收心跳，但帧永远到不了。属 fail-open 的静默半失效形态；6.1 应把 hub 改为必填，或在 6.1 前补覆盖默认分支的用例。
3. **Suggestion · 断开清理只测 `close`**：`res.on('error', detach)`（`events.ts:99`）无覆盖；两路径共用 `detach`，风险低但未证。
4. **FYI · 写抛错后响应不收尾**：`openEventStream.write` 抛错 → `stop()` 置 `closed` → 随后 `close()` 早退，不再 `out.end()`（`event-stream.ts:37-41,65-69`）。既有语音路由同样同步写，风险同类，非本任务特有。
5. **FYI · 6.1 需同步的装配面**：`host/index.ts` 模块 JSDoc 与 effect 标签仍写「语音路由」，实际已注册两条；本任务不改该文件是正确的（装配归 6.1），但 6.1 须一并更正。
6. **FYI · 边界外既有红**：`check:code` 命中 `shared/types/config.ts` 的 `R-CODE-SHARED-TYPES-CONFIG-FILE`，由任务 1.2 提交带入、本任务未触该路径，未在边界内修。
