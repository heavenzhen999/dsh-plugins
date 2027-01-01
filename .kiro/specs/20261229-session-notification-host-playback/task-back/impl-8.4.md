---
STATUS: READY_FOR_REVIEW
TASK: 8.4
RC: 0
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.4.log, .kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.4-remediation.log
---

# 任务 8.4 实现报告：读取并规范化会话标题

## 变更摘要

- `packages/dsh-session-notification/src/host/behaviors/session-title.ts`（新增）：
  - 导出 `SessionTitleLookupContext`、`SessionTitleLookup`、`MAX_NOTIFICATION_TITLE_CHARS = 120`、`normalizeNotificationTitle(value)` 与 `createSessionTitleLookup(ctx)`，契约与 design.md 一致。
  - `resolve(sessionId)` 仅在调用时读取：`ctx.get('sessions')` 取活会话 `get(sessionId)`，再 `ctx.get('sessionTitle')` 用该会话对象调用 `get(session)` 取最新快照的 `title`；不缓存、不订阅、不等待标题生成、不写标题，只访问这两个服务名。
  - `sessions` / `sessionTitle` 缺失、方法缺失、会话不存在或为非活跃返回值、快照缺失、`title` 非字符串、任一步读取抛错（含属性 getter 抛错）一律返回 `undefined`，绝不外抛。
  - 规范化纯函数：C0/C1 控制字符（U+0000–U+001F、U+007F–U+009F）与双向嵌入/覆盖控制符（U+202A–U+202E、U+2066–U+2069）替换为空格；连续空白折叠为单个 U+0020；去首尾空白；空结果返回 `undefined`；按 Unicode 码点计数，超过 120 码点截为前 119 码点加 `…`，不拆分 emoji 代理对；不修改宿主标题快照或存储。
- `packages/dsh-session-notification/tests/host/behaviors/session-title.spec.ts`（新增）：17 例，覆盖普通标题与首尾空白、C0/C1 与双向控制符、换行制表等空白折叠、非字符串/空白/仅控制字符回落、120 与 121 码点边界、119 码点边界、emoji 代理对不拆分、先折叠后判长、正常读取与最新快照每次现取、宿主快照不被修改、缺失服务/缺 `get`/非活跃会话/快照缺失/标题非字符串、服务查找与会话与标题与属性 getter 抛错回落、仅访问两个服务名且不读消息正文/配置/凭据。
- 未修改 shared、signal-source、reminder-engine、host/index、system-notifier、dispatcher、客户端、`tasks.md`；未提交，未创建无关文件。

## 证据明细

### 1. TDD（标准 RED → GREEN）

RED 日志：`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.4-red.log`
- 先写 `session-title.spec.ts` 后运行 `pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/session-title.spec.ts --maxWorkers=1` → `RC=1`，`Test Files 1 failed (1)`，失败原因：`Cannot find module '../../../src/host/behaviors/session-title.ts'`，属功能缺失而非笔误。
- 随后新增 `src/host/behaviors/session-title.ts`，同一命令转绿：`Test Files 1 passed (1)`、`Tests 17 passed (17)`。

### 2. 验证结果（`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.4.log`）

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-session-notification exec vitest run tests/host/behaviors/session-title.spec.ts --maxWorkers=1` | 0 | `Test Files 1 passed (1)`、`Tests 17 passed (17)` |
| `pnpm -C packages/dsh-session-notification test` | 0 | `Test Files 25 passed (25)`、`Tests 498 passed (498)` |
| `pnpm -C packages/dsh-session-notification typecheck` | 0 | 无错误输出 |
| `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-session-notification/src/host/behaviors/session-title.ts packages/dsh-session-notification/tests/host/behaviors/session-title.spec.ts` | 0 | `Found 0 warnings and 0 errors.`（2 files, 140 rules） |

### 3. 需求 → 实现 → 用例

| 需求 | 实现位 | 用例 |
| --- | --- | --- |
| 5.8 系统通知显示会话标题；投递时读取最新标题 | `session-title.ts` `createSessionTitleLookup` / `readRawTitle` | 「读取活会话最新标题快照并返回规范化结果」「每次 resolve 都重新读取，缓存与订阅均不存在」 |
| 5.9 无标题仍提醒并回落固定文案 | `resolve` 缺失/异常/空值回落 `undefined`；`normalizeNotificationTitle` 空结果返回 `undefined` | 「sessions 服务缺失或缺少 get 时返回 undefined，且不访问标题服务」「会话不活跃或不存在时返回 undefined，且不访问标题服务」「sessionTitle 服务缺失、缺少 get 或快照缺失时返回 undefined」「标题非字符串或规范化为空时返回 undefined」「服务查找、会话读取、标题读取任意一步抛错都回落为 undefined」「非字符串、空白与仅控制字符的输入返回 undefined」 |
| 5.11 通知只含会话标题与提醒类型，不含消息正文/凭据 | 仅访问 `sessions` / `sessionTitle` 两个服务名，只读快照 `title`；控制字符与双向控制符规范化 | 「把 C0 与 C1 控制字符替换为空格并折叠连续空白」「把双向嵌入与覆盖控制符替换为空格并折叠」「只访问 sessions 与 sessionTitle，不读取消息正文、配置或凭据」「不修改宿主标题快照与标题存储」 |

### 4. 边界遵守

- 仅新增 `src/host/behaviors/session-title.ts` 与 `tests/host/behaviors/session-title.spec.ts` 两个文件；未触碰 shared、signal-source、reminder-engine、host/index、system-notifier、dispatcher、客户端或 `tasks.md`。
- 无临时 feature flag；无提交；`git status --short` 仅显示上述两个未跟踪文件（报告与日志位于 task-back）。
- 需求编号按 design.md 的 5.8 / 5.9 / 5.11 对应 requirements.md 第 8、9、11 条标题要求。

## CONCERNS

- 无。

## 整改记录（门禁登记补漏）

### 整改原因

任务 10.1 全量 `pnpm check:all` 在 `task-back/validate-full.log` 报：

`packages/dsh-session-notification/src/host/behaviors/session-title.ts:50 R-TEST-DEGRADE-COVERAGE: 服务读取口 ctx.get('sessionTitle') 未登记（能力键 session-notification-session-title）`

### 整改内容（仅两处，未改生产逻辑）

- `docs/standards/05-测试与能力降级.md`「降级点登记」表：在 `session-notification-sessions` 之后新增一行
  `| \`session-notification-session-title\` | \`ctx-get\` | \`packages/dsh-session-notification/src/host/behaviors/session-title.ts:50\` | \`packages/dsh-session-notification/tests/host/behaviors/session-title.spec.ts\` |`。
- `packages/dsh-session-notification/tests/host/behaviors/session-title.spec.ts`：在用例「sessionTitle 服务缺失、缺少 get 或快照缺失时返回 undefined」上方紧贴添加 `// degrade: session-notification-session-title`。该用例构造 `sessionTitle` 服务为 `undefined` 等缺失形态，断言 `resolve` 返回 `undefined`；标记未放进 `it` 标题。
- 未修改生产逻辑、其它 `docs/standards` 条款、`tasks.md` 或客户端/host 接线；未提交。

### 整改验证（`.kiro/specs/20261229-session-notification-host-playback/task-back/impl-8.4-remediation.log`）

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm check:test`（整改前复现） | 1 | `session-title.ts:50 R-TEST-DEGRADE-COVERAGE: 服务读取口 ctx.get('sessionTitle') 未登记（能力键 session-notification-session-title）` |
| `pnpm check:test`（整改后） | 0 | 通过 |
| `pnpm -C packages/dsh-session-notification test -- --maxWorkers=1` | 0 | `Test Files 25 passed (25)`、`Tests 548 passed (548)` |
| `pnpm -C packages/dsh-session-notification typecheck` | 0 | 无错误输出 |
| `pnpm fmt:check` | 0 | 通过 |
| `pnpm check:docs` | 0 | 通过 |

