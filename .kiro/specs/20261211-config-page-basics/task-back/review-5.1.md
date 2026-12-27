---
STATUS: DONE
TASK: 5.1 字典与文案
VERDICT: APPROVED
EVIDENCE: task-back/review-5.1.md
---

## 变更摘要

- 独立核实：仅 `packages/dsh-figma-mcp/src/client/i18n/index.ts` 与其 spec `tests/client/i18n/locales.spec.ts` 改动（`git status --porcelain`），`src/client/` 下 i18n 以外零改动；卡组件、注册点、服务端未动。
- 10 处已核实：`testButton` / `testFail` / `statusNotMountedSummary` / `statusTestingSummary` 四键 zh 与 en 两侧取值各改一次（8 处）+ 2 处 KEY 注释同步换词，共 10 处；键名与其余键（含 `testRunning`）未动。`git show HEAD` 的 i18n 内旧词计数恰为 10，现为 0。
- 新键 `labelEnabled` / `hintEnabled` 在 zh 与 en 各一份，字面量 `settings.field.enabled.label` / `settings.field.enabled.hint`；`docs/standards/2-client-配置页形态.md` 明写「各包的键名自定」，与 open-design 同名键（`labelEnabled`/`hintEnabled`）概念对得上，无同一概念双键。
- hint 语义：zh「…关闭时工具未注册给模型——要恢复，请打开此开关后再保存（只点保存不会生效）。」、en「…while off, the tools are not registered — to restore them, turn this switch on and save (saving alone does not apply it).」——含「未注册给模型」、点名「打开并保存」并显式排除「只点保存」；i18n 内「已覆盖」零命中。
- 机械：全包 test 464/464 RC=0（证据产生于源码 mtime 15:23:49 之后，15:23:53）；typecheck 独立重跑 RC=0；RED 为 2 条 assertion 级失败（非收集失败），早于实现落地。

## 证据明细

| 项 | 命令 / 证据 | 读数 |
| --- | --- | --- |
| 改动面 | `git status --porcelain` | `M src/client/i18n/index.ts`、`M tests/client/i18n/locales.spec.ts`、未跟踪 `task-back/impl-5.1.md` |
| 旧词（i18n 内） | `rg -c '测试连接\|Test connection' src/client/i18n/index.ts` | 无输出 RC=1（零命中）；`git show HEAD:` 同文件 = 10 |
| 旧词（包级，FYI） | `rg -c '测试连接\|Test connection' packages/dsh-figma-mcp` | 18 处 / 9 文件：README(3)、package.json(1)、cordis.patch.yml(1)、src/index.ts(1)、client/settings/{component-page.tsx(2),card-api.ts(2),css(1)}、tests/client/i18n/locales.spec.ts(4)、tests/client/components/settings/figma-mcp-settings-card.spec.tsx(3) |
| 新键 | `rg -n 'labelEnabled\|hintEnabled' src/client/i18n/index.ts` | 6 行：KEY :43/:45，zh :112/:113，en :150/:151 |
| 全包测试 | `/tmp/t51-test.log`（`pnpm -C packages/dsh-figma-mcp test`） | `Test Files 18 passed (18)` / `Tests 464 passed (464)`，RC=0 |
| RED | `/tmp/t51-red.log` | 2 × 新增用例 `AssertionError`（旧词命中、`KEY.labelEnabled` undefined），`Tests 2 failed \| 7 passed (9)`，mtime 15:23:41 早于源码 15:23:49 |
| typecheck | 独立重跑 `/tmp/rev51-typecheck.log` | RC=0（`tsc --noEmit` 无诊断） |
| 占位标记 / 密钥 | `rg -n 'TBD\|TODO\|FIXME\|HACK\|XXX'` 两改动文件；新值均为 UI 文案 | CLEAN / CLEAN |
| 需求核对 | requirements.md:28（2.1 动作词）、:29（2.2 状态另处）、:37（3.1 启用开关带说明） | `testButton` 只含动作词「测试/Test」；状态词留在 `statusTesting*`；label+hint 供 3.1 参数段 |

发现（非阻塞）：

1. FYI：包级旧词仍 18 处，分布全在本票边界外的文件（README、package.json、cordis.patch.yml、`src/index.ts`、`client/settings/*` 与两个 settings spec），由 5.2/5.3/5.4 承接；其中 README / package.json / cordis.patch.yml 不在 5.2–5.4 任一票面的文件清单里，5.4「零命中汇总」需先定检索面（建议限 `src/`，与 5.3 同口径），否则这 3 个文件必红。
2. Suggestion：本票新增的负例断言把旧词字面量写进 `tests/client/i18n/locales.spec.ts`（4 处）。包级零命中扫描会命中测试自身；建议 5.4 检索面限 `src/`，或测试内用拼接字面量（`'测试' + '连接'`）。
3. Suggestion（5.2 前须裁决）：hint 是单条静态键且混合真假两态。shared 字段行对 `hintKey` 无条件取词（`settings-field-row.tsx:298`），若 5.2 原样传 `hintKey`，真态也会显示「关闭时工具未注册给模型——要恢复，请打开此开关后再保存」，与 `ui-design.md:57`（SC-22 第 9 条「为真时不出现该句」）冲突；5.2 需在真态换说明或另立真态 hint 键。本票按票面（只保证假态文案）不判红。
4. Suggestion：en 断言 `toContain('turn')` 会命中 `return` 之类词，收紧为 `turn this switch on`；`toContain('打开')` / `('保存')` 亦宜取整句片段。
