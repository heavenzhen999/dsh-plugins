---
STATUS: READY_FOR_REVIEW
TASK: 10.1 三面一致性
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-10.1.log
---

## 变更摘要

同一实例在设置卡「当前值」列、Sidebar 额度条与详情弹层三面的一致性，从「三处各写一遍判据」收敛成**一处判定 + 三处格式化**：新增用例用真链路（真路由 × 真 api 管道 × 真 store × 真组件）把三面同时渲染出来，然后**三面互比**（不是各自与字面量比）。评审在 9.1 留的提示经核实成立（设置卡当前值列对非 `ok` 一律写 `—`，没有原因位），本票选 **(b)**：三面同结论（数值逐字相同 / 无数据一律 `—`），失败原因在额度条与详情**两处逐字相同**，设置卡按设计稿以 `—` 表达同一结论、不染色；该口径已写进 `docs/limits/cost-panel.md`。六项门禁全绿（`check:standards` 亦 0），全包 54 文件 / 1332 例。

目录：`## 改动文件` · `## 判断 1 · 失败原因落点选了 (b)` · `## 判断 2 · 三面取值链路` · `## 测试用例` · `## 变异实验` · `## 未做与待决`

## 改动文件

**client（三处共用的判定收敛）**

| 文件 | 改动 |
| --- | --- |
| `src/client/behaviors/instance-quota.ts` | 新增 `QuotaWindowsFace` / `UsableWindow` / `usableWindowsOf`（:217，**「这一格有没有可用读数」的唯一判据**：结论必须是 `ok` 且剩余百分比有限）；`readoutCellText`（:239）改用它，不再自己比 `status !== 'ok'`；新增 `instanceReadingOf`（:175，按实例 id 取读数投影，`quotaOf` 的唯一实现） |
| `src/client/components/panels/instance-strip-card.tsx` | `stripReadoutOf`（:226）的逐窗口判定改用 `usableWindowsOf`（:238），删掉 `cellOf(window, usable)` 的正反两套分支（原来 `ok` 走 `true`、非 `ok` 走 `false`，与设置卡各写一遍） |
| `src/client/index.ts` | `quotaOf` 改为调 `instanceReadingOf`（:179），文件内不再自己 `find` 一遍实例 |

**测试 / 文档**

| 文件 | 改动 |
| --- | --- |
| `tests/client/three-face-consistency.spec.tsx`（新，756 行） | 9 例：三面互比（C1）、档位两面同源 + 设置卡不染色（C2 / C2b）、失败原因两面逐字 + 设置卡 `—`（C3）、加载中旧值不落地（C3b）、单实例失败隔离两条（C4a / C4b）、绝对金额类实例取数失败（C6）、新增与删除各一次刷新后三面同步（C5） |
| `docs/limits/cost-panel.md` | 新增一条已知限制：三面同值、失败原因只在两份渲染面逐字出现，设置卡写 `—` 的理由与出处 |

未改 host 侧取数逻辑（`behaviors/balance-scheduler.ts`、`routes/**` 一行未动）；未 commit、未动 `tasks.md` 勾选。

## 判断 1 · 失败原因落点选了 (b)

**先核实**：评审提示成立。`readoutCellText`（`instance-quota.ts:239`）的唯一前置门是「结论不是 `ok` 就返回破折号」，设置卡的取值点只有它一处（`config-provider-card.tsx:411` 的 `readoutText(t, instance.quota, readoutColumn)`），且该 `<dd>` 里除文本外不渲染任何东西——**设置卡当前值列没有原因位**。故任务原文「失败原因在三个渲染点上逐字相同」在设置卡侧不可满足。

**选 (b)，不选 (a)，理由四条（前三条是设计事实，第四条是需求事实）**：

1. **设计稿给该列定的无数据形态就是 `—`**：`design/cost-panel-sidebar/settings.html:172` 那张未配置凭据卡的 `<dd>—</dd>`；同文件 `:53` 的 `.thr dd` 只有 `color:var(--text)`，**没有**暖/危色槽位——同屏 `18%` 低于 `≥ 20%`（`:141`）也按正文色画，这正是「设置卡不做档位着色」的设计证据。
2. **该列是三列窄格（`5h 8% ≥ 20%`），容不下整句原因**：`.thr` 是 `repeat(3,1fr)`、每格 `display:flex; flex-wrap:wrap`（`settings.html:50-55`，实现 `cost-panel-settings-card.module.css:461-491`）。把「无公开余额接口」塞进三个格 = 同一句话重复三遍 + 每格再折行，卡面高度与设计稿对不上；而原因本身是**实例级**事实，不是逐窗口事实，形态与列位不匹配。
3. **会造出新的状态不一致**：`loading` / `disabled` 两档本来就没有原因可写（仍写 `—`），(a) 只在失败档改形态，三档之间的显示规则反而分裂。
4. **需求 7.3 的原文是「沿用既有降级口径显示失败原因」**——设置卡既有降级口径就是 `—`；(a) 改的正是这条既有口径。

**收敛后的口径（已写进 `docs/limits/cost-panel.md`）**：

- 与「有没有数」有关的**结论**三面同值：有数 → 三面窗口数值逐字相同（同一个 `formatPercent`）；无数 → 三面都不落地数值，设置卡写 `—`；
- **失败原因文案只在额度条与详情两处，且逐字相同**（两处都出自同一个 `stripReadoutOf` 的 `reason`）；
- **档位色只在有该槽位的两面**（额度条 / 详情）出，且逐字相同（同一个 `toneClassOf`）；设置卡按设计稿不染色。

用例 C2 / C2b / C3 把这条口径钉成断言，故它不是口头收敛：C3 判设置卡三格恒 `—`、两面原因逐字相等；C2 判设置卡当前值格的类名集合**逐字等于它自己模块**的单个值样式类（整改前那两条 `not.toContain(stripCss.hot / stripCss.out)` 拿的是**额度条模块**的哈希类名，两个模块不同域故恒真——变异 M6 实测设置卡格真着色时那版仍 7/7 全绿）；C2b 再加一条不依赖类名的结构断言：只渲染设置卡这一面时取色函数 `toneClassOf` 调用 0 次，并留「条 / 详情 >0 次」的对照。

## 判断 2 · 三面取值链路（各自从哪个函数取、有没有重算）

| 面 | 取值点 | 判「有没有数」 | 百分比 | 金额 | 档位 |
| --- | --- | --- | --- | --- | --- |
| 设置卡「当前值」列 | `readout.ts:readoutText` → `readoutCellText` | `usableWindowsOf` | `formatPercent`（原样，不取整） | `amountTextOf` | 无（设计稿无槽位） |
| Sidebar 额度条 | `instance-quota.ts:instanceReadingOf` → `stripReadingOf` → `stripReadoutOf` | `usableWindowsOf` | `formatPercent` | `amountTextOf` | `toneOfWindow` / `dotOfCells` |
| 详情弹层 | 同上（同一个 `quotaOf`，同一个 `stripReadoutOf`） | `usableWindowsOf` | `formatPercent` | `amountTextOf` | 同上（同一个 `toneClassOf`） |

**没有任何一面重算**：剩余百分比由 host 从 `percentUsed` 换算（`instanceQuotaOf`），金额由 host 给原始量，三面只做格式化；「这一格有没有可用读数」现在只有一个函数（`usableWindowsOf`），设置卡与条/详情不再各写一遍 `status === 'ok'`（原来一处正向、一处反向，是本票要消灭的形态）；按实例 id 取读数也只有 `instanceReadingOf` 一处（生产 `quotaOf` 与用例共用）。三面拿到的都是**同一个** `InstanceStateView.quota` 对象（9.1 的单一投影）。

## 测试用例

| 用例 | 断言什么 | 为何非恒真 |
| --- | --- | --- |
| C1 订阅窗口类三面互比 | 设置卡三格 / 条三窗 / 详情三窗**互相** `toEqual`（条 = 设置卡、详情 = 设置卡），另锚一条 `{8%,57%,33%}` | 任一面单独错位（读错实例 / 读旧快照 / 自己重算）都让互比翻面；字面锚防「三面同错成一样」 |
| C2 档位两面同源 + 设置卡不染色 | 条 `data-dot-state` = 详情 `data-dialog-dot`（`warn`）；两面 `<b>` 的 `tone` + 哈希类名逐字相等；设置卡当前值格的类名集合逐字等于设置卡自身模块的单个值样式类，且不带 `data-window-tone` / 内联样式 / 条侧取色类名 | 详情若自算档位或写死 `normal`，类名串不等（M5 实测红）；设置卡若被染色：挂档位类 → C2 红（M6 实测，1 failed），复用 `toneClassOf` → C2 + C2b 双红（M10 实测，2 failed）。抓不到的边界见 `docs/limits/cost-panel.md` 该条 |
| C3 失败原因两面逐字 | `[data-strip-reason]` 与详情 `[data-dialog-note]` 字符串相等，且等于字典 `panelError`；设置卡三格 = `—`×3；三面数值里一个数字都没有（排除 `0` / `0%`） | 详情若退化成破折号兜底则不等（M2 实测红）；设置卡若改写字面原因则三格断言红（M1 实测红） |
| C2b 设置卡不经过取色函数 | 只渲染设置卡这一面（条 / 详情都不挂）：该格确已渲染出 `8%`（前置事实），而档位取色函数 `toneClassOf` 调用 0 次；随后挂条并开详情，同一个 spy >0 次 | 不依赖任何类名：设置卡若开始染色，最常见做法就是复用条 / 详情这套取色（M10 实测双红）。对照那半条是关键——没有它，「0 次」也可能只是这个函数没人调 |
| C3b 加载中旧值不落地 | `status:'loading'` 且**保留上一次成功的三窗口值**：三面窗口位仍在但值为 `—`，互比相等，且任一值不含数字 | 条/详情若把保留的旧值当本轮读数渲染（`72%`），互比与「无数字」同时翻面（M3 实测只红这一条，说明它咬的正是「旧值冒充」） |
| C4a 首条失败 + 次条正常 | 失败实例：条原因 = 详情原因、设置卡三格 `—`；正常实例：详情与设置卡逐字相同且为真实值；两条都在（`data-instance-count=2`） | 若失败读数被相邻实例的读数顶替（按 provider 猜映射这类），失败实例三格会出现数字；若失败实例被吞掉，条目集合翻面 |
| C4b 正常那条排首位 | 同一实例在条 / 设置卡 / 详情三面取值与档位逐字相同；失败那条在设置卡与详情仍是无数据结论 | 与 C4a 互补：额度条一条只显示当前位，两例把两条实例各自都放到当前位，三面都被验证到 |
| C6 绝对金额类实例取数失败 | 金额类实例的 host 读数带上次成功的 `remaining: 82.4` 但本轮 `status:'error'`：设置卡一列 `—`（不是 `¥0.00`、也不是旧 `¥82.40`），条原因 = 详情原因 = 字典 `panelError`，条与详情都不出读数行（无 `[data-window]`），档位两面同为 `idle` | 金额路摘下 `ok` 门即红（M9 实测 `expected { balance: '¥82.40' } to deeply equal { balance: '—' }`）——这条钉的正是「金额通道失败时旧金额不冒充本轮读数」 |
| C5 新增 / 删除各一次刷新 | 新增（真 `POST /instances`）后一次 `POST /refresh`：三面条目集合同时 1 → 2，新实例读数在设置卡与详情同值；删除（真 `DELETE`）后一次刷新：三面同时 2 → 1，存活实例三面读数逐字相同 | 条目集合取自三面各自的 DOM（不是用例塞的数组）；任何一面读旧快照则集合翻面（M4 让详情钉住挂载时的数组，实测红） |

## 变异实验

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 / 失败原因 |
| --- | --- | --- | --- | --- |
| M1（点名：设置卡改写字面原因） | `behaviors/instance-quota.ts:240` | `const dash = t(KEY.panelUnavailable)` → `const dash = t(KEY.panelError)` | C3 / C3b / C4a / C4b | 4 failed / 全 `AssertionError`（`expected [ '余额获取失败', … ] to deeply equal [ '—', '—', '—' ]`） |
| M2（两面原因分叉） | `panels/instance-dialog.tsx:195` | `const reason = readout.reason ?? t(KEY.panelUnavailable)` → `const reason = t(KEY.panelUnavailable)` | C3 / C4a / C4b | 3 failed / 全 `AssertionError`（`expected '余额获取失败' to be '—'`、`expected '—' to be '余额获取失败'`） |
| M3（旧值冒充本轮读数，仅条面） | `panels/instance-strip-card.tsx:238` | `const usable = usableWindowsOf(quota)` → `const usable = (quota.windows ?? []).filter((w) => typeof w.remainingPercent === 'number')` | C3b | 1 failed / `AssertionError: expected { rolling: '72%', … } to deeply equal { rolling: '—', … }` |
| M4（详情读旧快照 = 反向自证） | `panels/instance-dialog.tsx:52 / :255` | `import { Fragment, useEffect } from 'react'` → 加 `useState`；`const ordered = instances.map(...)` → `const [pinned] = useState(instances)` + `pinned.map(...)` | C5 | 1 failed / `AssertionError: expected [ 'inst-a' ] to deeply equal [ 'inst-a', 'inst-1' ]` |
| M5（详情自算档位） | `panels/instance-dialog.tsx:141` | `toneClassOf(cell.tone)` → `toneClassOf('normal')` | C2 | 1 failed / `AssertionError: expected { …(3) } to deeply equal { …(3) }`（类名串不等） |

五条均为**语法有效**改动（不是 PARSE_ERROR），失败原因逐条核对为 `AssertionError`（`rg -c 'PARSE_ERROR|SyntaxError|TypeError'` 零命中）；每条实验后 `cp` 备份覆盖还原并以 `cmp` 逐字节核验（日志 `## 3` 的 `*_CMP_OK`）。未使用 `git checkout` / `restore` / `stash` / `reset`。

## 未做与待决

1. **删除后的自动重读仍不在本票**：设置卡 `removeInstance` 的失败提示与删除后的自动 `reload()` 归 10.3（该文件 `cost-panel-settings-card.tsx:274-287` 的注释已声明），C5 按票面「删除后触发**一次刷新**」用显式 `store.refreshNow()` 验同步，不改 10.3 的接线。
2. **`providers[].balance` / `dataAsOf` 仍是占位**（9.1 遗留）：三面都不读它（本票 c1 的取值面只有 `instance.quota`），彻底移除属 10.x 或另立票。
3. **档位色在设置卡是否要有槽位**：本票按设计稿判定「没有」，故不染色。若产品要求设置卡也着色，那是**设计稿变更**（需补 `.thr dd` 的档位样式与 `docs/standards` 口径），不属于本票的实现面，届时 C2 的类名集合断言与 C2b 的「取色函数 0 次」断言要同批改写。
4. 未 commit、未动 `tasks.md` 勾选（按票面要求）。
