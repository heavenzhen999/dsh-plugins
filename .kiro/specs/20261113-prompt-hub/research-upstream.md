# 上游功能形态调研：`@sunjuntao/dsh-prompt-library@0.17.3`

> 用途：为 `dsh-prompt-hub`（只保留「词库 + AI 润色」的轻量重写版）提供**功能形态参照**。
> 只调研、只作事实记录；不搬代码、不改上游、不引上游实现。下游按本仓规范重写。

## 0. 来源与方法

- 上游安装路径（只读）：`~/.dsh-plugins-workspace/profiles/web/node_modules/@sunjuntao/dsh-prompt-library`
- 该版本**没有 `dist/`**，产物在 `lib/`：`lib/client.js`(648K) + `lib/client.js.map`(39 sources)、`lib/index.js`(276K) + `lib/index.js.map`(58 sources)，两者 `sourcesContent` 齐全，可完整还原 TS 源码。
- 解包方式：读 `*.js.map` 的 `sourcesContent` 落到 `/tmp/up-pl/{client,index}/`（未写入任何仓库）。
- 随包文档：`README.md`、`README.zh.md`、`package.json`、`cordis.patch.yml`。
- **引用格式**：`C<n>:L` = `lib/client.js.map` 的 `sourcesContent[n]` 第 L 行；`I<n>:L` = `lib/index.js.map` 的 `sourcesContent[n]` 第 L 行。

### 0.1 本文引用的 sourcesContent 索引

| 索引 | 还原后路径 |
| --- | --- |
| C0 | `src/client/utils/index.ts`（插件 apply，插槽注册总表） |
| C2 | `src/client/components/data/PromptLibraryButton.tsx`（词库按钮 + 内嵌面板，1633 行） |
| C3 | `src/types.ts`（host↔client 共享类型） |
| C4 | `src/client/utils/api.ts`（HTTP 客户端） |
| C6 | `src/client/components/data/SelectionAddPrompt.tsx`（选中文本剪藏，913 行） |
| C13 | `src/client/components/data/TemplateVariables.tsx` |
| C17 | `src/client/components/common/SearchBox.tsx`（SearchBox + TagFilterBar） |
| C18 | `src/client/components/data/AIPolishButton.tsx`（AI 润色按钮，376 行） |
| C19 | `src/client/components/data/ContextRecommendations.tsx` |
| C22 | `src/client/components/data/LibraryModal.tsx`（全局浮层宿主） |
| C23 | `src/client/components/data/LexiconManagerModal.tsx`（数据管理，2066 行） |
| C28 | `src/client/components/data/TagManagePanel.tsx` |
| C29 | `src/client/components/data/RecycleManagePanel.tsx` |
| C30 | `src/client/components/import-export/ImportExportModal.tsx` |
| C33 | `src/client/components/import-export/SkillImportModal.tsx` |
| C37 | `src/client/components/settings/SettingsMenuLibraryItem.ts` |
| I0 | `src/host/routes.ts`（1175 行，HTTP 路由总表） |
| I1 | `src/host/ai.ts`（1139 行，AI 调用） |
| I2 | `src/host/store.ts`（2001 行，SQLite 持久化） |
| I49 | `src/host/skills.ts`（技能生成） |
| I51 | `src/host/session-prompts.ts`（会话级技能） |
| I52 | `src/host/persona-service.ts`（人格 SOUL） |

## 1. 面板形态

上游**两套并存**，判据是「从哪个入口打开」，不是大小屏适配。

### 1.1 入口 A：composer 工具栏按钮 → 贴按钮的内嵌 popover

| 事实 | 值 | 来源 |
| --- | --- | --- |
| 定位 | `position: absolute`，`left:50%` + `translateX(-50%)`，`bottom:calc(100% + 4px)`，锚在触发按钮上方 | C2:977-983 |
| 宽度 | `clamp(300, settings.panelWidth, 700)` + `maxWidth: calc(100vw - 24px)` | C2:984-985 |
| 高度 | `settings.panelHeight` **固定 px**，不随内容变化，列表内部滚动 | C2:986-988 |
| 默认尺寸 | `panelWidth: 360`、`panelHeight: 500` | C3:199-200 |
| 层级 | `zIndex: 1000` | C2:983 |
| 遮罩 | 无遮罩、无 backdrop（与入口 B 的关键差异） | C2:1002-1003 |
| 关闭 | ① 再点按钮 toggle；② header 关闭按钮；③ 点击面板外（`document` `mousedown` 捕获阶段）；④ Esc | C2:906-908、C2:1129-1146、C2:911-927、C2:719-732 |

点击外部关闭的三个例外（C2:917-923）：点在面板内不关、点在插件自身容器 `[data-prompt-library]` 内不关、**编辑表单或详情弹层打开时不强关**（避免丢内容）。

### 1.2 入口 B：左下角设置上方菜单项 → 全局 fixed 居中浮层（850×800）

| 事实 | 值 | 来源 |
| --- | --- | --- |
| 「850×800 居中」 | 非最大化：`left/top:50%` + `translate(-50%,-50%)`，`width: min(850px, calc(100vw - 40px))`，`height: min(800px, calc(100vh - 40px))`，`borderRadius: 24` | C22:180-189 |
| 容器 | `.pl-sa-panel{ position:fixed; z-index:2147483647 }` + `.pl-sa-backdrop{ position:fixed; inset:0; z-index:2147483646 }` | C22:29-31 |
| 最大化 | 网页模式 `inset:0` 铺满；桌面模式调用 `fillDesktopRect()` 只铺满 `#root`（避开宿主顶部 36px 标题条） | C22:156-179、C22:103-111、C22:113-116 |
| 关闭 | Esc 关闭；**点击遮罩不关闭**（只认关闭按钮 / 再次点入口） | C22:143-151、C22:143 注释、C22:245（backdrop 无 onClick） |
| 内部导航 | 左侧 4 项：数据管理 / 导入导出 / 标签 / 回收站 | C22:57-86 |
| 内容承载 | 子面板以 `container` prop 内嵌渲染；子面板在 `container` 存在时**不再自带 800×800 尺寸** | C22:191-240、C23:1339、C30:503 |

**判据结论**：面板尺寸由入口定，不是响应式断点。「聊天栏按钮 → 弹在按钮上方、尺寸取设置项」；「设置菜单入口 → 全屏遮罩 + 居中 850×800 大窗」。两套几何各自独立，互不覆盖。

### 1.3 内嵌面板内部结构（从上到下，C2:1075-1353）

1. **header**：书本图标 + 标题「词库」；右侧「刷新」（loading 时图标旋转）/「新建」/「关闭」三个按钮（C2:1076-1148）。
2. **搜索区**（非编辑态才渲染）：`SearchBox`（输入即时过滤，实时生效）+ `TagFilterBar`（「全部」+ 各标签，单选）（C2:1150-1167、C17）。
3. **列表区**（`flex:1` 内部滚动）：每条 `<li>` 结构（C2:1275-1325）＝
   - 标题行（`strong`）+ 右侧 AI 完善标记圆点；
   - 正文预览：**单行省略号**（`white-space:nowrap` + `text-overflow:ellipsis`），完整内容走「查看」；
   - 底行：左侧最多 3 个标签胶囊（`maxWidth:96` 省略），右侧 5 个按钮：`插入`(primary) / `覆盖` / `查看` / `编辑` / `删除`。
4. **分页**：`PAGE_SIZE = 10`，`Pagination` 固定在滚动区之外、面板底部（C2:748-756、C2:1350-1353）。
5. **新建/编辑表单**（编辑态替换列表区）：标题输入（受 `TITLE_MAX_LEN=25` 限制，C3:76-81）、正文 textarea + 「`{{}}`」插入按钮（C2:1193-1209）、标签 `TagInput`（`#` 分隔）；底部固定「取消 / 保存」（C2:1330-1349）。

### 1.4 键盘与关闭语义

- **Esc 两段语义**：编辑态 → 先退出编辑（回列表）；非编辑态 → 关面板（C2:719-732）。同键复用，不做二次确认。
- **详情弹层**覆盖整个面板，Esc 不关、只能点关闭按钮（C2:1354 注释）。
- `#` 浮层打开期间，Esc / ↑ / ↓ / Enter 在**捕获阶段** `preventDefault + stopPropagation`，避免与输入框自身的发送/换行冲突（C2:247-270）。本版无 `#`，该段不移植。
- 浮动提示统一走 `Tooltip`（`data-tip` 属性 + 自定义 bubble），不用原生 `title`（C1，全包一致）。

## 2. 条目的数据形状

### 2.1 一条提示词的字段（C3:6-31）

| 字段 | 类型 | 说明（上游注释原意） |
| --- | --- | --- |
| `id` | string | UUID，稳定标识 |
| `title` | string | 列表显示的简短标题，上限 25 字（`clampTitle`，C3:76-81） |
| `body` | string | 插入到输入框的正文 |
| `tags?` | string[] | 自定义标签，用于分组/筛选 |
| `summary?` | string | AI 生成的用途摘要 |
| `sourceBody?` | string | AI 改写前的原始正文（仅被改写时存在） |
| `aiRefined?` / `aiRefinedAt?` | boolean / number | 是否经 AI 完善 / 首次完善时间戳 |
| `updatedAt` / `createdAt` | number | 纪元毫秒 |
| `usageCount` / `lastUsedAt` | number | 使用次数 / 最后使用时间（排序与淘汰用） |

持久化：SQLite（`node:sqlite`）单库 `~/.dsh/prompt-library/db/prompts.db`，`prompts` 表列含 `usageCount`（C3:5、I2:59、I2:104）。回收站条目 = `Prompt & { deletedAt }`（C3:34-37）。存储 schema 版本化：`PromptStoreFile{ version: 1, prompts }`（C3:60-64）。

### 2.2 标签如何产生与过滤

- **产生（手动）**：编辑器里以 `#` 分隔一次性输入，保存时 `editor.tags.split("#").map(trim).filter(Boolean)`（C2:873；剪藏路径同款，C6:486）。
- **产生（AI 完善）**：AI 完善会补 title/tags/summary/body，并置 `aiRefined`、落 `sourceBody`（字段语义见 C3:15-22；实现 I1 的 enrich 系列）。
- **候选来源**：所有提示词的 `tags` ∪ 独立「标签表」的标签名，去重排序（C2:759-763）；标签表本身可增删改（C28 `TagManagePanel`）。
- **过滤**：`tagFilter` 精确 `includes`，与搜索词**叠加**；搜索词对 `title + body + tags` 拼成的串做小写子串匹配（C2:734-745）。
- 标签与数据变化后本面板靠 `useDataChanged(refresh)` 事件订阅刷新（C2:707），不是轮询。

### 2.3 条目操作语义（逐条对照）

| 操作 | 实际语义 | 来源 |
| --- | --- | --- |
| **插入** | `setDraft(draft.trim() ? draft + "\n\n" + body : body)` —— **追加到草稿末尾**，用空行分隔；**不是插入到光标处** | C2:765-779 |
| **覆盖** | `setDraft(body)` —— **清空整段草稿**并替换 | C2:798-809 |
| **复制** | **列表项上没有复制按钮**。复制只出现在两处：详情弹层的「润色结果」复制（C2:1554）、选区浮层「复制选中文字」（C6:455-469）。即上游没有「复制提示词正文」的条目级操作 | C2:1317-1323 |
| **编辑** | `startEdit` 把现有记录灌进表单（`tags.join("#")`），`saveEditor` 走 `apiUpdate`，成功后 `notifyDataChanged()` 广播给双侧面板 | C2:860-891 |
| **删除** | 先弹二次确认，确认后 `apiDelete` → **移入回收站**（非硬删） | C2:893-903、C3:34-37 |
| **查看** | 覆盖式详情弹层：完整标题/标签/正文 + 「AI 优化」入口（结果可编辑、可对比原稿、可复制/插入/保存回词库） | C2:1354-1586、C2:929-969 |

**关键结论（形态）**：上游全部插入路径共用同一个原语 `inputActions.setDraft(整段文本)`，**不存在光标插入通道**。`getCaretPosition()` / `getCaretRect()`（C2:98-141）只服务两件事：`#` 浮层的定位、`{{}}` 按钮往正文框光标处插占位符——与「插入提示词」无关。

**模板变量分流**：`body` 含 `{{}}` 时，插入/覆盖都先弹变量填充窗；确认后用填好的正文走同一语义，未填变量保留原占位符（C2:767-770、C2:811-831）。本版无此面。

## 3. 选中文本剪藏（把聊天里选中的文字存为提示词）

来源：C6 `SelectionAddPrompt.tsx`（913 行）。

- **读的 API**：`window.getSelection()`（浏览器 DOM Selection）。**不读宿主 selection state、不订阅宿主事件**。判定条件是 `!sel.isCollapsed && sel.rangeCount > 0`（C6:329-338、C6:410-413）。
- **监听组合**（C6:415-427）：`selectionchange`（只负责隐藏）、`mousedown`/`mouseup`（捕获）、`keydown`/`keyup`（捕获）、`window` `scroll`（捕获）、外加 300ms 定时器兜底清理。
- **拖选中不弹**：`mousedown` 置 `selectingRef=true` → 期间浮层收起；`mouseup` 或键盘选字 `keyup` 才重算矩形并弹出（C6:360-400）。注释明确：`selectionchange` 高频，若在那里算坐标会让按钮满屏乱跑（C6:401-403）。
- **作用域门禁**（C6:339-356）：选区 `commonAncestorContainer` 必须位于 `[data-conversation-scroll]`（对话滚动区）内，且**不在** `[data-composer-seat]`（输入框）、`[data-prompt-library-root]`（插件自身面板）内。
- **长度阈值**：`trim()` 后非空且 `text.length <= 2000`，否则不弹（C6:334-338）。
- **浮层定位**：`position: fixed`，`left: max(rect.left, 8)`；上方余量不足（`rect.top - 8 < 46`）时翻转到选区下方（C6:517-524）。浮层默认只显示 1 个默认动作 + 「更多」二级面板，避免与批注类插件抢位（C6:513-515）。
- **落库**：弹窗表单 `title`（**留空**）/ `body`（预填选中文本）/ `tags`（留空，`#` 分隔）→ `apiCreate({ title, body, tags })`，成功后 `markRecent(id)` + `notifyDataChanged()`（C6:444-452、C6:479-500）。
- **有无来源标记字段**：**没有**。`Prompt`（C3:6-31）与 `prompts` 表列（I2:59、I2:104）均无 `source` / `origin` / `fromSelection` 之类字段，剪藏与手写条目在数据上不可区分，仅靠用户自己填标签。

## 4. AI 润色：按钮 → 取草稿 → 调模型 → 回填

### 4.1 完整链路

| 步 | 动作 | 来源 |
| --- | --- | --- |
| 1 | 按钮注册在 `conversation.input.left`，id `prompt-library-ai-polish` | C0:162-172 |
| 2 | 读当前草稿：宿主注入的 `useInput(s => s.draft)` | C18:24-29、C18:103 |
| 3 | 点击：`draft.trim()` 为空 → 只弹 toast，不发请求 | C18:164-169 |
| 4 | 置 `status="polishing"`，快照 `original = draft` | C18:170-173 |
| 5 | `POST /api/prompt-library/ai/polish`，body `{ body, keepVariables: false }`（聊天栏模式关闭模板变量能力） | C18:175、C4:337-341 |
| 6 | host 侧校验 body 非空 → 读设置 → `polishPromptBody(body, settings, {keepVariables})` | I0:783-804 |
| 7 | 解析候选路由（见 4.3）→ 逐个候选调用，失败轮询下一个 → `stripAiFiller()` 清洗 → 返回 `{ polished }` | I1:722-730、I1:617-633 |
| 8 | 结果为空/空白 → **按失败处理**（`status="error"`），避免渲染空面板（注释提及 issue #8） | C18:176-182 |
| 9 | 成功 → `status="done"` → 结果面板（可编辑 textarea + 原稿/润色稿切换 + 复制/关闭/替换） | C18:183-184、C18:283-351 |
| 10 | 「替换输入框内容」→ `inputActions.setDraft(result)` 后回 idle | C18:193-198、C18:345-347 |

另有一条兜底通道：host 推送 `fill-draft` 事件时，按钮侧监听并 `setDraft(body)`（C18:113-116）。

### 4.2 prompt 模板原文（I1:703-721，8 行有效内容）

```
你是一名专业的提示词润色助手，擅长贴合用户的写作风格对提示词进行润色。

要求：
- 只润色提示词内容本身，不要涉及标题、标签、分类等；
- 保持原意与所有关键细节，不得遗漏、曲解或删减；
  （keepVariables 时追加两条：{{}} 必须原样保留 / 可按需新增命名清晰的 {{变量名}}）
- 让提示词更清晰、通用、结构清晰、可直接复用；
- 直接输出润色后的提示词正文，不要任何解释或 Markdown 代码块。
```

user 消息：`请润色以下提示词内容：\n\n${body}`（`keepVariables` 且有既有变量时，前缀改为列出变量名清单，I1:718-721）。system 再经 `withSoulSystem()` 拼接人格 SOUL 正文（I1:725）——本版无人格，这层要去掉。

### 4.3 模型解析与失败降级

- **候选解析** `resolveCandidates()`（I1:319-376）：① 设置里手动配置的 provider/model 且当前可用 → 唯一候选；② 否则遍历 `llm.listProviders()` / `listModels(id)`，取第一个「有可用模型」的 provider，并优先挑 id 含 `chat`/`deepseek` 的模型；③ 全空返回 `[]`。候选带秒级 TTL 缓存，`llm` 服务变化即失效（I1:226-252）。
- **多候选轮询**：`collectTextWithFallback()` 依次尝试，前一个失败换下一个（I1:131-133 日志文案即「fallback: trying/using/failed, polling next」）。
- **无可用模型**：`polishPromptBody` 在 `!llm` 或 `candidates.length === 0` 时返回 `undefined`（I1:689-694）→ 路由回 **HTTP 503** `{ ok:false, error:"AI 不可用或优化失败，请确认已连接 LLM 服务" }`（I0:800-804）。**没有「本地规则润色」兜底**，也不弹选择模型的引导。
- **输出解析**：纯文本，非 JSON 协议。`stripAiFiller()` 去掉整体 ``` 代码块包裹、从首/尾各剥最多 6 行开场/收尾套话；若剥完为空则依次回退「去代码块文本 → 原文」，**绝不返回空串**（I1:617-633）。

### 4.4 「替换 / 取消」两态

上游**不是**「就地二次确认」的两态，而是「结果面板 + 一键替换」：

- 面板打开期间**草稿本身未被修改**（`setDraft` 只在点「替换」时发生）；关闭面板 = 草稿保持原样，等价于取消（C18:155-161、C18:342-344）。
- 面板三个动作：`复制`（写剪贴板 + toast）/`关闭`/`替换输入框内容`（primary）（C18:338-348）。
- 结果可二次编辑（textarea `onChange` 改 `result`），也可切到「原稿」只读对比（C18:292-337）。
- 失败态是**常驻错误面板**（`role="alert"`，非 2.2s 消失的 toast），两个按钮：`关闭` / 重试（重试即再走一次 `handlePolish`）（C18:353-372）。
- 面板几何：portal 到 `document.body`，`position: fixed`，`right/bottom` 锚定按钮上方，宽 380，`zIndex: 2147483647`；**无点击遮罩关闭**，只认按钮（C18:212-230、C18:283-284）。

## 5. 本版明确移除的面（对照表，证明是「裁掉」而非「漏掉」）

| 移除面 | 上游实现位置 | 结论 |
| --- | --- | --- |
| 人格 SOUL | 类型 `PersonaMeta/PersonaView/PersonaBinding/ScopeNode`（C3:102-163）、`src/host/persona-service.ts`（I52）、`ai.ts` 的 `withSoulSystem()` 把 SOUL 拼进每次 system（I1:725）；README.zh.md:36-46 | 上游把人格当「所有 AI 调用的全局约束」，与词库共享同一 DB |
| 技能生成 | `src/host/skills.ts`（I49）、`SkillImportModal.tsx`（C33，2325 行）、`/skills/*` 路由族（I0:543-734），写盘到 `~/.dsh/skills/<name>/SKILL.md`；README.zh.md:24-29 | 独立于词库的第二套「技能」产物 |
| 上下文推荐 | `ContextRecommendations.tsx`（C19）、注册到 `conversation.input.dock`（C0:176-186）、设置项 `contextRecommendEnabled`（C3:188） | 输入框上方整行座位，草稿为空时展示 |
| `#` 触发 | `useTildaTrigger()`（C2:204-270）、插入原语 `applyPrompt()`（C2:566-574）、设置项 `tildaTriggerEnabled`（C3:182，字段名沿用早年 `~` 触发） | 捕获阶段监听 keydown，浮层定位依赖 `getCaretRect` |
| 侧边栏入口 | 左下角账户菜单项由 DOM 注入到「设置」下方：`SettingsMenuLibraryItem.ts`（C37）、注册于 C0:226-239；点击广播 `OPEN_LIBRARY_EVENT` → 全局 `LibraryModal`（`createRoot` 挂 `document.body`，C0:242-258） | 0.17.3 已不注册 `sidebar.right.pane` 类插槽；全包只注册 4 个插槽（C0:148-224） |
| 导入导出 | `ImportExportModal.tsx`（C30，1644 行）+ `ImportEditModal.tsx` + 技能导入导出路由（I0:543-682） | 含 JSON/包导出、按标签分组、批量编辑 |
| 回收站 | `RecycleManagePanel.tsx`（C29）、`TrashItem`（C3:34-37）、`/trash/restore|delete|empty`（I0:753-774） | 删除是软删，进回收站 |
| 使用次数 | `Prompt.usageCount/lastUsedAt`（C3:27-30）、每次插入/覆盖前 `apiUse(id)`（C2:773、C2:804）、`maxPromptCount` 超限淘汰 `enforceMaxCount()`（I2:748） | 次数既是排序依据也是淘汰依据 |
| 模板变量 + 「插入并发送」 | `TemplateVariables.tsx`（C13）、`hasVariables/applyVariables`、`insertAndSend()`（C2:835-852）；「插入并发送」按钮**仅 insert 模式显示**，overwrite 模式隐藏（C2:1599-1601） | 变量填充是独立弹窗，`{{}}` 语法贯穿编辑器/润色/技能 |

补充：以上各面删除后，**词库本体（CRUD + 标签 + 搜索 + 插入/覆盖）与 AI 润色**在数据与链路上不依赖它们——两者唯一的耦合点是「人格 SOUL 拼进 system」（I1:725）与「润色保留模板变量」（C2/C18 的 `keepVariables` 开关），去掉即解耦。

## 6. `conversation.input.left` 的两个 order（并存错开用）

| 按钮 | 插槽 id | order | 来源 |
| --- | --- | --- | --- |
| 词库按钮 | `prompt-library` | **10** | C0:148-158 |
| AI 润色按钮 | `prompt-library-ai-polish` | **11** | C0:162-172 |

- 两枚按钮注册在同一插槽 `conversation.input.left`，`order` 决定左右次序，10 → 11 即「词库在前、AI 润色在后」。
- 坑：C0:160 的注释写「紧邻词库按钮（order 61）」，与代码里的 `order: 11` 不一致——**陈旧注释，以代码为准**。
- 并存建议：新包避开 10/11（用 12+ 排在后面，或 8-/9 排在前面）。同 order 的相对次序由宿主插槽实现决定，不可依赖。

## 7. 可直接引用的形态结论（供 spec 取值参考）

1. 面板尺寸两套判据：composer 入口 = 贴按钮 popover，`clamp(300, panelWidth, 700)` × 固定 `panelHeight`（默认 360×500）；设置菜单入口 = 全屏遮罩 + 居中 `min(850px, 100vw-40px)` × `min(800px, 100vh-40px)`，可最大化。
2. 关闭语义不统一是有意的：popover 点外部即关（编辑/详情态除外），850 大窗点遮罩**不**关、只认 Esc 与关闭按钮。
3. 「插入」= 追加到草稿末尾（`\n\n` 分隔）、「覆盖」= 清空整段替换；两者都通过整段 `setDraft`，全包无光标插入通道。
4. 条目级按钮固定 5 个：插入/覆盖/查看/编辑/删除；复制不是条目级操作。
5. Esc 是两段语义（先退编辑、再关面板）；详情弹层 Esc 不关。
6. 剪藏读 `window.getSelection()`，作用域锁 `[data-conversation-scroll]`，排除输入框与自身面板，≤2000 字符，无来源标记字段。
7. AI 润色是「取草稿 → 503 或结果面板 → 一键替换」，面板期不改草稿；无模型时 503 明文 + 常驻错误面板可重试，无本地兜底。
