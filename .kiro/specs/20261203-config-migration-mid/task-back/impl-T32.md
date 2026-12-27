---
STATUS: READY_FOR_REVIEW
TASK: 3.2
TASK_BRIEF: dsh-figma-mcp 卡：测试按钮与状态四档
BOUNDARY: FigmaMcpSettingsCard（card-api 只读消费）
RC: typecheck 2（22 条，卡文件 0 条，全部在边界外） / test 1（18 条旧断言红，全部由 5.1 承接） / oxlint 0 / oxfmt 0
EVIDENCE: task-back/logs/baseline-t32-typecheck.log, task-back/logs/baseline-t32-test.log, task-back/logs/typecheck-figma-32-rework.log, task-back/logs/test-figma-32-rework.log, task-back/logs/lint-figma-32-rework.log, task-back/logs/fmt-figma-32-rework.log, task-back/logs/verify-t32-rework.log
---

## 变更摘要

只改两个文件（同一张卡的组件与同名样式），另加本回执：

- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`
  - **验证段**：「测试」按钮单独占一行（`.verifyRow` 内只有按钮，`:321-333`）；提示句 `:334-339` 与
    结果行 `:340-347` 各占一行，结果节点只在点过测试后渲染（`data-test-result` 仅在 `result !== null`
    时出现，未点过只有一个 `data-test-hint` 说明句——`R-2-CL-CFG-19` 明确说明句不算结果）。
  - **测试动作**：`runTest`（`:256-272`）只经注入的 `api.runProbe()`（请求面原样留在
    `card-api.ts:67-83`，本票对它是只读消费、未改一行）；`testing` 期间按钮 `disabled`（`:326`），
    卡内另有 `inFlightRef`（`:233`）在飞判据，同一轮连点也只发一次；结果/进行态只写组件本地状态，
    不调 `actions.save`、不碰 `actions.edit` / `actions.reset`（两处只在字段行 `:299,303`）、不改
    `state.value`；卸载后不再写本地状态（`liveRef`，`:231`）。
  - **状态段**：状态点（宿主 `StateDot`）+ 徽章（宿主 `Tag`）一行（`:352-359`）、说明句一行
    （`:360-364`），徽章与状态点取同一支的同一个 `tier`，落到共享的 `TAG_TONE_OF_TIER` /
    `DOT_STATE_OF_TIER`（`:354,357`；不写第二套档位算法、不写色值）；说明句为空串时该行不渲染
    （无空容器）。
  - **徽章切分** `splitStatusClause`（`:100-126`）：按「：」「，」「（」最早出现处切一次；切点是
    「（」时去掉配对「）」；说明句开头的连词「但 / 且 / 并」连同空白去掉。徽章与说明句由同一句状态
    句切出；切点落在句首或整句为空时回落整句作徽章（`:110-113`），渲染处再挡一次空串（`:357`）。
  - **档位映射**收在两处：`statusBranchOf`（`:193-201`，只在「测试在飞」与读数之间取一支）与
    `bridgeStatusBranchOf`（`:158-178`，桥档四态 + 三个灰档边界），每个分支都落到灰 / 绿 / 黄 / 红
    之一，闭集外一律落灰，没有第五档。探测结果不参与状态段，`error.code` 只作结果行的 `{code}` 插值
    （`resultTextOf`，`:135-141`）。
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.module.css`
  - 验证段：`.verifyRow` 只留按钮（`:47`）；`.testHint` 与 `.testResult` 的行几何（`:53`、`:62` / `:66`）。
  - 状态段：`.statusRow`（点 + 徽章一行，`:71`）、`.statusBadge`（`:79`）、`.statusSummary`（说明句行，
    `:84`）。档位色一律由宿主 `Tag` / `StateDot` 承载，包内不写色值。

不新建提交。未触碰 i18n 字典、`card-api.ts`、`tests/**`、`tasks.md`、共享包与其他两包。

## 三段结构与边界实况

- 三段按 `data-config-section` 依次 参数（`:280`）→ 验证（`:320`）→ 状态（`:351`），无段标题
  （`R-2-CL-CFG-19`）；「使用前置」块落在参数段内（`:308-316`），不计段数。
- 「测试」按钮与状态展示不同行容器：按钮在 `.verifyRow`（`:321`），状态在 `.statusRow`（`:352`）。
- 单档取色：`branch.tier` 一个出口，`DOT_STATE_OF_TIER[branch.tier]`（`:354`）与
  `TAG_TONE_OF_TIER[branch.tier]`（`:357`）取同一档；卡内不出现色值。
- 点测试不写盘：`runTest` 只 `setTesting` / `setResult` / `setBridgeStatus`；`state.value` 只读，
  `actions.*` 只在字段行的编辑与复位回调里（`:299,303`）。

## 状态段四档码表（唯一一版，闭合，无第五档）

状态段的档位与状态句只由两样东西决定：`readBridgeStatus()` 的最新读数与「测试在飞」。探测结果只落
验证段结果行，不回填、不替换状态段（`R-2-CL-CFG-19`；`design.md:192`、`design.md:279` 同口径）。

| # | 分支条件 | 档 | 状态句（字典键） | 说明从句 |
| --- | --- | --- | --- | --- |
| 1 | 测试在飞（`testing`） | 灰 | `testRunning`（「测试中…」） | 单分句，无说明行（暂态，见 CONCERNS-1） |
| 2 | 读数 `state === 'ready'` | 绿 | `statusReady` | 「Figma 插件在线」 |
| 3 | 读数 `state === 'plugin-disconnected'` | 黄 | `statusPluginDisconnected` | 「Figma 插件未连接」+「在目标文件里运行 Figwright 插件」 |
| 4 | 读数 `state === 'dependency-missing'` | 红 | `statusDependencyMissing` | 「找不到 @figwright/mcp 入口」 |
| 5 | 读数 `unmounted` + `enabled === false` | 灰 | `statusUnmounted` | 「打开上方开关并在 Figma 里运行插件」 |
| 6 | 读数 `unmounted` + `enabled === true` | 红 | `statusUnmounted` | 同上（「桥未启动」缺独立句，见挂账 C） |
| 7 | 读数 `null`（无状态面：拉取失败 / 错误信封） | 灰 | `statusUnknown` | 「宿主未返回状态面；打开本卡会重试一次」 |
| 8 | `settings.status !== 'ready'`（`loading` / `unavailable`） | 灰 | `statusUnknown` | 同上 |
| 9 | 闭集外的 `state`（盲转产物） | 灰 | `statusUnknown` | 同上 |

判据顺序：`statusBranchOf` 先判 `testing`（`:199`），否则交 `bridgeStatusBranchOf`——后者先判快照未
就绪（`:163`）、再判无状态面（`:164`），最后 `switch (status.state)`（`:165-177`，闭集外走 `:174-176`
的默认分支）。四档闭合：灰 = 1/7/8/9，绿 = 2，黄 = 3，红 = 4/5/6；无无档分支、无第五档。

`unmounted` 这一个取值覆盖「开关关着」与「桥进程没起来」两种，档位按快照的 `enabled` 分开（第 5 / 6
行），判据在 `mount.ts:177-182` 的状态推导里；`state` 在 `card-api.ts:61-62` 是
`as BridgeStatusSnapshot` 盲转，运行期可能出现闭集外的值，故留默认分支。

**结果行的取值（只描述验证段，不参与状态段）**：`error.code` 的可观察取值是三源并集——探测应答
`BridgeErrorCode`（`bridge-down` / `plugin-not-connected` / `multi-file-unbound` / `upstream-error`，
`protocol.ts:81-86`）、路由信封 `FigmaMcpErrorCode`（`loopback-denied` / `bad-request` / `unknown`，
`protocol.ts:21`）、网络层兜底 `unknown`（`card-api.ts:79-82`）。它现在只作为 `resultTextOf` 里
`{code}` 的插值原文显示（`testFail`），不映射档位、不参与状态段文案。

## 取舍声明

### 取舍 1：重拉失败按 fail-open 回 `null`，灰「状态未知」会覆盖上一份有效读数

`card-api.readBridgeStatus()` 是既有的 fail-open 语义（`card-api.ts:58-66`：错误信封与网络异常都回
`null`），卡这边 `setBridgeStatus(refreshed)`（`:266-267`）原样落 `null` → 上表第 7 行灰档。因此一次
重拉失败会把上一份绿 / 黄 / 红读数换成灰。

**当前保留此行为**，不改成 `setBridgeStatus(prev => refreshed ?? prev)`：`null` 的本意是「这一次没读到」，
保留旧值等于把上一次读数当成当前事实静默沿用，与「未知态如实呈现」相反；灰档也正是 `R-2-CL-CFG-20`
给暂态与未知态的档位，不是故障档。若后续要求保留旧读数，改动点只在 `:267` 一行。

### 取舍 2：`runTest` 先 `setResult` 再 `await readBridgeStatus()`，结果行先于 `testing` 复位出现

实际顺序：`setTesting(true)` / `setResult(null)`（`:259-260`）→ `await api.runProbe()` →
`setResult(next)`（`:264`）→ `await api.readBridgeStatus()`（`:266`）→ `setBridgeStatus` →
`finally { setTesting(false) }`（`:270`）。

因此存在这样的窗口：结果行已经显示，按钮仍是「测试中…」且保持禁用；`/status` 挂起时（`card-api` 没有
超时）按钮会一直禁用。**这是「结果先出」的有意取舍，不是遗漏**：结果行的数据在探测返回那一刻就已确定，
先呈现结果、再等读数，用户在重拉期间能看到「测完了」；反过来（先复位再重拉）会在复位那一帧按旧读数
渲染、读数回来再跳一次，出现「灰 → 旧档」的中间态。

重拉完成后 `setBridgeStatus` 与 `setTesting(false)` 落在同一个同步块，React 18.3.1
（`package.json:58`）的自动批处理把它们合成一次渲染；即便不合并也不出错档，因为 `testing` 在
`statusBranchOf` 里优先于读数（`:199`）。

## REQUIREMENTS

| 需求 | 实现位 | 证据 |
| --- | --- | --- |
| 8.2 测试按钮与状态展示分属两行容器；结果只在点过之后出现 | 验证段 `:320-348`（按钮行 `:321-333`、提示 `:334-339`、结果 `:340-347`）；状态段 `:351-365`；结果节点由 `:334` 的 `result === null` 条件收住 | 「两行分离」与「结果后有、未点前无」在代码上各一处判据（`:321` / `:352`、`:334`）；一次性核验第 5 条覆盖结果行与状态段分别取值；断言由 5.1 承接 |
| 8.3 用编辑区草稿发起测试 | 本包草稿不含连接参数：`api.runProbe()` 的请求体恒为 `{}`（`card-api.ts:67-83`，空对象在 `:73`；未改），卡不读也不传任何取值 | 请求体为空是代码读数（`card-api.ts:73`）；一次性核验第 8 条覆盖连点只发 1 次探测；5.1 承接 |
| 8.4 测试失败不改已保存配置 | `runTest`（`:256-272`）只 `setTesting` / `setResult` / `setBridgeStatus`；卡内无 `actions.save` 调用 | 一次性核验第 7 条（`state.value` 与点前逐字段相等、`save` / `edit` / `reset` 各 0 次）；5.1 承接 |
| 8.5 测试前后配置逐字段相等 | 同上 | 同上 |
| 8.6 四档闭合、无第五档 | `statusBranchOf`（`:193-201`）+ `bridgeStatusBranchOf`（`:158-178`，含 `:174-176` 默认分支） | 一次性核验第 1 条（各档渲染一次，徽章与状态点取值 = 共享表同档值）、第 4 条（闭集外 `state` 落灰不抛）；5.1 承接 |
| 8.7 徽章 = 状态句首分句，余下作说明句 | `splitStatusClause`（`:100-126`），渲染处 `:356-364` 用同一句的两个切出部分 | 一次性核验第 2 条（徽章 = 独立口径重算的首分句，且不含「：」「，」「（）」）、第 9 条（空徽章回落整句，不渲染空 `Tag`）；5.1 承接 |
| 8.8 依赖未安装与桥未启动各自可见 | 上表第 4 行（`dependency-missing` → `statusDependencyMissing` 红）与第 6 行（`unmounted` + 已启用 → `statusUnmounted` 红），两句不同、不合并 | 一次性核验第 1 条（两支红各渲染一次）；5.1 承接 |
| 11.2 文案无自拟句 | 状态句全部取自包字典的 `status*` / `testRunning` 键；徽章 / 说明句是同一句的切分，不新增取词键 | 卡内 `t(KEY.*)` 列表；`grep` 无自拟中文文案 |

## DESIGN

- design.md「包内配置卡」：卡 props 仍是 `{ state, actions, t }` + 注册点注入 `api`
  （`FigmaMcpSettingsCardProps extends ConfigCardProps`），`onEdit` 把 `'true' | 'false'` 还原成布尔，
  `disabled` 取 `!state.writable || state.saving`，卡内无 `scope.set` / `scope.mutate`（不变，沿用 3.1）。
- design.md「`dsh-figma-mcp` 的状态与测试」（`:276-283`）：档位只取 `GET /status` 读数，「测试在飞」
  显示灰档，测试结果只在验证段结果行（`:279`）；段结构 = 参数（字段行 + 指引）/ 验证（测试按钮行）/
  状态（徽章 + 说明句）（`:280`）；本票按分隔符切出徽章与说明是双键化的过渡态，双键化由 3.5 落地
  （`:281`）。`:192` 的流程决策同口径（状态四档只由读数与测试在飞决定，测试结束重拉读数）。
- design.md「Error Handling」：测试失败只更新本地状态；卡不自己写保存错误态；保存行 / 卡头 / 版本行仍
  由宿主承担（本卡不渲染）。
- 共享档位表的实际签名（先读实现，未凭票面猜）：`TAG_TONE_OF_TIER: Record<StatusTier, TagTone>`
  （`packages/dsh-plugin-shared/src/client/components/settings/status-tier.ts:25-30`，灰 `neutral` / 绿 `success` /
  黄 `warning` / 红 `danger`）、`DOT_STATE_OF_TIER: Record<StatusTier, StateDotState>`（同文件 `:37-42`，
  灰 `idle` / 绿 `done` / 黄 `warning` / 红 `error`）；两表都从 `@heavenzhen999/dsh-plugin-shared/client`
  转出（`src/client/index.ts:31`）。
- 先例写法（`dsh-cost-panel/src/client/components/settings/config-provider-card.tsx:309-326`）：徽章 = 宿主 `Tag`，
  状态点 = 宿主 `StateDot`，同档取色；首行钩子挂包内 `span`（宿主 `Tag` 只解构 `tone` / `className` /
  `children`，`data-*` 挂它身上不进 DOM）——本卡同形：`data-status-badge` / `data-status-dot` 挂包内
  `span`（`:353,356`）。

## RED_PHASE

| 阶段 | typecheck | test | 说明 |
| --- | --- | --- | --- |
| 改动前基线（`baseline-t32-*.log`） | RC=2，22 条 | RC=1，18 failed / 451 passed | 与 3.1 回执读数逐文件一致 |
| 改动后（`typecheck-figma-32-rework.log`、`test-figma-32-rework.log`） | RC=2，22 条 | RC=1，18 failed / 451 passed | 失败测试名集合与基线 `diff` 为空；**卡文件 0 条类型错误** |

红点逐条归属（全部在边界外，无新增）：

- typecheck 22 条：
  - `src/client/index.ts` 1 条（TS2724 缺 `FigmaMcpSettingsScope`）→ **4.1**（注册点接线）
  - `src/client/components/settings/register.ts` 2 条（TS2724 同上、TS2769 旧座位 props）→ **4.1**
  - `tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 18 条 → **5.1**
  - `tests/client/components/settings/register.spec.ts` 1 条（TS2724 同上）→ **5.1**
- test 18 条：全部在 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx`（旧「实时写入 + 卡壳 + scope」
  断言与旧状态行文案断言），按路径归属 **5.1**（figma 的测试票）。**不是** 5.3——`tasks.md` 的 5.3 是
  `dsh-git-worktree` 的测试改写票。
- 无新增红点：改动前后失败测试名集合逐条相同（`diff` 空）。

## TESTS_RUN（含 RC）

| 命令 | RC | 读数 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-figma-mcp typecheck` | 2 | 22 条，**卡文件 0 条** | `logs/typecheck-figma-32-rework.log` |
| `pnpm -C packages/dsh-figma-mcp test` | 1 | Test Files 1 failed / 18 passed（19）；Tests 18 failed / 451 passed（469），红点全在旧卡 spec（5.1） | `logs/test-figma-32-rework.log` |
| `npx oxlint --deny-warnings packages/dsh-figma-mcp/src packages/dsh-figma-mcp/tests` | 0 | Found 0 warnings and 0 errors（52 文件） | `logs/lint-figma-32-rework.log` |
| `npx oxfmt --check packages/dsh-figma-mcp/src packages/dsh-figma-mcp/tests` | 0 | All matched files use the correct format（54 文件） | `logs/fmt-figma-32-rework.log` |
| 一次性核验 spec（`tests/client/components/settings/zz-tmp-t32-rework.spec.tsx`，跑完即删） | 0 | 9/9 passed | `logs/verify-t32-rework.log` |

一次性核验的 9 条（自述覆盖，逐条见下）：

1. **四档各渲染一次**：`ready` → 绿、`plugin-disconnected` → 黄、`dependency-missing` → 红、
   `unmounted+enabled` → 红、`unmounted+enabled=false` → 灰、读数 `null` → 灰；每条断言
   `data-tone === TAG_TONE_OF_TIER[tier]`、`data-state === DOT_STATE_OF_TIER[tier]`、徽章非空。
2. **徽章取首分句**：`plugin-disconnected` 的徽章 = 「桥已启动」。
3. **loading 期不出现「未启用」**：快照 `loading`、读数回 `unmounted+false` 时，状态段文本不含
   「未启用」，徽章 = 「状态未知」。
4. **闭集外 `state` 不抛**：`state:'teleported'` → 灰档正常渲染。
5. **点测试后状态段 == 重拉读数（不是探测结果）**：探测回 `ok`、重拉回 `dependency-missing` → 状态段
   红档「依赖未安装」，结果行同时显示「2 个文件」；`readBridgeStatus` 恰 2 次（挂载 + 测试后）。
6. **探测失败不回填**：探测回 `bridge-down`、重拉仍 `ready` → 状态段保持绿，且不含「连接失败」
   （失败文案只在结果行）。
7. **点测试前后 `state.value` 逐字段相等**、`save` / `edit` / `reset` 各 0 次。
8. **测试在飞**：状态段灰档「测试中…」、按钮 `disabled`、连点只发 1 次探测；resolve 后回到读数档
   （探测 `ok` 也不改档）。
9. **空徽章守卫**：字典句以「：」开头时徽章回落整句，不渲染空 `Tag`。

**日志承接**：`verify-t32-rework.log` 只留下汇总行 `Tests 9 passed (9)`（857 B，文件级 `(9 tests)`），**没有逐条用例名**；上面 9 条是写回执时的自述覆盖，不构成可复放的永久证据。永久证据由 **5.1** 承担：5.1
票面已增「状态段只认读数：点测试后取重拉读数（探测结果不回填）；`dependency-missing` 与
`unmounted` + 已启用两支红各渲染一次且文案可分辨」，落地后以 5.1 的 `T5.1.log` 为准。

临时 spec 用的 `ui-primitives` mock 说明：本包 `tests/stubs/ui-primitives.ts` 目前只镜像 `Switch` /
`Menu` / 图标，**没有** `Button` / `Tag` / `StateDot`（3.1 的卡已引入 `Button`，本票再加 `Tag` /
`StateDot`）。为不改 `tests/**`，一次性 spec 用 `vi.mock` 按真实包 DOM 契约补了这三枚（`Tag` →
`data-tone`，`StateDot` → `data-state`）；**5.1 改写测试时需把这三枚补进本包 stub**，否则卡无法渲染。

## CONCERNS

1. **测试中分支没有说明句**：`testRunning`（「测试中…」）是单分句，切出的说明句为空，状态段此时只有
   徽章 + 状态点。`R-2-CL-CFG-22` 对「没有说明句的分支」不判，`R-2-CL-CFG-20` 要求状态段有说明句——
   属暂态边界；「测试在飞」分支的双键化已写进 3.5 票面，由 3.5 补齐。
2. **探测 `ok: true` 且 `error` 非空**（`ping` 通、`list_files` 解析失败，`probe.ts:135`）：档位不受
   影响（状态段不看探测结果），但结果行按 `ok` 显示成功文案（`resultTextOf`，`:135-141`），此时
   `fileCount` 可能为 0。这是验证段的口径，本票保持协议的 `ok` 信号；若评审认为该形应显示为部分失败，
   改动只在 `resultTextOf` 一处。
3. **`multi-file-unbound` 在本路由不可达**：`probe.ts:52` 的闭集含它，但 `probe.ts:57-63` 只产
   `plugin-not-connected` / `upstream-error` / `bridge-down`。它不在状态段表里单独成支，只可能出现在
   结果行的 `{code}` 插值里；若后续探测开始产出，档位逻辑无需改动。

## 挂账（不由本票解决）

- **A. 8.7 说明句动作缺口**：`statusReady`（「Figma 插件在线」）与 `statusDependencyMissing`（「找不到
  @figwright/mcp 入口」）的说明从句没有下一步动作（`R-2-CL-CFG-22` 立据核查已列为反例），补齐要在包
  字典新增说明键；本票禁改 i18n，挂账待补票。
- **C. `unmounted + enabled=true` 文案漂移**：「桥未启动」借用 `statusUnmounted`（「未启用…」），开关
  此时是开的；档位（红）正确、文案不准，缺独立句，属 i18n 面待补票。
- **en 切分失效**：`splitStatusClause` 只认全角「：」「，」「（」，而 en 字典的状态句用半角 `:` / `,`
  （如 `Connected: Figma plugin online`），en 下切不出徽章、徽章退化为整句；属字典与条款双面的口子，
  挂账待补票（本票不改字典、不改条款）。
- 上述三项 **A / C / en 全部由 3.5 承接**（`tasks.md:99-107`）：3.5 票面逐项覆盖——新增「桥未启动」
  独立句、`ready` / `dependency-missing` 的说明键须含动作、zh / en 双键、徽章禁分隔符、删
  `splitStatusClause`。
- 3.5 票面同时承接两项连带清理（评审 S4 / S5，已落票）：删 `splitStatusClause` 时连带清掉 `cut <= 0`
  回落整句留下的句首分隔符与空 `data-status-badge` 容器守卫；结果行 `.testResultOk` / `.testResultFail`
  （`module.css:62` / `:66`）改中性取色，不再自持红绿。
- 以上均**不由本票解决**；本票只保证 zh 面按 `R-2-CL-CFG-19` / `R-2-CL-CFG-21` 闭合。

## BOUNDARY 自检（我改过的文件）

- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`（验证段、测试动作、状态段）
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.module.css`（验证段 / 状态段几何）
- `.kiro/specs/20261203-config-migration-mid/task-back/impl-T32.md`（本回执）

未改：`src/client/i18n/index.ts`、`src/client/components/settings/card-api.ts`、`tests/**`（临时 spec 已删，
`git status` 无残留）、共享包、`dsh-open-in-editor` / `dsh-git-worktree`、`tasks.md`、`design.md`。
卡内禁项复核：`grep -nE 'fetch\(|scope\.(set|mutate)|actions\.save|SettingsCardShell|PLUGIN_VERSION|SettingRow'`
卡文件 → 仅 2 处注释命中（说明性文字），代码 0 命中；无卡头 / 版本行 / 保存行 /「已覆盖」「已更新」/
空徽章容器（说明句为空时该行不渲染）。未新建提交。
