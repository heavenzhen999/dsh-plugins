---
VERDICT: APPROVED
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.md, task-back/impl-5.2.log
---

## 变更摘要

`packages/dsh-open-in-editor/src/client/components/menu/builtin-editors.ts` 收敛为单职纯函数（216 → 55 行），
`tests/client/components/menu/builtin-editors.spec.ts` 重写为合并边界 + 单职收敛 + 来源替换等价三组（11 tests 全绿）。
七个判定点全部通过；无 Critical / Important 发现，5 条 Suggestion 非阻塞。
`git status` 仅两个 M 文件（外加本票回执 `impl-5.2.md` 未跟踪），消费方零改动。

## 证据明细

### 机械检查

| 检查 | 命令 | 结果 |
|---|---|---|
| Tests | `pnpm -C packages/dsh-open-in-editor test` | RC=1，`Tests 228 passed (228)`；本票文件 `tests/client/components/menu/builtin-editors.spec.ts (11 tests)` 全绿；9 个文件 0 test 加载失败 |
| TBD/TODO | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 两文件 | CLEAN（rc=1） |
| Secrets | `grep -niE '(api[_-]?key\|secret\|token\|password)\s*[:=]'` | CLEAN（rc=1） |
| Static checks | `pnpm lint` / `oxfmt --check` 两文件 | RC=0 / RC=0 |
| Typecheck | `pnpm -C packages/dsh-open-in-editor typecheck` | RC=2，61 条 `error TS`，逐文件分布见下 |
| Boundary | `git diff --name-only` | WITHIN：仅 `src/client/components/menu/builtin-editors.ts`、`tests/client/components/menu/builtin-editors.spec.ts` |
| Boundary audit | 消费方 5 文件 + 3 边界面 | CLEAN |
| RED phase | `task-back/impl-5.2.log` | VERIFIED（真实 RED：导出面 `['loadBuiltinEditors','mergeBuiltinEditors','openBuiltinEditor','resetBuiltinEditorsCache']` ≠ `['mergeBuiltinEditors']`） |

### 七点逐条

1. **收敛彻底 — PASS**
   `grep '^export'` 全文件命中 1 行（第 39 行 `export function mergeBuiltinEditors`）。
   `loadBuiltinEditors` / `openBuiltinEditor` / `resetBuiltinEditorsCache` / `probeBuiltinEditors` /
   `toBuiltinEditors` / `isBuiltinEditorStatus` / `openEditorErrorOf` / `editorsCache` / `editorsInFlight`
   在本文件内全部为 0 命中（`src/`、`tests/` 下的其余命中均在消费方与 `editors-api.ts`，属后续票承接）。
   `insertAt` 保留为私有助手（非 export），属合并函数自身依赖，非死代码。

2. **合并纯函数行为零变化 — PASS**
   `awk '/^export function mergeBuiltinEditors/,0'` 取新旧函数段做 `diff`：函数体与四条规则注释**逐字相同**，
   差异只出现在旧版尾部被删的 `openEditorErrorOf` / `openBuiltinEditor`。
   四条规则逐一对照用例：幂等（`twice===once` + `filter('qoder').toHaveLength(1)`）、不改入参
   （`not.toBe(apps)` + 快照）、qoder 顶替 vscode 且落原 vscode 下标、无 vscode 落 cursor 后、都不在落首位、
   qoder 不可用回原引用（`toBe`）。全部在测。

3. **「合并输入改本包探测结果」 — PASS（附澄清）**
   `editors: readonly BuiltinEditorStatus[]` 的签名**改动前就已是**该类型（`git show HEAD:` 同签名逐字相同），
   故本文件内不可能也不应有类型层面的再替换；本票的落地形态是：删掉本文件的官方载荷解析
   （`toBuiltinEditors` 读 `OpenEditorsPayload`）与 `OPEN_IN_EDITOR_API` 值 import，改注释指向
   `editors-api.ts` 的 `listInstalledEditors`，并加等价断言。真正的来源替换在 5.1 的 `editors-api.ts` 完成。
   任务第 2 条在本票的可执行形态已达成，不算漏项。

4. **测试只留合并用例 — PASS（附 1 条 Suggestion）**
   diff 显示旧 `loadBuiltinEditors` 组 8 例、`openBuiltinEditor` 组 5 例全部删除，未搬运到本文件
   （`editors-api.spec.ts` 已有同覆盖：缓存三态、单飞、abort、reset、打开错误信封共 16 例）。
   合并边界三条（幂等 / 无 vscode 落 cursor 后 / 首位）均在测，变异抵抗力保留。

5. **「输入来源替换等价」断言判定力 — PASS（附 1 条 Suggestion）**
   有**独立期望值** `EXPECTED_WHEN_QODER_INSTALLED`（4 组硬编码快照，逐项手算可复现），
   不是「同数据两边各跑一次」的自证；另有 `expect(fromPackageApi).toEqual(LEGACY_SOURCE)` 前置钉住来源形状。
   第二条 `toEqual(mergeBuiltinEditors(apps, LEGACY_SOURCE))` 属互补性质的自证（见 Suggestion 2）。

6. **无越界改消费方 — PASS**
   `git status --porcelain -uall` 仅两个 M + 未跟踪 `task-back/impl-5.2.md`（回执交付物，按规范随票提交）。
   `mount.ts` / `rows.tsx` / `open-in-app-menu.tsx` / `workspace-menu.spec.tsx` / `service-face.spec.tsx` /
   `open-in-app-menu.spec.tsx` 全部未动，与任务第 4 条划归 7.2 / 7.3 / 8 / 10.1 一致。

7. **typecheck 61 条归属 — PASS**
   逐文件计数：`settings-card.spec.tsx` 19、`open-in-editor-settings-card.tsx` 15、`open-in-app-menu.tsx` 5、
   `service-face.spec.tsx` 4、`open-in-app-menu.spec.tsx` 4、`behaviors/index.spec.ts` 4、
   `workspace-menu.spec.tsx` 3、`smoke.spec.ts` 2、`rows.tsx` 2、`mount.ts` 2、`run-api.ts` 1，合计 61。
   **无一条落点文件是 `builtin-editors.ts` 或 `builtin-editors.spec.ts` 本身**；针对本票的 7 条均为消费方
   `TS2305 has no exported member`（`loadBuiltinEditors` / `openBuiltinEditor` / `resetBuiltinEditorsCache`），
   属票面列明的预期中间态。

### 测试红点说明

9 个失败文件全部是**模块解析失败**（非断言失败），根因两处：`./apps-api.ts`（随 5.1 删除）与
`../src/commands/open.ts`（随 2.x 删除）。26 个可加载文件内 `Tests 228 passed (228)`，无一条断言红。

### Suggestion（非阻塞）

1. `builtin-editors.spec.ts:121-137` 用 `readFileSync` + `not.toContain('fetch(')` 做源码文本扫描：
   属脆弱断言（改注释/换措辞即红），且 `Object.keys(...)` 那条已守住导出面。仓内 `editors-api.spec.ts:64`
   有同款先例，故不判违规，但建议后续只保留导出面断言。
2. 同文件第 148 行 `expect(mergeBuiltinEditors(a, from)).toEqual(mergeBuiltinEditors(a, LEGACY))` 是重言式：
   `mergeBuiltinEditors` 只读 `id` 字段，两来源同值必然同结果，该行无论实现如何都不会独自变红；
   判定力实际来自前一行硬编码快照与 `toEqual(LEGACY_SOURCE)`。可删以减噪音。
3. `builtin-editors.spec.ts:95-99` 的 `editorsSnapshot = [QODER]` 与新数组元素是同一引用，
   若函数就地改写 `QODER` 对象字段则两边同变、测不出；函数实际不改元素，无实害。
4. 引入 `listInstalledEditors` 喂输入后，纯函数 spec 反向依赖了 I/O 面模块。当前无危险（仅取一次数据），
   但该 spec 的独立性弱于纯函数本体，后续若 `editors-api` 形状变化会连带影响本文件。
5. 票面「已知红点」清单未列 `client-index.spec.ts` / `behaviors/session-path.spec.ts` / `menu/service.spec.ts`
   三个失败文件；三者经 `open-in-app-menu.tsx` 间接触达缺失的 `apps-api.ts`，根因同源、与本票无关，
   建议后续票的验收清单补齐这三个文件名，避免下次评审再判一次。

### 证据

- 测试日志：`/tmp/r52-test.log`（RC=1，`Tests 228 passed (228)`，9 文件模块解析失败）
- typecheck 日志：`/tmp/r52-tc.log`（RC=2，61 条）
- lint 日志：`/tmp/r52-lint.log`（RC=0）
- RED 证据：`task-back/impl-5.2.log`
- 函数体等价：`diff` 旧版 `mergeBuiltinEditors` 段与新版，0 差异
