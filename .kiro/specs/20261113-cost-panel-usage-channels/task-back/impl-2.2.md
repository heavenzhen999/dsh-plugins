STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: typecheck=2（3 个 error TS，仍为 registry.ts / harness-providers.ts / pricing-table.ts，无新增）; vitest=1（12 例失败 / 7 个文件，与 2.1 收口时持平、无新类别；amr-config.spec 41/41 全绿）
EVIDENCE: /tmp/red-2.2.log · /tmp/green-2.2.log · /tmp/tc-2.2.log · /tmp/test-2.2.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.2
- TASK_BRIEF: `tests/behaviors/amr-config.spec.ts` 覆盖需求 3 第 1–5 条：文件缺失 / 非 JSON / 空文件 / 无 `profiles` / 只有 dev / 多档含 prod（取 prod）/ 多档无 prod（不任选）/ `AMR_HOME` 覆盖 / 尾斜杠归一 / `controlKey` 空白；且用同一 env 两次调用、中途改盘证明「无缓存、运行期新建目录下一轮生效」；一律临时目录 + 注入 env 对象，不读写真实家目录、不依赖宿主 `AMR_HOME`，不新增依赖
- FILES_CHANGED: packages/dsh-cost-panel/tests/behaviors/amr-config.spec.ts（扩写 15→41 例）、.kiro/specs/20261113-cost-panel-usage-channels/task-back/impl-2.2.md（回执）
- REQUIREMENTS_CHECKED: 3.1, 3.2, 3.3, 3.4, 3.5, 5.4（3.6「不执行外部进程 / 不读浏览器 cookie」属实现面事实，由代码审查确认：本模块只 import `node:fs`/`node:os`/`node:path`）
- DESIGN_CHECKED: 270-319（AMR 配置读取：Responsibilities & Constraints、Dependencies、Service Interface、Implementation Notes）、542-551（Testing Strategy · 单元测试）
- RED_PHASE_OUTPUT: 先写用例、再跑（未改 src）：`npx vitest run --maxWorkers=1 tests/behaviors/amr-config.spec.ts` → RC=0，`Tests 41 passed (41)`（/tmp/red-2.2.log）。**无 RED 可取证**：2.1 已 APPROVED 的实现对本任务全部新断言均已满足，本轮因此无实现改动；本任务性质为测试补全/表征，不是行为变更。唯一 RED 侧的既有证据是 2.1 的 RED（模块不存在 → `Failed to load url`，见 impl-2.1.md）
- TESTS_RUN: `pnpm typecheck` → RC=2，`grep -c 'error TS'` = 3，按文件聚合 registry.ts 1 / harness-providers.ts 1 / pricing-table.ts 1（既定归属 4.1/4.2/4.4）；`npx vitest run --maxWorkers=1`（= `pnpm -C packages/dsh-cost-panel test` 同款脚本）→ RC=1，`Test Files 7 failed | 21 passed (28)`、`Tests 12 failed | 779 passed (791)`，失败面为 balance×3 / routes×3 / scheduler×2 / cache / config / pricing-table / client-settings 各 1，与 2.1 收口时同 12 例同 7 文件（通过数 753→779，增量 26 全在 amr-config.spec）；`amr-config.spec.ts` 41/41 绿；`oxfmt --check` 通过
- CONCERNS: ① 未改 `src/behaviors/amr-config.ts`（无缺陷暴露），对外契约与 2.1 一致：`{apiUrl, controlKey} | null`、异常归一 null、不抛错、不缓存、不写文件。② 评审建议 1 已消：原 `resolveAmrHome(undefined)` 直读 `process.env`，现唯一触碰 `process.env` 的用例改 `vi.stubEnv(AMR_HOME_ENV, …)` 注入并在 `afterEach` `unstubAllEnvs()` 撤销；其余一律显式 env 对象。③ 评审建议 2 已补：多档（dev/staging/local）无 prod → null 且不任选；`apiUrl` 只去尾斜杠（`/api/v1` 与 `/api/v1` + 尾斜杠两种形态断言中间斜杠不被误伤）；`controlKey` 为 `''` / `'   '` / `'\t\n  '` / 缺字段 → null。④ 任务原文「`pnpm -C packages/dsh-cost-panel test` 退出码 0」在既定基线下不可达（全量既有 12 例失败属 4.1/4.2/4.4 连带）；本任务可观察判据按「本 spec 全绿 + 无新增错误/失败类别」执行，与既定口径一致。⑤ 附带补的边界（均为既有行为、非新契约）：`config.json` 是目录、空文件、`profiles` 为数组/null/字符串、`prod` 为字符串/数组、`AMR_HOME` 尾斜杠与相对路径与 `~` 展开、删除文件后回 null、读取不改内容不新增文件
- EVIDENCE: 用例落 `packages/dsh-cost-panel/tests/behaviors/amr-config.spec.ts`（326 行）：正常解析 5 例（含 `apiUrl` 中间斜杠保留、`controlKey` trim）、不可用归一 22 例（含多档无 prod、`config.json` 为目录）、`AMR_HOME` 与默认家目录 8 例（含 `vi.stubEnv` 缺省 env 路径）、读取落点 1 例、不缓存 4 例（同 env 两次调用改内容 / 补 prod / 运行期新建目录 / 删文件）、只读 1 例；日志 /tmp/red-2.2.log（首跑 41 passed）、/tmp/green-2.2.log（格式化后复跑 41 passed）、/tmp/tc-2.2.log、/tmp/test-2.2.log

## 变更摘要

1. 扩写 `tests/behaviors/amr-config.spec.ts`：15 例 → 41 例，保留 2.1 骨架全部覆盖点。
2. 新增多档无 prod（不任选）、`apiUrl` 中间斜杠不误伤、`controlKey` 空白三组用例（评审建议 2）。
3. 消除宿主环境依赖：`process.env` 路径改用 `vi.stubEnv` + `unstubAllEnvs`，其余全走显式 env 对象（评审建议 1）。
4. 新增「运行期新建目录 / 改内容 / 删文件后下一次调用即生效」4 例，钉住「不缓存」（需求 3.5）。
5. 新增只读纪律用例：读取前后文件内容与目录项一致（不写文件）。
6. 未改 src（无缺陷暴露，契约不变），未新增依赖，未触碰 credentials.ts / index.ts / tasks.md，零 git 写操作。
