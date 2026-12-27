---
STATUS: DONE
TASK: T35
RC: typecheck 2（22 处红点，全在 tests/**，src 0）/ test 1（2 文件 21 条红，全部为基线既有、归 5.1）/ oxlint 0 / oxfmt 0 / grep splitStatusClause 1（0 命中）/ 键集对照 0
EVIDENCE: task-back/logs/T3.5-typecheck.log, task-back/logs/T3.5-test-final.log, task-back/logs/T3.5-baseline-test.log, task-back/logs/T3.5-once-spec.log, task-back/logs/T3.5-oxlint.log, task-back/logs/T3.5-oxfmt.log, task-back/logs/T3.5-grep-split.log, task-back/logs/T3.5-keyset.log
---

## 变更摘要

只改本票边界内的三个文件（无 commit、无 push）：

- `packages/dsh-figma-mcp/src/client/i18n/index.ts`
  - 状态段字典改为**分支 × 双键**：每条分支两枚独立键——徽章（短标签）与说明句（完整句，动作写在
    字典文本自身）。`KEY` 仍是唯一真源，键名用 `<分支>Badge` 语义的基名 + `<分支>Summary`：
    既有 5 个键（`statusReady` / `statusPluginDisconnected` / `statusUnmounted` /
    `statusDependencyMissing` / `statusUnknown`）**取值改为短徽章**、各配一枚 `…Summary`；
    新增 `statusSnapshotPending(+Summary)`、`statusNoSurface(+Summary)`、
    `statusBridgeNotStarted(+Summary)`、`statusTesting(+Summary)`。状态键合计 18 枚（9 分支 × 2），
    新增 13 枚，全部被卡引用。
  - zh / en 两份表同步改写，`satisfies Record<FigmaMcpKey, string>` 的两侧锁不变。
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`
  - **删 `splitStatusClause`**（连同 `CLAUSE_SEPARATORS`、`StatusClause`、`cut <= 0` 回落整句、
    「（」配对「）」与句首连词处理）；`StatusBranch` 改为 `{ tier, badge: FigmaMcpKey,
    summary: FigmaMcpKey }`。
  - `bridgeStatusBranchOf` / `statusBranchOf` 不再接 `t`：只返回档位与两个键；渲染处直接
    `t(branch.badge)` / `t(branch.summary)`——**不拼接、不切分、无占位符借用**。
  - `unmounted` 按 `status.enabled` 拆两支：已启用 → 红档 `statusBridgeNotStarted`（新独立句），
    未启用 → 灰档 `statusUnmounted`；快照未就绪 → `statusSnapshotPending`、无状态面 →
    `statusNoSurface`、闭集外 → `statusUnknown`（均灰），快照未就绪不再借用「状态未知」。
  - 删除空徽章守卫（`clause.badge === ''` 判空）：`data-status-badge` 容器恒含 `Tag`；
    说明句行恒渲染（每条分支都有说明键）。
  - 测试结果行去掉 `.testResultOk` / `.testResultFail` 两枚自持红绿的类，只留中性
    `.testResult` + `data-test-result`（结果行不是档位载体）。
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.module.css`
  - 删 `.testResultOk` / `.testResultFail` 规则（成功 / 失败同用 `.testResult` 的中性字色），
    注释改为「结果行不是档位载体」的口径；其余几何与状态段两行样式未动。

三段结构、`statusBranchOf` 的四档码表（只认桥档读数 + 测试在飞）、`TAG_TONE_OF_TIER` /
`DOT_STATE_OF_TIER` 单档取色、点测试不写盘等 3.2 已批准行为原样保留；本票只替换文本来源。

## 分支覆盖表（分支 × zh × en）

| 分支 | 档 | 徽章键 | zh 徽章 | en 徽章 | 说明键 | zh 说明 | en 说明 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 快照未就绪（`loading` / `unavailable`） | 灰 | `statusSnapshotPending` | 状态未就绪 | Not ready | `statusSnapshotPendingSummary` | 设置快照还在加载或暂不可用，稍候再看；一直没有就重开本卡。 | The settings snapshot is still loading or unavailable — wait a moment, then reopen this card if it stays empty. |
| 无状态面（`status === null`） | 灰 | `statusNoSurface` | 读数缺失 | No readout | `statusNoSurfaceSummary` | 宿主没有返回桥状态，重开本卡会重新拉取一次。 | The host returned no bridge status — reopen this card to fetch it again. |
| 状态未知（`state` 闭集外） | 灰 | `statusUnknown` | 状态未知 | Unknown | `statusUnknownSummary` | 桥返回了无法识别的读数，在 Figma 里运行 Figwright 插件后回到本卡查看。 | The bridge returned an unrecognized reading — run the Figwright plugin in Figma, then check this card again. |
| 桥可用（`ready`） | 绿 | `statusReady` | 已连接 | Connected | `statusReadySummary` | Figma 插件在线，直接在会话里让模型读写画布。 | The Figma plugin is online — ask the model to read or write the canvas from your session. |
| 插件未连（`plugin-disconnected`） | 黄 | `statusPluginDisconnected` | 插件未连接 | Plugin offline | `statusPluginDisconnectedSummary` | 在目标文件里运行 Figwright 插件，连上后回到本卡查看。 | Run the Figwright plugin in the target file, then check this card again. |
| 依赖未安装（`dependency-missing`） | 红 | `statusDependencyMissing` | 依赖未安装 | Dependency missing | `statusDependencyMissingSummary` | 先安装 @figwright/mcp，再重新启用本插件。 | Install @figwright/mcp first, then re-enable this plugin. |
| 已停用（未启用，`unmounted` + `enabled=false`） | 灰 | `statusUnmounted` | 未启用 | Not enabled | `statusUnmountedSummary` | 打开上方「启用」开关，再在 Figma 里运行 Figwright 插件。 | Turn on the switch above, then run the Figwright plugin in Figma. |
| **桥未启动（`unmounted` + `enabled=true`，新增独立句）** | 红 | `statusBridgeNotStarted` | 桥未启动 | Bridge not started | `statusBridgeNotStartedSummary` | 开关已开但桥进程没起来，重新启用本插件后再回到本卡查看。 | The switch is on but the bridge is not running — re-enable this plugin, then check this card again. |
| 测试在飞 | 灰 | `statusTesting` | 测试中 | Testing | `statusTestingSummary` | 探测在飞，稍候几秒；结果出来后要复测就再点一次「测试」。 | A probe is running — wait a few seconds, then click Test again if you want to re-run it. |

平台 locale 键：徽章 = `settings.status.<分支>`（沿用既有键串），说明 = `settings.status.<分支>Summary`
（新增）。9 分支＝票面枚举的全部状态；未归类仍走 `default` → 灰档「状态未知」。

## 票面五项可观察完成读数

1. **两语言 × 各分支渲染一次**：一次性 spec 跑出 10 分支形态 × 2 语言 = 20 行读数
   （快照未就绪按 `loading` 与 `unavailable` 各渲一次），每行徽章文本逐字等于该分支徽章键值、
   说明句逐字等于说明键值，档位（`data-status-row` / `data-status-dot` / `data-status-badge`
   三处）与码表一致。逐行读数见上表 + `task-back/logs/T3.5-once-spec.log`（`[T3.5] <lang> <branch>
   tier=… badge="…" summary="…"`）。
2. **徽章无分隔符、无空徽章节点**：spec 对每行断言 `badge.textContent` 不匹配 `/[:：,，((]/` 且非空串、
   `[data-status-badge]` 内含替身 `Tag` 节点；静态侧按字典值扫描 `badge_with_separator=0`（`T3.5-keyset.log`）。
3. **`splitStatusClause` 0 命中**：`grep -rn 'splitStatusClause' packages/dsh-figma-mcp/src` → `grep_rc=1`
   （0 行）；连带 `CLAUSE_SEPARATORS` 亦 0 命中（`T3.5-grep-split.log`）。
4. **zh / en 键集相等**：`zh_keys=33 en_keys=33 equal=true`（`T3.5-keyset.log`）。
5. **无新增未使用键**：18 枚状态键（9 分支 × 徽章/说明）在一次性 spec 中被 20 行渲染全部覆盖；
   静态扫 `src/**`，13 枚新增键全部被卡引用（`unused_in_src=0`；仅 `title` / `description` 两枚既有键
   不经 `KEY.` 直引，属迁移前既有形态、非本票新增）。zh / en 值无重复（`zh_dup_values=0 en_dup_values=0`）。

## 一次性 spec 说明与删除后 git status 复原

- 文件：`packages/dsh-figma-mcp/tests/_tmp-t35.spec.tsx`（不 import 注册器，直接以
  `{ state, actions, t, api }` 渲染卡；因本包 vitest 把 `ui-primitives` 别到 `tests/stubs/ui-primitives.ts`
  而其缺 `Button` / `Tag` / `StateDot`，spec 内用 `vi.mock` 在替身之上补齐三件，**未改替身**）。
- 覆盖：上面「五项可观察完成」的 1、2、5 与 zh/en 键集相等（2 个用例，`Tests 2 passed`）。
- 跑完已 `rm` 删除；`git status --short packages/dsh-figma-mcp/tests` 输出为空（`tests/**` 零改动、
  无残留 untracked）；`test ! -e …/_tmp-t35.spec.tsx` 为真。整树 `git status` 仍显示其他并行票
  （T42 / T43 / T52）与既有任务对 `tests/**`、另两包的改动，那些不是本票产物。

## 机械读数

- `pnpm -C packages/dsh-figma-mcp typecheck` → **RC=2**，`error TS` 22 处：`tests/client/components/settings/figma-mcp-settings-card.spec.tsx`
  18 处 + `tests/client/components/settings/register.spec.ts` 4 处；`src/**` **0 处**（`grep '^src/'` 计数 0）。
  这 22 处与改动前基线逐字同（基线日志 `T3.5-baseline-typecheck.log` 同为 22 / 18 / 4）——旧注入面
  （`scope`）与旧注册导出所致，归 **5.1**（`tests/**`）。
- `pnpm -C packages/dsh-figma-mcp test -- --maxWorkers=1` → **RC=1**，`Test Files 2 failed | 17 passed (19)`、
  `Tests 21 failed | 448 passed (469)`；与基线（2 / 17 / 19、21 / 448 / 469）逐项相同，失败用例名单
  diff 仅耗时毫秒数不同（`diff /tmp/t35-base-fails.txt /tmp/t35-final-fails.txt` 仅 3 行 ms 差异）。
  21 条红点全部在 `tests/**`：`figma-mcp-settings-card.spec.tsx` 18 条（旧 `scope` 注入面 / 折叠卡壳 /
  「状态行整句 = 状态键」断言）、`register.spec.ts` 3 条（旧注册签名）；全部归 **5.1**，本票未新增红点。
- `npx oxlint --deny-warnings packages/dsh-figma-mcp` → **RC=0**，`Found 0 warnings and 0 errors`
  （55 files / 119 rules）。
- `npx oxfmt --check` 三个改动文件 → **RC=0**，`All matched files use the correct format`。
- `grep -rn 'splitStatusClause' packages/dsh-figma-mcp/src` → 0 行（`grep_rc=1`）。
- 键集 / 徽章静态扫描：`zh_keys=33 en_keys=33 equal=true`；`status_key_names=18`；
  `badge_with_separator=0`；`zh_dup_values=0 en_dup_values=0`。

## 边界

- 只改：`src/client/i18n/index.ts`、`src/client/components/settings/figma-mcp-settings-card.tsx`、
  `src/client/components/settings/figma-mcp-settings-card.module.css`。
- 未动：`src/client/index.ts`、`src/client/components/settings/register.ts`（4.1 已批准）、`card-api.ts`、
  `tests/**`、`packages/dsh-plugin-shared/**`、另两包、`.kiro/**` 票面。
- 改动内无新增 `as` 强转 / `any` / `@ts-expect-error` / TODO / 过渡分支（diff 新增行扫描仅命中一条
  既有注释里的 `` `as BridgeStatusSnapshot` `` 说明文字）。
- 未 commit、未 push。

## 未解项

1. **灰档三支是否该各占一对键**：票面把「快照未就绪 / 无状态面 / 状态未知」并列枚举，我按「覆盖全部分支」
   给了三对独立键（动作各不相同：候载 / 重开本卡 / 运行插件）。若评审要求三支合并成一对灰色键，
   改动量是字典 4 键 + 码表 2 行——请裁决口径，不属本票自判。
2. **「测试在飞」用独立 `statusTesting(+Summary)` 而不是复用 `testRunning`**：`testRunning`（「测试中…」）
   仍是按钮在飞文案，状态段徽章是「测试中」+ 独立说明句；若要求徽章与按钮共用同一键，需把说明键另立。
3. `快照未就绪` 一句同时覆盖 `loading` 与 `unavailable`（共享 `ConfigCardState.status` 的两值），
   票面未要求再拆；若要求「不可用」单独出句，需再拆一对键。
