---
STATUS: REVIEW_DONE
TASK: 8.2
VERDICT: APPROVED
RCS: prompt-hub test RC=0 (660 passed) / typecheck RC=0 / oxlint 6 文件 0 条 RC=0 / check:repo RC=0 / oxfmt --check RC=0 / 破坏性突变未复跑（禁改任务代码），改为逐条比对日志声称的改动点与现状代码 4/4 一致
EVIDENCE: task-back/review-8.2.md
---

## 机械检查结果

| 检查 | 结果 | 依据 |
| --- | --- | --- |
| 回归（`prompt-hub`） | PASS | 我自跑 `pnpm -C packages/dsh-prompt-hub test`：`Test Files 23 passed (23)`、`Tests 660 passed (660)`，RC=0（`/tmp/r82.log`） |
| typecheck | PASS | 我自跑 `pnpm -C packages/dsh-prompt-hub typecheck`：`tsc --noEmit` 无输出，RC=0 |
| oxlint（5 改动文件 + 1 新 spec） | PASS | `--deny-warnings` 零输出，RC=0（含 `R-1-CM-DOC-2` / `R-1-CL-I18N-*` 判定面） |
| `check:repo` | PASS | `check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））`，RC=0 |
| 格式 | PASS | `oxfmt --check` 6 文件 `All matched files use the correct format`，RC=0 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN | 6 文件零命中 |
| 密钥模式 | CLEAN | 改动面零命中 |
| 中文字面量（`src/client/**`，`i18n/` 除外） | CLEAN | 我自写脚本逐行剔注释后扫 CJK：`clip-action-capture.ts`、`clip-action-toast.tsx` 均 0 命中；文案全部经 `KEY.*` 取词 |
| 裸章节坐标 | CLEAN | `dsh(no-plan-coordinate)` 零报错；注释里的 `4.x` / `8.1 评审的 F-2` 属票号引用，与已提交的 8.1 同形态 |
| 边界（`_Boundary: client/panels/clip-action_`） | WITHIN | 改动 = `src/client/components/panels/clip-action.ts`（改）、`clip-action-capture.ts` / `clip-action-toast.tsx` / `clip-action-toast.module.css`（新）、`tests/client/components/panels/clip-action.spec.ts`（改）、`clip-action.spec.tsx`（新）；未改 `i18n` / `behaviors` / `shared` / `index.ts` / `tasks.md` / `design.md` |
| 边界审计 | CLEAN | 入向只取 `behaviors/api.ts`（类型）、`i18n`（键）、`shared/prompt-entry.ts` + `shared/protocol.ts`（类型与常量），无上游行为下沉；未把面板/草稿的能力拉进来（见 F-3） |
| RED 证据 | VERIFIED | `impl-8.2-red.log`：`Tests 15 failed | 645 passed (660)`、RC=1；15 例全为 `clip-action.spec.tsx` 的行为断言失败（`expected undefined to be '第一行有内容'`、`expected 0 not to be 1`、`expected false to be true` 等），非模块解析失败 |
| 验证证据自洽 | PASS | GREEN 单条 `RC=0` + `Tests 660 passed (660)`（与我自跑一致）；RED `645+15=660`、GREEN `660` 自洽；`impl-8.2.log.typecheck.log` 单条 `RC=0`；`.log` 时间（16:06:48/16:06:49）晚于最后一次源码改动（16:06:12、16:06:46），证据对当前代码是新鲜的，我仍复跑一次确认 |

## 逐条核对（评审要求 1–9）

1. **载荷正确性** — PASS。`capturedAt` 取 `ClipCaptureShares.now`（缺省 `new Date()`），`buildClipCapture(state, now)` 与 `createClipCapture` 两处都走注入时钟；用例换时钟即换值（`2026-11-14…` vs `2026-11-15…`），另有「缺省时取真实时间且与 `Date.now()` 差 <60s」一例，硬调 `Date.now()` 无法同时过这两条。角色：`...(role === null ? {} : { role })`，判不出时**键不存在**，用例断 `'role' in source === false`（不是 `undefined`、不是空串），突变日志「判不出也写 role 键 → RC=1」与现状代码一致，我比对确认代码仍是条件展开。无伪造路径（`ClipSourceRole` 只有 `'user' | 'assistant' | null`）。
2. **截断口径** — PASS。按码点（`Array.from` 拆 → 切片 → join），非 `String.length`；代理对钉住（`'😀'.repeat(8001)` → `body === '😀'.repeat(8000)`）；「恰好 8000 不截」有独立断言，突变 `<` 替换 `<=` 时正是该例变红（我比对现状代码仍是 `points.length <= CLIP_BODY_MAX_LENGTH`）。提示文案取自 `KEY.clipTruncated`（`zh` 值为「已截断为前 8000 字符」），未自造字符串。
3. **预填标题** — PASS。长首行（`'提示词'.repeat(30)`）、单行无换行（同上，另断 `body` 保持整行，即**截首行而非整段截断**）、首行为空/前置空行（`'   \n  首行内容  \r\n第二行'` → `首行内容`；`'第一行\n\n第三行'` → `第一行`；全空白 → `null`）三种各有用例；标题从**截断后**正文派生（超长用例断 `title === '长'.repeat(40)`），且按码点截（emoji 标题用例）。`PROMPT_DISPLAY_TITLE_LENGTH` 经核对为 40。
4. **成功后三件事** — PASS（含一处鉴别力说明，见 F-3）。清选区是真实 `document.getSelection().removeAllRanges()`（断言 `rangeCount === 0`，非替身）；关浮标是真实 DOM 摘除（`badge() === null`）；toast 是 `notify` 收到一条 `tone: 'success'` + `message === zh[KEY.clipSaved]`（截断时 `hint === zh[KEY.clipTruncated]`、且只有一条提示不叠两条）。「不打开词库浮层」「不改草稿」两条断言**存在**（`openPanel` / `setDraft` 零调用），但无鉴别力，见 F-3。
5. **mousedown preventDefault** — PASS。断言 `down.defaultPrevented === true`，并同例断「mousedown 不顺手建档」（浮标仍在）；突变摘掉 `addEventListener('mousedown', …)` 时该例变红，与现状代码（`clip-action.ts:215` 注册、`:224` 在 `removeSurface` 一并摘除）一致。
6. **最小实现原则** — **可接受**（附加一句保留，见 F-6）。理由：`clip-action.ts` 是选区判定 + DOM 渲染，`clip-action-capture.ts` 是纯打包（`buildClipDraft`/`buildClipCapture`）+ 异步建档 + 收尾，两半依赖面不同（前者要 `document`/`window`，后者只要替身时钟与建条目路由），且 `mountClipAction` 是「保存成功关浮标」这条断言唯一可达的焊点——拆分的收益是关注点分离 + 该断言可写，不是等价搬移。**但**模块头「要能脱离浮标单独测」的收益并未兑现：纯函数仍与 DOM 用例同放在 jsdom 的 `clip-action.spec.tsx` 里，没有独立的环境隔离用例。另：`clip-action-toast.module.css` 是仓内既有形态（每个组件一份同名 `.module.css`，5 处先例），不算多余抽象。
7. **toast 通道** — PASS（两处小瑕疵见 F-4 / F-5）。`role="status"` 沿用本包既有做法（`prompt-hub-panel.tsx:501`、`polish-action.tsx:458` 同为 `role="status"` 一行提示，错误用 `role="alert"`，`entry-form.tsx:278` 先例），未自造 toast 服务、未引第三方。样式全部走 `--dsw-*` 官方 token，且**兜底色值与既有 module.css 逐字相同**（`#eee`、`rgba(20,20,28,0.92)`、`#c93b3b`、`rgba(235,235,245,0.6)`、`var(--dsw-elevation-prominent)` 均可在 `polish-action.module.css` / `prompt-hub-panel.module.css` 找到同值）。
8. **8.1 遗留 F-1 / F-2 关闭情况** — 均**真关闭**。F-1：新增用例 `vi.spyOn(document,'removeEventListener')` 断两个事件名各摘一次，且 `scroll` 连第三个参数 `true`（捕获标记）一起对上——比 8.1 建议更严；突变日志「删两行 `removeEventListener` → RC=1，失败的是该新例」与现状代码（`dispose` 内两行仍在）一致。F-2：`isCollapsed` 判据已删，模块头写明「折叠的 `toString()` 恒空，删掉后全用例仍绿」，`rangeCount === 0` 保留并注明是 `getRangeAt` 的到达性守卫；突变 F-2a（加回折叠判据）RC=0 与该裁决自洽。另 F-4（mousedown）亦按票面关闭。
9. **规范** — PASS。零中文字面量、无裸章节坐标、`RC=` 行与计数自洽（见上表末两行）。

## 突变记录复核（不自做破坏性突变）

`不要改任务代码` 与「自发突变」冲突：本轮不复制 8.1 的备份-改-还原做法，改为把 `impl-8.2-mutation.log` 声称的六条改动点逐条对回现状代码——`points.length <= CLIP_BODY_MAX_LENGTH`（截断边界）、`role === null ? {} : { role }`（不伪造角色）、`addEventListener('mousedown', …)`（F-4）、`dispose` 内两行 `removeEventListener`（F-1）四条与日志所述**一致**；失败用例名逐字存在于 `clip-action.spec.tsx` / `.ts`（用例总数 16 + 11 = 27 与日志的 `1 failed | 26 passed (27)` 一致，`15 passed (16)` 亦一致）。日志自报「改动已全部还原」，`git status --porcelain -uall` 亦只见本任务文件，无残留。

## FINDINGS

1. **F-1（Important，上报，非本票整改）** 需求 5.4 的「轻量提示」与 5.5 的截断说明在真实界面仍**无挂载点**：`ClipToast` 在本包 `src/` 内零消费者，`mountClipAction` 同样零消费者（`grep -rn "ClipToast\|mountClipAction\|createClipCapture" src/` 只命中定义处）；用例只在 React 隔离渲染里断组件本身。9.1 票面写的是「三处槽位（两个 `conversation.input.left` 项、剪藏浮标）与设置卡」，**未点名剪藏提示的挂载**。形态与 6.6 的 `EntryForm` 零消费者同构（该条即按「上报，非本票整改」处理）。建议控制器在 9.1 票面补一句「剪藏成功提示（含截断说明）随浮标槽位一并挂载，剪藏路径不打开面板」，否则 5.4 会在 9.1 再漏一次。本票内不可整改：提示面需要宿主渲染位，属 9.1 边界。
2. **F-2（Suggestion）** design 的 `ClipAction` §State Management 明写「同一选区重复点击由按钮 `disabled` 防抖」，实现改用建档面内 inflight promise 去重。行为等价且有用例（连点两次只建一条、只出一条提示），不构成缺陷；但模块头给的理由「浮标不归本模块管（8.1 的按钮没有『进行中』状态）」与本票同一 diff **相悖**——本票就改了浮标（加 `mousedown`、加 `dismiss()`），加一个 busy 位在同一 `_Boundary` 内是可达的。建议控制器在 design 或 `decisions.md` 收一句等价实现裁决，避免后续票照 design 再补一个 `disabled` 形成双保险。
3. **F-3（Suggestion）** 「不打开词库浮层」「不改草稿」两条零调用断言**存在但零鉴别力**：`mountClip` 把 `setDraft` / `openPanel` 塞进 `shares` 后整体 `as unknown as ClipActionMountShares`，而 `mountClipAction` 只读已知字段，两个替身**没有任何可达通道**——任何实现（含违规实现）都让它们保持 0 次调用，断言的通过与实现无关。真正的保证是依赖面里没有这两个口子（这一点成立且有价值）。建议把该例注释改成「形态记录：建档路径的依赖面不含草稿与面板」，或改成对依赖面的显式断言，别让后继票误读为「5.4 已被突变保护」。
4. **F-4（Suggestion）** 同一个 token `--dsw-alias-label-warn` 在本包有**两个兜底色值**：`entry-form.module.css:73` 为 `#e8a33d`，新 `clip-action-toast.module.css:42` 为 `#d6a03d`。token 命中时无感，token 缺失时截断说明与表单警告会呈现两种黄。建议与新文件同批改成既有值。
5. **F-5（Suggestion）** 提示层 `z-index: 60`，与浮标同层，但低于词库面板的 `z-index: 990`（`prompt-hub-panel.module.css:15`）。面板开着时剪藏成功提示会被面板整体盖住（叠层顺序问题，非布局抖动）。design 未规定提示层级，建议提一层或写明「面板开启时不重叠」的取舍。
6. **F-6（FYI）** 码点截断与「首行 40」这两个口径在本仓已是第三处实现：`shared/prompt-entry.ts` 的 `truncateCodePoints` / `fallbackDisplayTitle` 是私有的，`clip-action-capture.ts` 又写了一份。不导出是边界保守（改 shared 导出面会越出本票），可接受；但「4.x 的 12000 / 上游 2000 / 本票 8000 同为码点口径」目前只写在注释里，建议 `prompt-entry.ts` 侧加一句反向指针，避免第四次复制。
7. **FYI** `mountClipAction` 的 `void capture.save(state)` 无 `catch`：`shares.create` 若 reject 会成为未处理拒绝（当前 `api.ts` 的五个薄函数只回 `PromptHubApiResult`、不 reject，故不是缺陷，与 6.7 评审第 ③ 条同口径）。另 inflight 去重对**不同选区**同样生效：第二次点击的文本会被静默丢弃且无提示——当前 UI 无法在同一时刻产生两个选区（点下去即改选区，浮标随之重算），故只是记一笔。
8. **FYI** 需求 5.1 原文有「预填标题…供用户确认后保存」，而 design 的剪藏时序（`design.md:266–273`）与 8.2 票面都是**即建即存**、成功只 toast。8.2 照 design 实现，属 spec 层既存裁决（自 8.1 起即如此），非本票偏差；建议在 `decisions.md` 留一行，免得后续被人按需求原文读成「缺确认步骤」。

## 结论

票面两条可观察完成（`clip-action.spec.tsx` 的建档载荷 / 截断提示 / 清选区三断言，`impl-8.2.log` `RC=0`）均由真实行为断言承载，载荷正确性（注入时钟、角色缺键）、截断口径（码点、代理对、恰好 8000）、标题三种形态、成功后三件事、`mousedown` 阶段 `preventDefault` 全部有例且有突变证据；8.1 的 F-1 / F-2 / F-4 三条遗留真关闭；三文件拆分判为**可接受**。无 Critical；1 条 Important 是接线归属（`ClipToast` 零消费者 → 9.1 票面需点名），不属本票整改范围；其余 Suggestion 均为一处注释 / 一个色值 / 一层 z-index 级的收尾。
