---
STATUS: REJECTED
TASK: 1.1
RC: 1
EVIDENCE: task-back/impl-1.1.log
---

## 核查摘要

本票主干属实：改动面确为 2 文件（`src/shared/editor-catalog.ts`、`tests/shared/editor-catalog.spec.ts`），在 `EditorCatalog _Boundary` 内；`vscode` 确前置到第 4 位、`cursor` 第 5 位；`qoder` 末位；组标记 14 项与 design 分组归属表逐项相等；`replacedByQoder` 与 `VSCODE_ID`/`CURSOR_ID`/`QODER_ID` 三常量已从导出面消失且有单测守；`Locator`/`LaunchSpec`/`IconSource` 三值对象落在 shared 面、host 侧未另立定义；RED 证据真实（12 failed / 25）。测试与 typecheck 的红与实现者报告逐条吻合，且错误键全部为 `candidates`/`macApp`/`macExecutable`/`macDeveloper`，无一指向本票文件，属票面登记的预期中间态。

驳回点是本票自己写下的口径：`editor-catalog.ts:9-10` 的模块头声称「`TERMINAL_FAMILY` 只是它的另一种读取（单测守两集合相等）」，但实际 `TERMINAL_FAMILY` 是 8 项、`group: 'terminal'` 是 9 项（多出泛化行 `terminal`），测试断言的也是真子集而非相等。design.md:395 把「两集合相等」列为 EditorCatalog 的不变量，而 tasks.md 1.5 的验收正是「终端族名单与命令行组标记的 id 集合相等」——1.5 的 `_Boundary_`（EditorRuntime, route-deps, protocol）不含 EditorCatalog。于是照现状续跑，1.5 一落地该断言必红且无权修，只能反向去改 `TERMINAL_FAMILY`，那会击穿 `visible-editors.ts:59` 的「有具体终端才剔除泛化行」语义。注释、design、任务票三处口径必须在本票内对齐一次。

## 证据明细

### 机械检查

| 检查 | 命令 | 结果 |
|---|---|---|
| 包级测试 | `CI=true pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` | RC=1；9 failed / 19 passed（28 文件）、56 failed / 456 passed（512 例） |
| 名册单测 | 同上，`tests/shared/editor-catalog.spec.ts` | 通过；实现者 GREEN 日志 `Tests 25 passed (25)`、RC=0 |
| typecheck | `CI=true pnpm -C packages/dsh-open-in-editor typecheck` | RC=2；21 条，全部落在 `editors.ts`(12)/`icons.ts`(2)/`editors-core.spec.ts`(4)/`icons.spec.ts`(1)/`routes/index.spec.ts`(2)，`grep -c editor-catalog` = 0 |
| 失败键分布 | `grep -oE "Property '…' does not exist"` | `candidates`×8、`macApp`×5、`macExecutable`×5、`macDeveloper`×2 —— 均为票面登记退役字段 |
| 占位标记 | `grep -nE "TBD\|TODO\|FIXME\|HACK\|XXX"` 两文件 | CLEAN（0 匹配，RC=1） |
| 密钥 | `grep -niE "api[_-]?key\|secret\|token\|password\|BEGIN (RSA\|OPENSSH)"` | CLEAN（命中项全为 `PATH_TOKEN` 常量，非凭据） |
| 边界 | `git status --porcelain` | 仅上述 2 文件（+ 未跟踪的 spec 回执/read-index），WITHIN |
| RED | `task-back/impl-1.1.red.log` | VERIFIED：`Tests 12 failed / 13 passed (25)`，失败项含 `groupOf is not a function`、`indexOf('vscode')` 期望 3 实得 4、`replacedByQoder` 仍存在 |

### 逐条核对（对照 design.md 303–395）

- 顺序例外：`EDITOR_ORDER` 实测 `finder, explorer, filemanager, vscode(3), cursor(4), …`，与 design:311「`vscode` 第 4、`cursor` 第 5」一致；`strip` 掉 vscode/cursor/qoder 后与例外前 32 项逐项相等（单测 `:152-157`）。
- Qoder 末位：`EDITOR_ORDER.at(-1) === 'qoder'`，且 `groupOf('qoder') === 'editor'`（design:371）。
- 组归属：编辑器组 5 项、命令行组 9 项、无组 21 项 = 35，与 design:371–373 三行表格逐项相等。
- 值对象：`Locator` 8 种 kind 与 design:320–333 逐字一致；`LaunchSpec`/`IconSource` 与其一致；`grep` 确认 host 侧 `behaviors/core/*.ts` 无第二套 `Locator`/`LaunchSpec`/`IconSource` 定义。
- 位置替代退役：旧导出面有 `QODER_ID`/`VSCODE_ID`/`CURSOR_ID` 三常量，新导出面已无；单测以 `hasOwnProperty` 守导出面与 `replacedByQoder`，并以 `/replac/i` 兜底扫字段。
- 平台键：35 项均未声明 `darwin`/`win32`/`linux`，符合票面「本票只落模型与类型，不落 35 项的具体链」；「声明即非空」断言已就位。
- `args` 逐项：与旧版 35 项序列对照（finder `['-a','Finder',{path}]`、ghostty/kitty/gitbash/gnometerminal/konsole 的带值形式、terminal 行 `['-a','Terminal',{path}]`）无改动，仅 `vscode`/`cursor` 因顺序交换而位移。

### FINDINGS

1. **Important** — `src/shared/editor-catalog.ts:145-154` 的 `TERMINAL_FAMILY` 为 8 项，`group: 'terminal'` 为 9 项（`:288` 的泛化行 `terminal`），两集合不等；design.md:395 将「`TERMINAL_FAMILY` 的 id 集合与 `group: 'terminal'` 的 id 集合由单测守相等」列为 EditorCatalog 不变量，本票未落地该不变量，`tests/shared/editor-catalog.spec.ts:228-229` 反而断言「真子集」。tasks.md 1.5 的验收即此断言，但其 `_Boundary_` 不含 EditorCatalog → 1.5 落地即必红且无权修，构成跨票死锁。
2. **Important** — `src/shared/editor-catalog.ts:9-10` 模块头声称「单测守两集合相等」，与同文件 `:142-143` 注释（「本名单的语义是『具体终端』」）及 `tests/shared/editor-catalog.spec.ts:228` 的「真子集」断言三处互相矛盾。注释即接口，后续票会照它写断言。
3. **Suggestion** — `tests/client/components/menu/app-labels.spec.ts:63`、`:68` 两例因顺序例外变红：其 `OFFICIAL_IDS`（`:17-52`）自持官方 34 项副本仍钉 `cursor` 在 `vscode` 前。按边界字面，6.3 的「菜单测试面」可覆盖 `tests/client/components/menu/**`，故「无票承接」不成立；但 6.3 的任务正文与可观察完成均未点名该副本，1.5 又声称回绿点在 5.1，两者口径不一。建议控制器在 6.3 票面点名该副本，不改本票。
4. **Suggestion** — `:327-330` 的 `EDITOR_SPECS` 声明为 `Readonly<Record<string, EditorSpec>>`，design:349 规定 `Readonly<Record<EditorId, EditorSpec>>`。该放宽自解耦前的旧文件沿袭（`git show HEAD` 同形），非本票新引入；null-prototype 与该类型的冲突属实，建议在 design 侧登记该偏离，不留静默替代。
5. **FYI** — `editorOrderOf()`（`:333-335`）无任何生产消费方，`grep` 仅命中本文件与单测；属既有死码沿袭，非本票引入。

### 结论

机械面与边界均无本票引入的功能错，四条可观察不变量中三条成立、第四条（组只在同组成员上）成立但伴随 `TERMINAL_FAMILY` 口径的假陈述。驳回依据是 FINDING 1–2：一处代码注释断言了不成立的等式、且 design 列为 EditorCatalog 不变量的该等式被排在边界不含本文件的 1.5，行程一次跨票死锁；整改面很小（注释与断言对齐，或把断言归属收回本票）。
