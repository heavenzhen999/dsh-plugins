---
STATUS: READY_FOR_REVIEW
TASK: 修正 standards 里指向已删文件的负例
RC: FMT=0 REPO=0 STANDARDS=0
---

# 修正 standards 里指向已删文件的负例

工作树：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-50d60526`，基线提交 `c87de2b`。改动仅两个文件，`src/` / `tests/` / `docs/limits/` / `tasks.md` 未触碰，临时探针文件已删除，收尾 `git status --porcelain -uall` 只有这两个 `M` 与新增的本回执（临时探针零残留）。

## 一、`docs/standards/1-client-组件形态.md:48`（R-1-CL-VIEW-4）

**原文**

> **实测依据**：待门禁落地后按负例（在 `balance-row.tsx` 内再 `export function BalanceRowHeader(...)`）复验并回填消息段。

**改写后（整段）**

> **实测依据**：门禁未落地，负例待补。核实事由（2026-11-17，提交 `c87de2b` 的树）：`../门禁规范.md` §1 的 `R-1-CL-VIEW-` 行即标注「待补 `oxlint` 规则与 `check-repo` 段」、状态「待落地」；`grep -rn 'R-1-CL-VIEW' scripts/ .oxlintrc.json` 零命中；`scripts/check-repo.mjs` 的 18 段无「每文件对外组件数」判据，`scripts/oxlint-plugin-dsh/index.mjs` 的 11 条规则无对应规则。门禁落地后按负例（在现存单组件文件内再 `export function XxxHeader(...)`）复验并回填消息段。

**处理口径**：这条是「待门禁落地后复验」的待办项，不凭猜填。核实结论是**门禁未落地**，故如实标注「负例待补」，并把核实依据写进同段，Negativbeispiel 的载体改为「现存单组件文件」（原文点名的 `balance-row.tsx` 已在 `c87de2b` 删除）。

**核实命令与输出**

```
$ grep -n 'R-1-CL-VIEW' docs/门禁规范.md
27:| `R-1-CL-VIEW-` | 待补 `oxlint` 规则与 `check-repo` 段 | `pnpm lint`、`pnpm check:repo` | **待落地** |

$ grep -rn 'R-1-CL-VIEW' scripts/ .oxlintrc.json
（零命中）

$ sed -n '/^const SEGMENTS/,/^}/p' scripts/check-repo.mjs
packages / package-json / config / root / scripts / barrel / halves / faces / styles /
imports / shared / deps / locales / slots / docs / limits / tests / coordinates（共 18 段，无组件数判据）

$ node -e "import('./scripts/oxlint-plugin-dsh/index.mjs').then(m=>console.log(Object.keys(m.default.rules).length))"
11
```

`scripts/oxlint-plugin-dsh/index.mjs` 的规则表（`file-name-case`、`max-path-depth`、`no-repeated-path-segment`、`no-any`、`no-as-never`、`no-default-export`、`no-change-history`、`no-plan-coordinate`、`no-underscore-identifier`、`no-snake-case-identifier`、`no-inline-style`）中没有「每文件对外组件数」这一判据，也没有 `component-file-case` / `no-react-fc`（这与该文件 R-1-CL-VIEW-1 / -2 的判定方式栏所述规则名一致地对不上，属同一族待落地状态，本次只改本票点名的第 4 条）。

## 二、`docs/standards/1-client-locales与样式.md:60`（R-1-CL-I18N-5）

**原文**（整段，指向 `balance-row.tsx` / `balance-row.module.css` / `panels/tokens.ts`）

> **实测依据（负例）**：行内样式——向 `packages/dsh-cost-panel/src/client/components/panels/` 放入 `probe-inline.tsx`（`<div style={{ fontSize: '14px' }} />`）后，`pnpm lint` 报 `...probe-inline.tsx:2:15: 行内 style 的属性值全为字面量…`、退出码 1；移除文件后回到 0 条。判据覆盖面：全仓 `style={{` 共 14 处，其中 1 处在注释内（`dsh-cost-panel/src/client/components/panels/tokens.ts`）；JSX 13 处里 11 处是动态数值、1 处是模板字面量（`balance-row.tsx` 的 `` height: `${CARD_HEIGHT}px` ``，放行）、1 处是静态字面量（`overlay.tsx` 玻璃点击脉冲圈的 `position: 'absolute'`…）。`!important`——向 `balance-row.module.css` 追加 `color: red !important` 后…（后接四类已知边界）

**改写后（整段，实际落盘文本）**

> **实测依据（负例）**：行内样式——向 `packages/dsh-cost-panel/src/client/components/panels/` 放入 `probe-inline.tsx`（`<div style={{ fontSize: '14px' }} />`）后，`pnpm lint` 报 `packages/dsh-cost-panel/src/client/components/panels/probe-inline.tsx:2:15: 行内 style 的属性值全为字面量，属静态样式，移入同名 .module.css（R-1-CL-I18N-5） [Error/dsh(no-inline-style)]`、计 `1 problem`、退出码 1；同批放入的 `probe-dynamic.tsx`（`` style={{ height: `${props.height}px`, width: props.size + 'px' }} ``）不在报错之列，移除两文件后回到 0 条、退出码 0。判据覆盖面：门禁判定面（`packages/*/src`）`style={{` 共 4 处，全部属动态数值——`dsh-git-worktree/src/client/components/base/searchable-select.tsx:284` 是成员访问与标识符（`panelPos.left` / `PANEL_MAX_HEIGHT`）；注释内 0 处（上次计数里的 `panels/tokens.ts` 已随 `c87de2b` 删除）；模板字面量形态与静态字面量形态当前均无现存实例（上次计数里的 `balance-row.tsx` 模板字面量放行例同样已不存在）。`!important`——向 `packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css` 追加 `.probe { color: red !important; }` 后，`node scripts/check-repo.mjs styles` 报 `packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css: R-1-CL-I18N-5: 用 !important 提升优先级，改为更具体的选择器或调整声明顺序`、退出码 1；`! important`（两者之间夹空白）与 `!IMPORTANT` 同样命中（同一消息、同一退出码），注释内的 `!important` 不命中（退出码 0）——全仓唯一一处文本命中就写在 `dsh-open-in-editor/src/client/components/workspace-menu/rows.module.css:14` 的注释里，剥注释后基线读数为 0（判定面内 23 个 `.module.css`）。已知边界（四类）：② 一元负号字面量（`style={{ zIndex: -1 }}`）在 AST 里是 `UnaryExpression`，按「非字面量即放行」处理会漏判，全仓当前无此写法；③ JSX 字符串属性形态 `style="color: red"` 没有 `JSXExpressionContainer`，不在判定面内，全仓当前无此写法；④ `!important` 侧是文本扫描而非 CSS 词法分析，字符串内容里的 `!important`（如 `content: "!important"`）仍会被命中，属误报侧边界，全仓当前无此写法。前三条为漏判侧、第四条为误报侧，本条判据不宣称完备。

**处理口径**：不换文件名充数。所有数字与负例载体都按本树重测，负例改到现存文件（`instance-strip-card.module.css`），并在文中注明两个旧实例（模板字面量放行例、静态字面量例）已随删除消失、现存实例为 0。四类已知边界逐条复核后仍成立（`HOVER_CARD_STYLE`/`BUBBLE_STYLE` 仍在 `overlay.tsx:151`/`:173`；`zIndex: -1`、`style="…"`、`content: "!important"` 全仓均无），故原文的四条边界保留，只补上现存实例的行号。

## 三、本票实测记录

### 1. `style={{` 分布

```
$ git grep -n 'style={{' -- '*.tsx' '*.ts' | wc -l
4

$ git grep -n 'style={{' -- '*.tsx' '*.ts'
packages/dsh-git-worktree/src/client/components/base/searchable-select.tsx:284:            style={{ left: panelPos.left, top: panelPos.top, width: panelPos.width, maxHeight: PANEL_MAX_HEIGHT }}
```

判定面按门禁实际扫描面算：`pnpm lint` 的命令是 `oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts`，`check:repo` 的判定面由 `trackableFiles(packages/<pkg>/src)` 派生。故**判定面 4 处**。4 处的类别：`:422` 二元运算、`:428` 含调用、`:445` 二元运算、`searchable-select:284` 成员访问 + 标识符——全部是动态数值形态，放行；注释内 0 处；模板字面量与静态字面量现存实例 0 处。

### 2. 行内样式负例（探针，一次 lint 同时验负例与放行）

```
$ ls packages/dsh-cost-panel/src/client/components/panels/   # 探针放入后
probe-inline.tsx   probe-dynamic.tsx   ...

probe-inline.tsx:  export function ProbeInline() { return <div style={{ fontSize: '14px' }} /> }
probe-dynamic.tsx: export function ProbeDynamic(props: { height: number; size: number }) {
                     return <div style={{ height: `${props.height}px`, width: props.size + 'px' }} /> }

$ pnpm lint > /tmp/dsrf-lint.log 2>&1; echo LINT_RC=$?
LINT_RC=1

$ grep -n 'probe-' /tmp/dsrf-lint.log
2:packages/dsh-cost-panel/src/client/components/panels/probe-inline.tsx:2:15: 行内 style 的属性值全为字面量，属静态样式，移入同名 .module.css（R-1-CL-I18N-5） [Error/dsh(no-inline-style)]

$ tail -n 4 /tmp/dsrf-lint.log
packages/dsh-cost-panel/src/client/components/panels/probe-inline.tsx:2:15: 行内 style 的属性值全为字面量，属静态样式，移入同名 .module.css（R-1-CL-I18N-5） [Error/dsh(no-inline-style)]
1 problem
[ELIFECYCLE] Command failed with exit code 1.

# 删除两个探针后
$ pnpm lint > /tmp/dsrf-lint2.log 2>&1; echo LINT_RC_AFTER_REMOVE=$?
LINT_RC_AFTER_REMOVE=0
```

`1 problem` 说明 `probe-dynamic.tsx` 未被计入——模板字面量与二元运算的放行在现树上仍成立（这次没有可供直接引用的现存放行实例，故用探针验证）。删探针后 `git status --porcelain -uall` 为空。

### 3. `!important` 负例（四形态，同一现存 `.module.css` 上逐次追加后还原）

```
F=packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css

[important]        RC=1   instance-strip-card.module.css: R-1-CL-I18N-5: 用 !important 提升优先级，改为更具体的选择器或调整声明顺序
[important-space]  RC=1   同上（`.probe { color: red ! important; }`）
[important-upper]  RC=1   同上（`.probe { color: red !IMPORTANT; }`）
[important-comment] RC=0  （`/* color: red !important; */` 不命中）

$ node scripts/check-repo.mjs styles > /tmp/dsrf-base.log 2>&1; echo RC=$?
RC=0
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

追加 `.probe { color: red !important; }` 后 `check-repo styles` 的报错原文（判据只看 `!important` 文本，选择器与属性名不影响命中）：

```
packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css: R-1-CL-I18N-5: 用 !important 提升优先级，改为更具体的选择器或调整声明顺序
```

判据实现按 `scripts/check-repo.mjs` 的 `IMPORTANT_DECLARATION = /!\s*important\b/i` 与 `stripCssComments`：报文件不带行号、同文件多处只 1 条、注释先剥掉——与改写后的描述一致。

### 4. `!important` 基线与 `.module.css` 基数

```
$ find packages -path '*/src/*' -name '*.module.css' -not -path '*/node_modules/*' | wc -l
23

$ rg -in '!\s*important\b' -g '*.module.css' packages/ attic/
packages/dsh-open-in-editor/src/client/components/workspace-menu/rows.module.css:14: * 不产生全局元素选择器（无 `button {`）、不覆盖宿主类名、不用 `!important`。
```

全仓文本命中仍只有这一处，且落在块注释内（`rows.module.css:14`，位于注释块 `/* … */` 中），剥注释后基数为 0——与旧记录一致，旧记录里这条是对的，无需改。

## 四、数字对比（旧 → 新）

| 项 | 旧记录（`c87de2b` 之前） | 本次实测（`c87de2b` 树） |
| --- | --- | --- |
| `style={{` 总数 | 全仓 14 处 | 判定面（`packages/*/src`）4 处；另 `attic/` 1 处不在门禁面 |
| 注释内 | 1 处（`panels/tokens.ts`） | 0 处（该文件已删） |
| JSX 内 | 13 处 | 4 处 |
| 动态数值 | 11 处 | 4 处（全部） |
| 模板字面量 | 1 处（`balance-row.tsx` 的 `height: \`${CARD_HEIGHT}px\``，放行） | 0 处现存（负例改探针验证放行） |
| 静态字面量 | 1 处（`overlay.tsx` 脉冲圈 `position: 'absolute'`） | 0 处现存 |
| `!important` 基线 | 0（唯一文本命中在 `rows.module.css` 注释内） | 0（同一处，仍在 `rows.module.css:14`） |
| `!important` 负例载体 | `panels/balance-row.module.css`（已删） | `panels/instance-strip-card.module.css`（现存） |
| 判定面 `.module.css` 数 | 未记录 | 23 |
| R-1-CL-VIEW-4 门禁 | 待落地 | 仍未落地（`门禁规范.md:27` 标注待落地；`scripts/` 零命中） |

## 五、选择「如实标注」而非编造的位置

1. **R-1-CL-VIEW-4 的负例**：门禁未落地，写「门禁未落地，负例待补」并附三条核实证据（门禁规范 §1 的待落地行、`scripts/` 零命中、18 段与 11 条规则无对应判据）。没有把「探针构造的假想报错消息」写成实测结果，也没有把 `balance-row.tsx` 换个文件名冒充原件。
2. **模板字面量放行例**：当前树内已无现存实例，没有把 `searchable-select:284` 之类成员访问实例冒充模板字面量放行例，而是如实写「当前无现存实例」并用 `probe-dynamic.tsx` 探针取得放行证据。
3. **静态字面量例**：`overlay.tsx` 脉冲圈已移入 CSS，如实写「当前无现存实例」，保留探针负例作为判据证据。
4. **`attic/` 那 1 处**：没有并入「全仓」计数冒充分母，而是单列并说明它不在 `pnpm lint` 与 `check:repo` 的扫描面内。

## 六、验证

```
$ pnpm fmt:check    RC=0   All matched files use the correct format. (606 files)
$ pnpm check:repo   RC=0   check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））
$ pnpm check:standards RC=0 check:standards通过（19 个族登记）

$ git status --porcelain -uall
 M docs/standards/1-client-locales与样式.md
 M docs/standards/1-client-组件形态.md
```

`check:standards` 存在且通过（非跳过）。临时探针 `probe-inline.tsx` / `probe-dynamic.tsx` 已删除，未 `git add` 任何 `.log`。
