FIXED — client/host 六文件的「实测依据」段已按 `task-back/count-rule.md` 逐段过完：**36 段中 4 段改动、32 段无需改**（无需改为多数，如实）。改动只落 2 个文件（`1-client-组件形态.md` 段 4；`1-client-locales与样式.md` 段 4/5/6），`1-client-注册与槽位.md`、`1-host-配置与设置.md`、`1-host-路由与端面.md`、`1-host-生命周期.md` **全 0 改动**。两道门禁 RC=0，「实测依据」出现次数 36（逐文件 4/7/6/6/7/6）不变；六文件合计 429 → 427 行。

## 落点与边界

| 项 | 读数 |
| --- | --- |
| 改动文件 | `docs/standards/1-client-组件形态.md`、`docs/standards/1-client-locales与样式.md`（其余 4 个文件未动） |
| 改动段 | 4 段（组件形态 1 + locales 3） |
| 行数（改前 → 改后） | 组件形态 47 → 47、注册与槽位 77 → 77、locales 与样式 92 → 90、配置与设置 69 → 69、路由与端面 77 → 77、生命周期 67 → 67（合计 429 → 427） |
| 「实测依据」计数 | 4 / 7 / 6 / 6 / 7 / 6（改动前后逐文件一致） |
| 条款 ID 行 | 六文件的 `## R-x-xx-YYY-n · 标题` 行一字未动 |
| 写入方式 | 标准文件 **7 次 `edit` 定点替换**（old_string 均取自单个实测依据段内，全文唯一匹配）；回执本身是新文件，`edit` 无法建文件，故创建时用一次 `write` |
| 未触及 | 槽名、路由路径、槽位契约、注册面枚举、判定方式段、条款段；未 `git add` / `commit` |

## 逐段决定表

判据（`count-rule.md` §一/§二 + `docs/规范维护.md` §6.7）：换个时点（加一个插件包、删一条路由）还成立 → 判据取值/锚点/结论，留；不成立 → 现状计数，删。另按 §6.7 表「门禁有哪些命令 → 写『清单内的全部命令』，不写『清单内 N 条命令』」：**门禁清单的条数也算现状计数**。

### 1-client-组件形态.md（4 段）

| 段 | 原行号 | 决定 | 删了什么 | 留了什么锚点 |
| --- | --- | --- | --- | --- |
| 1（VIEW-1） | 18 | 无需改 | —（全段只有负例 + 重跑方法） | 负例 `src/client/MyCard.tsx` / `foo-bar-card.tsx` 内导出 `fooCard`；「待门禁落地后…复验并回填消息段」 |
| 2（VIEW-2） | 28 | 无需改 | — | 负例 `React.FC<{ title: string }>` / `props: any`；重跑方法句 |
| 3（VIEW-3） | 38 | 无需改 | — | 负例 `provider-panel.tsx` 内 `new ApiClient(...)` / 读 `window.topbar`；重跑方法句 |
| 4（VIEW-4） | 48 | **改** | 门禁清单条数：「`scripts/check-repo.mjs` 的 **18 段**」、「`scripts/oxlint-plugin-dsh/index.mjs` 的 **11 条规则**」 | `../门禁规范.md` §1 的 `R-1-CL-VIEW-` 行（「待补 `oxlint` 规则与 `check-repo` 段」/「待落地」）、`grep -rn 'R-1-CL-VIEW' scripts/ .oxlintrc.json` 零命中、两只脚本的文件路径、「各段无该判据 / 规则清单无对应规则」的结论、负例（现存单组件文件内再 `export function XxxHeader(...)`）与重跑方法 |

### 1-client-注册与槽位.md（7 段，全 0 改动）

| 段 | 原行号 | 决定 | 删了什么 | 留了什么锚点 |
| --- | --- | --- | --- | --- |
| 1（SLOT-1） | 18 | 无需改 | — | 槽名 `'heaven.plugins.settings.item'`、`packages/dsh-cost-panel/src/client/components/settings/register.ts`、重跑方法句 |
| 2（SLOT-2） | 28 | 无需改 | — | `packages/dsh-open-in-editor/src/client/components/menu/register.ts` 顶层 `ctx.slots.register(...)`、重跑方法句 |
| 3（SLOT-3） | 38 | 无需改 | — | `packages/dsh-open-in-editor/src/client/components/settings/register.ts` 顶层 `ctx.slots.inject(...)`、重跑方法句 |
| 4（SLOT-4） | 48 | 无需改 | — | 缺 `configForms` 的 ctx 调 `registerSettingsCard`、断言抛错即失败、重跑方法句 |
| 5（SLOT-5） | 58 | 无需改 | — | `packages/dsh-cost-panel/src/client/index.ts` 丢弃 `registerSettingsCard` 返回值、重跑方法句 |
| 6（SLOT-6） | 68 | 无需改 | — | 某包 `slot-contract.ts` 追加一行包内注释、重跑方法句 |
| 7（SLOT-7） | 78 | 无需改 | — | `src/client/components/settings/` 下建 `styles/common.module.css`、`ctx.slots.register` 写进 `xxx.tsx` 渲染体、重跑方法句 |

### 1-client-locales与样式.md（6 段）

| 段 | 原行号 | 决定 | 删了什么 | 留了什么锚点 |
| --- | --- | --- | --- | --- |
| 1（I18N-1） | 18 | 无需改 | — | `'cost-panel'` / `'dsh-cost-panel'` 负例、重跑方法句 |
| 2（I18N-2） | 28 | 无需改 | — | `en` 漏键 / 多键负例、重跑方法句 |
| 3（I18N-3） | 38 | 无需改 | — | `cost-panel-settings-card.tsx` 内 `'设置'` / `'Save'` 负例、重跑方法句 |
| 4（I18N-4） | 50 | **改** | 基线读数整句：「非 module 样式与 `styles/` 目录两型为 **0**，运行期注入 **5 条**（`git-worktree` **3 处**、`open-in-editor` **1 处**、`ui-plus` **1 处**）」——现状条数 + 包级构成拆解 | 三类形态各一条的负例（`probe-styles/common.css`、`styles/probe.module.css`、`probe-inject.ts` 第 2 行）及其消息段、正例对照（`src/client/styles.ts` 是文件而非目录）、`已知边界` 与 `_Blocked_` 裁决、重跑方法句 |
| 5（I18N-5） | 60 | **改** | 判定面内命中处数：「`style={{` **共 4 处**」「`overlay.tsx` **3 处**」「注释内 **0 处**」「全仓**唯一一处**文本命中」「剥注释后基线读数为 **0**」「判定面内 **23 个** `.module.css`」「**两处**现存实例」；并删掉两处「上次计数里的」沿革前缀 | `overlay.tsx:422`/`:445`/`:428`、`searchable-select.tsx:284`、`rows.module.css:14`、`overlay.tsx:151`/`:173` 的行号锚点与形态说明、`1 problem` 与退出码（消息段原文）、`0 条`/退出码 0（判据期望）、`已知边界（四类）` 与「判据不宣称完备」结论 |
| 6（I18N-6） | 84（段内 L92 另起一段） | **改** | ①同句基线读数「由当时基线的 **8 条**升为 **9 条**」（保留「新增该文件**一条**」这一探针命中结论）；②段末整段基线读数「本条加入时的基线读数为 **8 条**（当时 **8 个包**各自仍保留 **1 整块** chrome 副本），逐包迁移完成后归零」 | `packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css` 注入负例、报错消息原文代码块、局部覆盖形态（`.probe > :global(.dsh-plugin-shared-row)`）、「两次还原后 `git diff` 均为空」、「期望零命中」 |

### 1-host-配置与设置.md（6 段，全 0 改动）

| 段 | 原行号 | 决定 | 删了什么 | 留了什么锚点 |
| --- | --- | --- | --- | --- |
| 1（CFG-1） | 20 | 无需改 | — | 该段的数字全是**负例探针的命中条数**（「报两条 / 报一条 / 四例均各报一条」）与**注入后的行号**（`:22`、`:44`、`:19`、`:29`、`:1`），即「已实测门禁覆盖了六类形态」的存在性证据 + 消息段原文，不含「现有 N 处」类现状计数；`六类` 属判定面枚举（在判定方式段，不在本段） |
| 2（CFG-2） | 30 | 无需改 | — | 去掉一个字段 `.volatile()` 的负例、重跑方法句 |
| 3（CFG-3） | 40 | 无需改 | — | `apply` 期 `const snapshot = readConfigValues(config)` 复用负例、重跑方法句 |
| 4（CFG-4） | 50 | 无需改 | — | client 侧命名空间常量与 `cordis.patch.yml` 条目 `id` 不一致的负例、重跑方法句 |
| 5（CFG-5） | 60 | 无需改 | — | `index.ts` 导出 `defaultConfig` 兜底负例、重跑方法句 |
| 6（CFG-6） | 70 | 无需改 | — | `writeJson` 错误信封 `detail` 透出凭据的负例、重跑方法句 |

### 1-host-路由与端面.md（7 段，全 0 改动）

| 段 | 原行号 | 决定 | 删了什么 | 留了什么锚点 |
| --- | --- | --- | --- | --- |
| 1（ROUTE-1） | 18 | 无需改 | — | 工厂体内 `ctx.webServer.register(route)` 负例、重跑方法句 |
| 2（ROUTE-2） | 28 | 无需改 | — | handler 内 `path: '/api/dsh-foo/run'` 字面量负例、重跑方法句 |
| 3（ROUTE-3） | 38 | 无需改 | — | `readJsonBody` 置于 `isLoopbackRequest` 之前的负例、重跑方法句 |
| 4（ROUTE-4） | 48 | 无需改 | — | 状态映射处 `?? 500` 兜底负例、重跑方法句 |
| 5（ROUTE-5） | 58 | 无需改 | — | `for await (const chunk of req)` + `res.end(JSON.stringify(...))` 负例、重跑方法句 |
| 6（ROUTE-6） | 68 | 无需改 | — | `ctx.effect` 外 `ctx.webServer.register(route)` 负例、重跑方法句 |
| 7（ROUTE-7） | 78 | 无需改 | — | handler 内抛出且无 catch 转信封的负例、重跑方法句 |

### 1-host-生命周期.md（6 段，全 0 改动）

| 段 | 原行号 | 决定 | 删了什么 | 留了什么锚点 |
| --- | --- | --- | --- | --- |
| 1（LIFE-1） | 18 | 无需改 | — | 模块顶层 `setInterval(...)` 不返回 disposer 的负例、重跑方法句 |
| 2（LIFE-2） | 28 | 无需改 | — | 把 `ctx.on(...)` 包进 `ctx.effect` 的负例、重跑方法句 |
| 3（LIFE-3） | 38 | 无需改 | — | `ctx.effect` 外累积注册路由不释放的负例、重跑方法句 |
| 4（LIFE-4） | 48 | 无需改 | — | 可选服务名写进 `export const inject` 的负例、重跑方法句 |
| 5（LIFE-5） | 58 | 无需改 | — | `webServer` 移出 `inject`、改 `ctx.get('webServer')` 的负例、重跑方法句 |
| 6（LIFE-6） | 68 | 无需改 | — | `src/behaviors/` 下写 `console.log(...)` 的负例、重跑方法句 |

**统计**：改 4 段（组件形态 1、locales 3），无需改 32 段。六文件中 31 段的实测依据通篇只有「待门禁落地后按负例（…）复验并回填消息段」一句——零计数，按 `count-rule.md` §五「一字不动」；余下 1 段（配置与设置段 1）虽长，但只含探针消息段与行号锚点，无现状计数。

## 删除的计数类别（四类）

1. **门禁清单条数**：`check-repo.mjs` 的 18 段、oxlint 的 11 条规则（§6.7 表：写「清单内的全部命令」，不写「清单内 N 条命令」）。
2. **现状命中数 / 基线读数**：运行期注入 5 条、`styles` 段 8 条→9 条、剥注释后 0 条、判定面内 23 个 `.module.css`、`style={{` 共 4 处。
3. **构成拆解**：`5 条 = git-worktree 3 + open-in-editor 1 + ui-plus 1`、`overlay.tsx 3 处 + searchable-select 1 处`、`8 个包各 1 整块 chrome 副本`。
4. **唯一性/处数措辞**：「全仓唯一一处文本命中」「两处现存实例」「上次计数里的 …」。

## 阶段性读数（2026-11-27）

删除的读数按 §四 落此表（`docs/规范维护.md` §6.2 口径：实施前重扫），不进标准。

| 项 | 今日读数 | 取法 |
| --- | --- | --- |
| `check-repo` 扫描段数 / 包数 | 18 段 / 10 包（插件包 9 + 源码直出共享库 1） | `pnpm check:repo` 通过行原文 |
| oxlint `dsh/*` 规则数 | 11 条 | 读 `.oxlintrc.json` 的 `rules` 键，前缀 `dsh/` 计 11 |
| `styles` 段命中（五类形态） | 0，RC=0 | `node scripts/check-repo.mjs styles` |
| 判定面内 `.module.css` | 28 个 | `find packages/*/src -name '*.module.css' \| wc -l` |
| `style={{` 命中 | 4 处（全属动态数值，按放行） | `grep -rn 'style={{' packages/*/src --include=*.tsx \| wc -l` |
| `!important` 文本命中 | 2 处，均在块注释（`dsh-open-in-editor/.../workspace-menu/rows.module.css:14`、`dsh-ui-plus/.../badge/badge.module.css:7`），剥注释后 0 | `grep -rn '!important' packages/*/src --include=*.module.css` + styles 段 |
| `:global(.dsh-plugin-shared-` 命中 | 0 处 | `grep -rn ':global(.dsh-plugin-shared-' packages/*/src --include=*.module.css` |
| 代码内 `createElement('style')` | 0 处（`.module.css` 注释里 1 处文本，不进判定） | `grep -rn "createElement('style')" packages/*/src` |

**与文档旧读数的差**：被删的「运行期注入 5 条」「chrome 副本基线 8 条」与今日读数（`styles` 段 0 命中）已不一致——正因如此才按 §6.7 删；删除后文档不再携带这两处会漂移的读数，旧读数只在本回执留档。**无需要新起 `docs/todo` 条目的落差**：`styles` 段当前零命中，配置聚合迁移的落差另有 `docs/todo/20261126-配置聚合待迁移.md`，与本批无关。

## 自验（实跑，贴末行原文）

```
$ pnpm check:standards
check:standards通过（20 个族登记）
RC_STANDARDS=0

$ pnpm check:repo
check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））
RC_REPO=0

$ wc -l docs/standards/1-client-*.md docs/standards/1-host-*.md
      77 docs/standards/1-client-注册与槽位.md
      47 docs/standards/1-client-组件形态.md
      90 docs/standards/1-client-locales与样式.md
      69 docs/standards/1-host-配置与设置.md
      77 docs/standards/1-host-路由与端面.md
      67 docs/standards/1-host-生命周期.md
     427 total

$ for f in docs/standards/1-client-*.md docs/standards/1-host-*.md; do echo "$f $(grep -c '实测依据' "$f")"; done
docs/standards/1-client-注册与槽位.md 7
docs/standards/1-client-组件形态.md 4
docs/standards/1-client-locales与样式.md 6
docs/standards/1-host-配置与设置.md 6
docs/standards/1-host-路由与端面.md 7
docs/standards/1-host-生命周期.md 6
```

两道门禁 RC=0；「实测依据」合计 36 次（逐文件 4/7/6/6/7/6），与改前一致；合计行数 429 → 427（仅 locales 段 6 删掉 1 个段落行 + 其前空行）。

## 遗留

- 六文件里以「门禁落地后按负例（…）复验并回填消息段」收尾的 32 段仍待门禁落地后回填消息段（负例已写明），不属本票范围。
- `1-host-配置与设置.md` 段 1 的探针命中条数与注入行号按「存在性证据 + 消息段原文」保留；若日后门禁对同一负例增报消息，该段随复验一并更新，届时仍只改消息段、不写总量。
