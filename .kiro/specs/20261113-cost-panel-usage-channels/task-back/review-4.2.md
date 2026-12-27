---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: /tmp/rv-test-4.2.log（及 /tmp/rv-tc-4.2.log；命令原始输出未跟踪）
---

## 变更摘要

- 判定 APPROVED：三级链顺序、仅 `open-design` 门控、注入缝、`'amr-profile'` 来源名、组合根一行装配均与 design 401-434 / 153-163 / 569-575 逐项一致。
- 机械面：全量 5 例失败与既定状态逐条相同（routes×3 / settings×1 / pricing-table×1），typecheck 仅剩 `pricing-table.ts` 1 条（4.4），oxlint 五文件 0 告警，RED 证据成立。
- 越界项 `tests/behaviors/apply.spec.ts:222` 的 `vi.stubEnv('AMR_HOME', dir)` 判为**正当测试隔离**：本机 `~/.amr/config.json` 确实存在（已实测），断言原文 `expect(fetchMock).not.toHaveBeenCalled()` 一字未改，属恢复前提而非弱化；包级 setupFile 需改 `scripts/lib/vitest.base.ts`（越界），故现做法是边界内最优解。
- 三条非阻塞建议（详见 FINDINGS 4-6），不阻碍接受本任务。

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.2
- MECHANICAL_RESULTS:
  - Tests: PASS（`npx vitest run --maxWorkers=1` → RC=1，`Test Files 3 failed | 27 passed (30)`、`Tests 5 failed | 849 passed (854)`；5 例 = `routes/index.spec.ts`×3 + `settings.spec.tsx`×1 + `pricing-table.spec.ts`×1，与既定状态逐条同名同类，**无新增失败类别**；`credential-chain.spec.ts` 与 `apply.spec.ts` 全绿）
  - TBD/TODO grep: CLEAN（五文件 0 命中）
  - Secrets grep: CLEAN（唯一字面量 `amr-control-key-abcdef123456` 为合成测试夹具，非真实凭据模式；`amr-config.ts` 无任何硬编码 key）
  - Static checks: PASS（`pnpm typecheck` → RC=2，`grep 'error TS'` 仅 `src/behaviors/pricing-table.ts` 1 条，4.1 遗留的 `harness-providers.ts` 错误已消除；`npx oxlint` 五文件 `Found 0 warnings and 0 errors`）
  - Boundary: WITHIN（`src/behaviors/credentials.ts` / `src/index.ts` / `src/behaviors/harness-providers.ts` / `tests/behaviors/credential-chain.spec.ts` 均在边界内；`tests/behaviors/apply.spec.ts` 为实现者自报的唯一越界，判定见 FINDINGS 1；`src/behaviors/amr-config.ts` 属已 APPROVED 的 2.1「AMR 配置读取」产物，非本任务新增）
  - Boundary audit: CLEAN（未改 `registry.ts` / `pricing-table.ts` / settings 面 / 适配器 / `tasks.md`；无新依赖；无 git 写操作；无隐藏跨边界依赖）
  - RED phase: VERIFIED（`/tmp/red-4.2.log`：`Tests 6 failed | 6 passed (12)`，失败项 U1/U2/U2b/U3/U5/I1 与实现者陈述一致，U2b 抛错归一在实现后转绿）
- FINDINGS:
  1. **越界项裁定（FYI，接受）** — `tests/behaviors/apply.spec.ts:217-222`：仅加 `vi.stubEnv('AMR_HOME', dir)` + 3 行注释。实测本机 `~/.amr/config.json` 存在（636 B），第三级落地后 `open-design` 变有凭据，使 `:285`（`expect(fetchMock).not.toHaveBeenCalled()`，无凭据路径零网络）与 `:331`（服务未就绪零网络）两例红。该两处断言原文一字未改，是恢复「凭据只来自 config/credentials/settings」这一**原有前提**，属加强而非弱化；文件内已有 `DSH_HOME` 同法 stub（既有约定），`afterEach` 有 `vi.unstubAllEnvs()` 正确回收。更好的隔离点：包级 `setupFiles`（一次覆盖全部 `apply()` spec），但 `scripts/lib/vitest.base.ts` 工厂未暴露该入参且属共享脚本，改动越出 4.2 边界 → 现做法为边界内最优；模块级 `vi.mock('amr-config')` 会耦合内部路径，不如 env 缝（design 401-434 明确以 `readAmrProfile(process.env)` 为缝）。
  2. **解析顺序与门控（PASS）** — `credentials.ts:296-313`：显式 apiKey → 路由发现 → 第三级，第三级位于两跳之后、`NO_CREDENTIAL` 之前，且序内以 `providerId === 'open-design'` 硬门控，与 design:410/432「门控在 resolve 内」一致；`U4`（显式优先，calls=0）、`U5`（发现优先于本地，calls=0）、`U3`（其余四家 source 恒 `none`，calls=0）覆盖需求 1 第 4 条、需求 3 第 1 条与「其余 provider 零调用」。
  3. **来源枚举与回落（PASS）** — `CredentialSource = 'explicit-key' | 'discovered' | 'amr-profile' | 'none'`（`credentials.ts:90`）与 design:419 逐字一致；`U1` 命中返回 `{ref:null, value:<controlKey>, source:'amr-profile', configured:true}`，`U2`（缺文件）/`U2b`（读取抛错）均回落 `{source:'none', configured:false}` 不冒泡（`safeAmrProfile:191-198`）→ 需求 3 第 1/2 条。
  4. **Suggestion（非阻塞）** — 需求 3 第 5 条「运行期更新下一轮即重读」在**链层**无直接断言：`U1` 只 resolve 一次。读取器层的 no-cache 已由 2.2 的 `amr-config.spec.ts:260`「同一 env 两次调用之间改写 → 第二次读到新值」覆盖，且 resolver 每次 `resolve()` 现调 `readProfile()`（`:262`，无缓存），行为成立；建议后续补一例「同一 resolver 两次 resolve 之间改写 tmp 档案 → 第二次取到新 key」，使缓存回退可被测试捕获。
  5. **Suggestion（非阻塞）** — `PANEL_DISCOVERY_ROUTES` 两家空数组仅由类型系统保证「键存在」，语义（空数组）无断言：`U3` 在未注入 settings 时运行，无法区分「空数组」与「有条目但无 settings 读面」。建议在任务允许的 `tests/behaviors/harness-providers.spec.ts` 加 `expect(PANEL_DISCOVERY_ROUTES['command-code']).toEqual([])` 与 `['open-design']` 各一条。
  6. **FYI** — `I2` 的「零网络」断言写成 `requests.some(url => url.includes('open-design'))`，当前成立只因 registry 默认端点 `https://amr-api.open-design.ai` 含该串（design:157）；若日后改名或改走显式配置端点，断言会失效。建议改为「不含 `AMR_API_URL` 且不含默认端点 host」。
  7. **安全面（PASS）** — `controlKey` 只进入 `CredentialResolution.value`（`ref:null`），不进 `/state`、不进 `/refresh` 响应体、不进日志（`I1` 断言 `state`/`refresh` body 不含明文且 console 五法零调用）；`amr-config.ts:136-138` 的 `catch` 丢弃异常对象，不外带原值 → 需求 5 第 3/4 条与 design:571-574 满足。设置卡来源标识取自 credentials 服务 `describe`（`credential-state.ts:83-100`），本任务的 `'amr-profile'` 不进入前端快照，掩码口径未变。
  8. **组合根与钩子（PASS）** — `index.ts` 仅 `+1` 导入与 `+1` 装配行（`amrProfile: () => readAmrProfile(process.env)`，`:226`），`onServiceAvailable` / `bumpReadyRefresh` / 调度时序零改动，与 design:161、tasks「装配一行，不改变服务就绪钩子与刷新时序」一致。
  9. **harness-providers 两键（PASS）** — `'command-code': []` / `'open-design': []` 语义正确：前者 key 只来自显式配置/环境变量，后者来自本地 AMR 档案，均不来自 DSH 路由发现；文档注释（`:124-128`）写明了这一理由。
- REMEDIATION: 无（APPROVED）；FINDINGS 4-6 为可选改进，建议并入 5.x 收尾或下一轮集成校验，不阻断接受。
- SUMMARY: 三级凭据链、仅 open-design 门控、可注入读取缝、组合根一行装配与来源枚举均与已批准 design 一致，机械证据与既定基线逐条吻合，apply.spec 的 AMR_HOME 隔离属正当测试前提恢复，接受本任务。

## 证据明细

- 全量测试：`/tmp/rv-test-4.2.log` → RC=1，`Tests 5 failed | 849 passed (854)`；失败项：`pricing-table.spec.ts >三家齐备且顺序`、`routes/index.spec.ts > members 恒为三家`、`> 200 + StateView 字段完整，members 恒为三家`、`> providers：三家固定顺序…`、`settings.spec.tsx > R2 三家面板`。
- typecheck：`/tmp/rv-tc-4.2.log` → RC=2，`1 src/behaviors/pricing-table.ts`（归 4.4）。
- oxlint：五文件 `Found 0 warnings and 0 errors`（63 ms，108 rules）。
- RED：`/tmp/red-4.2.log` → RC=1，`Tests 6 failed | 6 passed (12)`。
- 代码点位：`src/behaviors/credentials.ts:8-10/90/145-154/191-198/262/304-313`；`src/behaviors/harness-providers.ts:124-137`；`src/index.ts:32/226`；`tests/behaviors/credential-chain.spec.ts:163-168/318-409/411-521`；`tests/behaviors/apply.spec.ts:217-222`（断言未改，见 `:285`、`:331`）。
