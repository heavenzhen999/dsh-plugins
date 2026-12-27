---
STATUS: APPROVED
TASK: T51
RC: test 0（19 files / 475 passed；基线 21 failed・448 passed・469）/ typecheck 0（基线 22 条）/ oxlint 0 / oxfmt 0 / 旧子槽名 0 / 旧契约符号 0 / skip・todo・only 0 / 新增行 as・any・@ts-expect-error 0・0・0 / check:repo 1（31 处，本票四文件 0 处）/ 边界：本票 4 改全在 tests/**，src/** 6 项 M/D 一行未动
EVIDENCE: task-back/logs/review-T51-{test,typecheck,oxlint,oxfmt,greps,skip,boundary,card-diff,check-repo}.log（logs/ 不入库，读数已抄进本文件正文）
---

## 机械读数（评审者自跑，2026-12-05 10:30–10:38，不采信回执）

| 项 | 命令 | 读数 | 对回执 |
| --- | --- | --- | --- |
| test | `pnpm -C packages/dsh-figma-mcp test` | **RC=0**；`Test Files 19 passed (19)`、`Tests 475 passed (475)`；0 条 Warning / stderr / not-wrapped-in-act | 与回执逐字相同 |
| 分文件 | 同上日志 | 卡 spec 22 / register 4 / locales 6 / fields 12，其余 15 文件不变 | 相同 |
| typecheck | `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=0**，0 条错误 | 相同 |
| oxlint | `npx oxlint --deny-warnings packages/dsh-figma-mcp` | **RC=0**；`Found 0 warnings and 0 errors`（55 files / 119 rules） | 相同 |
| oxfmt | `npx oxfmt --check packages/dsh-figma-mcp/tests` | **RC=0**；`All matched files use the correct format`（22 files） | 相同 |
| 旧子槽名 | `grep -rn 'heaven\.plugins\.settings\.item' packages/dsh-figma-mcp/tests` | **0（RC=1）** | 相同 |
| 旧契约符号 | 同 grep（`PLUGINS_SETTINGS_CARD_ORDER` / `FigmaMcpSettingsScope` / `setCalls` / `registerPluginsSettingsCard` / `PLUGINS_SETTINGS_TAB` / `PluginsSettingsTab` / `slot-contract` / `HEAVEN_PLUGINS_TAB`） | **0（RC=1）**；`scope=` 亦 0 | 相同 |
| skip / todo / only | 严格式 `\.(skip\|todo\|only)\(\|\bxit\b\|\bxdescribe\b\|\bxtest\b` | **0**（松式 18 处命中全是 `exit` / `emitExit` / `exitCode` / `emitExit` 的子串，集中在 bridge-client 13 + tool-registry 2 + mount/probe/tools-index 各 1，与用例跳过无关） | 相同（回执末列 0） |
| 新增行类型逃逸 | `git diff -U0 -- …/tests \| grep '^+'` = 1039 行 | `as` **0**、`any` **0**、`@ts-` **0**（非空断言 `!` 4 处，属既有写法） | 相同 |
| check:repo | `pnpm check:repo` | **RC=1，31 处** = `R-1-CM-DOC-6` 5 + `R-2-CM-SHARE-1` 2 + `R-2-CM-SHARE-4` 24；`packages/dsh-figma-mcp/tests` 命中 **0**；本包 `src/**` 4 行（3×DOC-6 @ `figma-mcp-settings-card.tsx:114/151/228`、1×SHARE-1 @ `:192`，全是 3.x 既存） | 处数相同；**归因不同**，见 Suggestion-4 |
| 边界 | `git status --porcelain packages/dsh-figma-mcp` / `git log --oneline -1` | 10 项 = 本票 4（全 `tests/**`）+ 既存 6（`D slot-contract.ts`、`M i18n/index.ts`、`M index.ts`、`M card.tsx`、`M module.css`、`M register.ts`）；HEAD 仍 `75241d6d`，无 staged、无 commit | 相同 |
| src 未动（mtime 佐证） | `stat -f '%Sm'` | src 5 文件 `00:43:57`–`00:59:03`（含 `i18n/index.ts 00:59:03`、`card.tsx 00:54:26`、`register.ts 00:45:31`），`slot-contract.ts` 已不存在；tests 4 文件 `10:19:45`–`10:27:34` | 成立：本票落盘窗口内 `src/**` 零写入 |
| 规模 | `git diff --stat -- …/tests` | 4 文件 +1035 / −428（卡 820、register 281、stub 300、locales 62） | 相同 |

基线取自 `logs/review-T41-test.log`（`21 failed | 448 passed (469)`，2 failed files）与 `logs/review-T41-typecheck.log`（22 条）。该基线在 `review-T41.md` 里已逐条判归本票，本次复核不重复其归属论证。

## 一、21 红 → 处置对照（逐条，`-`/`+` 行逐类核过）

18 条卡红 + 3 条 register 红，处置分四类：**D** 随迁移失效允许删 / **R** 按新契约重写（断言点仍在）/ **K** 原样保留 / **N** 新增。无一条是「放宽断言换绿」。

| # | 旧用例（基线红） | 处置 | 断言点去向 / 复核结论 |
| --- | --- | --- | --- |
| 1 | `scope 缺席：不渲染任何节点（fail-open）` | D | 卡已无早退（`figma-mcp-settings-card.tsx:183` 直接解构 `{state,actions,t,api}`），不可用态由共享包装页投影到 `state`。旧契约随 3.1 作废 |
| 2 | `默认折叠：卡头可见、卡体不可见` | D | 折叠 / 卡头归宿主 `PluginConfigPage`；卡内无 `DisclosureRow` / `header` 渲染。新侧的替代覆盖在 `:309` 的「无段标题」与 `:315` 的零 heading |
| 3 | `展开后：恰 1 个 SettingRow + 开关 + 指引段 + 状态行` | R | 拆成三条且更强：`:313`（`data-config-section` 逐位 `parameters→verify→status`）、`:325-328`（标签/复位/行三处计数 + 逐行恰一枚复位）、`:424-426`（唯一链接 + 逐字 href） |
| 4 | `实时写入：拨动开关即发一条 set，卡内无 Save / 放弃按钮` | R | 实时写入作废 → `:349-354`（`edit` 恰 1 次且实参 `('enabled', true)`、`reset`/`save` 0 次、`value` 前后相等）。**「卡内无 Save / 放弃」这一负断言未保留**，见 Suggestion-5（4.3 不属本票 `_Requirements`） |
| 5 | `零交互零写入` | R | 并入 `:349-354`，判据不变（`save` 0 次） |
| 6 | `快照推入与当前相同的值 → 仍零写入` | D | 同值抑制归宿主 `SettingsFormModel.plan()`；卡已无写入通道，「卡内同值写」这一被否证的对象不存在 |
| 7 | `写入被接受 → 行内「已更新」` | D | 行内写入反馈归宿主表单 / 共享字段行；新侧保留负断言 `:391`（全文无「已更新」） |
| 8 | `写入被拒绝 → 行内「更新失败」` | D | 同上；`figma-mcp-settings-card.tsx` 全文无 alert 分支 |
| 9 | `仅改 value 不动状态行文案` | R | 换成更强的「状态只认 `state.status` + 读数」：`:485`（快照非 ready）、`:499`（读数 null），且四档逐档锁死 |
| 10 | `status 离开 ready → 壳换成加载占位` | R | 卡不再卸载，改为灰档「状态未就绪」`：485`；卸载/占位归共享包装页 |
| 11 | `不带请求体 POST，成功结果显示文件数与耗时` | K | `:603-616`，断言逐条不变（`method === 'POST'`、`body === {}`、成功文案插值），只把卡内 `fetch` 改为注入 `createFigmaMcpCardApi()` |
| 12 | `失败信封回落 fail 文案` | K | `:619-630`，`{code}`/`{reason}` 插值不变 |
| 13 | `网络层失败 → 与错误信封同形` | K | `:633-648`，`unknown` + 异常文本不变 |
| 14-18 | `已连接 / 未启用 / 依赖未安装 / 桥已起未连接 / 状态拉取失败` 五条 | R | 五条并成「四档 + 两灰 + 两红」八支：`:459-460` 循环（四档 × zh/en，三处档位读数 + `DOT_STATE_OF_TIER` / `TAG_TONE_OF_TIER` + 双键逐字）、`:485`/`:499` 两灰、`:508` 两红可分辨。`状态拉取失败 → status.unknown` 的语义已由 3.5 改为「读数 null → 读数缺失」(`:499`)，旧映射作废 |
| 19 | `id = figma-mcp，order = 80，locale = ENTRY_ID` | R（反转） | `register.spec.ts:179-192`：`Object.keys(meta).sort()` 恰 `['key','locale','name']`、整体 `toEqual` 三键、五个缺失键逐个 `hasOwn === false` |
| 20 | `scope 缺席时不注册、不抛（fail-open）` | R（反转） | `:197-209`：`not.toThrow()` + 恰一条 inject + 恰一条注册项 |
| 21 | `并存校验：聚合子槽恰一条、按包配置槽零注册` | R（反转） | `:221-230`：不 contain 旧槽、无旧槽条目、`slots.spec` 零调用（旧路径的席位协商探测也未发生） |

净 +6 = 卡 18→22（+4：三段结构、无覆盖徽章、未点测试无结果、在飞态）、register 3→4（+1 注销 disposer）、locales 5→6（+1 双键成对）。469+4+1+1=475，与实测一致。

**「靠修替身还是靠放宽断言」的结论**：靠的是①补替身（`SettingsFormModel` 让注册链能装配、`Button`/`Tag`/`StateDot` 让卡能渲染）＋②按 3.1/3.2/3.5/4.1 的新契约重写驱动面（`{t,scope}` → `{state,actions,t,api}`）。逐类核 `-`/`+`：**没有** `toBeTruthy` 替具体值、**没有**严格相等改包含、**没有**删掉关键 `expect` 后无替代；档位与文案反而从「单键 key 文本」升级为「三处档位 + 双键逐字 + zh/en」。唯一一处真削弱是**真实取数面的 status 路径断言全部消失**（Important-1，票面已限 3 小时、不要求本票补用例）。

## 二、卡测试是否真守行为（12 项逐条）

| 票面要件 | 断言位置 | 结论 |
| --- | --- | --- |
| 三段齐全且无段标题 | `:313` 逐位三值；`:315` `h1-h6`/`[role=heading]` 0；`:317` 每段首元素非标题 | 守 |
| 测试行与状态行分容器 | `:411` verify 段恰 1 `button`、`:412` verify 段无 `[data-status-row]`、`:413` status 段 0 button、`:414-415` status 段恰 1 行且全文恰 1 行 | 守（不同 `<section>`，且行容器归属互斥） |
| 编辑只调 `actions.edit` | `:349-352` edit 恰 1 次 + 实参 `('enabled', true)`、reset/save 0 次；`:354` `value` 前后逐字段相等 | 守。卡无第二条写通道，故「只调 edit」即「不写盘」的完整证明 |
| 复位只调 `actions.reset` | `:372-374` reset 实参 `'enabled'`、edit/save 0 次；`:366` 偏离态可点；`:379` 默认态禁用 | 守（5.2 + 5.4：按钮常驻、启用态随偏离变） |
| 标签数 = 复位数 | `:325-328` 标签 / 复位 / 行三处计数均 = `EDITABLE_FIELDS.length`（从字段表推导，不在用例内抄清单），且逐行恰 1 枚复位；`:331-333` 开关可访问名逐位 = 字段表 `labelKey` 取词 | 守（唯一项，计数意义有限，但推导源正确） |
| 无覆盖徽章与空徽章节点 | `:387-390` 字段行内 `[data-tone]` 0、`[data-tone]:empty` 0；`:391-393` 全文无「已覆盖 / 已更新」 | 断言在，但**结构性恒真**（见 Suggestion-2）；`8.1` 已就 5.2 记过同一证明力边界，须扩到 5.1 |
| 四档徽章与状态点同档 | `:466-470` 循环内 `data-status-row` / `data-status-dot` / `data-status-badge` 三处 = 该档，状态点 `data-state` = `DOT_STATE_OF_TIER[tier]`、徽章 `[data-tone]` = `TAG_TONE_OF_TIER[tier]`（不写第二套码表） | 守（四档全走同一循环，第五档不在 BRANCHES 即不入色） |
| 徽章/说明句逐字等于各自键值（zh / en 各一次） | `:461` `LANGUAGES` 双语言；`:472` `badgeText === dict[branch.badgeKey]`；`:473` `summaryText === dict[branch.summaryKey]`；`:474` 徽章非空；`:476` 无分隔符；`:478` 徽章恰 1 个子元素（防空容器） | 守。`t` 用真实字典查表（`:52-57`），逐字断言打在词条上，不是「渲染了键」 |
| 点测试后状态段取重拉读数（探测结果不回填） | `:550` `status` 调用 2 次 / `:551` `probe` 1 次；`:556-558` 状态段 = 第二次读数（黄 `plugin-disconnected`）+ 双键逐字；`:553` 结果行 = 探测成功文案 | 守。首读绿、次读黄：既不给「不回填」留空子，也不给「不重拉」留空子 |
| `dependency-missing` 与 `unmounted`+已启用两支红可分辨 | `:527-528` 两支均红；`:529-532` 各自徽章/说明句等于自己的键值；`:533-534` 互不相等 | 守（两支各渲染一次，文案互不借用） |
| 测试行按钮在飞禁用 + 同轮不重发 | `:589-591` 灰档「测试中」双键；`:593` 按钮禁用；`:595-598` 连点后 `probe` 仍 1 | 守（补充项，票面未点名但覆盖 8.6 的「连接中」灰支） |
| 未点测试前无结果节点 | `:399` `[data-test-result]` null；`:400-401` 提示行存在 | 守（8.2 后半） |

**有没有「mock 调用次数替代真实渲染结果」的空转断言**：没有。调用次数只出现在两处必要位置——`:349-352`（卡与宿主的动作契约，卡是纯函数，`edit` 调用即唯一可观察面）与 `:550-551`/`:598`（均同时配了渲染态断言：黄档双键、按钮 disabled）。注册面断言读的是 fake `slots.register` 收到的**真实注册项 meta**（共享注册器产出），不是次数。

## 三、注册断言四项与负例

- **按包槽恰一条**：`register.spec.ts:174` `injected.map(slot)` 恰 `[PLUGINS_BUNDLE_CONFIG_SLOT]`（多注入即红）；`:175-176` 触发 factory 后 `entries` 恰 1。
- **key = 包名**：`:180-184` 整体 `toEqual` 用的 `PACKAGE_LITERAL`（`:32` 为手写字面量，不是常量引用），`:186-187` 再锁两处常量 = 该字面量 → 常量漂移或注册点改写都会红。
- **locale = 命名空间**：`:183` `locale: NAMESPACE_LITERAL`（`:35` 手写 `heavenzhen999-dsh-figma-mcp`），`:188` `NS === NAMESPACE_LITERAL`。locale 与 key 不同名这一点被这两个不同字面量同时钉住。
- **无 `id` / `order` / `tab`**：`:179` 键集恰 `['key','locale','name']`（这是硬约束，任何新增键都红）；`:190-192` 对 `id`/`order`/`priority`/`tab`/`tabKey` 逐个 `hasOwn === false`（与键集断言重复，属有意冗余）。
- **缺 `configForms` 仍注册**：`:197-208`（`makeCtx()` 不带 `configForms`）`not.toThrow()` + 恰一条 inject + 恰一条注册项 + 三键 `toMatchObject`。fake ctx 是真 cordis `Context` 实例（`:134`），不是手写对象，故类型面无强转（`:18` 的 `Context` 值 import 合法）。
- **并存负例**：`:226` 注入面不含旧子槽、`:227` 落地项无旧槽名、`:229` `slots.spec`（旧席位协商入口）零调用 —— 三条合起来才能防「旧路径仍被探一次」，此处三项齐全。
- **注销回调**：`:216-218` 注销前 0、`dispose()` 后恰 1，且断言的是 **inject 返回的 disposer**（`:144-146` 的计数点），不是泛泛的「返回了函数」。`dispose` 的另两支副作用（去重表清理、`model.dispose()`）在 fake 面上不可观察，未断言；不影响本票判据（`review-T41.md` 的 Important 已记共享去重分支缺陷，与本票无关）。
- 缺口（不构成本票问题）：同 ctx 重复注册的幂等（去重分支）未覆盖——属共享包缺陷面，`review-T41.md` 已单独立项。

## 四、替身偏离的裁决

**裁决：可接受（不构成整改项），但回执与替身头注的「语义一致」表述不成立，须改口径。**

1. **泛型 vs 非泛型的取舍**：`dsh-cost-panel` 版是 `SettingsFormModel<T>`，内部靠两处 `as Readonly<Record<string, unknown>>` 把 `value`/`base`/`user` 转回对象层；本包版把 `SettingsFormScopeStub` 的 `base`/`user` 收窄成 `Record<string, unknown>`（`ui-primitives.ts:230-231`），于是模型体内零断言。**这与注册期的真实入参面一致**：共享 `registerBundleConfigPage` 传给模型的正是 `projectConfigScope(raw, fields)`，其元素类型就是 `Record<string, unknown>`（`plugins-config-slot.ts` 的 `get<Record<string, unknown>>` + `projectConfigScope`）。所以非泛型不是「放松」，而是把类型面钉在唯一实际调用形态上，**且不引入任何 `as`**（新增行实测 0）。
2. **漂移风险的真实边界**：替身只在 vitest `resolve.alias` 里生效（`vitest.config.ts` 的 `stubs: ['ui-primitives', …]`），typecheck 走真实 `.d.ts`。因此**任何**替身签名漂移都不会被 typecheck 发现——泛型版并不比非泛型版多一层保护。这条风险对两版同等存在，不构成本票独有代价。
3. **一处真实偏离（回执未披露）**：`dsh-git-worktree` 版在 `field()` 无草稿时返回 `overridden: this.stored(field)`，并专门写了 `stored()` 的「user 层存在该键即覆盖」注释；本包版**删掉了 `stored()`**，无草稿时恒 `overridden: false`（`ui-primitives.ts:309`），而类头注释仍写「语义与 … 同名类逐字同源」（`:214`）、`cost-panel` 版注释里的「与官方一致」也一并继承。所以「照 git-worktree 收敛」只对类型面成立，语义面少一条。见 Suggestion-1（5 行可补）。
4. **本票是否需要它**：不需要。本包卡只读 `state.field(...).text` / `.invalid`（`figma-mcp-settings-card.tsx:259-266`），不读 `overridden`；且共享字段行对布尔（native）分支与 `SettingsValueField` 分支都恒传 `overridden: false`（`settings-field-row.tsx:465`、注释 `:6`）。故当前无任何断言依赖该字段，缺它也不会掩盖本包行为；风险只在「未来有人用这个替身测覆盖徽章」时静默给假。
5. **三枚新宿主组件是否让卡真跑起来**：是，且**对照安装实例核过 DOM 契约**，不是照着自造属性写断言：
   - `Tag`：真机 `lib/index.js:3292-3296` = `span` + `data-tone`（默认 `outline`）+ children；替身 `:141-143` 同形。`data-tone` 被 `:470`、`:388` 依赖，契约真实。
   - `StateDot`：真机 `lib/index.js:3050-3090` 非 ongoing 分支 = `span` + `data-state` + `aria-hidden`，ongoing = `svg` + `data-state`；替身 `:164-203` 同形（`data-state` 被 `:469` 依赖）。
   - `Button`：真机是 `ButtonHTMLAttributes` 继受 + `...rest`；替身 `:113-131` 同形，`variant`/`size` 只落 class 不落 DOM（卡显式传 `type="button"`，故不受影响）。
   - 结论：`Tag is not a function` 一类红是真消失，不是被绕开（卡渲染路径确实走到了 `Tag`/`StateDot`，`:478` 断言徽章恰 1 个子元素即证明 Tag 真渲染出来了）。

## 五、`card-api` 票面限定「不新增用例」

- **遵守**：卡 spec 的第四段恰好三条真实取数面用例（`:603` 空体 POST、`:619` 错误信封、`:633` 网络层抛错），与基线同名、同断言、同覆盖面，只把「卡内 `fetch`」换成「注入 `createFigmaMcpCardApi()`」。没有第四条，也没把 `card-api` 另开 spec（包内 `tests/` 无 `card-api*` 文件）。
- **剩余未覆盖面**（逐项判是否被这三条间接覆盖）：
  | `card-api` 行为 | 是否被三条真实用例断言 | 说明 |
  | --- | --- | --- |
  | `runProbe` 空体 POST + 成功插值 | ✅ 断言 | `:613-616` |
  | `runProbe` 错误信封 → 失败文案 | ✅ 断言 | `:628-630` |
  | `runProbe` 网络层抛错 → `unknown` | ✅ 断言 | `:648` |
  | `runProbe` 应答既无 `ok` 也无 `error` 的窄化兜底 | ❌ | 需构造畸形应答；票面禁新增用例 |
  | `readBridgeStatus` 命中错误信封 → `null` | ❌ | 三条只给 status 路由喂成功体（`:604` 队列首个即 `STATUS_READY`） |
  | `readBridgeStatus` 抛错 → `null` | ⚠️ 只被**执行**未被**断言** | `:633` 的挂载会走 catch→null，但用例只断言探测失败文案，未断言状态段落灰「读数缺失」 |
  | status 请求 URL（`FIGMA_MCP_ROUTES.status`） | ❌ | 全仓测试里 `FIGMA_MCP_ROUTES.status` 只出现在 `routes/`、`tools/`、`protocol.spec`（服务端与常量面），**客户端请求点无断言**；基线原由「五条真实状态用例」中的 `calls.some(url === status)` 覆盖 |
- 结论：三条规定用例覆盖了 `runProbe` 三条失败/成功路径；`readBridgeStatus` 的两条 fail-open 与被请求的 URL **没有**被间接覆盖。回执「只经卡的三条真实取数面用例间接覆盖」对 `runProbe` 成立、对 `readBridgeStatus` 不成立（Important-1）。票面既已限「不新增用例」，本评审不要求补用例，但 8.1 必须把它记成未覆盖项而不是「已间接覆盖」。

## 六、红点与边界

- **`src/**` 一行未动**：6 项 M/D 的 mtime 全部落在 `00:43:57`–`00:59:03`（`index.ts 00:43:57`、`register.ts 00:45:31`、`card.tsx 00:54:26`、`module.css 00:54:33`、`i18n/index.ts 00:59:03`），与本票落盘窗口（`10:19:45`–`10:27:34`）无交集；`slot-contract.ts` 已不存在（`D`）。与 `impl-T31/T32/T35/T41.md` 的落盘时刻（`23:48` / `00:47` / `01:00` / `00:48`）对得上。`git diff --stat -- src` 的 6 项与 `review-T41.md` 判定的 3.1/3.2/3.5/4.1 产物一一对应，本票新增改动为 0。
- **无残留标记**：4 个改动文件 `TBD|TODO|FIXME|HACK|XXX` 0；无硬编码密钥（唯一 `token` 命中是 `:614` 的注释引述「没有 token / proxy 可传」）。
- **`check:repo` 31 处**（10:36 实读）：逐组 = `R-1-CM-DOC-6` 5（figma `card.tsx:114/151/228` + open-in-editor `fields.ts:5/9`）、`R-2-CM-SHARE-1` 2（figma `card.tsx:192` ↔ open-in-editor `card.tsx:111`）、`R-2-CM-SHARE-4` 24（全在 `packages/dsh-plugin-shared/README.md` 的使用方登记行）。**本票四文件 0 处**（`grep -c 'dsh-figma-mcp/tests'` = 0），与回执一致；该 README 按票面与控制器裁决归 7.1，本评审不要求本票修。
- HEAD 仍 `75241d6d`，无 commit / 无 staged；`test` 与 `typecheck` 的读数在同一提交状态下取得，满足「新鲜」判据（figma 包 4 个测试文件 mtime `10:19:45`–`10:27:34` 早于我 `10:30:43` 的跑测）。

## FINDINGS

- **Important-1｜回执对 `card-api` 覆盖面的陈述不成立；`readBridgeStatus` 的 fail-open 与 status 请求 URL 在本包已无任何断言（承接 8.1，不要求本票补用例）**。证据：`figma-mcp-settings-card.spec.tsx:604` 的 `queueFetch` 首个应答是成功体，故 `:603` 从不经过「status 错误信封」；`:633` 的抛错被 `readBridgeStatus` 的 catch 吞成 `null` 但用例只断言探测文案（`:648`）；全仓 `FIGMA_MCP_ROUTES.status` 的测试命中均在 `routes/`、`tools/`、`protocol`（服务端与常量），客户端调用点 0 命中。基线原由「状态区文案」五条真实用例承担其中两条（`calls.some(url === status)`、`fetch 抛错 → statusUnknown`），本票按票面把它们重写成 api 桩用例（`:459`、`:499`），属票面授权范围（「不新增用例」「已贴 3 小时」），但**回执 `impl-T51.md` 自称「只经卡的三条真实取数面用例间接覆盖」是错的**。风险等级：低（`readBridgeStatus` 仅 6 行；7.2 的宿主实跑会暴露「读数缺失」；`routes/index.spec` 覆盖服务端同名路由），但 8.1 若按回执口径记「已覆盖」就是虚报。须：①回执改一行口径；②`8.1` 的未满足清单加一条「本包 `readBridgeStatus` 的 fail-open 与 status 请求 URL 无断言（票面限不新增用例，承接 card-api 独立 spec 小票）」。
- **Suggestion-1｜`SettingsFormModel` 替身少 git-worktree 版的 `stored()`，「语义一致」头注失实**。证据：`dsh-git-worktree/tests/stubs/ui-primitives.ts` 的 `field()` 无草稿时返回 `overridden: this.stored(field)`（user 层存在该键即为覆盖），本包 `ui-primitives.ts:309` 恒 `overridden: false`，而 `:214` 与 `:270` 的头注仍写「逐字同源」「语义与官方一致」。影响：本包无断言依赖 `overridden`（卡只读 text/invalid），故不影响本票；但未来若有人用该替身测覆盖徽章会静默给假。修法二选一：补 5 行（`stored()` + 无草稿分支）或改头注为「`overridden` 恒假（本包不消费）」。**不阻塞**。
- **Suggestion-2｜「无覆盖徽章 / 空徽章容器」在卡侧结构性恒真，8.1 不得记作卡侧独立证据**。证据：卡对字段行只传 `spec/value/text/invalid/disabled/labels/onEdit/onReset`（`figma-mcp-settings-card.tsx:261-278`），`overridden` 由共享在 `settings-field-row.tsx:465` 恒传 `false`（布尔走 native 分支，连 `SettingsValueField` 都不进）。故 `:387-390` 只能证「本卡没往行里塞自己的 Tag」，不能证「覆盖徽章分支关着」；真护栏在 shared 的 `settings-field-row.spec.tsx`。`tasks.md` 8.1 已就 5.2 写过同一条证明力边界，须**同时扩到 5.1**。
- **Suggestion-3｜8.4 的「测试**失败**」分支只断言了文案，未断言已保存配置不变**。证据：`figma-mcp-settings-card.tsx:230-246` 的 `runTest` 在两条分支上都只写 `testing`/`result`，但用例侧 `:561-577` 用的是成功探测，失败分支（`:633`）只查 `:648` 的文案。补一行（`:633` 内 `expect(value).toEqual(before)` + `save` 零次）即可锁死；不补也行（同一条代码路径、无写通道），故 **Suggestion**。
- **Suggestion-4｜回执把 `check:repo` 29→31 的 +2 归给 5.3，实际由本票触发**。证据：两条新命中是 `SHELL_KEY` / `SHELL_TEXT_ZH` 的使用方清单（登记含 `dsh-figma-mcp`、实际不含）。本包 `src/**` 在 HEAD 时已不 import 这两个名字（`git show HEAD:…/i18n/index.ts` 无 shared 值 import），当时唯一 import 在旧卡 spec（`git show HEAD:…/figma-mcp-settings-card.spec.tsx:26`）；本票删除该 import（新 spec 不再引 shared 的 SHELL 面）后 figma 从消费方集合掉出。故这 2 行是**本票**的副作用（文件仍属 7.1 边界）。7.1 收口时须知道「31 处里 2 处由 5.1 产生」，不要沿用 29。
- **Suggestion-5｜「卡内无 Save / 放弃修改 / 未保存」的负断言随旧用例删除后未回填**。证据：基线 `实时写入…` 内 `expect(container.textContent).not.toContain('保存' / '放弃修改' / '未保存')` 三行被删（`review-T51-card-diff.log`），新卡确实不渲染这三处（`figma-mcp-settings-card.tsx` 全文无「保存」文案），但无断言把守。4.3 不在 5.1 的 `_Requirements` 内（归宿主面 / 7.2），故不阻塞；若要补，最省是在 `:321` 用例里加一行「全文不含保存/放弃」。
- **FYI-1**：任务书给的 `grep -rn '\.skip\|\.todo\|\.only\|xit\|xdescribe'` 会命中 `exit` / `emitExit` / `exitCode` 的子串（18 处，全在 `bridge-client` 等 5 个文件）。严格式 0 命中，`tests/**` 无跳过/仅跑标记。
- **FYI-2**：`statusUnknown`（闭集外读数）分支仍无用例；构造它需要类型强转，与本票「0 新增 `as`」纪律冲突，回执已声明（未解项 2）。该分支落灰档，不影响 8.6 的「不出现第五档」判据。

## REMEDIATION

本票对 `packages/**` **无需整改**，四条承接项：

1. **回执更正（`impl-T51.md`，一行）**：把「`card-api` 只经三条真实取数面用例间接覆盖」改为「`runProbe` 三条路径已覆盖；`readBridgeStatus` 的错误信封→null、抛错→null 与 status 请求 URL 本票无断言（票面限不新增用例）」；同时把 `check:repo` 31 处的 +2 归因改回本票（见 Suggestion-4）。
2. **8.1 未满足清单加一条**：`readBridgeStatus` fail-open / status 路由无断言（承接 card-api 独立 spec 小票），不得按回执口径记「已间接覆盖」。
3. **8.1 证明力边界扩到 5.1**：「无覆盖徽章 / 空徽章容器」在卡侧结构性恒真，真护栏在 `packages/dsh-plugin-shared/.../settings-field-row.spec.tsx`（`tasks.md` 已就 5.2 写过，改成「5.1 / 5.2 同此」即可）。
4. **替身头注（可选，5 分钟）**：补 `stored()` 或把「语义与官方一致」改成「`overridden` 恒假，本包不消费」。

## SUMMARY

判 **APPROVED**：21 红全数由「补替身 + 按新契约重写驱动面」转绿，逐类核 `-`/`+` 无放宽断言，档位与双键覆盖反而更强（四档 × zh/en × 三处同档 + 双键逐字）；注册四项与并存负例、注销 disposer 精确；`src/**` 6 项 M/D 经 mtime 与 `git diff --stat` 证为既存产物，本票一行未动；`as`/`any`/`@ts-ignore` 与 skip 标记均为 0；`check:repo` 31 处里本票四文件 0 处。替身偏离（非泛型收敛、0 `as`）裁决**可接受**，但「语义逐字同源」不实（少了 `stored()`），且回执对 `readBridgeStatus` 覆盖面的陈述必须更正、并进 8.1 未满足清单——这是本票唯一实质缺口，不构成代码整改。
