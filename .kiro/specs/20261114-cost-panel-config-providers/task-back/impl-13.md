---
STATUS: READY_FOR_REVIEW
TASK: 13
RC: 0
EVIDENCE: task-back/impl-13.md
---

## 变更摘要
- `HARNESS_TO_PANEL` 由三家补齐为五家别名表：`deepseek-official → deepseek`，其余 `opencode-go` / `openrouter` / `command-code` / `open-design` 同名恒等；表语义写明「只做命名归一，不登记取数能力」。
- 新增 `HARNESS_DIRECT_CHANNEL_PROBES`（官方直连通道探测表，仅 `llm-deepseek → deepseek-official`）与 `DIRECT_CREDENTIAL_REF_FIELDS = ['apiKeyEnv','apiKey']`，判定只读凭据引用字段、不读 `models`。
- `collectHarnessRoutes` 增加第四个探测面（直连通道凭据引用）；`parseHarnessSettings`（文件回落）同步识别 `llm-deepseek.apiKeyEnv` / `.apiKey`。
- 账号类条目 `llm-deepseek-account` 不在探测表内 → 不产出 known（1.4 断言已落地）；面板外自定义通道经别名表求交自然排除。
- `activePanels` 文档改为「存在」集合语义：不读凭据、不判能否取数；本模块不产出可选集合。
- 未改 `src/shared/types.ts`（别名字表本就在 `harness-providers.ts`），未碰 `routes/state.ts`。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 13
- TASK_BRIEF: 基础：provider 发现只产出「存在」集合（四探测面 + 五家别名表 + 账号条目/面板外通道排除 + 面板固定顺序去重）
- FILES_CHANGED:
  - `packages/dsh-cost-panel/src/behaviors/harness-providers.ts`
  - `packages/dsh-cost-panel/tests/behaviors/harness-providers.spec.ts`
- REQUIREMENTS_CHECKED: 1.3（「在 DSH 模型配置里当前存在」+「本面板支持读数」两个判据的存在集合侧）、1.4（账号类条目排除）
- DESIGN_CHECKED: design.md §C「provider 发现与候选面（behaviors/harness-providers.ts + routes/state.ts）」（行 171–189：known/selectable 两层定义与分流理由、四探测面、别名字表五家、不变量四条；行 184 的 `models` 恒非空陷阱）
- RED_PHASE_OUTPUT:
  - 命令：`pnpm -C packages/dsh-cost-panel test`（新增用例已落盘、实现未改）→ RC=1
  - 关键行：`FAIL tests/behaviors/harness-providers.spec.ts > ... 别名字表五家齐全 ... AssertionError: expected { …(3) } to deeply equal { …(5) }`；`... 五家齐列 ... expected [ 'deepseek', 'opencode-go', …(1) ] to deeply equal [ 'deepseek', 'opencode-go', …(3) ]`；`... 官方直连的凭据引用字段本身即存在信号 ... expected [] to deeply equal [ 'deepseek' ]`；`... 面板没有取数通道的自定义通道不进集合 ... expected [] to deeply equal [ 'command-code' ]`；`... 固定顺序去重 ...`；`... 文件回落路径同口径 ... expected [ 'opencode-go', 'openrouter' ] to deeply equal [ 'deepseek', 'opencode-go', …(3) ]`
  - 汇总：`Test Files 1 failed | 56 passed (57)` / `Tests 6 failed | 1359 passed (1365)`
- TESTS_RUN: `pnpm -C packages/dsh-cost-panel test` → RC=0，`Test Files 57 passed (57)` / `Tests 1365 passed (1365)`；`pnpm -C packages/dsh-cost-panel typecheck` → RC=0（`tsc --noEmit`）
- CONCERNS:
  - `routes/state.ts` 目前直接把 `activePanels` 当候选表（无凭据过滤）。本票按边界不动该文件；补齐「凭据可解析」过滤是 14.1 的活。因此当前 `/state` 的 `providerCandidates` 会随五家补齐而外扩（新增 `command-code` / `open-design`），属预期前置效果。
  - 文件回落路径的 `subagent-model-selection`（无 `-settings` 后缀）与服务的条目 id `subagent-model-selection-settings` 本就不同名，沿用既有口径未改。
- BLOCKER: 无
- MISSING: 无（需求 1.3 的第三条件「凭据可解析」明确归 14.1，不在本票范围）
- EVIDENCE: `packages/dsh-cost-panel/tests/behaviors/harness-providers.spec.ts`；关键用例：`别名字表五家齐全：官方直连归 DeepSeek，其余与 provider 键同名恒等`、`五家齐列：四条探测面覆盖面板全部成员，按 PANEL_PROVIDERS 固定顺序`、`只有默认模型通道指向 DeepSeek、无凭据引用 → 仍在集合内（存在 ≠ 凭据可解析）`、`只有 llm-deepseek 的默认模型清单（恒非空）、无凭据引用 → 不因清单非空入选`、`官方直连的凭据引用字段本身即存在信号：apiKeyEnv 或显式 apiKey 任一命中`、`账号类条目（llm-deepseek-account）不产出集合成员——即便它带着凭据引用与 provider 字样`、`面板没有取数通道的自定义通道不进集合（DSH 里有、面板无 adapter）`、`固定顺序去重：来源乱序 / 同一家多面命中 → 只留一份且按面板顺序`、`文件回落路径同口径：llm-deepseek 凭据引用入选、账号条目与面板外通道不入选`

## 证据明细

需求 1.3 逐条对应：

| 条文 | 断言落点 |
| --- | --- |
| 「在 DSH 模型配置里当前存在」（四探测面） | `五家齐列…`（默认模型通道 + 子代理允许清单 + 自定义通道对象键）、`官方直连的凭据引用字段本身即存在信号…`（直连凭据引用字段） |
| 不以 `models` 非空判「已配置」 | `只有 llm-deepseek 的默认模型清单（恒非空）、无凭据引用 → 不因清单非空入选` |
| 存在 ≠ 凭据可解析（两层分离） | `只有默认模型通道指向 DeepSeek、无凭据引用 → 仍在集合内（存在 ≠ 凭据可解析）` |
| 「本面板支持读数」（面板成员） | `面板没有取数通道的自定义通道不进集合（DSH 里有、面板无 adapter）`（`tokenrouter` / `zai` / `deepseek-modlens` 只在 `activeRoutes`，不进 `activePanels`） |
| 「不因预置/自定义条目而区别对待」 | `五家齐列…` 中 `command-code` / `open-design` 以对象键形式入选，与其它三家同权 |
| 顺序与去重 | `固定顺序去重：来源乱序 / 同一家多面命中 → 只留一份且按面板顺序` |

需求 1.4 逐条对应（12.2 移交项）：

- `账号类条目（llm-deepseek-account）不产出集合成员——即便它带着凭据引用与 provider 字样`：账号条目单条时（含 `modelOverrides.*.provider = deepseek-official` 与 `apiKeyEnv`）→ `activePanels`/`activeRoutes` 均空；与真实通道共存时为 `['openrouter']`，证明排除逻辑不是「全空假象」。
- 文件回落路径同一条款：`文件回落路径同口径…` 断言 `activeRoutes` 不含 `llm-deepseek-account`。

边界自查：

- 只改「存在」集合：无 `providerCandidates` / 无 `providerUnavailable` / 无凭据过滤。
- 未改 `routes/state.ts`、状态视图、`src/shared/types.ts`、`tasks.md`；无提交、无 `git add`。
- 无 `TBD` / `TODO` / `FIXME`，无 mock 桩（所有 fixture 均为宿主 `describe()` 真形态投影）。
- 原始输出见 `task-back/impl-13.log`。
