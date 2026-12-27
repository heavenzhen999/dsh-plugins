---
STATUS: APPROVED
TASK: 2.2
RC: vitest=1（12 例既定失败 / 7 文件，与本批次基线同集合同数量；amr-config.spec 41/41 绿）; typecheck=2（3 个 error TS，仍为 registry.ts / harness-providers.ts / pricing-table.ts）
EVIDENCE: /tmp/rv-test-2.2.log · /tmp/rv-tc-2.2.log
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.2 读取模块的单元测试（`_Boundary: AMR 配置读取_`，_Requirements: 3.2, 3.3, 3.4, 3.5_）

- MECHANICAL_RESULTS:
  - Tests: PASS（无新增失败类别）— `npx vitest run --maxWorkers=1` → RC=1，`Test Files 7 failed | 21 passed (28)`、`Tests 12 failed | 779 passed (791)`；失败集合按文件聚合 = balance 3 / routes 3 / scheduler 2 / cache 1 / config 1 / pricing-table 1 / settings 1，与控制器给定的既定 12 例逐文件同量同集合；本任务产物 `amr-config.spec.ts` 41/41 全绿（/tmp/rv-test-2.2.log:199）。任务原文的「退出码 0」在既定基线下不可达，已由控制器裁决（批次级提交），本次判据为「无新增错误与失败类别」。
  - TBD/TODO grep: CLEAN（`amr-config.spec.ts`、`amr-config.ts` 中 TBD/TODO/FIXME/HACK/XXX 零命中）
  - Secrets grep: CLEAN（唯一密钥样式字符串是 fixture 用的 `amr-ctl-SECRET-must-not-leak`，属反例样本；无真实凭据）
  - Static checks: PASS — `npx oxlint --config .oxlintrc.json` 对两个文件 `Found 0 warnings and 0 errors`（含 `dsh/no-plan-coordinate`）；并另行 grep 确认测试标题与注释无裸「§+数字」引用。`pnpm typecheck` → RC=2，`error TS` 按文件仍是 registry.ts / harness-providers.ts / pricing-table.ts 各 1，无新增文件、无新增类别。
  - Boundary: WITHIN — 本任务产物仅 `packages/dsh-cost-panel/tests/behaviors/amr-config.spec.ts`（mtime 11:26）与本回执。`git status` 中其余 10 个改动文件的 mtime 均 ≤11:10（属 1.1/1.2/2.1 遗留面），`src/behaviors/amr-config.ts` mtime 11:18:30 早于 `impl-2.1.md`(11:19:49)，证明 2.2 未改实现、未越界。`tasks.md` 只勾了 1.1 / 1.2 / 2.1，2.2 未被自我勾选。
  - Boundary audit: CLEAN — 测试对本模块只做行为面断言；无跨边界协作注入，未把适配器/凭据链职责拉进本模块。`package.json` 与 `pnpm-lock.yaml` 均未变（`git status --porcelain` 无输出），无新增依赖（亦满足需求 7.2 的本任务部分）。
  - RED phase: N/A（控制器已预裁）— 实现者如实记录「2.1 已 APPROVED、无实现改动，故无 RED 可取证」，并指向 2.1 的模块缺失型 RED。

- FINDINGS:
  1. 逐条覆盖已核实（不是只列标题），全部为具体断言：文件缺失（spec:137 `toBeNull`）、非 JSON（spec:141-145 `not.toThrow` + `toBeNull`，fixture 内嵌密钥明文以证不外泄）、缺 `profiles`（spec:151-161，含 profiles 为数组/null/字符串三个变体）、只有 dev（spec:163）、多档含 prod（spec:90 断言取 `prod` 而非第一条）、多档无 prod（spec:169 断言 `null` 且不任选 dev/staging/local）、`AMR_HOME` 覆盖（spec:212-215、249-253）、尾斜杠归一（spec:103 多斜杠、spec:109 断言「中间斜杠与路径段原样保留」以防误伤、spec:218 目录尾斜杠）、`controlKey` 空白（spec:121 trim + 内部空白保留，spec:186-187 `''` / `'   '` / `'\t\n  '` / 缺字段 → `null`）。正例一律 `toEqual({apiUrl, controlKey})`，多字段即失败，证明「只取两字段」。
  2. 需求 3 第 5 条（运行期更新后下一轮重新读取、无缓存）有独立 describe 与 4 个真断言用例（spec:260-309）：同一 env 对象两次调用之间改写文件读到新值、先 dev 后补 prod 即生效、运行期新建配置目录下一轮生效、删文件回 `null`。
  3. 无宿主依赖：除 spec:231-239 一例用 `vi.stubEnv(AMR_HOME_ENV, …)` 且 `afterEach` 调 `vi.unstubAllEnvs()` 外，所有读取都走显式注入的 env 对象 + `mkdtempSync(tmpdir())` 临时目录；`homedir()` 仅用于计算期望路径字面量与 `~` 展开，无任何真实家目录 IO（无 `~/.amr` 的读或写）；`afterEach` 统一 `rmSync` 清理，不留残渣。
  4. 判断检查 11（测试是否有鉴别力）：断言与实现分支一一对应——`apiUrl: '///'` → `null` 只在 `normalizedApiUrl.length === 0` 守卫存在时成立；`prod` 键查找、trim、无缓存各自被上述用例钉住；配合 2.1 的「模块不存在即 `Failed to load url`」RED，排除空壳测试。
  5. Suggestion（非阻塞）：spec:249-253「缺文件时不回落默认家目录」的鉴别力依赖宿主 `~/.amr/config.json` 恰好无效。若日后要加强，可用 `vi.mock('node:os')` 把 `homedir()` 指向临时目录，再构造「默认家目录有合法配置、`AMR_HOME` 目录亦有另一套」的双配置场景断言取 `AMR_HOME` 那份。当前写法受「不读写真实家目录」约束，属可接受的折中。
  6. FYI：需求 3.2 的「且不发起任何网络请求」在本 spec 无直接断言；模块只 import `node:fs`/`node:os`/`node:path`（已核），该可观察面由 design 的 credential-chain 集成测试（AMR 缺失 → `source: 'none'`）承担，不属 2.2 判据。同理需求 3.6 亦为实现面事实，已由源码 import 面确认。

- REMEDIATION: 无（APPROVED；以上 5 为可选加固，6 为备案）

- SUMMARY: 2.2 以临时目录 + 注入 env 的 41 例覆盖任务清单与需求 3 第 2–5 条全部条款（含多档无 prod、中间斜杠不误伤、controlKey 空白、无缓存四态），未改实现、未新增依赖、无新增 TS 错误与失败类别，予以通过。
