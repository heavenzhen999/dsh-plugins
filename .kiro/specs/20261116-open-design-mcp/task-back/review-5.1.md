---
VERDICT: APPROVED
TASK: 5.1（整改第 3 轮后复评，第 4 次评审）
RC: 0
EVIDENCE: task-back/review-5.1.md
---

# 任务 5.1 第 4 次评审（终评）

本轮只判 `validate-full.md:21` 这一句。`HEAD = f4cc1fe`；工作区 `M README.md`、`M design.md` + 三份 untracked 报告。

## 被判句（`:21` 现存原文，逐字取自文件）

> 代码与测试零改动；本票同批改 `README.md` / `design.md`（`README.md` 在该扫描面内，故补跑必要且已补跑；`design.md` 位于 `.kiro/specs/`，不在任何门禁面内，其正确性由人工核对承担，见 §3.5），已补跑 `fmt:check` / `check:repo` / `check:standards` / 本包 `test` 全 RC=0；`lint` / `typecheck` / `build` / `check:git` 不受 md 影响、未重跑；未重跑 `check:all`——其 9/9 只是 `f4cc1fe` 那次提交的证据，**不对当前树的两步（fmt:check / check:repo）背书**

## 发现明细

无 Important / 无 Suggestion 级缺陷。仅一处措辞可选优化（FYI）：`该扫描面` 首次出现时前面的分句尚未列出 `fmt:check` / `check:repo`，指向靠后文补足；写成「`fmt:check` / `check:repo` 的扫描面」更直接。不影响事实与判定。

## 逐条核实（对应本轮三问）

### ① 该句是否与仓库事实一致

**一致，且两半各自可复核。**

- `README.md` 在 `fmt:check` / `check:repo` 面内：`package.json:10` `fmt:check` = `oxfmt --check packages scripts`，包内 README 属 `packages/` 面；`check:repo` 的坐标检查面明含 `packages/<pkg>/README.md`（`scripts/check-repo.mjs:1144`）。故「补跑必要且已补跑」成立。
- `design.md` 位于 `.kiro/specs/`：文件内路径拼写**正确**（`.kiro/specs/`，全文 `kie.ro` 零命中；回执里的 `.kie.ro/specs/` 只是回执笔误，文件无此错）。
- 「`check:all` 的 9/9 只背书 `f4cc1fe`、不对当前树这两步背书」：成立，与本轮 `git status`（2 改 + 3 未跟踪）一致，不再有上一轮那句「git status 空」。

### ② 「不在任何门禁面内」是否完全成立（含 `check:standards` 会不会读 `.kiro/**`）

**完全成立**，九步逐一核过：

| 门禁 | 扫描面 | 是否触及 `.kiro/specs/**` 的 `design.md` |
| --- | --- | --- |
| `lint` | `oxlint … packages scripts` | 否 |
| `fmt:check` | `oxfmt --check packages scripts` | 否（我实跑 624 文件 RC=0，同时单独 `oxfmt --check design.md` 报格式问题——若在面内，两者不能同时成立） |
| `check:repo` | `walk()` 只落 `packages` / `scripts` / `docs/limits`，另有 `REPO_ROOT` 一处但只判**无 `/` 的顶层条目**（`check-repo.mjs:352–355`） | 否 |
| `check:standards` | `docs/standards/README.md` 的登记表与 `docs/standards/**`（`check-standards.mjs:20,41`） | **否**（脚本内无 `.kiro` 引用，也不 walk 规格目录） |
| `check:gate` | `package.json` 的 `scripts` 与 `docs/门禁规范.md`（`check-gate.mjs:2,18`） | 否 |
| `check:git` | 最后一条提交的首行 | 否 |
| `typecheck` / `build` / `test` | `pnpm -r` 逐包（各包 `tsconfig` / `vitest` 面） | 否 |

补充一条结构性事实：`check-repo.mjs:413,431` 写明 `walk()` **跳过点开头的目录**，`.kiro` 是点目录，即使某处全仓 walk 也进不去；`:1139` 另有一段明示「`.kiro/**` 不在判定面」。故这句不是「未查到」的推断，是仓库脚本的既定行为。同时它不会掩盖任何东西：`design.md` 的正确性本就只能由人工核对承担，本票 §3.5 已核（680 行不变、4 行原地注记、38 处引用零漂移）。

### ③ 其余内容是否与上一次评审时一致

**一致，本轮只动了这一句。**

- `validate-full.md` 仍 167 行；末行仍 `退出码：0`；`:58`（6.3 带披露的判定）与 `:111`（25 个 `.ts`/`.tsx` + 1 css、settings 六件）逐字与第 3 次评审时相同。
- `README.md` / `design.md` 未被本轮触碰：`git diff --stat` 仍是 `design.md 8`（4 改 4 行）、`README.md 44`（32+/20−），与第 3 次评审读数逐项相同。
- 未重跑任何门禁与自述一致，且不构成问题：本轮唯一改动是一句叙述，不改变任何被门禁判定的文件内容。

## 历史遗留的最终状态

| 来源 | 内容 | 状态 |
| --- | --- | --- |
| 第 1 轮 I1/I2 | 6.3 披露 7 项遗留；README 陈旧定级 Important 并收口 | 已闭合 |
| 第 1 轮 S1–S5 | 日志行号、条数归因、6.2/5.3 假挂靠、`design.md` 补注 | 已闭合 |
| 第 2 轮 I1/S1/S2 | `:21` 不得称「git status 空」；计数改实测；README 两处未来时 | 已闭合（本轮核对 `rg '将来\|预留\|随首个引用'` 仍零命中） |
| 第 3 轮 I1 | `design.md` 不在门禁扫描面内的表述 | 已闭合（本轮 ② 全表复核） |

票面格式四项仍在位：首行 `RC=0　失败清单：无（九项全 ok）`、末行 `退出码：0`、结论 `MANUAL_VERIFY_REQUIRED`（三选一内）、未满足/未验证/遗留/受阻四类逐项点名。结论与证据自洽：未满足 0 条；未验证 3.1（运行期前缀）；6.3 七项经裁定遗留待控制器裁决；peer 下界与宿主不匹配受阻。

判定：**APPROVED**。本票交付物（`validate-full.md`）可进入收尾；`README.md` / `design.md` 两处文档改动与三份报告随 5.1 提交。
