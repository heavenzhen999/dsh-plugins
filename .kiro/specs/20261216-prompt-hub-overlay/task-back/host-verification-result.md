# 真实宿主验证结果 · 20261216-prompt-hub-overlay

- 验证日期：2026-12-18（Asia/Shanghai）
- 实例：`http://127.0.0.1:3081`，`DSH_HOME=~/.dsh-plugins-workspace`，宿主版本 `0.2.2-rc.5-9c2670d`，插件源：工作树 `auto-9662995c`（基于 `0790c309` + 2026-12-18 修复）
- 浏览器视口：基准 1200×900；缩放复验 1000×800；高度受限复验 1200×450
- 结论：**通过（GO）** —— HV-1…HV-9 全部通过；首轮发现的需求 4.2、5.5 两项失败已修复并复测通过（见文末「修复与复验」）
- 清理：验证期间新建的 11 条 `HV临时条目XX`、1 条普通剪藏、1 条 8100 字符截断剪藏共 13 条测试条目已全部删除；修复复验期间新建的 2 条 `HVfix临时条目` 也已通过浮层逐条确认删除（API 复核剩余 0 条），原始条目（id `4c9954d2-6a98-41eb-b142-61002ede926c`，title `123`）保留。会话 A/B 草稿已清空，插件开关已恢复为 `true`，浮层已关闭，临时注入的长文本节点已从 DOM 移除。
- 控制台：仅见 `Failed to load resource: ... 400 (Bad Request)`，全部指向无关宿主插件 `/api/dsh-git-worktree/worktrees`（8 次）；全部 `prompt-hub` 请求均为 200。

## 逐项结果

### HV-1 同宽贴合 —— 通过

- 初始（1200×900，Greeting）：panel `x=380.5, w=712, h=119`；card `x=380.5, w=712, h=98`；宽度差 `0 px`、左缘差 `0 px`、gap `8 px`；panel 父节点 `document.body`，`position: fixed`、`z-index: 990`。
- 三行长草稿（真实按键 Shift+Enter 换行）：输入框高 `76 px`、卡片高 `138 px`；panel `y=604.5, h=119, bottom=723.5`；card `y=731.5, w=712, h=138`；宽度差 `0 px`、左缘差 `0 px`、gap `8 px`，浮层随卡片上移。
- 通过判据全部满足。

### HV-2 缩放与滚动跟随 —— 通过

- 窗口 1200×900 → 1000×800：panel `x=168.5, y=266, w=712, h=119, bottom=385`；card `x=168.5, y=393, w=712, h=114`；宽度差 `0 px`、左缘差 `0 px`、gap `8 px`；`data-panel-placement=anchor`；`documentElement.scrollWidth - clientWidth = 0`；浮层在视口内。侧栏在该宽度自动收起，浮层仍与卡片同宽对齐。
- 会话消息区 `scrollTop` 由 `3739` 滚到 `500`：panel `y=645, bottom=764`；card `y=772`；gap `8 px`，浮层仍在视口内，无横向溢出。
- 会话切换后返回并重开（重载后）：panel `x=380.5, y=644.5, w=712, h=119`；card `x=380.5, y=771.5, w=712, h=98`；宽度差 `0 px`、左缘差 `0 px`、gap `8 px`。
- 注：经侧栏点击切到另一会话时，浮层因外部点击关闭（符合外点关闭语义）；返回原会话后重开几何仍一致。控制台无 prompt-hub 报错。

### HV-3 高度受限时内部滚动 —— 通过

- 准备：通过本机 host 路由创建 11 条临时条目，词库共 12 条（>10 条）。
- 视口 1200×450：panel `top=8, h=305.5, bottom=313.5`，`max-height=305.5px`、`overflow: hidden`；card `top=321.5`，gap `8 px`；panel 在视口内。
- 内部滚动容器 `prompt-hub-panel-content`：`scrollHeight=531`、`clientHeight=267`、`scrollTop` 可到 `264`；滚到底后末条「插入」按钮 `top=276, bottom=299`（内容区 `46–312.5`）可见；外框 `top` 保持 `8`、`window.scrollY=0`，滚动只发生在内容区。
- 通过判据全部满足。

### HV-4 Esc 两段顺序 —— 通过（需求 4.2）

- 无弹窗按 Esc（浮层内焦点在搜索框）：浮层关闭，草稿保持为空（未改动）；`document.activeElement` 为 `[data-composer-input="true"]` 的当前会话输入框，`focusin` 事件目标也指向该输入框。
- 删除弹窗打开按 Esc 第一次：弹窗关闭、词库浮层仍在、条目仍在，焦点回到该条 `button[data-testid="prompt-hub-entry-delete"]`。
- 第二次 Esc：浮层关闭，焦点再次回到 `[data-composer-input="true"]` 输入框。
- 复验说明：首轮此条因 `sessions` / `conversation` 在插件应用时尚未就绪而被快照成 undefined，焦点落到触发按钮；已改为逐次回焦惰性读取服务（见文末「修复与复验」），重开 3081 并重载页面后复测通过。

### HV-5 遮罩取消 —— 通过

- 点击遮罩：弹窗关闭、浮层保留、列表 12 条未少；API 仍返回该条目（无删除请求）；焦点回到该条 `prompt-hub-entry-delete` 按钮。
- 点击「取消」：弹窗关闭、浮层保留、列表 12 条未少；焦点回到该条 `prompt-hub-entry-delete` 按钮。
- 注：需求 5.5 的「确认删除后回焦」分支见 HV-6（已通过）。

### HV-6 焦点回退与焦点环 —— 通过（需求 4.2、5.5）

- 展开浮层初始焦点：`input[data-testid="prompt-hub-search"]` —— 通过。
- 浮层焦点环：从搜索框 `Shift+Tab` → 最后一条目的「删除」按钮；再 `Tab` → 回到搜索框；焦点未逃出浮层 —— 通过。
- 删除弹窗初始焦点：`prompt-hub-delete-cancel`（「取消」）—— 通过；`Tab` → `prompt-hub-delete-confirm`（「删除」）；再 `Tab` → 回到「取消」，只在弹窗内循环 —— 通过。
- 三种关闭路径的 `document.activeElement`：
  - Esc 关浮层：`[data-composer-input="true"]` 当前会话输入框 —— 通过。
  - 取消删除：该条 `button[data-testid="prompt-hub-entry-delete"]` —— 通过。
  - 确认删除（删除临时条目，行数减少、API 已移除）：剩余条目行的 `button[data-testid="prompt-hub-entry-delete"]`（下一条目优先，否则上一条目；复验中先落下一临时条目行、删到只余原条目 `123` 时落该行），不是 `document.body` —— 通过；删除最后一条时焦点落搜索框由 `prompt-hub-panel.spec.tsx` 自动化用例覆盖。
- 复验说明：首轮确认删除后行被移除导致焦点落 `document.body`；修复后等词库刷新移除该行再把焦点交给相邻条目的「删除」按钮（列表为空则回搜索框），需求 5.5 文案已同步。

### HV-7 开关挂摘 —— 通过（带范围说明）

- 设置卡中「「提示词」按钮」开关 `aria-checked: true → false`，底部「保存」由禁用变为可用；保存后按钮禁用、开关为 `false`。返回 Greeting 会话：`prompt-hub-launcher` 不存在，无浮层节点。
- 重新打开设置卡将开关切回 `true` 并保存：返回会话后 `prompt-hub-launcher` 挂回，浮层保持关闭（未自动弹出）。
- 范围说明：设置卡与浮层分属不同页面路由，进入设置页时会话视图已卸载，无法在同一屏同时观察「切换开关瞬间已展开浮层收起」；实际观测为关闭保存后无任何浮层残留、按钮消失，重开不自动弹出。关闭状态下另一会话未再单独切测（两槽为全局注册，单测已覆盖会话收起）。

### HV-8 会话隔离与草稿安全 —— 通过

- 会话 A（Greeting）：草稿 `HV8-A-草稿-keep`；浮层搜索词 `HV临时`；选中标签 `hv`（10 条命中）。
- 切到会话 B（新会话）：浮层关闭；草稿为 B 自己的 `HV8-B-草稿-keep`（不是 A 的）；打开浮层搜索为空、无已选标签（11 条）；把 B 搜索设为 `123`。
- 切回 A：草稿仍为 `HV8-A-草稿-keep`；重开浮层搜索仍为 `HV临时`、标签仍选中（10 条）—— A 自己的状态保留，B 的 `123` 未串入。
- 再切到 B：草稿仍为 `HV8-B-草稿-keep`，浮层搜索仍为 `123`、无标签 —— B 状态也独立保留。
- 外点关闭：经会话切换（外部点击）关浮层，A 草稿逐字未变；再点「提示词」按钮切换开/关，草稿同样不变。
- 清理：两侧草稿已清空。

### HV-9 剪藏排除回归 —— 通过

- 消息区选中「另有巧用：不必改 remote 也能走 SSH」：浮标 `data-testid="prompt-hub-clip-action"` 文本「存为提示词」，视口内矩形 `x=397, y=367, w=82.7, h=25`；点击后新建条目（正文 23 字符、标题同选文、`source.capturedAt` 已写），浮标消失、选区清空。
- 输入框卡片内选中 `HV9输入区选中测试`：浮标不存在，条目数保持 12 不变。
- 词库浮层内选中 `HV临时条目10`：浮标不存在，条目数保持 12 不变。
- 删除确认弹窗正文内选中 `删除后不可恢复，也不会进入回收站，确认删除？`：浮标不存在，条目数保持 12 不变。
- 无选区（清空 selection 并触发 `selectionchange`）：浮标不存在（多次实测）。
- 超长选区：在会话消息滚动容器内临时注入 `长`×8100 文本节点（`aria-hidden`，验证后移除），选中 `8100` 字符后浮标出现；点击建档后提示 `已存为提示词 / 已截断为前 8000 字符`，新条目正文长度 `8000`、标题长度 `40`（正文首尾均为 `长`）。
- 临时条目与两条剪藏测试条目均已删除，词库恢复为原始 1 条。

## 修复与复验（2026-12-18）

- **4.2 根因**：客户端组合根在 `apply` 时把可选的 `sessions` / `conversation` 服务快照进槽上下文；当插件先于宿主激活这两个服务时，快照为 undefined，`resolveReturnFocus` 之后始终回退聚焦触发按钮。**修复**：`packages/dsh-prompt-hub/src/client/index.ts` 改为 getter 每次回焦时经 `optionalService` 惰性读取；新增 `tests/client/index.spec.ts` 回归用例（装配时服务未就绪、回焦前才就绪仍落宿主输入面）。
- **5.5 根因**：确认删除成功后条目行随词库刷新卸载，宿主 Modal 还原到的原删除按钮已被移除，浏览器把焦点丢到 `document.body`。**修复**：`packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx` 在确认时记录下一条目优先、上一条目兜底的相邻 id，等 entries 不再含被删条目后由 effect 聚焦相邻条目的「删除」按钮，列表已空则聚焦搜索框；取消与删除失败仍由宿主 Modal 还原原删除按钮。`requirements.md` 5.5 与 design/tasks 同步更新；新增 `prompt-hub-panel.spec.tsx` 两条回归用例（删除相邻条目、删除最后一条）。
- **复验**：重建并重启 3081 后重载 Greeting 会话。打开浮层按 Esc → `document.activeElement` 为 `[data-composer-input="true"]` 输入框；确认删除临时条目后 `document.activeElement` 为剩余条目行的 `prompt-hub-entry-delete` 按钮（依次落到下一临时条目行、原条目 `123` 行），不是 `body`；浮层关闭后焦点再回输入框。
- **清理**：复验创建的 2 条 `HVfix临时条目` 已通过浮层逐条确认删除，API 复核数量为 0；原条目 `123` 保留；浮层关闭、草稿未改、开关为 `true`。
- **门禁**：`pnpm check:all` RC=0（9/9，9 包 5747 例）；`pnpm smoke` RC=0（8 个 bundle 包真 boot、零未激活条目、HTTP 303）。
