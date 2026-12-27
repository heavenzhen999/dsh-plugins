---
STATUS: REJECTED
TASK: 1.1
RC: 1
EVIDENCE: task-back/review-1.1b.md
---

## 核查摘要

第一轮驳回的四点里，**核心那条已真正闭环**：`editor-catalog.ts:9-11` 现在说「组归属唯一真源是 `group: 'terminal'` 标记，`TERMINAL_FAMILY` 是它的另一种读取（单测守两集合相等）」，而 `tests/shared/editor-catalog.spec.ts:225-235` 断的是双向逐项相等加 Set 相等；`group:'terminal'` 实测 8 项、`TERMINAL_FAMILY` 8 项，等式真实成立，跨票死锁解除。名册基数 34 属实，`vscode` 第 3 / `cursor` 第 4 / `qoder` 末位属实，`group` 只落在 5+8 项上属实，`TERMINAL_ROW_ID` / `replacedByQoder` / `VSCODE_ID` / `CURSOR_ID` / `QODER_ID` 已从 `editor-catalog.ts` 的导出面消失且由单测守。RED 真实（旧实现跑新单测 13 failed / 12 passed）。`app-labels.spec.ts` 的改动确为编译层最小改动，未动 `OFFICIAL_IDS` 副本、未动 35 项断言的期望语义。

驳回点是 **C1 的落地不完整，且不完整处落在实现者无权修的规格文档与无票承接的源码上**：`design.md` 仍有三处以 `terminal` 名册行为前提（`:386` kind 表的 `app` 覆盖根代表行、`:447` 「系统内置应用行（`finder` / `terminal`）」、`:698` locator 用例覆盖含 `finder`/`terminal` 的覆盖根），`tasks.md:13`（1.2）仍写「含系统内置项的应用根覆盖：Finder、Terminal」——1.2 执行时会给一个名册里已不存在的项声明 macOS 链。另 `design.md:165` 仍声明 `src/client/components/menu/app-labels.ts`「不改」，但 C1 删 `TERMINAL_ROW_ID` 后该文件 `:15` 的 import 与 `:17` 的再导出必然失效（实测 TS2305 五条中有两条落此，另一条在 `visible-editors.ts:20`，后者 6.1 已承接，前者无票承接）。最后，本票整体重写的单测头注释 `:14` 仍写「具体到 35 项的分平台链」，与同文件 `:5`「其余 33 项」及代码 `:91`「名册全量 34 项」三处互斥——正是第一轮驳回 1 的同一类型（注释断言了不成立的事实）。

## 证据明细

### 机械检查（本轮实测）

| 检查 | 命令 | 结果 |
|---|---|---|
| 包级测试 | `CI=true pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` | RC=1；14 failed / 14 passed（28 文件）、67 failed / 444 passed（511 例） |
| 名册单测 | 同上 | `tests/shared/editor-catalog.spec.ts` PASS（25/25） |
| typecheck | `CI=true pnpm -C packages/dsh-open-in-editor typecheck` | RC=2；26 条 —— TS2339×20、TS2305×5、TS7006×1 |
| 格式门 | `npx oxfmt --check` 三文件 | RC=0 |
| 占位标记 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 两文件 | CLEAN（RC=1） |
| 密钥 | `grep -rniE 'api[_-]?key\|secret\|password\|BEGIN (RSA\|OPENSSH)'` 三文件 | CLEAN（仅 `PATH_TOKEN`） |
| 边界 | `git status --porcelain` | 3 个代码文件：`src/shared/editor-catalog.ts`、`tests/shared/editor-catalog.spec.ts`（EditorCatalog 内）、`tests/client/components/menu/app-labels.spec.ts`（边界外，编译连带） |
| RED | `task-back/impl-1.1.red.log` | VERIFIED：`Test Files 1 failed (1)` / `Tests 13 failed \| 12 passed (25)` |

### 失败面承接核对（67 例 / 14 文件）

- 6.1 已点名：`locales.spec.ts`、`protocol.spec.ts`、`editors-api.spec.ts`、`icon.spec.tsx` —— 4 文件。
- 6.3「菜单测试面」字面覆盖：`app-labels.spec.ts`、`open-in-app-menu.spec.tsx`、`workspace-menu.spec.tsx`、`service-face.spec.tsx`、`visible-editors.spec.ts` —— 5 文件。
- 5.1/5.2：`routes/editors.spec.ts`、`routes/index.spec.ts`、`routes/open-editor.spec.ts` —— 3 文件。
- 2.x–4.x：`editors-core.spec.ts`、`behaviors/icons.spec.ts` —— 2 文件。

结论：67 例**全部**有票承接，无跨票死锁；相对第一轮新增的 11 例系 C1 基数连带，归属清晰。

### 逐条核对

- 名册基数：`EDITOR_ORDER` 34 项，`Object.isFrozen` 真，单测 `:135-138` 钉住。
- 位次：`indexOf('vscode')===3`、`indexOf('cursor')===4`、`at(-1)==='qoder'`。
- 组标记：编辑器组 `['vscode','cursor','vscodeinsiders','windsurf','qoder']`（5）、命令行组 8 项、无组 21 项，`grouped.size===13`，与 `design.md:371-373` 三行表逐项相等。
- 两集合相等：`TERMINAL_FAMILY` 8 项，`idsInGroup('terminal')` 与 `TERMINAL_FAMILY` 双向 `toEqual` + `Set` 相等，`:226-234`。
- 泛化行退役：`EDITOR_ORDER` 不含 `'terminal'`、`editorSpecOf('terminal')===undefined`、`groupOf('terminal')===undefined`（`:161-166`）。
- 位置替代退役：`hasOwnProperty('replacedByQoder')===false` 全覆盖、`/replac/i` 兜底扫字段、`RETIRED_CONSTANTS` 三常量导出面零命中（`:239-256`）。
- 值对象唯一性：`grep -rn 'interface Locator\|type Locator\|interface LaunchSpec\|type IconSource'` 排除 catalog 后零命中。
- `app-labels.spec.ts` 改动面：只删 `TERMINAL_ROW_ID` 的 import / 别名 / 两处引用 / 一例断言，`OFFICIAL_IDS`（`:17-52`）与 35 项断言未动；`TERMINAL_FAMILY.not.toContain('terminal')` 改用字面量。

### 上游文档 C1 自洽性核对

已改好：`requirements.md:9`（术语 34 项）、`:10`/`:12`（退役表述）、需求 7 第 5/6 条换位并收紧、`design.md:64-65`（Overrides 新增行）、`:193`（34 项）、`:309`（34 项 + 35→34 括注）、`:349`（删 `TERMINAL_ROW_ID`）、`:372`（分组表删 `terminal`）、`:395`（保留「相等」并补注）、`:276-277`（测试映射 7.5/7.6 换位）、`:699`（菜单用例去泛化行）、`tasks.md:9`/`:108-115`。

未清干净：见 FINDINGS 1–3。

### FINDINGS

1. **Important** — 规格文档仍以 `terminal` 为名册行：`design.md:386`（`app` 覆盖根代表行写 `terminal`（darwin，`roots: ['/System/Applications/Utilities','/Applications/Utilities']`））、`design.md:447`（「系统内置应用行（`finder` / `terminal`）」）、`design.md:698`（locator 用例「含 `finder`/`terminal` 的覆盖根」）、`tasks.md:13`（1.2「含系统内置项的应用根覆盖：Finder、Terminal」）。名册已无该 id，1.2 照此执行会给不存在的项声明链。属控制器侧待修。
2. **Important** — `design.md:165` 声明 `src/client/components/menu/app-labels.ts`「不改：库内仍再导出名册与组信息」，与 C1 删 `TERMINAL_ROW_ID` 冲突：该文件 `:15` import 与 `:17` 再导出实测 TS2305。`visible-editors.ts:20` 的同类错误已由 6.1 的 VisibleEditors 承接，`app-labels.ts` 这一处**无任何票面点名**。
3. **Important** — 本票重写的单测头注释仍有旧基数：`tests/shared/editor-catalog.spec.ts:14`「具体到 35 项的分平台链属 1.2 / 1.3 / 1.4」，与同文件 `:5`「其余 33 项保持原序」、`src/shared/editor-catalog.ts:91`「名册全量 34 项」三处互斥。同一类型即第一轮驳回理由 1。
4. **Suggestion** — 生产源码 7 处「名册 35 项」旧基数注释无票点名承接：`src/client/components/menu/app-labels.ts:5`、`src/shared/protocol.ts:30`、`src/routes/open-editor.ts:14`、`src/behaviors/core/editors.ts:4`、`:82`、`src/client/i18n/index.ts:17`、`:91`。6.1 只点名了 4 个测试文件，未含 src 侧。
5. **Suggestion** — `EDITOR_SPECS` 声明为 `Readonly<Record<string, EditorSpec>>`，`design.md:350` 规定 `Readonly<Record<EditorId, EditorSpec>>`。该放宽系解耦前沿袭（非本票引入），本轮 Overrides 新行只登记 C1，未登记该偏离（第一轮 FINDING 4 未处置）。
6. **FYI** — `tasks.md:35`（1.5）仍写「补集合不变量断言：终端族名单与「命令行组标记」的 id 集合相等」，该断言已由本票 `spec.ts:225-235` 落地，措辞宜改为「复核」。
7. **FYI** — `tests/client/components/menu/app-labels.spec.ts` 的改动溢出 `EditorCatalog` 边界，但理由是 C1 删除常量后的编译连带，且未偷改期望语义；仍属红点（归 6.3），建议在 6.3 票面点名其 `OFFICIAL_IDS` 副本与 35 项基数。

### REMEDIATION

- 实现者（本票面内，`EditorCatalog`）：把 `tests/shared/editor-catalog.spec.ts:14` 的「35 项」改为「34 项」，使该文件三处基数口径一致。
- 控制器（规格文档，实现者无权）：① 清 `design.md:386`/`:447`/`:698` 与 `tasks.md:13` 中 `terminal` 作为名册行的全部旧口径（覆盖根只剩 `finder`；系统内置应用行改为 `finder` / `explorer` / `filemanager`）；② 把 `design.md:165` 的 `app-labels.ts`「不改」改为「仅删 `TERMINAL_ROW_ID` 的 import 与再导出」，并在 `tasks.md` 6.1 的承接清单里点名 `src/client/components/menu/app-labels.ts`。
- 控制器（承接面）：在 6.1 或新票点名 FINDING 4 的 7 处 src 侧「35 项」注释。
