---
STATUS: APPROVED
TASK: 12.3
RC: 0
EVIDENCE: task-back/review-12.3.log
---

## 评审摘要

- 实现与票面一致：`src/behaviors/core/icons.ts`（design.md:212 指定路径）+ `tests/behaviors/icons.spec.ts`，无其它改动。
- 子进程全异步（`execFile` + 5s 超时 + `maxBuffer`），无 `execFileSync`；票面禁项未复制。
- 缓存语义正确：`Map<string, Promise<Buffer|null>>`，`extract` 四条失败路径全被 try/catch 吞成 `null`，表中不存 rejected promise；`load` 在 get/set 之间无 await，并发拿到同一 promise。
- 清理到位：临时目录 `finally` 删除（异常路径也走），`sips` 超时由 `execFile` 杀子进程。
- 平台围栏与不抛错契约成立：非 macOS 先回 `null`（不探测、不起子进程）；plutil / JSON / readdir / readFile / sips / detect 抛错一律 `null`。
- 机械证据（本次重跑，代码改动之后）：`pnpm -C packages/dsh-open-in-editor test` RC=0，26 文件 / 458 用例全过；`icons.spec.ts` 单文件 12/12（含 Finder.app 真实 plutil+sips 的 128×128 断言）通过。
- 非阻断发现 4 条：RED 属弱证据（import 失败，非行为断言失败）；无测试守护「子进程异步」这个禁项；注入面为生产代码承担测试缝；实现回执落在仓库根 `task-back/` 而非本目录。

## 证据明细

### 机械检查

| 检查 | 结果 | 落盘 |
| --- | --- | --- |
| 测试（重跑，代码晚于任何既有证据） | RC=0，26 文件 / 458 用例全过，失败 0 | `task-back/review-12.3.log` |
| 单文件 `icons.spec.ts`（verbose） | RC=0，12/12，含真实系统应用用例 28ms | /tmp/icons-spec.log |
| typecheck | RC=0（`tsc --noEmit`） | /tmp/r-12.3-tc.log |
| oxlint（含 `dsh(max-path-depth)`） | RC=0 | /tmp/r-12.3-lint.log |
| `scripts/check-repo.mjs`（含 `CLIENT_TABLE_DIRS`） | RC=0 | /tmp/r-12.3-repo.log |
| oxfmt --check（两新文件） | RC=0 | /tmp/r-12.3-fmt.log |
| TBD/TODO/FIXME/HACK/XXX | 0 处 | — |
| 硬编码密钥/凭据 | 0 处 | — |
| `execFileSync` / `spawnSync` | 0 处 | — |
| 边界 | 仅两新文件；`git diff` 空（无已跟踪文件改动），未触碰 `editors.ts` / client / routes | `git status --porcelain -uall` |
| 路径深度 | `packages/dsh-open-in-editor/src/behaviors/core/icons.ts` = 6 段，未超 | lint RC=0 |

既有证据新鲜度：`task-back/verify-full.md`（11-19 15:11）早于本次代码（11-20 17:41），不采信；已重跑并落 `review-12.3.log`。

### 逐条核对（票面 + 需求 1.4/1.5/1.6 + design 497–533）

1. **异步性**：`defaultRun`（icons.ts:84-99）用回调式 `execFile` 包 promise，带 `timeout: 5000`、`maxBuffer: 1MB`；executor 内的同步抛出会 reject 而非逃逸。无 `execFileSync`——`editors.ts:113` 的遗留形态未被复制。
2. **缓存语义**：`load`（237-244）先 `cache.get`、再 `extract`、再 `cache.set`，三步同步无 await，第二个并发调用必命中同一 promise（测试 206-209 断言两次 `load` 返回同一实例且 `sips` 只 1 次）。`extract`（226-236）恒 resolve：`platform !== 'darwin'` 直接 `null`，其余全部包在 try/catch；`extractFromBundle` 的 `finally` 内 `remove` 也自带 try/catch。故表中不存在 rejected promise，「失败缓存」即缓存 `null`（测试 212-218 断言第二次取用不再起 `sips`）。
3. **清理**：`extractFromBundle`（193-211）的 `finally` 必删临时目录，失败路径（`iconFile === null`、`sips` 抛错）同样走 `finally`；测试对成功与失败两条路径都断言 `removals` 长度 1。子进程随 promise settle 回收，超时由 `execFile` 终止。
4. **平台围栏**：平台判定是 `extract` 的第一句（227），早于 `detect()`；测试 175-181 断言 `detectCount === 0` 且无任何命令调用。
5. **不抛错契约**：`plutil` 非零退出/超时 → `declaredIconNameOf` 吞掉转 null（134-138）；JSON 解析失败与非字符串值 → null（139-148）；`readdir` / `readFile` / `mkdtemp` / `detect` 抛错 → 被 `extract` 的 catch（232-235）吞成 null；`sips` 抛错 → 返回 null（198-202）；非 PNG 内容 → `isPng` 拦下（204）。逐路径读代码后未见可逃逸到调用方的 throw。
6. **可测性接缝**：仅 `makeIconStore(runtime, internals?)` 一个可选参数（`platform` / `run` / `fs`），无新 util 文件、无环境变量开关、无配置项，模块内自带 `defaultFs` 适配。属「一个模块内的注入参数」，未越界；仅记录为 Suggestion（生产代码为测试承担了 3 个默认值分支与 4 方法 `IconFs` 面，用 `vi.mock` 也能达到同样隔离度）。
7. **RED 证据**：实现者自报 RED 为「找不到 `src/behaviors/core/icons.ts` 模块导致该文件失败、既有 446 用例通过」。这属 import 失败型 RED——测试确实在实现前写好并表达了具体行为断言（命令参数、`-Z 128`、缓存次数），但它只能证明「测试先于实现存在」，不能证明断言不是事后按实现调校的。判为**弱 RED、非阻断**（`RED phase: VERIFIED（弱）`）：本票最终有效性由 12 条行为断言 + 一条真实 plutil/sips 路径守住了，且失败缓存、并发共享、非 macOS、探测抛错等分支若实现缺失必红。
8. **边界**：`_Boundary: IconStore_` 内。`git diff` 为空，`git status` 只有两新文件 + 两份回执 md；`editors.ts`（12.2 票面）、`src/client/**`（12.5）、`src/routes/**`（12.4）均未动。名册的 `editorSpecOf` 只在读取 `macExecutable` 处使用，与 design:511「EditorCatalog — 图标源与 bundle 内可执行」的入向依赖一致，不构成隐藏耦合。
9. **design 一致性**：`IconStore` 契约为 `load(editorId): Promise<Buffer | null>`，与 design:517-522 逐字一致；文件落点 `src/behaviors/core/icons.ts` 与 design:212 指定一致；bundle 反查口径（`resolved` 去 `/<macExecutable>`）与 design:444「`resolved` 同时作为图标提取定位 bundle 的输入」一致，并经 `editors.ts:214-227`（命中 bundle 时 `resolved = <bundle>/<macExecutable>`）核对成立，finder/terminal 的 `open -a` 只在 `spawnCommandOf` 换命令、不改探测取值。
10. **测试质量**：12 条中 8 条是负向/边界路径，删掉实现的具体行为即红（例如去掉缓存在 191-201 必红、失败不缓存则 212-218 必红、补后缀逻辑写错则 132-138 必红）。真实用例用 `describe.runIf(darwin)`，本次实测执行并通过（28ms，实起 plutil+sips），非空转。

### 发现（按严重级别）

- **Suggestion**：无测试守护「子进程必须异步」这一票面硬约束——注入的 `run` 掩盖了真实执行形态，改回 `execFileSync` 测试仍全绿。可在 spec 中加一条静态断言（读源文断言不含 `execFileSync`），或由 12.4 的集成测试顺带守住。
- **Suggestion**：`finally` 中 `remove` 失败被静默吞掉（206-211），与 design「不留下临时文件」的后置条件存在理论落差；注释已说明取舍，接受现状即可，若后续要观测泄漏可留一行 debug 日志。
- **FYI**：实现回执落在仓库根 `task-back/impl-12.3.md`，规范位置是 `.kiro/specs/20261113-open-in-editor-decouple/task-back/`（`kiro-heaven-custom` §回执与落盘）。本评审件已同时写在规范位置与本根目录，父控制器按任一位置提交均可。
- **FYI**：实现者的 RED/GREEN 日志只在 `/tmp`（`/tmp/t-12.3-red.log` 等），未落 `task-back/`；本次评审已重跑并落 `task-back/review-12.3.log`，证据可复现。

## Review Verdict

- VERDICT: APPROVED
- TASK: 12.3
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-open-in-editor test` RC=0，26 文件 / 458 用例，失败 0，证据 `task-back/review-12.3.log`）
  - TBD/TODO grep: CLEAN
  - Secrets grep: CLEAN
  - Static checks: PASS（typecheck RC=0；oxlint RC=0 含 `dsh(max-path-depth)`；check-repo RC=0；oxfmt RC=0）
  - Boundary: WITHIN（仅 `icons.ts` + `icons.spec.ts`）
  - Boundary audit: CLEAN
  - RED phase: VERIFIED（弱：import 失败型，非行为断言失败）
- FINDINGS:
  1. 弱 RED（icons.spec.ts 在模块缺失时整文件失败），未阻断，见上「发现」。
  2. 无测试守护「子进程必须异步」，注入面掩盖了执行形态（Suggestion）。
  3. `finally` 中 `remove` 失败被吞，与「不留临时文件」后置条件有理论落差（Suggestion）。
  4. 回执与日志落点偏离规范目录（FYI，已由本评审件补齐）。
- REMEDIATION: 无（APPROVED）。上述两条 Suggestion 可在 12.4 的集成测试或后续票中顺带补，不阻塞本票。
- SUMMARY: 图标提取的异步、缓存、清理、平台围栏与不抛错契约逐条成立，测试与机械门禁全绿，改动待在 `IconStore` 边界内。
