---
STATUS: REVIEW_DONE
TASK: 8.1
VERDICT: APPROVED
RCS: prompt-hub test RC=0 / typecheck RC=0 / oxlint RC=0 / check:repo RC=0 / fmt RC=0 / 自做突变 10 处（8 处变红、2 处不变红，已还原字节一致）
EVIDENCE: task-back/review-8.1.md
---

## 机械检查结果

| 检查 | 结果 | 依据 |
| --- | --- | --- |
| 回归（prompt-hub） | PASS | 我自跑 `pnpm -C packages/dsh-prompt-hub test`：`Test Files 22 passed (22)`、`Tests 643 passed (643)`，RC=0；新 spec 单独计 10 例 |
| typecheck | PASS | 我自跑 `pnpm -C packages/dsh-prompt-hub typecheck`：`tsc --noEmit` 无输出，RC=0 |
| oxlint（两文件） | PASS | `npx oxlint --config .oxlintrc.json --deny-warnings` 两文件 0 条，RC=0 |
| `check:repo` | PASS | `node scripts/check-repo.mjs`：`check:repo通过（扫描 18 段 / 10 包）`，RC=0 |
| 格式 | PASS | `oxfmt --check` 两文件 `All matched files use the correct format`，RC=0 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN | 两文件零命中 |
| 密钥模式 | CLEAN | `sk-` / `api[_-]?key` / `password` / `secret` / `Bearer ` 零命中 |
| 中文字面量（`src/client/**`，i18n 除外） | CLEAN | `clip-action.ts` 的 CJK 全部落在注释/JSDoc 内，字符串字面量零 CJK；测试标题与 fixture 中文属本仓既有形态（标准 `1-client-locales与样式.md`：「测试断言用的 fixture 字符串不属于文案」） |
| 裸章节坐标（`R-1-CM-DOC-2`） | CLEAN | `dsh(no-plan-coordinate)` 零报错（两文件的注释与字符串都在判定面内） |
| 边界（`_Boundary: client/panels/clip-action_`） | WITHIN | 改动只有 `src/client/components/panels/clip-action.ts`、`tests/client/components/panels/clip-action.spec.ts` 两个新增文件 + 本回执/实现回执；未改 `i18n`、`behaviors`、`index.ts`、spec 文档 |
| 边界审计 | CLEAN | 唯一跨模块依赖是 `behaviors/panel-anchor.ts` 的 `COMPOSER_CARD_SELECTOR` 常量（只读、无行为耦合，与 7.1 裁决「DOM 回落与面板定位同一真源」同口径），以及 `i18n` 的 `KEY.clipSave`；无上游行为下沉、无未声明共享所有权 |
| RED 证据 | VERIFIED | `impl-8.1-red.log`：`Tests 7 failed | 636 passed (643)`、`RC=1`；7 例全为 `clip-action.spec.ts` 的**行为断言**失败（`expected null not to be null`、`expected undefined to be '40px'`），非模块解析失败 |
| 验证证据自洽 | PASS | `impl-8.1.log` 单条 `RC=0` + `Tests 643 passed (643)`（与我自跑一致）；`impl-8.1-mutation.log` `RC=1` + `Tests 3 failed | 7 passed (10)`（我自做同形态突变复现 3 红）；typecheck log 单条 `RC=0` |

## 我自做的突变矩阵（只信自己跑的）

做法：对 `src/client/components/panels/clip-action.ts` 逐条摘判据，单跑 `vitest run tests/client/components/panels/clip-action.spec.ts --maxWorkers=1`，每轮从 `/tmp` 备份还原，末轮 `md5` 与原文件一致（`cf758b09…`），`git status --porcelain` 仍只有原三个新增文件。

| 突变 | 结果 | 结论 |
| --- | --- | --- |
| M1 删 `dispose` 里两行 `removeEventListener` | **RC=0（10/10 绿）** | 监听是否真摘**无用例保护**（`disposed` 守卫兜住），见 F-1 |
| M2 排除面去掉 `COMPOSER_SEAT_SELECTOR` | RC=1，1 例红 | composer 容器排除真在测行为 |
| M3 排除面去掉 `COMPOSER_CARD_SELECTOR` | RC=1，1 例红 | composer 卡片排除真在测行为 |
| M4 删判根行（`[data-conversation-scroll]`） | RC=1，1 例红 | 「根外不出 / 不拿 body 兜底」真在测行为 |
| M5 排除面去掉 `PLUGIN_SURFACE_SELECTOR` | RC=1，1 例红 | 插件面排除真在测行为（该例刻意把插件面放进根内，判根不会顺带盖住） |
| M6 删 `selection.isCollapsed` 判据 | **RC=0** | 折叠分支冗余（trim 分支兜住），行为仍正确，见 F-2 |
| M7 删 `rangeCount === 0` 判据 | **RC=0** | 无范围分支冗余（空选区 `isCollapsed` 为真），行为仍正确，见 F-2 |
| M8 删「Range 无矩形时回落元素矩形」 | RC=1，2 例红 | 位置降级路径真被断言钉住 |
| M9 摘掉 `scroll` 的 capture（`, true`） | RC=1，1 例红 | 「捕获阶段重算」真被断言钉住（子节点派发的不冒泡 scroll 收不到） |
| M10 删 `document.addEventListener('selectionchange', …)` | RC=1，10/10 红 | 监听注册是入口，去掉即全灭 |

## 逐条独立核实（票面与评审口径）

1. **判根只认 `[data-conversation-scroll]`，无 body 兜底**。`read()` 对 `startContainer` / `endContainer` / `commonAncestorContainer` 三点各自 `closest` 判根，任一为 `null` 即不出；没有「找不到根就放宽」的分支（M4 变红即证）。跨根选区因 `commonAncestorContainer` 落到根外被拦，语义正确。`docs/limits/prompt-hub.md:15` 已把「上游改标记即静默不出现」登记为已知依赖。
2. **排除面三条都是 data 属性判据，不靠 class/文本**：`[data-composer-seat]`、`[data-composer-card]`（`behaviors/panel-anchor.ts` 同一真源）、`[data-prompt-hub-surface]`。插件自身节点被选中的用例存在（`clip-action.spec.ts:163`），且 M5 变红证明它不是在测判根。补充一条已核实的事实：`[data-composer-seat]` 是真实宿主标记——它是 `[data-conversation-scroll]` 的**直接子**（`历史计划文档` 记上游 `ConversationRoot.tsx:367/378`），因此 composer 选区在判根处能通过、必须靠这条排除挡下，排除面不是摆设。
3. **三种空全覆盖**：`rangeCount === 0`、`isCollapsed`、`trim()` 为空，且断言的是「节点不在 DOM」（`querySelector` 为 `null`），不是 `display:none`。M6/M7 不红说明后两条判据冗余（行为由 trim 兜住），但它们不改变可观察行为，需求 5.2 的不变量（无选区不出现）有行为级证明。
4. **浮标不在 DOM 且 portal 到 body**：`removeSurface()` 走 `surface.remove()`；用例断言 `badge()` 为 `null` 且出现时 `parentElement === document.body`。实现是命令式 `document.body.append`（无 React portal），对票面「portal 到 body」的可观察面等价成立。
5. **监听可回收**：`dispose()` 摘 `selectionchange` 与 capture `scroll`、摘浮标、置死，且可重复调用；用例断言 dispose 后同样的 `selectionchange`、`scroll`、手动 `recompute()` 都不再唤回浮标。但 M1 证明「真的调了 `removeEventListener`」这件事本身无用例保护（见 F-1）。
6. **scroll 用 capture 且能重算**：`addEventListener('scroll', recompute, true)`；用例在容器上派发不冒泡的 `scroll` 并断言位置从 `40px` 更新到 `200px`，M9 变红即证 capture 是必要条件。
7. **位置**：`Range.getBoundingClientRect()` 优先，缺席回落元素矩形（M8 证明降级路径被钉住）；左缘夹取到 `[8, 视口宽−8]`，下方放不下按常量高度翻到上方——翻转与夹取只影响外观，不参与任何判定。两个几何缺口见 F-5。
8. **突变验证**：见上表，8 处变红、2 处不变红，未变红的两处都只是冗余守卫，不是行为缺口。
9. **规范**：`_Requirements` 的 5.1 / 5.2 各有可观察行为承载（出浮标 / 空选区不出）；票面指定 `.spec.ts` 与实现一致；测试**没有**用纯函数替身绕过渲染——用例真实建 DOM、真实 `document.getSelection()`、真实 `document.dispatchEvent`，断言的是 `document.body` 里的节点与 `style.left/top`，因此「浮标出现 / 不出现」是渲染面断言而非只测判定。角色默认 `null`、由 `resolveRole` 注入（注入即生效、不猜宿主结构），符合 design 与需求 5.3 的「判不出不伪造」口径。

## 发现（按严重级别）

- **F-1（Suggestion）** `dispose` 的监听摘除零保护。删掉 `clip-action.ts:257-258` 两行 `removeEventListener` 后 10/10 仍绿（`disposed` 守卫兜住），`impl-8.1.md` 的「dispose 摘掉两个监听」只有代码保证。建议补一条 `vi.spyOn(document, 'removeEventListener')` 断言两个事件名各被摘一次，否则将来把守卫改成「仍在监听时先重算」就会把两个 document 监听永久泄漏。
- **F-2（Suggestion）** 折叠与无范围两条判据是冗余防御（M6/M7 不红）。行为仍由 trim 分支保证，不算缺口；但测试注释与文件头「三者任一命中即视为无选区」容易被读成三条各自被钉住。保留即可，建议在注释里写明「后两条是防御冗余，行为由 trim 兜底」，避免后继票误判覆盖度。
- **F-3（Suggestion）** design 498 的排除面写作 `[data-conversation-seat]`，该标记在宿主与本仓**零命中**；实现用的是真实存在的 `[data-composer-seat]` + `[data-composer-card]`。实现选择正确（照 design 原字写会让 composer 排除变成死判据），但属于对已批准 design 的静默替换，建议控制器就地修订 design 属性名（参照 7.4 对 Out of Boundary 的就地修订），不要留到 8.2/9.1 再撞。
- **F-4（Suggestion，转 8.2/9.3）** 真实浏览器里的点击路径未获证明：`mousedown` 默认动作会折叠原选区 → 本模块的 `selectionchange` 监听在 `click` 之前就把 `current` 置 `null` 并摘掉浮标，`onActivate` 不会触发。jsdom 不实现默认动作，现有「浮标是可点击入口」用例只证明 handler 接线。建议 8.2 接点击时给浮标加 `mousedown` / `pointerdown` 的 `preventDefault`（仓内先例 `dsh-git-worktree/src/client/components/base/searchable-select.tsx:296`），并把「点击后仍拿到当前选区」列入 9.3 已有人工项「剪藏」。**取证限制**：我试图用无头 Chrome 实测，本环境 Chrome 启动即 `Trace/BPT trap: 5`、浏览器插件会话也无法连上页（`Receiving end does not exist`），故未能机械取证，此条按规范推断与仓内先例提出，不据此判 REJECTED。
- **F-5（Suggestion）** 几何边界零用例：① `positionOf` 只在翻转分支做上下夹取，选区滚出视口上方时 `rect.bottom + GAP` 为负，`top` 直接为负、浮标落在视口外；② `BADGE_HEIGHT = 28` 是估算常量，文案换成长文案时翻转会与选区重叠。两者只影响外观，不影响判定与激活，可在 8.2 连带补。
- **F-6（FYI）** `PLUGIN_SURFACE_ATTRIBUTE` 目前只有浮标自身带；两个既有 portal（`prompt-hub-panel.tsx:471`、`polish-action.tsx:388`）未挂该属性。当前这两处都 portal 到 body、在判根处已被排除，故无行为缺口；但文件头「后续面板/卡片挂同一个属性即可复用这条」属未兑现承诺，9.1 接线时补齐或改写措辞。
- **F-7（FYI）** design 498 写的是 `panels/clip-action.tsx`，实现为 `.ts`（无 JSX，票面 `_Boundary` 与可观察完成均写 `clip-action`，保持 `.ts` 合理）；design 的 Dependencies 未列 `behaviors/panel-anchor.ts`，实际只 import 一个常量，无行为耦合，建议控制器在 design 补一句依赖说明。

## 结论

票面三条可观察完成与 `_Requirements` 5.1 / 5.2 均有真实行为断言承载，三处关键判据（判根、三条排除面、scroll 捕获）经我自做突变逐一变红；无 Critical / Important。F-1/F-2 落在本模块自身，F-3 需控制器改 design，F-4/F-5/F-6 转 8.2 / 9.1 / 9.3 消化（与 tasks.md 的 Implementation Notes 同一承载方式）。
