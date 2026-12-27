---
VERDICT: APPROVED
TASK: 13
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 13
- MECHANICAL_RESULTS:
  - Tests: PASS — `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` → RC=0，`Test Files 57 passed (57)` / `Tests 1365 passed (1365)`（评审者独立复跑，Start at 20:38:03；实现者落盘证据 `task-back/impl-13.log` 同为 57/1365，Start at 20:32:32，晚于末次源码改动 20:32:25，证据新鲜）
  - Typecheck: PASS — `pnpm -C packages/dsh-cost-panel typecheck` → RC=0（`tsc --noEmit`）
  - TBD/TODO grep: CLEAN — 两个改动文件 0 命中
  - Secrets grep: CLEAN — 无真实密钥；测试内 `sk-SECRET-do-not-leak` 为反泄漏哨兵字面量，且断言 `JSON.stringify(active)` 不含它
  - Static checks: PASS（typecheck）；抽查无 type-only import 当值用、无未解析全局
  - Boundary: WITHIN — `git diff --stat` 仅 `src/behaviors/harness-providers.ts`（+82/−13）与 `tests/behaviors/harness-providers.spec.ts`（+163/−5）；无 `routes/`、`client/`、`shared/protocol.ts`、`shared/types.ts`、`tasks.md` 改动
  - Boundary audit: CLEAN — 未产出「可选」集合、未加 `providerUnavailable`、未动状态视图；无新增跨边界依赖（未新增 import）
  - RED phase: VERIFIED — 见 F1
- FINDINGS:

  1. **RED 证据真实（FYI，通过）**。`task-back/impl-13.log` 记录了「实现改动前」的失败：`expected { …(3) } to deeply equal { …(5) }`（别名字表仍为三家）、`Test Files 1 failed | 56 passed`、`Tests 6 failed | 1359 passed`。独立核实：`git show HEAD:…/harness-providers.ts` 中 `HARNESS_TO_PANEL` 只有 `deepseek-official` / `opencode-go` / `openrouter` 三键，且不存在 `HARNESS_DIRECT_CHANNEL_PROBES`、不存在任何 `apiKey`/`apiKeyEnv` 直连探测面；因此新增用例在旧实现上**必然**失败（`toEqual` 五键 vs 三键、`activePanels` 三家 vs 五家、直连凭据引用用例期望 `['deepseek']` 而旧实现恒 `[]`）。RED 非自报，可由代码状态确定。

  2. **别名字表确为五家且无多余映射（FYI，通过）**。`HARNESS_TO_PANEL` = `{ 'deepseek-official': 'deepseek', 'opencode-go': 'opencode-go', openrouter: 'openrouter', 'command-code': 'command-code', 'open-design': 'open-design' }`，与 `shared/types.ts:22-28` 的 `PANEL_PROVIDERS`（deepseek / opencode-go / openrouter / command-code / open-design）逐家对齐；`deepseek-modlens` / `tokenrouter` / `zai` / `orcarouter` 均不在表内（测试已断言）。

  3. **四条探测面全部接线（FYI，通过）**。服务读面 `collectHarnessRoutes`（`harness-providers.ts:482-514`）：① `agent-default-model.provider`（L485-486）；② `subagent-model-selection-settings.allowedModels[].provider`（L488-497）；③ `llm-pi-ai.providers` 对象键（L499-505）；④ 官方直连凭据引用字段（L507-511，经 `HARNESS_DIRECT_CHANNEL_PROBES` + `hasDirectCredentialRef`）。文件回落 `parseHarnessSettings`（L382-417）同四面对齐（③在 L393-395、④在 L406-413）。无缺失面。

  4. **官方直连判定读凭据引用、不读模型清单（FYI，通过）**。判据函数 `hasDirectCredentialRef`（L459-467）只查 `apiKeyEnv` / `apiKey` 是否为非空字符串；`DIRECT_CREDENTIAL_REF_FIELDS` 仅此两项。`rg -n 'models'` 在改动文件里的 4 处命中全在注释（说明「不得以 models 非空作判据」），逻辑中无任何 models 判据。设计评审驳回的坑未复现；对应测试 `只有 llm-deepseek 的默认模型清单（恒非空）、无凭据引用 → 不因清单非空入选` 断言 `activePanels === []` 且 `activeRoutes === []`。

  5. **账号类条目按身份排除，非「碰巧没读到」（FYI，通过）**。排除靠白名单式探测表：`HARNESS_DIRECT_CHANNEL_PROBES` 只登记 `llm-deepseek`，`llm-deepseek-account` 不在表内 → 其根上的 `apiKeyEnv` 与 `modelOverrides.*.provider` 都不产生成员（服务面 `probe.namespace === entry.path[0]` 精确匹配；文件面同为 `entry.path[0] === namespace`）。测试两条子断言到位：账号条目单独存在（且带 `apiKeyEnv` 与 `provider: 'deepseek-official'`）→ `activePanels`/`activeRoutes` 均空；与真实通道共存 → `['openrouter']`（证明不是「全空假象」）。需求 1.4 的断言已按 12.2 移交落地在本 spec 文件，真验证排除逻辑。

  6. **顺序与去重（FYI，通过）**。`toActiveProviders`（L522-531）先 `new Set<PanelProviderId>()` 去重，再 `PANEL_PROVIDERS.filter(...)` 输出固定顺序；PANEL 顺序（deepseek / opencode-go / openrouter / command-code / open-design）与字典序不同，故 `toEqual([...PANEL_PROVIDERS])` 对错序实现会失败，非同义反复。测试另有 `new Set(...).size === length` 直接钉去重。

  7. **测试断言真验证行为，非架子（FYI，通过）**。`discover()` 让 `readFile` 抛 ENOENT，确保结论只来自宿主 settings 服务面；用例构造了任务点名的两种输入（「只有默认模型清单的 DeepSeek」→ 空集、「账号类条目」→ 空集/共存仅真实通道）并对 `activePanels` 做精确 `toEqual`，同时覆盖服务面与文件回落两条路径；破坏实现（删别名、删直连探测面、去掉账号排除白名单）均会使用例失败。

  8. **票面「可观察完成」与设计口径存在一处字面冲突（FYI，已上报，不需代码整改）**。`tasks.md:277` 字面写「只有**默认模型清单**而无凭据引用的 DeepSeek 仍在集合内」，而实现与 `design.md:184,186` 一致：`llm-deepseek` 仅带 `models`（无凭据引用）时 DeepSeek **不**入 known；入 known 的形态是「默认模型**通道**（`agent-default-model.provider`）指向 `deepseek-official` 而无凭据引用」（用例 `只有默认模型通道指向 DeepSeek、无凭据引用 → 仍在集合内`）。两种读法不可同时成立：按票面字面实现就等于采纳「models 非空 ⇒ 已配置」，而这正是 `design.md:184` 驳回、且本次派发指令第 3 条明令驳回的判据。故判定实现正确，**票面措辞需由控制器改口径**（建议改为「只有默认模型通道指向 DeepSeek、无凭据引用」），不改代码。

  9. **探测面 ④ 在存活宿主上的实效性偏低（FYI，设计层风险，非本票缺陷）**。本机 profile patch 有**两条同 id `llm-deepseek`** 的条目（`@deepseek-ai/dsh-llm-deepseek` 与 `@deepseek-ai/dsh-llm-deepseek-api-key`），而 `readSettingsNamespace`（L141-144）取**首个**命中项 = 基础插件，其有效配置无 `apiKeyEnv`；直连面因此在本机不触发（DeepSeek 仍经 `allowedModels` 的 `deepseek-official` 入选，符合 design 的四面并集）。另注：`llm-deepseek-api-key/src/config.ts:25` 的 `apiKeyEnv` 带 `.default('DEEPSEEK_API_KEY')`，若读面命中该条目则「凭据引用字段存在」恒真，与 `models` 恒非空属同一类陷阱的弱化版。两项均属既有读面/宿主形态，本票按 design:186 实现无误，留作 14.x 与 design owner 的备忘（建议登记 `docs/limits/cost-panel.md`）。

  10. **实现者 CONCERNS 核对（Suggestion）**。`routes/state.ts` 目前直接把 `activePanels` 当候选表，故本票补齐五家后 `/state` 的 `providerCandidates` 会外扩到五家（尚无凭据过滤）。已核实 diff 未触碰 `routes/`，该补齐属 14.1 的活；建议 14.1 落地时一并加一条回归断言（凭据缺失的家不进候选但仍在 known），避免「候选=known」的口径在中间态被误固化。

- REMEDIATION: 无（APPROVED）。两项建议性动作不阻塞本票：(a) 控制器改 `tasks.md:277` 措辞以消解第 8 条的票面/设计冲突；(b) 第 9 条的宿主形态风险登记到 `docs/limits/cost-panel.md`。
- SUMMARY: 五家别名表、四条探测面（服务面 + 文件回落）、账号条目与面板外通道排除、PANEL 固定顺序去重均按 design 落地且被真验证的用例钉住，RED 可确证、全包 1365 用例独立复跑 RC=0、改动严格限于 `behaviors/harness-providers` 边界内。
