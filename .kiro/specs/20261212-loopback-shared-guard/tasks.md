# 实现计划

- [x] 1. 执行期前置：依赖、证据目录与基线读数
  - `pnpm install --frozen-lockfile` 回 RC=0；`mkdir -p .kiro/specs/20261212-loopback-shared-guard/task-back`
  - 基线：`pnpm check:all` 落盘 `/tmp/baseline-gate.log`，记 RC 与失败清单
  - 可观察完成：三条命令各回 RC=0；基线 RC 与失败清单写入 `task-back/verify-loopback.md` 首段

- [x] 2. 判据认共享助手形态（`scripts/oxlint-plugin-dsh/index.mjs`）
  - `TRUST_FENCE_HELPERS` 增 `guardRoute`；`BODY_READ_CALLEES` 增 `readObjectBody`
  - 规则 JSDoc 与 `meta.docs.description` 写明共享助手形态（把「两个名字」的现状改掉）
  - `notFirst` 报错文案去掉写死的 `isTrustedRequest` 标签，改为不带名字的「信任围栏」；`messageId` 与其余字面不动
  - 判别力（一次注入、两次实跑）：把 `packages/dsh-open-in-editor/src/routes/open-editor.ts` 第 44 行 `const body = await readObjectBody(req)` 移到第 41 行 `guardRoute(...)` 之前 → `./node_modules/.bin/oxlint --config .oxlintrc.json --format=unix packages/dsh-open-in-editor/src/routes/open-editor.ts` 报 `R-1-HS-ROUTE-3` 且文案点名 `readObjectBody`；`git checkout --` 撤销后同一命令零命中、RC=0
  - 差异核对 5.1：`git diff dc152c3c -- scripts/oxlint-plugin-dsh/index.mjs` 的 hunk 逐条列出，只落在三处（名字集合成员、规则说明、报错文案围栏标签），无判定顺序 / 判定面 / `messageId` 变更
  - 差异核对 5.3：`git status --porcelain` 与 `git diff dc152c3c --name-only` 均不含 `packages/**`
  - 存量：全仓 `pnpm lint` RC=0、`dsh(loopback-first)` 零命中
  - 可观察完成：两次实跑的 unix 输出与 RC（含撤销后）落 `task-back/verify-loopback.md`；全仓 `pnpm lint` RC=0；两条差异核对结果逐条写在证据里
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 4.1, 5.1, 5.3_

- [x] 3. 条款与报错文案对齐（`docs/standards/1-host-路由与端面.md`）
  - 条款正文：围栏写法加 `guardRoute`，保留 `isTrustedRequest` / `isLoopbackRequest`
  - 判定方式：保留首句「机械判定。」（`R-1-CM-RS-5`）、保留 `readJsonBody` / `readObjectBody` 两个调用名与 `req.headers` / `req.body` 两种成员读取形态，其后逐个列出 5 个名字（3 围栏 + 2 读体）与两个集合成员对应
  - 负例复验：引用任务 2 的同一份实测（含「报出」与「撤销后零命中」两条），不重跑；引用改后的报错文案
  - 差异核对 5.2：`git diff dc152c3c --name-only` 只含 `scripts/oxlint-plugin-dsh/index.mjs`、`docs/standards/1-host-路由与端面.md` 与 `.kiro/specs/20261212-loopback-shared-guard/**`，结果逐条列出
  - 文档门：`node scripts/check-standards.mjs` RC=0
  - 可观察完成：新旧名字逐个对应、两种成员读取形态仍在、负例复验引用的输出与任务 2 落盘逐字一致、两条命令 RC=0
  - _Requirements: 3.1, 3.2, 3.3, 5.2_

- [x] 4. 收尾：特性级校验
- [x] 4.1 全量套件与覆盖矩阵
  - 跑一次 `pnpm check:all`，输出落盘为验证证据：首行给 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID（1.1–5.3）的实现位与验证位，列出未满足项；按 design 口径判读需求 5.1
  - 跨任务一致性核对：条款文本、规则实现、负例复验引用三处表述无矛盾；设计端到端对齐
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 3.1, 3.2, 3.3, 4.1, 5.1, 5.2, 5.3_
- [x] 4.2 完成断言
  - 用例：`FEATURE_GO`；新鲜证据：证据产生之后代码无改动，有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、判别力两次实跑、需求覆盖矩阵、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘；`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件
- [x] 4.3 证据落盘与复核
  - 证据文件首行 `RC` 与失败清单、末行退出码；确认 4.1、4.2 与任务 2、3 读同一批落盘证据
  - 可观察完成：证据路径写回 `tasks.md` 末尾，且按该路径复跑得到相同退出码

## 证据

- 判别力与差异核对：`task-back/verify-loopback.md`
- 特性级校验：`task-back/validate-full.md`
