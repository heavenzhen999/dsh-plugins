---
STATUS: READY_FOR_REVIEW
TASK: 7.3 额度条测试
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-7.3.log
---

## 变更摘要

补测票。**`src/` 零改动**（`git diff --name-only -- packages/dsh-cost-panel/src` 输出 0 行）；只动 `tests/` + `docs/limits/`。

- 新增 `tests/client/components/panels/strip-env.ts`（测试环境 helper，非 spec）：把两份真实样式源按 CSS Module 实测哈希映射替换类名、`lightningcss` 编译后注入文档，使 jsdom 能给出**级联后的计算样式**；另提供可访问名捕获与「取某 token 色的元素统计」。
- 新增 `tests/client/components/panels/strip-cover.spec.tsx`：5 例（G1–G5），五条覆盖点全部落在**计算样式与文本**上。
- 改 `tests/client/components/panels/sidebar-strip-panel.spec.tsx`：A1 判据从「节点存在 + 文本等于译文」上移到**按钮可访问名**；新增 S2c（跨层「结论随状态更新」）。
- 改 `docs/limits/cost-panel.md`：两条登记（空态入口不可点、`document.hidden` 三处各自实现）。

用例数 1352 → **1358**（+6），文件 50 → 51。六门禁全绿。

## 目录

1. 五条覆盖点：已覆盖 / 新增 判定（L29）
2. 四条已知缺口：逐条判定（L43）
3. 改动文件清单（L72）
4. 新增用例与判别力说明（L83）
5. 变异实验表（L94）
6. 登记事项（L117）
7. 未做与待决（L124）

## 1. 五条覆盖点：已覆盖 / 新增 判定

先核实既有测试到底覆盖到没有，已覆盖的不重抄。判定依据是**判据形态**，不是用例名。

| # | 覆盖点 | 既有覆盖（核对判据） | 本次判定 |
|---|---|---|---|
| 5.1 | 高度恒定 | 7.1 `instance-strip-card.spec.tsx` H1（0/1/2/5 档只有一个根）、H2（只渲染一位 + `.quota` 源码含 `height: var(--dcp-card-h)` + token 为 48px + 无行内 style）、H3（索引收敛）、R3（尺寸逐项） | **判据不足**（缺口 2）→ **新增 G1**：改读**计算样式**的 `height`，并断 `grid-template-rows/columns`、`box-sizing`、条内 `[data-strip-name]/[data-strip-when]/[data-strip-read]/[data-window]` 计数与实例数无关 |
| 5.2 | 两行 + 四档着色 | R1（两行结构与文本）、D1–D4（四档类名 + 源码 token + `expectClickableTintOnlyOn` 可点态自证）、D6（四类四 token 互异）、D7/D8（阈值 0 与优先级） | **类名层已充分，计算样式层为零** → **新增 G2**（四档状态点**计算背景色**逐一等于四个 token 且四值互异）、**G3**（低额/耗尽只染那一个 `<b>`：三个数值逐一算色 + 按 token 颜色统计元素数） |
| 5.3 | 轮播指示 | C1（单实例无竖条无点列）、C2（三点、当前点类名、规则取色）、C3（推进后换位）、C4（竖条尺寸）、C5（点数=实例数） | **初始态已覆盖，计算样式层为零** → **新增 G4**：点列数、当前点由 `data-pager-on` **与计算背景色双证**、竖条宽度与取色，并补**推进一格后当前点跟着换位**（M12b 证明只断初始态时「当前点固定在第一位」全绿） |
| 5.4 | 结论随状态更新 | 7.2 S2（注入新实例集合→实例名变、节点不变）、S2b（换 props 读数→文本 80%→12%、节点不变）、S3/S3b（轮播换位不重建） | **跨层形态未覆盖**（缺口 3）→ **新增 S2c**：`quotaOf` 按**实例 id** 取数（生产接线形态），store 写入换 id 后读数 80%→12%、档位 ok→warn，节点仍是同一个 |
| 5.5 | 点击打开详情 | N1（接了 `onOpenDetail` 可点、带实例 id）、N2（未接则静态化）、S1（注册形态逐字不变）、S1b | **已覆盖，不重抄** |
| 5.6 | 空态 | E1（文案 + 虚线/透明/无阴影走**源码**）、E2（点击调 `onOpenSettings`；未接则静态化）、S1c（真实槽位出空态） | **源码层已覆盖**；**新增 G5**：改读**计算样式**的 `border-style/box-shadow/height/背景`，并断空态不含任何数值 |
| 5.7 | 无数据不写 0 | D4（无数据档 + 原因文本 + 不给危险色）、D5、S1（失败态旧值不染色）、S2、S3、S4、S5 | **已覆盖，不重抄** |

## 2. 四条已知缺口：逐条判定

### 缺口 1（A1 可访问名判别力）——**已修，变异自证通过**

- 核对事实与评审一致：原 A1 只断 `[data-strip-pager-label]` 存在 + `textContent` 等于译文 + 视觉点列仍 `aria-hidden`，**没有任何断言把这段文本与按钮的可访问名连起来**。复现评审 M9（给该 span 加 `aria-hidden`）：改后 **1 failed / `AssertionError`**，消息为
  `位置信息没有进入按钮的可访问名: expected 'OpenCode Go 12:41 5h 80% 周 57% 月 33%' to contain '第 1 / 3 个实例'`。
- **实现路径与票面不同，如实说明**：票面要求用 `dom-accessibility-api` 的 `computeAccessibleName`。实测该包**不能从本包 import**——它是 `@testing-library/dom` 的**传递依赖**，pnpm 严格 `node_modules` 下 Vite 解析期即失败（`Failed to resolve import "dom-accessibility-api"`，见日志）。改用 `within(scope).getByRole('button', { name: predicate })` 捕获名字：DTL 的 role 查询**内部正是调用同一个 `computeAccessibleName`**，所以判据是同一实现，只是走本站得通的那条入口。等价性由两个方向的变异证成（M1 与 M11）。
- 新断言（`sidebar-strip-panel.spec.tsx` A1）：按钮名**同时包含**「第 1 / 3 个实例」**与**原有读数（`OpenCode Go`、`80%`、`57%`、`33%`），并断位置信息在名里的下标**大于** `33%` 的下标——钉住「追加而非覆盖」这一设计理由。
- 自证变异：**M1**（该 span 加 `aria-hidden`）→ A1 红；**M11**（把实例名`/`时间那段整体 `aria-hidden`）→ A1 红（证明「原有读数仍在」那一半也有判别力，不是恒真）。

### 缺口 2（高度恒定是不是真判据）——**既有判据不足，已补强**

- 既有 R1–R3/H2 是合格的**间接**判据（源码声明 + token 值 + 无行内高度 + 只渲染一位），但它读的是**样式源码文本**：若另一条更具体的规则赢了，源码断言照样绿。
- 本票把判据推到**计算样式**：`strip-env.ts` 注入真实样式后，`height` 读出来是 `48px`（token 求值后），0/1/2/5 四档逐字相同且 `new Set(heights).size === 1`；另加网格声明与条内元素计数。
- **诚实边界（不掩盖）**：jsdom **没有布局引擎**，读到的是「胜出的 `height` 声明解析值」，不是排版后的像素盒。「高度不随实例数增长」的完整链条因此仍是两段合取：①高度取常量（计算样式，G1）②结构只渲染一位（DOM 计数，G1 + 既有 H2）。这一点写进了 `strip-env.ts` 模块头与 `strip-cover.spec.tsx` 文件头。
- 自证变异：**M2**（删定高声明）、**M3**（值换 44px）、**M8**（删 `grid-template-rows`）三条都红，且均为 `AssertionError`。M8 首轮落在 helper 的防护性抛错上（`Error`），已把 G1 的网格断言改用 `declaredOrEmpty`（无声明返回空串），使「删」与「换」两类变异**都落在断言上**——这是本次修正的一处，记在此处以免读者以为一次就写对了。

### 缺口 3（跨层「结论随状态更新」）——**确未覆盖，已补 S2c**

- 核对：S2 注入新状态后只断**实例名**变了（`实例甲`→`实例乙`）与节点不变，**没断读数变**；S2b 断读数变了，但变的是**测试从外部重新传的 props**（`quotaOf={() => reading(value)}`），不是 store 注入。所以「注入一次新状态 → 读数真的从 A 变到 B → 节点不变」这条跨层链条原本是空的。
- S2c 补上：`quotaOf: (instanceId) => reading(byId[instanceId])`（这正是 `StripQuotaOf` 的**生产签名**形态），`holder.setInstances([inst-b])` 后断 `80%`→`12%`、`ok`→`warn`、实例名换、`before.isSameNode(after)`。
- 自证变异：**M10**（挂载面不再订阅 store）→ **S2 与 S2c 同时红**（2 failed，`AssertionError`）。

### 缺口 4（空态在真实槽位里的可见退化）——**核实现状为「确实不可点」，按票面只登记、不加钉退化用例**

- 实测（临时探针，跑完即删，未留文件）：`SidebarStripPanel` 在 `wide=true` + 空实例下渲染出 `[data-strip="empty"]`，`data-static="true"`、类名含 `quotaStatic`、`cursor: default`、点击不触发任何回调、`disabled === false`（也就是「看起来能点、实际没行为」）。
- 根因核对一致：`SidebarStripPanel` 的 props 面**没有** `onOpenSettings`，`registerSidebarPanel` 的 `inject` 只回 `{ getStore, quotaOf? }`。
- **没有为这条退化新增用例**（票面明确要求）。改为登记，见第 6 节。

## 3. 改动文件清单

| 文件 | 改动 |
|---|---|
| `packages/dsh-cost-panel/tests/client/components/panels/strip-env.ts` | 新增（helper：样式注入 + 计算样式读取 + 可访问名捕获 + 取色元素统计） |
| `packages/dsh-cost-panel/tests/client/components/panels/strip-cover.spec.tsx` | 新增（G1–G5，5 例） |
| `packages/dsh-cost-panel/tests/client/components/panels/sidebar-strip-panel.spec.tsx` | A1 判据上移到可访问名；新增 S2c（共 +1 例、改 1 例） |
| `docs/limits/cost-panel.md` | +2 条登记 |

`tasks.md` 未动（勾选由控制器执行）。

## 4. 新增用例（每条：断什么 / 为何非恒真）

| 用例 | 断什么 | 为何非恒真 |
|---|---|---|
| **G1** 高度恒定 | 0/1/2/5 四个实例数下 `declaredOrEmpty(root,'height') === tokenOf('--dcp-card-h')`（`48px`），四值集合大小 1；`grid-template-rows/columns`、`box-sizing`；条内 `data-strip-name`/`when`/`read` 各 1、`data-window` 恒 3 | 高度取**计算样式**而非源码文本，值被换/规则被删都红（M2/M3/M8）；计数断言排除「多渲染一份内容」这条撑高路径 |
| **G2** 四档着色 | 四档状态点的 `data-dot-state` 与**计算背景色**：ok→`--dcp-ok`、warn→`--dcp-warn`、danger→`--dcp-danger`、idle→`--dcp-idle`，且四色集合大小 4 | 每档先断档位再断**该档自己的**token 色，写错档或写错色都红（M4）；「四值互异」排除「四档同一色也算通过」 |
| **G3** 只染数值 | rolling(15)→`--dcp-warn`、weekly(0)→`--dcp-danger`、monthly(33)→`--dcp-text`；`tintedBy(strip,'--dcp-warn')`/`('--dcp-danger')` 各只有 1 个元素且 `tagName === 'B'`；容器 `color`/`background` 不等于两色 | 计数是**按 token 解析后的颜色**统计，不是按类名——给整格 `<span>` 或容器上色都会让计数从 1 变 2（M9 红） |
| **G4** 轮播指示 | 点数=实例数；当前点唯一、计算背景色=`--dcp-text`，其余=`--dcp-idle`；竖条 `width: 2px` 且取 `--dcp-text`；**推进一格后** `data-instance-id` 与 `data-pager-on` 都换位、颜色跟着换；单实例无点列无竖条 | 补推进那一半是关键：只断初始态时「当前点固定在第一位」全绿（M12b 首轮 RC=0，补后转红） |
| **G5** 空态 | 空态文案两条可见；`border-style: dashed`、`box-shadow: none`、底色不等于 `--dcp-surface`、`height` 等于 token；无 `data-dot-state`/`data-window`，文本不含 `0%` | 走**计算样式**（M7 红），并与「空态同高」串起来（M2/M3 也红） |
| **S2c** 结论随状态更新 | 注入新实例后 rolling 文本 `80%`→`12%`、档位 `ok`→`warn`、实例名换、节点 `isSameNode` | 读数是 `quotaOf` 按 **id** 取的（生产签名），不是测试重传 props；M10 证明「不订阅 store」会红 |

## 5. 变异实验表

全部 12 条：语法有效改动 → 记录文件:行、原片段→改后片段 → 跑受影响 spec → 核对失败原因确为 `AssertionError` → `cp` 备份还原 → `cmp` **逐字节相同**（`restore_cmp=0`）。原始输出见 `impl-7.3.log` 第 121 行起。

| # | 位置 | 原片段 → 改后片段 | 红掉的用例 | 失败数 | 失败原因 |
|---|---|---|---|---|---|
| M1 | `instance-strip-card.tsx:429` | `data-strip-pager-label>` → `data-strip-pager-label aria-hidden="true">` | **A1** | 1 | `AssertionError`（评审 M9 复现，判据修好后转红） |
| M11 | `instance-strip-card.tsx:410` | `<span className={css.quotaName}>` → 同 + `aria-hidden="true"` | **A1** | 1 | `AssertionError`（「读数仍在」那一半的判别力） |
| M2 | `instance-strip-card.module.css:33` | `  height: var(--dcp-card-h);` → 删除整行 | **G1、G5** | 2 | `AssertionError` |
| M3 | 同上 `:33` | `height: var(--dcp-card-h);` → `height: 44px;` | **G1、G5** | 2 | `AssertionError` |
| M8 | 同上 `:36` | `  grid-template-rows: auto auto;` → 删除整行 | **G1** | 1 | `AssertionError` |
| M4 | 同上 `:107` | `.dot.dotWarn{background:var(--dcp-warn)}` → `...var(--dcp-danger)` | **G2** | 1 | `AssertionError` |
| M5 | 同上 `:153` | `.quotaValue.hot{color:var(--dcp-warn)}` → `...var(--dcp-danger)` | **G3** | 1 | `AssertionError` |
| M9 | 同上 `:48` | `  cursor: pointer;` → 同 + `color: var(--dcp-warn);` | **G3** | 1 | `AssertionError`（整条染色） |
| M6 | 同上 `:215` | `.pagerDot.pagerOn{background:var(--dcp-text)}` → `...var(--dcp-idle)` | **G4** | 1 | `AssertionError`（当前点与其余同色） |
| M12b | `instance-strip-card.tsx:439` | `position === active` → `position === 0` | **G4** | 1 | `AssertionError`（补推进断言后由 RC=0 转红） |
| M7 | `instance-strip-card.module.css:228` | `border-style: dashed;` → `border-style: solid;` | **G5** | 1 | `AssertionError` |
| M10 | `sidebar-strip-panel.tsx:67` | `getStore()?.subscribe(onChange)` → 恒空退订 | **S2、S2c** | 2 | `AssertionError` |

**假绿陷阱自查（票面点名的那条）**：本次新增判据**一条都不比对样式源文本**——`strip-cover.spec.tsx` 里 `readFileSync` 出现 **0 次**；`strip-env.ts` 读源 3 次只用于**构造注入用的样式文本**（读 → 换类名 → 编译 → 注入），断言侧读的是 `getComputedStyle` 的结果。故不存在「注释复述声明 → 规则被删仍通过」那类 RC=0 假绿。「删除」与「值被换」两类变异（M2/M3、M8）都已逐条验证会红。

另有一条**无效注入如实记录**：M12 首轮（`count - 1` → `count - 2`）虽让 4 例转红，但失败形态是 React 渲染期 `Error`/`TypeError`，不是断言失败——已弃用、不计入判别力证据，改用语义正确的 **M12b**。

## 6. 登记事项

`docs/limits/cost-panel.md` 新增两条（格式随该文件既有条目）：

1. **Sidebar 空态的「前往设置」在真实槽位里不可点**：`register.ts` 的注入面只有 `getStore` + `quotaOf?`，`onOpenSettings` 未接线；空态节点在、文案在、`data-static="true"`、点击无回调。明确写出「这条退化**刻意没有用例固化成正确**」，接线归 8.2。
2. **`document.hidden` 的暂停判据是「另写一份等价实现」而非复用**：`sidebar-strip-panel.tsx` / `balance-footer-card.tsx` / `store.ts` 三处各自实现，前两者逐字同构；给出不抽公共件的理由（旧卡 8.2 将删除）与「评审已判可接受」。

## 7. 未做与待决

- **`-- <name>` 过滤对 vitest 不生效**（仓内既有事实）：全包测试本次共跑 **2 次**——基线 1 次（1352 例 / 50 文件）、收口 1 次（1358 例 / 51 文件），无改动纯重跑为零；其余全是**定向单文件**调用（改一次跑一次受影响的 spec，或变异脚本每次只跑该变异命中途的 spec），未触发全包。
- **jsdom 无布局引擎**：高度判据是「声明解析值 + 结构计数」，不是像素盒。若要求「真实排版高度不随实例数变化」，只能上浏览器实测（本仓测试面不跑浏览器），故按既有 H2 口径收口并在回执与本票断言注释里写明边界。
- **`accessibleNameOf` 依赖 DTL 的 role 查询内部实现**（`name` 谓词 + `computeAccessibleName`）：DTL 大版本升级若改契约，helper 会抛错（`命中 0 次`）而不是静默放行——这是刻意的失败方向，但升级 DTL 时需同步复核。
- **待裁决**：无。若控制器认为「空态不可点」应当现在就接（而不是等 8.2），那属**改 `src/`** 的范围，本票按硬约束未动，请另派。
