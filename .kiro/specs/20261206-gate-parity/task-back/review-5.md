---
STATUS: DONE
TASK: 5
RC: 1
EVIDENCE: task-back/review-5.md
---

## 变更摘要

- VERDICT：**APPROVED**（末尾 `STATUS: PASS`）。上轮三条全部解决，两条自述差异经探针判定均为**可接受**（非再次收面）：`hit.carrier === true` 守卫是「只在 carriers 上筛」的自然收尾；值比对由行文本 `matchAll` 切到 AST `StringLiteral` 属净收益的通道切换（两处误报消失、一处逃逸被逮住，无真命中丢失）。
- 上轮 Critical 已消除：函数体 / 默认导出 / 类属性三处错误值字面量，本轮自跑 **3 条「不一致」**，与 `git show HEAD:scripts/check-repo.mjs` 版逐行同数同文（上轮该场景 NEW 为 0 条、RC=0）。
- 三面（值比对 / 计数 / 判定无法执行）在代码、`design.md:533`、条款 `判定方式`、`负例复验` 四处同向，无新旧并存；`let` / `var` 口径两面一致（不计承载、值比对照旧）。
- 门禁：`config` RC=0；`check:standards` RC=0；`fmt:check` RC=0；`lint` RC=0；`check:repo` RC=1 仅基线 `R-1-CM-RT-14`。边界：4 文件 + 回执，`packages/**`、`scripts/lib/**` 零改动，探针与临时脚本已删净。
- 余一条非阻断建议（门禁规范承载描述可补「承载位」一词）与两条 FYI，见 FINDINGS 2–4。

## 证据明细

### 0 上轮三条逐条标记

| 上轮项 | 状态 | 本轮自跑依据 |
|---|---|---|
| ① Critical：`isCarrierLiteral()` 加在上报条件上，值比对被收窄成假绿 | **已解决** | 现 `collectNamespaceHits()` 对全部同形字面量 `report({ …, carrier: isCarrierLiteral(node) })`（`check-repo.mjs:1317` / `:1322-1325`），`carriers` 与计数分支才筛 `carrier === true`（`:1278` / `:1291`）。探针三例：函数体 `return getNs('…-wrong')`、`export default '…-wrong'`、类属性 `readonly ns = '…-wrong2'` → 本轮 **3 条「不一致」**（`ns-probe-fn.ts:8` / `ns-probe-default.ts:1` / `ns-probe-class.ts:2`），与 HEAD 版脚本**逐行相同**（NEW RC=1 / HEAD RC=1；上轮 NEW RC=0 / 0 条） |
| ② Important：三处口径未同向 | **已解决** | `design.md:533` 合成一句「值比对覆盖 `src/**` 全部同形字面量；出现计数只认独立取值位（承载位）的 `const` 初值」；条款 `判定方式`（`1-host-配置与设置.md:50`）拆成三面同序；`负例复验`（`:52`）补本轮读数。`grep -rn "checkNamespaceExpression\|NAMESPACE_CONST\|NAMESPACE_LITERAL\|SINGLE_STRING_LITERAL" scripts/ docs/standards/ docs/门禁规范.md` → 0 命中，无新旧并存 |
| ③ Suggestion：承载谓词缺 `const` 校验 | **已解决** | `isCarrierLiteral()` 收尾处 `ts.isVariableDeclarationList(parent.parent) && (flags & ts.NodeFlags.Const) !== 0`。探针：`export let` / `export var` 同值初值 → **0 条**（不计承载），`export let …-wrong3` → **1 条「不一致」**（`config.ts:426`），与 HEAD 读数一致 |

### 1 两条自述差异的判定（本轮新出现，须裁定）

**差异 A：计数分支再加 `hit.carrier === true` 守卫 → 判定：自然收尾，不是再次收面。**

探针「两处真承载 + 一处同值片段」（`export const A_CARRIER = 'heavenzhen999-dsh-cost-panel'` 与 `export const B_FRAG = 'heavenzhen999-dsh-cost-panel' + ''`，叠加既有 `i18n/index.ts:27`）：

```
packages/dsh-cost-panel/src/client/i18n/index.ts:27: …出现 2 次…
packages/dsh-cost-panel/src/shared/config.ts:424: …出现 2 次…
packages/dsh-cost-panel/src/shared/config.ts:425: 命名空间值不是字面量，判定无法执行…
check:repo失败（3 处）  RC=1
```

若无该守卫，同一状态会出 4 条（片段行再被算成第 3 处、三条消息都写成「出现 3 次」）。计数面仍是「只在 carriers 上筛」：两处真承载各一条、片段只吃「判定无法执行」，条目归属正确。判定面没有比上轮更窄（值比对面全量、计数面仍是 const 承载位）。

**差异 B：值比对通道由行文本 `matchAll` 变 AST `StringLiteral` → 判定：可接受，且是净收益；不必在条款里单列差异。**

三形态实测（同一探针追加于 `config.ts`）：

| 形态 | HEAD（行文本） | 本轮（AST） | 说明 |
|---|---|---|---|
| 模板串原文里带引号的同形文本 `` `详见 '…-wrong4'` `` | 1 条「不一致」+1 条「判定无法执行」 | 仅 1 条「判定无法执行」 | 误报消失（模板原文不是字面量节点） |
| 正则字面量文本 `/'…-wrong5'/` | 1 条「不一致」+1 条「判定无法执行」 | 仅 1 条「判定无法执行」 | 误报消失 |
| 转义字面量 `'heavenzhen999\u002ddsh-cost-panel-wrong6'` | 0 条 | 1 条「不一致」 | 旧通道抓不到、新通道抓得到（真实字符串字面量） |

结论：两处误报消失、一处逃逸被逮住，无真命中丢失；`判定方式` 行已写明「在 `src/**` 的语法树上…全部同形字面量」，术语本身即排除模板原文 / 正则文本，无需另写差异条。

### 2 其余必查项读数（全部自跑）

1. 同值常量负例（`config.ts` 追加 `export const NS_PROBE = 'heavenzhen999-dsh-cost-panel'`）→ RC=1、**2 条**（`i18n/index.ts:27` / `config.ts:424`），消息含总数与改法、句末 `（R-1-HS-CFG-4）`；还原后 RC=0。
2. 片段负例：`const NS_CAT = '…' + ''` → **1 条**「判定无法执行」（`:424`），`:27` 不被报「出现 2 次」；模板串与数组 `join` 各 1 条（`:424` / `:425`）。
3. 兄弟声明符：`export const NS_SIBLING = '…', VERSION_SIBLING = 1` → 2 条计数（`:27` / `:424`），不再有 HEAD 的「判定无法执行」误报。
4. 排除面：注释内同值 + `packages/dsh-cost-panel/tests/ns-probe.test.ts` 同值 → RC=0、0 条；探针目录已删净。
5. 承载位值不等（`i18n/index.ts:27` 改 `…-wrong`）→ 1 条「不一致」，不叠加计数。
6. 门禁：`config` RC=0；`check:standards` RC=0（19 族 / 143 条款 / 31 登记）；`fmt:check` RC=0（719 文件）；`lint` RC=0；`check:repo` RC=1，唯一命中 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14`（基线红点，非本任务引入）。
7. 残留与边界：`git -c core.quotePath=false diff --stat` = `design.md` 5 行 / 条款文件 4 行 / `门禁规范.md` 4 行 / `check-repo.mjs` 223 行；untracked 仅 `impl-5.md` 与本回执；`git diff --check` RC=0；新增行无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`、无凭据；HEAD 版临时脚本与全部探针文件已删除（`git status --porcelain` 复归 6 项）。
8. 回执：`impl-5.md` 结构合规（YAML 四行 + 变更摘要 + 证据明细），自述读数与我的自跑读数逐项一致（含三处错误值 3 条、`let`/`var` 0 条、`let` 错误值 1 条）。

### FINDINGS

1. **已解决（上轮 Critical / Important / Suggestion 全部收口）** — 见 §0 三行；值比对面恢复 HEAD 等强，三处口径同向，承载谓词带 `const`。
2. **Suggestion（非阻断）** — `docs/门禁规范.md:23` 的 CFG-4 承载描述仍写「出现计数（AST 字面量，每包 ≤1）」，未点出「承载位」这一限定；条款 `判定方式` 与 `design.md:533` 已写明「只认独立取值位的 `const` 初值」。建议就地补两字为「出现计数（AST 字面量，限承载位，每包 ≤1）」，让 15.1 的「三处表述无矛盾」核对无歧义可依。
3. **FYI** — 计数面按 `requirement 6.2` 的承载位口径收在 `const` 初值，故「同值副本落在函数体片段 / `let` / 调用实参」这类位置只参与值比对、不产生计数条目（实测：函数体同值副本 0 条计数）。该口径已写进 `判定方式` 计数面，属已声明范围而非静默旁路，无需整改；若收口时要求与 `requirement 6.1` 字面（「字符串字面量出现两次及以上」）逐字对齐，可在需求侧留一句解释，不在本任务面内。
4. **FYI** — `design.md` 的 Intent 行仍写「同一命名空间字面量在一个包里出现两次即报」，是概览句；正文 533 行已是「承载位」限定，不构成并存两说，无需改。

### REMEDIATION

无强制整改项。Suggestion 2 可与任务 14 收口同批做（一行改动，不需重跑判据）。

STATUS: PASS
