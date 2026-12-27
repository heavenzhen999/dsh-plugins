---
STATUS: APPROVED
TASK: T35
RC: typecheck 2（22 条，src 0 / tests 22，与基线逐条同）/ test 1（2 文件 21 红，失败名与 3.5 基线逐条同，多出的 3 条归 4.1）/ oxlint 0 / oxfmt 0 / grep splitStatusClause 1（0 命中，含 CLAUSE_SEPARATORS、StatusClause、cut<=0）/ testResultOk·Fail 源码 0（仅旧构建物 lib/ 命中）/ 键集 0（zh 33 = en 33，状态键 18，i18n 外未引用仅 2 枚既有键）/ 徽章分隔符 0（zh 9/9、en 9/9）/ 一次性 spec 0（9 分支 × 2 语言 = 18 断言全过）/ 新增行 as 1（注释引述）/ any 0 / @ts-expect-error 0
EVIDENCE: task-back/logs/review-T35-typecheck.log, review-T35-test.log, review-T35-oxlint.log, review-T35-oxfmt.log, review-T35-keyset.log, review-T35-keyset2.log, review-T35-once-spec.log；对照基线 logs/T3.5-baseline-test.log、T3.5-baseline-typecheck.log、test-figma-32-rework.log、typecheck-figma-32-rework.log
---

## 边界裁决（先排除 4.1）

`git log --oneline -1` = `75241d6d feat(open-in-editor): 配置页字段表与字典键`；`git status --porcelain packages/dsh-figma-mcp` 恰 6 项：

| 文件 | 归属 | 判据 |
| --- | --- | --- |
| `src/client/i18n/index.ts`、`src/client/components/settings/figma-mcp-settings-card.tsx`、`...module.css` | **本票（3.5）** | mtime 00:59:03 / 00:54:26 / 00:54:33 |
| `src/client/index.ts`、`src/client/components/settings/register.ts`、`D src/client/contracts/slot-contract.ts` | **4.1（已回执、未评审，不在本票边界）** | mtime 00:43:57 / 00:45:31；删除项正是 4.1 票面点名 |

4.1 这三处不进本票判定；下文所有「未回退」结论只就本票三文件。本票未 commit、未 push；`tests/**` 复核为零改动（我的一次性 spec 已删，`git status --porcelain packages/dsh-figma-mcp/tests` 为空；期间出现过的 `tests/client/components/settings/review-t41-probe.spec.ts` 是并行 4.1 评审者的临时文件，随后自行消失，非本票产物）。

## 机械读数表（评审者自跑，不采信回执）

| 项 | 命令 | 读数 | 结论 |
| --- | --- | --- | --- |
| typecheck | `pnpm -C packages/dsh-figma-mcp typecheck` | RC=2；`error TS` 22 条：`tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 18 + `tests/client/components/settings/register.spec.ts` 4；`src/**` **0** | 与基线同名同数 |
| test | `pnpm -C packages/dsh-figma-mcp test` | RC=1；`Test Files 2 failed \| 17 passed (19)`；`Tests 21 failed \| 448 passed (469)` | 与 T3.5 基线逐项相同 |
| test 名单比对 | 失败名集合 vs `T3.5-baseline-test.log` | 42 行（21 × FAIL/×）diff **仅 3 处耗时 ms 差**，无新增/消失用例 | 3.5 零新增红点 |
| test 更早基线 | 与 4.1 落地前 `test-figma-32-rework.log` 比 | 18 ⊂ 21；多出 3 条全在 `register.spec.ts` | 多出的 3 条归 4.1 |
| oxlint | `npx oxlint --deny-warnings packages/dsh-figma-mcp` | RC=0；`Found 0 warnings and 0 errors`（55 files / 119 rules） | 通过 |
| oxfmt | `npx oxfmt --check` 三个改动文件 | RC=0；`All matched files use the correct format` | 通过 |
| 切分残留 | `grep -rn 'splitStatusClause\|CLAUSE_SEPARATORS\|StatusClause' packages/dsh-figma-mcp/src` | 各 0 行（grep_rc=1）；连 `cut <= 0` 也 0 | 已删净 |
| 结果行旧类 | `grep -rn 'testResultOk\|testResultFail' packages/dsh-figma-mcp/src` | 0（tsx / css 两侧都 0）；仅旧构建物 `lib/client.js` 命中（见 F1） | 源码已删净 |
| 键集 | 自写脚本抽 `KEY` / `zh` / `en` 的键名列表 | `zh_keys=33 en_keys=33 equal=true`；`status_key_names=18`；18 枚状态键在卡内全部命中；`src` 除 i18n 外未引用 2 枚：`title` / `description`（迁移前既有形态） | 相等；新增 13 枚无未使用 |
| 键值唯一性 | 同上脚本 + 值重复扫描 | `key_values=33 unique=33`；`zh_dup_values=0`、`en_dup_values=0` | 无同值键 |
| 徽章分隔符 | 扫两语言全部 9 枚徽章键取值 | zh 9/9、en 9/9 均不含「：」「，」「（」「:」「,」「(」 | 0 |
| 渲染复现 | 自写一次性 spec（9 分支 × zh/en，跑完即删） | 18/18 通过：`data-status-row` / `data-status-dot` / `data-status-badge` 三处 tier 与码表一致；徽章文本逐字等于徽章键值、说明句逐字等于说明键值；徽章非空且容器内含节点 | 复现回执，读数见 `review-T35-once-spec.log` 的 18 行 `[T35]` |
| 新增行扫描 | `git diff` 只看 `+` 行 | 本票三文件：`as` 1（`tsx:192` 注释里引述既有 `` `as BridgeStatusSnapshot` ``，非新增强转）、`any` 0、`@ts-expect-error` 0；4.1 两文件：`register.ts` 1 处真强转（边界外，不计本票） | 无新增断言面 |
| 边界 | `git status` / `git log` | HEAD 未动；本票三文件 + 4.1 三文件；tests 0 残留 | 边界内 |

## 六条判定逐条结论

### 1. 分支覆盖是否真的「全部分支」——**成立**

`statusBranchOf`（`tsx:168-173`）+ `bridgeStatusBranchOf`（`tsx:121-160`）的枚举与 9 类票面分支逐一对照：

| 票面分支 | 代码判据 | 徽章/说明键 | 档 | 可达性 |
| --- | --- | --- | --- | --- |
| 快照未就绪 | `settingsStatus !== 'ready'`（`tsx:124`） | `statusSnapshotPending(+Summary)` | 灰 | 生产可达：shared 在 `snapshot.status='loading'` 时仍渲染卡、命名空间不可用走 `DefaultValuesPage` 并置 `status='unavailable'`（`shared/plugin-config-page.tsx:310,359`） |
| 无状态面 | `status === null`（`tsx:127`） | `statusNoSurface(+Summary)` | 灰 | 可达：`card-api` 两处 fail-open 都回 `null` |
| 状态未知 | `default`（`tsx:156-158`） | `statusUnknown(+Summary)` | 灰 | 防御可达：`card-api:71` 盲转闭集外 `state` 即落入；宿主正常链路只发闭集，属「未归类仍落灰」的承接支 |
| 桥可用 | `case 'ready'` | `statusReady(+Summary)` | 绿 | 可达 |
| 插件未连 | `case 'plugin-disconnected'` | `statusPluginDisconnected(+Summary)` | 黄 | 可达 |
| 依赖未安装 | `case 'dependency-missing'` | `statusDependencyMissing(+Summary)` | 红 | 可达 |
| 已停用 | `unmounted` 且 `!status.enabled` | `statusUnmounted(+Summary)` | 灰 | 可达：关配置时 `/status` 用 `readConfig().enabled` 覆盖（`src/routes/status.ts:29`），`stateOf()` 先判 `enabled !== true → unmounted`（`src/behaviors/mount.ts:177`）；路由无条件注册，无「关掉即 404」的死路 |
| **桥未启动** | `unmounted` 且 `status.enabled` | **`statusBridgeNotStarted(+Summary)`** | **红** | 可达：`client === null` / `lastPing === null or !ok` 都落这一支（`mount.ts:179-180`） |
| 测试在飞 | `testing` 首判（`tsx:172`） | `statusTesting(+Summary)` | 灰 | 可达（点测试） |

- **「枚举里有但字典没有」= 0**：9 支 ×2 键 = 18 枚键，与字典状态键数逐一对齐。
- **「字典有但代码不可达」= 0**：18 枚键全部在卡内以 `KEY.*` 引用，且每枚都挂在某分支的对象字面量上；我的渲染 spec 让 9 支各渲染一次，键值全部被读到。
- **「桥未启动」是独立句、与「已停用」区分**：两枚徽章（桥未启动 / 未启用）与两枚说明（「开关已开但桥进程没起来，重新启用本插件…」/「打开上方『启用』开关…」）互不借用；档位也不同（红 vs 灰）；判据取 `/status` 快照的 `enabled`，不是卡内草稿。

### 2. 灰档三套文案的裁决——**可接受（不应合并）**

- 票面把「快照未就绪 / 无状态面 / 状态未知」并列点名，并要求「覆盖全部分支」；三者动作不同（候载+重开 / 重开 / 运行插件），若合并成一对键，`R-2-CL-CFG-22` 的「说明句自身含动作」必然对其中两支失准。
- `R-2-CL-CFG-20` 明确：「同一档允许有多个内部命名……档位按渲染色与语义判，不按内部命名的个数判」，且违规形态是「把内部命名的个数当档位数」——本实现三支都渲染 `TAG_TONE_OF_TIER.gray` / `DOT_STATE_OF_TIER.gray`，没有第二枚徽章、第二个状态点或着色标签复述，用户读到的仍是**同一档**（同色、同 `data-status-*` 值），不是三档。
- 因此不构成「同一档位三套说法让用户读出不同状态却都落灰」的违规：灰档本就是「非判定态」，支内文案差异只承担「下一步动作不同」，不承担档位区分。裁决：**可接受**；合并反而降低可执行性。附带风险见 S3（三枚灰徽章「状态未就绪 / 读数缺失 / 状态未知」仅靠文案区分，建议 5.1 用断言锁住键与分支的对应，防后续错配）。

### 3. 徽章口径——**成立**

- 卡**按键直取**：`<Tag tone={TAG_TONE_OF_TIER[branch.tier]}>{t(branch.badge)}</Tag>`（`tsx:327`）、`<p …>{t(branch.summary)}</p>`（`tsx:330-332`）；无 `splitStatusClause` / `CLAUSE_SEPARATORS` / `cut <= 0` / 空徽章守卫（grep 全 0）。
- 徽章文本**逐字等于**徽章键值、说明句**逐字等于**说明键值：我的一次性 spec 在 zh/en × 9 支上逐条 `toBe` 断言，18/18 通过；字典值里状态键不含占位符，故不存在插值干扰。
- 无卡内拼句：状态段两处取词都是单个 `t(KEY.*)` 表达式，没有 `+` / 模板串把两键相接；对照 `R-2-CL-CFG-21`「字典已分两键则不得再切分、不得互换」——满足。
- `ready` 与 `dependency-missing` 的说明句**自身**含动作：`statusReadySummary` =「Figma 插件在线，直接在会话里让模型读写画布。」/「…ask the model to read or write the canvas…」；`statusDependencyMissingSummary` =「先安装 @figwright/mcp，再重新启用本插件。」/「Install @figwright/mcp first, then re-enable this plugin.」——动作与对象都在字典文本内，非靠别的键拼接。

### 4. 链式清理——**全部成立**

| 过渡产物 | 现状 | 证据 |
| --- | --- | --- |
| `splitStatusClause` / `CLAUSE_SEPARATORS` / `StatusClause` 类型 | 0 命中 | `src` grep 各 0 |
| `cut <= 0` 回落整句 | 0 命中 | `src` grep 0 |
| 空 `data-status-badge` 容器守卫 | 已删；`span[data-status-badge]` 恒含 `Tag` 子节点 | `tsx:326-328`；spec 断言 `childElementCount > 0` 且文本非空 |
| `.testResultOk` / `.testResultFail` | tsx 与 css 两侧都 0；结果行只剩 `.testResult` + `data-test-result` | `tsx:314`；css `.testResult` 共用 `--dsw-alias-label-tertiary`，全文件无 `state-success` / `state-error`（grep rc=1） |
| 结果行中性取色 | 成功/失败同色，只有文案与 `data-test-result` 区分 | css:53-62 |

### 5. 未回退——**五项均未被动**

- **三段结构**：`data-config-section` 恰 3 处且顺序 parameters(253) → verify(293) → status(321)，无段标题；测试按钮行与状态段不同容器，状态段内徽章行与说明句行分两行（`tsx:322-332`）。
- **四档码表只认桥档读数**：`statusBranchOf` 入参只有 `settingsStatus` / `status` / `testing`，探测结果不参与；`probeBranchOf` 0 命中；`runProbe` 结果只进 `setResult`（`tsx:236-237`）。
- **单档取色**：状态点与徽章都读 `branch.tier`（`tsx:324,327`），`TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER` 各仅一处消费。
- **点测试不写盘**：卡内无 `fetch(`、无 `actions.save`；`state.value` 只在 `tsx:264` 读；`actions.*` 只在字段行 `:272,276`。
- **测试后重拉读数**：`runTest` 探测 → 落结果 → `await api.readBridgeStatus()` → 经 `liveRef` 守卫写回（`tsx:230-247`）；`inFlightRef` + 按钮禁用保留（`:201,300`）。

### 6. 红点归属——**全部在 `tests/**`，无一条属于 3.5**

- typecheck 22 条：`figma-mcp-settings-card.spec.tsx` 18（旧 `scope` 注入面 / 折叠卡壳 / 单键整句断言）+ `register.spec.ts` 4（4.1 改注册签名后 `scope` 形参消失）；`src/**` 0。
- test 21 条：18 + 3（`register.spec.ts` 注册签名的 3 条）。与 3.5 基线（00:51，已含 4.1 的 src 改动）**逐条同名**；与更早的 4.1 前基线（`test-figma-32-rework.log`，18 红 / 451 过）相比为真子集，多出的 3 条全部是 4.1 造成。
- 交叉核对：4.1 前 typecheck 为 `index.ts 1 + register.ts 2 + card spec 18 + register spec 1`；4.1 用掉 3 条 src 红、新增 3 条 register spec 红，得当前 `18 + 4`。**3.5 的增量为 0**，未把 4.1 的红算进来。

## FINDINGS

### Important

无。

### Suggestion

- **S1 首帧把「读数在飞」说成「宿主没有返回桥状态」**（`tsx:198-219` 的 `useEffect` + `bridgeStatus` 初值 `null`，落到 `tsx:127` 的 `statusNoSurface`，文案见 `i18n:125-126`（键在 `i18n:64,66`））。首次挂载到 `readBridgeStatus()` 落定之间（路由无超时，慢时更长），徽章会显示「读数缺失 / 宿主没有返回桥状态，重开本卡会重新拉取一次」，而此刻请求并未失败。这是 3.2 起就有的「null 即未知」合并口径，非本票引入、也不违反本票任一条；仅提示：若要打磨，用一个 `settled` 局部位把「首读未落」与「宿主确实没给状态面」分开（或该窗口内改用不指认宿主的灰档文案）。
- **S2 `statusUnknown` 的动作与成因不匹配**（`i18n:128`，键在 `:70`）：「桥返回了无法识别的读数」的下一步给的是「在 Figma 里运行 Figwright 插件」——运行插件不会改变一份无法识别的读数。满足 `CFG-22`（有动作+对象），但动作不对症；可考虑「重开本卡；仍然如此请查看桥日志」。
- **S3 两枚灰徽章近义**（`i18n:125,127`「读数缺失」vs「状态未知」）与 S1 同源：三枚灰徽章只靠文案区分且其中两枚语义接近。按 `CFG-20` 不违规（见判定 2），但建议 5.1 的测试把「分支 → 键」逐支锁死，防止后续把两枚键对调或合并。

### FYI（不判）

- **F1 运行实例产物过期**：`packages/dsh-figma-mcp/lib/` 仍是 12-04 23:04 的构建，`lib/client.js` 还含 `testResultOk`、没有 `statusSnapshotPending` 等新键。本票以一次性 spec 为证据、未声称运行页读数，故不判；若要在 3080 页面上复验，须先 `pnpm -C packages/dsh-figma-mcp build` 再重装重启，否则读到的是旧卡（与本仓既有教训同款）。
- **F2 旧用例仍按单键口径断言**：现存 `tests/.../figma-mcp-settings-card.spec.tsx` 的 5 条「状态区文案」仍断言「整句 = 状态键」，属 5.1 的改写面（tasks.md:147 已列「徽章文本逐字等于徽章键值、说明句逐字等于说明键值」），不计入本票。
- **F3 4.1 的 `register.ts` 真强转** `as FigmaMcpSettingsScope | undefined` 落在 4.1 边界内，本票不计。

## REMEDIATION

N/A（APPROVED）。S1–S3 为可选打磨项，不构成驳回条件；若采纳，只动本票三文件，改后重跑 `typecheck` / `test` 并确认 21/448 不增。

## SUMMARY

3.5 按票面完成「状态句双键化」：9 类分支各一对独立键（新增 13 枚，状态键合计 18 枚，zh/en 各 33 枚且键集相等），卡改为 `t(badge)` / `t(summary)` 直取，`splitStatusClause` 与 `cut <= 0`、空徽章守卫、`.testResultOk/.testResultFail` 在 tsx 与 css 两侧全部删净，结果行改中性取色；「桥未启动」是独立红档句、与灰档「已停用」按 `status.enabled` 分开。评审者自跑：typecheck 22 条全在 `tests/**`（src 0）、test 21 红 / 448 过且失败名与基线逐条同名（多出的 3 条归 4.1）、oxlint/oxfmt 全绿、徽章分隔符 0、键集相等且无新增未使用键；另用一次性 spec 复现 9 分支 × 2 语言 18 条断言全过（徽章/说明逐字等于键值、三处 tier 与码表一致）。灰档三套文案裁定 **可接受**：三者同色同档、无第二套标记，`CFG-20` 允许同档多内部命名，且分开给出才能让 `ready` / `dependency-missing` 之外的灰支也各自带对得上的下一步动作。判 **APPROVED**。
