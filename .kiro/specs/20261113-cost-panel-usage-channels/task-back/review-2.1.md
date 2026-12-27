# Review · 任务 2.1（只读 AMR 配置读取）

## Review Verdict
- VERDICT: APPROVED
- TASK: 2.1
- MECHANICAL_RESULTS:
  - Tests: PASS（判据「无新增错误与失败类别」）—— `npx vitest run --maxWorkers=1` RC=1；Test Files 7 failed / 21 passed (28)，Tests 12 failed / 753 passed (765)，失败文件仍是 routes/index.spec.ts(3)、balance/balance.spec.ts(3)、scheduler.spec.ts(2)、cache.spec.ts(1)、config.spec.ts(1)、pricing-table.spec.ts(1)、client/settings/settings.spec.tsx(1)，与既定 12 例同类同量；`tests/behaviors/amr-config.spec.ts (15 tests)` 全绿且 7 个失败文件中不含本任务文件。
  - Tests(typecheck): PASS —— `pnpm typecheck` RC=2，`error TS` 恰 3 条、按文件聚为 registry.ts / harness-providers.ts / pricing-table.ts（既定 4.1 / 4.2 / 4.4），`amr-config.ts` 零错误。
  - TBD/TODO grep: CLEAN（两个新增文件 0 命中）
  - Secrets grep: CLEAN（无真实凭据；仅测试夹具假值 `amr-ctl-SECRET-must-not-leak`；无 `console.*`、无 fs 写）
  - Static checks: PASS（包内无 lint 脚本，按 diff 定向抽查：`node:fs`/`node:os`/`node:path` 均为值导入并实际使用，无类型导入当值、无未解析全局、无运行时敏感新依赖）
  - Boundary: WITHIN（本任务只新增 `packages/dsh-cost-panel/src/behaviors/amr-config.ts` 与 `tests/behaviors/amr-config.spec.ts`；工作区其余改动属已 APPROVED 的 1.1 / 1.2 未提交产物；`credentials.ts`、`src/index.ts` 与其他既有 source 零改动，`package.json` / `pnpm-lock.yaml` 零改动）
  - Boundary audit: CLEAN（`src/` 内暂无任何模块 import `amr-config`，装配留给 4.2；文件落在 host 面 `behaviors/`，不进 `client/`；未向 client 侧或 shared 侧扩散 IO）
  - RED phase: VERIFIED（`/tmp/red-2.1.log`：`Test Files 1 failed (1)` / `Tests no tests` / `Cannot find module '../../src/behaviors/amr-config.ts'`；实现后同文件 15 例全绿）

- 需求逐条核验（证据均在 `src/behaviors/amr-config.ts`）：
  - 3.1 `readAmrProfile` 只从 `profiles.prod` 取 `apiUrl` 与 `controlKey`，其余字段不读取（`:126-135`）；返回对象只有这两个键。
  - 3.2 文件缺失 → `readTextFile` 吞掉异常返回 `undefined` → `null`（`:83-89, :122-123`）；非 JSON → `parseJson` 返回 `undefined`（`:91-98`）；缺 `profiles` / 无 `prod` → `fieldOf` 逐层返回 `undefined` → `null`（`:108-111, :126-130`）。
  - 3.3 多档但无 `prod`：`fieldOf(profiles, 'prod')` 只认 `'prod'` 字面键（`:37, :126`），无「取第一条」分支；`只有 dev 档案` 用例断言 `null`，任选首档的实现会在该用例失败。
  - 3.4 `resolveAmrHome`：非空 `$AMR_HOME` 优先，空白视为未设置回落 `join(homedir(), '.amr')`（`:72-76`）；`AMR_HOME 非空时优先` 用例覆盖。
  - 3.6 只用 `node:fs` / `node:os` / `node:path`（`:19-21`）；全模块无 `child_process`、无 cookie / 浏览器存储访问、无网络。
  - 5.4 无持久化：全文件无 `writeFile*`/`createWriteStream`/`appendFile`，无模块级可变缓存变量；每次调用现读磁盘（`:119-140`），`同目录改文件后重读` 用例证明不缓存；返回值只在 host 侧内部传递，不进任何序列化到前端的面。
  - 字段白名单与归一：`nonEmptyString` 要求 `typeof === 'string'` 且 trim 后非空（`:101-105`），非字符串 / 空白 / 缺字段一律 `null`（`it.each` 六例）；`prod` 为 `null`、数组等非对象一律视为缺键（`:109`）。
  - 尾斜杠：`apiUrl.replace(/\/+$/, '')`（`:132`）只锚定结尾，路径中间斜杠不受影响；若去斜杠后为空串则归一为 `null`（`:133`，对齐 design:311 后置条件）。注意 `apiUrl` 先 trim 再归一（`:101-104`）。
  - 密钥不外泄：`catch { return null }`（`:136-139`）不构造、不返回、不上抛异常对象；读失败与解析失败的独立容错同样只返回 `undefined`，因此 `controlKey` 不可能出现在任何错误消息/错误对象里；全文件无日志调用。
  - 测试纪律：一律 `mkdtempSync` 临时目录 + 注入 `{AMR_HOME}`，`afterEach` 清理，无需读真实家目录（唯一例外见 Suggestion 1）。

- FINDINGS:
  1. Suggestion（交 2.2 落实）：`tests/behaviors/amr-config.spec.ts:145` 用 `resolveAmrHome(undefined)` 断言默认目录，但 `undefined` 会落到宿主 `process.env`；若开发机或 CI 已导出 `AMR_HOME`，该断言失败（本机未导出，故本次全绿）。建议改为注入式断言（如显式传 `{}`/`{AMR_HOME:''}` 再断言 `homedir()/.amr`），与「临时目录 + 注入 env」纪律一致。
  2. Suggestion（交 2.2 落实）：design:317 校验清单含「多档无 prod」，当前骨架只有单档 `只有 dev`（虽能反证「任选」），缺 `profiles: {dev, staging}` 的显式用例；同时建议补「路径中间斜杠不被误伤」（如 `https://h/api/v1/` → `https://h/api/v1`）与「`controlKey` 空白单独断言」（实现者 CONCERNS ⑥ 已自认）。这三条属 2.2 的既定测试面，不阻塞 2.1。
  3. FYI：`AMR_HOME` 的空值归一（空白视为未设置）与 `~/` 前缀展开（`:56-61`）属 design 未写明但对齐包内 `harness-providers.ts` 既有口径的额外行为，不改变字面路径语义，不构成越界。
  4. FYI：带 BOM 的 `config.json` 会被判为「不可用」（`JSON.parse` 不接受 BOM）；design 未要求容忍，登记为已知风险供 7.1 文档口径参考。
  5. FYI：RED 证据为模块缺失型（编译级 RED），对新建模块属常规形态；断言级 RED 不存在，不影响验收。

- REMEDIATION: 无需整改（APPROVED）。FINDINGS 1–2 并入 2.2 的测试补齐，不回溯本任务。

- SUMMARY: `amr-config` 严格只读 `profiles.prod` 两字段、六类畸形一律 `null` 且不抛错、无缓存无写盘无密钥入错，边界与依赖清单零漂移，typecheck 与测试只留下既定 3 条 TS 错误与 12 例既定失败。
