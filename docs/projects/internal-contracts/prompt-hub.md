# 内部契约：dsh-prompt-hub

> 定位：提示词库插件 `dsh-prompt-hub` 的内部实现与契约细节——词库文件与存储格式、host 路由与错误面、配置与设置卡内部契约、客户端行为与面板/剪藏内部契约、六面布局与包内结构、源码与测试布局。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 词库文件与存储

- **文件路径**：`$DSH_HOME/prompt-hub/prompts.json`。`$DSH_HOME` 由共享包 `resolveDshHome(env)` 解析（缺省 `~/.dsh`，支持 `DSH_HOME` 环境变量覆盖，常量 `DSH_HOME_ENV` / `DSH_HOME_DIR_NAME` 取自共享包）；路径解析在
  `src/host/behaviors/store.ts` 的 `resolvePromptHubDir` / `resolvePromptStorePath`，目录不存在时不创建，创建只发生在 `save`。
- **文档格式**：`{ "version": 1, "entries": [ ... ] }`（`PROMPT_HUB_DOCUMENT_VERSION = 1`，2 空格缩进、末尾补换行）；未知 `version` 按损坏处理，不猜测、不迁移。`entries` 按 `updatedAt` 降序存盘。
- **读取三分类**（`load()` 永不抛错）：`ok`（成功解析，个别条目形状不符或字段级校验不过被逐条丢弃并计 `dropped`）、`missing`（`ENOENT`：空词库 + `path`）、`corrupt`（JSON 解析失败、非对象、`version` 不符、`entries` 非数组、或其它读取错误如 `EACCES` / `EISDIR`：空词库 + `path`）。
- **原子写入**：写前若现有文档损坏，先把原文件重命名为 `<file>.corrupt-<ISO 时间戳>`（`:` 与 `.` 换成 `-`）保留，不覆盖；随后整份文档交共享 `writeFileAtomic`（建父目录 → `.tmp-<pid>` 写入 → fsync → rename）。任一阶段失败抛
  `StoreWriteError`（`code = 'store-write-failed'`、`path` 为目标数据文件、`operation: 'mkdir' | 'write' | 'sync' | 'rename'`）。store 与编排服务各持一条进程内写队列，写操作串行。
- **条目形状与归一**（`src/shared/prompt-entry.ts` 的 `PromptEntry` / `normalizeEntry`）：`id` 由编排层用 `crypto.randomUUID()` 生成，稳定唯一；`title` 可为空串、修剪后按码点截到 200；`body` 非空、修剪后按码点截到 20000（截断记入 `truncated`）；`tags` 至多
  10 个、单个至多 24 字符，输入可为一整行字符串或字符串数组，按 `/[\s,，]+/u` 拆分、修剪、丢空段、去重保序，超限只报字段级错误不做静默裁剪；`source` 可选 `{ role?: 'user' | 'assistant', capturedAt: string }`；`createdAt` / `updatedAt` 为 ISO 8601，`updatedAt`
  单调不减。`displayTitle` 为标题非空取标题、否则取正文首行前 40 码点，纯派生不落盘。字段级错误：`{ field: 'body', reason: 'empty' }`、`{ field: 'tags', reason: 'too-many' | 'tag-too-long', limit }`。

## 2 host 路由与错误面

host 半区入口 `src/host/index.ts`：`inject = ['webServer']`，从模块根再导出 `Config`（loader 由此读配置 schema）；`apply` 内装配 `createPromptStore()` 与 `createPromptService({ store })`，并把未预期异常日志接缝接到可选
`ctx.logger.warn`（只记端点与错误类名，不记异常原文与请求体）。`webServer` 缺席时安静退化不抛错；路由在 `ctx.effect` 中注册并随 disposer 卸载。host 路由不消费任何配置项。

路由路径唯一真源是 `src/shared/protocol.ts` 的 `PROMPT_HUB_API = { prompts: '/api/dsh-prompt-hub/prompts' }` 与派生函数 `promptByIdPath(id)`（`/api/dsh-prompt-hub/prompts/<encodeURIComponent(id)>`）。

| 方法 / 路径                              | 匹配   | 作用                                                                                                           |
| ---------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------- |
| `GET /api/dsh-prompt-hub/prompts`        | exact  | 列表：`{ entries }`；数据面降级时追加 `degraded: 'missing'                                                     | 'corrupt'`与`path` |
| `POST /api/dsh-prompt-hub/prompts`       | exact  | 新增：body 形状 `title?` / `body`（必填 string）/ `tags?` / `source?`，成功回 `{ entry }`                      |
| `PATCH /api/dsh-prompt-hub/prompts/:id`  | prefix | 更新：可带 `title?` / `body?` / `tags?`（缺省字段不改，显式空串清空该字段；不含 `source`），成功回 `{ entry }` |
| `DELETE /api/dsh-prompt-hub/prompts/:id` | prefix | 删除：成功回 `{ removed: true }`；未知 id 404，无回收站、不可恢复                                              |

- 集合端点先于单条端点注册（`prefix /prompts` 也匹配集合路径本身）；单条端点表外方法落入非破坏性的更新分支（`HEAD` 等不误触删除）。
- 守卫流水线（`src/host/routes/route-face.ts` 的 `makeGuardedRoute`）：信任围栏（`guardRoute`，仅放行本部署权威，失败 403 `loopback-denied`）→ body 解析与形状校验（`readObjectBody`，空 / 坏 JSON / 非对象 / 形状不符 → 400 `body-invalid`）→ 业务分派 →
  200 JSON 或错误信封；未预期异常统一 500 `internal`，日志只记 `dsh-prompt-hub 未预期异常 @ <path> stage=dispatch type=<错误类名>`。请求处理带 `AbortSignal`（客户端在响应写完前断开即 abort）。
- **错误信封**：`{ error: { code, detail? } }`，由共享 `createRouteErrorWriter(PROMPT_HUB_STATUS_BY_CODE)` 按满键状态表写出。协议错误码封闭联合 8 个：`loopback-denied`（403）、`body-invalid`（400）、`invalid-entry`（400，`detail.fields`
  为字段级错误数组）、`not-found`（404）、`store-write-failed`（500，`detail.path` / `detail.operation`）、`network`（502）、`unknown`（500）、`internal`（500）。其中 `network` / `unknown` 由 client 取数面归一产生，host 路由只产出其余六码。
- 业务编排 `src/host/behaviors/prompt-service.ts`（`list` / `create` / `update` / `remove` 唯一落点）：`list` 按 `updatedAt` 降序（无法解析时间戳时退化为字符串比较）；`create` 先校验再读盘，时间戳取 `max(本次时钟, 既有最大 updatedAt)`；`update` 先合并再校验，
  未知 id 回 `not-found`；`remove` 未知 id 回 `not-found`，整份写回剩余条目；`StoreWriteError` 映射为 `store-write-failed`，其余异常上抛（由路由转 `internal`）。校验只经 `normalizeEntry`，服务层不另立判空 / 判限。

## 3 配置与设置卡内部契约

- **schema 与默认值真源**：`src/host/behaviors/config.ts` 的 `Config` 为三键 schema：`promptButtonEnabled` 与 `clipButtonEnabled` 为布尔、`clipAnchorDirection` 为 `up` / `down` / `left` / `right` 四向联合，叶子全部标 `volatile`，默认值逐键取自 `CONFIG_DEFAULTS`。该文件不得被
  `src/client/**` 以任何形式引用（含 `import type`）。默认值唯一真源是 `src/shared/config.ts` 的 `CONFIG_DEFAULTS`（`promptButtonEnabled: true`、`clipButtonEnabled: true`、`clipAnchorDirection: 'down'`）；四向取值常量 `CLIP_ANCHOR_DIRECTIONS` 与守卫 `isClipAnchorDirection` 在 `src/shared/clip-anchor.ts`，方向类型 `ClipAnchorDirection` 在 `src/shared/types/clip-anchor.ts`（`src/shared/config.ts` 与 `src/shared/types/config.ts` 只保留文件契约允许的 `ENTRY_ID` / `CONFIG_DEFAULTS` 与 `ConfigValues` / `Config`），schema、字段表与开关判定都指向它们。
- **命名空间与身份**：配置命名空间 = profile 条目 id `heavenzhen999-dsh-prompt-hub`（`cordis.patch.yml` 插入行 `id:`），client 侧常量 `NS = 'heavenzhen999-dsh-prompt-hub'`（`src/client/i18n/index.ts`），两者不是一回事。
- **配置页注册**：`src/client/components/settings/register.ts` 的 `registerSettingsCard` 走共享 `registerBundleConfigPage`
  （跨包槽契约见 [配置页整包配置槽契约](../配置页整包配置槽契约.md)）：`packageName = '@heavenzhen999/dsh-prompt-hub'`（槽 key 逐字取包名）
  、`namespace = NS`、`fields = FIELDS`、`card = SettingsCard`；注册项不带 `order`，卡序由宿主决定。注册在 `ctx.effect` 内且不随按钮开关摘除（开关关闭后设置卡仍可把按钮重新打开）；宿主缺 `configForms` 时仍按字段默认值成页。
- **字段表**：`src/client/components/settings/fields.ts` 的 `FIELDS = [PROMPT_BUTTON_FIELD, CLIP_BUTTON_FIELD, CLIP_ANCHOR_FIELD]`：前两项为 boolean（字段 `promptButtonEnabled`、`clipButtonEnabled`，默认值各取 `CONFIG_DEFAULTS` 同名键），第三项为 select（字段 `clipAnchorDirection`，四项选项顺序取自 `CLIP_ANCHOR_DIRECTIONS`，默认 `down`，选项文案键取本包字典）。
- **设置卡**：`settings-card.tsx` 遍历 `FIELDS`，用共享 `SettingsFieldRow` 渲染三行，并复用共享 `booleanOnlyFieldRowLabels` 取复位 / 非法值文案（根标记 `data-prompt-hub-settings-card`）；布尔行把编辑值转成 `next === 'true'`，下拉行转成字符串交给 `actions.edit`，每行常驻「恢复默认」且不显示「已覆盖」。编辑只改草稿，保存唯一入口是宿主配置页底部操作行；设置卡不按运行环境隐藏任一项。
- **配置读取**：`src/client/components/settings/switches.ts` 的 `readPromptHubConfig(scope)` 读 `scope.getSnapshot()`，仅 `status === 'ready'` 时取对象；scope 缺席、快照抛错、值缺失或类型不符时逐项回落 `CONFIG_DEFAULTS`（布尔值非布尔回落默认 `true`，方向经 `isClipAnchorDirection` 校验、非四向回落 `down`）；读取只调 `getSnapshot()`，不写配置。client 组合根用 `readPromptHubConfig` 读取三项，经 `attachGatedSlot` 与 scope 订阅同步挂摘。

## 4 客户端行为与面板 / 剪藏内部契约

- **组装根** `src/client/index.ts`：`inject = ['locale', 'slots', 'configForms']`；`locale` 缺席直接返回，否则在 `ctx.effect` 内 `registerPluginLocale(locale, NS, { zh, en })` 并持有返回的 disposer（避免命名空间残留导致重装时
  `already has locale`）；`slots` 缺席时保留字典、跳过其余；`configForms.get(NS)` 取设置 scope（要求有 `getSnapshot`）；`createClientShares({ t })` 提供取数面、面板状态与槽位参数；启动即 `refresh()`；设置卡经独立 `ctx.effect` 注册；按钮槽经
  `attachGatedSlot` 按 `promptButtonEnabled` 门控；剪藏入口经 `attachGatedSlot` 按 `clipButtonEnabled` 实时挂摘，按 `isDesktopRuntime()`（`'dshDesktop' in globalThis`）分流且两路互斥：桌面端不挂网页浮标，读取可选 `uiConversation` 后注册固定 id `prompt-hub-clip` 的右键消费者与 `conversation.chat.text-interaction` keyed surface（槽名取共享常量、key 同 id；缺服务返回 noop、不注册槽、不抛错），`saveClipText` 以 `{ text, role: null }` 调剪藏引擎，引擎侧 `clearSelection` / `dismiss` 为 no-op，成功收尾只由 surface 调用宿主能力并恰好一次；网页端挂载 `mountClipAction` 浮标并读取 `clipAnchorDirection`，scope 变化时调用已挂载浮标 `recompute`，不注册桌面入口。`sessions` / `conversation` 为可选服务，经 `ctx.get(name)` 读取，不写入 `inject`。
- **取数面** `src/client/behaviors/api.ts`：`createPromptHubApi({ fetchImpl? })` 暴露 `list` / `create` / `update` / `remove` 四个薄函数，路径取自 `PROMPT_HUB_API` 与 `promptByIdPath`；失败归一为
  `PromptHubApiError { kind, code, key }`，`kind` 六族 `network | guard | write-failed | invalid | not-found | failed`（`KIND_BY_CODE` 满键映射）；HTTP 状态兜底 `CODE_BY_STATUS`：400 → `body-invalid`、403 →
  `loopback-denied`、404 → `not-found`、502/503/504 → `network`，其余 `unknown`；信封里的码只认封闭联合内取值。`decodeLibrary` 对任一行形状不符整份判契约失败（`unknown`），不静默丢行；`degraded` 只认 `missing` / `corrupt`，收成
  `PromptHubDegrade { kind: 'degraded', reason, path, key }`；`refresh` 取数失败时写入 `reason: 'unavailable'`、空 `path` 与 `KEY.emptyLoadFailed` 的可读降级态。
- **删除确认**：删除先弹宿主 `@deepseek-ai/dsh-client-ui-primitives` 的 `Modal`（headless 承载既有正文与按钮顺序；`data-modal-autofocus` 标在「取消」，遮罩、焦点捕获与 Esc 归宿主），见 `src/client/components/panels/delete-confirm-modal.tsx`。
- **面板状态** `src/client/behaviors/panel-state.ts`：`createPanelState()` 维护快照 `{ open, filter: { query, tags }, form: PromptHubFormTarget | null, entries, degraded }`，`form.entry === null` 表示新建、非空表示编辑该条；
  动作 `setOpen`（关闭时清 `form`）、`setQuery`、`toggleTag`、`clearFilter`、`setForm`、`setEntries`；内容不变（引用相同）时不通知，订阅者在遍历前拷贝。
- **筛选与空态** `src/client/components/panels/filter.ts`：关键词 `trim().toLowerCase()` 后命中标题或正文子串；标签要求条目全部具备（精确匹配）；`resolveListState` 给出 `empty: 'no-entries' | 'no-match' | 'none'`。
- **锚点** `src/client/behaviors/panel-anchor.ts`：只从浮层槽条目自渲染的探针元素读矩形（`getBoundingClientRect` 的左缘、宽度、上缘），不查宿主私有标记、不读宿主 CSS 变量；探针缺失、宽度不为正或数值非有限时 `measure()` 返回 `null` 且面板不渲染。`subscribe` 监听 window 的
  `resize`、捕获阶段 `scroll` 与探针及父容器的 `ResizeObserver`，rAF 合并后回调，返回退订函数。浮层条目挂载与探针渲染见 `src/client/components/panels/prompt-hub-overlay.tsx`（注册进 `conversation.input.overlay`，order 12）。
- **按钮槽注册** `src/client/components/panels/register.ts`：槽名取共享 `CONVERSATION_INPUT_LEFT_SLOT`（`conversation.input.left`）；`id = 'prompt-hub'`、`order = 12`（`PROMPT_HUB_BUTTON_ID` /
  `PROMPT_HUB_BUTTON_ORDER` 在
  `prompt-hub-launcher.tsx`）；`locale = NS`；`inject: (sessionId) => ({ onReturnFocus: resolveReturnFocus(ctx, sessionId) })`；
  `ctx.slots.inject(CONVERSATION_INPUT_LEFT_SLOT, () => ctx.slots.register(meta, component))`。组件经 `seat.useInput(s => s.draft)` 读草稿；关闭面板时回焦优先 composer 内输入元素，可选服务缺席时退到 DOM 回焦。
- **剪藏入口与建档** `src/client/components/panels/clip-action.ts` / `clip-action-capture.ts` / `clip-interaction.ts` / `prompt-hub-clip-action.tsx`：网页端浮标选区三个点（起止容器与共同祖先）都须在 `[data-conversation-scroll]` 内，且排除 `[data-composer-seat]`、`[data-composer-card]`、
  `[data-prompt-hub-surface]`；浮标为 `<button>`，带 `data-prompt-hub-surface` 与 `data-testid="prompt-hub-clip-action"`，`position: fixed`、`z-index: 995`；按 `clipAnchorDirection` 四向落点（默认下），首选方向放不下先试对侧，仍放不下则夹回视口并保持完整可见（边距 8px），渲染时读元素实测宽高、测量无效时用本地回退宽高；监听 `document` 的
  `selectionchange` 与捕获阶段 `scroll`；`recompute` 空选区即摘节点，`dismiss` 清状态，`dispose` 摘监听与节点。桌面端 `clip-interaction.ts` 只在右键且 `readText()` 非空时阻止默认并打开 surface，`prompt-hub-clip-action.tsx` 渲染「存为提示词」操作项、阻止指针按下丢选区、busy 防重、仅保存成功时调宿主 `clearSelection` 与 `dismiss`（失败保持打开），不自行注册 document 关闭监听；桌面端来源角色不可判定时只传 `role: null`，条目只记录采集时间。点击建档正文上限 8000 码点（`CLIP_BODY_MAX_LENGTH`），标题取正文首个有内容行前 40 码点，标题、正文与截断事实由 `ClipDraft` 打包；提示由 `clip-action-toast.tsx`
  渲染，成功 / 截断 3 秒、错误 6 秒自动收起，宿主节点带 `data-prompt-hub-surface`；建档成功后刷新词库。桌面端成功收尾与选区清理只由 surface 执行，引擎侧传 no-op 避免双重清理；剪藏入口受 `clipButtonEnabled` 开关实时门控，两环境行为只由当前运行环境、该开关与（网页端）锚点方向决定。
- **国际化**：`src/client/i18n/index.ts` 的 `NS`、`KEY`、`zh` / `en` 字典与 `ERROR_KEY_BY_CODE` 满键映射；`zh` / `en` 以 `satisfies Record<PromptHubKey, string>` 锁键集，用户可见文案一律取字典，不写死在组件里；`SHELL_TEXT_ZH` /
  `SHELL_TEXT_EN` 的复位与非法值文案取自共享词典。

## 5 六面布局与包内结构

本仓包内按六面布局组织：`src/client/`（浏览器侧面）、`src/host/tools/`（模型工具面）、`src/host/commands/`（人类命令面）、`src/host/routes/`（host 路由面）、`src/host/behaviors/`（host 逻辑与 IO 面）与 `src/shared/`（两侧共用类型、常量与无 IO 纯函数）。本包实现其中
`client/`、`routes/`、`behaviors/`、`shared/` 四面；`tools/`、`commands/` 两面为空——不提供模型工具与人类命令。`src/host/index.ts` 只做 `Config` 原样再导出与 host 装配；`src/index.ts` 是只做 `export * from './host/index.ts'` 的根代理；`src/client/index.ts` 是浏览器半区最终接线。

- **`src/host/index.ts`**
  - 职责：host 组合根：装配 store → service → routes，并在 `ctx.effect` 内注册路由
- **`src/index.ts`**
  - 职责：根代理，只做 `export * from './host/index.ts'`
- **`src/host/behaviors/`**
  - 职责：`config.ts`（schema）、`store.ts`（词库 JSON 读写与路径）、`prompt-service.ts`（校验与编排）
- **`src/host/routes/`**
  - 职责：`index.ts`（面清单，集合先于单条）、`prompts.ts`（集合端点）、`prompt-item.ts`（单条端点）、`shared/`（守卫流水线与共用校验助手）
- **`src/shared/`**
  - 职责：`config.ts`（`ENTRY_ID` / `CONFIG_DEFAULTS`）、`clip-anchor.ts`（四向常量与守卫）、`types/config.ts`（`ConfigValues` / `Config`）、`types/clip-anchor.ts`（`ClipAnchorDirection`）、`types/index.ts`（类型出口）、`prompt-entry.ts`（条目形状与归一纯函数）、`protocol.ts`（路由常量、DTO 与错误码）、`record.ts`（记录收窄）
- **`src/client/`**
  - 职责：`index.ts`、`behaviors/`（`api.ts` / `panel-state.ts` / `panel-anchor.ts` / `environment.ts` / `shares.ts`）、`panels/`（按钮、面板、表单、筛选、网页剪藏浮标与建档、桌面文本交互与 surface、提示及各自 CSS Module）、`settings/`（注册、字段表、开关读取、设置卡）、`i18n/index.ts`、`contracts/css-modules.d.ts`
包根另有 `cordis.patch.yml`（web profile 插入行，`id: heavenzhen999-dsh-prompt-hub`、`name: '@heavenzhen999/dsh-prompt-hub'`）、`locale/zh.json` 与 `locale/en.json`（locale 元数据标题「提示词库」/「Prompt library」与描述，由
`tests/locale-meta.spec.ts` 守护）、`tsconfig*.json`、`tsdown.config.ts`、`vitest.config.ts`。

## 6 源码与测试布局

- **入口与共用面**：`packages/dsh-prompt-hub/src/host/index.ts`、`src/index.ts`（根代理）、`src/client/index.ts`；`src/shared/config.ts`、`src/shared/clip-anchor.ts`、`src/shared/types/config.ts`、`src/shared/types/clip-anchor.ts`、`src/shared/types/index.ts`、`src/shared/prompt-entry.ts`、`src/shared/protocol.ts`、`src/shared/record.ts`。
- **host 行为**：`src/host/behaviors/config.ts`（`Config` schema）、`src/host/behaviors/store.ts`（`createPromptStore`、`StoreWriteError`、`resolvePromptStorePath`）、
  `src/host/behaviors/prompt-service.ts`（`createPromptService`）。
- **路由**：`src/host/routes/index.ts`（`makeRoutes`）、`src/host/routes/prompts.ts`、`src/host/routes/prompt-item.ts`、`src/host/routes/route-face.ts`（`makeGuardedRoute`、`writePromptHubError`、
  `PromptHubRouteError`）、`src/host/routes/prompt-face.ts`（`PromptsRouteDeps`、`toDraft`、`pickByMethod`、`promptErrorToRoute`）。
- **client**：`src/client/index.ts`（`apply`、`createClientShares`、`ClientShares`）、`src/client/behaviors/api.ts`、`src/client/behaviors/panel-state.ts`、`src/client/behaviors/panel-anchor.ts`、`src/client/behaviors/environment.ts`、`src/client/behaviors/shares.ts`、
  `src/client/components/panels/register.ts`、`src/client/components/panels/prompt-hub-launcher.tsx`、`src/client/components/panels/prompt-hub-overlay.tsx`
  `src/client/components/panels/prompt-hub-panel.tsx`、
  `src/client/components/panels/delete-confirm-modal.tsx`、`src/client/components/panels/entry-form.tsx`、`src/client/components/panels/filter.ts`、`src/client/components/panels/clip-action.ts`
  `src/client/components/panels/clip-action-capture.ts`、
  `src/client/components/panels/clip-action-toast.tsx`、`src/client/components/panels/clip-interaction.ts`、`src/client/components/panels/prompt-hub-clip-action.tsx`、`src/client/components/settings/register.ts`、`src/client/components/settings/fields.ts`、`src/client/components/settings/switches.ts`
  `src/client/components/settings/settings-card.tsx`、
  `src/client/i18n/index.ts`、各组件同目录 `.module.css` 与 `src/client/contracts/css-modules.d.ts`。
- **测试基座**：`packages/dsh-prompt-hub/vitest.config.ts`；测试镜像 `src/` 布局，需要 DOM 的 spec 用文件头 `// @vitest-environment jsdom` 切换，`tests/stubs/ui-primitives.ts` 为替身。测试命令 `pnpm -C packages/dsh-prompt-hub test`
  跑全包（`-- <name>` 过滤不生效）。
- **测试目录**：`tests/host/behaviors/`（`config` / `prompt-service` / `store`）、`tests/host/routes/prompts.spec.ts`、`tests/shared/prompt-entry.spec.ts`、`tests/index.spec.ts`、`tests/client/`（
  `behaviors/api.spec.ts`、`behaviors/environment.spec.ts`、`behaviors/panel-anchor.spec.ts`、`behaviors/panel-anchor-source.spec.ts`、`behaviors/panel-state.spec.ts`、`behaviors/smoke.spec.ts`、`i18n/locales.spec.ts`、
  `panels/clip-action.spec.ts`、`panels/clip-action.spec.tsx`、`panels/clip-action-source.spec.ts`、`panels/clip-interaction.spec.ts`、`panels/prompt-hub-clip-action.spec.tsx`、
  `panels/entry-form.spec.tsx`、`panels/filter.spec.ts`、`panels/prompt-hub-launcher.spec.tsx`、`panels/prompt-hub-launcher-source.spec.ts`、`panels/prompt-hub-overlay.spec.tsx`、`panels/prompt-hub-overlay-source.spec.ts`、
  `panels/delete-confirm-modal.spec.tsx`、`panels/register.spec.ts`、`panels/prompt-hub-panel.spec.tsx`、`settings/fields.spec.ts`、`settings/settings-card.spec.tsx`、`settings/register-render.spec.ts`、`settings/switches.spec.ts`）、
  `tests/faces-layout.spec.ts`（六面布局与同目录 CSS 配对）、`tests/locale-meta.spec.ts`、`tests/stubs/ui-primitives.ts`。与 `limits` 相关的已知失效面见 [docs/limits/prompt-hub.md](../../limits/prompt-hub.md)。
