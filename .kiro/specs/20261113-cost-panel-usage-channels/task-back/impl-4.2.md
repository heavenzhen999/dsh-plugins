STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: typecheck=2（仅 `pricing-table.ts` 1 条，归 4.4；4.1 遗留的 `harness-providers.ts` 错误已消除，无新增）; vitest=1（`Test Files 3 failed | 27 passed (30)`、`Tests 5 failed | 849 passed (854)`；剩余 5 例仍为 `routes/index.spec.ts`×3 / `settings.spec.tsx`×1 / `pricing-table.spec.ts`×1，与既定状态逐条相同，无新类别）
EVIDENCE: /tmp/red-4.2.log · /tmp/green-4.2.log · /tmp/apply-4.2.log · /tmp/test-4.2.log · /tmp/tc-4.2.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 4.2
- TASK_BRIEF: `createCredentialResolver` 在「显式 apiKey → 路由发现」之后为 `open-design` 追加第三级「本地 AMR 配置」（可注入 `amrProfile?: () => AmrProfile | null`，缺省 `readAmrProfile(process.env)`），`CredentialSource` 追加 `'amr-profile'`；命中时 `source==='amr-profile'` 且 controlKey 只在 `value`；档案缺失/读取抛错一律回落 `none`（该通道零网络请求）；其余四家解析时本地读取函数零调用；组合根装配一行，服务就绪钩子与刷新时序不变
- FILES_CHANGED: packages/dsh-cost-panel/src/behaviors/credentials.ts、packages/dsh-cost-panel/src/behaviors/harness-providers.ts、packages/dsh-cost-panel/src/index.ts、packages/dsh-cost-panel/tests/behaviors/credential-chain.spec.ts、packages/dsh-cost-panel/tests/behaviors/apply.spec.ts（仅新增 AMR_HOME 环境隔离，见 CONCERNS ①）
- REQUIREMENTS_CHECKED: 1.4、3.1、3.2、3.5、5.3、5.4
- DESIGN_CHECKED: 153-163（File Structure Plan · Modified Files，`credentials.ts` 与 `index.ts` 两条）、401-434（Components · 凭据解析链第三级）、569-574（Security Considerations）
- RED_PHASE_OUTPUT: 先写测试再实现。`npx vitest run tests/behaviors/credential-chain.spec.ts --maxWorkers=1` → RC=1、`Tests 6 failed | 6 passed (12)`：U1（命中仍返回 `source:'none'`）、U2 / U2b / U3 / U5（`TypeError: … is not iterable`——`PANEL_DISCOVERY_ROUTES` 缺 `open-design` / `command-code` 键，即 4.1 遗留问题）、I1（`expected +0 to be 2`，AMR 档案命中后零请求）（/tmp/red-4.2.log）
- TESTS_RUN: ① 实现后 `npx vitest run tests/behaviors/credential-chain.spec.ts --maxWorkers=1` → RC=0、`Tests 12 passed (12)`（/tmp/green-4.2.log）；② `npx vitest run tests/behaviors/apply.spec.ts --maxWorkers=1` → RC=0、`Tests 8 passed (8)`（/tmp/apply-4.2.log）；③ 全量 `npx vitest run --maxWorkers=1` → RC=1、`Tests 5 failed | 849 passed (854)`，失败集合与既定状态相同（`routes`×3 / `settings`×1 / `pricing-table`×1）（/tmp/test-4.2.log）；④ `pnpm typecheck` → RC=2，`grep 'error TS'` 仅 `src/behaviors/pricing-table.ts` 1 条（/tmp/tc-4.2.log）；⑤ `npx oxlint --config ../../.oxlintrc.json`（credentials.ts / harness-providers.ts / index.ts / credential-chain.spec.ts / apply.spec.ts）→ `Found 0 warnings and 0 errors`
- CONCERNS: ① **越界一行（需评审确认）**：`tests/behaviors/apply.spec.ts:222` 加 `vi.stubEnv('AMR_HOME', dir)`（+ 3 行注释），未改任何断言。原因：本机真实 `~/.amr/config.json` 存在，第三级落地后 `open-design` 变为有凭据，使该文件「无凭据 → 零网络」（`:282`、`:328`）两例红；隔离后 8/8 回绿。若评审认为该文件不可触碰，替代方案是把隔离下移到被测装配的依赖（不可行：组合根固定注入真实 `readAmrProfile`），或删除这两条断言（会削弱既有语义）。② `I1` 断言取「两跳形态」而非固定次数 `2`：`apply()` 的启动首 tick 与显式 `PATH_REFRESH` 各触发一轮，实际观测 4 次，故钉「至少含 `workspaces/current` 与 `funding-check` 各一，且每跳 `Bearer <controlKey>`」。③ `credential-chain.spec.ts` 的 `beforeEach` 同样加 `AMR_HOME=dir`（空 tmp 目录），使既有 B1/M2/M3 不再受开发机真实登录态影响。④ `harness-providers.ts` 仅补 `'command-code': []` / `'open-design': []` 两键 + 文档注释，路由发现表本身未改语义。⑤ 未改 `registry.ts` / `pricing-table.ts` / settings 相关 / adapters / `tasks.md`；无新增依赖；无任何 git 写操作。⑥ 安全：`controlKey` 只出现在 `CredentialResolution.value`（供本轮 `Bearer` 鉴权），不进 `/state`（其 `source` 来自 seam `describe`）、不进日志（I1 断言 console 五法零调用且响应体不含明文）
- EVIDENCE: `src/behaviors/credentials.ts:8-10`（三级链文档）、`:90`（`CredentialSource` 新增 `'amr-profile'`）、`:145-154`（`amrProfile?` 注入缝）、`:191-198`（`safeAmrProfile`：抛错/非对象归一为不可用）、`:262`（缺省 `() => readAmrProfile(process.env)`，每次调用现读）、`:308-313`（第三级：`providerId === 'open-design'` 门控 → `source:'amr-profile'`）；`src/behaviors/harness-providers.ts:125-137`（两家空数组 + 不来自路由发现的说明）；`src/index.ts:32`（`readAmrProfile` 导入）、`:226`（`amrProfile: () => readAmrProfile(process.env)` 装配一行）；测试 `tests/behaviors/credential-chain.spec.ts:318-409`（U1 命中 / U2 缺失回落 / U2b 抛错归一 / U3 四家零调用 / U4 显式优先 / U5 发现优先 / U6 枚举四值）、`:411-521`（I1 真实 AMR_HOME 命中 + 两跳 Bearer + 明文不进 state/日志、I2 文件缺失零请求 + `configured:false`），`:168`（默认 AMR_HOME 隔离）；`tests/behaviors/apply.spec.ts:217-222`（环境隔离）；日志 /tmp/red-4.2.log、/tmp/green-4.2.log、/tmp/apply-4.2.log、/tmp/test-4.2.log、/tmp/tc-4.2.log

## 变更摘要

1. `credentials.ts`：`CredentialSource` 联合追加 `'amr-profile'`，解析链由两级扩为三级（顺序：显式 `apiKey` → 路由发现 → 仅 `open-design` 的本地 AMR `controlKey`）。
2. `credentials.ts`：新增可注入依赖 `amrProfile?: () => AmrProfile | null`，缺省 `() => readAmrProfile(process.env)`（每次 resolve 现读、不缓存），注入点让测试无需真实家目录。
3. `credentials.ts`：第三级用 `safeAmrProfile` 包裹读取，抛错/非对象一律回落 `NO_CREDENTIAL`；`controlKey` 只写入 `value`，`ref` 为 null。
4. `harness-providers.ts`：`PANEL_DISCOVERY_ROUTES` 补 `'command-code': []` / `'open-design': []`（两家凭据不来自 DSH 路由发现），消掉 4.1 遗留的类型错误，未改其余路由语义。
5. `index.ts`：组合根按设计装配一行 `amrProfile: () => readAmrProfile(process.env)`；`onServiceAvailable` / `bumpReadyRefresh` / 刷新时序零改动。
6. `credential-chain.spec.ts`：新增 10 例（U1–U6 单元级 + I1/I2 真实 `readAmrProfile` 集成级），`beforeEach` 统一把 `AMR_HOME` 指到空 tmp 目录。
7. `apply.spec.ts`：仅加 `AMR_HOME` 隔离一行 + 注释，恢复「无凭据 → 零网络」前提，断言未动。
8. 验证：全量失败集合与既定状态逐条相同（5 例，均属 4.3/4.4/routes），typecheck 由 2 条降到 1 条（仅 `pricing-table.ts`），oxlint 五文件零告警。
