# 差距分析：20261219-open-in-editor-flat-catalog

> 分析对象：`.kiro/specs/20261219-open-in-editor-flat-catalog/requirements.md`（`requirements.generated=true`，`requirements.approved=false`，本分析按当前需求草稿继续）。
> 范围：仅 `packages/dsh-open-in-editor` 及必要的依赖/文档收口。分析方法遵循 `.kiro/settings/rules/gap-analysis.md`。

## 1. 现状调查

### 1.1 关键资产

| 资产 | 当前职责 | 与需求的差距 |
| --- | --- | --- |
| `src/shared/editor-catalog.ts` | 名册顺序、分组标记、平台定位器与启动参数真源；当前 34 项（官方 34 项去 `terminal`、`vscode` 前置于 `cursor`、末位 `qoder`） | `Missing`：缺官方 `terminal` 项与官方顺序；多出 `group` / `EditorGroup` / `TERMINAL_FAMILY` 等分组元数据；`qoder` 位置需保留在官方 34 项之后。`Constraint`：`Locator` 联合当前无官方的 `fixed` 形态，`terminal` 需决定走 `app` 根扫描还是扩 `Locator` |
| `src/shared/protocol.ts` | `OPEN_IN_EDITOR_API` 路由常量、`BuiltinEditorStatus`/`OpenEditorsPayload`、打开与错误契约 | `Missing`：条目无 `default`/`icon`；仍有独立 `icons` 路由常量 |
| `src/host/routes/editors.ts` | `GET /editors`：只做 `editorRuntime.detect()` 并透出 `id/name/resolved` | `Missing`：不读默认项，不内联图标；返回原始探测结果，未接入最终列表数据 |
| `src/host/routes/icons.ts` + `src/host/behaviors/icons.ts` | 独立图标路由与按 id 缓存的 `IconPayload { bytes, contentType }` 提取 | `Constraint`：需从 HTTP 独立路由改为由列表响应消费；`IconStore.load` 已缓存成功/失败，可直接复用 |
| `src/host/routes/open-editor.ts` | `POST /open-editor` 校验并启动；成功后无持久化动作 | `Missing`：成功后未记录“最近成功打开” |
| `src/host/behaviors/editors.ts` / `locator.ts` | 三平台定位与运行时；无跨请求缓存 | `Constraint`：实时探测语义保持不变；`terminal` 定位需匹配官方始终已装口径 |
| `src/client/menu/editors-api.ts` | fetch `/editors`、过滤名册 id、模块级非空结果缓存、`openEditor`、独立 `iconUrl()` | `Missing`：不消费 `default`/`icon`；图标仍拼 `/icon/<id>` 独立请求。`Constraint`：模块缓存需在打开成功后更新或失效 |
| `src/client/menu/visible-editors.ts` | 组内去重、默认项选择（`localStorage` 键 `dsh.open-in-editor.openInApp.lastApp`）与三处复用结算 | `Missing`：分组/本地记忆需整体移除；`resolveVisibleEditors` 的默认项逻辑由服务端 `default` 取代 |
| `src/client/menu/open-in-app-menu.tsx` / `open-in-app-menu-seat.tsx` | 菜单挂载探测、默认项、行渲染、复制目录、`editorRows` 开关与设置订阅 | `Constraint`：行渲染改吃最终列表与内联 data URI；删除 `editorRows` 设置依赖；打开成功后同步默认标记 |
| `src/client/menu/workspace-menu-contribution.ts` | 工作区「…」菜单贡献；每项 `EditorIcon`、默认态图标与记忆写入 | `Constraint`：应用 `default` 与内联图标；移除本地记忆写入；仍要保留全部应用行与复制目录行 |
| `src/client/menu/register.ts` | 设置读面：`readShowMenuItems`、`readWorkspaceMenuConfig`（含 `showWorkspaceEditorRows`）与槽 meta | `Missing`：需删除 `showWorkspaceEditorRows` 读面并收敛为两项设置 |
| `src/host/behaviors/config.ts` + `src/shared/config.ts` | 三个 `.volatile()` 布尔配置与默认值真源 | `Missing`：需删除 `showWorkspaceEditorRows` |
| `src/client/settings/open-in-editor-fields.ts` / `open-in-editor-settings-card.tsx` | 三字段设置卡与第三项联动禁用逻辑 | `Missing`：需改为两字段、移除联动与对应文案键 |
| `src/client/i18n/index.ts` | zh/en 字典：三配置项文案与 app 产品名 | `Missing`：缺 `app.terminal` 文案；需删第三项相关键。`Unknown`：是否新增 `terminal` 专属线稿（`icon-paths.ts` 当前无 `terminal`） |
| `src/client/menu/icon-paths.ts` | 随包线稿路径表；当前覆盖旧 34 项（含 `qoder`，无 `terminal`） | `Missing`：恢复 `terminal` 后其失败兜底是复用通用图形还是补专属线稿需设计决定 |
| `src/index.ts` | 组装 `EditorRuntime`/`IconStore`、OR 门注册/摘除三条路由、监听 `load` volatile 事件 | `Missing`：需接入 `storageDomain` 惰性服务与关停生命周期；无 `storageDomain` 注入依赖 |
| `package.json` + 文档面 | 当前依赖仅 `@deepseek-ai/schemastery`；`docs/limits/open-in-editor.md`、`README.md`、`docs/projects/内部契约-open-in-editor.md` 描述旧口径 | `Missing`：尚无 `@deepseek-ai/dsh-storage-domain` / `zod` 依赖声明；三份文档均需同步（含图标独立路由、34 项名册、默认项本地记忆、三配置项与分组文案） |

### 1.2 可复用模式与约定

- **实时探测**：`EditorRuntime.detect()` 每请求新建 locator pass，不缓存结果；本需求不改这一语义。
- **图标提取缓存**：`makeIconStore(runtime)` 已按 editor id 缓存成功与失败的提取 promise，失败返回 `null`；内联 data URI 可直接基于 `IconStore.load` 复用。
- **storageDomain 先例**：本仓 `packages/dsh-cost-panel/src/host/behaviors/storage-domain.ts` 已使用 `@deepseek-ai/dsh-storage-domain` 的 `defineDomain` / `domainTable`（zod record schema），通过 `ctx.get('storageDomain')` 惰性读取、服务缺席 fail-open，并在 `ctx.effect` / 生命周期结束关闭句柄；`packages/dsh-cost-panel/package.json` 将该依赖放在 `dependencies`/`devDependencies`/`peerDependencies`（具体以仓库 manifest 规范为准）。宿主基础组合 `packages/bundle/base/cordis.patch.yml` 已挂载 `storage-domain` 服务。
- **测试约定**：每路由/行为按 `tests/host/routes|behaviors`、`tests/client/menu|settings`、`tests/shared` 镜像组织；当前 `tests/client/menu` 下有 `visible-editors.spec.ts`、`editors-api.spec.ts`、`icon.spec.tsx`、`open-in-app-menu.spec.tsx`、`workspace-menu-contribution.spec.ts`、`service-face.spec.tsx`、`register.spec.ts`、`context-menu-icons.spec.tsx` 等，`tests/host/routes` 有 `icons.spec.ts`、`editors.spec.ts`，`tests/shared/editor-catalog.spec.ts` 钉死旧 34 项顺序/分组/无 `terminal` 等不变量。全仓测试引用旧字段/记忆键/分组逻辑约 62 处，需与实现同批改写。
- **配置与界面约定**：设置卡走共享 `registerBundleConfigPage`（`plugins.bundle.config` 槽）；字段仅剩两项后卡内不再需要从属禁用逻辑；`openInEditorMenu` 服务面被 `dsh-git-worktree` 复用，消费方只传四个 props（`path/sessionId/showCopyPath/onError`），不依赖 `editorRows` 开关。
- **文档/版本约定**：`docs/limits/open-in-editor.md`、`packages/dsh-open-in-editor/README.md`、`docs/projects/内部契约-open-in-editor.md` 均记录当前行为；版本 lockstep 位置见 `docs/limits/open-in-editor.md`。

## 2. 需求可行性分析

### 2.1 需求-资产映射与差距标签

| 需求 | 资产 | 差距与标签 |
| --- | --- | --- |
| 1 名册对齐官方 + 无分组 | `editor-catalog.ts`、`visible-editors.ts`、客户端两处菜单、`open-in-app-menu` 服务面、文案/线稿 | `Missing`：官方 34 项顺序与 `terminal` 条目、移除分组元数据与可见行去重、补 `terminal` 文案/兜底线稿；`Constraint`：`terminal` 的 macOS 固定口径与 `Locator` 模型取舍 |
| 2 默认项服务端持久化与 `default` | `protocol.ts`、`editors.ts` 路由、`open-editor.ts`、`client/menu/*`、`index.ts`、`storageDomain` 依赖 | `Missing`：领域记录、打开成功写入与读取、条目 `default` 字段、前端成功后更新、移除 localStorage；`Unknown`：存储写入失败/句柄并发/缓存失效策略；`Constraint`：无 `storageDomain` 时 fail-open、不写 `console.error` |
| 3 图标内联与路由退役 | `icons.ts`（behavior）、`icons.ts`（route）、`editors.ts`（route）、`protocol.ts`、`editors-api.ts`、`open-in-app-menu` 图标渲染 | `Missing`：IconPayload → data URI、条目 `icon` 字段、删除独立路由与客户端 `iconUrl`；`Unknown`：大响应/多图标并发提取的等待策略；`Constraint`：无图标时保持 `null` 与现有线稿兜底 |
| 4 配置项收缩与工作区开关 | `config.ts`、`shared/config.ts`、`fields.ts`、settings card、`i18n`、`register.ts`、`client/index.ts`、`open-in-app-menu.tsx` | `Missing`：删除 `showWorkspaceEditorRows` 及联动禁用逻辑，工作区贡献仅看 `showWorkspaceMenu`；`Constraint`：旧配置键残留不得报错、设置卡在两个开关关闭后仍可访问、复用菜单不再有 `editorRows` 开关 |
| 5 兼容、文档与版本 | 全包测试、三份文档、`package.json`/`src/version.ts`/`tests/version.spec.ts` | `Missing`：测试改钉新行为（去分组、在线默认/图标、无图标路由、两配置），删除已删行为的过时断言；文档同步；版本 lockstep 收口 |

### 2.2 复杂度信号

- 改动集中在单包，但跨「共享协议 → 宿主路由/持久化 → 客户端 API/菜单 → 设置卡/配置 → 测试/文档」完整链路，属于中等规模集成。
- 外部依赖面：`storageDomain` 服务与 `@deepseek-ai/dsh-storage-domain`、`zod` 的声明方式需按本仓 manifest 规范补齐；基础组合已挂载服务，不需要改宿主或 `cost-panel`。
- 没有算法性难点；主要风险在持久化生命周期/降级语义、图标内联的 payload 与提取延迟、以及旧测试/文档口径遗漏。

## 3. 实施方式选项

### 方案 A：扩展现有组件（就地改）

- **方式**：直接修改 `editor-catalog.ts`、`protocol.ts`、`routes/editors.ts`、`open-editor.ts`、`client/menu/*`、配置/设置卡与 i18n；不新增业务文件。`storageDomain` 的打开/读写临时写在 `src/index.ts` 或导出的小函数中。
- **影响**：触及文件最少，沿用既有实时探测、图标缓存、菜单与设置卡结构；但 `src/index.ts` 或路由层需要承载领域声明、open/close 生命周期与失败处理，`cost-panel` 先例显示这部分有明显的状态机复杂度，塞入现有文件可能让组合根或路由膨胀。
- **兼容性**：对消费方保持 `openInEditorMenu` 四个 props；删除的两条公共契约（图标端点、第三配置项）是需求明确要求。需同步删除/改写约 62 处测试引用。
- **取舍**：✅ 文件增量最少、改动直观；❌ 存储生命周期与路由逻辑混合，测试隔离困难，后续维护成本高。
- **复杂度/风险**：复杂度中（M）；风险中。

### 方案 B：新建组件（以新模块承担大部分新行为）

- **方式**：新建宿主侧存储/配置模块（例如 `src/host/behaviors/opened-store.ts`）、新建列表组装/图标编码模块，甚至重写菜单数据层；现有路由和客户端仅做接线。
- **影响**：职责分离清晰，存储/降级逻辑可单独单测；但会为一次不大的数据结构调整引入多份接口/文件，路由、客户端和协议仍必须改动，新增抽象收益有限。
- **兼容性**：可保持旧内部模块的短期兼容，但删除分组、移除图标路由与配置字段本身已是破坏性内部清理，保留旧接口反而造成双口径。
- **取舍**：✅ 边界清晰、易测；❌ 文件与抽象增量过大，不符合本项目偏向最小实现的一贯风格。
- **复杂度/风险**：复杂度中偏高（M–L）；风险低–中（多文件协调/重复定义风险）。

### 方案 C：混合方式（建议倾向）

- **方式**：数据与配置形态就地修改（名册、协议、路由、菜单、设置卡、文案），仅在确有独立生命周期与测试需求的宿主持久化处新增一个小模块承担 `storageDomain` 声明、打开/关闭与单记录读写（参照 `cost-panel` 的局部做法，不复制其复杂状态机）；列表组装（探测 + 默认项 + 图标 data URI）留在 `routes/editors.ts` 或同层纯函数。
- **影响**：改动面覆盖同一批既有文件；新增一个宿主持久化模块隔离存储失败/缺失语义，路由保持薄；客户端删除分组/本地记忆与独立图标请求，改为消费最终响应。
- **兼容性**：跨插件服务面保持四 props；删除的图标路由/第三配置项按需求清理；基础组合已挂载 `storageDomain`，失败路径在无服务时可测。
- **取舍**：✅ 最小抽象 + 生命周期可测 + 与现有目录/分层约定一致；❌ 仍需同时改共享面/路由/客户端/设置面，并协调一处新模块的注入与关闭。
- **复杂度/风险**：复杂度中（M）；风险中（主要受持久化降级与测试全面改写影响）。

## 4. 实施复杂度与风险

- **工作量：M（3–7 天）**——单包内跨共享目录、宿主路由、客户端菜单/设置、i18n、测试与文档，且要新增 `storageDomain` 领域接入与依赖声明；无跨包功能改动。
- **风险：中**——技术均为仓库内已有模式（`storageDomain` 已有先例、图标提取已具备、协议/菜单结构已存在），但以下点需设计阶段收口，否则会返工：存储服务缺席/写入失败的响应与日志语义、打开成功后前端默认标记如何同步、图标内联的异步提取与负载、`terminal` 的 macOS 固定定位实现、跨插件复用菜单去 `editorRows` 的接口影响。

## 5. 面向设计阶段的建议

1. **倾向方案 C（混合）**：既有数据/界面就地改，宿主默认项持久化独立成小模块，避免把领域生命周期塞进组合根或路由。
2. **需带入 design 的决策/调研项**：
   - `storageDomain` 领域声明（name/version/schema）、单记录读写与关闭时机；并发打开/关闭、服务延迟可用、打开失败、写入失败时的降级与是否影响 `POST /open-editor` 成功响应的策略。
   - `open-editor` 成功时写入默认项失败：是否仍返回打开成功（需求只规定服务缺席 fail-open）、是否需要可观测告警且不写 `console.error`。
   - 前端在打开成功后更新模块级 `editors-api` 缓存/组件状态的具体方式，确保会话头菜单、工作区菜单与复用菜单立即反映新默认项。
   - 图标内联的转换（`data:image/png;base64,...` / SVG data URI）与并发提取策略、列表响应等待上限/失败返回 `null` 口径；确认 payload 增大的可接受性及是否保留 `no-store`。
   - `terminal` 的平台定位实现（扩 `Locator` 支持固定项 vs 复用 `app` 定位器 + macOS 根）、`terminal` 文案与随包线稿（补专属或复用通用兜底）。
   - 配置只保留两项后的 `openInEditorMenu` 服务面清理（`editorRows` prop/设置订阅移除）与 `dsh-git-worktree` 结构兼容核对。
3. **需要同步清理的测试/文档面**：`tests/shared/editor-catalog.spec.ts`（旧顺序/分组/条数）、`tests/host/routes/icons.spec.ts`（删除/替换）、`tests/host/routes/editors.spec.ts`（新 payload/默认项/图标内联）、`tests/client/menu/visible-editors.spec.ts`（删除或改为纯默认态/列表测试）、`editors-api` / 菜单/服务面/设置卡/字段/i18n 测试，三份文档与版本 lockstep。

## 6. Research Needed

- `storageDomain` 在本包所在 profile 的依赖声明与构建/打包白名单是否已有可直接照抄的点位；`domain` 记录 schema 能否用仓库既有 zod 版本（`zod@4.6.6`）且不引入额外全局依赖（已从 `dsh-cost-panel/package.json` 确认先例，待 design 核对本包 manifest 校验规则）。
- `terminal` 的 macOS 固定判定在真实宿主上的表现（`/System/Applications/Utilities/Terminal.app` 是否存在、图标提取是否可得）；Windows/Linux 无该固定项时的平台差异口径。
- 内联图标 data URI 的响应体规模与首请求提取耗时（可复用 `IconStore` 缓存），是否需要在 design 中规定并发上限或超时兜底；目前看可直接复用现有 5s 子进程超时与缓存口径。

---

## 设计阶段发现与综合（kiro-spec-design）

### 调研范围与已咨询规则/技能
- 功能类型：既有单包内扩展，执行轻量 discovery；外部依赖均为仓库既有包，无需 Web 调研。
-  consulted：`kiro-heaven-custom`、`design-discovery-light`、`design-principles`、`design-synthesis`、`design-review-gate`、`session-hygiene`、`kiro-spec-design`。
- 代码核查补充：`packages/dsh-plugin-shared/src/client/contracts/context-menu.ts` 的 `ContextMenuIcon` 已支持 `src?: string`，宿主 `ui-context-menu` 把动作的 `icon` 原样传给 `contextMenu.icon` 槽组件；`tests/client/menu/icon.spec.tsx` 现断言 `EDITOR_ICONS` 键集与 `EDITOR_ORDER` 全量相等且每项与兜底图形不同；`open-in-app-menu.tsx` 的服务面包装当前注入 `settings` 只为 `editorRows`，`dsh-git-worktree` 结构面只传四个 props；`packages/bundle/base/cordis.patch.yml` 已挂载 `storage-domain`。

### 设计综合
1. **泛化**：需求 1–3 实质是同一份“列表条目装配”问题——`/editors` 一次请求实时探测 + 读默认项 + 取图标，输出直接可渲染的最终数组。设计把三者集中在 `makeEditorsRoute` 一个装配流程，不另造列表服务/通用插件接口；默认项持久化另设小边界。
2. **自建与采纳**：
   - **采纳**宿主 `@deepseek-ai/dsh-storage-domain`（已有 `dsh-cost-panel` 同款接入范式与基础组合挂载），不自建文件/目录。
   - **采纳**既有 `IconStore` 提取与按 id 成功/失败缓存，仅新增字节到 data URI 的纯转换；不新建图标提取器。
   - **采纳**宿主上下文菜单 `ContextMenuIcon.src` 传递内联 data URI，继续用 `contextMenu.icon` 槽的既有普通/默认 key；不保留独立图标 HTTP 路由，也不新增图标 key 协议。
   - **采纳**既有 `Locator` 判别联合，仅补一个 `fixed` 形态承载 macOS 固定终端；不引入官方整套 `fixed`/`github-desktop` 等未用定位器。
   - **自建** `LastOpenedStore` 仅因需要独立的 `storageDomain` 领域声明、惰性打开/失败降级/关闭生命周期，并便于单测隔离。
   - **否决**前端额外订阅 store/全局事件总线：`openEditor` 成功时更新模块缓存并把更新后的列表返回给触发组件，下一次菜单 resolve 读缓存即可；无需新增订阅抽象。
   - **否决**保留 `showWorkspaceEditorRows` 兼容键进入 schema：非 strict 配置解析忽略旧键即可，不在协议/配置层留第三字段。
3. **简化**：删除 `visible-editors.ts` 的分组/本地记忆全部逻辑；删除 `routes/icons.ts` 与客户端 `iconUrl`；不新建列表 builder 文件，图标 data URI 转换留在路由层私有函数；配置卡去掉第三字段及联动禁用逻辑；无历史数据迁移。

### 设计决策记录
- **默认项持久化**：领域 `open_in_editor` v1，单表 `state` 单键 `current`，记录 `{ lastEditorId: string }`；读返回 `string | null`，写返回布尔，全部 `never throw`；服务缺席/打开失败 `read=null`、`write=false`，后续调用可重试；`ctx.effect` 释放时幂等 `close()`；打开成功一律正常返回 `200 { result }`，写入失败不改变打开结果。
- **`fixed` 定位器**：`{ kind: 'fixed'; bundlePath: string }`，`attempt` 直接产生 `bundle` 命中；`terminal` 仅 `darwin` 声明，`args: [PATH_TOKEN]`，bundle 路径 `/System/Applications/Utilities/Terminal.app`；其他平台无声明即不出现。
- **图标内联**：路由对已探测条目并行 `iconStore.load(id)`，逐项 `catch` 归 `null`，成功用 `data:${contentType};base64,${bytes.toString('base64')}`；保持 `cache-control: no-store`；首请求等待受现有 5s 子进程超时约束。
- **上下文菜单图标**：工作区贡献为每个动作写 `icon: { key, src: entry.icon ?? undefined }`；槽组件读取注入的 `icon.src` 传给 `EditorIcon`/`EditorMenuIcon`，默认变体继续叠加对勾图标；`EditorIcon` 的 `icon` 缺失时回线稿，补 `terminal` 专属线稿以保持线稿键集与名册一致。
- **客户端默认同步**：`openEditor` 成功后把模块缓存中的 `default` 标记重写为该 id（其余 false）并返回更新后列表；`OpenInAppMenu` 用返回值更新本地 state；工作区贡献下次 resolve 读同一缓存。打开失败不改缓存/state。
- **依赖与文档**：按 `dsh-cost-panel` 同款补 `zod` 运行时依赖与 `@deepseek-ai/dsh-storage-domain` dev/peer 声明；`docs/limits/open-in-editor.md`、包中英文 README、`docs/projects/内部契约-open-in-editor.md`、包 locale meta 同步新口径；版本 lockstep 点位收口。
