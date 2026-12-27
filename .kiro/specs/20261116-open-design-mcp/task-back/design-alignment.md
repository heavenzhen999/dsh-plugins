# design-alignment · tasks 4.2 设计稿对齐复核

> 对象：`design/open-design-mcp/` 五屏 ↔ `packages/dsh-open-design-mcp` 设置卡实现。
> 基准：文案以 `src/client/i18n/index.ts` 的 `zh` 字典为真源；结构与按钮以 `tasks.md:165-167`、`design.md:567-598` 的已批准契约为准。
> 结论一律给去路：本票已就地改的写「已改」；改不动的（越界/契约缺口/布局裁决）写 `docs/todo/20261118-open-design-mcp-设计稿对齐.md` 的条目号（1–7），并标 `MANUAL_VERIFY_REQUIRED`。

## 1 复核方法（两侧都用真实渲染）

- **稿侧**：无头 Chrome（`chrome-headless-shell`，CDP）按 1280×900 与 390×844 逐屏截图（`/tmp/od-shots/design-*.png`），并按同样两种宽度跑 `check_design`。
- **实现侧**：`pnpm -C packages/dsh-open-design-mcp build` 通过后，用临时 vite 渲染台把**真实组件**（`OpenDesignMcpSettingsCard`，含真实 CSS module、真实 `card-model` / `parse-preview` / `probe-result`）挂进浏览器，只替身两处外部依赖——宿主 locale（直接给本包 `zh` 表）与 `fetch`（按场景回固定应答）；宿主 `--dsw-alias-*` 取浅色主题近似值。12 个场景（六折叠态 + 展开态 + 结果区三态 + 就地提示两支）在 1280 与 390 各截一次（`/tmp/od-shots/<scene>-<width>.png`）。
- 渲染台属临时产物，复核后已删除（不留在工作区）；重建办法见 §6。

## 2 逐屏逐状态结论

| 屏 · 状态 | 稿 | 实现（真实渲染） | 结论 | 去路 |
| --- | --- | --- | --- | --- |
| `card-collapsed.html` · 已连接 | 「已连接 · 22 个工具」+「已注册 mcp__open-design__* · 端点 …」+ 测试/展开 | 徽标、按钮同；摘要给 `StatusView.command` | 徽标与按钮对齐；**摘要未对齐** | 契约缺口 → todo #3 |
| `card-states.html` · 空态 | 「未配置」+「粘贴 Open Design 的配置后即可在会话里调用它的工具」+ 粘贴配置 | 徽标、摘要同（稿本票已按字典去掉「22 个」）；另有展开 chevron | 文案已对齐；**按钮集未对齐** | 稿缺展开位 → todo #2 |
| `card-states.html` · 已配置·已停用 | 「已停用」+「配置已保存 · … 已从工具列表移除」+ 启用/展开 | 徽标、摘要同；按钮给「测试」+ 展开 | 徽标/摘要对齐；**按钮未对齐** | 稿与 tasks 3.4「折叠态不写配置」冲突 → todo #1 |
| `card-states.html` · 配置无法解析 | 「配置无法解析」+「缺 servers.open-design 条目 · 展开配置区去改」+ 展开开关 | 同（`unparsed` + `missing-entry`） | **对齐** | — |
| `card-states.html` · 连接中 | 「连接中…」+「正在建立连接 · 端点 …」+ 取消 | 徽标同；摘要给 `command`；只有展开开关 | 徽标对齐；**摘要 + 按钮未对齐** | todo #2（取消与 chevron）、#3（端点） |
| `card-states.html` · 已连接 | 同 `card-collapsed.html` | 同 | 同第一行 | todo #3 |
| `card-states.html` · 连接失败 | 「连接失败」+「{reason} · 先启动 Open Design，再点「测试」重试」+ 测试/展开 | 同（`failed`） | **对齐** | — |
| `card-expanded.html` · 展开态 | 配置 JSON/提示/自动填充/七项预览/保存并注册/测试连接/启用/清除 | 同；预览七项逐行同序（命令·参数·环境变量键名·脚本·数据目录·端点·被忽略的条目） | **对齐**；就地提示位是稿原本缺、本票补的（见 §3） | 补位本身 → todo #7（`MANUAL_VERIFY_REQUIRED`） |
| `card-testing.html` · 测试进行中 | 标题「测试进行中…」+ 等待说明 + `role="status" aria-live="polite"`；头「测试」禁用、面板「测试中…」禁用 | 同（本票补 `aria-live`）；实现 busy 时保存/自动填充/开关/清除亦禁用 | 文案与语义**对齐**；禁用范围比稿宽，且稿缺启用开关与清除配置 | 稿内部不一致 → todo #4 |
| `card-testing.html` · 测试成功 | ✓ 图标 +「连接成功 · 22 个工具 · 1.2 s」+ 5 chips +「其余 17 个」+ 端点行 + `role="status"` | 同（本票补 `role` 与 ✓ 图标） | **对齐** | — |
| `card-testing.html` · 测试失败 | ! 图标 +「测试失败 · 启动阶段（spawn）」+ message + `role="status"` + 「本次用到的端点」灰行（**本票已删该行**） | 同，但**无**「本次用到的端点」灰行 | 除端点灰行外**对齐** | 本票选 ①：删稿该行 + 删死键（见 §4） |
| `card-mobile.html` · 窄屏展开态 | 徽标「已连接 · 22 个工具」（本票按字典改）+「22 个工具 · mcp__open-design__*」+ 短提示 `hintPasteShort` + 就地提示位（本票补，在「自动填充 / 保存并注册」行之后）+ 三段行序；**无解析预览七项、无清除配置** | 徽标同；摘要给 `command`；提示用长版 `hintPaste`；提示位在保存行**之前**（位置与稿不同，见 #7）；七项预览与清除配置照常渲染（无宽度分支）；行序为单列自然换行 | 徽标对齐；**以下五项未对齐**：①摘要（#3）②提示文案（#6）③缺七项预览/清除配置（#5）④行序（#5）⑤提示位位置（#7） | todo #3、#5、#6、#7 |

## 3 本票就地改掉的两类（双向对齐）

**实现偏离稿 → 改实现**（`probe-result.tsx` + `probe-result.spec.tsx`）：
- 结果区三支都补 `role="status"`（稿 `card-testing.html:50,80,121` 三支都有），进行中另补 `aria-live="polite"`；
- 成功/失败标题前补稿上的状态图标（✓ / !）；
- 同步收窄 `probe-result.spec.tsx` 的 `summaryText()`：改为按 `PROBE_RESULT_TESTID` 排除结果区，不再靠 `getAllByRole('status')[0]` 的 DOM 顺序。

**稿偏离字典 → 改稿**（`design/open-design-mcp/`）：
- `card-states.html` 空态一行说明去掉「22 个」（对齐 `statusIdleHint`）；
- `card-mobile.html` 两处徽标补「· 22 个工具」（对齐 `statusConnected`）；
- `card-expanded.html` / `card-mobile.html` 补**就地提示位**：**稿原本没有展开态错误提示位**（`card-expanded.html` 原 `.card-panel` 里没有 `role="alert"` 或任何错误文案位），3.5 在实现里加的 8 句提示（`parseError*` 四类、`detectFailed*` 四支）在稿上无处可放；`design.md:578` 又明确要求「失败时就地展示字段级错误」，即稿漏画了契约要求的元素。本票按实现位置补一行 `role="alert"`：
  - PC 屏（`card-expanded.html:88`）立于 `.kv` 键值块**之后**、保存行之前；
  - 手机屏（`card-mobile.html:90`）立于「自动填充 / 保存并注册」那一行**之后**（该屏把两枚按钮并在一行，故提示落在保存按钮之后）；而实现在 390 宽下仍是在保存行**之前**，两侧位置不同，这点随本条一并登记为 #7。
  - `components.css:291-297` 新增 `.notice` 样式；PC 屏画字段级校验 `parseErrorInvalidField`，手机屏画自动填充失败 `detectFailedEndpointMissing`。
  这条改稿动了稿的结构与样式（新元素 + 新 CSS 类），越出「只改文案」的授权，故按 `tasks.md:206` 标 `MANUAL_VERIFY_REQUIRED` 并登记 **todo #7**，由控制器裁决（控制器已裁定保留改稿并补本条 todo）。
- `card-testing.html` 失败态删去「本次用到的端点」灰行（见 §4）。

## 4 「失败态端点灰行」的裁决与理由（选 ①）

- 事实：稿 `card-testing.html` 失败态有灰行「本次用到的端点 …」，字典也有 `testEndpointFailed`；但 `shared/server.ts` 的 `ProbeOutcome` 失败支只有 `{ ok:false, stage, timedOut, message }`，**没有** `endpoint`，实现无从取数（3.7 因此未渲染，该键成死键）。
- 选择 **①：删稿该行 + 同批删死键**（`KEY.testEndpointFailed` 与 `zh` / `en` 取值、`locales.spec.ts` 的分支清单）。
- 理由：① 该信息在现有契约下不可得，保留就是永久错位，与本票「未对齐项均有去路」的目标相反；② 需求 4.4 只要求**成功时**显示端点，失败原因的终点已由 `message` 摘要承担，成功支的端点行（`testEndpointSuccess`）保持不动；③ 不擅自给 `ProbeOutcome` 加字段（`src/shared/*` 契约禁改，越界）；④ 将来若契约补上 `endpoint`，按同一形态加回即可（见 todo #3 的关联建议）。

## 5 未对齐项的汇总去路（全部登记在 `docs/todo/20261118-open-design-mcp-设计稿对齐.md`）

| 编号 | 事项 | 类型 | 标记 | 回传处置 |
| --- | --- | --- | --- | --- |
| #1 | 折叠态「已停用」按钮：稿「启用」/ 实现「测试」 | 稿与 tasks 3.4「折叠态不写配置」冲突 | `MANUAL_VERIFY_REQUIRED` | 建议改稿（换「测试」） |
| #2 | 折叠态「空态」与「连接中」的按钮集：两屏缺展开 chevron、连接中的「取消」无能力支撑 | 稿缺展开位 + 无中止能力 | `MANUAL_VERIFY_REQUIRED` | 建议改稿（补 chevron、删「取消」） |
| #3 | 连接中/已连接摘要的端点：`StatusView` 无 `endpoint` | 契约缺口 | `MANUAL_VERIFY_REQUIRED` | 建议另开契约票 |
| #4 | `card-testing.html` 三屏操作行与 `card-expanded.html` 不一致（缺启用开关、缺清除配置、pending 屏保存未画禁用） | 稿内部不一致 | `MANUAL_VERIFY_REQUIRED` | 建议统一稿 |
| #5 | `card-mobile.html` 窄屏结构：行序、缺解析预览七项、缺「清除配置」 | 布局（稿与实现的分歧） | `MANUAL_VERIFY_REQUIRED` | 建议按实现改稿（或另开窄屏布局票） |
| #6 | `card-mobile.html` 粘贴提示用 `hintPasteShort`、实现用 `hintPaste` | 稿/实现文案取键不一致 | `MANUAL_VERIFY_REQUIRED` | 建议改稿对齐（或另开窄屏文案票） |
| #7 | 本票新增的展开态就地提示位 `.notice`（新元素 + 新 CSS 类） | 稿结构被本票改动 | `MANUAL_VERIFY_REQUIRED` | 控制器已裁定保留；建议改稿票把八支文案的对应关系写进稿 |

本票**不新增改稿票**，以上七条交控制器裁决。

## 6 登记但不改实现

- `src/client/components/settings/card-model.ts:194-197` 的 `transportFailure` 把**网络层异常**硬映射成 `stage:'connect'`，于是结果区标题会显示「启动阶段（spawn）」——与真实阶段无关，属后续改进（应在契约层区分传输失败，或让结果区对传输失败取另一种标题）。本票不改实现。
- 字典里其余无人消费的键，均随 §5 的去路一起接上或删除：`statusConnectingHint`、`statusConnectedHint`、`statusConnectedSummary`（#3 与窄屏）、`buttonCancel`（#2）、`hintPasteShort`（**#6**，已从行序条目里摘出、单列）。
- `errorNoConfig` / `errorUnparsed` 供路由错误信封取词（3.7 注明由后续票处理），不属设计稿对齐面。
- 渲染台重建办法（下次复核用）：在 `packages/dsh-open-design-mcp/` 下建临时 `.render/`，放 `index.html`（`<div id="root">` + `<script type="module" src="/main.tsx">`）与 `main.tsx`（`createRoot` 挂 `OpenDesignMcpSettingsCard`，`t` 取本包 `zh`，`window.fetch` 按 `OPEN_DESIGN_MCP_ROUTES` 回 `StatusView` / `DetectOutcome` / `ProbeOutcome`，按 `?scene=` 决定状态与自动点击），以 `node_modules/.bin/vite --config` 起服务后用 CDP `Page.captureScreenshot` 截；用完删除该目录。

## 7 验证读数

| 项 | 命令 | 结果 |
| --- | --- | --- |
| 稿五屏（390×844 / 1280×800） | `check_design` | 五屏 × 两宽 **零问题**（「修好 0 个，新出 0 个」） |
| 单包测试 | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | RC=0，20 文件 / 224 用例全过（含本票新增 2 条结果区语义/图标断言） |
| 类型 | `pnpm -C packages/dsh-open-design-mcp typecheck` | RC=0 |
| 构建 | `pnpm -C packages/dsh-open-design-mcp build` | RC=0 |
| 仓检 | `pnpm check:repo` | RC=0（扫描 18 段 / 10 包） |
| 标准门 | `pnpm check:standards` | RC=0（19 个族登记） |
| 格式 | `node_modules/.bin/oxfmt --check packages` | RC=0，603 文件全过 |
| RED 证据 | `impl-4.2-red.log` | 新增两用例先红（`aria-live` 为 null、成功标题前无 `svg`） |

日志：`task-back/logs/impl-4.2-{red,test,typecheck,build,check-repo,oxfmt,oxfmt-check}.log`。
