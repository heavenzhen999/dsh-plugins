# 任务 3.1 真实宿主验证清单与结果

- 特性：`20261229-prompt-hub-clip-entry`
- 实现基线：`2e3652e`（任务 2.5 完成）
- 总结论：**真实宿主运行验证未执行**。下表「当前结论」列全部为 `MANUAL_VERIFY_PENDING`；「静态/测试证据」列只记录本地构建、单测/jsdom 与宿主契约静态核对结果，**不视为真实宿主通过**。

## 1. 环境限制与尝试记录

- 已运行 `pnpm -C packages/dsh-prompt-hub build`、`typecheck`、`test`（`--maxWorkers=1`），退出码均为 0；测试 33 文件 / 759 用例通过。全文见 `E1`。
- 只读核对本机宿主：DeepSeek Harness.app 版本为 `0.2.2-rc.5`，`127.0.0.1:57371` 有宿主进程监听；`~/.dsh/profiles/desktop/package.json` 依赖 `@heavenzhen999/dsh-prompt-hub: 0.1.2`（已安装包亦为 0.1.2）；`~/.dsh/profiles/web/package.json` 以 `link:` 指向主工作区的 `packages/dsh-prompt-hub`，主工作区停在 `c5346f3`，不含本特性。两个 profile 均未加载本 worktree（`2e3652e`）的构建产物。
- 任务边界禁止修改宿主机、DSH profile、`~/.dsh` 或工作区外文件，且不得向用户 profile 安装；因此无法把本 worktree 构建注入运行中的宿主。未启动替代宿主，未修改 profile。
- 浏览器调试页当前仅有 `about:blank`，没有承载本构建的运行页。真实宿主行为无法在本轮取得运行时证据，故逐项标为 `MANUAL_VERIFY_PENDING`。
- 可做的替代证据仅为：包构建/typecheck/单测（jsdom）与已安装 0.2.2-rc.5 宿主的公开契约静态核对（见 §4 E13）。

## 2. 结论图例

- `当前结论`：只回答真实宿主验证状态。`MANUAL_VERIFY_PENDING` = 真实宿主未运行，待人工验证；如未来出现失败则记 `FAIL`。
- `静态/测试证据`：`PASS` = 对应单测/jsdom 或静态契约已通过（不代表真实宿主通过）；`—` = 无直接证据。

## 3. 验证清单

### A. 设置卡（桌面端与网页端）

| ID（需求） | 操作 | 预期 | 当前结论 | 静态/测试证据 | 证据位置 | 备注 |
| --- | --- | --- | --- | --- | --- | --- |
| S1（5.1） | 在桌面端与网页端分别打开本插件配置页，查看三项设置 | 两端都显示「提示词」按钮开关、剪藏入口开关、锚点方向下拉；每项有标签、说明与常驻「恢复默认」，无「已覆盖」徽章，不按环境隐藏任一项 | MANUAL_VERIFY_PENDING | PASS | E3、E4、E5、E14 | 静态已覆盖字段表三项、三行渲染与包配置槽注册；需目视确认两端页面 |
| S2（1.1/1.2/5.1） | 拨动两个开关，展开方向下拉选择上/下/左/右 | 两开关分别产出布尔草稿，方向下拉四向顺序正确并产出字符串草稿；仅编辑不写盘 | MANUAL_VERIFY_PENDING | PASS | E4、E3、E2 | 静态覆盖草稿与取值转换；宿主控件实际交互待人工 |
| S3（1.4/5.1/5.2/5.3） | 修改三项后点宿主页面保存行；先看桌面端，再看网页端 | 页面只有一枚宿主保存行；保存后配置持久化并在本会话立即生效（不刷新/不重启）；桌面端方向值被保留但不产生可见效果，网页端三项按语义生效 | MANUAL_VERIFY_PENDING | PASS | E5、E4、E6、E11、E14 | 单测覆盖表单声明与配置订阅响应；宿主保存/持久化与跨端效果需人工 |
| S4（1.3） | 只改一项，点该行「恢复默认」；同时看只读/保存中状态 | 只复位该字段到默认值（true/true/down），其它项不变；只读或保存中开关、下拉、复位均禁用；草稿等于默认时复位禁用 | MANUAL_VERIFY_PENDING | PASS | E4 | 单测覆盖单字段复位、禁用条件与只读/保存中；真实页面待人工 |
| S5（1.1/1.5/4.5/5.2/5.3） | 核对默认值（含清配置后的回落）；提交非法方向值或观察配置读取；桌面端改方向观察可见行为 | 默认 `promptButtonEnabled=true`、`clipButtonEnabled=true`、`clipAnchorDirection=down`；非法方向按 `down` 处理；桌面端方向保留但不改变任何可见行为，网页端方向生效 | MANUAL_VERIFY_PENDING | PASS | E2、E3、E6、E11 | schema 接受四向并拒绝非法值由单测覆盖；真实宿主保存非法值路径与桌面无可见效果需人工 |

### B. 桌面端

| ID（需求） | 操作 | 预期 | 当前结论 | 静态/测试证据 | 证据位置 | 备注 |
| --- | --- | --- | --- | --- | --- | --- |
| D1（3.1） | 桌面端聊天消息内选中非空文本，右键打开菜单 | 出现「存为提示词」剪藏入口 | MANUAL_VERIFY_PENDING | PASS | E7、E11、E14、E13 | 单测覆盖右键且非空文本 `preventDefault` 后 `open`；宿主契约含 contextmenu 触发；真实宿主右键待人工 |
| D2（3.7/5.2） | 桌面端选中聊天文本但不点入口；修改锚点方向后再选中 | 不显示自绘剪藏浮标；方向配置不改变桌面端任何可见行为 | MANUAL_VERIFY_PENDING | PASS | E11、E14 | 装配测试断言桌面只注册文本交互、不挂浮标；真实桌面待人工 |
| D3（3.5/4.7） | 桌面端分别在无选区、选区在输入框/侧栏/词库浮层内、选区跨多条消息来源时右键 | 不出现剪藏入口，不阻止默认、不打开 surface、不创建空条目 | MANUAL_VERIFY_PENDING | PASS | E7、E13、E14 | 单测覆盖 `readText()` 为 null/空串/空白与 `selection` 触发；宿主静态契约对跨来源/排除区返回 null；输入区与跨来源真实操作待人工 |
| D4（3.2/3.4/6.2） | 桌面端点击「存为提示词」，观察建档载荷与反馈 | 标题取选中文本首个非空行前 40 字符，正文与 8000 字符截断沿用既有流程；角色不可判定时只写 `capturedAt`、不伪造 `role`；成功显示轻量提示、不打开词库浮层、不改变草稿 | MANUAL_VERIFY_PENDING | PASS | E11、E10、E8 | `tests/index.spec.ts:1179` 断言载荷、提示、草稿/浮层不变；真实宿主点击与路由响应待人工 |
| D5（3.3） | 桌面端保存成功后观察选区与入口 | 清除当前选区、关闭入口、不创建重复条目；清理与关闭各恰好一次 | MANUAL_VERIFY_PENDING | PASS | E8、E11、E14 | 组件单测断言成功先清选区再 `dismiss`、busy 防重；宿主真实 `clearSelection`/`dismiss` 待人工 |
| D6（3.2/错误处理） | 让桌面端保存失败（如路由/存储报错），观察提示与入口，再次点击重试 | 显示可读错误提示；入口与选区保持，不创建伪条目；可再次点击重试；不重复提交 | MANUAL_VERIFY_PENDING | PASS | E8、E10、E14 | `prompt-hub-clip-action.spec.tsx:144/160/196` 覆盖 false/拒绝/挂起防重；错误提示与重试真实路径待人工 |
| D7（3.6） | 桌面端入口打开后按 Esc，或点击入口外部区域 | 关闭右键入口且不创建条目；不出现插件自注册的 document 关闭监听冲突 | MANUAL_VERIFY_PENDING | PASS（静态契约） | E8、E13、E14 | 组件单测断言不自注册 document 级关闭监听；宿主契约静态确认 Esc/外部 pointerdown/pointercancel/blur 关闭；真实宿主关闭行为待人工 |
| D8（3.8） | 在缺少 `uiConversation`/`interactions`/`interactions.register` 的宿主环境启动 | 不显示桌面右键入口、不抛错、不注册 keyed surface；提示词按钮、词库与设置卡照常 | MANUAL_VERIFY_PENDING | PASS | E7、E11、E14 | 单测覆盖三类依赖缺失 fail-open；实际缺服务宿主不可在本轮构造 |

### C. 网页端

| ID（需求） | 操作 | 预期 | 当前结论 | 静态/测试证据 | 证据位置 | 备注 |
| --- | --- | --- | --- | --- | --- | --- |
| W1（4.1/6.2） | 网页端聊天消息中选中非空文本，点击「存为提示词」浮标 | 显示浮标；点击后按既有流程建档、成功提示、清选区并关浮标，不打开面板、不改草稿 | MANUAL_VERIFY_PENDING | PASS | E9、E10、E11、E14 | 单测覆盖浮标挂载/点击/保存与提示；真实网页端选区与浮标待人工 |
| W2（4.2） | 网页端分别将锚点方向设为上/下/左/右，选中聊天文本 | 浮标分别落在选区下方/上方/左侧/右侧，对齐与间距符合既有定位实现 | MANUAL_VERIFY_PENDING | PASS | E9 | 单测覆盖四向落点、默认方向与各向 `getDirection`；真实页面方向目视待人工 |
| W3（4.3） | 网页端将选区放在视口边缘/底部/右侧，使首选方向放不下 | 自动改放到对侧或其它可容纳方向；仍放不下时夹回视口，浮标完整可见不被裁切 | MANUAL_VERIFY_PENDING | PASS | E9 | 单测覆盖对侧回退、夹取与渲染实测宽高；真实视口与滚动待人工 |
| W4（4.4） | 网页端把方向改到另一方向并保存配置，再选中新文本 | 此后新出现的浮标按新方向定位；已显示浮标随配置变化重算；无需刷新/重启 | MANUAL_VERIFY_PENDING | PASS | E9、E11、E6 | 单测覆盖 `recompute` 与 scope 变化热更新；真实宿主保存事件订阅待人工 |
| W5（4.6） | 网页端选中聊天文本并右键 | 不出现剪藏右键入口；不注册桌面文本交互 | MANUAL_VERIFY_PENDING | PASS | E11、E14 | 装配测试断言网页端不调用桌面注册、keyed 槽为空；真实网页右键待人工 |
| W6（4.7） | 网页端在输入框卡片、词库浮层、删除确认弹窗内选中文本，或无选区/空白选区 | 不显示浮标、不创建条目；浮标节点不残留 | MANUAL_VERIFY_PENDING | PASS | E9、E10、E13 | 单测覆盖 composer/portal/根外/空选区排除与宿主排除选择器一致；真实输入区与弹窗待人工 |
| W7（6.2/错误处理） | 网页端让保存失败，观察浮标、提示与重试 | 不关浮标、不清选区，显示可读错误提示，可重试；不伪造条目 | MANUAL_VERIFY_PENDING | PASS | E10 | 单测覆盖失败保留与错误提示；真实路由失败路径待人工 |

### D. 门控与回归

| ID（需求） | 操作 | 预期 | 当前结论 | 静态/测试证据 | 证据位置 | 备注 |
| --- | --- | --- | --- | --- | --- | --- |
| G1（2.2/2.3/2.4/1.4） | 在桌面端与网页端分别关闭剪藏入口开关，再重新打开；同时观察「提示词」按钮 | 关闭立即移除当前环境入口（浮标/提示面或桌面交互与 keyed 槽），正在显示的入口消失；重开立即恢复；与「提示词」按钮开关互不影响 | MANUAL_VERIFY_PENDING | PASS | E11、E9 | `tests/index.spec.ts:1270/1306` 覆盖两端实时摘挂与互不干扰；真实配置页保存后的即时性待人工 |
| G2（6.1） | 桌面端与网页端回归「提示词」按钮与词库浮层：开关、展开/收起、焦点与关闭、搜索筛选、插入/覆盖、新建/编辑/删除与删除确认 | 既有行为不变，包含按钮默认开、浮层同宽与关闭/焦点、搜索与标签筛选、插入与覆盖确认、删除确认与失败提示 | MANUAL_VERIFY_PENDING | PASS | E11、E12、E1 | 单测覆盖按钮门控、浮层 portal/焦点/Esc/外点/插入覆盖/删除确认；全量 759 用例通过；真实页面回归待人工 |
| G3（6.2） | 两端分别回归剪藏建档既有行为：8000 字符截断与提示、来源角色/采集时间、空选区、JSON 存储/损坏降级/写失败提示 | 既有剪藏与存储行为不变，不引入新存储格式 | MANUAL_VERIFY_PENDING | PASS | E10、E11、E9 | 单测覆盖截断、角色缺省、提示渲染、选区排除与在飞去重；真实存储/路由待人工 |

### E. 待确认项（按任务要求单列）

| ID（需求） | 操作 | 预期 | 当前结论 | 静态/测试证据 | 证据位置 | 备注 |
| --- | --- | --- | --- | --- | --- | --- |
| K1（3.1/3.6） | 桌面端用键盘选中聊天文本后按 Shift+F10（或菜单键）；入口出现后用 Tab/Enter/Space/Esc 操作，并观察焦点落点与归还 | 入口可被键盘唤出并可达、可触发、可关闭，焦点不丢失；记录宿主实际支持的键盘路径与限制 | MANUAL_VERIFY_PENDING | — | E13、E14 | 仅静态线索：宿主 `text-interaction.ts` 以 `clientX===0 && clientY===0` 识别键盘 contextmenu；本包无键盘可达性测试；必须真实宿主确认并在 3.2 同步限制 |
| K2（3.1/3.6） | 桌面端带选区右键、无选区右键、入口打开/关闭后分别观察原生右键菜单 | 入口打开时原生菜单是否被抑制/替换、无选区时原生菜单是否照常出现、是否出现双菜单竞争，均需记录并决定是否在 3.2 记为已知限制 | MANUAL_VERIFY_PENDING | — | E7、E13、E14 | 静态路径：本包仅在右键且文本非空时调 `preventDefault`；宿主契约明确「opening never prevents browser defaults」；真实平台表现待人工确认 |

## 4. 证据索引

- `E1`：`.kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-3.1.log` — build/typecheck/test 全文；`TYPECHECK_RC=0`、`TEST_RC=0`；测试 33 passed、759 passed。
- `E2`：`packages/dsh-prompt-hub/tests/host/behaviors/config.spec.ts:38,43,49,108,115,121` — 三项默认值、四向枚举与非法值拒绝、缺省回落。
- `E3`：`packages/dsh-prompt-hub/tests/client/components/settings/fields.spec.ts:7,17,25,38,46` — 字段表三项、默认值来源、四向选项与取词键。
- `E4`：`packages/dsh-prompt-hub/tests/client/components/settings/settings-card.spec.tsx:136,149,162,173,196,206,227,238,264,280,288` — 三行与常驻复位、四向选项、无徽章、已保存值、编辑草稿、单字段复位、禁用态。
- `E5`：`packages/dsh-prompt-hub/tests/client/components/settings/register-render.spec.ts:161,182,195,214` — 三项字段渲染、宿主页脚唯一保存行、按包配置槽唯一注册。
- `E6`：`packages/dsh-prompt-hub/tests/client/components/settings/switches.spec.ts:21,32,36,52,61,81` — 三项读取、缺值/抛错/类型不符回落、只读不写配置。
- `E7`：`packages/dsh-prompt-hub/tests/client/components/panels/clip-interaction.spec.ts:116,140,173,188,206,222,252` — id/key 注册、右键非空 `preventDefault`+`open`、null/空/空白与 selection 守卫、三类缺服务 fail-open、disposer 幂等。
- `E8`：`packages/dsh-prompt-hub/tests/client/components/panels/prompt-hub-clip-action.spec.tsx:116,129,144,160,196,220` — 指针阻止默认、成功清选区再关闭、失败保留可重试、挂起防重、不注册 document 关闭监听。
- `E9`：`packages/dsh-prompt-hub/tests/client/components/panels/clip-action.spec.ts:97,123,143,163,183,199,224,244,284,303,405,413,419,426,469,482,495,509,528,540,552,564` — 浮标挂载与选区排除、四向落点、对侧回退/夹取、实测尺寸、方向读取与 `recompute`。
- `E10`：`packages/dsh-prompt-hub/tests/client/components/panels/clip-action.spec.tsx:155,180,197,205,231,260,279,301,348,384,401,413,430,442,458` — 建档标题/截断/角色/时间、点击保存成功/失败、在飞去重、浮标方向与提示渲染。
- `E11`：`packages/dsh-prompt-hub/tests/index.spec.ts:294,320,331,355,369,381,670,702,779,835,886,909,927,1019,1090,1103,1118,1137,1179,1270,1306,1341,1363` — 提示词按钮门控与浮层装配、网页/桌面分流、桌面点击剪藏、两路剪藏开关实时摘挂、方向热更新、缺失宿主服务 fail-open、既有插入/覆盖/删除/刷新回归。
- `E12`：`packages/dsh-prompt-hub/tests/client/components/panels/prompt-hub-panel.spec.tsx:259,546,574,590,720,797,818,962,1052,1075,1099` 与 `prompt-hub-launcher.spec.tsx:105,149` — 浮层 portal、焦点、Esc/外点/再次点击关闭、插入、覆盖确认、删除确认与取消。
- `E13`：宿主公开契约静态核对（只读；已安装 DeepSeek Harness.app `Contents/Resources/app.asar`，版本 `0.2.2-rc.5`）：
  - `dsh/node_modules/@deepseek-ai/dsh-client-ui-conversation/src/client/conversation/assembly.ts`：`UiConversation` 暴露 `readonly interactions: ConversationInteractionRegistry`。
  - `.../conversation/interaction-registry.ts`：`register({ id, onInteraction })` 返回幂等 disposer；dispatch 同步提供 `trigger/hasSelection/readText/preventDefault/open`；注释说明 opening never prevents browser defaults。
  - `.../contract/text-interaction.ts`：`TextInteractionTrigger = 'selection' | 'contextmenu'`；surface 能力为 `trigger/dismiss/readText/clearSelection`。
  - `dsh/node_modules/@deepseek-ai/dsh-client-ui-chat/src/client/contract/slots.ts`：`'conversation.chat.text-interaction': { kind: 'keyed'; scope: 'session'; owner: TextInteractionSurface }`。
  - `.../chat/text-selection.ts`：只接受单个来源内非折叠选区，跨来源与排除内容返回 null。
  - `.../chat/text-interaction.ts`：聊天根上监听 `contextmenu`，只对 `[data-text-interaction-source]` 内且不在排除/按钮/输入/可编辑区派发；Esc、外部 pointerdown、pointercancel、blur 关闭，scroll/resize 重排；键盘菜单以 `clientX===0 && clientY===0` 识别。
  - `lib/preload-app.cjs`：主世界注入 `dshDesktop`，与 `src/client/behaviors/environment.ts:7-9` 的存在性判定一致。
- `E14`：本包实现静态位：`packages/dsh-prompt-hub/src/client/components/panels/clip-interaction.ts:59-63,82-108`（触发与选区守卫、id/key、fail-open）、`prompt-hub-clip-action.tsx:38-50,67`（busy、成功收尾、失败保留、阻止指针默认）、`src/client/index.ts:227-292`（双门控、环境分流、方向热更新）、`src/client/components/panels/clip-action.ts:273,304,332-333`（方向读取与重算）。

## 5. 人工验证执行提示

- 需在隔离测试 profile/可丢弃环境中安装本 worktree 构建后执行，本轮未执行安装。桌面端与网页端分别记录，逐项填写实际结果、截图/日志与时间。
- 浮标四向至少各验证一次，并分别在上/下/左/右视口边缘触发 W3 回退；K1、K2 必须单独给出结论并同步给 3.2 的已知限制文档。
- 任何一项出现与预期不符，直接记为 `FAIL` 并关联对应需求 ID；不得以 `E1` 的 jsdom/单测通过替代真实宿主结论。
