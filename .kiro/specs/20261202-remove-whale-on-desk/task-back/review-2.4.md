---
STATUS: APPROVED
TASK: 2.4
RC: 0
EVIDENCE: task-back/review-2.4.log
---

## 机械检查

| 检查 | 结果 |
| --- | --- |
| `grep -rn 'whale' packages/*/src packages/*/tests --include=*.ts --include=*.tsx \| wc -l` | `HITS=0` |
| `pnpm check:repo` | `REPO_RC=0`（23 段 / 9 包（插件包 8 + 源码直出共享库 1）） |
| 命令总退出码 | `RC=0`（原始输出：`task-back/review-2.4.log`） |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（6 文件 0 命中） |
| 硬编码密钥 | CLEAN（仅 i18n 文案里的 “Personal Access Token” 字样，非凭据） |
| 边界 C4 | WITHIN：2.4 面 = 6 个注释文件；`git diff --numstat` 各文件仅 1–2 行增删；README/docs/shared/锁文件/删包改动属 2.1–2.3 既有面，未混入 2.4 |
| 代码面 | CLEAN：6 处 diff 均在 `/** */` 注释内，无逻辑、无 import、无导出变化 |
| RED 阶段 | N/A（纯注释文本；实现者记录改前 `HITS=4`） |
| 重定向目标 | `packages/dsh-ui-plus/src/client/index.ts`、`packages/dsh-git-worktree/tests/behaviors/config.spec.ts` 均 `test -f` 通过、包名 0 命中、形态同类（client 入口 / config schema 契约 spec） |

## 发现

1. **Important（阻塞）** `packages/dsh-open-design-mcp/src/client/i18n/index.ts:12-13`：改后的枚举仍是假陈述。
   - `dsh-think-zh-expand` 在本仓不存在：workspace 只有 `packages/*` 下 9 个包，`test -d packages/dsh-think-zh-expand` 失败，`git ls-files` 亦无该路径。读者按该条目找不到任何文件 → 违反 requirement 3.2「所指文件应当存在」与 tasks.md 2.4「6 处注释所指文件全部存在 / 不留悬空指向」。
   - 逐项复核的键数也不成立：`dsh-open-in-editor` 实为 **60** 键（非 81，`KEY` 块逐行计数，且全部点分）；`dsh-ui-plus` 实为 **10** 键（非 3），其中 `badgeCopyDone` / `badgeCopyFailed` 为裸驼峰，不满足「全部键都点分」；漏列真正全点分的 `dsh-prompt-hub`（**47** 键）。
   - 因此「仓内全部键都点分的包实为 4 个」为假：现存满足条件的实为 **3** 个（`dsh-figma-mcp` 18 / `dsh-open-in-editor` 60 / `dsh-prompt-hub` 47）。实现者 CONCERNS ② 的「5→4 属必要校正」只对齐了枚举条数，未对齐事实；本次编辑正是改这一句，留下悬空条目与错误计数。
   - 备注：`dsh-think-zh-expand` 的缺失与 81/3 两处旧数早于本任务（design.md:163 只授权「删该包条目」），属 design/tasks 与现状的缺口；但 2.4 的可观察完成以「所指文件全部存在」为判据，故仍需在本任务内改正，或由控制器先改 design/tasks 明确豁免并另立跟进项。
2. **Suggestion（不阻塞）** `packages/dsh-figma-mcp/src/client/i18n/index.ts:129`：「与 ui-plus 同款」——`dsh-ui-plus` 明确**不声明** `LocaleNamespaceMap`（`packages/dsh-ui-plus/src/client/index.ts:38`），该比较只在「NS = 包名」这一属性上成立，作为「座位声明」的同款示例会误导。若保留此半句，建议改指确有该声明的 `dsh-open-in-editor/src/client/index.ts:53`、`dsh-cost-panel/src/client/index.ts:42` 或 `dsh-session-notification/src/client/index.ts:65`。
3. **FYI（已核实非缺陷）** 另三处删名均无悬空：open-in-editor 的 `figma-mcp / git-worktree` 两包都具 NOOP disposer；session-notification 的「dsh-ui-plus 同名替身」为仓内既有说法（`packages/dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx:59` 同句），ui-plus 的卡测试确有同形 scope 替身（`makeScope`）。

## 整改（REJECTED）

1. 改 `packages/dsh-open-design-mcp/src/client/i18n/index.ts:12-13`，把枚举校正为实测值，例如：「仓内**全部键都点分**的包实为 3 个——`dsh-figma-mcp`（18 键）、`dsh-open-in-editor`（60）、`dsh-prompt-hub`（47）；`dsh-ui-plus` 另有 2 个裸驼峰键（`badgeCopyDone` / `badgeCopyFailed`）」。删去 `dsh-think-zh-expand` 条目（包不存在），使数字、条目、实际三者一致；改后重跑 `test -e` 逐项与 `pnpm check:repo`。
2. 若控制器判定该项超出 2.4 的 C4 授权（design.md:163 仅写「删该包条目」），须先改 design/tasks 明确豁免并另立跟进项；未豁免前不得以「既有陈旧」为由保留悬空条目与错误计数。
3. （可选）按发现 2 改写 figma-mcp i18n 的「与 ui-plus 同款」半句或改指确有 `LocaleNamespaceMap` 声明的包。

## 过程记录

- 自行重跑验收命令（未采信实现者报告）：`HITS=0`、`REPO_RC=0`、总 `RC=0`，落盘 `task-back/review-2.4.log`。
- 逐处读 `git diff -- packages/`：6 处仅注释文字；两处路径重定向分别 `test -f` 通过；逐处核对是否留下悬空半句。
- 逐项实读枚举键集：`awk`/`grep` 取各包 `src/client/i18n/index.ts` 的 `KEY` 块计数与点分性；`test -d packages/dsh-think-zh-expand` 失败。
- 同形核对：`dsh-ui-plus/src/client/index.ts`（registerPluginLocale + 自有设置卡）与 `dsh-git-worktree/tests/behaviors/config.spec.ts`（config schema 契约）均为同类文件；目标文件内 `whale` 0 命中。
- 排除项：`CaseRecord` 之外无改动；`git status` 中 README/shared/锁文件/删包属 2.1–2.3 既有面。

## 复评（轮 2）

- 触发：实现者按轮 1 FINDINGS 1 重写 `packages/dsh-open-design-mcp/src/client/i18n/index.ts:12-16`。
- 机械复跑（自行执行，未采信报告）：`HITS=0`；`pnpm check:repo` → `REPO_RC=0`（23 段 / 9 包（插件包 8 + 源码直出共享库 1））；`pnpm -C packages/dsh-open-design-mcp test` → `TEST_RC=0`（20 文件 / 224 用例通过）；总 `RC=0`。落盘 `task-back/review-2.4.log`（`ROUND=2`）。
- 改动面：`git -c core.quotePath=false diff` 仅 `:12-16`（5 增 / 4 删）；其余五个 2.4 文件的 `--numstat` 与轮 1 相同（1/2、1/1、1/1、1/1、1/1），无新改动。
- 上轮四处错处复核（逐项实测）：`dsh-think-zh-expand` 已删；`dsh-open-in-editor` 60 键（非 81）；`dsh-ui-plus` 10 键中 8 点分 + 2 裸（`badgeCopyDone` / `badgeCopyFailed`）；`dsh-prompt-hub` 47 键已列入、计数 3。四处均已消除。
- 新句逐项实测（脚本取各包 `KEY` 块，非看注释）：
  - `dsh-figma-mcp` 18 / 18 点分；`dsh-open-in-editor` 60 / 60；`dsh-prompt-hub` 47 / 47。
  - `dsh-git-worktree` 128 键、20 点分 = 10 个 `settings.*` + 10 个 `error.*` ✓。
  - `dsh-cost-panel` 102 键、2 点分（`settings.title` / `settings.description`）✓；`dsh-session-notification` 20 键、2 点分（同两键）✓。
  - `dsh-ui-plus` 10 键、8 点分 + 2 裸 ✓。
  - 本包 `dsh-open-design-mcp` 64 键、2 点分（`settings.title` / `settings.status.idle`）+ 62 裸 ✓。
- 仍存问题（阻塞）：「仓内**全部键都点分**的包实为 3 个」在「仓内」字面口径下不完备——`packages/dsh-plugin-shared/src/client/i18n/shell-text.ts` 的 `SHELL_KEY` 为 5 键且全部点分（`settings.title` / `settings.description` / `settings.updated` / `settings.updateFailed` / `settings.loading`），该包（`packages/dsh-plugin-shared`）未被列入，故「仓内」实为 4 个；「其余 5 包」仅在「插件包」口径（3 + 5 = 8）成立。这是轮 1 未点出的既有措辞问题（旧句同样写「仓内」），但本次整段重写后仍为假陈述（数字与条目在「仓内」口径下不一致）。
- 结论：**REJECTED**（仅此一处；其余新句、四处修正、改动面与双门禁均通过）。

## 复评（轮 3 — 终评）

- 触发：实现者按方案 a 只在 `:12` 单行内加入口径限定词；`:14-16` 枚举与数字逐字未动。
- 机械复跑（自行执行）：`HITS=0`；`pnpm check:repo` → `REPO_RC=0`（23 段 / 9 包（插件包 8 + 源码直出共享库 1））；`pnpm -C packages/dsh-open-design-mcp test` → `TEST_RC=0`（20 文件 / 224 用例通过）；总 `RC=0`。落盘 `task-back/review-2.4.log`（`ROUND=3`）。
- 改动面：`git diff -U0` 显示 `:12` 单行由「仓内**全部键都点分**」改为「仓内 8 个插件包中**全部键都点分**」；`:14-16` 与轮 2 逐字相同；其余五个 2.4 文件 numstat 与轮 2 一致，句域外无改动。
- FINDINGS 1（轮 2）闭合：限定词把口径收窄为「8 个插件包」，`dsh-plugin-shared`（`SHELL_KEY` 5 键全点分，属源码直出共享库）不计入；3 + 5 = 8 自洽。实测 8 个插件包 = `dsh-figma-mcp`（18/18 点分）、`dsh-open-in-editor`（60/60）、`dsh-prompt-hub`（47/47）三个全点分，其余 5 包（`dsh-git-worktree` 128/20、`dsh-cost-panel` 102/2、`dsh-session-notification` 20/2、`dsh-ui-plus` 10/8+2 裸、本包 64/2+62 裸）均含裸驼峰，逐项成立。
- 句域内新假陈述：无。`:12-16` 的数字与分布逐项复测成立；「其余 5 包」= 8 − 3，与限定词自洽。
- 控制器已裁定 `dsh-figma-mcp/src/client/i18n/index.ts:129`「与 ui-plus 同款」不在本 spec 面内：保留为 Suggestion（non-blocking），不构成驳回理由；本段之外既有陈旧表述未作为驳回依据。
- 结论：**APPROVED**（2.4 通过；figma-mcp 注释清理另行跟进）。
