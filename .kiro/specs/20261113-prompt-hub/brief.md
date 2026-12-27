# Brief: 20261113-prompt-hub

## Problem

用户日常在 DSH 里积累了一批可复用的提示词，现在靠上游 `@sunjuntao/dsh-prompt-library` 管理，但那个包堆了人格（SOUL）、技能生成、上下文推荐、导入导出、回收站、使用次数统计等一堆用不上的面；词库面板还是 850×800 的居中弹窗，和输入框完全脱节。用户要一个只做「词库」的轻量版：面板贴着输入框、宽度对齐，配置只留一个开关。

## Current State

- 上游 v0.17.3（已装在 web profile）：词库数据在 SQLite（12 张表）、13 个落盘设置键；词库面板是 body 级 `position:fixed` 浮层（默认 850×800 居中），composer 内嵌弹层另有一套 `panelWidth/panelHeight`；入口分散在 `conversation.input.left`（其词库按钮 order 10、其 AI 润色按钮 order 11）、`conversation.input.dock`（上下文推荐）与侧边栏克隆 DOM；`#` 触发靠 document 上的全局事件拦截。
- 本仓没有提示词类插件。可直接参照的形态：`dsh-ui-plus`（槽挂载 + 设置卡实时写入）、`dsh-git-worktree`（JSON 文件持久化 + session header badge）、`dsh-open-in-editor`（`conversation.session.header.utilities` 注入与开关挂摘）。
- 本包的 AI 润色面已由插件所有者决定整体移除、改由别的插件承担；本 spec 只交付词库，配置随之收窄为一项。

## Desired Outcome

新包 `dsh-prompt-hub`：

- 输入框正上方展开词库浮层，宽度与 composer 完全一致；列表可按标签过滤、按关键词搜索；点条目「插入」（追加到草稿末尾）或「覆盖」（替换整段草稿）。
- 保留选中文本剪藏：把聊天里选中的文字一键存为提示词。
- 配置只有一项：「提示词」按钮开关（默认开），改动实时生效。
- 数据存 JSON 文件；不读上游 SQLite，旧词库当备份留着。

## Approach

- **面板**：在 composer 区域挂一个自绘浮层（`conversation.input.dock` 同域或自持 portal），宽度取 composer 实测宽度（`ResizeObserver` 或宿主 CSS 变量），向上展开、Esc/点击外部关闭、`role="dialog"` 与键盘可达；不沿用上游的 fixed 居中弹窗。条目一行——标题左、标签与四个动作右；删除确认是浮层内的弹窗。
- **一个按钮**：挂 `conversation.input.left`，order 取 12 与上游（10/11）错开以免两插件并存时打架；按钮受配置开关挂摘。
- **数据层**：`~/.dsh/prompt-hub/prompts.json` 单文件（字段：`id/title/body/tags/createdAt/updatedAt`），host 侧读写并做原子落盘；client 一律走 host 路由，不在浏览器侧碰文件系统。
- **选中文本剪藏**：读取宿主提供的当前选中文本（能力面由 design 确认：是否已有选中态 API，或需在 composer 容器上监听 selection），一键新增条目并带来源标记。
- **配置**：一项走 `shared/config.ts` 值面 + `behaviors/config.ts` schema（`.volatile()`）+ 设置卡一个 `ToggleRow`，实时写入。

## Scope

- **In**：新包的六面骨架（client/host/shared 按仓内布局）、词库 JSON 存储与 CRUD 路由、输入框同宽浮层、标签过滤与搜索、插入/覆盖、选中文本剪藏、一项配置、i18n（zh/en）、`docs/limits/prompt-hub.md`、版本 lockstep、测试。
- **Out**：AI 润色整面（模型选择、模型调用、结果处置与错误降级）、人格（SOUL）、技能生成、上下文推荐、`#` 触发、侧边栏菜单入口、导入导出、回收站、使用次数统计、模板变量与「插入并发送」、面板尺寸设置、SQLite 与旧数据迁移、与上游插件的数据互通。

## Boundary Candidates

- 面板渲染面（浮层组件 + 宽度对齐 + 关闭语义 + 单行条目与删除弹窗）。
- 数据面（JSON 存储 + 原子写 + host 路由）。
- 配置面（一个键的三处咬合与按钮挂摘）。

## Out of Boundary

- 不改上游包，不向它写数据，也不读它的 SQLite。
- AI 润色由别的插件承担：本包不保留模型配置、模型调用入口或润色错误降级。
- 不做多库/分享/云同步。
- 不接管宿主 composer 的发送行为（没有「插入并发送」）。
- 不做词库的全文检索索引（数据量级不需要）。

## Upstream / Downstream

- **Upstream**：上游 `@sunjuntao/dsh-prompt-library@0.17.3` 的功能形态（只作参照，MIT 可读，但按本仓规范重写，不搬源码）；DSH 的 composer 槽与输入面标准 props；本仓 `dsh-ui-plus` 的配置卡形态与 `dsh-git-worktree` 的 JSON 持久化形态。
- **Downstream**：将来若要做词库→技能生成或上下文推荐，可在这套 JSON 数据与浮层骨架上增量。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261113-ui-plus-session-info` 也挂会话头槽，但用的槽不同（header actions vs composer input），文件面不重叠；`20261113-open-in-editor-decouple` 不涉及 composer。

## Constraints

- 上游是 MIT，可参照实现细节；但必须按本仓六面布局与条款重写，不直接拷源码。
- **不引入 `node:sqlite`、不引入 `js-yaml`**：上游用它们分别做数据库与 settings/frontmatter 解析，本实现两样都不需要。
- 数据目录 `~/.dsh/prompt-hub/` 与上游 `~/.dsh/prompt-library/` 分开，避免两插件互抢。
- 若与上游同时启用，本包的「提示词」按钮（order 12）要与上游按钮（10/11）错开，不能重叠。
- `R-1-HS-CFG-1`（schema 落 `behaviors/config.ts`、值面留 `shared/config.ts`）、`R-1-HS-CFG-5`（默认值单一真源：只在 `shared/config.ts` 的 `CONFIG_DEFAULTS` 声明，schema 与设置卡都引用它）。
- `R-1-CM-TYPE-6`（浏览器侧不得 import Node 侧）、`R-1-CM-RT-9`（不新增依赖）、`R-2-CM-DEP-2`（版本 lockstep）、`R-1-CM-TEST-1`（`tests/` 镜像 `src/`）。
- `R-2-CM-DEGRADE-1/2/3`：数据文件缺失/损坏、写入失败、client 取数失败都要降级出可读态，不抛错、不伪造数据。
