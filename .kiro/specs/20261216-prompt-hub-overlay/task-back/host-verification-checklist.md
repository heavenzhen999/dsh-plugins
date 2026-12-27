# 真实宿主验证清单 · 20261216-prompt-hub-overlay

- 生成于任务 3.4（HEAD `ed24d153`）；验证对象：`packages/dsh-prompt-hub`（v0.17.0）＋ `packages/dsh-plugin-shared` 槽名 11 条。
- 本任务环境内未启动真实 DSH 宿主会话（避免污染当前 profile 与既有会话），因此下文宿主侧条目一律记为**待人工验证**，并写明可观察的通过判据；凡已由测试钉住的部分单列机械证据。
- 前置（真实宿主上手，取自 `packages/dsh-prompt-hub/README.md` §安装）：

  ```bash
  pnpm install --frozen-lockfile
  pnpm -C packages/dsh-prompt-hub build
  dsh plugin --profile web add ./packages/dsh-prompt-hub
  # 首次装入 profile 后重启一次 dsh web（bundles 在启动期合成 cordis 图）
  ```

  装入后在一个有历史消息的普通会话里操作；每次验证前先确认设置卡「提示词」开关为开（默认开）。

## 一、已机械验证项（无需人工复验，供对照）

| 项 | 需求 | 机械证据（测试文件:用例） | 结论 |
| --- | --- | --- | --- |
| 面板几何：贴卡片上沿、同宽、水平对齐 | 1.1、1.2 | `tests/client/components/panels/prompt-hub-panel.spec.tsx:302` describe「几何：贴卡片上边缘、同宽、水平对齐」 | 通过（DOM 矩形替身） |
| 无有效几何不渲染、极端矩形收口 | 2.3、1.4 | 同上 describe「几何：无有效几何不渲染、极端矩形收口」；`prompt-hub-overlay.spec.tsx` | 通过 |
| 锚点只读探针矩形、无私有选择器/CSS 变量、无降级链 | 2.1、2.2、2.4 | `tests/client/behaviors/panel-anchor.spec.ts`、`panel-anchor-source.spec.ts`（三条用例） | 通过 |
| portal 到 body、dialog 语义与可读名 | 1.5 | `prompt-hub-panel.spec.tsx` describe「portal 出口与对话框语义」 | 通过 |
| Esc 两段顺序（先弹窗、后浮层） | 4.2、4.4、5.3 | `prompt-hub-panel.spec.tsx:1086`「Esc 只收弹窗…第二次 Esc 才关面板并回焦输入框」、`delete-confirm-modal.spec.tsx:155` | 通过（宿主 Modal 忠实替身） |
| 遮罩取消不删除、不连带关面板 | 5.4 | `prompt-hub-panel.spec.tsx:1118`、`delete-confirm-modal.spec.tsx:129/144` | 通过 |
| 焦点回退（弹窗→删除按钮；浮层→输入框） | 4.2、5.2、5.5 | `prompt-hub-panel.spec.tsx:949/1062/1086/1118/1149`、`delete-confirm-modal.spec.tsx:108/170/263`、`register.spec.ts:206/229` | 通过 |
| 会话隔离（open/query/tags/form） | 3.1、3.2 | `tests/client/behaviors/panel-state.spec.ts`、`register.spec.ts:184` | 通过 |
| 开关挂摘两个槽（含会话浮层收起） | 7.2 | `tests/client/index.spec.ts:263-339`（默认开 / 关掉注销 / 重开挂回 / 同值不重挂）、`register.spec.ts:127-166` | 通过（注册层） |
| 剪藏排除（输入区/浮层/弹窗内不弹入口；8000 截断） | 6.1–6.4 | `tests/client/components/panels/clip-action.spec.ts`、`clip-action.spec.tsx`、`clip-action-source.spec.ts` | 通过 |
| 无自绘遮罩/手写 dialog ARIA；`.tsx` 无槽注册 | 2.4、5.1 | `delete-confirm-modal.spec.tsx:144`（遮罩由宿主提供）、`register.spec.ts:313`（`.tsx` 无槽注册调用） | 通过 |
| 共享槽名 11 条、两两不同、新常量取值 | 8.1、8.2 | `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts:57/61/79` | 通过（326 passed） |

## 二、真实宿主待人工验证项（逐条可执行）

每条格式：**步骤 → 通过判据 → 状态**。判据取需求原文的可观察量（±2 px、8 px 间距、Esc 顺序等），不写主观形容。

### HV-1 同宽贴合（需求 1.1、1.2、1.5）

1. 打开一个有长草稿的会话，点击输入框左侧「提示词」按钮，展开浮层。
2. 用浏览器/宿主 DevTools 选中浮层外壳（`position: fixed` 的 `z-index: 990` 元素）与输入框卡片，分别读 `getBoundingClientRect()`。
3. 让草稿折成两行以上，再读一次。

- 通过判据：`|浮层.width − 输入框卡片.width| ≤ 2 px`；`浮层.left ≈ 输入框卡片.left`（水平范围对齐）；`浮层.bottom ≈ 输入框卡片.top − 8 px`（`PANEL_GAP`，下边缘紧贴卡片上沿，不遮挡输入框）；浮层不被输入区祖先裁切，且节点挂在 `document.body` 下。
- 状态：**待人工验证**。

### HV-2 缩放与滚动跟随（需求 1.2、1.3）

1. 浮层展开状态下，拖动窗口边缘改变宽度（含侧栏收展：折叠/展开左侧会话栏）。
2. 再滚动会话消息区（浮层保持展开），以及切换一次会话再切回。

- 通过判据：宽度变化后 ≤1 帧内（`requestAnimationFrame` 合帧，肉眼即为即时）浮层仍满足 HV-1 的宽度与间距；不出现横向溢出、左右错位、贴视口底的形态；滚动后浮层下边缘仍距输入框卡片上沿 8 px；全程无控制台报错。
- 状态：**待人工验证**（`panel-anchor` 的 resize/scroll/ResizeObserver 订阅已单测，但真实布局联动只能宿主实测）。

### HV-3 高度受限时内部滚动（需求 1.4）

1. 在词库条目较多（>10 条）时展开浮层，把窗口高度压到浮层可用空间明显不足。
2. 在浮层内容区滚动到底部，再滚动条目列表。

- 通过判据：浮层外框不越出视口、不遮挡输入框；滚动只发生在内容区（外框位置固定）；`max-height` 收口后仍能滚到末条。
- 状态：**待人工验证**。

### HV-4 Esc 两段顺序（需求 4.2、4.4、5.3）

1. 展开浮层（无删除弹窗）按一次 Esc。
2. 重开浮层，点某条「删除」打开确认弹窗，按一次 Esc；再按一次 Esc。

- 通过判据：第 1 步浮层关闭且焦点回到本会话输入框，草稿逐字不变；第 2 步第一次 Esc **只**关闭删除弹窗（浮层与条目列表仍在，焦点回到该条「删除」按钮），第二次 Esc 才关闭浮层并回焦输入框；弹窗打开期间 Esc 不触发浮层 `preventDefault` 拦截。
- 状态：**待人工验证**（组件测试用宿主 Modal 忠实替身钉住顺序；真实宿主 Modal 的 `keydown` 传播与面板 `onKeyDown` 共存需实测）。

### HV-5 遮罩取消（需求 5.4、5.5）

1. 打开删除确认弹窗，直接点击弹窗外的遮罩区域。
2. 再打开一次，点「取消」。

- 通过判据：两种方式都只关闭弹窗、条目仍在列表里（未删除、无删除请求发出）；焦点回到该条「删除」按钮，不停在 `document.body`；同一次点击不连带关闭词库浮层。
- 状态：**待人工验证**。

### HV-6 焦点回退与焦点环（需求 4.1、4.2、5.2、5.5）

1. 展开浮层，观察初始焦点；用 Tab / Shift+Tab 在搜索框、标签、条目按钮、删除按钮之间循环。
2. 打开删除弹窗观察初始焦点，Tab 在弹窗内循环。
3. 分别在 Esc 关浮层、取消删除、确认删除后记录 `document.activeElement`。

- 通过判据：展开即焦点在搜索框；Tab 在浮层内循环不逃到页面其他区域；弹窗初始焦点是「取消」而非「删除」，Tab 只在弹窗内循环；三种关闭路径的 `document.activeElement` 分别是本会话输入框 / 该条「删除」按钮 / 该条「删除」按钮，**不是** `body`。
- 状态：**待人工验证**。

### HV-7 开关挂摘（需求 7.2、3.3、3.4）

1. 浮层展开时，打开设置卡关闭「提示词」开关；再打开。
2. 在关闭状态下切到另一个会话，再打开开关。

- 通过判据：关闭后按钮立即消失、已展开浮层同步收起，无需重启/刷新；无残留浮层节点或报错；重新打开后按钮挂回、浮层保持收起（不自动弹出）；另一会话不受影响。
- 状态：**待人工验证**（注册层挂摘已单测，宿主设置卡的实时重挂为宿主侧行为）。

### HV-8 会话隔离与草稿安全（需求 3.1、3.2、4.3）

1. 会话 A 打开浮层并输入搜索词、选中一个标签，切到会话 B 再切回 A。
2. 浮层展开时在浮层外点击一次，以及再点一次「提示词」按钮。

- 通过判据：B 不呈现 A 的浮层与过滤条件；回到 A 时 A 自己的状态仍在；外点与再点按钮都只关闭浮层，草稿逐字不变。
- 状态：**待人工验证**（状态隔离已有单测；跨会话重挂为宿主侧）。

### HV-9 剪藏排除回归（需求 6.1、6.2、6.3、6.4）

1. 在会话消息区选中一段文字；再在输入框卡片内、浮层内、删除弹窗正文内各选中一段文字。
2. 选中 >8000 字符的长文本保存一次。

- 通过判据：仅消息区选区弹出剪藏入口；输入区/浮层/弹窗内选区不弹入口、不建档；超长只保存前 8000 字符并提示截断；无选区不弹入口。
- 状态：**待人工验证**（选择器归属与截断已单测；真实选区/事件冒泡只能宿主实测）。

## 三、结果记录方式

- 每条按 `HV-n: 通过 | 不通过 + 实测数值（width/left/gap、activeElement 选择器、控制台报错首行）` 追加到 `.kiro/specs/20261216-prompt-hub-overlay/task-back/host-verification-result.md`。
- 任一条不通过时，按 3.4 边界不改源码，只记录实测值与复现步骤，交特性级校验（任务 4.x）裁决。
