---
STATUS: APPROVED
TASK: 12.5
RC: 0
EVIDENCE: task-back/review-12.5.md
---

## 评审摘要

复核 `git diff` 全部 10 文件（5 源 + 5 测）+ `icon.tsx` 全文 + design 282–310 / 551–626 / 325–365 + 需求 1.3–1.6 + 任务 12.5。结论：图像优先 → 线稿兜底落地正确，四类分支（img / onError / 空串 id / 未知 id）恒渲染一个可见节点，无 `display:none`、无 `return null`；`{id,failed}` 使换行自动重置；`iconUrl` 只拼 `OPEN_IN_EDITOR_API.icons`。三处调用点（18 / 15 / 14）+ 服务面均走同一 `EditorIcon`，无内联 `<img>`（`rows.tsx:314` 的 `<svg>` 是复制行图标，非编辑器图标）。范围外改动仅注释。无语义缺陷，判 APPROVED；两条非阻塞建议见 FINDINGS。

## 证据明细

**1 · 分支可见性（重点项 1）**
- `icon.tsx:56-71` img 分支：`src={iconUrl(id)} width={size} height={size} draggable={false} alt=""`；`icon.tsx:73-92` 线稿分支恒返回 `<svg ... aria-hidden>`。
- 全文件 93 行，grep 无 `display`、无 `hidden`、无 `return null`；唯一条件分支是 `id !== '' && !failed`，两个出口都是元素。
- 空串 id（`open-in-app-menu.tsx:503` 的 `currentApp ?? ''`）直接走线稿，不发请求（`icon.spec.tsx` 有专例）。

**2 · onError 语义（重点项 2）**
- `icon.tsx:47-51` `IconFailure { id, failed }`；`icon.tsx:54` `failed = failure.id === id && failure.failed` —— id 变化即回到图像优先，无 effect 回写、无全局缓存（每实例独立）。
- 测试 `失败态按实例记忆，id 变化即重置`：qoder 打失败 → rerender vscode → 断言 img 回来且无 svg。

**3 · iconUrl 契约（重点项 3）**
- `editors-api.ts:96-97` `return \`${OPEN_IN_EDITOR_API.icons}/${editorId}\``，复用 `shared/protocol.ts:22` 常量（该文件未改动，常量由 12.4 提供），无官方前缀字面量。
- `editors-api.spec.ts` 三例：单 id、名册 35 项逐项 `toBe(`${prefix}/${id}`)` 且 `not.toContain('/open-in-app/')`、未知 id。

**4 · 统一组件（重点项 4）**
- 会话头行 `open-in-app-menu.tsx:440`（18）、主按钮 `:503`（15）、工作区行 `rows.tsx:203`（14）、跨插件服务面经 `open-in-app-menu` 同一组件。
- `grep -rn '<img\|<svg' src/client` 除 `icon.tsx` 外仅 `rows.tsx:314` 复制行图标（`CopyIcon`，双矩形，与编辑器图标无关）；无第二份线稿渲染逻辑。

**5 · 边界与范围（重点项 5）**
- `_Boundary: EditorIcon, EditorsApi`：`icon.tsx`（新行为）、`editors-api.ts`（新增 `iconUrl`）；`icon-paths.ts` 仅注释/口径改写，`EDITOR_ICONS` / `FALLBACK_ICON` / `iconOf` 数据与签名零改动 —— 对应票面「线稿表与兜底图形保持原样，口径改为兜底线稿表」。
- `open-in-app-menu.tsx`（2 行注释）、`rows.tsx`（2 处注释块）为口径同步，**无行为改动**，属必要连带；五个测试文件为「可观察完成」所要求。`git status --porcelain -uall` 仅这 10 文件 + 回执。
- 未触碰 host 侧（`icons.ts` / 路由 / `protocol.ts`）与名册、`tasks.md`。
- 门禁：无新增文件，路径深度不变（`packages/dsh-open-in-editor/src/client/components/menu/icon.tsx` 6 段），未引入 `assets`。

**6 · 线稿表口径（重点项 6）**
- `icon-paths.ts` 头注改为「兜底线稿表（图像取不到时的回落图形）」，并显式写明「**不承担主打图标职责**」；`名册图标的唯一真源` / `随包图形数据` 已消失。
- `grep -rn '主打图标\|随包图形数据\|唯一真源' src/client` → 仅命中新口径否定句 `icon-paths.ts:6` 与无关的 `i18n/index.ts:248`。`viewBox` / 键集纪律条款保留。

**7 · 测试质量（重点项 7）**
- 全部走真实组件：`icon.spec.tsx` 直接 import 真实 `EditorIcon` / `iconUrl` / `iconOf`，无 mock、无内部状态直写；失败一律 `fireEvent.error(img)` 真触发回调（jsdom 不取图，必须显式发 error，符合既有 `fireEvent` 用法）。
- 断言到 DOM：`img.getAttribute('src') === \`${ICON_PREFIX}${id}\``（35 项逐项）、失败后 `img` 消失 + `svg path` 数 = `iconOf(id).d.length`、未知 id 回 `FALLBACK_ICON.d.length`、`img + svg 计数恒为 1`（覆盖「不空框」）、`style`/`display` 为空。
- 删除的旧断言（「无 img、无 onError」）与新口径互斥，属就地改写；用例总数 486 与 RED 同批，无删测。

**8 · 机械验证**
- 落盘证据 `/tmp/t-12.5.log`：mtime 17:54:16 晚于最后改动 `editors-api.spec.ts` 17:54:10（新鲜），`Tests 486 passed (486)`，27 文件全绿。
- RED `/tmp/t-12.5-red.log`：`14 failed | 472 passed (486)`，失败全部指向本票新行为（`未渲染出图像节点` 16 处、`iconUrl is not a function` 4 处），非环境噪音。
- 类型检查：本轮复跑 `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（原 log 仅含 script 头，故自跑一次）。
- `oxlint --deny-warnings` / `oxfmt --check` 对变更 10 文件 → RC=0、0 warnings。
- 占位标记 `TBD/FIXME/HACK/XXX`：CLEAN；密钥特征：无新增（纯前端地址拼接）。
- 文档面：`docs/limits/open-in-editor.md` 与 README 未残留「无 `<img>` / 无 onError」旧口径（grep 零命中）。

**非阻塞建议**
1. `{id, failed}` 在 id 走 A→B→A 时不会重试 A 的图像（记忆在 `failure.id` 上）。行为上无差：host 按 id 缓存失败结果，重试仍 404；design 只要求「id 变化即重置、不写全局缓存」，故不构成偏离，但该边界无用例点名。
2. `iconUrl` 未做 `encodeURIComponent`；现有调用方只传名册 id（固定 kebab 名），无现实缺陷，若将来允许任意文案进该函数需补编码。
