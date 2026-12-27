---
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md, task-back/impl-2.1.log, task-back/impl-2.1-red.log
---

## 变更事实（独立核实）

`git status --porcelain`：4 个已修改文件（`src/client/contracts/slot-names.ts`、`src/client/index.ts`、`tests/client/contracts/slot-names.spec.ts`、`tests/client/contracts/client-entry.spec.ts`）+ 未跟踪 `task-back/`；无暂存、无提交（HEAD `f2791c67`）；`tasks.md` 与 HEAD 无差异、任务 2.1 复选框仍为 `- [ ]`。改动面与 `_Boundary:_ SharedSlotNames` 一致。

## 逐项复核

| 校验项 | 独立证据 | 结论 |
|---|---|---|
| 追加两常量、最终 13 条 | `slot-names.ts:41,44` 为 `CONVERSATION_HERO_OPTIONS_SLOT='conversation.hero.options'`、`SHELL_OVERLAY_SLOT='shell.overlay'`，均 `as const`；`grep -c '_SLOT ='` = 13 | 通过 |
| 前置 11 条与顺序未动 | 新常量仅追加于 `:38` 的 `CONVERSATION_INPUT_OVERLAY_SLOT` 之后，前 11 行逐行与 HEAD 一致（`git diff` 仅 2 处新增 + 1 处计数注释） | 通过 |
| 13 条两两不同 | 13 个字面量互异；`slot-names.spec.ts` 的 `new Set([...]).size` = 13 断言成立 | 通过 |
| 入口转出、无既有导出丢失 | `index.ts` re-export 列表 +2（按字母序落位），注释改「1 条自持 + 其余 12 条 = 13」；`client-entry.spec.ts` 的 `_SLOT` 导出面断言改为 13 条且逐项列出 | 通过 |
| 覆盖 `CONVERSATION_INPUT_OVERLAY_SLOT` | `slot-names.spec.ts:60` 仍断言其取值；`client-entry.spec.ts` 导出面清单含该键 | 通过 |
| 槽名语义未改、零 import 未破坏 | `slot-names.ts` 全文无 import、无运行期逻辑 | 通过 |
| 未越界改 README/limits | `git diff` 无 `README.md`、`docs/limits/**` | 符合任务口径（4.1 收口） |

机械检查（本评审独立执行，单 CPU、只跑受影响单文件）：

- `pnpm -C packages/dsh-plugin-shared typecheck` → RC=0（日志尾部仅 `$ tsc --noEmit`，无诊断）。
- 单文件复核 `vitest run tests/client/contracts/{slot-names,client-entry}.spec.ts --maxWorkers=1` → RC=0，2 文件 / 20 用例通过；全量证据取 `task-back/impl-2.1.log`（RC=0，23 文件 / 329 用例），未重跑全量。
- `oxlint --deny-warnings` + `oxfmt --check`（4 个改动文件）→ RC=0/0；`node scripts/check-repo.mjs slots`（`R-1-CL-SLOT-1` 所辖段）→ RC=0。
- 占位标记 grep（TBD/TODO/FIXME/HACK/XXX）：0 命中；密钥模式 grep：0 命中（`client-entry.spec.ts:91` 的 `token` 为导出面正则里的既有词，非凭据）。

## 需求与边界

- 需求 6.1 前半（两槽名由共享常量表唯一登记并公开导出）由本任务交付且成立；后半（消费包只 import 常量、不出现字面量）属 2.2/3.1，非本任务。
- 需求 1.1 / 3.1 属运行时呈现结论，本任务在 `design.md:242` 追溯表里只承担 `SharedSlotNames` 一侧（常量与导出）；两处注册点由后续任务验证，此处不预支。
- 边界审计：无隐藏耦合、无跨包改动、未把下游行为推入上游；`design.md:163-165` 与 `design.md:303-308` 规定的结构与字面量逐字一致。

## Findings

1. `FYI` — `tests/client/contracts/client-entry.spec.ts` 未出现在 `design.md:165` 的文件清单里，但它是入口导出面的既有钉值测试（旧断言「只导出当前 11 条」），不加必红；改动限于 +2 键与一条取值断言，仍属 `SharedSlotNames` 的导出面，非越界。
2. `Suggestion` — 新增的入口用例 `'经 client 入口导出 hero 选项与根级浮层两槽名'` 复述了 `slot-names.spec.ts` 已钉的两个字面量；导出面清单用例本身已证明两常量可从入口取得。若要减冗余，此处只需保留清单断言。
3. `FYI` — `impl-2.1-red.log`（00:59:08）跑的是 `slot-names.spec.ts` 的中间稿（16 用例，含「登记 CONVERSATION_HERO_OPTIONS_SLOT」「槽名模块共导出 13 条两两不同常量」），交付稿为 15 用例的合并形态。RED 的 4 条失败（13 vs 11、两常量 `undefined`、入口缺两键）与交付断言语义一一对应，RED 实质成立，只是日志不对应交付文件的逐字形态。
4. `FYI` — 字面量 `conversation.hero.options` 无法被已安装类型包交叉验证：`node_modules` 内 `@deepseek-ai/dsh-client-ui-conversation@0.1.1-rc.2` 的 `contract/slots.d.ts` 只声明 `hero.workspace` / `hero.brand.mark` / `hero.agentPreset`；依据来自 `research.md:23` 对运行宿主 0.2.2-rc.2 `contract/slots.ts:300` 的实测。该点最终由需求 7.5 的实机确认兜底，不在本任务判据内。
5. `FYI` — 共享 `README.md:44` 仍写「十一条」，按 `tasks.md` 任务 2.1 正文明确留给 4.1，不构成需求 6.3 在本任务的缺口。
6. `FYI` — `impl-2.1.md` 首段 `STATUS: DONE` 与派发回执的 `READY_FOR_REVIEW` 不一致，对结论无影响。

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.1
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复核 `typecheck` RC=0、受影响 2 文件 20 用例 RC=0；全量证据 `task-back/impl-2.1.log` RC=0，23 文件 / 329 用例）
  - TBD/TODO grep: CLEAN（4 文件 0 命中）
  - Secrets grep: CLEAN（0 命中）
  - Static checks: PASS（oxlint RC=0、oxfmt RC=0、`check-repo slots` RC=0）
  - Boundary: WITHIN（4 文件全在 `packages/dsh-plugin-shared` 的槽名常量/导出/测试面；无 README/limits、无 `tasks.md`、无提交）
  - Boundary audit: CLEAN（常量结构与字面量逐字合于 `design.md:163-165`、`303-308`；无新跨边界依赖）
  - RED phase: VERIFIED（13 vs 11、两常量 `undefined`、入口导出面缺两键；日志为测试稿中间形态，见 Findings 3）
- FINDINGS:
  1. `FYI`：`client-entry.spec.ts` 未列入 `design.md:165` 清单，但属入口导出面既有钉值测试、不加必红，仍在 `SharedSlotNames` 内。
  2. `Suggestion`：入口新增用例与 `slot-names.spec.ts` 的取值钉重复，导出面清单用例已足够，可减冗余。
  3. `FYI`：RED 日志对应测试中间稿（16 用例），交付稿 15 用例；失败语义与交付断言一致，RED 实质成立。
  4. `FYI`：`conversation.hero.options` 无法用安装的 rc.2 类型包交叉验证，依据为 `research.md:23` 对运行宿主 0.2.2-rc.2 的实测，最终由需求 7.5 实机确认兜底。
  5. `FYI`：共享 `README.md:44` 仍写「十一条」，由 4.1 收口，非本任务缺口。
- REMEDIATION: 无（APPROVED）；Findings 1–5 均不阻塞，任何后续执行不得借整改改动本任务已落盘证据的结论。
- SUMMARY: 2.1 在既有 11 条槽名表上追加两常量至 13 条并公开导出、钉住取值与唯一性，类型检查与测试经独立复核成立，改动严格限于 `_Boundary:_ SharedSlotNames`。
