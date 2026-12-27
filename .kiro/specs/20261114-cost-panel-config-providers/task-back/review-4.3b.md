---
VERDICT: APPROVED
TASK: 4.3
RC: typecheck=0 test=0（1185 例）
EVIDENCE: task-back/review-4.3b.log（两次变异 + 两次探针 + 还原证明 + DARK_ATTRIBUTE 出处核实）
---

## 结论摘要

上一轮唯一阻塞项（守卫只扫 `.css`/`.tsx`，`.ts` 里 8 处运行期色值漏检）**已闭合**：实扫 22 文件、后缀集恰为 `.css/.ts/.tsx`，`panels/tokens.ts` 与 `panels/view.ts` 均在范围内，且该后缀集被 `:336` 长期钉死。
欠账清单改按文件登记完整多重集：两文件实测/登记归一化后逐项相等（tokens.ts 5 项含 `#d29922` 两次、`#d33`；view.ts 3 项）；插入不存在条目即红，整文件豁免的老路已堵死。
判别力实测成立：变异 A（view.ts 加 `#123456`）RC=1、变异 B（`#2ea043`→`#2ea044`）RC=1、附加变异 C（`#d29922`→`#d33`，**集合不变、重数变**）RC=1 —— 比的是内容与重数，不只条数。全部还原后 10/10 绿，`git diff`/`status` 零残留。
另两条整改亦成立：`declsOf` 改 `matchAll` + 唯一性断言（注入第二个 `:root` 后 3 例转红）；`DARK_ATTRIBUTE` 出处经 DSH 检出目录 grep 核实为两处皆真（`ui-theme/boot-theme.ts:42` 启动期、`ui-layout/theme-presenter.ts:17,75,76` 运行期），注释无误。
残留 2 条非阻塞（Suggestion）：`rgba()` 只记函数名前缀，同调用内改分量抓不到（新增一处仍抓）；字面量扫描未剥注释，注释引色值会假红（安全方向）。

## 证据明细

### 1. 门禁（本评审复跑，非采信回执）

```
pnpm -C packages/dsh-cost-panel typecheck > /tmp/r43b-tc.log 2>&1; echo TC_RC=$?   → TC_RC=0
pnpm -C packages/dsh-cost-panel test      > /tmp/r43b-test.log 2>&1; echo TEST_RC=$? → TEST_RC=0
Test Files  43 passed (43)／Tests  1185 passed (1185)
```

占位标记 `TODO|FIXME|HACK|XXX|TBD` = 0（spec / tokens.module.css / index.ts / 设计台 tokens.css）；密钥模式命中 = 0。

### 2. 扫描范围（复刻 `styleAndViewFiles` 于 `src/client`）

```
files=22  suffixes=.css,.ts,.tsx
panels/tokens.ts 命中=true   panels/view.ts 命中=true
```

`tokens.spec.ts:336` 另有断言把后缀集钉死为 `['.css','.ts','.tsx']`，只扫样式表会红——上一轮的漏洞路径被这一条长期守住。

### 3. 登记集 vs 实测集（多重集，归一化后）

```
panels/tokens.ts 实测(5) sorted=#2ea043|#4d6bfe|#d29922|#d29922|#dd3333
  登记 literals(5) = #2ea043, #4d6bfe, #d29922, #d29922, #d33  → 逐项相等（#d33 两侧同走 normalizeValue）
panels/view.ts   实测(3) sorted=#0f9d58|#4d6bfe|#8b5cf6
  登记 literals(3) = #0f9d58, #4d6bfe, #8b5cf6                → 逐项相等
```

比对实现（`tokens.spec.ts:357-360`）：两侧各自 `map(normalizeValue)` 后 `sort().join('|')` 相等才通过——长度与重数都参与判定。§3 里 `#d29922` 出现两次就登记两次，属真多重集。

清单自证断言（`:367-369`）实测有效：向清单插入一条不存在的 `panels/does-not-exist.ts` →

```
AssertionError: 欠账清单里的文件已无字面量或路径不存在，应删掉该条: expected [ 'panels/does-not-exist.ts' ] to deeply equal []
STALE_RC=1
```

即「整文件豁免」那条老路已被堵死：文件被改造清空后该条必须删除，否则红。

### 4. 变异 A —— view.ts 新增未登记色值

```
src/client/components/panels/view.ts:  openrouter: '#8b5cf6',  +  'command-code': '#123456',
git diff --stat HEAD -- packages/dsh-cost-panel/src
 packages/dsh-cost-panel/src/client/index.ts       | 5 +++++
 packages/dsh-cost-panel/src/client/components/panels/view.ts | 1 +
MUTA_RC=1
  panels/view.ts（登记集不符）: 实测 #4d6bfe, #0f9d58, #8b5cf6, #123456 / 登记 #0f9d58, #4d6bfe, #8b5cf6
```

### 5. 变异 B —— tokens.ts 已登记值改值

```
STATE_COLORS.ok: '#2ea043' → '#2ea044'
MUTB_RC=1
  panels/tokens.ts（登记集不符）: 实测 #2ea044, #d29922, #dd3333, #d29922, #4d6bfe / 登记 #2ea043, #4d6bfe, #d29922, #d29922, #d33
```

### 6. 附加变异 C —— 只改重数、不改集合（多重集判据的单证）

```
TIER_OFFPEAK_COLOR: '#d29922' → '#d33'（该文件集合仍为 {#2ea043,#4d6bfe,#d29922,#d33}，但 #d29922 由 2 次变 1 次、#d33 由 1 次变 2 次）
MUTC_RC=1
  panels/tokens.ts（登记集不符）: 实测 #2ea043, #d29922, #dd3333, #dd3333, #4d6bfe / 登记 #2ea043, #4d6bfe, #d29922, #d29922, #d33
```

若比对退化成集合（`new Set(...)`），此变异会静默通过——现行实现对多重数敏感，可判。

### 7. 附加探针 —— `declsOf` 选择器唯一性

向 `styles/tokens.module.css` 末尾追加第二个 `:root { --dcp-duplicate-block: #abcdef; }` →

```
Error: 选择器块 :root 在源文本里出现了 2 次，应唯一（tokens.spec.ts:61）
DECL_RC=1（3 例转红：浅色取值/非空转/浅色对比度）
```

上一轮记为「隐患」的 `exec` 单块取法已改为 `matchAll` + `blocks.length > 1` 抛错，隐患关闭。

### 8. `DARK_ATTRIBUTE` 出处核实（在 `~/Workspaces/deepseek-harness/` 实 grep）

```
packages/client/ui-theme/src/boot-theme.ts:42:  document.body.toggleAttribute('data-ds-dark-theme', dark)
packages/client/ui-layout/src/client/theme-presenter.ts:17: export const DARK_ATTRIBUTE = 'data-ds-dark-theme'
packages/client/ui-layout/src/client/theme-presenter.ts:75:    if (scheme === 'dark') body.setAttribute(DARK_ATTRIBUTE, '')
packages/client/ui-layout/src/client/theme-presenter.ts:76:    else body.removeAttribute(DARK_ATTRIBUTE)
```

两文件均真实存在且确实写入该属性：`boot-theme.ts` 把属性写进启动期内联脚本（`dark` 由 preference/`prefers-color-scheme` 决定，启动即定调），`theme-presenter.ts` 在运行期 `apply(snapshot)` 里同步/移除。三处注释（`tokens.module.css:13-15`、`tokens.spec.ts:37`、设计台 `tokens.css:56-57`）表述与之一致，无非实陈述。

### 9. 还原证明（三处变异 + 两处探针全部原样还原）

```
git diff --stat HEAD -- packages/dsh-cost-panel/src design
 design/cost-panel-sidebar/tokens.css        | 23 +++++++++++++++++++++++
 packages/dsh-cost-panel/src/client/index.ts |  5 +++++
 2 files changed, 28 insertions(+)

git diff HEAD -- packages/dsh-cost-panel/src/client/panels   → 空（TS 文件零差异）
git status --porcelain -uall
 M design/cost-panel-sidebar/tokens.css
 M packages/dsh-cost-panel/src/client/index.ts
?? …/task-back/impl-4.3.md
?? …/task-back/review-4.3.md
?? packages/dsh-cost-panel/src/client/styles/tokens.module.css
?? packages/dsh-cost-panel/tests/client/styles/tokens.spec.ts
（新增本轮 ?? …/task-back/review-4.3b.md、review-4.3b.log）
```

`design/tokens.css` 与 `index.ts` 的两处改动是 4.3 本票既有产出（深色块回写 + 副作用导入），不属于变异残留。全部还原后单跑该 spec：`Tests 10 passed (10)`，RESTORE_RC=0。

### 10. 残留（Suggestion，非阻塞）

1. `COLOR_LITERAL` 对 `rgb()/rgba()` 只捕获函数名前缀（登记条目即 `rgba(`）。后果：在已有 `rgba(...)` 调用内改分量（如 `rgba(127,127,127,.25)` → `rgba(0,0,0,.9)`）不会被集比对抓到；新增一处 `rgba()` 仍会因重数变化转红。命中的 4 条 `rgba(` 全在 5.x/7.x/8.x 待改造的样式表里，且 `.ts` 面全是 hex —— 不影响本轮判定。要收紧可把正则改为捕获完整 `rgba?\([^)]*\)`。
2. 字面量扫描未剥注释（`declsOf` 剥了、该扫描没剥）。注释里引用色值会算作命中 → 可能假红，方向安全；但反之「注释里藏色值」不会被当成漏检，无实质风险。
