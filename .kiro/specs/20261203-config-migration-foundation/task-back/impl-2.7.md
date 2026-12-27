# impl-2.7 · open-design 状态段渲染色载体

任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 2.7
边界：`packages/dsh-open-design-mcp/**`
依赖：2.5（已 APPROVED）、2.6（已 APPROVED，回执 `task-back/impl-2.6.md`）

## 1. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求 / 标准） | 实现位 | 用例（全绿） |
| --- | --- | --- |
| 徽章与状态点改宿主标签与状态点组件（2.7 / 需求 9.6） | `open-design-mcp-settings-card.tsx` 状态段：`<Tag tone={TAG_TONE_OF_TIER[tier]}>` + `<StateDot state={DOT_STATE_OF_TIER[tier]} />`；删掉自绘 `<span className={styles.badge}><span className={styles.dot}/>` | `settings-card.spec.tsx`「…徽章 tone 与状态点 state 同档，档位标在状态行上」6 条（每支一条）；`probe-result-css.spec.ts`「不再定义 .badge / .dot」 |
| 内部五支命名并为四档，不得出现第五档或无档分支（需求 9.5 / `R-2-CL-CFG-20`） | `card-model.ts`：`StatusTier = 'gray'\|'green'\|'yellow'\|'red'`；`TIER_OF_TONE: Record<BadgeTone, StatusTier>`（穷尽映射，新增命名不归类即 `tsc` 红）；`tierOf(tone)` 是唯一读法；`badgeOf` 的六个分支各自带一个内部命名 | `status-tone.spec.ts`「内部五名各自归入四档之一」「五个内部命名只归出四个档位」「每个渲染出的状态分支都归入四档之一，没有第五档、也没有无档可归的分支」 |
| 徽章与状态点的渲染色与该分支所属档位相符（需求 9.6） | `TAG_TONE_OF_TIER`（灰 `neutral` / 绿 `success` / 黄 `warning` / 红 `danger`）与 `DOT_STATE_OF_TIER`（灰 `idle` / 绿 `done` / 黄 `warning` / 红 `error`），两表都是 `Record<StatusTier, …>`；包内不写色值 | `status-tone.spec.ts`「四档各指到宿主 Tag 的 tone 与 StateDot 的 state」；`settings-card.spec.tsx` 6 条渲染断言 |
| 徽章文案取状态句首个分句（需求 9.7 / `R-2-CL-CFG-21`） | 字典已是「徽章键 + 说明键」双键，徽章键即首个分句，`badgeOf` 直接取键、不做二次切分（标准认可的双键分支读法）；`settings-card.tsx` 的 `Tag` 只承载徽章文本 | `status-tone.spec.ts`「徽章非空、不含全角 / 半角分隔符」「状态句切出的首个分句逐字等于徽章」；`settings-card.spec.tsx`「徽章文案是状态句首个分句」 |
| 说明句给出下一步动作（需求 9.7 / `R-2-CL-CFG-22`） | `summaryOf` 改为按分支取词：`idle` → 两支说明键；`unparsed` → 四支说明键；`failed` → `statusFailedHint`；`connecting` / `connected` → `status.command ?? 该分支说明键`（命令缺省不再落到「未配置」）。补动作的三条：`statusDisabledHint`、`statusConnectingHint`、`statusConnectedHint`（zh / en 两侧） | `status-tone.spec.ts`「每个状态分支的说明句都带一个可执行动作，且与字典 / 命令取值逐字一致」「命令分支缺命令时回退到带动作的说明键」 |
| 文案键进本包字典 zh / en 两侧（需求 11.1） | `src/client/i18n/index.ts`：只改三条已有键的取值（未新增键），两侧同时改；`satisfies Record<OpenDesignMcpKey, string>` 锁住键集，占位符集逐键一致 | `i18n/locales.spec.ts` 全绿（键集合、非空、占位符三条） |

## 2. 五支 → 四档映射表（含 tone 取值）

| 渲染分支（状态读数） | 内部命名 `BadgeTone` | 四档 `StatusTier` | 宿主 `Tag` tone | 宿主 `StateDot` state | 徽章键 | 说明句来源（本轮动作） |
| --- | --- | --- | --- | --- | --- | --- |
| `idle` + 从未配置 | `idle` | 灰 | `neutral` | `idle` | `statusIdle` | `statusIdleHint`（粘贴） |
| `idle` + 已配置但停用 | `off` | 灰 | `neutral` | `idle` | `statusDisabled` | `statusDisabledHint`（**本轮补**：打开上方的「启用」开关即可恢复） |
| `unparsed` ×4 类原因 | `warn` | 黄 | `warning` | `warning` | `statusUnparsed` | `statusUnparsed{InvalidJson,MissingServers,MissingEntry,InvalidField}`（在配置原文里改好再保存） |
| `connecting` | `idle` | 灰 | `neutral` | `idle` | `statusConnecting` | `status.command`（命令分支）；缺命令回退 `statusConnectingHint`（**本轮补**：稍等片刻，无响应时点「测试」重试） |
| `connected` | `ok` | 绿 | `success` | `done` | `statusConnected` | `status.command`（命令分支）；缺命令回退 `statusConnectedHint`（**本轮补**：可在会话里调用 mcp__open-design__* 的工具） |
| `failed` | `fail` | 红 | `danger` | `error` | `statusFailed` | `statusFailedHint`（先启动 Open Design，再点「测试」重试） |

- 五个内部命名 → 四个档位（`idle` / `off` 同取灰），没有第五档；`connecting` 复用 `idle` 命名、同样取灰（连接中不取绿，`R-2-CL-CFG-20`）。
- 六个渲染形态 ↔ 四档：灰 3 形态、绿 1、黄 1、红 1。
- 渲染色载体：`Tag` 的 `data-tone` 与 `StateDot` 的 `data-state`；状态行另带 `data-tier`（四档之一）供结构断言。

## 3. RED（先红后绿）

先写用例（新增 `status-tone.spec.ts` 8 条、`settings-card.spec.tsx` 2.7 组 7 条、`probe-result-css.spec.ts` 2 条，替身补 `Tag` / `StateDot`），实现未动时：

```
Test Files  3 failed | 18 passed (21)
     Tests  14 failed | 250 passed (264)
RED_RC=1
```

失败分布：`status-tone.spec.ts` 6 条（`TIER_OF_TONE` / `TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER` / `tierOf` 未导出 → 归并表与分支档位断言全红）、`settings-card.spec.tsx` 6 条（旧卡无 `data-tier`、徽章恒为 `data-tone="ok"`、无 `data-state`）、`probe-result-css.spec.ts` 2 条（`.badge` / `.dot` 与 `data-tone` 规则仍在）。完整日志：`logs/impl-2.7-red.log`。

## 4. GREEN 读数

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-open-design-mcp test` | **RC=0，21 files / 264 tests 全绿**（`logs/impl-2.7-green.log`；基线 20 / 248 全数保留，新增 17 条、删 1 条旧徽标用例净 +16） |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | **RC=0**（`logs/impl-2.7-typecheck.log`） |
| `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-open-design-mcp` | **RC=0**（0 problem） |
| `pnpm exec oxfmt packages/dsh-open-design-mcp` | 57 files formatted，RC=0 |
| 变异 A：`TIER_OF_TONE.warn` 改 `'gray'` | `status-tone` 4 条 + `settings-card` 黄档 1 条 → **4 failed / 260 passed**；复原后全绿 |
| 变异 B：`Tag tone` 写死 `neutral` | `settings-card` 黄 / 绿 / 红三条 → **3 failed / 261 passed**；复原后全绿 |
| 变异 C：`statusDisabledHint` 去掉动作（改回「已从工具列表移除」） | 说明句动作判据 **1 failed / 263 passed**；复原后全绿 |
| 变异 D：`connecting` 回退改回 `statusIdle` | 动作 + 回退两条 → **2 failed / 262 passed**；复原后全绿 |

## 5. 改动文件与 diffstat

**实现（`packages/dsh-open-design-mcp/src`）**

- `client/settings/card-model.ts` — 新增 `StatusTier`、`TIER_OF_TONE`、`TAG_TONE_OF_TIER`、`DOT_STATE_OF_TIER`、`tierOf`；`badgeOf` 恢复 `{ tone, text }`（内部命名，不直接定色）；`summaryOf` 改按分支取词、命令缺省回退到带动作的说明键。
- `client/settings/open-design-mcp-settings-card.tsx` — 状态段换宿主 `Tag` / `StateDot`，`tierOf(badge.tone)` 取档，状态行加 `data-tier`；档位色不在卡内出现。
- `client/settings/open-design-mcp-settings-card.module.css` — 删 `.badge` / `.dot` 与五条 `data-tone` 色规则（−80 行级），只留 `.statusRow` / `.summary`。
- `client/i18n/index.ts` — 三条状态说明键的 zh / en 取值补动作（`statusDisabledHint` / `statusConnectingHint` / `statusConnectedHint`）；键集不变。

**测试（`packages/dsh-open-design-mcp/tests`）**

- `client/settings/status-tone.spec.ts`（新，252 行）— 五支并四档、四档 → 宿主 tone / state、六形态逐支档位、徽章首分句、说明句动作、命令缺省回退。
- `client/settings/settings-card.spec.tsx` — 删旧的「渲染色载体由 2.7 承接」占位用例，新增 2.7 组：6 个分支的 `data-tier` / `Tag data-tone` / `StateDot data-state` 同档断言 + 1 条徽章文案判据。
- `client/settings/probe-result-css.spec.ts` — 新增 2 条源码判据：不再定义 `.badge` / `.dot`、不再有 `data-tone` 规则。
- `tests/stubs/ui-primitives.ts` — 补 `Tag` / `StateDot` 替身（镜像官方 `data-tone` / `data-state` / `aria-hidden`），并同步头注释的覆盖面说明。
- 继承契约（见 CONCERNS 3）：`settings-card.spec.tsx` / `parameters-section.spec.tsx` / `parse-preview.spec.tsx` / `probe-result.spec.tsx` 的 `makeState` 夹具各补一行必填的 `field: () => ({ text: '', overridden: false, invalid: false })`。

```
# 对 HEAD 的累计值（本 worktree 内 2.5 / 2.6 的前序未提交改动一并计入；
# 本任务的语义增量即上列文件里的状态段部分）
 M src/client/i18n/index.ts                          62 +  / 69 -
 M src/client/components/settings/card-model.ts                111 +  / 92 -
 M src/client/components/settings/open-design-mcp-settings-card.module.css  37 + / 324 -
 M src/client/components/settings/open-design-mcp-settings-card.tsx         190 + / 253 -
 M tests/client/components/settings/probe-result-css.spec.ts    40 + / 0 -
 M tests/client/components/settings/settings-card.spec.tsx     400 + / 182 -
 M tests/stubs/ui-primitives.ts                     432 + / 3 -
?? tests/client/components/settings/status-tone.spec.ts        252 +
```

## 6. 边界核对

- 只改 `packages/dsh-open-design-mcp/**`：✅（`git status` 里其它包的 `M` 是并行代理的改动，本任务未碰）。
- 未改 `packages/dsh-plugin-shared/**`：✅（该目录的 `M` 来自 1.7 / 并行评审，`field` 必填是继承来的契约，本任务只在**本包夹具**上适配）。
- 未改 `docs/**`、`scripts/**`、`tasks.md`、`.kiro/**` 既有内容：✅（只在 `task-back/` 写本回执、`logs/` 写两份日志）。
- 未创建提交：✅。未跑根级 `pnpm test` / `check:all`：✅（只跑本包 test / typecheck / oxlint / oxfmt）。
- 禁留标记：`TBD|TODO|FIXME|HACK|XXX`、`.only|.skip|it.todo|describe.todo|test.todo` 在 `src` + `tests` 均 0 命中。
- 无桩 / 假路径：档位归并表、`tierOf`、宿主 `Tag` / `StateDot`、六支取词、三条带动作的说明句都是真实实现并被用例守护；替身只镜像注册期与渲染期真正加载的宿主符号（`Tag` / `StateDot` 的 `data-*` 形态）。

## 7. CONCERNS

1. **标准立据随本轮改值失效（规则面，不在本票边界）。** `docs/standards/2-client-配置页形态.md` 的 `R-2-CL-CFG-22` 立据核查把 `statusDisabledHint` 原文「配置已保存 · mcp__open-design__* 已从工具列表移除」列为**反例**；本轮改值后该段引文与代码不再一致（原文已无动作、现值为「打开上方的「启用」开关即可恢复」）。按边界不改 `docs/**`，请控制器登记规则面收口（4.5 待裁定项或独立规则票）。
2. **命令分支的「下一步动作」取命令原文。** `connecting` / `connected` 的说明句是 `status.command`（`R-2-CL-CFG-22` 认可命令分支：含可执行程序与目标即可，不要求自然语言动作）；缺命令时才落本轮补的动作键。若评审要求这两支也写自然语言动作，需先改标准的取词映射（现行标准写的是 `status.command ?? t(KEY.statusIdle)`），属规则面改动。
3. **继承契约的夹具适配与本任务外的重叠。** 1.7 起共享 `ConfigCardState.field(field)` 为必填，2.6 时点的四个测试夹具缺该成员 → `tsc` 报 7 条本任务开工前即存在的错。为让 typecheck 变绿，本任务只在**本包测试夹具**补 `field`（一行，返回空草稿态）；2.11 的「本包 `ConfigCardState` 夹具补 `field` 成员」与本项重叠，可接续/跳过，不冲突。
4. **状态点未用 `ongoing`。** 连接中取灰实心点（`StateDot state="idle"`），与「四档 → 一个 dot state」的 1:1 映射一致；若设计稿要求连接中转圈（`ongoing`），映射需改成「档位 × 分支」两级（当前按标准「连接中取灰不取绿」判为可接受，未自造第二套映射）。
5. **宿主组件的视觉未经单测覆盖。** `Tag` / `StateDot` 在单测里是镜像替身（只验 `data-tone` / `data-state`），胶囊几何、spinner、真实色值需按 SC-02 ⑦ 在宿主里人工核对；本任务只保证「档位 → 宿主 tone / state」这一层逐支相符。
6. **`data-tier` 是本任务新加的测试钩子。** 状态行上标四档之一，供结构断言直接咬住「分支属于哪一档」；它不承担渲染色（颜色仍只由宿主组件决定）。

## 8. Status Report

```
STATUS: DONE_WITH_CONCERNS
TASK: 2.7 open-design 状态段渲染色载体
TASK_BRIEF: 徽章与状态点改宿主 Tag / StateDot；内部五支命名并四档（idle/off 灰、warn 黄、ok 绿、fail 红）；徽章文案取状态句首个分句；说明句给出下一步动作；每个分支都归档、渲染色与档位相符
FILES_CHANGED:
  - packages/dsh-open-design-mcp/src/client/components/settings/card-model.ts
  - packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx
  - packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css
  - packages/dsh-open-design-mcp/src/client/i18n/index.ts
  - packages/dsh-open-design-mcp/tests/client/components/settings/status-tone.spec.ts（新）
  - packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx
  - packages/dsh-open-design-mcp/tests/client/components/settings/probe-result-css.spec.ts
  - packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx（夹具 field）
  - packages/dsh-open-design-mcp/tests/client/components/settings/parse-preview.spec.tsx（夹具 field）
  - packages/dsh-open-design-mcp/tests/client/components/settings/probe-result.spec.tsx（夹具 field）
  - packages/dsh-open-design-mcp/tests/stubs/ui-primitives.ts（Tag / StateDot 替身）
REQUIREMENTS_CHECKED: 9.5, 9.6, 9.7, 11.1
DESIGN_CHECKED: design「状态档位」（BadgeTone 五名保留为内部命名、按 R-2-CL-CFG-20 并四档、载体换 Tag/StateDot）；design「整页与状态段」第 455 行（双键分支直接取键、说明句给动作）；ui-design SC-02 核对要点 ⑥⑦
RED_PHASE_OUTPUT: RC=1，3 failed files / 14 failed tests，18 passed files / 250 passed（264）；日志 logs/impl-2.7-red.log
TESTS_RUN:
  - pnpm -C packages/dsh-open-design-mcp test → RC=0，21 files / 264 tests 全绿（基线 20/248 保留）
  - pnpm -C packages/dsh-open-design-mcp typecheck → RC=0
  - pnpm exec oxlint --deny-warnings packages/dsh-open-design-mcp → RC=0
  - pnpm exec oxfmt packages/dsh-open-design-mcp → 57 files，RC=0
  - 变异 A/B/C/D：warn 改灰 4 red、Tag 写死 neutral 3 red、disabled 说明去动作 1 red、connecting 回退改 statusIdle 2 red；四次复原后均回 264 全绿
CONCERNS:
  - 标准 R-2-CL-CFG-22 立据把 statusDisabledHint 旧值列为反例，改值后引文失效（docs/** 不在边界，请登记规则面收口）
  - connecting / connected 说明句取 status.command（标准认可的命令分支）；缺命令才落本轮补的动作键
  - 共享 1.7 的 ConfigCardState.field 必填使四个本包夹具 tsc 报错（开工前即存在），本任务补夹具一行；与 2.11 顺带项重叠
  - 状态点未用 ongoing（连接中取灰实心），若要 spinner 需改档位映射
  - Tag / StateDot 的真实视觉按 SC-02 ⑦ 人工核对承接
EVIDENCE:
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.7-red.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.7-green.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.7-typecheck.log
```
