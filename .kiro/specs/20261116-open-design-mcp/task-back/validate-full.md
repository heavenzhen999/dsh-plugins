RC=0　失败清单：无（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build 九项全 ok）

# 任务 5.1 全量套件与覆盖矩阵（收尾校验票）

- feature：`20261116-open-design-mcp`
- 执行日：2026-11-18
- 工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-f24aa968`
- 边界：**本票只产出本文件**——未改 `tasks.md`、未改任何代码 / 测试 / 文档、未提交、未重跑全量套件。

## 一、全量门禁证据（复用，未重跑）

按本仓口径「同一验证命令在一个 feature 生命周期内只跑一次全量」，直接复用落盘证据：

| 项 | 值 |
| --- | --- |
| 证据文件 | `task-back/logs/validate-full.log`（772 行） |
| 来源 | 提交 `f4cc1fe`（`feat(open-design-mcp): 端到端冒烟与版本下限登记`）时的 pre-commit `pnpm check:all` |
| 判定行 | 第 762–770 行 `ok × 9`；第 772 行 `check:all 通过（9 项）` |
| RC | **0** |
| 失败清单 | **无** |
| 证据新鲜度（当前树） | 代码与测试零改动；本票同批改 `README.md` / `design.md`（`README.md` 在该扫描面内，故补跑必要且已补跑；`design.md` 位于 `.kiro/specs/`，不在任何门禁面内，其正确性由人工核对承担，见 §3.5），已补跑 `fmt:check` / `check:repo` / `check:standards` / 本包 `test` 全 RC=0；`lint` / `typecheck` / `build` / `check:git` 不受 md 影响、未重跑；未重跑 `check:all`——其 9/9 只是 `f4cc1fe` 那次提交的证据，**不对当前树的两步（fmt:check / check:repo）背书** |
| 证据自证 | 日志**第 20 行** `check:git 通过（最近提交「feat(open-design-mcp): 设计稿对齐复核」）`——即父提交 `07e665a`，与该日志是 `f4cc1fe` 的 pre-commit 运行逐字吻合，来源可自证（第 19 行是节头 `=== check:git ===`，不是判定行） |

本包测试步的实际计数（日志第 289–292 行）：`packages/dsh-open-design-mcp test: Test Files 20 passed (20) / Tests 224 passed (224)`。

## 二、需求覆盖矩阵（`requirements.md` 25 条验收标准逐条）

> 条数说明：**「24 条」是派发 prompt 的笔误**——`requirements.md` 与 `tasks.md:226` 的需求 ID 串实为 **25 个**（1.1–1.4 / 2.1–2.5 / 3.1–3.5 / 4.1–4.4 / 5.1–5.4 / 6.1–6.3；需求 1 四条 / 2 五条 / 3 五条 / 4 四条 / 5 四条 / 6 三条），`tasks.md` 与需求文档本身无误。本表按实际 **25 条**逐条列出，下面统计与结论一律按 25 条计。

「实现位」为源码 `文件:行`，「测试位」为 `测试文件:用例名`。行号取当前 HEAD（`f4cc1fe`）。

| 需求 | 实现位（文件:行） | 测试位（测试文件:用例名） | 判定 |
| --- | --- | --- | --- |
| 1.1 | `src/shared/paste.ts:112`（`parsePastedConfig`）；`src/client/components/settings/parse-preview.tsx:52,87`（`previewRows` 渲染七项） | `tests/shared/paste.spec.ts`「取出条目五键，并派生 scriptPath 与 dataDir」（:49）；`tests/client/components/settings/parse-preview.spec.tsx`「解析成功时七项逐项渲染（命令 / 参数 / 环境变量键名 / 脚本 / 数据目录 / 端点 / 被忽略的条目）」（:135） | 满足 |
| 1.2 | `src/shared/paste.ts:27`（`ParseFailure` 四类、`invalid-field` 用点路径字段名）；`src/client/components/settings/open-design-mcp-settings-card.tsx:192–198`（保存前本地解析，`!ok` 即 `return`，零请求） | `tests/shared/paste.spec.ts`「invalid-json」（:78）「missing-servers」（:87）「missing-entry」（:96）「invalid-field：command 缺失或空串」（:114）；`tests/client/components/settings/expanded-config.spec.tsx`「非法 JSON 被本地拦截：零请求、错误就地显示」（:216）「字段级错误就地指明缺哪个字段」（:234） | 满足 |
| 1.3 | `src/shared/paste.ts:39`（成功支带 `ignored`）；`src/client/components/settings/parse-preview.tsx:64`（逐项列出被忽略条目） | `tests/shared/paste.spec.ts`「只取 open-design，其余键列入 ignored」（:155）；`tests/client/components/settings/parse-preview.spec.tsx`「被忽略的条目非空时逐个列出被跳过的服务器名」（:161） | 满足 |
| 1.4 | `src/behaviors/config.ts:34`（`enabled` + `rawConfig` 双 `.volatile()` 字段）；原文即唯一真源、落盘由宿主配置面承担 | `tests/behaviors/config.spec.ts`「根 dict 恰两个字段 enabled 与 rawConfig」（:46）「enabled **必须**带 volatile 标记」（:85）「rawConfig **必须**带 volatile 标记」（:89）；`tests/behaviors/assembly.spec.ts`「新会话（新管理器）装配即按已存配置注册，无需重新粘贴」（:257） | 满足 |
| 2.1 | `src/behaviors/autodetect.ts:321`（`detectServer`：命令 / 脚本 / 数据目录 / 端点四类键） | `tests/behaviors/autodetect.spec.ts`「第一候选为 socket 时给出五键条目 + 派生字段 + 端点」（:118）「派生字段等于其来源键（scriptPath = args[0]、dataDir = env.OD_DATA_DIR）」（:140） | 满足 |
| 2.2 | `src/behaviors/autodetect.ts:280`（`endpoint-not-socket` / `endpoint-missing`，附已尝试候选路径） | `tests/behaviors/autodetect.spec.ts`「候选是普通文件时给出 endpoint-not-socket 并列出两处已尝试路径」（:177）「一侧是文件、另一侧缺失时仍判 endpoint-not-socket」（:187）「两处候选都不存在时给出 endpoint-missing」（:199）；`tests/client/components/settings/expanded-config.spec.tsx`「自动填充失败：就地显示原因（含已尝试路径）」（:182） | 满足 |
| 2.3 | `src/behaviors/autodetect.ts:249`（`candidatePaths`：`$TMPDIR` 与 `/tmp` 两处、归一去重） | `tests/behaviors/autodetect.spec.ts`「两处候选都探过（需求 2.3），且 $TMPDIR 的尾斜杠被归一」（:159）「候选路径按 tmpDirs 顺序给出，归一后重复的只留一条（design.md:233 的 candidatePaths）」（:323）「$TMPDIR 侧缺失时采用 /tmp 侧」（:333） | 满足 |
| 2.4 | `src/behaviors/autodetect.ts:229`（`no-install`）、`:234`（`unreadable-install`，detail 指名缺的字段） | `tests/behaviors/autodetect.spec.ts`「channels 目录本身不存在时判 no-install」（:211）「channels 有、但它下面没有任何 install.json 时同样判 no-install」（:221）「读安装信息失败时不探端点（需求 2.4）」（:231）「JSON 坏掉时判 unreadable-install」（:240）「缺字段（没有 namespace）时判 unreadable-install」（:252）「字段类型不对（launchPath 是数字）时同样判 unreadable-install」（:263） | 满足 |
| 2.5 | `src/client/components/settings/open-design-mcp-settings-card.tsx:184`（自动填充只写 `draft`）、`:201`（只有「保存」才 `commit({ rawConfig, enabled })`） | `tests/client/components/settings/expanded-config.spec.tsx`「自动填充：发 POST /detect 回填草稿，且不写回已保存的配置」（:157）；`tests/routes/index.spec.ts`「推断成功回 200 与 DetectOutcome（结果只进草稿，不自动提交）」（:388） | 满足 |
| 3.1 | `src/behaviors/registration.ts:64`（`mountServer`，五键注册）；`src/shared/server.ts:18`（`SERVER_NAME = 'open-design'`，前缀来源；宿主 `mcp-client/src/tools.ts:92` 拼 `mcp__${serverName}__${rawName}`） | `tests/behaviors/registration.spec.ts`「注册参数恰好是五个注册键：transport / command / args / env / cwd」（:136）；`tests/shared/contracts.spec.ts`「取值为 open-design（条目键、注册名与工具前缀的共同来源）」（:124） | 实现满足、**运行期未验证**（见 §五） |
| 3.2 | `src/behaviors/assembly.ts:84`（`assemblePlugin`：挂 `loader/volatile-update` 重放） | `tests/behaviors/assembly.spec.ts`「改原文后由 loader/volatile-update 驱动重注册：命令换新值、同名仍只一条」（:276）「首次保存（enabled 与 rawConfig 同一次一起写）→ 管理器恰好一条且用新值」（:312） | 满足 |
| 3.3 | `src/behaviors/registration.ts:64`（返回 `dispose`）；`src/behaviors/assembly.ts:84`（写回停用 / 清空即注销） | `tests/behaviors/registration.spec.ts`「成功时回一个可调用的 disposer，调用后管理器里的条目消失」（:169）「dispose 幂等：调两次不抛错」（:228）；`tests/behaviors/assembly.spec.ts`「写入停用后重跑即注销，管理器里不留条目」（:332）；`tests/behaviors/cross-component.spec.ts`「写 enabled=false：disposer 生效、状态回 idle」（:279）「清空原文：同样注销」（:299） | 满足 |
| 3.4 | `src/behaviors/registration.ts:31`（`MountResult` 失败支带 message / `mountServer` 不覆盖既有条目）；`src/behaviors/assembly.ts:84`（失败转 `getMountError`，配置不删） | `tests/behaviors/registration.spec.ts`「同名冲突：管理器抛出的文本原样进 message，且既有条目不被改动」（:183）「管理器缺席：回可读文案、不抛错、不误报成功」（:196）；`tests/behaviors/assembly.spec.ts`「管理器拒绝注册时原因进 getMountError()，状态 failed」（:346）「管理器缺席时同样给可读原因」（:368）；`tests/behaviors/cross-component.spec.ts`「写回配置后注册被拒：配置仍在且可再读」（:244） | 满足 |
| 3.5 | `src/index.ts:102`（`apply` 装配即注册）+ `src/behaviors/assembly.ts:84` | `tests/behaviors/assembly.spec.ts`「新会话（新管理器）装配即按已存配置注册，无需重新粘贴」（:257）「apply 与 assemblePlugin 行为一致：启用且解析成功即注册」（:419）「apply 未给配置时按 schema 默认值（未启用）不注册」（:430） | 满足 |
| 4.1 | `src/behaviors/probe.ts:69`（`runProbe`：工具数 / 工具名 / 端点 / 耗时） | `tests/behaviors/probe.spec.ts`「返回工具数与工具名、所用端点与耗时，并按默认 15000 ms 预算调用上游」（:114）；`tests/routes/index.spec.ts`「探测成功回 200 与完整 ProbeOutcome」（:354）；真实连一次：`task-back/e2e-smoke.md`（toolCount=22、durationMs=517、daemon sock） | 满足 |
| 4.2 | `src/behaviors/probe.ts:69`（失败归一为 `stage` + `timedOut`，不动管理器）；`src/routes/test.ts`（经 `runProbe` 只产结果） | `tests/behaviors/probe.spec.ts`「超时：由 durationMs >= timeoutMs 判定，不并入 stage」（:171）「进程非零退出：stage 为 connect」（:180）「上游抛错：映射到 connect」（:206）「探测不触碰已注册连接：ctx 上的管理器与取值入口在探测期间零调用」（:256）；`tests/routes/index.spec.ts`「探测失败仍回 200，body 里 ok:false 带阶段与超时标记（4.2）」（:370）；`tests/behaviors/cross-component.spec.ts`「已连接时经 /test 触发一次失败探测：条目仍在、未重注册、状态与 toolCount 不变」（:317） | 满足 |
| 4.3 | `src/behaviors/probe.ts:30`（`DEFAULT_PROBE_TIMEOUT_MS = 15_000`）；`src/client/components/settings/card-model.ts:35`（`CardBusy = 'testing'`） | `tests/behaviors/probe.spec.ts`「超时后临时进程在 1 s 内消失：先 abort，且清理标记落定才返回」（:226）；`tests/client/components/settings/card-model.spec.ts`「runTest 期间 busy=testing，结束后 ProbeOutcome 落进 model.probe 并回 idle」（:136）「busy 非 idle 时连点不发第二次测试请求」（:172）；`tests/client/components/settings/probe-result.spec.tsx`「进行中显示状态标题与等待说明」（:164） | 满足 |
| 4.4 | `src/shared/server.ts:75`（成功支 `endpoint`）；`src/behaviors/probe.ts:169–170`（`resolveEndpoint` 取侧车端点、缺省回落命令路径） | `tests/behaviors/probe.spec.ts`「endpoint 缺省时回落到命令路径（4.4 的「连的是哪一份实例」）」（:146）；`tests/client/components/settings/probe-result.spec.tsx`「端点单独一行，取字典的端点标签 + `ProbeOutcome.endpoint` 原值」（:203） | 满足 |
| 5.1 | `src/client/components/settings/register.ts:49`（`registerSettingsCard` 取 shared 席位 order）；`src/client/index.ts:99`（`apply` 注册卡与字典）；`src/client/components/settings/card-model.ts:141`（`badgeOf` 徽标） | `tests/client/components/settings/register.spec.tsx`「order 按短名取自 shared 常量表，id 是短名，locale 是本包 NS」（:78）「注册到座位上的卡是 3.4 的真实卡：回拉状态并渲染折叠态徽标与摘要」（:100）；`tests/client/components/settings/settings-card.spec.tsx`「挂载即按路由常量回拉一次 GET /status」（:96）「connected：徽标带工具数，摘要取 StatusView.command」（:149） | 满足 |
| 5.2 | `src/client/components/settings/card-model.ts:167`（`summaryOf` 的 `idle` 支两形态：无原文提示展开 / 有原文未启用） | `tests/client/components/settings/settings-card.spec.tsx`「idle · 从未配置：徽标未配置，摘要提示展开配置区完成粘贴，可点项是「粘贴配置」」（:104）「空态可点项：点「粘贴配置」直接展开，且不发测试请求」（:228） | 满足 |
| 5.3 | `src/client/components/settings/card-model.ts:185`（`actionsOf`：`failed` 支给 `test`）；`src/client/components/settings/open-design-mcp-settings-card.tsx:268`（折叠态点测试即 `runTest`） | `tests/client/components/settings/settings-card.spec.tsx`「failed：徽标连接失败，摘要带可读原因并给出下一步」（:198）「失败态可点项：点「测试」自动展开并发出测试请求」（:236） | 满足 |
| 5.4 | `src/client/components/settings/card-model.ts:75`（`CardStore` 单一状态源）、`:241` 附近（展开只由 `expanded` 布尔决定） | `tests/client/components/settings/settings-card.spec.tsx`「点收起按钮回到折叠态，空壳不报错且状态仍在」（:274）；`tests/client/components/settings/probe-result.spec.tsx`「测试失败不改写折叠态：徽标与摘要仍是已连接那份快照」（:291）「展开再收起后徽标与摘要不变，结果区随收起隐藏、再展开仍在」（:305） | 满足 |
| 6.1 | `design/open-design-mcp/card-collapsed.html`、`card-expanded.html`（另有 `card-mobile.html`；`<title>` 统一 `open-design-mcp - <屏名>`，`design.md:160`） | 无自动化断言（设计稿属交付产物）；人工核对：五个 html + `tokens.css` + `components.css` 实存 | 满足（人工核对） |
| 6.2 | `design/open-design-mcp/card-states.html`（注册侧六形态）、`card-testing.html`（展开态结果三态） | **无自动化断言**（本条是稿的覆盖面，属产物核对）；人工核对：两屏各自的状态段实存。`probe-result.spec.tsx:142`、`probe-result-css.spec.ts:18–26` 是**实现侧**按稿行号锚定的用例，测的是实现与稿一致、**不测本条**，故不挂在本行 | 满足（人工核对） |
| 6.3 | 稿为实现真源：实现按稿行号锚定（`src/client/components/settings/probe-result.tsx:149`、`open-design-mcp-settings-card.tsx:12` 引 `design.md:596`）；逐项复核结论 `task-back/design-alignment.md` | 无独立用例（本条是「先改稿再改实现」的流程面，文档级复核）；`probe-result-css.spec.ts:18–26` 只覆盖行高 / margin 一项口径 | **满足（7 项经裁定遗留见 `docs/todo/20261118-open-design-mcp-设计稿对齐.md` #1–#7，均标 `MANUAL_VERIFY_REQUIRED`）**。可核偏差示例：#3——已连接 / 连接中摘要仍取 `command`（`card-model.ts:172` 的 `return status.command ?? ...`），而稿与字典要求给端点（`statusConnectedHint` 的 `{endpoint}`），根因是 `StatusView` 无 `endpoint` 字段 |

### 未满足项

**无。** 25 条验收标准均有可指认的实现位与测试位，无一条落到「只看某文件全文」的笼统口径。

6.3 的 7 项遗留（`docs/todo/20261118-open-design-mcp-设计稿对齐.md` #1–#7）**不计为未满足**：实现侧按已批准契约是正确的，照稿改会越出 4.2 / 契约 / 布局各自票的边界，故按 `tasks.md:206` 判定口径标 `MANUAL_VERIFY_REQUIRED` 并登记待裁。

### 未验证项（非未满足，但须交代）

- **3.1 的运行期观察面**：`mcp__open-design__` 前缀出现在可调用工具列表——只有静态来源（`SERVER_NAME` + 宿主 `tools.ts:92`）与注册链单测，**本 feature 无运行期观察证据**。理由与判定见 §五。
- **6.3 的 7 项经裁定遗留**：`docs/todo/20261118-open-design-mcp-设计稿对齐.md` #1–#7（折叠态按钮形态、摘要缺端点、结果区操作行、手机屏结构、粘贴提示文案等），**全部标 `MANUAL_VERIFY_REQUIRED`**；是否阻断交付、以及是否新增改稿票 / 契约票 / 布局票，由控制器裁决，本票不代裁。

## 三、跨任务一致性核对

同一契约在「实现 / 测试 / 文档」三处的表述是否一致。三处历史改动点逐处确认，另报一处本轮新发现。

### 3.1 路由路径 `/api/dsh-open-design-mcp/*` —— 一致，无新旧并存

| 面 | 落点 | 表述 |
| --- | --- | --- |
| 实现 | `src/shared/routes.ts:20–24` | `OPEN_DESIGN_MCP_ROUTES = { status: '/api/dsh-open-design-mcp/status', test: '/api/dsh-open-design-mcp/test', detect: '/api/dsh-open-design-mcp/detect' }`；三个动作文件与注册点只引用常量 |
| 测试 | `tests/routes/index.spec.ts:204` | `Object.values(...).every(p => p.startsWith('/api/dsh-open-design-mcp/'))` → 防口径再漂移；`:210` 另钉注册顺序 status → test → detect |
| 文档 | `design.md:138–140`（目录树三行）、`:559–561`（端面三行）、`docs/limits/open-design-mcp.md:25` | 均为 `/api/dsh-open-design-mcp` |

- 旧口径残留检查：全仓 `grep -rn -E "api/(open-design|dsh-open-design)/"` **零命中**（doc/源码/测试/规格全量）→ 无新旧并存。
- 前口径（`/api/open-design-mcp/*`）现在只作为 `task-back/impl-3.2.md`、`review-3.2.md` 里的追溯刻度存在，属历史回执，不承担判定力。

### 3.2 `CardModel.parsed` 的归属 —— 一致（3.5 保存前校验槽位，3.6 不写）

| 面 | 落点 | 表述 |
| --- | --- | --- |
| 实现（类型与归属） | `src/client/components/settings/card-model.ts:42–52` | 注释逐字写明「`parsed`：**3.5 保存前校验**的槽位（保存动作写入结果、其余动作置 `null`，不落盘）；3.6 的预览从 `draft` 派生」；`:6` 另有一份同期声明 |
| 实现（写入点） | `open-design-mcp-settings-card.tsx:197`（保存时写 `parsed: result`）、`:232`（清除时置 `null`）、`:166`/`:184`（改草稿 / 自动填充时置 `null`） | 只有保存动作会写入 `parsed` |
| 实现（3.6 不写） | `parse-preview.tsx:8`（注释：「`CardModel.parsed` 是保存前校验的槽位……3.6 只管从 `draft` 派生」）、`:84`（`useMemo(() => parsePastedConfig(draft))` 局部量，不调 `store.update`） | 预览区零写入 |
| 测试 | `tests/client/components/settings/card-model.spec.ts:220`「update 是 3.5–3.7 填区块的唯一入口：只覆盖传入字段」；`tests/client/components/settings/parse-preview.spec.tsx:210`「草稿为空或非法时不渲染键值表（失败提示归 3.5，本区不重复）」 | 两处都按该归属断言 |

结论：三处一致，`parsed` 无第二写入者，3.6 侧无旧写法残留。

### 3.3 `ProbeOutcome` 失败支无 `endpoint` —— 一致（design 该行已删、字典死键已删）

| 面 | 落点 | 表述 |
| --- | --- | --- |
| 实现 | `src/shared/server.ts:74–76` | 成功支 `{ ok: true; toolCount; toolNames; endpoint; durationMs }`；失败支 `{ ok: false; stage: 'connect' \| 'list'; timedOut; message }`——**失败支无 `endpoint`** |
| 设计 | `design.md:541` | 该类型块只保留成功支一行（带 `endpoint`），失败支的 `endpoint` 行已删；`:622` 数据契约表把 `endpoint` 归入「`ok` 为真时」一支，与代码同口径 |
| 字典 | `src/client/i18n/index.ts` | 含 Endpoint 的键仅三个：`previewEndpoint`（:94）、`testEndpointSuccess`（:106）、`detectFailedEndpointMissing`（:133）；三者在 `src/**` 均有引用（`parse-preview.tsx:61`、`probe-result.tsx:149`、`open-design-mcp-settings-card.tsx:87`）→ **无死键**；`tests/client/i18n/locales.spec.ts:169`「每个词条都归属某个界面分支（没有未登记的键）」兜底 |
| 测试 | `tests/shared/contracts.spec.ts:267`「成功支带工具数与端点，失败支带阶段与超时标记」；`tests/behaviors/probe.spec.ts` 失败支四例（:171/:180/:193/:206）均不断言 `endpoint` | 断言与类型同向 |

结论：三处一致，无不含「失败支也报端点」的旧表述。

### 3.4 【Important】包内 README 的功能面曾停在 1.8 期骨架 —— 本票同批已就地修正

- 缺陷事实（本票发现时）：`packages/dsh-open-design-mcp/README.md` 最后一次改动是 1.8 期的 `85cd262`，其后无票回收，正文仍写「当前落位的只有**配置面**」「设置卡尚未落位」「以下面都还没有代码……本插件不产生任何运行时效果」。
- 与实现矛盾：`src/` 下 **25 个 `.ts`/`.tsx`**（另 1 个 `.module.css`）全部落位——`index.ts`、`version.ts`、`behaviors/` 六个、`routes/` 四个 + `routes/shared/route-face.ts`、`shared/` 三个、`client/index.ts` + `client/i18n/index.ts` + `client/contracts/css-modules.d.ts`、`client/settings/` 六个（另 1 个 `.module.css`），合计 25；全量测试 224 例通过，端到端冒烟实连 Open Design 成功。
- 成因：`tasks.md:65–71` 的 1.8 只要求「建 README 骨架（安装 / 开发 / 功能 / 配置 / 其他五节）」，**2.x–4.x 无票承接「功能面随落位更新」**。
- 定级：**Important**——README 是安装前唯一读物，误述会让用户以为功能未落位；且纯文档、可就地改，不涉契约与实现。
- 处置：本票同批就地改写 `README.md`——首段改为已落位实况；安装节补 `peerDependencies` 下界 `>=0.2.2-rc.4` 与「宿主低于该版本会被兼容性校验拒绝」；功能节按八项已落位面重写并删去「尚未落位」整节。第 3 行版本 blockquote、五节节名、`sh` 块首行注释 `# 仓库根` 均未动（`tests/version.spec.ts:38` 有行号断言、仓检 `R-1-CM-DOC-8` 查首行注释）。修正后 README 与实现一致，无新旧并存。
- 注意：仓检（`R-2-CM-PKG-2` / `R-1-CM-DOC-5` / `DOC-8`）只查结构与锚点，**查不出内容陈旧**；`check:repo` 全绿与本条缺陷并存并不矛盾，此类问题只能由人工核对发现。

### 3.5 【Suggestion】`design.md` 文件结构计划未含 3.x 新增文件 —— 本票同批已就地补注

- 缺陷事实：`design.md:118–153` 的目录树只列到 2.x 期文件；`behaviors/assembly.ts`、`shared/routes.ts`、`routes/shared/route-face.ts`、`client/settings/{card-api,card-model,parse-preview,probe-result}` 七件在全文未出现（`grep` 零命中）。
- 定级：**Suggestion**——方向性无碍：本任务的核对项是「`design.md` 的组件与契约在代码中均有落点」（design → code），该方向齐全（§四）；缺的只是反方向（code → design）的文件清单。
- 处置：本票同批就地补注——在四个目录节点各挂一行文件清单（`behaviors/` 六个、`routes/` 三个动作 + `shared/route-face`、`shared/` 三件、`client/settings/` 六件）。**未插入新行**：`src/` 与 `tests/` 共 38 处 `design.md:<行号>` 引用（如 `:233`/`:541`/`:559–561`/`:596`/`:622`），插行会让这些引用整体推移，而本票不得改代码与测试；故以节点注记补齐文件面，`design.md` 总行数保持 680、被引行号逐一复核未漂移。

## 四、设计端到端对齐核对（`design.md` 组件 → 代码落点）

| 组件 / 契约（`design.md` 节） | 代码落点 | 结论 |
| --- | --- | --- |
| PasteParser（:272） | `src/shared/paste.ts:27`（`ParseFailure`）、`:39`（`ParseResult`）、`:112`（`parsePastedConfig`）、`:140`（`formatPastedConfig`） | 有落点 |
| ServerShape（:313） | `src/shared/server.ts:18`（`SERVER_NAME`）、`:26`（`ParsedServer`）、`:46`（`RegistrationState` 五态）、`:60`（`StatusView`）、`:74`（`ProbeOutcome`）、`:84`（`DetectFailure`）、`:94`（`DetectOutcome`）、`:105`（`ManagedServerView`）、`:118`（`ResolvedConfigView`） | 有落点 |
| ConfigSchema（:349） | `src/behaviors/config.ts:34`（`Config`，两 volatile 字段）；再导出与同实例断言 `tests/behaviors/config.spec.ts:107` | 有落点 |
| PluginEntry（:374） | `src/index.ts:41`（`name`）、`:49`（`inject = ['webServer']`）、`:102`（`apply`）；装配实现 `src/behaviors/assembly.ts:84`（`assemblePlugin`） | 有落点 |
| Service Interface（:388） | `src/shared/server.ts:131`（`StatusReaders`：`getResolved` / `getViews` / `getMountError`）；实现返回于 `src/behaviors/assembly.ts:84`；契约断言 `tests/shared/contracts.spec.ts:236–259` | 有落点 |
| AutoDetect（:405） | `src/behaviors/autodetect.ts:100`（`sidecarStampKey`）、`:111`（`sidecarDigest`）、`:249`（`candidatePaths`）、`:321`（`detectServer`）；`:229`/`:234`/`:280`（四类失败支） | 有落点 |
| Registration（:450） | `src/behaviors/registration.ts:31`（`MountResult`）、`:64`（`mountServer`：注册 / 替换 / 注销 / 失败转消息） | 有落点 |
| StatusFeed（:484） | `src/behaviors/status.ts:49`（`readStatus`：管理器视图折叠为五态） | 有落点 |
| Probe（:525） | `src/behaviors/probe.ts:30`（`DEFAULT_PROBE_TIMEOUT_MS`）、`:44`（`ProbeServer` 注入面）、`:52`（`ProbeDeps`）、`:69`（`runProbe`）、`:169–170`（端点解析与回落） | 有落点 |
| 路由端面（:555–563） | `src/shared/routes.ts:20`（路径常量）、`:37`（`OpenDesignRouteDeps`）；`src/routes/index.ts:27`（`ROUTE_DEFS`）、`:39`（`makeRoutes`）；围栏 `src/routes/shared/route-face.ts:24`（`RouteErrorCode`）、`:27`（`ROUTE_ERROR_STATUS`）、`:41`（`writeRouteError`）；三个动作文件 `src/routes/{status,test,detect}.ts` | 有落点 |
| SettingsCard（:567） | `src/client/components/settings/open-design-mcp-settings-card.tsx`（卡壳）、`card-model.ts:49`（`CardModel`）、`:75`（`CardStore`）、`:141`（`badgeOf`）、`:167`（`summaryOf`）、`:185`（`actionsOf`）；`parse-preview.tsx`（解析预览区）、`probe-result.tsx`（结果区三态）、`card-api.ts`（路由调用面）、`open-design-mcp-settings-card.module.css` | 有落点 |
| SeatRegistration（:599） | `src/client/components/settings/register.ts:27`（`PLUGIN_SHORT`）、`:49`（`registerSettingsCard`）；入口 `src/client/index.ts:99`；席位值 `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:73`（`'open-design-mcp': 100`） | 有落点 |
| （补充）I18nDictionary（:268） | `src/client/i18n/index.ts`（zh/en 字典，NS = 条目 id） | 有落点 |

- 设计稿产物与 `design.md:160` 的承诺逐项一致：`design/open-design-mcp/` 下 `tokens.css`、`components.css`、`card-collapsed.html`、`card-expanded.html`、`card-states.html`、`card-testing.html`、`card-mobile.html` 七件实存。
- 12 个组件 / 契约面全部有代码落点，**无落空项**。

## 五、结论

**`MANUAL_VERIFY_REQUIRED`**

- **未满足需求 ID：无（0 条）。** 25 条验收标准全部有实现位与测试位（§二），全量门禁 9 项全 ok（RC=0）。
- **未验证需求 ID：3.1**（「保存后工具以 `mcp__open-design__` 前缀出现在可调用工具列表」的运行期观察面）。
- **另有 1 条带经裁定遗留**：6.3 的 7 项（`docs/todo/20261118-open-design-mcp-设计稿对齐.md` #1–#7），均标 `MANUAL_VERIFY_REQUIRED`；是否阻断交付由控制器裁决。
- **受阻要件**：本包在当前宿主 `0.2.2-rc.2` 上装不进去——`peerDependencies` 下界 `>=0.2.2-rc.4`，宿主兼容性校验判 `exempted=false` 不兼容，`dsh plugin add` 必然 exit 1（证据链：直调判定 + 上游 `incompatiblePlugin` 路径 + CLI 断言，出处 `task-back/e2e-smoke.md:124–141`，退出码未亲测）。

### 为什么是 MANUAL_VERIFY_REQUIRED，而不是 GO，也不是 NO-GO

1. **不判 GO**：GO 要求「25 条验收标准在真实宿主上成立」。3.1 的后半句（前缀出现在可调用工具列表）只有静态推导（`SERVER_NAME='open-design'`（`src/shared/server.ts:18`）+ 宿主 `mcp-client/src/tools.ts:92` 的 `mcp__${serverName}__${rawName}`）与注册链单测，**没有任何一次运行期观察**。本票硬约束禁止写 profile，故该观察在本次派发内不可达；以「静态推导等价于运行期成立」收口，就是把未验证冒充已验证。
2. **不判 NO-GO**：NO-GO 的判据是「有验收标准未满足」或「有实现缺陷 / 测试失败」。这里两者都不成立——实现与测试闭合、224 例全绿、全量门禁 9/9、真实 MCP 握手成功（工具 22、517 ms）。装不进宿主的原因是**宿主版本与本包声明区间不匹配**（发版口径问题），不是功能缺失；它可由三条去路之一解除（`dsh plugin allow-version` 精确豁免 / 宿主升到 `>=0.2.2-rc.4` / 收窄本包下界），属控制器与用户的裁决，本票不替选。
3. 因此这两条事实**构成** `MANUAL_VERIFY_REQUIRED`：缺的是「所需环境下的一次运行期观察」，而不是「实现是否完成」的证据。要转 `GO`，最小动作是取一条去路后实跑一次 `dsh plugin add` + 看工具清单（`task-back/e2e-smoke.md:156–180` 已列好人工步骤）。
4. **6.3 的 7 项遗留待裁决**：`docs/todo/20261118-open-design-mcp-设计稿对齐.md` #1–#7——实现按已批准契约是对的，照稿改会越出 4.2 / 契约 / 布局各票边界（例：#3 要 `StatusView` 增 `endpoint`），故全部标 `MANUAL_VERIFY_REQUIRED`；是否阻断交付、是否新增改稿票 / 契约票 / 布局票，由控制器裁决，本票不代裁。

### 未满足项点名

- 需求未满足：**无**。
- 运行期未验证：**3.1**。
- 经裁定遗留：**6.3 的 7 项**（`docs/todo/20261118-open-design-mcp-设计稿对齐.md` #1–#7，均标 `MANUAL_VERIFY_REQUIRED`）。
- 文档一致性缺陷（非需求项）：包内 README 功能面陈旧（§3.4，定级 **Important**）与 `design.md` 文件结构计划缺文件（§3.5，定级 **Suggestion**）——**均已在本次派发同批就地修正**，不再待裁。

退出码：0
