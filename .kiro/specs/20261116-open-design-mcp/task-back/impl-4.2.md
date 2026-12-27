---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/design-alignment.md
---

## 变更摘要

- 逐屏复核完成：五屏 × 六折叠态 + 结果区三态 + 展开态七项，两侧均用真实渲染对照（稿侧 CDP 截图 + `check_design`；实现侧临时 vite 渲染台挂真实组件截图，用后已删）；结论表与去路见 `task-back/design-alignment.md`。
- 实现偏离稿 → 改实现：`probe-result.tsx` 三支补 `role="status"`（进行中另补 `aria-live="polite"`）、成功/失败补稿上的 ✓ / ! 图标；`probe-result.spec.tsx` 的 `summaryText()` 改为按 `PROBE_RESULT_TESTID` 排除结果区，并新增 2 条断言。
- 稿偏离字典 → 改稿：`card-states.html` 空态说明去「22 个」；`card-mobile.html` 两处徽标补「· 22 个工具」；`card-expanded.html` / `card-mobile.html` 补就地提示位（3.5 的 8 句），`components.css` 加 `.notice`。
- 失败态「本次用到的端点」灰行按 ① 处置：删稿该行 + 同批删死键 `testEndpointFailed`（`KEY`/`zh`/`en`/`locales.spec.ts`），需求 4.4 的成功态端点行保持不动，理由见 design-alignment §4。
- 第 1 轮评审整改（全部文档面，代码与稿的 HTML 未再动）：新增 todo #7 登记本票的 `.notice` 改稿并标 `MANUAL_VERIFY_REQUIRED`；design-alignment 手机屏行补「缺解析预览七项」「缺清除配置」两项去路、把「提示文案 `hintPasteShort` vs `hintPaste`」单列为 #6 并从死键归因里摘出、修正 §3 里提示位相对保存行的陈述（手机屏在保存按钮之后）、todo #2 改为「删『取消』+ 补展开 chevron」且与 #3 的空态 chevron 合并为一条、#4 补「清除配置」。
- 七条未对齐项（编号 1–7）全部登记 `docs/todo/20261118-open-design-mcp-设计稿对齐.md` 并标 `MANUAL_VERIFY_REQUIRED`，回传控制器裁决；本票不加改稿票。
- 复评 S1–S5 文档整改（只动文档，代码与稿的 HTML/CSS 零改动）：todo 抬头改成「已就地处理且只动文案的不登记、动了稿结构的照常登记并标 `MANUAL_VERIFY_REQUIRED`」，容纳 #7；手机行不再判「提示位同位置」，改为指向 #7（稿在保存按钮之后、实现在保存行之前）；裁定归因统一为「控制器已裁定保留」；失败态稿列补「（本票已删该行）」；四处行号按现稿校正（#4 清除行 `card-expanded.html:116-118`、#5 面板至 `card-mobile.html:108`、#7 `.notice` 在 `card-expanded.html:88` 与 `card-mobile.html:90`）。
- 顺带登记不改实现：`card-model.ts` 的 `transportFailure` 把网络层异常映射成 `stage:'connect'`。

## 证据明细

改动的文件（10 改 + 2 新增）：
- 实现：`src/client/components/settings/probe-result.tsx`、`src/client/components/settings/open-design-mcp-settings-card.module.css`（`.resultHead svg{flex:0 0 auto}`）、`src/client/i18n/index.ts`（删死键 + 计数注释改 51）。
- 测试：`tests/client/components/settings/probe-result.spec.tsx`、`tests/client/i18n/locales.spec.ts`。
- 稿：`design/open-design-mcp/{card-states,card-mobile,card-expanded,card-testing}.html`、`design/open-design-mcp/components.css`。
- 新增：`docs/todo/20261118-open-design-mcp-设计稿对齐.md`（7 条，全标 `MANUAL_VERIFY_REQUIRED`）、`.kiro/specs/20261116-open-design-mcp/task-back/design-alignment.md`。

RED（先写断言后改实现）：`task-back/logs/impl-4.2-red.log`
- 失败 2 条：`expected null to be 'polite'`（进行中缺 `aria-live`）、`expected null not to be null`（成功标题前缺 `svg`）。

验证（第 1 轮整改后重跑，RC 全 0，日志在 `task-back/logs/`）：
- `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → `impl-4.2-test.log`：20 文件 / 224 用例通过。
- `pnpm -C packages/dsh-open-design-mcp typecheck` → `impl-4.2-typecheck.log`：RC=0。
- `pnpm -C packages/dsh-open-design-mcp build` → `impl-4.2-build.log`：RC=0（tsc + tsdown 双入口）。
- `pnpm check:repo` → `impl-4.2-check-repo.log`：RC=0（`check:repo通过（扫描 18 段 / 10 包）`）。
- `pnpm check:standards` → `impl-4.2-check-standards.log`：RC=0（`check:standards通过（19 个族登记）`）。
- 复评 S1–S5 只改文档，故本轮未重跑 `test` / `typecheck` / `build`（代码零改动，上列读数仍对应同一份源码）。
- `node_modules/.bin/oxfmt <5 个改动文件>` → `impl-4.2-oxfmt.log`：RC=0；`node_modules/.bin/oxfmt --check packages` → `impl-4.2-oxfmt-check.log`：RC=0，603 文件。
- `check_design`（390×844 与 1280×800，`design/open-design-mcp/` 五屏）：零问题（修好 0 个，新出 0 个）。
- 未跑 `pnpm check:all`（票面明令不跑）。

真实渲染截图（临时，`/tmp/od-shots/`）：
- 稿：`design-card-{collapsed,states,expanded,testing}-1280.png`、`design-card-mobile-390.png`、`design-card-expanded-390.png`。
- 实现：`{collapsed-empty,collapsed-disabled,collapsed-unparsed,collapsed-connecting,collapsed-connected,collapsed-failed,expanded,result-pending,result-ok,result-fail,notice-detect-fail,notice-parse-error}-1280.png`、`collapsed-connected-390.png`、`expanded-390.png`、`result-ok-390.png`。

需求 / 设计章节：requirements.md 6.3（验收 2 的六态与结果区三态覆盖由逐屏表逐条点名）；design.md 567–598（SettingsCard 的折叠/展开字段面、解析预览七项、结果区四字段）。

CONCERNS：
- 七条未对齐项需控制器裁决（#1/#2/#4/#5/#6 建议新增改稿票，#3 建议契约票，#7 已获裁定保留、待改稿票补说明），本票按边界未擅自改稿。
- 删 `testEndpointFailed` 会改 3.3 建立的字典键集（52 → 51），`i18n/index.ts` 的计数注释已同步；若控制器改判保留该键，需回滚这一处与 `card-testing.html` 的删行。
- 手机屏仍有三处与实现的结构差（行序、缺七项预览、缺清除配置）与一处文案差（`hintPasteShort`/`hintPaste`），均已在 todo #5/#6 给出二选一处置。
