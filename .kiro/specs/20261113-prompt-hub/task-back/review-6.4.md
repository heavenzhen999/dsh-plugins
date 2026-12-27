---
TASK: 6.4
VERDICT: APPROVED
REVIEWER: rev-6-4
ROUND: 2（整改复评）
PROTOCOL: ~/.agents/skills/kiro-review/SKILL.md
---

# 6.4 列表、搜索与标签过滤 — 复评

## 一、复评范围

首轮 REJECTED 的两条整改（R1 空态 DOM 归属、R2 三参签名）+ 控制者裁决的四项口径。其余（匹配语义、AND/交集、两态判定、几何三处、i18n、占位标记、未越界）首轮已核实通过，本轮只确认整改未把它们改坏。

## 二、控制者裁决落地核实

### 1. 三参签名与传参次序 — 与 design 一致，无弄反
- `design.md:281` 指定 `filterEntries(entries, query, tags)`；`filter.ts:76–83` 现为 `(entries, query, tags)` 三参 ✓
- `resolveListState` 内部 `filterEntries(entries, filter.query, filter.tags)`（L96）——次序正确 ✓
- `query` 为 `string`、`tags` 为 `readonly string[]`，三者类型互斥，交换即 `tsc -b` 报错（RC=0）→ 静态上排除弄反 ✓
- 运行期另有直调用例可暴露次序：「关键词 + 双标签」`filterEntries(ENTRIES,'HELLO',['greeting','en']) → ['a']`（`filter.spec.ts:135`）、`'hello' + ['zh'] → ['b']`（L133）；**「关键词命中但标签不命中」**`filterOf('hello',['db']) → []`（交集用例）与 `'hello'+['zh','db'] → []` 均在 ✓
- `resolveListState` 仍收 `PanelFilterState`（6.5 渲染侧的现成入参），不要求调用方拆字段 ✓

### 2. `null` 分支两条路径 — 按变量优先，锚定态口径未动
- `readChatContentWidth()`（`prompt-hub-panel.tsx:127–134`）读 `document.documentElement` 的 `--dsh-chat-content-width`，空串/非数/非正一律 `null`；与 `panel-anchor.ts:45` 的变量名、读取点、有效性判据同源 ✓
- 兜底式 `Math.min(chatContentWidth ?? vw − 32, vw − WIDTH_CLEARANCE)`（L190–193）：变量优先、缺失退 992、且始终与可用宽取小、写成显式像素值 ✓
- 两条用例各钉一条路径：「变量可读 748 → `width: 748`」、「变量缺失 → `innerWidth − 32` = 992」✓
- **锚定态未被改口径**：`width = rect === null ? fallbackWidth : min(rect.width, vw − 32)`（L194）；实测宽三例仍绿（520 / 640 / 1008）✓
- 新增 `useState(readChatContentWidth)` + 随 `anchor.subscribe` 每次 apply 重读（L247–253），主题/断点切换不会停在旧值 ✓
- **design 依据成立**：`design.md:461` 明文「→ `null`（此时面板按聊天内容区宽度渲染并附 `max-width`）」，且与 `panel-anchor.ts` 第 17–20 行的四级降级链描述一致。**首轮我判「design 未规定宽度来源」有误**，控制者的整改口径才是 design 原文，特此更正；design 无需改动。

### 3. 空态 DOM 的接口边界 — 可交，6.5 只需渲染
- 交出物：`PromptListEmpty = 'none' | 'no-match' | 'no-entries'`（三值，`no-entries` 优先于筛选条件，`filter.ts:95`）+ `resolveListState(entries, filter) → { entries, empty }`
- 动作面：`PanelStateApi.clearFilter()` 是既有公开成员（`panel-state.ts:57`，本轮未改该文件），无需新增接口
- `tasks.md` 6.5 票面已补「列表项渲染与两种空态（承接 6.4 交出的 DOM）…走 `clearFilter`…两态互斥，文案取 `empty.*` 键」及对应可观察完成（两态互斥 + 点清除筛选后过滤清空且列表恢复）✓；`_Depends: 6.2, 6.3, 6.4` 已含 6.4 ✓
- 结论：6.5 只写渲染与动作接线，不需要回头改 `filter.ts` ✓
- 回执措辞已从「留给 6.5/6.6」改为「交 6.5」，与控制者裁决一致 ✓

## 三、机械检查（读落盘证据，未复跑全量）

| 检查 | 结果 | 依据 |
|---|---|---|
| Tests | PASS（RC=0，16 files / 529 passed；较上轮 +2 与新增用例数吻合） | `impl-6.4.log` L27–32 |
| oxfmt / tsc -b / oxlint | PASS（均 RC=0） | 同上 L33–44 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN | 四改动文件 grep 零命中 |
| 裸 `§数字`（含 `describe`/`it` 标题） | CLEAN | 同上 |
| JSX 中文字面量 | CLEAN | 面板 grep 零命中 |
| 越界面 | CLEAN | `panel-state.ts`、`i18n/`、`behaviors/` 均未改；`panel-anchor.ts` diff 为空；三份规格文档未改，仅 `tasks.md` 加裁决注记与 6.5 票面 |
| RED | VERIFIED（首轮 18 例全 `AssertionError`，带具体值） | `impl-6.4-red.log` L51、L425 |
| 变异 | VERIFIED（4 次各 `RC=1` + `RESTORED_OK`，第 4 条专打变量分支：`expected 992 to be 748`） | `impl-6.4-mutation.log` L1–3、L104、L247、L333、L395 |

## 四、发现（均不阻塞）

1. **FYI — `null` 分支的变量路径在生产中极少触发**：`panel-anchor.ts` 的 `degrade()` 在返回 `null` **之前**已试过同一个 `--dsh-chat-content-width`，故面板读到 null 时该变量通常仍为空，实际生效兜底一般还是 992。当前实现对 design 忠实、也确实是对的方向；真正的宽度来源改善在「anchor 回传降级宽度」，已按裁决归 6.5（`tasks.md:341` 已登记显式降级标记）。6.5 收口时注意别在面板里再读第三遍同一变量。
2. **Suggestion — 回执把变异当成了 RED**：回执「### RED」节引用 `expected 992 to be 748`，该断言实际出自**变异 4**（`impl-6.4-mutation.log` 11:33）；`impl-6.4-red.log`（11:23）仍是首轮 RED，标题为「锚点返回 null 时给出显式兜底宽度…」、断言为 `expected NaN to be 992`、总数 40，与现行用例不同步。建议回执分开标注「首轮 RED」与「整改轮新增分支的变体验证」，避免下次评审据旧日志推断。
3. **Suggestion — `stubChatContentWidth` 全量替换 `window.getComputedStyle`**：顺带给 `isRendered` 造了 `display`/`visibility`（注释已说明）。目前无害，但将来若有用例依赖真实 computed style 会失真；可考虑只桩该变量的读取。
4. **FYI — 锚定态宽度上限 `100vw−16` 与降级态 `100vw−32` 口径不一**（继承 6.2；本票新用例把 1008 钉为锚定态期望）。维持首轮判断，不阻塞。
5. **FYI — 未建提交**：工作区 6 项（2 改 4 新）。收口随票提交时含 `impl-6.4.md` / `review-6.4.md`，不含 `.log`。

## 五、裁决

**APPROVED**。R1 按控制者裁决归属 6.5 且 6.5 票面已成文，接口（三值 + `clearFilter`）足够让 6.5 只写渲染；R2 三参签名与 design 对齐、传参次序经类型与用例双重钉住；`null` 分支按 design 原文（`design.md:461`）实现，锚定态宽度口径未受影响；几何三处修复、匹配语义、AND/交集、两态判定、i18n 与门禁证据全部维持在通过状态。首轮关于「design 未规定 `null` 宽度来源」的判断由本复评撤回。

遗留三条 Suggestion/FYI 均为非阻塞，可在 6.5 或收口时顺带处理。
