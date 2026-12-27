STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: typecheck=2（3 个 error TS，仍为 registry.ts / harness-providers.ts / pricing-table.ts，无新增）; vitest=1（12 例失败 / 7 个文件，与开工前 12 例持平、无新类别；amr-config.spec 15/15 全绿）
EVIDENCE: /tmp/red-2.1.log · /tmp/green-2.1.log · /tmp/tc-2.1.log · /tmp/test-2.1.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.1
- TASK_BRIEF: `readAmrProfile(env)` 只读 `{AMR_HOME 或 ~/.amr}/config.json`，仅取 `profiles.prod.apiUrl`（去尾斜杠）与 `profiles.prod.controlKey`（trim），其余字段忽略；文件缺失 / 非 JSON / 缺 `profiles` / 无 `prod` / 多档无 `prod` / 字段为空或非字符串一律返回 `null` 且不抛错；`AMR_HOME` 覆盖默认家目录；不缓存、不写文件、`controlKey` 不进任何错误对象；`resolveAmrHome` 暴露同一目录解析
- FILES_CHANGED: packages/dsh-cost-panel/src/behaviors/amr-config.ts（新建）、packages/dsh-cost-panel/tests/behaviors/amr-config.spec.ts（新建）、.kiro/specs/20261113-cost-panel-usage-channels/task-back/impl-2.1.md（回执）
- REQUIREMENTS_CHECKED: 3.1, 3.2, 3.3, 3.4, 3.6, 5.4
- DESIGN_CHECKED: 146-152（New Files，`src/behaviors/amr-config.ts` 一条）、270-319（AMR 配置读取：Responsibilities & Constraints、Dependencies、Service Interface、Implementation Notes）
- RED_PHASE_OUTPUT: 先写测试后写实现，`npx vitest run --maxWorkers=1 tests/behaviors/amr-config.spec.ts` → RC=1，`Test Files 1 failed (1)` / `Tests no tests`，`Failed to load url ../../src/behaviors/amr-config.ts`（模块尚不存在，/tmp/red-2.1.log）；实现后同命令 → RC=0，`Tests 15 passed (15)`（/tmp/green-2.1.log）
- TESTS_RUN: `pnpm typecheck` → RC=2，`grep -c 'error TS'` = 3，按文件聚合为 registry.ts 1 / harness-providers.ts 1 / pricing-table.ts 1（全部既定归属 4.1/4.2/4.4，amr-config 零错误）；`npx vitest run --maxWorkers=1` → RC=1，`Test Files 7 failed | 21 passed (28)`、`Tests 12 failed | 753 passed (765)`，失败文件仍为 routes/index.spec.ts、balance/balance.spec.ts、client/settings/settings.spec.tsx 等既有类别；`amr-config.spec.ts` 15 例全绿且为唯一新增文件
- CONCERNS: ① 与 design 一致地把 `controlKey` 做了 trim（design 299 行注释「已 trim」），`apiUrl` 先 trim 再 `replace(/\/+$/, '')`，去斜杠后为空串（如 `apiUrl: "/"`）亦归一为 `null`（design 311 行后置条件「apiUrl 非空」）。② 任务摘要里「controlKey 原样不 trim」与 design 冲突时按 design 取值，已在实现注释与测试断言里钉住。③ `AMR_HOME` 额外支持 `~/` 前缀展开（沿用本包 `harness-providers.ts` 的 `resolveDshHome` 口径），design 未禁止且不影响字面路径。④ `readAmrProfile` / `resolveAmrHome` 的 env 参数可省缺（缺省 `process.env`），与 design 签名兼容，便于 4.2 的 `readAmrProfile(process.env)` 装配。⑤ 未新增任何依赖（仅 `node:fs` / `node:os` / `node:path`），未触碰 `credentials.ts` / `src/index.ts` / 既有 source，未改 `tasks.md`，零 git 写操作。⑥ 六类畸形用例为骨架级，2.2 仍需补「控制密钥空白单独断言、默认家目录不落的读取面」等细化用例
- EVIDENCE: `src/behaviors/amr-config.ts:119-141`（`readAmrProfile`：`try` 包裹 → `readTextFile` 容错 → `parseJson` 容错 → `fieldOf(fieldOf(root,'profiles'),'prod')` → 两字段 `nonEmptyString` 校验 → 空 `apiUrl` 拒绝 → 尾斜杠 `replace(/\/+$/, '')`；`catch { return null }` 不构造错误对象）、`:101-106`（`nonEmptyString` trim）、`:72-76`（`resolveAmrHome`：非空 `AMR_HOME` → `resolve(expandTilde(...))`，否则 `homedir()/.amr`）、`:34`（文件名 `config.json` 常量 `AMR_CONFIG_FILE_NAME`）、`:37`（`PROD_PROFILE_KEY = 'prod'`）；`tests/behaviors/amr-config.spec.ts:49-96`（正常解析 / 多档含 prod / 尾斜杠）、`:101-135`（文件缺失、非 JSON 含密钥明文、缺 profiles、只有 dev、字段非字符串或空白 `it.each`）、`:140-147`（`AMR_HOME` 覆盖 + 默认 `~/.amr`）、`:149-160`（不缓存：同目录改文件后重读）；日志 /tmp/red-2.1.log、/tmp/green-2.1.log、/tmp/tc-2.1.log、/tmp/test-2.1.log

## 变更摘要

1. 新建 `src/behaviors/amr-config.ts`（host 面，仅 `node:fs` / `node:os` / `node:path`）：导出 `AmrEnv` / `AmrProfile` 类型、`AMR_HOME_ENV` 常量、`resolveAmrHome(env)` 与 `readAmrProfile(env)`。
2. 读取面只取 `profiles.prod.apiUrl` 与 `profiles.prod.controlKey`；`fieldOf` 对数组 / `null` / 原始值一律视为缺键，其余档案与字段全部忽略，绝不任选档案。
3. 归一策略：读文件与 `JSON.parse` 各自独立容错，最终 `catch` 直接 `return null`——不返回异常对象，`controlKey` 不会出现在任何错误消息里；不缓存（每次调用重读磁盘）、不写文件。
4. 值形态：两字段 `typeof === 'string'` 且 trim 后非空才可用；`apiUrl` 去尾斜杠（含多斜杠）后仍须非空，`controlKey` 返回 trim 后的值。
5. 目录解析：非空 `AMR_HOME`（支持 `~/` 展开）优先，空白视为未设置回落到 `join(homedir(), '.amr')`，结果 `resolve` 成绝对路径。
6. 新建 `tests/behaviors/amr-config.spec.ts` 最小骨架（15 例）：正常解析（只取 prod、忽略其余字段、`controlKey` trim）、多档含 prod 取 prod 而非首条、尾斜杠归一；六类畸形（文件缺失 / 非 JSON 夹带密钥明文 / 缺 profiles / 只有 dev / 字段非字符串 / 字段空白 / prod 为 null）均 `null` 且不抛错；`AMR_HOME` 覆盖与默认 `~/.amr`；同目录改文件后重读证明不缓存。
7. 测试全程临时目录 + 注入 env，`afterEach` 清理，不读写真实家目录；畸形 fixture 内嵌 `amr-ctl-SECRET-must-not-leak` 明文，断言「返回 null 且不抛错」即证明密钥未走抛出路径外泄。
8. 未改 `src/behaviors/credentials.ts`、`src/index.ts`、任何既有 source、`tasks.md`；版本号与依赖清单零改动；未执行 git add / commit / checkout / reset。
