# 实现计划

- [x] 1. Foundation：上游核实、包骨架、设计稿与共享席位
- [x] 1.1 核实上游能力并落结论
  - 先 `pnpm install --frozen-lockfile` 解 worktree（worktree 默认无 `node_modules`）；上游 API 以 DSH checkout 的源码为准：`~/Workspaces/deepseek-harness/packages/mcp/mcp-client/src/index.ts`、`.../packages/mcp/mcp-manager/src/index.ts`
  - 核实八项并记下原文：第一项 `@deepseek-ai/dsh-mcp-client` 是否导出 `probeServer`；第二项 `ctx.get('mcpManager').register` 的签名与 entry 字段；第三项 `mcpManager.list()` 条目里的 `state`、`toolCount` 与 `lastError` 形态；第四项 确认状态读取只需 `list()` 同步快照（记下不订阅 `watch` 的依据）
  - 第五项：跑一次 `install.json` + stamp 复算（落点 `~/Library/Application Support/Open Design/launcher/channels/<channel>/namespaces/<ns>/install.json`），记下本机实际可得的 sock 名与其五元 stamp 输入；不足三组 `app` 形态时用公式自算补齐并标明来源，作为 2.2 的向量来源
  - 第六项：核实 `McpProbeFailure` 的字段与 `stage` 枚举，确认 `message` 是否含子进程 stderr
  - 第七项：优先取本机 Open Design 实际导出的 `servers.open-design` 条目（`command` / `args` / `env.OD_DATA_DIR` / `env.OD_SIDECAR_CLIENT_ENDPOINT` / `ELECTRON_RUN_AS_NODE` 五个模板键）；取不到就用 research 已记录的键名与 `install.json` 复算拼装，并在结论里标 `MANUAL_VERIFY_REQUIRED`（不阻断 2.2/3.6）
  - 第八项：记下 `@deepseek-ai/dsh-mcp-client` / `dsh-mcp-manager` 的两侧版本——checkout 源码里的 `version`，以及 `pnpm view <pkg> versions` 能装到的最新 rc（1.2 的下界取 registry 侧，checkout 版本仅作对照）
  - 结论落盘为 `task-back/api-findings.md`（不落进 `docs/limits`），供 2.2–2.5 直接引用；核不到就停下报告，不猜 API；核实结果与 design 不符时，按实况写结论并回传控制器裁决，不自创契约、不自行改 design
  - 可观察完成：`task-back/api-findings.md` 存在，八项各有一行：可用与否、签名或字段原文、出处文件与行号；第五项写明实际可得的 sock 名与其五元 stamp 输入（不足三组时用公式自算补齐并标明哪几组是自算）；第七项写明 `command` / `args` / `env.OD_DATA_DIR` / `env.OD_SIDECAR_CLIENT_ENDPOINT` / `ELECTRON_RUN_AS_NODE` 五个模板键；第八项写明两个上游包的 checkout 版本与 registry 侧最新 rc
  - _Requirements: 3.1, 4.1, 5.1_

- [x] 1.2 建包骨架与配置工厂、声明依赖分档
  - 建 `package.json`：`type: "module"`、`main: "lib/index.js"`、`types`、`version: "0.1.0"`、`engines.dsh: ">=0.1.7-rc.1"`、`files: ["lib", "cordis.patch.yml", "README.md"]`、`dsh.bundle.patch`、`dsh.client`、`exports["."]`、`exports["./client"]`、`exports["./src/*"]`、`exports["./package.json"]`，以及依赖声明按一条口径：宿主注入的运行时包进 `peerDependencies` + `devDependencies`，纯构建期包只进 `devDependencies`（声明一次写全，3.4 不再回头改）
  - 建 `tsconfig.json`、`tsconfig.build.json`、`tsdown.config.ts`（用仓内 `createPluginTsdownConfig` 工厂，保持默认双入口）、`vitest.config.ts`（用 `createPluginVitestConfig` 工厂）、`cordis.patch.yml`（`- insert:` 下是列表项，`id: heavenzhen999-dsh-open-design-mcp`、`name: '@heavenzhen999/dsh-open-design-mcp'`、`config: { enabled: false }` 三项并列，照 `dsh-figma-mcp/cordis.patch.yml`；该 id 即 1.9 落地的 i18n `NS`，必须逐字一致）、硬编码版本的 `version.ts`
  - 建占位 `src/index.ts`（空 `apply`）与 `src/client/index.ts`（空注册），以及 `src/client/contracts/css-modules.d.ts`
  - `dependencies` 加 `@deepseek-ai/schemastery`（与 `pnpm-workspace.yaml` 的 overrides 同版；未装则 1.5 的 schema 直接 TS2307）
  - `scripts` 照 `dsh-figma-mcp/package.json` 写四条：`build: tsc -p tsconfig.build.json && tsdown`、`prepare: tsdown`、`typecheck: tsc --noEmit`、`test: vitest run`（缺脚本时 `pnpm -r` 会静默跳过该包）
  - `dsh.client` 必须含 `platform: "web"`（缺失或非字符串会让 client 半区整块加载失败）
  - `dsh.client.inject` 按 `dsh-figma-mcp` 的形态写齐四项（按平台包全名写，`R-1-CM-RT-8` 按 `@deepseek-ai/dsh-` 前缀判定）：`@deepseek-ai/dsh-client-locale`、`@deepseek-ai/dsh-client-runtime`、`@deepseek-ai/dsh-client-ui-primitives`、`@deepseek-ai/dsh-client-ui-settings`
  - 按上面那条口径列名：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-mcp-client`、`@deepseek-ai/dsh-mcp-manager`、`@deepseek-ai/dsh-host-webserver`、`react`、`react-dom` 进 `peerDependencies` + `devDependencies`（避免 tsdown 把这些内联）；`@deepseek-ai/dsh-client-locale`、`-runtime`、`-ui-primitives`、`-ui-settings`、`-ui-slots`、`@types/node`、`@types/react`、`@types/react-dom`、`@testing-library/react`、`@testing-library/dom`、`jsdom`、`lightningcss`、`typescript`、`vitest`、`tsdown`、`vite-tsconfig-paths`、shared 包的 `workspace:*` 只进 `devDependencies`
  - 三个包点名写区间：`@deepseek-ai/dsh-mcp-client`、`@deepseek-ai/dsh-mcp-manager`、`@deepseek-ai/dsh-host-webserver`（参照仓内 `dsh-tools: ">=0.1.0-rc.7 <0.3.0"` 的写法），下界取 1.1 第八项记下的 registry 侧最新 rc，`peerDependencies` 与 `devDependencies` 用同一区间（不要写成 `^0.1.x`）；`@deepseek-ai/cordis` 照 `dsh-figma-mcp` 写 `^4.0.4` 双侧，`react` 写 `^18.2.0`（peer）+ `^18.3.1`（dev）
  - 可观察完成：七个必备文件与两个占位入口齐全；`package.json` 的必需键（`type`/`main`/`types`/`version`/`files`/`dsh.bundle.patch`/`dsh.client`/四个 exports）与 `RT-2` 要求逐条对得上；`dsh.engines.dsh` 与仓内八个插件包同值 `>=0.1.7-rc.1`（`dsh-plugin-shared` 无该字段，不作比对基准）；`dsh.client.platform` 为 `web`；`dsh.client.inject` 四项齐全且都是平台包；`dsh.bundle.patch` 指向存在的文件
  - _Requirements: 5.1_

- [x] 1.3 装依赖、锁更新与版本 lockstep
  - 装依赖并更新锁：用非 frozen 的 `pnpm install` 装本包新依赖并重新生成 `pnpm-lock.yaml`；若上游 MCP 包是预发布且被 `minimumReleaseAge` 拦截，在 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 加豁免后重试，再跑一次构建
  - 补 `tests/version.spec.ts`：本票只断言 `package.json` 与 `version.ts` 的版本号一致（README 与 limits 的行号断言由 1.8 承接）
  - 可观察完成：`pnpm install --frozen-lockfile` 退出码 0（锁文件已是冻结可用状态）；`pnpm -C packages/dsh-open-design-mcp typecheck` 与 `pnpm -C packages/dsh-open-design-mcp test` 均退出码 0 且 version.spec 通过（不用 `-r`，避免缺脚本时静默跳过）；`pnpm -r build` 退出码 0 且 `lib/index.js` 与 `lib/client.js` 均在；`pnpm check:repo` 中 `R-1-CM-RT-2` / `RT-8` / `RT-9` / `RT-10` 零命中；锁文件里三个 MCP/宿主包的 `resolved` 版本落在 1.2 写的区间内；`package.json` 的 `version` 为 `0.1.0`（全量 RC 0 与 README/limits 断言由 1.8 承接）
  - _Requirements: 5.1_

- [x] 1.4 补齐设计稿的六态覆盖与双宽度证据
  - `design/open-design-mcp/` 下五屏与 `tokens.css`、`components.css` 已落盘；结构、布局与屏数量的变更归本票；文案随 3.3 字典的修订可由 4.2 就地改并复跑该屏断言。核对空态、已配置但停用、配置无法解析、连接中、已连接、连接失败六态是否都在稿上出现，缺口直接在对应屏里补；本票收口即视为结构与布局定稿
  - 核对五屏 `<title>` 均为 `open-design-mcp - <屏名>`：折叠态由 `card-collapsed.html` 与 `card-states.html` 承载，展开态由 `card-expanded.html`（成功态）与 `card-testing.html`（测试进行中/成功/失败三态）承载，手机形态由 `card-mobile.html` 承载
  - 按状态语义核对六种徽标形态（空态、已配置但停用、配置无法解析、连接中、已连接、连接失败；稿上的「已配置 · 已停用」等同需求里的「已配置未启用」，同义不算差异），其中「配置无法解析」（`unparsed`）落在 `card-states.html` 第六张卡；并写明「连接中」（折叠态徽标）与「测试进行中」（展开态结果区）是两处不同形态，后者落在 `card-testing.html`，含重复触发被禁用的样子
  - 展开态解析预览区核对为七行键值：命令、参数全量、环境变量键名（只列键名、不显示值）、脚本、数据目录、端点、被忽略的条目（无则显示「无」）
  - 先 `preview_page` 打开 `design/open-design-mcp/card-collapsed.html` 再跑 `check_design`（同目录其它屏会自动并排）
  - 可观察完成：`check_design` 在 390 与 1280 两种宽度下五屏零问题；六态（`idle` 两支分列）各在哪一屏、`<title>` 命名是否统一，就地记进本票的完成说明（「实现 vs 稿」的逐屏对照与落盘由 4.2 负责）
  - _Boundary: card-collapsed.html, card-expanded.html, card-states.html, card-testing.html, card-mobile.html_
  - _Requirements: 6.1, 6.2_

- [x] 1.5 落配置 schema（node 侧单测）
  - 定义 `enabled`（默认 `false`）与 `rawConfig`（默认空串），两个字段都标 `.default(...).volatile()`——设置页只投影 volatile 字段，漏标会让写回报 `has no volatile fields`
  - 在 `src/index.ts` 原样再导出 `Config`（`export { Config } from './behaviors/config.ts'`，不得用裸 `export *`、不得内联 schema）；本票只加这一行导出，`apply` 由 3.1 写
  - `vitest.config.ts` 只声明 `stubs` 名单（`ui-primitives`、`dsh-host-webserver`）与替身文件落点（`tests/stubs/`）；jsdom 冒烟不落在本票，随 3.4 的 client 面首个可测点落地
  - 可观察完成：node 环境的 schema 单测落在 `tests/behaviors/` 并跑通；`behaviors/config.ts` 导出的 schema 两个字段都带 `.volatile()`；`pnpm check:repo` 中 `R-1-HS-CFG-1` 零命中（全量 RC 0 由 1.8 承接）
  - _Boundary: ConfigSchema, PluginEntry（仅 src/index.ts 的 Config 再导出一行）, vitest.config.ts, tests/stubs_
  - _Requirements: 1.4_

- [x] 1.6 在共享席位登记本插件（shared 侧）
  - 在 `PLUGINS_SETTINGS_CARD_ORDER` 增加 `'open-design-mcp': 100` 一行（order 取 100，避免与既有 `git-worktree: 10` 冲突），并同步钉值 spec 两处：`toEqual` 的键值表，以及条目数断言从「9 项」改为「10 项」
  - 可观察完成：shared 席位 spec 通过，ORDER 表内新增键值与其钉值一致
  - _Boundary: PLUGINS_SETTINGS_CARD_ORDER（shared 侧）与 seat spec_
  - _Requirements: 5.1_

- [x] 1.7 定义共用契约
  - 在 `shared/` 定义 `ParsedServer`（含 `scriptPath?` 与 `dataDir?`）、`RegistrationState`、`ProbeOutcome`、`DetectOutcome`、`DetectFailure`、`StatusView`（含 `hasConfig` 与 `command?`）与 `SERVER_NAME` 常量，以及 `ParseFailure` / `ParseResult`（落 `shared/paste.ts`），字段与设计文档一致
  - 按 design 的 `StatusReaders` 契约落地三个方法（`getResolved()` / `getViews()` / `getMountError()`）与 `ResolvedConfigView`（`enabled: boolean` 与 `parsed: ParseResult | null`）；`getViews()` 条目直接用 design 定义的 `ManagedServerView`，不另立结构；供 2.3 直接消费、由 3.1 注入
  - 可观察完成：`typecheck` 通过，`SERVER_NAME` 为 `open-design`，`ResolvedConfigView` 与三层 `StatusReaders`（含 `getMountError`）均已导出，该目录内不出现 `any`
  - _Boundary: ServerShape, PasteParser（类型面）, StatusFeed（类型面）_
  - _Requirements: 1.1_

- [x] 1.8 落 limits 与 README 登记（仓检不设免的机械登记项）
  - 本票不写代码，只落仓检要求的登记面（`R-2-CM-PKG-6` / `R-1-CM-DOC-5` / `R-1-CM-DOC-8` 不设免，必须有机检产物）
  - 补仓根 `docs/limits/open-design-mcp.md`：文件第 3 行写版本 blockquote `> v0.1.0`（与 README 同款，`R-2-CM-DEP-2` 会读它），正文写三节：`## 依赖的非公开契约`（stamp 公式与 `install.json` 结构）、`## 已知功能缺口`（设置页列宽未实测、不做多 server）、`## 共存与冲突结论`（与 profile 内既有同名注册的冲突处理）
  - 建包内 `README.md` 骨架：第 3 行为版本 blockquote，正文含「安装 / 开发 / 功能 / 其他」四节（节名用「其他」，仓检按精确匹配），其中「其他」节链接仓根 `docs/limits/open-design-mcp.md`；正文里 `sh` 代码块的首行注释必须是 `# 仓库根` 或 `# 包目录`（`R-1-CM-DOC-8` 会查这个）
  - 根 `README.md` 的插件清单表加一行（仓根 README 无门禁覆盖，人工核对：表行含 `packages/dsh-open-design-mcp` 且链接指向该包 README）
  - 补 `tests/version.spec.ts` 对 `README.md:3` 与 `docs/limits/open-design-mcp.md:3` 的 `v0.1.0` 断言（1.3 只断言了 package.json 与 version.ts）
  - 可观察完成：`pnpm check:repo` 全量退出码 0，其中 `R-2-CM-PKG-6`、`R-1-CM-DOC-5`、`R-1-CM-DOC-8`、`R-2-CM-DEP-2` 零命中；该包 `test` 退出码 0 且两处行号断言通过；根 README 表行人工核对通过
  - _Requirements: 5.1_

- [x] 1.9 落本包 i18n 骨架、注册点与占位卡（包内）
  - 先落 `src/client/i18n/index.ts` 的 `NS` 常量与空字典骨架（`NS` 与 `cordis.patch.yml` 的条目 id 逐字一致；3.3 只填词、不改常量）
  - 在包内建 `settings/register.ts`：按短名从 shared 取 order 值注册卡，不写字面量；同时落一张最小占位卡组件（导出空卡，标题与状态位已就位），使 register 可被单测直接调用
  - 占位卡用桩 `commit` 验证注册点能取到 order 并渲染标题（真实写回的端到端验收在 3.5）
  - 可观察完成：包内 grep 不到 order 字面量，注册点取值来自 `PLUGINS_SETTINGS_CARD_ORDER`；register 导出可被单测直接调用，占位卡能渲染出标题
  - _Boundary: SeatRegistration, SettingsCard（占位）, I18nDictionary（NS 常量）_
  - _Depends: 1.6_
  - _Requirements: 5.1_

- [x] 2. Core：解析、推断、状态与探测（1.7 完成后 2.1–2.5 各自独立文件、可并发）
- [x] 2.1 (P) 实现粘贴解析
  - 实现 `parsePastedConfig`：只识别 `servers.open-design`，校验 `type` 为 stdio、`command` 非空、`args` 为字符串数组、`env` 为字符串映射，错误归入 `invalid-json` / `missing-servers` / `missing-entry` / `invalid-field` 四类并带点路径
  - 多条目时只取 `open-design` 并在结果中列出被忽略的键
  - 按 design 的 PasteParser 契约提供反向序列化 `formatPastedConfig(server): string`：只序列化 `name` / `command` / `args` / `env` / `cwd` 五个字段，派生字段 `scriptPath` / `dataDir` 不回写；往返判据限定这五键
  - 可观察完成：单测覆盖四类失败、多条目与合法输入，`parsePastedConfig` 不抛异常且 `missing-entry` 的 `expected` 恒为 `open-design`；`parse(format(server))` 回读的五键等于原条目（派生字段不参与往返）；900 字符输入的解析耗时 < 5 ms
  - _Boundary: PasteParser_
  - _Depends: 1.7_
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 2.2 (P) 实现自动填充的端点推断
  - 按 1.1 第七项记下的模板拼装命令、参数、脚本路径与数据目录（`launchPath` 拼绝对路径，数据目录取 namespace），不自行推测字段形态
  - 复算 daemon runtime 端点：`临时目录/od-sidecar-<uid>/<sha256(uid + 换行 + 五元 stamp) 前 32 位>.sock`，`$TMPDIR` 前缀与 `/tmp` 回退两处都探
  - 只有 `stat` 判定为 socket 的候选才采用；`DetectFailure` 的四个 kind 各自可读并列出已尝试路径：`no-install`（找不到安装信息）、`unreadable-install`（安装信息非法或缺字段）、`endpoint-missing`（候选端点都不存在）、`endpoint-not-socket`（存在但不是套接字）
  - 可观察完成：单测含三组 stamp 向量：实测那一组作正确性证据；自算组只作性质断言（同输入同输出、不同 `app` 的输出两两互异）；本机取不到任何实测 sock 名时该判据降为 `MANUAL_VERIFY_REQUIRED`，不默认通过，七个用例逐一点名：命中、非 socket（`endpoint-not-socket`）、缺目录（`endpoint-missing`）、安装信息缺失（`no-install`）、安装信息非法（`unreadable-install`）、双目录都在、仅 `/tmp` 一侧存在，其中双目录都在时取 `$TMPDIR` 并列出未采用的 `/tmp` 路径，仅 `/tmp` 存在时取 `/tmp`；七例合计；本机能否推出当前端点只作可选证据，不作完成判据
  - _Boundary: AutoDetect_
  - _Depends: 1.1, 1.7_
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 2.3 (P) 实现状态聚合
  - 组装 `StatusView`：入参含启用开关与解析结果，另取管理器视图与 `getMountError()`，按折叠规则合并——先看挂载错误（有则取 `failed` 且 `reason` 用该错误，优先于「无条目」）、再看无配置或原文为空取 `idle` 且 `hasConfig=false`、已配置但停用也取 `idle` 但 `hasConfig=true`、解析失败取 `unparsed`、无条目或 `connecting` 取 `connecting`、`connected` 取 `connected` 并带 `toolCount`、管理器的 `failed` / `reconnecting` 取 `failed` 并带 `reason`；同时给出 `command`：解析成功取 `parsed.server.command`，未启用或未解析时缺省
  - 入参为 1.7 定义的三个读取器：`getResolved()`、`getViews()`、`getMountError()`，由装配时注入，便于单测替换
  - 导出 `readStatus(readers)`（design StatusFeed 契约里的同名函数），由它把三个读取器合成 `StatusView` 供 `GET status` 拉取；不订阅 `watch`，本 feature 不做推送通道
  - 可观察完成：单测覆盖六条折叠规则，加一条「注入 `getMountError()='boom'` 且 `getViews()` 为空 → `failed` 且 `reason='boom'`（优先于 `idle` 与 `connecting`）」——原文为空 → `idle`（`hasConfig=false`）、已配置但停用 → `idle`（`hasConfig=true`）、解析失败 → `unparsed`、无条目或 `connecting` → `connecting`、`connected` → `connected`（带 `toolCount`）、其余（含 `reconnecting`）→ `failed`（`reason` 取 `getViews()` 条目的 `reason`，缺失时留空并在视图里标明缺失；兜底文案不在此处取，由 3.4 / 3.7 渲染时按 state 分支从 3.3 字典取）；解析成功时 `command` 等于解析结果里的命令、未启用时缺省
  - _Boundary: StatusFeed_
  - _Depends: 1.7_
  - _Requirements: 5.1, 5.4_

- [x] 2.4 (P) 实现连接测试
  - 包装官方探测能力，对已保存配置做一次临时建连：握手后列出工具，返回工具数、工具名、所用端点与耗时
  - 默认 15000 ms 超时；失败按上游 `McpProbeFailure.stage` 映射（只有 `connect` / `list` 两值），超时判定为 `timedOut = 上游 durationMs >= timeoutMs`（上游没有独立超时标志），不并入 `stage`；只带 `message` 摘要；`ctx` 为入参（上游 `probeServer(ctx, config, options)` 需要它），单测注桩、生产由装配点传入；无论成败都清理临时进程
  - 探测不触碰已注册连接
  - 可观察完成：单测覆盖成功、超时、进程非零退出三条路径；超时分支以桩返回 `{ ok:false, stage:'connect', message:'timeout', durationMs: 15000 }` 构造，并另加一条 `stage:'list'` 的映射用例；超时后临时进程在 1 s 内消失；探测结果只记一条日志，且日志里不出现 `env` 的值
  - _Boundary: Probe_
  - _Depends: 1.1, 1.7_
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 2.5 (P) 实现注册器
  - 注册前先注销自身上一次注册，调用管理器的注册入口，仅传 `transport`、`command`、`args`、`env`、`cwd`
  - 返回成功 disposer 或失败消息；管理器不可用与同名冲突都原样透出可读文案
  - 可观察完成：单测用桩管理器验证注册参数、同名冲突透传、dispose 幂等；连续两次 mount 时旧 disposer 恰好被调用一次；注册结果只记一条不含 `env` 值的日志
  - _Boundary: Registration_
  - _Depends: 1.1, 1.7_
  - _Requirements: 3.1, 3.3, 3.4_

- [x] 3. Integration：装配、路由与界面
- [x] 3.1 装配插件配置与启动注册
  - 消费 1.5 已落的两字段 schema（不再重复定义）；`apply` 读配置，未启用则跳过，解析成功则注册，并用 effect 在卸载时调用 disposer
  - 两个字段一律经 `config.enabled.get()` / `config.rawConfig.get()` 现取，不缓存跨 volatile-update 的快照（快照会让改配置读不到新值）
  - 把「启用开关 + 解析结果」暴露为路由可读的服务面（service 或 effect 内只读 getter），供 3.2 消费，不在路由里重复读配置
  - 声明模块级 `inject` 依赖 `webServer`（本插件不注册模型工具，不声明 `tools`），否则路由挂不上宿主
  - 订阅 `loader/volatile-update`：收到后按新值重新解析并调用 `mountServer` 重注册（注销旧注册在 2.5 内部完成），并刷新 `getResolved` / `getViews`（`.volatile()` 写入不会重跑 `apply`）
  - `mountServer` 返回 `ok:false` 或 `mcpManager` 缺席时把原因写进 `getMountError()`，成功注册时清空——否则管理器里没有条目，界面会一直显示「连接中」（`mountServer` 是同步返回结果，不抛错）
  - 装配时一并注入 `getViews()`（内部调 `mcpManager.list()` 取 `name === 'open-design'` 的视图，并把 `status` 扁平化为 design 定义的 `ManagedServerView`：`reason` 取该条目的 `lastError` 文本，缺失时为 `undefined`），使 2.3 拿到管理器侧数据
  - 解析失败不阻断启动，转为状态；启用但原文为空时落 `idle`
  - 可观察完成：集成测试用桩验证「未启用不注册」「解析失败不注册且状态为 `unparsed`」「重启后按保存配置重放注册」「volatile 写入导致 `apply` 不重跑时，管理器内该条目的命令已换成新值，且该 name 仍只有一条」「桩 manager 返回 `ok:false` 时 `getMountError()` 非空，换成成功桩重跑后清空」「视图条目的 `lastError` 被映射进 `reason`，缺失时为 `undefined`」
  - _Boundary: PluginEntry_
  - _Depends: 2.1, 2.3, 2.5_
  - _Requirements: 1.4, 3.2, 3.5_

- [x] 3.2 提供状态、测试与自动填充三条路由并在装配点挂载
  - 本票新建三个路由处理器文件（`routes/status.ts`、`routes/test.ts`、`routes/detect.ts`）与 `routes/index.ts`（导出 `makeRoutes({ readers, probe, detect })`）；装配入口构造 `const probe = (server) => runProbe(ctx, server, 15000)` 并连同 `readers` 与 `detect` 一起传给 `makeRoutes`；配置一律经 `readers` 取（`getResolved` / `getViews` / `getMountError`），路由不另读配置；`StatusView` 只由 `readStatus(readers)` 产出；动作文件可直连 behaviors、`routes/index.ts` 只收同面动作；本票在 `src/index.ts` 新增一段路由挂载 effect（注册三条、卸载摘除），不动 3.1 的配置读取与注册逻辑
  - 数据来源：3.1 暴露 `readers`（含 `getResolved` / `getViews` / `getMountError`），本票只调用它、不自行读配置；`status` 走 2.3 的 `readStatus(readers)`；装配顺序为「先取 readers 并构造 probe，再注册三条路由」
  - 响应：状态返回 `StatusView`；测试返回 `ProbeOutcome`；自动填充返回 `DetectOutcome`；探测与推断失败一律 200 加 `ok:false`，只有围栏类返回 403 / 405 / 413
  - 可观察完成：三条路由各测非信任来源 403；`test` 与 `detect` 另测错方法 405 与超长 body 413（`status` 是 GET 无 body，不测 413）；探测与推断失败仍是 200；插件启动后三个端点可在测试中直接请求；`pnpm check:repo` 的 faces 段零命中（动作文件都在面清单内）
  - _Boundary: Routes, PluginEntry_
  - _Depends: 2.2, 2.3, 2.4, 3.1_
  - _Requirements: 2.1, 4.1, 4.3, 5.3_

- [x] 3.3 (P) 建立中英文案字典
  - 本 feature 对 AGENTS 文案口径的唯一例外：设计稿先于字典存在，故字典服从稿；此后一律以字典为准
  - 文案字典的中文取值以 `design/open-design-mcp/` 五屏既有文案为源，按 `idle` 两支（从未配置 / 已配置但停用）分别给词，另补齐连接中、已连接、连接失败、解析失败、测试三态、按钮、提示、解析预览项与错误前缀的中英文；组件一律从字典取词，不写死字符串
  - i18n 的 `NS` 必须与 `cordis.patch.yml` 条目 id 逐字一致（仓检 `R-1-CL-I18N-1`）
  - 可观察完成：文案 spec 断言中英字典键集合一致且无空值；`NS` 与条目 id 一致（`pnpm check:repo` 的 i18n 段零命中）
  - _Boundary: I18nDictionary_
  - _Depends: 1.9, 2.1_
  - _Requirements: 5.1_

- [x] 3.4 实现客户端入口与设置卡折叠态
  - 填充 1.2 建的空占位 `src/client/index.ts` 的挂载段（`package.json` 的 client 声明已在 1.2 写全，本票不再改它）；client 入口导出 `inject = ['locale', 'slots', 'configForms']`（未声明就访问这些服务会抛错）；引用 1.9 的注册点挂载设置卡，并替换 1.9 的占位卡；
  - 本票建卡片的状态容器（design 的 `CardModel`）并负责 `GET /status` 的回拉与 `POST /test` 响应的落位；3.5–3.7 只往容器里填各自区块
  - 声明本 feature 的 client 侧解析能力：允许 client 直接 import `shared/paste.ts` 的纯函数（无 IO），供 3.5 的保存前校验与 3.6 的草稿重算共用；折叠/展开开关只用 `CardModel.busy` 与展开布尔，不依赖解析实现折叠/展开容器开关（含收起按钮），内容区先留空壳
  - 折叠态含状态徽标、一行摘要（命令取自 `StatusView.command`，缺失时显示未配置）、测试与展开按钮，空态提示展开配置区，失败态可直接触发测试；解析失败（`unparsed`）时徽标显示「配置无法解析」并引导展开去改
  - 两态共用同一份状态数据，折叠态不写配置
  - 折叠态点「测试」时自动展开卡片并发出测试请求（结果区渲染归 3.7，本票只负责触发与展开）
  - 删除或改写 1.9 的占位卡与桩写回测试，改由本票的容器与真实通道测试承接
  - 可观察完成：UI 测试覆盖五态文案与按钮变化（含 `idle` 两支：从未配置 / 已配置但停用，以及 `unparsed` 的解析失败徽标）；1.9 的占位卡测试已被删除或改写；空态与失败态的可点项均有断言；折叠态点测试后卡片自动展开且测试请求已发出；点收起按钮回到折叠态且空壳不报错
  - _Boundary: SettingsCard（折叠态与容器开关）, SeatRegistration_
  - _Depends: 1.9, 3.2_
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 3.5 实现展开态配置区
  - 容器开关已由 3.4 就位，本票只往空壳里填内容：粘贴框、自动填充（只改草稿、不自动保存）、保存（经配置写回通道）、启用开关与清除
  - 自动填充失败时就地显示 `DetectFailure` 的可读原因（含已尝试路径），且不清空编辑区已有内容
  - 保存前用 3.4 声明的 client 侧解析能力跑一次 `parsePastedConfig`，字段级错误就地显示且不发请求
  - 可观察完成：UI 测试覆盖「自动填充不改已保存配置」「非法 JSON 被本地拦截且零请求」「保存后配置写回」三条，以及「自动填充失败时显示原因且编辑区内容不变」「回填后编辑区文本经 `parsePastedConfig` 回读等于 `DetectOutcome.server`」
  - _Boundary: SettingsCard（展开态配置区）_
  - _Depends: 2.1, 2.2, 3.4_
  - _Requirements: 1.1, 1.2, 2.1, 2.4, 2.5, 5.4_

- [x] 3.6 实现解析预览区
  - 用 3.4 声明的 client 侧解析能力在草稿变化时重算；解析成功时以键值表显示七项：命令（`command`）、参数全量（`args`）、环境变量键名（只列键名，不显示值）、脚本（`scriptPath`）、数据目录（`dataDir`）、端点（`env` 中的侧车路径）、被忽略的条目（`ignored`，无则显示「无」）；随草稿重算、不落盘（解析失败的提示归 3.5）
  - 可观察完成：UI 测试覆盖成功时七项键值渲染（其中环境变量只出现键名、`ignored` 非空时有内容）；解析失败的提示由 3.5 断言，本票不重复
  - _Boundary: SettingsCard（解析预览区）_
  - _Requirements: 1.1_

- [x] 3.7 实现展开态结果区
  - 只做结果区渲染：成功显示工具数、工具名、所用端点与耗时；失败显示阶段（`connect` / `list`）与是否超时、以及 `message` 摘要；进行中显示状态并禁用重复触发（不接管折叠态的按钮与展开逻辑，那归 3.4）
  - 结果区与折叠态共享状态，不另建一份
  - 可观察完成：UI 测试覆盖成功、失败、进行中三态渲染；测试失败后折叠态状态未被改写；展开再收起后徽标与摘要不变；折叠态点测试后结果区进入进行中；折叠态与展开态的词句都来自 3.3 的字典，改字典两处同时变
  - _Boundary: SettingsCard（展开态结果区）_
  - _Depends: 2.4, 3.2, 3.4_
  - _Requirements: 4.2, 4.3, 4.4, 5.3_

- [x] 4. Validation
- [x] 4.1 补齐跨组件集成测试
  - 覆盖：注册失败保留配置且状态 `failed`；停用后状态回 `idle` 并注销；探测失败不改注册状态
  - 可观察完成：三条路径各有断言，且不依赖真实 Open Design 进程
  - _Boundary: PluginEntry, Registration, StatusFeed, Probe_
  - _Requirements: 3.3, 3.4, 4.2_

- [x] 4.2 设计稿对齐复核
  - 用真实渲染截图对照 `design/open-design-mcp/` 五屏，逐项核对六个注册侧状态与三个结果区状态的呈现和按钮位置（含 `card-testing.html` 的「测试进行中」、`card-states.html` 的「配置无法解析」与 `card-expanded.html` 解析预览区的七项）；文案一致性以 3.3 建立的 `zh` 字典为准，稿与实现任一侧偏离字典都算未对齐
  - 稿的结构与布局归 1.4、文案归本票：实现偏离设计稿 → 按稿就地改实现并复跑该屏 UI 断言；稿的文案与 3.3 字典不符 → 本票按字典改该屏文案并复跑该屏断言（承接 6.3 的「先更新稿再改实现」）；稿的结构或布局本身有缺陷 → 标 `MANUAL_VERIFY_REQUIRED` 并把差异登记 `docs/todo/<YYYY-MM-DD>-<主题>.md`，回传控制器裁决是否新增改稿票
  - 可观察完成：`task-back/design-alignment.md` 落盘，列出每屏对齐与否，未对齐项均有去路
  - _Boundary: SettingsCard, 设计稿文案_
  - _Requirements: 6.3_

- [x] 4.3 端到端冒烟：真实连一次 Open Design
  - 执行期人工前置（不计入本 feature 交付）：`pnpm -r build` 后按仓内 `scripts/install-local.mjs` 的做法 `dsh plugin --profile <p> add <包路径>`，并记下撤回方式
  - 前置：本机 Open Design 正在运行且可导出配置。若不在运行，记录 `MANUAL_VERIFY_REQUIRED` 并说明缺什么，不阻断收尾校验的其它项
  - 粘贴真实配置并保存，确认工具以 `mcp__open-design__` 前缀出现在会话中；触发一次连接测试
  - 可观察完成：冒烟记录落盘 `task-back/e2e-smoke.md`，写明工具前缀、本次探测返回的工具数（与当次输出逐字一致，不写死数字）与耗时；未运行 Open Design 时该文件同样落盘并标 `MANUAL_VERIFY_REQUIRED` 与所缺条件
  - _Boundary: PluginEntry, Probe, SettingsCard_
  - _Requirements: 3.1, 4.1_

- [x] 5. 收尾：特性级校验
- [x] 5.1 全量套件与覆盖矩阵
  - 只跑 `pnpm check:all`（AGENTS 的提交前门禁；其 test 步即 `pnpm -r test` 全量），输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码（同一套件不跑两遍）
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3_

- [x] 5.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 5.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- 提交批次：1.2/1.3/1.5/1.8 合并为一次提交（`85cd262`）。原因：新包一进 workspace，pre-commit 的 `check:all` 就会跑 `check:repo`，而 `R-2-CM-PKG-2`（包内 README）/`R-2-CM-PKG-6`（limits）/`R-1-HS-CFG-1`（`Config` 再导出）在新包未补齐前恒红，任何中间提交都被钩子拒绝；此后全量门禁只在三处落地后才可能全绿。
- 1.2 期已跑过一次非 frozen `pnpm install`（否则 `pnpm -r build` 因新包缺 node_modules 整体失败）；`pnpm-workspace.yaml` 因此新增 4 条 `minimumReleaseAgeExclude` 上游预发布豁免，属预期副作用。
- 三个上游包的区间下界取 registry `dist-tags.next` = `0.2.2-rc.4`；`latest` 分别是 `0.0.1-rc.1` / `0.2.2-rc.2`，不可用作下界（见 `task-back/api-findings.md` 第八项）。
- 子代理回执落点：派发 prompt 里只写相对路径 `task-back/<file>.md` 时，子代理会写到**仓根** `task-back/`；必须给绝对路径 `<spec>/task-back/<file>.md`（1.6 实际踩到，补 `1efa0e2` 修正）。
- 提交前若 `fmt:check` 报新包 `README.md`，用 `node_modules/.bin/oxfmt <file>` 就地格式化后再提交；`pnpm fmt` 会波及全仓。
- 收口后追加：上游三包（`dsh-mcp-client` / `dsh-mcp-manager` / `dsh-host-webserver`）的 `0.2.2-rc.2` 与 `0.2.2-rc.4` 的 `lib/` 逐字节相同，包差异仅内部依赖跟版（client 的 `dsh-util-values`、manager 的 `dsh-timeout`）。因此 peer 下界由 rc.4 收窄到 rc.2 不引入任何未验证 API（提交 `ea02a6a`）；本机宿主 `0.2.2-rc.2` 下 `dsh plugin add` 的兼容性阻断随之解除。
- 收口裁决：不做 profile 级运行期冒烟（用户 2026-11-18 决定），特性以 `MANUAL_VERIFY_REQUIRED` 交付；设计稿 7 条遗留维持 `docs/todo` 登记。
