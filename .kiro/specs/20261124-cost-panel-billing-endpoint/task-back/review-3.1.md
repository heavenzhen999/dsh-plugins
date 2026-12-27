---
VERDICT: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/review-3.1.log
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.1
- MECHANICAL_RESULTS:
  - Tests: PASS（单文件 `vitest run --maxWorkers=1 tests/behaviors/balance/balance.spec.ts` → RC=0，59 passed；全包 `pnpm -C packages/dsh-cost-panel test` → RC=1，`2 failed | 1921 passed`，失败恰为 `apply.spec.ts:304` 与 `scheduler-instances.spec.ts:335` 两处设计预期的中间态，第三处 0 条）
  - TBD/TODO grep: CLEAN（`registry.ts`、`balance.spec.ts` 均 0 命中）
  - Secrets grep: CLEAN（仅既有测试夹具 `sk-test-key-DO-NOT-LEAK` / `sk-resolved`；新增 `amr-control-key-DO-NOT-LEAK` 为替身占位，非真实密钥）
  - Static checks: PASS（`typecheck` RC=0；`pnpm fmt:check` RC=0，684 files；改动文件无 type-only import 当值用、无未解析全局、无新增运行时依赖）
  - Boundary: WITHIN（仅 `src/behaviors/balance/registry.ts`、`tests/behaviors/balance/balance.spec.ts`（合计 +183/-20）；适配器、`billing-base.ts`、`amr-config.ts`、`balance-scheduler.ts`、`apply.spec.ts`、`scheduler-instances.spec.ts`、`docs/**`、`tasks.md` 零改动；HEAD 仍 `2ae404d1`，未 `git add`）
  - Boundary audit: CLEAN（唯一新增跨层依赖是 design.md:43 明文允许的 `readAmrProfile`；未把下游（凭据同源、路由级接线）行为推入本层；未为调度层新开接线口）
  - RED phase: VERIFIED（`impl-3.1.log` 首节：`Tests 5 failed | 54 passed`，失败为 URL 不符、`expect [] to deeply equal [Array(1)]`、`expected 'network-error' to be 'no-endpoint'`、`expected 'no-endpoint' to be 'http-404'`，均直指本票行为，非脚手架）
- FINDINGS:
  1. **[FYI] 判定顺序与「零调用」是断言出来的，不是看返回值**：`registry.ts:130-142` 在 `resolveKey` 之前算端点，`null` 即返回 `failureView(...'error', REASON_NO_ENDPOINT)`；`balance.spec.ts` 新增用例把 `keyResolver` 换成计数桩并断言 `keyCalls === 0` + `calls.length === 0` + `reason === 'no-endpoint'` + `fetchedAt === 0`，四条同测（需求 4.1 完整覆盖）。
  2. **[FYI] 缺省缝确实读真实档案，且有端到端证据**：`registry.ts:176-179` 缺省 `readAmrProfile(process.env)`（`amr-config.ts:119` 读 `AMR_HOME/config.json` 且自身永不抛错）；`balance.spec.ts:967-1003` 的缓存门不注入 `amrProfile`，只 `vi.stubEnv('AMR_HOME', dir)` + 写一份含 `apiUrl`/`controlKey` 的真实 `config.json`，替身 transport 只认 `OD_BASE`——缺省缝一旦不读真实档案，该用例必红（现值绿）。注入分支则由 `balance.spec.ts` 新用例逐字断言两跳 URL 全在 `AMR_BASE` 上，替换实现即失败。
  3. **[Suggestion] 归一真源仍是两份**（2.1 评审已提，本票未收口，`billing-base.ts` 不在本票边界内）：`billing-base.ts:34-38` 的 `normalizedBase` 与 `registry.ts:182-186` 的 `normalizeBaseUrl` 语义重叠，本票接线后通道地址被连归两次。副作用仅一个不可达分级点：`baseUrl: '/'` 由「发请求后落 `http-*`/`network-error`」变为 `no-endpoint`，两者都落在需求 4.1 / 2.6 的失败面内，不构成行为漂移。建议随任务 5.1 的跨任务一致性核对收口为单一归一，并同步 design.md:223 的前置条件表述。
  4. **[FYI] 既有用例覆盖的调整无净缺口**：`balance.spec.ts:217-247` 把「五家全 `no-endpoint` + 全 `no-credentials`」拆成按方案分档，移除了 deepseek / opencode-go 在「有地址 + 无凭据」下的 `no-credentials` 断言；该语义仍由 `:363-375`（deepseek）与 `:377-391`（openrouter 四种空凭据）守护，open-design 由 `:241-247` 守护。
  5. **[FYI] 两处红灯与设计迁移点逐条对应**：`apply.spec.ts:304` 断言五家全 `error`+`no-endpoint`，实测 command-code / openrouter 现落 `no-credentials`（端点已解析、凭据仍缺）；`scheduler-instances.spec.ts:335` 的 `inst-no-endpoint`（openrouter 缺通道地址）现落 `no-credentials`（命中官方默认地址）。两者正是 design.md:315-316 与 tasks.md:34/36 划给任务 4.1 的迁移项；本票未碰那两个文件，多出的失败 0 条。
  6. **[FYI] 缓存键未被顺手改掉**：`balance-scheduler.ts:300` 仍是 `[channelId, scheme, binding.baseUrl, dimension]`（通道地址，不是计费根），该文件与 `balance-cache.ts` 零改动；四个分量撞键用例仍绿。
  7. **[FYI] 「永不抛错」在注入缝上靠读取器契约兜底**：`billingBaseOf` 在 `try` 之外调用，注入的 `amrProfile` 若抛错会逃出 `fetchBalance`；缺省读取器自身 try/catch 恒返回 `null`，且 design.md:213 把「读取失败返回 null」定在读取器侧，故生产链不破此不变量。若要守死可在接线处包一层兜底，非本票必需。
  8. **[FYI] 默认缝每次读数现读档案**（design.md:185「不缓存」的既定口径）：open-design 每次刷新读两次盘；不引入超时/指标变化，无回归风险。
- SUMMARY: 端点解析先于凭据、`null` 零凭据零请求、`apiUrl` 替身驱动实际请求主机、缺省缝读真实档案、缓存键与错误归一零改动，均在边界内且有可击穿的断言与 RED 证据；仅剩归一真源重复这一非阻塞债（2.1 已登记），建议随 5.1 收口。
