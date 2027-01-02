# B-14 槽内占用者验证记录 — `sidebar.session.action`

- 规格：`.kiro/specs/20261231-ui-plus-selector-migration`，任务 1.2，对应设计 `C5 占用者验证记录`
- 日期：2026-12-31
- 取证对象：宿主侧边栏 New Session 按钮所在的 `sidebar.session.action` 槽
- 取证快照：本机桌面端安装包内的 `app.asar`，宿主 `0.4.0-rc.2`／`dsh-client-ui-layout@0.4.0-rc.2`，打包产物时间 2026-12-29（单版本快照，不代表其它版本）
- 一句话结论：**未证实**——只可证实「宿主自己往槽里放且仅放一个按钮」与「本仓无包注册该槽的包裹层」，不可证实用户 profile 中第三方包裹层是否注入控件；据此需求 2.2 的触发条件不成立，本次走保留支（保留 S2），该项在 C3／C4 标注「未迁移」。

## 一、取证方式

### 来源 A：宿主打包产物里侧边栏的槽渲染事实

- 方式：对安装包内的 `app.asar` 做只读检索，不解包、不改安装包、不装依赖。文中以 `ASAR=<本机桌面端安装包内的 app.asar>` 指代该路径（本机安装路径不入库）。
- 实际检索：

| 目的 | 命令要点 |
| --- | --- |
| 槽登记事实（kind / scope） | `rg -a -o '.{0,240}"sidebar\.session\.action":\{kind.{0,120}' "$ASAR"` |
| 槽出口与宿主默认 children | `rg -a -o 'renderSlot\(`sidebar\.session\.action`.{0,700}' "$ASAR"` |
| 锚点与包裹层形态 | `rg -a -o 'ANCHOR_STYLE *=[^;]{0,120}' "$ASAR"`；`rg -a -o '.{0,100}data-slot-children.{0,180}' "$ASAR"` |
| 出口／登记条目计数 | `rg -a -o 'renderSlot\(`sidebar\.session\.action`' "$ASAR" \| wc -l`；`rg -a -o '"sidebar\.session\.action":\{kind' "$ASAR" \| wc -l` |
| 宿主版本 | 安装包 `Info.plist` 的 `CFBundleShortVersionString`；产物内 `dsh-client-ui-layout` 版本字段 |

- 计数：`renderSlot(`sidebar.session.action`)` = **1** 处；槽登记表条目 = **1** 处（该产物内单一副本）。
- 大输出落系统临时目录、不入仓：`/tmp/b14-session-slot.txt`（26 行 / 4801 字节）、`/tmp/b14-sessionrow.txt`（17 行 / 4173 字节）、`/tmp/b14-hoc-children.txt`（35 行 / 7561 字节）。
- 快照范围声明：以上事实只对 `0.4.0-rc.2` 这一份打包产物成立；升级即可能失真，见第四节。

### 来源 B：本仓全量「谁向该槽注册」扫描

- 字面量扫描（排除 `node_modules`）：

| 槽 key | `packages/**` 命中 | `docs/**` 命中 |
| --- | --- | --- |
| `sidebar.session.action` | **0** | **1**（`docs/todo/20261230-0.4.0-限制升级调查.md` 第 28 行，属盘点结论，不是注册方） |
| `sidebar.footer.action`（对照） | 12 | 12 |

- 槽名唯一落点核对：`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 共 12 条常量，含 `SIDEBAR_FOOTER_ACTION_SLOT = 'sidebar.footer.action'`，**不含** `sidebar.session.action`。
- 动态拼接面：`rg -n '[`'"\"]sidebar\.\$\{|`sidebar\.' packages --glob '!**/*.md'` → 代码级零命中（命中项全为 JSDoc 文案）。
- HOC 注册面：`rg -n "kind: *'hoc'" packages docs` → 空（全仓无 `kind:'hoc'` 的槽注册）。
- 排除口径：`.kiro/specs/**` 本次未计入占用者扫描，其中 design／research／requirements 的命中属本 spec 盘点材料。
- 扫描覆盖声明：判据是「槽 key 字面量 + 共享槽名登记面 + 动态拼接面」三重核对，三者同时为空才判定本仓无注册方。

### 不可实测的部分（可达性限制）

- 运行期 DOM 不可读：本地 GUI 打开后停在登录页，本会话无凭据、也不索取凭据 → 无法读侧边栏实际 DOM。
- 上游 TSX 源码不在本仓，桌面端 profile 未解包 `dsh-client-ui-layout` → 只能以打包产物事实替代源码。
- 用户 profile 内第三方插件的注册面不在本仓可控范围，静态扫描无覆盖 → 见第三节「未证实」。

## 二、槽内占用者清单与各自控件形态

### 2.1 宿主登记与出口事实（打包产物原文）

- 槽登记表：`"sidebar.session.action":{kind:`hoc`,scope:`root`}` → **kind = `hoc`**，scope = `root`。
- 槽出口：`renderSlot(`sidebar.session.action`,{wide},{children:<Tooltip…>})`；出口锚点为 `[data-slot="sidebar.session.action"]`，样式常量 `ANCHOR_STYLE = { display: 'contents' }`。
- 全产物内该槽只有 1 处出口、1 条登记 → 宿主侧只有侧边栏根组件一处渲染该槽。

### 2.2 占用者清单

| # | 占用者 | 控件形态 | 证据级别 |
| --- | --- | --- | --- |
| 1 | 宿主默认 children（本仓可控面内唯一可期待内容） | `Tooltip`（`delayMs=500`、`disabled={wide}`）内包 1 个 `button`：`button.newSession[type=button][aria-label=session.new.label][aria-keyshortcuts]`，其内 `span.newSessionLabelMask > span.newSessionContent > [图标 IconNewChat(size 14／16／18) + 展开态 span.newSessionLabel.wide]`，展开态另可带 `span.newSessionShortcut[aria-hidden]` | 已证实（打包产物 JSX 事实） |
| 2 | 插件注册的 HOC 层（`kind:'hoc'` 允许任意渲染） | 未知：层数、每层渲染根、是否另注入控件，均由 profile 内注册方决定 | 未证实 |

- 宿主默认 children 内 `button` 恰 **1** 个 → 「宿主只放一个按钮」成立。
- 按钮内部文案节点均为 `span`（`newSessionContent` / `newSessionLabel` / `newSessionLabelMask` / `newSessionShortcut`）：虽含 `newSession` 子串但没有 `button` 元素类型 → 与 S2 的 `button[class*='newSession']` 不相交。

### 2.3 槽锚点到按钮之间的层级（为什么「直接子元素」不可靠）

- 打包产物中 HOC 链的实现写法：`chain.render = layers.length===0 ? renderHocContent : composeHocLayers(...)`；`HocOutletBody` 在 `renderLayers===renderHocContent` 时直接返回 `children`；`composeHocLayers` 以 `layers.reduceRight(...)` 逐层包裹，且 `index===0` 那一层不再额外套包裹。
- 推得：**没有任何 HOC 层时**，`button.newSession` 就是槽锚点的直接子元素；**只要有 ≥1 层注册**，槽锚点的直接子元素变成该层的渲染根，其余层各套一层 `div[data-plugin][data-slot-children="sidebar.session.action"]`（同样 `display:contents`）。包裹层数与渲染形态取决于注册方有无。
- 影响：`[data-slot='sidebar.session.action'] > button` 在本包无法保证命中按钮；而 `[data-slot='sidebar.session.action'] button` 会连带命中任何层注入的按钮，属 CSS 层无法设防的外溢面。
- 旁证：上游自身 CSS 已按包裹层形态写规则（`.railIn .newSessionRow [data-slot-children="sidebar.session.action"]:where(:scope,*)…`），说明宿主自己就把该包裹层当作可能存在的形态。

### 2.4 本仓注册情况

- 无包向该槽注册：字面量 0 命中、共享槽名登记面无该常量、无 `kind:'hoc'` 注册、无代码级动态拼接。
- 本仓唯一触及该槽字面量的是盘点文档（`docs/todo/20261230-0.4.0-限制升级调查.md`），性质为记录，非注册方。
- 本仓注册面的对照事实：`sidebar.footer.action` 有登记（`dsh-cost-panel` 的余额条等），说明「本仓有注册的槽」在扫描中一定留痕，本次扫描的空结果不是扫描方法失效。

## 三、结论

### 3.1 已证实（仅限以下条目）

1. 宿主自己往该槽里放且**仅放一个按钮**：默认 children 是 `Tooltip` 包 1 个 `button.newSession`，内部为图标与 `span` 文案节点；该槽在打包产物内只有 1 处出口。
2. 该槽 `kind='hoc'`、`scope='root'`；出口锚点 `[data-slot="sidebar.session.action"]` 与包裹层均为 `display:contents`。
3. 本仓无包注册该槽的包裹层（字面量／共享槽名登记面／动态拼接面三重为空，且无 `kind:'hoc'` 注册）。
4. 槽锚点与按钮之间是否隔层，取决于 profile 内是否有 HOC 注册 —— 这是结构事实，不是对某个具体 profile 的断言。

### 3.2 未证实（不得写成已证实）

1. **用户 profile 中第三方包裹层是否向该槽注册、是否注入控件**：不在本仓可控范围，静态扫描无覆盖。
2. 运行期实际 DOM 的占用者集合：本地 GUI 未登录，读不到侧边栏 DOM，本阶段无法实测。
3. 宿主 `Tooltip` 是否落地为额外 DOM 元素：本次未取证，不据此推断层级。
4. 除宿主默认 children 外宿主侧是否另有注入：仅有「产物内该槽仅 1 处出口」的静态反证，不构成运行期断言。

### 3.3 分支判定

- 需求 2.2 的触发条件是「验证记录结论为槽内每个占用者都是与 New Session 相同的按钮形态」。现有证据只能证实宿主的 1 个按钮，**不能证实「每个占用者」**（第三方层未知）→ **需求 2.2 的触发条件不成立**。
- 本次走**保留支**：S2 保持现状 `.armed button[class*='newSession']:not([class*='collapsed'] *)`，不为该项引入槽锚点定位（对应需求 2.3；需求 2.4 的「宿主未渲染该槽标记」情形不适用，因宿主确实渲染该槽）。
- 该项在 **C3（`docs/limits/ui-plus.md` 失效登记面）与 C4（`docs/projects/internal-contracts/ui-plus.md` §1 选择器表）标注「未迁移」**，不得写作已迁移。
- 需求 2.5：保留 S2 后命中范围由两处保证——`button` 元素类型使内部 `span` 文案节点不被命中；`:not([class*='collapsed'] *)` 使折叠态按钮整体排除（见 2.2 表）。
- 需求 2.7：本记录结论 = 保留，样式表侧只需保持 S2 不动（任务 2.1 只改脚部规则）→ 记录与样式表选择一致，不存在一处替换一处理保留。
- 与设计的一致性：本条即 `Decisions & Residual Risks` 第 1 条的落地证据；其复核口径见 `Revalidation Triggers` 第 2 条与本文件第四节。

### 3.4 若日后改判

- 若日后证实槽内全部同形，或宿主提供按钮级稳定锚点：需求 2.2 触发，须改用槽锚点系选择器、同步 C3／C4 的迁移状态，并回到设计复核选择器形态（不直接照搬本次记录）。

## 四、复核触发条件

1. 该槽的 **kind 变化**：`hoc` → `list`（或反之），或 scope 从 `root` 变化。
2. **仓内或有插件向该槽注册包裹层／注入控件**：本仓任一包出现该槽 key（含共享槽名登记面新增常量、出现 `kind:'hoc'` 注册）；或用户 profile、宿主内置插件新增向该槽注册 HOC 的包（运行期可见面，需实机核对）。
3. 宿主改槽 key 或锚点属性名（`data-slot` → 其它），或槽锚点不再是 `display:contents`。
4. 宿主默认 children 结构变化：按钮换元素类型、`newSession` 局部类名改名、内部新增可命中 `button[class*='newSession']` 的控件、Tooltip 形态变化。
5. **宿主小版本升级**：本记录基于 `0.4.0-rc.2` 单版本打包产物，升级后必须按第一节来源 A 重跑一次取证。
6. 本地 GUI 可登录时：补做运行期 DOM 取证，把 3.2 的未证实项（尤其第 1、2 条）转为实测结论，并按需求 2.6 重新判定分支。
