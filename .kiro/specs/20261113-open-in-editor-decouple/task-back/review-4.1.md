---
STATUS: DONE
VERDICT: APPROVED
TASK: 4.1
RC: 1
EVIDENCE: task-back/impl-4.1.log · /tmp/r41-test.log · /tmp/r41-tc.log · /tmp/r41-lint.log · /tmp/r41-fmt.log · /tmp/r41-repo.log
---

## 变更摘要

`RC` = `pnpm -C packages/dsh-open-in-editor test` 的退出码（1；失败 23 项全为 5.x/6.1/8/10.1 承接的既有红点，本任务文件 10/10 通过）。`git diff` 只有两个文件（`src/client/components/menu/app-labels.ts` −68/+19、`tests/client/components/menu/app-labels.spec.ts` −2/+18），`src/client/i18n/index.ts` 零改动。五点判定全部成立，判 APPROVED；两条 Suggestion 为非阻塞的护漏建议。

## 证据明细

### 机械检查

| 检查 | 结果 |
|---|---|
| `pnpm -C packages/dsh-open-in-editor test` | RC=1；`Test Files 3 failed \| 21 passed (24)`、`Tests 23 failed \| 394 passed (417)`；`✓ tests/client/components/menu/app-labels.spec.ts (10 tests)` |
| 失败文件面 | 仅 `tests/behaviors/index.spec.ts`、`tests/smoke.spec.ts`（`src/commands/open.ts` 已删，属任务 3 承接）、`tests/client/components/settings/settings-card.spec.tsx`（`open-in-editor-settings-card.tsx:447` 读 `value.customCommands.map`，属 5.x） |
| 基线对比 | 任务 3 收口 `23 failed \| 392 passed (415)` → 本次 `23 failed \| 394 passed (417)`：失败数 **未增**，通过数 +2（恰为新增两断言） |
| `pnpm -C packages/dsh-open-in-editor typecheck` | RC=2，`error TS` **43** 条（与任务 3 基线 43 相同）；`grep -c app-labels` = **0**；错误全在 settings-card.spec.tsx(19) / open-in-editor-settings-card.tsx(13) / behaviors/index.spec.ts(4) / smoke.spec.ts(2) / service-face.spec.tsx(2) / open-in-app-menu.spec.tsx(2) / run-api.ts(1) |
| `pnpm lint` | RC=0 |
| `pnpm fmt:check` | RC=0（559 文件） |
| `pnpm check:repo` | RC=0（18 段 / 9 包） |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（两文件零命中） |
| 密钥扫描 | CLEAN |
| 边界 | WITHIN（`_Boundary: AppRoster` = `src/client/components/menu/app-labels.ts` + 其测试） |
| RED 证据 | VERIFIED（`impl-4.1.log`：`Tests 1 failed \| 9 passed (10)`，失败项为新增的 `toBe` 同一引用断言） |

### 五点判定

1. **「不自持 id 名单」成立。** `git show HEAD:` 对照：旧的 `APP_LABEL_KEY_IDS`（35 项字面量，含官方 34 项 + `qoder`）与旧 `TERMINAL_FAMILY`（8 项字面量）/`TERMINAL_ROW_ID` 全部消失；`rg 'APP_LABEL_KEY_IDS' packages/` 在源码与测试中零命中（仅历史 spec 文档提及）。新实现 `import { EDITOR_ORDER, TERMINAL_FAMILY, TERMINAL_ROW_ID } from '../../shared/editor-catalog.ts'`，`TERMINAL_FAMILY`/`TERMINAL_ROW_ID` 走 `export { … }` 原引用再导出（不是拷贝），`APP_LABEL_KEY` 由 `for (const id of EDITOR_ORDER)` 生成。文件从 86 行降至 37 行。

2. **「只保留 locale 键名派生」语义不变。** `APP_LABEL_PREFIX = 'app.'` 与 `appLabelKeyOf` 的 `app.<id>` 键名形态一字未改；键集与顺序现恒等于 `EDITOR_ORDER`（35 项，`qoder` 末位）。未顺手改键名/键前缀，`src/client/i18n/index.ts` 未触碰（`git diff --name-only` 仅两文件），`locales.spec.ts` 的 35 键全等断言仍绿（14 tests passed）。

3. **「可命名过滤」语义保持（且被收紧到名册真边界）。** `appLabelKeyOf` 名册内 → `app.<id>`，名册外 → `null`，调用方 `open-in-app-menu.tsx:424` / `open-in-editor-settings-card.tsx:470` 的 `!== null` 跳过逻辑未改。未出现「未知名回落首个」式放宽；名册内项未被误滤（`APP_LABEL_KEY` 键集与 `EDITOR_ORDER` 全等 + 35 项硬断言双保险）。一处**行为收紧**：表体由 `Object.fromEntries` 改为 null-prototype（与 `editor-catalog.ts` 的 `SPEC_TABLE` 同口径），`appLabelKeyOf('constructor' / 'toString' / '__proto__')` 由「返回原型成员」变为 `null`——这正是票面所要求「名册外 id 返回空」的既定语义，属修缺陷而非改语义，且不改变任何既有 id 的结果。附带 FYI：该收紧无断言守护（见 Suggestion 1）。

4. **文案零改动。** `src/client/i18n/index.ts` 无 diff；`app-labels.ts` 内无任何 zh/en 文案字面量（唯一字符串常量是键前缀 `'app.'`），注释里出现的「文案」字样是说明性中文。

5. **测试在断言不变量，且不是空断言。** 名册 35 项由测试侧**硬写**的 `OFFICIAL_IDS`（34 项官方顺序）+ `QODER_ID` 作为期望值（`expect(ROSTER_IDS).toHaveLength(35)` 且 `toEqual` 逐项），与真源独立；终端族 8 项同样是测试侧硬写的 8 项字面量 + `toHaveLength(8)`；名册外 id 返回空的四条断言（`__unknown__` / `''` / `Cursor` / `Qoder`）保留。新增两条断言方向正确：`Object.keys(APP_LABEL_KEY) ≡ EDITOR_ORDER` 是**漂移护栏**（防日后重新自持副本），`toBe` 同一引用断言「零本地副本」；二者不是「从真源取、再跟真源比」的自证——硬写期望值那层仍是主力锚点。RED 只覆盖了 `toBe` 这一条（另一条在旧实现下本就通过），属可接受的护栏型测试。

### Findings

1. **Suggestion（非阻塞）**：null-prototype 表体这一防御性改动**无测试守护**。现有断言在 `Object.fromEntries` 版本下同样全绿（键集/顺序/35 项都不变），故日后若有人把表体改回 `Object.fromEntries`，测试不会红，而 `appLabelKeyOf('constructor')` 会重新返回一个函数。建议在 `tests/client/components/menu/app-labels.spec.ts` 补一句 `expect(appLabelKeyOf('constructor')).toBeNull()`（`toString` / `__proto__` 同理），把该性质钉住。
2. **FYI**：`_Requirements: 1.1, 1.5, 4.5` 中 4.5（Qoder 隐藏 VSCode 时按替代后可见列表算默认项）由 4.3/4.5 的合并层与 `open-in-app-menu.tsx` 承接，本任务只供读面（键集与顺序恒等于 `EDITOR_ORDER`，合并层无需第二张名单），判定不越界。
3. **FYI**：`src/shared/editor-catalog.ts` 零 IO / 零 locale / 零图标（无 `node:*` import、无 `fs`/`process`），client 引入该模块不产生浏览器半区违规；design.md「shared 是两半区共用面」与 catalog 自身 JSDoc 均已就此背书。

### 整改要求

无（APPROVED）。上述 Suggestion 可在 4.2 一并顺手补，不构成接受门槛。
