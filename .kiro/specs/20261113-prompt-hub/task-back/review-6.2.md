---
VERDICT: APPROVED
TASK: 6.2
EVIDENCE: task-back/impl-6.2.log、task-back/impl-6.2-red.log、task-back/impl-6.2-mutation.log（读）+ 评审者独立复跑（最小用例集 23/23、tsc/oxlint/oxfmt）
---

# 6.2 浮层外壳、几何与面板状态 — 评审记录

评审对象：`packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx`（172 行）、`prompt-hub-panel.module.css`（37 行）、`src/client/behaviors/panel-state.ts`（114 行）、`tests/client/components/panels/prompt-hub-panel.spec.tsx`（10 例）、`tests/client/behaviors/panel-state.spec.ts`（13 例）。三份 spec 文档与 `package.json` / `pnpm-lock.yaml` 均未被修改（`git status` 只有 4 个新文件 + `impl-6.2.md`）。

## 机械检查

| 检查 | 结果 | 依据 |
|---|---|---|
| 测试 | PASS | 落盘证据 `impl-6.2.log`：15 个文件 / 497 例全绿、`RC=0`；评审者独立复跑两份 spec 的最小集：`Test Files 2 passed / Tests 23 passed`、`RC=0` |
| 证据新鲜度 | PASS | `impl-6.2.log` 的 `Start at 10:36:05`、文件 mtime 10:36:15 晚于末次源改动 `prompt-hub-panel.tsx` 10:35:54；`git status` 无 tracked 改动，证据成立，未重复跑全量 |
| TBD/TODO grep | CLEAN | 新文件内 `TBD|TODO|FIXME|HACK|XXX` 零命中 |
| 密钥 grep | CLEAN | 无凭据、无 token、无硬编码密钥模式 |
| 静态检查 | PASS | 评审者独立实跑：`tsc -b packages/dsh-prompt-hub` `RC=0`；`oxlint --config .oxlintrc.json packages/dsh-prompt-hub` `Found 0 warnings and 0 errors`；`oxfmt --check packages` `RC=0` |
| 边界 | WITHIN | 恰为票面 `_Boundary`（`client/panels/prompt-hub-panel` 的 tsx+css、`client/behaviors/panel-state.ts`）外加票面点名的两个测试文件 |
| 边界审计 | CLEAN | 未触碰 `i18n/`、`index.ts` 注册面、`contract/`、`shared/`；未建通用定位组件；未提前做 6.3（无 keydown/Esc/外点/焦点）、6.4（无列表/搜索）、6.5–6.7 |
| RED | VERIFIED | 20 条全为 `AssertionError`（无 `Failed to resolve import` / `Cannot find module`），3 条骨架期即绿为守门断言；三次变异各 `RC=1`（3 / 1 / 6 条转红）后 `RC=0` + `RESTORED_OK_1/2/3` |

## 独立核实点结论

1. **几何按票面**：`bottom = viewport.height − (rect.top − 8)`（`prompt-hub-panel.tsx:114`），换算回视口坐标即面板下边缘 = 卡片上边缘 − 8px，间距恰 8px；只写 `bottom` 不写 `top`，卡片高度变化不再漂移。宽度取锚点实测值（`:115`），额外 `min(rect.width, viewport.width − 16)` 只在「面板会比视口还宽」时触发，该场景已被需求 1.2「不出现横向溢出」否决，故不构成与「宽度与实测宽一致」的冲突（正常宿主下卡片宽 ≤ 视口 − 32，恒为实测值）。`left = clamp(rect.left, 8, …)`（`:116`），在合法区间内与卡片左缘逐像素相同，不是居中偏移。误差 ≤2px 的断言是**数值比较**内联像素值（`parseFloat` 后做差，`spec.tsx:209/223`），不是字符串比较；jsdom 无布局，因此它证明「组件原样透传锚点宽度」而非「渲染盒宽 640px」，`box-sizing: border-box` + 1px 描边保证外宽等于内联宽，结论成立（见发现 10）。
2. **降级判据自洽**：`panel-anchor.ts:100` 的降级分支确实返回 `{ left: 居中, width: 取小值, top: viewportHeight() }`，`top` 等于视口高，`panel-hub-panel.tsx:98` 的 `rect.top >= viewport.height` 正是这个哨兵，判据有 6.1 的代码依据，且两模块是票面声明的 `_Depends`。副作用见发现 4（哨兵过宽）。`data-panel-placement` 是 CSS 头注（`module.css:11`）明文登记的检查缝，同时被几何断言复核，属**可接受的形态标记**；但「anchor / viewport」是定位策略词汇，未来重构改名会打断测试（见发现 7）。
3. **`null` 处置**：`role="dialog"` / `aria-modal` / `aria-label` 在唯一一处 JSX（`:157-171`）上，三条路径共用，`null` 路径不豁免且 `spec.tsx:250` 用例确认对话框照常挂到 body；`bottom: 8` 与卡片不存在/不在可视区的场景相容，不遮挡可见的输入框。但「不编造宽度」的代价是 `left: 50%` + `width: auto` 走 shrink-to-fit，可用宽度只有包含块的一半，`max-width: calc(100vw − 32px)` 在这条路径上永不生效，空内容时面板约 18px 宽（见发现 3）。
4. **滚动与遮挡**：内容区 `.content` 持 `overflow-y: auto; min-height: 0`，外壳 `.panel` 持 `overflow: hidden` 且不滚，超高时是**面板内部**滚动，不是整页滚动（`module.css:13-37`）。`maxHeight = top − 8 − 8`（`:124`）两个 8px 分别是 `PANEL_GAP`（面板与卡片之间的间距）与 `VIEWPORT_EDGE`（面板顶边到视口顶的最小留白）；`rect.top < 16` 时 `Math.max(0, …)` 静默夹到 0 → 面板高度为 0、不可见（不是负值崩坏），该分支无注释（见发现 5）。四条断言（间距、上限、`maxHeight + bottom + 8 ≤ 视口高`、`bottomEdge − maxHeight > 0`）都真比较数值。
5. **`panel-state` 够小**：快照只有 `{ open, filter: { query, tags } }`，对外面 6 个成员，无条目、无派生列表、无缓存、模块级只有冻结常量；`setOpen`/`setQuery` 按值、`clearFilter` 按引用短路，`commit` 先拷监听器再遍历，`subscribe` 返回真退订；同值不通知由「值相等即 return」+「快照引用只在变化时更换」共同保证，被 13 例中的 5 例直接钉住。`EMPTY_FILTER`/`CLOSED` 是全实例共享的冻结单例，实例之间不共享可变状态，不会造成跨实例串台；唯一副作用是「标签开→关」后 `tags` 是新的 `[]`，`clearFilter()` 仍会通知一次（无害多余渲染，见发现 8）。
6. **i18n 与文案**：`aria-label={t(KEY.panelTitle)}` 取字典键（`i18n/index.ts:33/161/243` 已有「提示词库」/「Prompt Library」），无自编文案；`t` 缺省回退键名的写法与既有 `settings/prompt-hub-settings-card.tsx:61-68` 同口径；新文件里除注释外**零中文字符串字面量**，属性值只有 `data-testid`/`data-panel-placement` 的 ASCII 标识。
7. **越界与门禁**：无 6.3+ 行为、无新依赖、未改三份 spec 文档；注释与 `describe`/`it` 标题无裸 `§数字`（全角 `§` 零命中）；`z-index: 990` 与 `--dsw-elevation-prominent` 沿用 `dsh-cost-panel/panels/hover-group.module.css` 的既有先例。
8. **RED / 变异**：RED 为断言级——`panel-state` 的 10 条失败带真实语义信息（通知次数、标签内容、引用同一性），`prompt-hub-panel` 的 10 条全停在 `mustDialog()` 的 `expected null not to be null`，即装配级「组件在不在」，几何断言在 RED 阶段未被真正执行；其有效性由变异 ① 补足（`PANEL_GAP` 8→0 使 3 条几何断言转红），故不构成 RED 缺失，但面板侧的 RED 说服力弱于 `panel-state` 侧（见发现 9）。三次变异互不重叠（间距 / portal 目标 / 通知），各自转红后还原复跑 `RC=0` 并留 `RESTORED_OK_N`，还原彻底（`git status` 无残留改动）。

## 发现

1. **Suggestion — 回执含一处不存在的断言**：`task-back/impl-6.2.md:55` 称「同一条用例还断言 `style.width === '640px'`」，实际 `prompt-hub-panel.spec.tsx` 只有 `Math.abs(px(width) − 640) ≤ 2`（`:209`）与跟随用例的 `≤2` 比较（`:223`），没有字符串相等断言。结论不受影响（宽度透传由 `:209` + `:223` 双重证明），但回执是提交物，措辞需与实际断言一致。
2. **Suggestion — 回执时间戳与实际日志不符**：`impl-6.2.md:81` 写「日志时间 10:34:17 晚于末次源改动 10:33:55」，实际 `impl-6.2.log` 为 `Start at 10:36:05`、mtime 10:36:15，末次源改动 10:35:54（`prompt-hub-panel.tsx`）。新鲜度结论仍成立，数字应照实改。
3. **Suggestion — `null` 路径的宽度实际被封在约 50vw**：`left: '50%'` + `width: auto` 的固定定位盒可用宽度只有包含块一半，`shrink-to-fit` 因此 ≤50vw，`max-width: calc(100vw − 32px)` 永不生效；空内容时面板约 18px 宽，6.4 填内容后仍是半宽上限。design.md「PanelAnchor」小节的 `null` 措辞「面板按聊天内容区宽度渲染并附 `max-width`」在两级宽度变量都读不到时本身不可实现（无宽度可读），实现的取舍是诚实且已在码内注释说清；建议在 6.4 或后续票改为显式的兜底宽度（如同时写 `left/right: 8px`，或 `width: calc(100vw − 16px)`）并把这条设计歧义回灌 spec，不在本票改 design。
4. **Suggestion — 哨兵判据过宽**：`rect.top >= viewport.height` 同时命中「6.1 降级哨兵」与「卡片实测但已滚出视口下方」。后者 `rect.left`/`rect.width` 是有效实测值，却被改判为居中 + 视口底（放弃水平对齐）。点击按钮的前提是 composer 可见，故打开瞬间不会触发；用户打开后把 composer 滚出视口才会走到这条路径。建议收紧为精确相等（`top === viewport.height`），或由 6.1 在 `PanelAnchorRect` 上补一个显式降级标记（属 6.1 边界，需另票），并把哨兵约定写进 `top` 字段的类型注释——目前只有 `panel-anchor.ts` 的模块注释写了，类型契约（`:57`）仍写「卡片上边缘」。
5. **Suggestion — `maxHeight` 夹 0 的形态未说明**：`:124` 的 `Math.max(0, …)` 在 `rect.top < 16` 时给出 0，面板高度归零、内容不可见也不可滚；行为不崩但没有任何注释或断言描述，票面的「内部滚动」在这条极端几何下退化为「不可见」。建议在注释里写明该夹取的含义，或给一个最小高度/翻转到卡片下方的处置。
6. **Suggestion — 两条防溢出分支无测试**：`min(rect.width, viewport.width − 16)`（`:115`）与 `clamp(rect.left, 8, viewport.width − width − 8)`（`:116`）的越界分支（矩形比视口宽、左缘贴近右边缘）以及 `maxHeight` 归 0 分支都没有用例；删掉这两个夹取现有 10 例仍全绿。建议各补一条推送越界矩形的用例，让「不横向溢出 / 不出左右错位」（需求 1.2）有机械证据。
7. **Suggestion — 形态标记即测试耦合点**：`data-panel-placement` 是登记在 CSS 头注里的检查缝，本身可接受；但它把用例绑到「anchor / viewport」这套定位策略词汇上，几何断言已能独立承担判据，后续重构时应优先保留几何断言、把形态断言降为辅助。
8. **FYI — `clearFilter` 的「已空」判据是引用级**：`toggleTag` 开→关后 `tags` 是新的 `[]`，此时 `filter !== EMPTY_FILTER`，`clearFilter()` 会多通知一次。语义无错、只是多余渲染；若在意可按内容比较。
9. **FYI — 面板侧 RED 的说服力**：10 条全停在 `mustDialog()`，只证明「组件在不在」；几何与语义的真实约束靠变异 ① 与断言复核，故采信 RED 但不把它当作几何行为的唯一证据。
10. **FYI — 像素级判据的边界**：jsdom 无布局，`parseFloat` 比较的是内联值；面板外宽等于内联宽依赖 `box-sizing: border-box` + 1px 描边（`module.css:16/21`），当前成立，但这是样式表不变量，没有测试钉住。

## 结论

票面的四条可观察完成（portal 目标为 body、宽度取自锚定值、`role="dialog"` 与 `aria-label` 存在、`panel-state` 用例 `RC=0`）全部有机械证据并由评审者独立复现；边界、依赖方向、i18n、越界与门禁均无问题。10 条发现中无 Critical / Important，不阻断合入；发现 1、2 建议随手改正（回执是提交物），3–6 建议在 6.4 之前或之中消化，7–10 为记录性备注。

**VERDICT: APPROVED**
