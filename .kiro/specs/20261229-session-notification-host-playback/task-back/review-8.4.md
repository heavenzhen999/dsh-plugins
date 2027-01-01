---
STATUS: APPROVED
TASK: 8.4
RC: 0
EVIDENCE: task-back/review-8.4.log, task-back/review-8.4-remediation.log
---

## 审查依据

对照 `requirements.md` 需求 5.8、5.9、5.11，`design.md` 的 `SessionTitleLookup` 段（Responsibilities & Constraints、Contracts、Dependencies、Implementation Notes）、Data Models 的 NotificationTitle、Error Handling 的标题回落条目、Testing Strategy 的 session-title 条目与 File Structure Plan，审阅真实新增文件：

- `packages/dsh-session-notification/src/host/behaviors/session-title.ts`（67 行）
- `packages/dsh-session-notification/tests/host/behaviors/session-title.spec.ts`（235 行）

首轮审查针对原始两个未跟踪新增文件；10.1 全量门禁报出 `R-TEST-DEGRADE-COVERAGE` 漏登记后，按整改后的最新 diff 复评。整改只动三处：
- `docs/standards/05-测试与能力降级.md`：降级点登记表新增 `session-notification-session-title` 一行（+1 行）；
- `packages/dsh-session-notification/tests/host/behaviors/session-title.spec.ts`：在「sessionTitle 服务缺失、缺少 get 或快照缺失时返回 undefined」用例上方紧贴新增 `// degrade: session-notification-session-title`（+1 行注释，逻辑与用例标题未变）；
- `task-back/impl-8.4.md`：补写整改记录与复验结果（报告产物，属约定落盘）。
生产代码 `session-title.ts` 在整改前后零改动；`tasks.md` 未修改；无提交。

## 机械检查（评审者自行重跑）

首轮（review-8.4.log）：
- 单 spec：`vitest run tests/host/behaviors/session-title.spec.ts --maxWorkers=1` → RC=0，1 file / 17 tests passed。
- 包全量：`pnpm -C packages/dsh-session-notification test` → RC=0，25 files / 498 tests passed（当时；整改后为 548，见下）。
- 类型：`pnpm -C packages/dsh-session-notification typecheck` → RC=0。
- 静态检查：`oxlint --deny-warnings` 对两文件 → RC=0，0 warnings / 0 errors。
- 宿主门禁：`node scripts/check/r-host/index.mjs` → RC=0（check:host 通过，6 项）。
- 占位符（TBD/TODO/FIXME/HACK/XXX）：CLEAN；硬编码密钥/凭据模式：CLEAN。
- 边界：仅新增 `src/host/behaviors/session-title.ts` 与 `tests/host/behaviors/session-title.spec.ts`，与 `_Boundary: SessionTitleLookup_` 一致；未接入 `host/index.ts`、`system-notifier` 或客户端（属任务 9.x，不属越界）。
- RED 证据：`task-back/impl-8.4-red.log` 实测为模块缺失导致 `Cannot find module '../../../src/host/behaviors/session-title.ts'`、RC=1，属功能缺失 RED，非笔误。

整改复评（review-8.4-remediation.log）：
- `pnpm check:test` → RC=0，`check:test通过（扫描 5 项）`；整改前 `impl-8.4-remediation.log` 记录的同一命令报错正是 `session-title.ts:50` 未登记，与 `validate-full.log` 一致。
- 单 spec：`vitest run tests/host/behaviors/session-title.spec.ts --maxWorkers=1` → RC=0，1 file / 17 tests passed（该 spec 未被改动语义，仍 17 例）。
- 包全量：`pnpm -C packages/dsh-session-notification test` → RC=0，25 files / 548 tests passed（与实现者声明一致）。
- 类型：`pnpm -C packages/dsh-session-notification typecheck` → RC=0。
- 静态检查：`oxlint --deny-warnings` 对 `session-title.spec.ts` → RC=0，0 warnings / 0 errors。
- 格式与文档门禁：`pnpm fmt:check` → RC=0（1109 文件全部合规）；`pnpm check:docs` → RC=0（扫描 12 项通过）。

## 逐项核实

1. 仅在 `resolve(sessionId)` 调用时读取：`createSessionTitleLookup` 只闭包 `ctx`，无缓存字段、无订阅、无定时器；`resolve` 每次调用 `readRawTitle`。`sessions` 在每次调用时现取、`sessionTitle` 在会话读取通过后现取。测试「每次 resolve 都重新读取」用递增标题证明第二次拿到「标题 2」，改回缓存会失败。
2. 调用形状与 design 一致：先 `ctx.get('sessions')` 取服务、校验 `get` 为函数后以 `.call(sessions, sessionId)` 调 `get(sessionId)`；再 `ctx.get('sessionTitle').get` 以 `.call(sessionTitle, session)` 传入由 `sessions.get` 返回的会话对象，最后只读快照的 `title`。`.call` 保留了方法接收者，且测试断言 `titleInputs` 收到的是会话对象本身。未引入宿主类型依赖，与 `design.md` 的 `ctx.get('sessions').get?.(sessionId)` / `ctx.get('sessionTitle').get?.(session)` 结构投影一致。
3. 缺失/异常回落：`sessions` 缺失或缺 `get`、会话为 `undefined`/`null`、`sessionTitle` 缺失或缺 `get`、快照缺失或非对象、`title` 非字符串、任一步（含 `ctx.get` 抛错、`sessions.get` 抛错、`sessionTitle.get` 抛错、`title` getter 抛错）均由单一 `try/catch` 捕获并返回 `undefined`；`normalizeNotificationTitle` 对非字符串与空串返回 `undefined`。无异常路径可外抛。
4. 规范化精确覆盖：`CONTROL_AND_BIDI = /[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/gu` 精确覆盖 C0/C1 与双向嵌入/覆盖/隔离控制符并替换为空格；随后 `\s+` 折叠为单个 U+0020、`trim()` 去首尾空白、空结果返回 `undefined`。`Array.from` 按 Unicode 码点计数，超过 120 截为前 119 码点加 `…`（U+2026）；120 不截断、121 截断、119 不截断、emoji 代理对不拆分（118 个 a + 1 个 emoji + 省略号 = 120 码点），无孤立代理项。全局正则在 `String.replace` 中会重置 `lastIndex`，模块级复用无状态污染。正则匹配 `\s` 比枚举的控制符更宽（含 NBSP、U+2028、U+3000 等空白），属「连续空白折叠」的合理覆盖，不与 design 冲突。
5. 不缓存/不订阅/不等待生成/不写标题/不读消息正文或凭据：文件内无状态存储、无事件订阅、无 await；只调用 `ctx.get` 两次（`sessions`、`sessionTitle`）并只访问快照 `title` 属性；无日志输出、无写入。测试「只访问 sessions 与 sessionTitle」断言请求集与次数，「不修改宿主标题快照与标题存储」断言原快照未被改写。
6. 导出契约：`SessionTitleLookupContext`、`SessionTitleLookup`、`MAX_NOTIFICATION_TITLE_CHARS = 120`、`normalizeNotificationTitle`、`createSessionTitleLookup` 五个导出与 design Contracts 代码块逐项一致，无多余导出。
7. 测试证明力：17 例覆盖任务要求的全部可观察点（正常读取、最新标题/每次现取、缺失与异常回落、控制字符/换行/连续空白折叠、120/121/119 截断、空标题、emoji 代理对不拆分、先折叠后判长、快照不被修改、只访问两服务）。若移除或破坏实现（缓存、改调用参数、放宽正则、按 UTF-16 长度截断、吞掉空值判断），对应用例会失败。文件头 JSDoc 风格与既有 `signal-source.ts` 一致。
8. 降级登记补漏：
   - 登记行：`| \`session-notification-session-title\` | \`ctx-get\` | \`packages/dsh-session-notification/src/host/behaviors/session-title.ts:50\` | \`packages/dsh-session-notification/tests/host/behaviors/session-title.spec.ts\` |`，位于登记表末尾、`session-notification-sessions` 之后；键前缀 `session-notification` 为包短名、`session-title` 为 `sessionTitle` 的 kebab 形态；来源 `ctx-get` 与读取形态 `ctx.get?.('sessionTitle')` 一致；代码位置 `session-title.ts:50` 正是 `const sessionTitle = asRecord(ctx.get?.('sessionTitle'))` 所在行；spec 路径存在。
   - 标记位置：`// degrade: session-notification-session-title` 紧贴用例 `it('sessionTitle 服务缺失、缺少 get 或快照缺失时返回 undefined', …)` 之上（两者之间无其他语句），该用例以 `undefined`、`{}`、`{ get: () => undefined }`、`{ get: () => null }` 四种 `sessionTitle` 缺失/无效形态构造上下文并断言 `resolve('session-1')` 为 `undefined`——覆盖服务缺失并断言降级取值（若读取抛错或返回非空值，断言会失败）；标记未进用例标题，未改测试语义。
   - 未越界：整改未触碰生产逻辑、其它条款、`tasks.md`、客户端/host 接线与测试用例内容，仅登记行 + 标记注释 + 报告记录。
   - FYI（非阻塞）：`session-title.ts:44` 另有 `ctx.get?.('sessions')` 读取口，能力键 `session-notification-sessions` 已由既有登记行覆盖、`pnpm check:test` 能力粒度判定通过；登记表「代码位置逐处列出」若按字面收紧可把该位置补进既有行，与仓内其它既有行现状一致，不影响本条通过。

## 发现

无 Critical / Important / Suggestion 级阻塞发现。

## 结论

实现真实、完整、在任务 8.4 边界内，与 requirements 5.8/5.9/5.11 和 design 的 SessionTitleLookup 契约一致，测试具备证明力；整改补登记了 `R-TEST-DEGRADE-COVERAGE` 漏项，登记行格式/路径/键正确、标记紧贴断言 `undefined` 的缺失用例、未改生产逻辑与测试语义、未越界；独立复跑 `pnpm check:test`、相关测试、typecheck、oxlint、fmt:check、check:docs 全部 RC=0。APPROVED。
