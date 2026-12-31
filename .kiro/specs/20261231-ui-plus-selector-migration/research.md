# 调研与差距分析：20261231-ui-plus-selector-migration

## 概要

- **功能**：`20261231-ui-plus-selector-migration`（熵减计划「非规则 07」，源项 `B-13` / `B-14` / `B-15`）
- **调研范围**：扩展既有插件（`@heavenzhen999/dsh-ui-plus`），以集成为中心的轻量发现 + 宿主槽锚点取证
- **关键发现**：
  1. 宿主（0.4.x，`app.asar` 快照）渲染槽锚点为 `div[data-slot=<slotKey>]`，样式 `display:contents`；`sidebar.footer.action` 是 `kind:'list'`，其直接父元素就是页脚按钮排容器 → `B-13` 的 `:has(> [data-slot=…])` 锚点成立，且上游自身 CSS 已使用同一惯用形态。
  2. `sidebar.session.action` 是 `kind:'hoc'`：槽内先经过若干插件 HOC 包裹层（`div[data-slot-children][data-plugin]`，同样 `display:contents`）才到达宿主自己的 `<button class="newSession">`；因此「槽锚点 + 直接子元素」无法直达按钮，而「槽锚点 + 后代 button」会把样式外溢到日后任何插件在该槽插入的按钮 → `B-14` 必须保留分支判定，不能无差别替换。
  3. 测试环境 jsdom 26（nwsapi 2.2.27）**无法解析** `:has(> [属性选择器])`（抛 `not a valid selector`），但能解析 `:has([属性选择器])`、`:has(> div)` 与既有 `:not([class*='collapsed'] *)`；现有 `supportsSelector()` 是三条选择器的**合并布尔**，新增选择器若并入该布尔会让既有两条 DOM 探针整体跳过（测试覆盖回归）。
- **咨询的技能与指引**：`session-hygiene`（明文 REQUIRED）、`kiro-heaven-custom`（覆盖层）、`kiro-validate-gap`、`kiro-spec-design`、`kiro-validate-design`；项目规则 `.kiro/settings/rules/gap-analysis.md`、`design-discovery-light.md`、`design-principles.md`、`design-synthesis.md`、`design-review-gate.md`；项目标准 `docs/standards/05-测试与能力降级.md`、`07-客户端运行时与界面.md`。

## 调研日志

### 现状：本包三条修正的载体与固化面

- **背景**：`B-13`～`B-15` 都指向同一份静态样式表，先要确认现状与「固化面」（改动会牵动哪些测试与文档）。
- **参考来源**：`packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css`、`.../styles.ts`、`packages/dsh-ui-plus/tests/client/behaviors/styles.spec.ts`、`docs/projects/internal-contracts/ui-plus.md` §1、`docs/limits/ui-plus.md`。
- **发现**：
  - 样式表恰 3 条规则、5 条声明，全部带 `.armed` 激活作用域前缀（激活类名挂在 `<html>`）：logo 行（`height` / `margin-bottom`）、New Session 按钮（`height` / `margin` / `padding`）、脚部按钮排（`flex-direction` + 排间行距）。
  - 每条规则都以 `[class*='<局部类名>']:not([class*='collapsed'] *)` 命中上游 CSS Module 的局部类名；脚部规则额外要求祖先 `footArea`（全仓另一处 `footerActions` 属于提问框，必须排除）。
  - 既有特异度：三条几何规则 (0,3,0)、脚部规则 (0,4,0)。内部契约文档明确记下这两个数字，改选择器必须同步改这行，否则文档失真。
  - 测试固化面：`styles.spec.ts` 以**文本级断言**逐字钉住三条选择器与声明值、断言 `.armed ` 前缀恰 3 处、禁止 `!important` 与硬编码 hash；另有 jsdom DOM 探针，先用合并布尔 `COMPLEX_NOT_SUPPORTED` 探测 Selectors-L4 支持，再 `it.skipIf` 跳过。
  - 失效登记面：`docs/limits/ui-plus.md`「依赖的非公开契约」按四条条目登记四个局部类名（含折叠态基线、标签限定、首选/次选选择器）；`docs/projects/internal-contracts/ui-plus.md` §1 以表格记「目标 / 选择器 / 声明」并附祖先锚点理由。
- **影响**：改动面是「一条 CSS 规则 + 一份测试 + 两份文档」，属最小改动；同时决定必须在设计中同时处理文档一致性（需求 4），否则选择器描述会与实现分叉。

### 宿主槽锚点的真实形态（`app.asar` 取证）

- **背景**：`B-13` / `B-14` 都依赖宿主侧 DOM 事实，而上游包不在本仓依赖内、`app.asar` 也未解包，只能从桌面端安装包内的打包产物取证。
- **参考来源**：本机桌面端安装包内的 `app.asar`（2026-12-29 构建，0.4.x 线；具体安装路径不入库），以 `rg -a` 定位 `SlotOutlet` / `renderOutletContent` / `ANCHOR_STYLE` / `SidebarRoot` 片段。
- **发现**：
  - 槽出口统一为 `Anchor`（`span` 或 `div`）+ 属性 `data-slot=<slotKey>`，样式常量 `ANCHOR_STYLE = { display: 'contents' }`；HOC 链中每个插件层再套 `div[data-plugin][data-slot-children=<slotKey>]`，同样是 `display:contents`；列表槽的条目另有 `data-slot-item`。
  - 侧边栏页脚 JSX：`<div class=footArea>[<div class=footerActions>{renderSlot('sidebar.footer.action',{wide})}</div>, <div class=settingsArea>{renderSlot('sidebar.settings',{wide})}</div>]</div>`。即**槽锚点的直接父元素就是 `footerActions`**，`settingsArea` 是它的兄弟。槽登记表里 `sidebar.footer.action` 为 `kind:'list', scope:'root'`。
  - New Session JSX：`<div class=newSessionRow>{renderSlot('sidebar.session.action',{wide},{children:<Tooltip><button class=newSession …><span class=newSessionContent/></button></Tooltip>})}</div>`。槽登记表里 `sidebar.session.action` 为 `kind:'hoc', scope:'root'`，宿主按钮是 HOC 链的**默认 children**。
  - 上游自身 CSS 已使用同族锚点选择器（例：`.tii1Sq_root:has(>[data-slot]>[data-slot-item] [data-turn-card])`），说明「以 `:has(> [data-slot])` 定位容器」是该版本的既有惯例，而非本仓自创写法。
- **影响**：
  - `B-13` 可行：新选择器命中元素与现状一致（同一个 `footerActions` 元素），只需把祖先类名依赖换成槽锚点。`settingsArea` 是兄弟节点，行距仍挂在该容器上，不推开设置区（与现状理由一致）。
  - `B-14` 的坑已被证实：`hoc` 槽 + `display:contents` 包裹层意味着「直接子元素」不是按钮；而「后代 button」会连带命中任何插件 HOC 注入的按钮，是本包无法在 CSS 层设防的外溢面。

### 可达性限制：`B-14` 的槽内占用者无法在本阶段实测

- **背景**：需求 2.1 要求留下可逐项对照的占用者验证记录，需要确认能否真的「现场验证」。
- **发现**：
  - 本地 GUI（`http://127.0.0.1:49734`）打开后停在「连接到此 Host / 输入登录令牌」页，未登录状态下读不到侧边栏 DOM；本会话无凭据、也不应索取凭据，故运行期 DOM 取证不可行。
  - 桌面端 profile（`~/.dsh/profiles/desktop/node_modules/@deepseek-ai/`）未解包 `dsh-client-ui-sidebar`（只有 `dsh-client-ui-sidechat` 等少数包），无法读上游 TSX 源码。
  - 可用的替代取证：① 上面 `app.asar` 里的打包 JSX 事实（宿主自己往槽里放什么、槽的 kind/scope）；② 本仓全量扫描「谁向 `sidebar.session.action` 注册 HOC」。
- **影响**：`B-14` 只能做「静态取证 + 留验证程序」，不能宣称「槽内每个占用者都同形」。需求 2.2 的前提（结论为全部同形）在本阶段无法成立，故落保守分支（保留现选择器）并留下记录与复核触发条件；迁移分支作为选项交由用户拍板。

### 仓内占用面扫描

- **背景**：判断「槽内是否已有别的控件」在本仓可控范围内是否有答案。
- **发现**：全仓（`packages/**`、`docs/**`）扫描 `sidebar.session.action`：除 ui-plus 自身文档与本 spec 盘点材料外**无任何包注册**该槽；`sidebar.footer.action` 的占用者为 `dsh-cost-panel` 的余额条（`order = 100`）与 `ui-cordis` 的 `cordis-panel`（`order = 0`），二者都是整行面板而非按钮。
- **影响**：本仓内不存在向 New Session 槽注入第二个控件的插件；风险来自用户 profile 里的第三方 HOC，属本仓不可判定面 → 必须登记而非假设。

### 测试环境约束（jsdom 26 / nwsapi 2.2.27）

- **背景**：新选择器能否被 DOM 探针守住，决定测试策略。
- **参考来源**：本包解析到的 `jsdom 26.0.0`、锁文件 `nwsapi@2.2.27`、`vitest 4.1.12`；用一次性脚本在本包目录内构造 DOM 探测。
- **发现**：
  - `div:has(> [data-slot='sidebar.footer.action'])` → 抛 `':scope >[data-slot,,,sidebar.footer.action,,' is not a valid selector'`（相对选择器里带属性选择器时被 nwsapi 解析坏）。
  - `div:has([data-slot='sidebar.footer.action'])`、`div:has(> div)`、`div:has([data-slot])`、`div:has(button)` → 均可解析并正确命中。
  - `div:not([class*='collapsed'] *)` → 可解析（Selectors-L4 复杂 `:not()` 在 jsdom 26 可用）。
- **影响**：迁移后的脚部规则**不能被「原样选择器」的 DOM 探针守住**，只能文本级断言；若要保留结构级证据，需另写一条 jsdom 可解析的「等价探针」（如用后代形态证明容器与槽锚点的包含关系），并在注释里写明它不等价于 `>` 形态。另外必须避免把新选择器并入既有合并布尔，否则既有两条探针会一起被跳过。

### 现存文档与实情的两处偏差

- **发现**：`docs/limits/ui-plus.md`「已知功能缺口」写「取值硬编码在 `src/client/behaviors/styles.ts`」，实际取值在 `ui-plus.module.css`；`docs/projects/internal-contracts/ui-plus.md` §1 的特异度数字 (0,4,0) 随本次迁移降到 (0,3,0)。
- **影响**：本次要动这两份文档，顺带就地改正（不改结论、只改过时表述），避免「同一事实新旧并存」。

## 差距分析（需求 → 资产映射）

| 需求 | 现有资产 | 标签 | 说明 |
| --- | --- | --- | --- |
| 1.1–1.7 | `ui-plus.module.css` 第 3 条规则；`styles.spec.ts` 文本断言 + DOM 探针 | **Missing** | 现选择器以 `footArea` / `footerActions` 两个局部类名为前提，槽锚点形态尚未存在 |
| 1.1–1.7 | 同上 | **Constraint** | 折叠态排除仍依赖上游 `collapsed` 局部类名，本次不消除，只能登记 |
| 1.1–1.7 | jsdom 26 / nwsapi 2.2.27 | **Constraint** | `:has(> [属性])` 无法在 jsdom 中解析 → DOM 级验证只能做到「等价探针」 |
| 1.1–1.7 | 既有 `.armed` 作用域与「整表失效」契约 | **Constraint** | 新规则必须继续带激活前缀，关闭态零残留（测试断言 `.armed ` 计数不变） |
| 2.1–2.7 | `app.asar` JSX 事实；仓内槽注册扫描 | **Unknown** | 槽内「第三方 HOC 是否注入控件」在本阶段不可判定，需留复核触发条件 |
| 2.1–2.7 | `button[class*='newSession']` 现有规则与探针 | **Constraint** | `hoc` 槽的包裹层使「锚点 + 直接子元素」不可达；「锚点 + 后代 button」会外溢 |
| 3.1–3.5 | `docs/limits/ui-plus.md` 已登记 `logoRow` 失效后果 | **Missing** | 登记存在但是「四类名一条横切」写法，不满足「按项分条」与「人工识别方式」 |
| 4.1–4.4 | 内部契约 §1 选择器表 + limits 登记面 | **Constraint** | 两份文档角色不同（现行事实 vs 失效面），一致性靠人写，无机械判据 |
| 4.1–4.4 | 无 | **Missing** | 无任何门禁校验「文档选择器表 == 样式表实际选择器」 |

## 实施方式选项

| 方案 | 描述 | 优势 | 风险 / 局限 | 结论 |
| --- | --- | --- | --- | --- |
| A 扩展现有 | 只改 `ui-plus.module.css` 第 3 条规则的选择器，声明不变；同步测试文本断言与两份文档 | 改动面最小、无新增文件、零运行期行为变化、符合「就地改写」 | 文档一致性仍靠人写 | 推荐（基线） |
| B 新建样式表 / 运行期注入 | 新增第二张 `.module.css` 或运行期 `<style>` 承载槽锚点规则 | 迁移与旧规则可并存 | 破坏「静态单表 + 零 `<style>`」既有契约，新增失效面与测试面 | 否决 |
| C 抽选择器常量模块 | 把三条选择器文本抽到 TS 常量，测试与样式表共用 | 消除测试里的选择器硬编码 | 样式表是 CSS，无法 import TS 常量，等于维持两份文本；纯为测试加文件 | 否决（可选微调，非必需） |
| D 混合 | A + 为 `B-14` 增加「验证记录文件」 | 把不可实测的分支显式落盘，可复核 | 多一个产物文件（实现期） | 采纳为 A 的补充 |

## 设计综合结论

- **泛化**：`B-13` / `B-14` / `B-15` 是同一底层问题（对上游非公开面做定位）的三种变体，泛化后的契约是「**每一项修正都必须写明它的定位依据属于哪一类：宿主槽锚点 / 上游局部类名 / 折叠态类名，以及该依据失效时的表现**」。设计只落实当前三项，不建通用注册机制（当前只有 3 条规则，机制化不划算）。
- **自建与采纳**：`B-13` 直接采纳宿主既有惯例（`:has(> [data-slot])`，上游自己在用），不自创 `data-slot-children` 之类更深的锚点；`B-14` 不采纳「锚点替换」因为现有替代形态都会引入新的静默误伤面。
- **简化**：不引入选择器常量模块、不引入逐项开关、不新增样式表，只改一条规则 + 一份测试 + 两份文档（+ 一份实现期验证记录）。

## 风险与缓解

- **上游改 `data-slot` 值或不再渲染槽** → 脚部规则静默失效；缓解：登记面按项写明后果与识别方式，并把「槽锚点变化」写入 `Revalidation Triggers`。
- **`collapsed` 类名改动** → 三条规则同时失效；缓解：登记面新增一条「折叠态类名」依赖条目（本次不消除该依赖）。
- **jsdom 无法验证 `:has(> [属性])`** → 只靠文本断言可能与真实渲染不一致；缓解：文本断言钉住完整选择器 + 等价结构探针 + 登记人工复核入口（安装进宿主后目视一次）。
- **第三方 HOC 向 New Session 槽注入控件** → 若日后改锚点形态会外溢；缓解：本阶段不迁移，并把该条件写进复核触发条件。
- **取证基于 `app.asar` 单版本快照** → 换宿主版本即可能失真；缓解：设计把「宿主小版本升级」列为复核触发条件，不把 asar 事实当长期契约。

## 参考资料

- `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css` — 现行三条规则
- `packages/dsh-ui-plus/src/client/behaviors/styles.ts` — `.armed` 激活类名与开关
- `packages/dsh-ui-plus/tests/client/behaviors/styles.spec.ts` — 文本断言与 DOM 探针
- `docs/projects/internal-contracts/ui-plus.md` §1 — 选择器表（现行事实面）
- `docs/limits/ui-plus.md`「依赖的非公开契约」 — 失效登记面
- `docs/todo/20261230-0.4.0-限制升级调查.md` L:28、L:59 — `B-13`～`B-15` 源结论
- `docs/standards/07-客户端运行时与界面.md`、`05-测试与能力降级.md` — 界面与降级条款基线
- 桌面端安装包内的 `app.asar`（0.4.x 打包产物，路径不入库）— `SlotOutlet` / `ANCHOR_STYLE` / `SidebarRoot` 取证
