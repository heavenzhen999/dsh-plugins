# 任务 6.3 证据落盘与复核

- spec：`20261217-readme-bilingual-refactor`
- 任务：6.3 证据落盘与复核
- 日期：2026-12-18（Asia/Shanghai）
- 复核时 HEAD：`4aa54605`（全量证据捕获于 `47aaffde` 之后的 6.1 工作区）
- 边界：只写 `task-back/evidence-recheck.md`、`impl-6.3.md`、`review-6.3.md`，追加 `tasks.md` 末尾 `## Implementation Notes` 并更新 `spec.json` 的 `phase`/`evidence`/`updated_at`；不改实现代码、README、主题文档、`package.json` 或规则；不重跑 `pnpm check:all`；不提交。

## 1 证据文件核对

### 1.1 `task-back/validate-full.md`

| 项 | 复核值 |
| --- | --- |
| 行数 | 91 |
| 首行 | `RC: 0 失败清单: 无` |
| 末行 | `0`（退出码） |
| 结论 | `GO`；未满足需求 ID：无 |
| 需求矩阵 | 38 行，38 个唯一 ID（1.1–7.5），无缺失、无重复 |
| sha256 | `7fb058806197e236af9924fe4e410a1dc2c1196c015eb75de35dc55e95a9c266` |

### 1.2 `task-back/check-all.log`（全量原始输出，`.gitignore` 忽略不入库）

| 项 | 复核值 |
| --- | --- |
| 行数 | 1117 |
| 步骤段 | 9（lint、fmt:check、check:repo、check:standards、check:gate、check:git、typecheck、test、build） |
| 末尾 | `check:all 通过（9 项）`；9 个 `ok` |
| sha256 | `8dbdddb7f03916d6c8ca270ac1a6d93f48dd4b5d093b9523a32e5477db8b5f47` |

### 1.3 `task-back/complete-assertion.md`

| 项 | 复核值 |
| --- | --- |
| 行数 | 18 |
| 结论 | `STATUS: VERIFIED`、`CLAIM_TYPE: FEATURE_GO`、`FEATURE_GO` |
| 五要件 | 全量套件 9/9、运行时冒烟 N/A（附范围核对）、需求覆盖 38/38、跨任务集成、设计对齐 |
| sha256 | `f67cc2c20577e5cdf2d593981588528dd3ca402f4a27f4d7c07f453a5e5e24e1` |

## 2 V1、V2 与逐任务评审的同一证据核对

口径：V1 = 6.1 全量套件与覆盖矩阵评审 `review-6.1.md`；V2 = 6.2 完成断言评审 `review-6.2.md`。

| 评审 | 结论 | 引用的证据 | 是否重跑全量 |
| --- | --- | --- | --- |
| V1 `review-6.1.md` | APPROVED | `validate-full.md`、`check-all.log`（9 个步骤段、9 项通过、末尾退出码 0） | 否（仅内联机械核对） |
| V2 `review-6.2.md` | APPROVED | 同一份 `validate-full.md` / `check-all.log`、`complete-assertion.md` | 否（仅 `node scripts/check-repo.mjs` 轻量快检，RC=0） |
| `review-1.md` 至 `review-5.2.md`（14 份逐任务评审） | 全部最终 APPROVED（`review-4.8` 初评 REJECTED 后整改复评通过；`review-5.2` 整改后通过） | 各自任务的 `impl-*.md` 与集成证据（5.1/5.2），不引用 6.1 全量证据 | 否；任务阶段均只跑任务级检查/门禁段 |

说明：任务 6.1 的 `pnpm check:all` 是本次任务级全量套件的唯一执行并落盘为 `check-all.log`；V1/V2 引用的正是同一份 `check-all.log` 与 `validate-full.md`，未各自重跑。当前 HEAD 4aa54605 相对全量证据基线 47aaffde 仅新增 `.kiro/specs/` 证据/任务文件，受保护路径 diff 为 0 文件，证据保持新鲜。

## 3 新鲜度、路径复跑与写入

- `git diff --name-only 47aaffde..HEAD` = 仅 `.kiro/specs/20261217-readme-bilingual-refactor/` 下 `impl-6.1.md`、`review-6.1.md`、`validate-full.md`、`tasks.md`（6.1 提交）及之后 6.2 的 `complete-assertion.md`、`impl-6.2.md`、`review-6.2.md`、`tasks.md`；无产品文件。
- 全量套件命令与路径写回 `spec.json.evidence`：`validation: task-back/validate-full.md`、`completion: task-back/complete-assertion.md`、`recheck: task-back/evidence-recheck.md`；同时写入 `tasks.md` 末尾 `## Implementation Notes`。
- 按路径复核：`pnpm check:all` 的结果为 9/9、步骤数 9、`RC=0`；`validate-full.md` 首行/末行满足证据格式；`check-all.log` 原始输出 9 项 `ok` + `check:all 通过（9 项）`。本次复核未重跑全量套件。
- 任务 6.3 不修改任何产品文档或代码；收尾后 `tasks.md` 中 1、2.1–2.2、3、4.1–4.8、5.1–5.2、6.1–6.3 全部为 `[x]`。
