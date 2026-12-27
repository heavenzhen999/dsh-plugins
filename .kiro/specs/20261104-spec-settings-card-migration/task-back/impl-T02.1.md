---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-T02.1.log
---

## 变更摘要
2. `src/client/i18n/index.ts` 改 `KEY` 常量对象（`as const`）+ `ThinkZhKey = (typeof KEY)[keyof typeof KEY]` + `zh`/`en` 用 `[KEY.x]` 并以 `satisfies` 收口；删 8 个壳 chrome/保存类键；文件头注释改两层口径。
3. `src/client/index.ts` 注册点改 `registerPluginLocale(ctx.locale, NS, { zh, en })`（effect body 返回 `NOOP`），`:11` 注释同批改。
4. `src/shared/config.ts`：两字段 `?:` 收必填（三判据全成立），注释写明判据；`CONFIG_DEFAULTS` 保持唯一真源。
5. 用例 `tests/client/components/settings/register-render.spec.tsx` 重写为实时写形态：`makeScope(initial, onSet)`（带 `set` 记账 + `push`）、同值/零交互零写、单次拨动一条写、行内 `saved`/`error` 两态、在飞 `disabled` 阻断、`Object.values(KEY)` 键集；整块删掉 Save/未保存标记/`buildOps` 断言。
6. 越界 1 处（父控制器已裁决并追加进 `_Boundary`）：`tests/client/client-inject.spec.ts` 3 处「注册字典 === 本包字典」断言与 `registerPluginLocale` 的通用层垫底冲突，同义同步为 `{ ...SHELL_TEXT_ZH, ...zh }` / `{ ...SHELL_TEXT_EN, ...en }`，无新断言。
7. **F1 整改**：`src/client/components/assistant/labels.ts` 的唯一导出（`CARD_META` / `FIELD_COPY`）经 `rg` 核实生产代码零引用、仅被 `tests/client/components/assistant/labels.spec.ts` 引用 → 整文件删除，spec 一并删除（它只断言这两个死符号）；卡内旧 import 在换面时已随之消失。`rg -n 'CARD_META|FIELD_COPY' src tests` 现零命中。
8. 未碰其它包 / `dsh-plugin-shared` / `dsh-ui-plus`；未 `git add` / `commit`。

## 证据明细
- RED（用例先改、实现未动）：`test` RC=1，`Tests 9 failed | 98 passed`；失败原因：读旧契约 `draft[key]` → `TypeError: Cannot read properties of undefined (reading 'chineseThinking')`（契约不符，非语法错/无关错）。原始输出见 `.log` §RED。
- GREEN：`typecheck` RC=0 / `error TS` 0 处；`test` RC=0 / `107 passed`（18 files）。
- F1 后复验：`typecheck` RC=0 / 0 错误；`test` RC=0 / `104 passed`（用例数因删 `labels.spec.ts` 的 3 条而下降，预期）；`rg 'CARD_META|FIELD_COPY'` 退出码 1、0 行。
- 附加自检：`rg "scope\.(set|unset|mutate|write)\(|useSyncExternalStore"` 同目录 0 命中（需求 1.9a / 2.1）；`oxlint --deny-warnings` 0/0；`oxfmt --check` 全合规。

## 评审整改
- F1（本轮已清）：删 `src/client/components/assistant/labels.ts` 与 `tests/client/components/assistant/labels.spec.ts`，消除需求 3.2 禁止的 `CARD_META` 标题常量与「字段 → 键」第二份映射。`rg` 引用面核实：本包内除该 spec 外零引用，无其它活符号需要保留。
- F2（保留现状）：同值短路由壳持有，本文件仅钉「无交互 / 同值快照推入 → 零写」，属可信但非直接命中壳判据的回归钉。
- F3/F4（不改）：`void` + `NOOP` 与 `dsh-ui-plus` 样板同形；回执措辞已在本版更正（Body props 面为 5 字段 + 行内辅助，非「6 字段」）。
