---
STATUS: READY_FOR_REVIEW
TASK: 4.4
RC: 0
EVIDENCE: task-back/verify-4.4.md
---

## 变更摘要

- **条款面（8 条）**：`**判定方式**：` 后插首句 `机械判定。`（其余逐字保留），`**负例复验**：` 收敛为单行 `已复核——2026-12-01：<消息段>`；本族无 `**立据核查**` 段（实测 0 处），无需删除。
- **判据面（`docs` 段）**：新增 DOC-3（首部 JSDoc + 一句定位 + `@module` 取值派生）、DOC-4（导出声明上方 TSDoc + 说明句）、DOC-6（两面：注释内机器绝对路径 + 锚点起头的仓内路径存在性）、DOC-7（裸 `TODO`）；另补 DOC-8 的「裸路径引用」判据（面 = 包 README），并把「命令块工作目录」「死链」扩到 `docs/**`（`历史计划归档` 除外），README 侧两处旧实现合并进同一函数。
- **DOC-6 存在性半边的口径**（本轮落地）：注释内取形如 `a/b/c.ts|tsx|md|mjs|cjs|json` 的 token（可带 `./`、`../`）；`src/` / `tests/` 起头按**该文件所属包根**解析，`packages/` / `docs/` / `scripts/` / `.kiro/` 起头按**仓库根**解析，不存在即报。不判的形态：紧前是 `UP ` 的宿主仓引用、含 `...`、以 `@` / `dist/` / `vendor/` / `node_modules/` / `apps/` 起头、以及首段不是锚点的相对写法（`shared/config.ts`、`../protocol.ts` 一类）。
- **存量整改（注释面，无行为变化）**：319 个 `src` 模块中 1 处缺 `@module` 已补（`status-frame.ts`）；88 处导出符号缺 TSDoc（87 行新增 + `numberField` 1 处补说明句），落 53 个文件。DOC-6 存在性半边另改 48 个源码文件；按 `git diff -U0 -- packages` 的删除行计 55 行（其中含路径 token 的 48 行）：26 行「自 `src/host/x.ts` 拆出」的历史叙述（本包无 `src/host/` 目录）按 `R-1-CM-DOC-1` 改写为描述当前形态；1 行路径修正（`src/host/lookup-service.ts` → `src/behaviors/lookup-service.ts`）；3 行宿主仓引用补 `UP ` 前缀（`packages/boot/config-editor`、`packages/credentials/credentials`、`packages/llm/llm-deepseek` 三处）；其余 25 行失效的包内 / 跨包引用就地改到真实文件或改为不带路径的叙述。
- **判据精度订正（评审回合）**：DOC-4 的 `EXPORT_DECL` 收窄到条款列举的五形态（移除 `let` / `var` / `enum`；仓内该类导出实测 0 处，收窄不丢命中；探针实证 `export let` 不报、`export const` 照报）；DOC-7 的括号判据由 `\([^)]*\)` 改为 `\([^)]+\)`（`TODO()` 空括号现在报）；`MACHINE_PATH` 补 `/opt/` / `/tmp/` / `/srv/` / `/mnt/` 四族，冒出 2 处注释已逐处改正（`autodetect.ts` 的 `/tmp/` 样例、`desktop-entries.ts` 的 `/opt/` 样例）；两处锚点精度（`fork-inherit.ts` 的结构视图范式 → `usage-index.ts:358-365`，`event-fold.ts` 的「不 import 宿主运行时」先例 → `usage/event-source.ts`）；DOC-8 的判定方式订正为 `check-repo.mjs` 并补齐三条负例消息。
- **15 次注入全部实证**（上一轮 12 次 + DOC-6 存在性 1 次 + 评审回合 DOC-7 空括号、DOC-6 `/opt/` 各 1 次）：注入即红（退出码 1、报出本条款编号）、恢复即零命中；逐条消息段见表。
- **未落地面（需裁决）**：DOC-8 的 `docs/**` 裸路径面（详见 CONCERNS 2）；DOC-3 的面枚举未含「直接位于 `src/` 下的根文件」、DOC-6 的条款正文宽于判据面——两处**只登记差异、不改条款正文**，见 `inventory.md` DOC-3 / DOC-6 差异列。
- **登记同步**：`docs/门禁规范.md` §1 DOC 行（DOC-6 判定面、四条残余与 DOC-3 差异）、`inventory.md` DOC-3/4/6/8 行（差异列 + 计数口径）、`docs/todo/20261026-规范落地差距.md` §8（DOC-3 与 DOC-6 两处改为「已登记、待裁决」，不再写闭合）。`tasks.md` 零改动。

## CONCERNS

1. **`R-1-CM-DOC-6` 的判据面（锚点起头 token）已落地、存量清零，残余不可判面四条**：口径为「`UP ` 前缀区分宿主仓引用 + 只判锚点起头的写法」，本轮据此实现并清掉「锚点起头 token」的存量：HEAD 基线 584 处 token / 241 处落锚点 / 50 处不可解析（20 个不同路径），整改后工作区 553 处 token / 207 处落锚点 / 0 处不可解析（复现命令见 §3）。四条残余已同步登记到 `inventory.md` DOC-6 差异列与 `docs/门禁规范.md` DOC 行。残余：① **跨包短名标记不被识别**——`NOTIF src/behaviors/x.ts` 一类 token 仍按**当前包根**解析，故跨包引用只能写成 `packages/<dir>/src/**`（或 `UP ` 指向宿主仓）；本轮两处 `NOTIF` 引用已改为 `packages/dsh-...` 全路径；② **`<pkg>/src/...` 模板写法**指代「各消费包各一份」，`<pkg>/` 会把 token 切成 `src/...` 并按当前包根判，在自身包内不成立（`settings-slot.ts` 一处），故改为不带锚点的叙述；③ **行号不判**——`:132-134` 类引用只判文件存在性，本轮只对逐行核到的 `worktree.ts` 一处同步了行段，其余保持原样；④ **只判注释面**：字符串字面量 / 代码里的同形路径不判，且只判「文件存在」，不判「指向的是不是语义上那个文件」。交办读数（523 / 216 / 45 / 15）与 HEAD 基线（584 / 241 / 50 / 20）的差额主项是**文件名带点**的 `tests/*.spec.ts(x)` 一族（5 个不同路径 / 7 处不可解析）：去掉这一族后，不同路径集合与交办读数的 15 个完全一致；其余零头来自 token 形态切分口径（是否把文件名里的 `.` 计入 token），不影响判定面。评审独立复扫的 553 / 207 是**整改后工作区**的读数，与 §3 一致——两组数不是同一状态，此前登记未区分状态，是记录缺陷。
2. **`R-1-CM-DOC-8` 的「裸路径引用」判定面只到包 README**：`docs/**` 的负例复验段逐字引述门禁消息（`版本常量只允许从 src/version.ts 导出` 一类），消息里的路径与裸路径同形，机械不可分；实测接入 `docs/**` 会产出 4 处全是引述消息的误报。若要求覆盖 `docs/**`，须先裁决「引述消息」如何豁免。
3. **DOC-4 的「不复述符号名」不判**：可以判「有说明句」，判不了「说明句不是在复述符号名」（同义改写无法机械识别）；已按“可判部分”落地，未在条款正文里收窄；判据面已按条款列举收窄（`let` / `var` / `enum` 移出，探针实证见 `verify-4.4.md` §2）。
4. **`export { … }` 再导出与 `export default` 不在 DOC-4 判定面**：条款只列举 `export const/function/class/interface/type`，故按列举面判。
5. **裸文件名引用（不带任何锚点）的读数（只量不改）**：按「该包内是否存在同名文件」量，483 处 / 不存在 175 处 / 去重 52 个；其中 `design.md` / `tasks.md` 类规格文档裸名 108 处（8 个）、`d.ts` 术语噪声 5 处（3 个），其余真路径名 62 处（41 个，含 `hover-group.tsx` / `tools.ts` / `routes.ts` 这类失效引用与 `growth.mjs` 这类上游仓文件名）。是否把裸文件名纳入 DOC-6 的第三面，待裁决。

## 证据明细

### 1 判据分支建表（条款正文 → 判据分支）

| 条款 | 条款正文要求 | 判据分支（`scripts/check-repo.mjs` 的 `docs` 段） | 覆盖 |
| --- | --- | --- | --- |
| DOC-1 | 注释禁变更史 | `dsh(no-change-history)`（既有） | 全覆盖 |
| DOC-2 | 禁计划期坐标（注释 / 字符串字面量 / 文档） | `dsh(no-plan-coordinate)` + `coordinates` 段（既有） | 全覆盖 |
| DOC-3 | 首部 JSDoc = 一句定位 + `@module`；取值按路径派生，两处例外 + `.d.ts` | `headerDoc()` / `docBody()` / `expectedModule()` | 全覆盖（条款未列的 `src/version.ts` 根文件形态差异待裁决，见 `inventory.md` DOC-3 行） |
| DOC-4 | 导出符号上方 TSDoc 含说明句 | `EXPORT_DECL`（条款五个形态：`const` / `function` / `class` / `interface` / `type`）+ `precedingDoc()`（连续块回退，普通 `/* */` 与更远首部不借用） | 覆盖「有说明句」；「不复述符号名」不判（CONCERNS 3）；`let` / `var` / `enum` 已移出判据面 |
| DOC-5 | README 骨架 | `README_SECTIONS`（既有） | 全覆盖 |
| DOC-6 | 注释路径存在性 / 机器绝对路径 | `MACHINE_PATH`（绝对路径半边：家目录 / 临时区 / `/opt/` / `/tmp/` / `/srv/` / `/mnt/` / 盘符）+ `COMMENT_PATH` / `PATH_ANCHORS_PKG` / `PATH_ANCHORS_ROOT` / `PATH_SKIP_HEADS`（存在性半边，只取锚点起头 token） | 两面各有注入实证（绝对路径 #8 + `/opt/` #15，存在性 #13）；残余不可判面四条见 CONCERNS 1 |
| DOC-7 | `TODO` 带归属短名 | 注释内 `\bTODO\b` 后须紧跟**非空**括号组 `(…)`（`TODO()` 报） | 全覆盖（存量 0） |
| DOC-8 | 命令块工作目录 / 跨文件引用用链接 / 禁死链 | `checkDocRefs()`：sh 块首行、`BARE_DOC_PATH`、死链 | 三集合各有注入实证（#10 / #11 / #12）；裸路径面 = 包 README（CONCERNS 2） |

### 2 改动文件

- `scripts/check-repo.mjs`：`docs` 段新增 `headerDoc` / `docBody` / `precedingDoc` / `expectedModule` / `checkSourceDocs` / `docFiles` / `checkDocRefs`，以及 DOC-6 存在性半边的 `COMMENT_PATH` / `PATH_ANCHORS_PKG` / `PATH_ANCHORS_ROOT` / `PATH_SKIP_HEADS` 与 `checkSourceDocs()` 内的解析循环；`checkDocs()` 改为「源码面 → 包 README → `docs/**`」三段；README 侧旧有「命令块 + 死链」内联实现删除，统一走 `checkDocRefs()`。评审回合另改 3 处一行（`EXPORT_DECL` 收窄、`MACHINE_PATH` 扩四族、`TODO` 括号判据 `*`→`+`），净增 0 行。该文件工作区 `git diff --stat` 现为 610 / −56，其中含另一子代理 `tests` 段的进行中改动，**不作**本任务读数。
- `docs/standards/1-common-注释与文档.md`：8 条各两处（首句 + 负例复验单行）；DOC-8 的判定方式把不存在的 `check-docs.mjs` 订正为 `check-repo.mjs`，并把「裸路径引用」负例消息补进同一行。存在性半边的落地**未改动条款正文**，「一律写成相对包根的形态」半句原样保留。
- 53 个包内源码文件：1 处 `@module`、88 处导出符号 TSDoc（注释面）。
- 48 个包内源码文件：DOC-6 存在性半边的存量整改（按删除行 55 行：26 行「自 `src/host/x.ts` 拆出」叙述改写、1 行路径修正、3 行补 `UP `、25 行失效引用改到真实文件或改为不带路径的叙述）；另有 2 个文件（`autodetect.ts` / `desktop-entries.ts`）因 `MACHINE_PATH` 扩族冒出的注释已改正。与上一轮的 53 个文件重叠 9 个，工作区 `packages/` 面合计 94 个文件。
- `docs/门禁规范.md` §1 DOC 行、`.kiro/specs/20261129-standards-enforcement/inventory.md` DOC-3/4/6/8 行、`docs/todo/20261026-规范落地差距.md` §8（DOC-3 与 DOC-6 两处差异改写为「已登记、待裁决」，不再写「已闭合」）。

### 3 验收命令读数

`node scripts/check-repo.mjs docs` RC=0；`node scripts/check-repo.mjs` RC=0（20 段）；`pnpm lint` RC=0；`pnpm check:standards` RC=0（19 个族登记、143 条条款、21 条规则登记 / 21 条启用）；`pnpm fmt:check` RC=0（741 文件）；`pnpm typecheck` RC=0；`grep -c '未复核' docs/standards/1-common-注释与文档.md` = 0。

**DOC-6 存量计数口径**：面 = `git ls-files` 的 `packages/*/src/**/*.ts(x)`（319 个文件）；注释取 `/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g`，**含行尾 `//` 注释**（全量 553 token 中有 33 处在 `//` 注释内）；token 取与判据同式的 `COMMENT_PATH`（至少两级、以 `.ts` / `.tsx` / `.md` / `.mjs` / `.cjs` / `.json` 收尾、可带 `./`、`../`，**文件名里的 `.` 计入 token**，故 `tests/*.spec.ts(x)` 一族在内）；跳过紧前 `UP `、含 `...`、`@` / `dist/` / `vendor/` / `node_modules/` / `apps/` 起头；锚点 `src/` / `tests/` 按包根、`packages/` / `docs/` / `scripts/` / `.kiro/` 按仓库根解析。复现（工作区现状；`BASE=head` 取 HEAD 基线）：

```sh
# 仓库根
node --input-type=module -e '
import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
const CP = /(?:\.{1,2}\/)*[A-Za-z0-9_.@-]+(?:\/[A-Za-z0-9_.@-]+)+\.(?:tsx?|md|mjs|cjs|json)/g
const PKG = new Set(["src","tests"]), ROOT = new Set(["packages","docs","scripts",".kiro"])
const SKIP = ["@","dist/","vendor/","node_modules/","apps/"]
const files = execFileSync("git",["ls-files","packages"],{encoding:"utf8"}).split("\n").filter(f=>/^packages\/[^/]+\/src\/.*\.tsx?$/.test(f))
let tok=0, anc=0, bad=0; const badSet=new Set()
for (const f of files) {
  const text = process.env.BASE === "head" ? execFileSync("git",["show","HEAD:"+f],{encoding:"utf8"}) : readFileSync(f,"utf8")
  const pkg = f.split("/")[1]
  for (const c of text.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g)) {
    for (const m of c[0].matchAll(CP)) {
      tok++
      const t = m[0]
      if (c[0].slice(0,m.index).endsWith("UP ") || t.includes("...") || SKIP.some(h=>t.startsWith(h))) continue
      const local = t.replace(/^(?:\.{1,2}\/)+/,""), a = local.split("/")[0]
      const r = PKG.has(a) ? "packages/"+pkg : ROOT.has(a) ? "" : null
      if (r === null) continue
      anc++
      if (!existsSync((r ? r+"/" : "") + local)) { bad++; badSet.add(local) }
    }
  }
}
console.log(JSON.stringify({tok, anc, bad, distinct: badSet.size, list: [...badSet].sort()}))
'
```

读数：HEAD 基线 `{tok: 584, anc: 241, bad: 50, distinct: 20}`（20 个不同路径中，文件名带点的 `tests/*.spec.ts(x)` 一族 7 处 / 5 个路径）；工作区 `{tok: 553, anc: 207, bad: 0, distinct: 0}`。整改前 `node scripts/check-repo.mjs docs` 报 50 处（RC=1），整改后 RC=0；注入 `src/behaviors/__nope__.ts` 后 RC=1 且报 `R-1-CM-DOC-6: 注释引用了不存在的路径：src/behaviors/__nope__.ts`，回写副本后 RC=0（`cmp` 与改前逐字节一致）。原始输出见 `impl-4.4.log`（不入库），逐条注入表见 `verify-4.4.md`。

## 2026-12-01 作者裁决：仓内路径一律基于仓根写全路径（本轮追加）

**裁决原文**：「增加一个规则，要求，项目内部的文件路径，都是基于项目根目录进行写路径的。对于目前存在的文件路径，请在当前仓库，基于上下文进行寻找，然后更新为项目内部的全部的相对路径。」

**条款侧**：`R-1-CM-DOC-6′` 正文改为仓根全路径 + 存在性 + 宿主仓引用加 `UP ` 前缀；原口径（相对包根形态）以括注保留。判定方式写三面与不判面（见条款文件）。

**判据侧**（`scripts/check-repo.mjs` 的 `docs` 段）：新增 `BARE_FILE`、`TOOL_FILE_NAMES`、`PKG_BASENAMES` / `basenamesOf()`；`PATH_SKIP_HEADS` 增 `lib/`。三面：① 机器绝对路径；② `packages|docs|scripts|.kiro` 起头须在仓根存在；③ `src|tests` 起头与「包内唯一命中的裸文件名」按形态违规报。

**存量整改**（纯注释面，AST 复核无代码改动）：
- 改写为仓根全路径：641 处引用（含 165 处 `src/`/`tests/` 包根形态、301 处相对文件目录 / 相对 `src/` 形态、约 300 处裸文件名，工具链固定文件名与重名裸名不判）；
- 失效引用按上下文改到真实文件：30 处（例：`hover-group.tsx` 类死引用、`slot-contract.ts` 迁到 `contracts/`、`tests/*.spec.ts` 扩展名与目录、`task-back/api-findings.md` 落到 `.kiro/specs/20261116-open-design-mcp/`）；
- 宿主仓引用补 `UP ` 前缀：5 处（`vendor/cordis/*`、`packages/client/ui-*`、`packages/core/session`、`packages/subagent/subagent`、`packages/llm/*` 一族中此前漏标的）；
- 变更史叙述改写：2 处（`session-notification` 的 `CalibrateWebRoute` 来源、`git-worktree` 的菜单适配器镜像对象）。

**注入演练**：追加 `// 注入演练：见 src/behaviors/__nope__.ts 与 packages/dsh-cost-panel/src/nope.ts` → 两处各报 1 条（`须基于仓根写全路径` / `引用了不存在的路径`），副本回写 `cmp` 一致后 `pnpm check:repo` RC=0。

**残余不可判面**（已在 `inventory.md` DOC-6 行与门禁规范登记）：① 裸文件名在包内零命中或重名时不判（无法区分运行时产物名与仓内文件，如 `manifest.json`、`growth.mjs`）；② 行号不判；③ 只判存在与形态，不判语义指向；④ 字符串字面量与代码里的同形路径不在判定面（归 `R-1-CM-DOC-2` 与各段自有判据）。
