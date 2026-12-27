STATUS: DONE
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md

# 任务 3.1 实现回执 · 复核类型与依赖族（9 条）

## 0 结论

9 条全部逐条注入复核完毕：**9/9 报出可定位的载体输出、退出码非 0、还原后工作区干净**，条款文件 9 条均为
「`机械判定。` 首句 + 单行 `已复核——<日期>：<消息段>`」形态，`未复核` 计数 **0**、`已复核——` 计数 **9**、`立据核查` **0**。

全部改动共三条提交（本票自身两条 + 前置已由 lead 落地两条）：

| 提交 | 内容 |
| --- | --- |
| `d6c58b80` | 前 7 条（TYPE-1/2/4/5/6/7/8）加首句 + 单行已复核 + TYPE-2 判定方式载体名修正 |
| `f4ba99c4` | 本票收口：TYPE-3/9 加首句 + 单行已复核（第三族抄法）；`门禁规范.md` §1 TYPE 行载体写实；`docs/todo` 追加裁决结论 |
| `bb20761f` | `inventory.md` 回填 TYPE-3/TYPE-9 清点行（另补记 TYPE-2 已落地） |

前两条裁决（TYPE-3 补开编译开关、TYPE-9 补第三族抄法）及其前置改动由 lead 完成：`d9863dca`（`verbatimModuleSyntax` 第 15 键 + 修 1 处）、`6fced14d`（§1.4-4 第三族）。

## 1 9 条逐条表

注入对象一律是真实仓库文件（开工 `git status --porcelain` 除回执外为空），每例结束用 `git checkout -- <file>` 还原，
复跑同一命令确认零命中。逐例的注入点、原始输出、RC 与还原后 `git status` 输出在 `logs/task-3-1.log`。

| 条款 | 注入的违规形态（注入点） | 命令 / 退出码 | 消息段（逐字抄自当次输出，无位置列、无补编号） | 补判据？ |
| --- | --- | --- | --- | --- |
| TYPE-1 | `packages/dsh-plugin-shared/src/host/i18n/text.ts` 追加 `export function probeAny(value: any): any`（两处 `any` 各报一次） | `pnpm lint` / 1 | `dsh(no-any): 禁止使用 any 类型，改用 unknown 并收窄（R-1-CM-TYPE-1）` | 否 |
| TYPE-2 | 同文件追加 `export const probeNever = (value: unknown): unknown => value as never` | `pnpm lint` / 1 | `dsh(no-as-never): 禁止 as never 断言，改用具名类型收窄（R-1-CM-TYPE-2）` | 否（判定方式载体名已改，见 §2-4） |
| TYPE-3 | `packages/dsh-ui-plus/src/client/index.ts:32` 把相对导入 `import type { ModelCatalogReader, ModelProviderGroupLike, SessionHeaderActionsPropsLike } from './badge/contracts.ts'` 改成值导入 | `pnpm typecheck` / **2** | `TS1484: 'ModelCatalogReader' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.`（同注入另报两个符号，同文案） | 否（载体由 lead 补开开关后成立） |
| TYPE-4 | `packages/dsh-prompt-hub/src/index.ts` 追加 `… from '../../dsh-plugin-shared/src/host/text'`（缺扩展名）与 `… from '../../dsh-plugin-shared/src/host/text.js'`（`.js` 后缀） | `node scripts/check-repo.mjs` / 1 | `R-1-CM-TYPE-4: 相对导入必须带扩展名（TS 源码用 .ts/.tsx）：../../dsh-plugin-shared/src/host/text`；`R-1-CM-TYPE-4: 相对导入不得用 .js 后缀：../../dsh-plugin-shared/src/host/text.js` | 否 |
| TYPE-5 | 同文件追加 `import type { ToolUnit } from '@heavenzhen999/dsh-cost-panel/src/tools/index.ts'` | 同上 / 1 | `R-1-CM-TYPE-5: 插件包之间不得互相依赖：@heavenzhen999/dsh-cost-panel/src/tools/index.ts` | 否 |
| TYPE-6 | `packages/dsh-prompt-hub/src/client/index.ts` 追加 `import type { PromptService } from '../behaviors/prompt-service.ts'` | 同上 / 1 | `R-1-CM-TYPE-6: 浏览器侧面不得 import Node 侧面（../behaviors/prompt-service.ts）` | 否 |
| TYPE-7 | 同文件追加 `import { defineSettingsSlot } from '@deepseek-ai/dsh-client-ui-settings'`（值导入） | 同上 / 1 | `R-1-CM-TYPE-7: 平台包只允许 import type：@deepseek-ai/dsh-client-ui-settings` | 否 |
| TYPE-8 | `packages/dsh-prompt-hub/src/index.ts` 追加 `export default function Bad() {}` | `pnpm lint` / 1 | `dsh(no-default-export): 禁止默认导出，改为具名导出（R-1-CM-TYPE-8）` | 否 |
| TYPE-9 | `packages/dsh-plugin-shared/src/host/i18n/text.ts` 追加 `var probeVar = 1` + `if (probeVar == 1) { debugger }` + `const probeUnusedConst = 2` | `pnpm lint` / 1 | `[Error/eslint(no-var)]: Unexpected var, use let or const instead.`；`[Error/eslint(eqeqeq)]: Expected === and instead saw ==`；`[Error/eslint(no-debugger)]: `debugger` statement is not allowed`；`[Error/eslint(no-unused-vars)]: Variable 'probeUnusedConst' is declared but never used. Unused variables should start with a '_'.` | 否 |

还原与复跑（逐例实测）：

| 例 | 还原后 `git status --porcelain` | 复跑 |
| --- | --- | --- |
| TYPE-1 / 2 / 8 / 9 | 空 | `pnpm lint` RC=0，0 命中 |
| TYPE-3 | 空（只剩回执文件） | `pnpm typecheck` RC=0，`TS1484` 0 残留 |
| TYPE-4 / 5 / 6 / 7 | 空 | `node scripts/check-repo.mjs` RC=0，0 命中 |

TYPE-3 的退出码说明：`tsc` 有诊断时退 2（非 1）；判别力的两条判据——报出可定位标签（`TS1484`）与退出码非 0——都成立。
TYPE-9 另补两例边界探针：`_` 前缀**形参**（`export function probeUnusedArg(_unused: number): void {}`）不报，
条款「`_` 前缀显式声明为忽略」的允许面成立；`_` 前缀模块级 const 会被 `dsh(no-underscore-identifier)`（NAME-7）拦下，
属 NAME-7 与 TYPE-9 的条款交叉，不在本票面。

## 2 三件文案改动（+1 处载体名修正）

只碰 `docs/standards/1-common-类型与依赖.md`。

1. **加首句**：9 条 `**判定方式**：` 之后插 `机械判定。`，其后文字逐字保留（TYPE-2 那一行另有载体名修正，见第 4 点）。
   实测行首：`16/26 机械判定。`pnpm lint` 无 dsh(no-any / no-as-never)…`、`36 机械判定。`pnpm typecheck` 通过…`、
   `46–76 机械判定。`pnpm check:repo`…`、`86 机械判定。`pnpm lint` 无 dsh(no-default-export)…`、`96 机械判定。`pnpm lint` 无 `eslint(no-var)`…`
2. **删本族立据核查**：`grep -c 立据核查` 改前 **0**、改后 **0**——本族本来没有立据核查，删除项为空（不是漏删）。
3. **负例复验单行化**：9 条全部为 `已复核——2026-11-29：<消息段>`，不保留注入配方与核对步骤；消息段按 §1.4-4 三族分别抄（本地规则 3 条、自封装脚本 4 条、工具原生载体 2 条）。
4. **载体名修正（TYPE-2）**：判定方式原文写 `pnpm check:repo`，而 `imports` 段无 TYPE-2 分支；按设计 D7 + 清点表差异列改为 `` `pnpm lint` 无 `dsh(no-as-never)` 报错 ``，与负例复验的实测载体同源。

条款正文一字未改。

## 3 登记面回填

- `inventory.md`：`R-1-CM-TYPE-3` 缺口列「编译开关未开，载体为空，判别力为零」、差异列「已补开 `verbatimModuleSyntax`（`d9863dca`），全仓 1 处 type-only 导入已修」；
  `R-1-CM-TYPE-9` 缺口列「载体有效，但输出不带条款编号、§1.4-4 无对应抄法」、差异列「补第三族抄法（`6fced14d`）」。
  另补记 `R-1-CM-TYPE-2` 的差异列：原只登记「判定方式写 `pnpm check:repo`」的不一致，未记落地，现补「已按本行改为 `pnpm lint`（`d6c58b80`）」。
- `docs/门禁规范.md` §1 的 `R-1-CM-TYPE-` 行：承载载体写实为「`tsc`（`verbatimModuleSyntax` 等编译开关）+ `oxlint`（`dsh(no-any)`、`dsh(no-as-never)`、`dsh(no-default-export)` + 内置 `no-var` / `eqeqeq` / `no-debugger` / `no-unused-vars`）+ `check-repo.mjs` 的 `imports` 段」，状态列仍「已落地」（现在名副其实）。
- `docs/todo/20261026-规范落地差距.md` 的 `verbatimModuleSyntax` 条目：**追加**已裁决结论（补开、提交、typecheck 报错集合变化、全仓只 1 处需改、`R-1-CM-RT-6` 的「固定集与包内覆盖」判据仍在波次 3 待补），条目不删。

## 4 自检

1. **9 例注入**：见 §1 表与 `logs/task-3-1.log`；9 例全部报出可定位标签与消息段、退出码非 0，还原后 `git status` 为空、复跑零命中。
2. **9 条条款**：判定方式行首 9/9 为 `机械判定。`；立据核查 `0 → 0`；负例复验 9/9 为单行已复核形态。
3. **diff 面**：本票两次提交合计只列 `docs/standards/1-common-类型与依赖.md`、`docs/门禁规范.md`、`docs/todo/20261026-规范落地差距.md`、`.kiro/specs/20261129-standards-enforcement/inventory.md`；注入过的 3 个源文件均不在 diff 内；`scripts/**` 零改动。
4. **计数**：`grep -c 未复核` = **0**；`grep -c 已复核——` = **9**；`grep -c 机械判定。` = **9**；`grep -c 立据核查` = **0**。
5. **门禁**：`pnpm check:standards` RC=0、`pnpm lint` RC=0、`node scripts/check-repo.mjs` RC=0、`node scripts/check-git.mjs` RC=0；`pnpm check:all` 9 项全 ok、`FINAL_RC=0`（结束时间 `2026-11-29T21:29:36+08:00`；两次提交的 pre-commit 钩子内各再跑一遍，同为 9/9）。
6. **提交与工作区**：两条提交（`f4ba99c4` 规则面、`bb20761f` 清点行），提交首行 scope 均为 ASCII；`git status --porcelain` 现只剩未入库的回执文件（`logs/` 不入库）。

## CONCERNS

1. **原 C-1（TYPE-3 零载体）——已裁决并落地**：用户裁决「补开编译开关」，lead 以 `d9863dca` 把 `verbatimModuleSyntax` 加进根 `tsconfig.base.json` 成第 15 键并修完全仓唯一 1 处（`dsh-ui-plus` 的 `ConfigValues`）。本票复核确认载体真的判得动：相对导入的纯类型符号改值导入后 `pnpm typecheck` 报 3 处 `TS1484`、退出码 2；还原后 RC=0。
2. **原 C-2（§1.4-4 两族盖不住三类载体）——已裁决并落地**：lead 以 `6fced14d` 补第三族「工具原生载体」（oxlint 内置抄 `[Error/eslint(<规则名>)]` + 消息正文，`tsc` 抄 `TS<码>` + 消息正文；编号按规则名 / 诊断码到归属表定位，不得补编号）。本票按此抄写 TYPE-9 四个标签与 TYPE-3 的 `TS1484`，均未抄位置列、未补编号。**波次 3 的 `R-1-CM-RT-15`（`pnpm fmt:check`）现在有了可依据的抄法**，开工时按同一族处理即可。
3. **TYPE-7 的 tsc 半边对该条不构成判据（保留）**：值导入**存在**的平台包符号时 `pnpm typecheck` 是绿的，判定力全在 `check-repo.mjs` 的 `imports` 段；判定方式里保留的「`pnpm typecheck` 通过」只是零态附带断言。按「不顺手改条款措辞」未动，登记备查。
4. **TYPE-9 与 NAME-7 的条款交叉（保留）**：`_` 前缀在模块级声明上被 `dsh(no-underscore-identifier)`（NAME-7）拦下，而在形参上不报——TYPE-9 的「`_` 前缀显式声明为忽略」只在形参语境实测成立。若后续要写清边界，属 NAME-7 与 TYPE-9 两族共同的措辞问题，不在本票面。
5. **清点表「波次」列未随裁决更新（保留）**：`R-1-CM-RT-6` 仍在波次 3，其「固定集与包内覆盖」判据未建；`verbatimModuleSyntax` 已开只解决了「固定集取值」那一半，`docs/todo` 条目里已写明。
