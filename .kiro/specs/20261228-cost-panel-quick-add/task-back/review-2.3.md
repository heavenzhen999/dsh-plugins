---
VERDICT: APPROVED
TASK: 2.3
RC: 0（独立复跑：本包 `typecheck` RC=0；全包 `test` 89 文件 / 2118 例 RC=0；新 spec 单文件 52 例 RC=0；`oxfmt --check`、`oxlint --deny-warnings`、`check:repo`、`check:code`、`check:test`、`check:docs`、`check:host` 均 RC=0）
EVIDENCE: task-back/impl-2.3.log、task-back/impl-2.3.md、`git status --porcelain`、`src/host/behaviors/quick-add.ts` 与 `tests/host/behaviors/quick-add.spec.ts` 全文
---

## FINDINGS

### 机械检查

| 项 | 结论 | 依据 |
| --- | --- | --- |
| 回归安全 | PASS | 独立复跑 `pnpm -C packages/dsh-cost-panel test` → `89 passed / 2118 passed`，RC=0；`typecheck` RC=0；落盘证据 `impl-2.3.log:80-88` 同数同码 |
| 无残留占位标记 | CLEAN | 两个改动文件 `TBD\|TODO\|FIXME\|HACK\|XXX` 0 命中 |
| 无硬编码密钥 | CLEAN | 密钥模式 0 命中；唯一 `password` 出现在 `quick-add.ts:63` 的 `parsed.password !== ''` 判定，非明文 |
| 静态检查 | PASS | `oxfmt --check` / `oxlint --config .oxlintrc.json --deny-warnings` 对两文件 RC=0；`check:repo`/`code`/`test`/`docs`/`host` 全 RC=0 |
| 边界遵守 | WITHIN | 改动面仅新增 `src/host/behaviors/quick-add.ts`、`tests/host/behaviors/quick-add.spec.ts`；`git status --porcelain` 无其它被改文件，`tasks.md` 未动，2.3 勾选仍为 `[ ]`，未提交 |
| 边界审计 | CLEAN | 仅 `import type` 引 `harness-providers.ts` 类型（无运行时依赖 discovery 行为）、无 client 导入、未接线 `/state`（属 2.5）、无新增耦合或共享所有权 |
| RED 阶段证据 | VERIFIED | `impl-2.3.log:1-27`：`FAIL … Cannot find module '../../../src/host/behaviors/quick-add.ts'`、`Test Files 1 failed`。新增模块类任务以「模块不存在」为 RED 合理，且非用例笔误 |

### 判断检查

- **用户裁决硬约束（官方按身份、不触地址）**：满足。`quick-add.ts:116` 为 `officialKindOf(providerId) ?? matchEndpointKind(baseUrlById.get(providerId) ?? null)`，`??` 短路使官方分支连 `baseUrl` 查表都不发生（`buildQuickAddSuggestions` 内无对官方 id 的地址读取/校验路径）。测试 `quick-add.spec.ts:60-101` 用四种改写（中转地址、`http`、空串、非法串、指向别家官方端点）锁定六条官方 id 的匹配结果不变，属可判别的真断言而非镜像。
- **自定义端点精确匹配与规范化**：`OFFICIAL_ENDPOINT_RULES` 与 design/requirements 的裁决表逐字一致（deepseek `https://api.deepseek.com`；openrouter `/api/v1`；command-code `/provider/v1`；opencode-go `zen/go/v1` + `inference/go/v1`），且**无** open-design 地址规则。`normalizeEndpointBase` 只收 `https:`、拒凭据/query/hash、主机小写与默认端口由 URL 解析归一、路径去尾斜杠，比较按「协议+主机+路径」全等（无包含/前缀）。`:169-196` 覆盖尾斜杠、主机大小写、`:443`、协议降级、查询串、片断、子路径、非默认端口、未知主机、中转/自建网关与非法 URL；合法端点（`it.each` 五条）全部正向命中，无过窄误伤。
- **候选资格与顺序**：`occupied`（任意实例，含损坏实例，`projectInstance` 已在读面归一旧 id）先于匹配判定，与 design 的匹配判定流程图（Exists → Official → Url → Exact）同序；只遍历候选表、`emitted` 保证同 id 至多一条、输出顺序等于候选表顺序（`spec:246-258` 用乱序输入锁定）。不可作新增候选的通道由候选表承担过滤（design 明确 matcher 不包揽凭据过滤），`spec:234-244` 断言不在候选表者不进建议。
- **纯函数约束**：无 I/O、无网络、无凭据读取、不返回地址；返回字段仅 `providerId` / `label` / `kind`（`spec` 逐条 `toEqual` 全对象断言，多出字段会失败）。
- **非法输入**：`Array.isArray` 兜底 + 逐项类型守卫 + `new URL` try/catch，空输入、空/空白 id、`null` 字段、非数组字段、冻结数组均不抛错（`spec:271-306`）。
- **RED/证据一致性**：任务点名的三项（全包 2118 例、typecheck、oxfmt/oxlint RC=0）与 log 尾部一致；两处旁证与 log 不符，见发现 1。

### 发现

1. **Suggestion｜报告与自身 log 的两处不一致（不阻塞，事实已由本评审复跑证实）**：① `impl-2.3.md:21` 称「`pnpm check:repo` / `check:code` / `check:test` 均 RC=0」，而 `impl-2.3.log:71-76` 记录的是 `CHECK_REPO_RC=1`（`MODULE_NOT_FOUND`，命令写成了不存在的 `scripts/check-repo.mjs`；真源是 `scripts/check/r-repo/index.mjs`），log 内没有这三条 RC=0 的记录；② 报告 `:19` 称单文件 GREEN 52 例，`log:34` 的 GREEN 段是 50 例（其后又补 2 例；最终文件确为 52 例）。本评审已独立复跑：三命令 RC=0、单文件 `52 passed`、全包 `2118 passed`，故结论不受影响；建议在 4.1 证据收口时把命令与例数改为与 `.log` 一致，避免同一事实两处口径。
2. **Suggestion｜多命中分支的验证层级**：默认端点表各主机互不重叠，「一地址命中多方案」在 `buildQuickAddSuggestions` 路径上不可达，当前经 `matchEndpointKind` 注入重叠规则表验证（`spec:198-205`，实现者已在 CONCERN 记录）。建议补一条默认表级断言（`OFFICIAL_ENDPOINT_RULES` 规范化后 endpoint 唯一），把「扩表不得引入歧义」用机械检查固定下来；不改判。
3. **FYI｜官方候选不在通道快照内仍命中**：与 design 流程图（官方分支先于地址分支、只看身份）一致，属实现者自报的有意语义，当前未写测试固定。真实链路中候选恒来自同一快照，无功能风险；仅提示该边界未被锁定。
4. **FYI｜依赖清单表述**：`quick-add.ts` 从 `shared/types/index.ts` 取 `ChannelId` / `ConfigProviderInstance` / `ConfigProviderKind`，design 的 Allowed Dependencies 只点名 `shared/protocol.ts` 与 `shared/constants.ts`；但 Service Interface 本身就用到这三个同域类型名，属等价允许，不构成边界外依赖。

## REMEDIATION

无（发现 1、2 为建议项，不影响接受；2.3 无 Critical / Important 级缺陷）。

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.3 (P) Host 快速添加匹配规则（_Boundary: QuickAddMatcher_）
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel test` → 89 files / 2118 tests，RC=0；`pnpm exec vitest run tests/host/behaviors/quick-add.spec.ts --maxWorkers=1` → 52 passed，RC=0）
  - TBD/TODO grep: CLEAN（0 matches）
  - Secrets grep: CLEAN（0 matches）
  - Static checks: PASS（`tsc --noEmit` RC=0；oxfmt `--check` RC=0；oxlint `--deny-warnings` RC=0；`check:repo`/`check:code`/`check:test`/`check:docs`/`check:host` RC=0）
  - Boundary: WITHIN（仅新增 `src/host/behaviors/quick-add.ts` 与 `tests/host/behaviors/quick-add.spec.ts`；未改 tasks.md、既有发现/候选/实例实现与 `/state`；未提交）
  - Boundary audit: CLEAN（host 纯模块，type-only 依赖、无 client 导入、无隐藏耦合）
  - RED phase: VERIFIED（模块缺失 `Cannot find module`，RC=1）
- FINDINGS:
  1. 官方分支经 `??` 短路完全不读地址，六条官方 id 的四种地址改写均不改变匹配，符合用户裁决硬约束。
  2. 端点表与 requirements/design/research 的裁决逐字一致，Open Design 无地址规则；规范化与精确匹配的排除面覆盖任务点名的全部情形。
  3. 候选资格（任意实例即排除、只取候选表、顺序保持、同 id 去重）与 design 匹配判定流程同序；非法输入不抛错。
  4. 报告与 log 有两处口径不一致（见发现 1），已由本评审复跑证实事实为 RC=0 / 52 例，不影响结论。
  5. 多命中分支仅经注入规则表验证（见发现 2），建议补默认表不重叠断言。
- REMEDIATION: 无
- SUMMARY: 匹配规则、规范化边界、候选资格与顺序均与已批准 spec 和用户裁决一致，纯函数边界干净、证据可复现，建议性发现不影响接受。
