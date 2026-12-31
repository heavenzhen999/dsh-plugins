RC=0；失败清单：无

# 特性级验证证据 · 20261231-security-criteria-guards

## 验证命令

- 全量门禁：`pnpm check:all` → RC=0；15/15 项通过（lint、fmt:check、check:repo、check:pkg、check:code、check:docs、check:test、check:host、check:client、check:config、check:gov、check:rule-cases、typecheck、test、build）。原始输出落在 `task-back/validate-full.log`。
- 启动冒烟：`PATH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin:$PATH" pnpm smoke` → RC=0；8 个 bundle 包产物齐全、8 个条目进入 roster、零未激活条目、服务启动且 HTTP 根路径 303（dsh 0.4.0-rc.2）。
- 占位标记扫描（本特性实现与文档面）：`TBD|TODO|FIXME|HACK|XXX` 0 命中。
- 凭据扫描（本特性实现与文档面）：无硬编码凭据；唯一命中 `scripts/check/r-host/r-host-credential-egress.mjs:40` 的 `field.schema?.secret === true` 是对 schema 真源的静态谓词，不携带凭据值。
- 证据新鲜度：上述门禁在最后一次代码改动（`02a14c2`）之后运行；之后仅写入本验证文件与任务勾选，不再改实现代码。

## 需求覆盖矩阵（28/28）

| 需求 | 实现位 | 测试 / 验证位 | 状态 |
| --- | --- | --- | --- |
| 1.1 | `docs/standards/06-主机运行时.md:120` | header/clause 一致性：`pnpm check:gov`；`pnpm check:all` RC=0 | 覆盖 |
| 1.2 | `scripts/check/r-host/r-host-credential-egress.mjs:80,134` | `scripts/rule-cases/r-host-credential-egress.cases.mjs:16-20`；`pnpm check:rule-cases` | 覆盖 |
| 1.3 | `scripts/check/r-host/r-host-credential-egress.mjs:134-160` | `scripts/rule-cases/r-host-credential-egress.cases.mjs:22-26` | 覆盖 |
| 1.4 | `scripts/check/r-host/r-host-credential-egress.mjs:93-131` | `scripts/rule-cases/r-host-credential-egress.cases.mjs:28-34` | 覆盖 |
| 1.5 | `scripts/check/r-host/r-host-credential-egress.mjs:32-77` | `pnpm check:host` 7 项零违规；`task-back/review-2.md` 复验无 secret 包不误报 | 覆盖 |
| 1.6 | `docs/standards/06-主机运行时.md:122`；`docs/门禁规范.md:39` | `scripts/check/r-host/r-host-credential-egress.mjs:5` 规则头；`pnpm check:gov` | 覆盖 |
| 1.7 | `docs/standards/06-主机运行时.md:122` | 条款保留行为要求；review-2 复验 | 覆盖 |
| 2.1 | `scripts/check/r-host/r-host-default-schema.mjs:121` | `scripts/rule-cases/r-host-default-schema.cases.mjs:17-34`；`pnpm check:host` | 覆盖 |
| 2.2 | `scripts/check/r-host/r-host-default-schema.mjs:121-149` | 仓内 `ConfigSchema({})` 经 `pnpm check:host` 零违规；review-3 复验 | 覆盖 |
| 2.3 | `scripts/check/r-host/r-host-default-schema.mjs:88,179` | `scripts/rule-cases/r-host-default-schema.cases.mjs:7-15`；`pnpm check:host` | 覆盖 |
| 3.1 | `scripts/oxlint-plugin-dsh/r-test-isolation.mjs:111-129` | `scripts/rule-cases/r-test-isolation.cases.mjs:14-18,41-45`；`pnpm lint` | 覆盖 |
| 3.2 | `scripts/oxlint-plugin-dsh/r-test-isolation.mjs:94-103,119-129` | `scripts/rule-cases/r-test-isolation.cases.mjs:26-30`；`pnpm lint` | 覆盖 |
| 3.3 | `scripts/oxlint-plugin-dsh/r-test-isolation.mjs:83-90` | `scripts/rule-cases/r-test-isolation.cases.mjs:32-36`；`pnpm lint` | 覆盖 |
| 3.4 | `scripts/oxlint-plugin-dsh/r-test-isolation.mjs:84-131` | 全仓 `pnpm lint` 零违规；review-4 复验期望值/临时目录放行 | 覆盖 |
| 3.5 | `docs/standards/05-测试与能力降级.md:90` | `scripts/oxlint-plugin-dsh/r-test-isolation.mjs:9`；`pnpm check:gov` | 覆盖 |
| 3.6 | `docs/standards/05-测试与能力降级.md:91`；`docs/门禁规范.md:40` | 规则头 `:10`；review-4 三处口径一致 | 覆盖 |
| 4.1 | `scripts/check/r-gov/r-gov-retired-annotation.mjs:92-113` | `scripts/rule-cases/r-gov-retired-annotation.cases.mjs:8-12`；`pnpm check:gov`、`check:rule-cases` | 覆盖 |
| 4.2 | `scripts/check/r-gov/r-gov-retired-annotation.mjs:115-117` | `scripts/rule-cases/r-gov-retired-annotation.cases.mjs:13-18`；`pnpm check:gov`、`check:rule-cases` | 覆盖 |
| 4.3 | `docs/standards/10-规则治理与提交.md:67` | `scripts/base/ast/standards.mjs` 未改动；review-5 复验条款内 `retired=true` | 覆盖 |
| 4.4 | `scripts/check/r-gov/r-gov-retired-annotation.mjs:92-117` | `pnpm check:gov` 零误报；review-5 复验双反引号与跨行引述 | 覆盖 |
| 5.1 | `docs/standards/04-文档与注释.md:30` | `scripts/rule-cases/r-docs-comment-references.cases.mjs:20-24`、`scripts/rule-cases/r-docs-comment-references-style.cases.mjs:18-22` | 覆盖 |
| 5.2 | `scripts/rule-cases/r-pkg-entry-index-file.cases.mjs:52-58` | `pnpm check:pkg`、`pnpm check:rule-cases`；review-6 隔离实跑 | 覆盖 |
| 5.3 | 三份负例均只制造目标分支 | `pnpm check:rule-cases` 111 文件；review-6 逐例核对 | 覆盖 |
| 5.4 | `docs/standards/04-文档与注释.md:30`；`scripts/oxlint-plugin-dsh/r-docs-comment-references.mjs:7` | `docs/todo/20261206-S1范围重算.md:99-115` 回填 A15①/A17；`pnpm check:docs` | 覆盖 |
| 6.1 | 四个规则组件与对应 `scripts/rule-cases/` 负例 | `pnpm check:rule-cases` RC=0；逐任务评审 2–6 APPROVED | 覆盖 |
| 6.2 | `docs/门禁规范.md:38-40`；规则头与门禁登记 | `pnpm check:gov` 152 条规则；`pnpm check:docs` 12 项 | 覆盖 |
| 6.3 | 全量门禁与合法存量代码 | `pnpm check:all` 15/15；`pnpm smoke` RC=0 | 覆盖 |
| 6.4 | 新规则未产生未处理违规，无需越界迁移 | `pnpm check:all` RC=0；改动文件清单与 design 文件面比对一致 | 覆盖 |

未满足项：无。

## 跨任务一致性、集成与设计对齐

- 跨任务一致性：每条规则的标准条款、规则头、门禁登记与负例已同步；`pnpm check:gov` 验证规则头与条款逐字一致，`pnpm check:rule-cases` 验证每条规则存在同名负例并命中。注释条款（`04-文档与注释.md:30`）与 TS 规则头（`r-docs-comment-references.mjs:7`）逐字一致。
- 跨任务集成：任务 2–6 的产物在默认检查集注册：`scripts/check/r-host/index.mjs` 导入 `rHostCredentialEgress` 并保留 `rHostDefaultSchema`；`scripts/check/r-gov/index.mjs` 导入 `rGovRetiredAnnotation`；`r-test-isolation` 在原 oxlint 插件内扩展且 `.oxlintrc.json` 已有启用项。共享助手 `collectFieldNames`、`analyzeConfigSchema`、`parseMarkdown` 的依赖方向均为规则 → base，无反向导入。
- 设计对齐：6 个设计组件均落地（CredentialEgressRule、DefaultSchemaRule、TestIsolationRule、RetiredAnnotationRule、RuleCaseSuite、StandardsAndRegistry）；本特性全部改动路径均在 design 的 File Structure Plan / Modified Files 中可找到同名声明；Out of Boundary（运行时凭据加密、UI、其他 spec、通用数据流引擎）未改。
- 边界审计：`git diff a96eced..HEAD` 的 22 个非 spec 文件全部位于规则、负例、标准、门禁/维护说明与旧核查登记；无孤儿代码、无包源码改动、无其他 spec 文件改动；无 `_Blocked:_` 任务。
- 逐任务评审：任务 2–6 的 `task-back/review-2.md` 至 `review-6.md` 均为 `VERDICT: APPROVED`，阻塞项均已闭环。

## Validation Report

- DECISION: GO
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm check:all` RC=0，15/15 项）
  - TBD/TODO grep: CLEAN（实现与文档面 0 命中）
  - Secrets grep: CLEAN（无硬编码凭据；唯一命中为 schema 真源谓词）
  - Smoke boot: PASS（`pnpm smoke` RC=0，8 个 bundle、零未激活、HTTP 303）
- INTEGRATION:
  - Cross-task contracts: PASS（注册入口、规则头、负例、门禁登记一致）
  - Shared state consistency: PASS（无共享可变状态改动；schema/标准均为只读输入）
  - Boundary audit: PASS（改动均在声明文件面内，无越界）
- COVERAGE:
  - Requirements mapped: 28/28 sections covered
  - Coverage gaps: 无
- DESIGN:
  - Architecture drift: 无
  - Dependency direction: 无违规（规则层仅依赖 base 助手）
  - File Structure Plan vs actual: 一致（全部改动文件在 design 中有声明，MISSING_FLAG=0）
- OWNERSHIP: LOCAL
- UPSTREAM_SPEC: N/A
- BLOCKED_TASKS: 无
- REMEDIATION: 无

## Verification Result

- STATUS: VERIFIED
- CLAIM_TYPE: FEATURE_GO
- CLAIM: `20261231-security-criteria-guards` 全部任务 1–6 与特性级验证完成，可作为本 feature 的交付依据
- EVIDENCE: 本文件；`task-back/validate-full.log`；`pnpm check:all` RC=0；`pnpm smoke` RC=0；任务 2–6 逐任务评审均 APPROVED
- GAPS: 无
- NOTES: 本次证据由 V1（覆盖与集成）、V2（FEATURE_GO 断言）共同读取，未重复运行全量门禁

验证证据路径：`task-back/validate-full.md` ｜ RC=0 ｜ 失败清单=无

0
