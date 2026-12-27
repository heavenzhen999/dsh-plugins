# 特性级校验 · 20261110-qoder-builtin（任务 7.1）

**VERDICT: `GO`**（2026-11-10 复判；首判 `NO-GO` 的理由已随整改 `663ec08` 消解，见 `## 复判（整改后）`）

- 未满足的需求 ID：**无（NONE）** —— 21 条验收标准全部有实现位与测试位，逐条判定见 §二。
- **首判（`afe548e`）NO-GO 的唯一原因（已消解）**：7.1 第三项「同一契约在实现、测试、文档三处表述无矛盾」
  存在确定反例（§四，`dsh-git-worktree/README.md:108`），由本 feature 任务 6b 造成；该反例与另两条文档项
  已于 `663ec08` 全部整改并逐项复核（见 `## 复判（整改后）`）。
- 证据：`task-back/verify-full.md`（RC=0，9/9 绿，全量门实测于 `afe548e`；整改 `663ec08` 仅文档、
  源码/测试零改动，按纪律未重跑）｜原始输出 `task-back/verify-full.log`。

---

## 复判（整改后）

**VERDICT: `GO`**

- 复判 commit：`663ec08`（`docs(20261110-qoder-builtin): 7.1 整改（弹窗菜单文档、limits 版本勘误、版本口径登记）`）
- 代码状态：`git diff --stat 663ec08~1 663ec08 -- 'packages/*/src' 'packages/*/tests'` **空输出** —— 源码与测试零改动，
  故全量门证据（`task-back/verify-full.md`，RC=0，9/9，实测于 `afe548e`）**仍新鲜，未重跑**（按证据纪律）。
- 本次补跑的最小门禁（与文档改动相关）：`node scripts/check-standards.mjs` → **RC=0**（19 个族登记）；
  `pnpm fmt:check` → **RC=0**（654 文件，「All matched files use the correct format」）。
  `test` / `typecheck` / `build` 不重跑，理由同上一行。

### 三条整改逐项核实（自行 `git diff 663ec08~1 663ec08` 核对，非采信自述）

| 整改项 | 核实结果 |
| --- | --- |
| 1. `packages/dsh-git-worktree/README.md:108` | ✅ 已删「传 `showCopyPath={false}`」，改为「与两个编辑器菜单同形，含末尾「复制工作区绝对路径」行」；与实现 `worktree-manager-modal.tsx:634-640`（不传）及测试 `manager-modal.spec.tsx:1296-1297`（该键不得出现）一致。 |
| 2. `docs/limits/open-in-editor.md:24` | ✅ `v0.9.2 起` → **`v0.9.1 起`**，未采用 `review-5.md:87` 的错误建议值 0.10.0；同文件「对应当前版本 v0.10.0」与「v0.9.1 起」不再自相矛盾。 |
| 3. `tasks.md` 末 `## Implementation Notes` | ✅ 已追加交付登记：`dsh-git-worktree` 当前 0.14.2、本次不提版本（用户 2026-11-10 裁决）、待该包下次发版一并带上、其 README 已按新行为改写。§三.4 的登记义务已履行。 |

### 一致性复核（grep 实测）

- `grep -rn 'showCopyPath' packages/`：残留仅两类 —— ① **新陈述与负向守卫**（`worktree-manager-modal.tsx:53`/`:636` 述「恒不传」；
  `manager-modal.spec.tsx:504`/`:508`/`:1283`/`:1296`/`:1297` 断「键不得出现」）；② `dsh-open-in-editor` 自身的 **prop 能力面**
  （`open-in-app-menu.tsx:57`/`:372`/`:439`/`:588`/`:590` 与 `service-face.spec.tsx` 的契约测试）—— 该 prop 仍在、
  `showCopyPath !== false` 缺省渲染，属既有能力，未被本次整改触动。**无任何文档仍声称 git-worktree 传 `false`。**
- `grep -rn 'v0.9.2' packages/ docs/ README.md`（排除 `.kiro/`）：**空**，勘误已清。
- `历史计划归档` 内的历史计划（如 `plugins-open-menu-unify-20260915/07_open-menu-consume.md:224` 的 `showCopyPath={false}`）
  按 Notes 143「历史不追溯」不改，不构成活文档矛盾。
- 非阻塞 FYI（不改，仅记录）：`packages/dsh-open-in-editor/tests/client/components/menu/open-in-app-menu.spec.tsx:209` 的用例标题仍带
  「（git-worktree 场景）」括注 —— 该用例验的是 prop 能力（`false` → 无复制行），行为断言本身正确，仅场景括注因 6b 不再对应当前消费方；
  下轮改测试时顺手更名即可。

### 手动观察项（交 7.2，供其 `FEATURE_GO` 断言引用）

以下三项**无法由单测覆盖**（平台 `Menu` 在测试中用 `tests/stubs/ui-primitives.ts` 替身，不渲染 `MenuItem.icon`、无 roving focus），
须在装 Qoder 的实机 GUI 上观察：

1. **会话头 Qoder 行的图标位**：与相邻官方行图标在同一图标槽内对齐、无空槽错位（对应需求 2.3「图标位」一半）。
2. **键盘焦点序**：打开会话头菜单后 Tab / 方向键在「官方行 → Qoder 行 → 复制行」间顺序移动，Qoder 行可获得可见焦点环
   （对应需求 2.3「键盘可达性」一半）。
3. **两菜单实机并存**：会话头菜单与工作区行「…」菜单同时出现 Qoder 行、均无 VSCode 行，且两处点开 Qoder 均成功
   （`design.md:336` 的 E2E 用例）。

未观察项**不构成 `NO-GO`**：其归属为平台包（UPSTREAM），本插件侧由「单一 `officialItems.map` 供同一 `icon` 槽」构造性保证；
但 7.2 声明 `FEATURE_GO` 时不得以「测试全绿」替代这三项，须如实标注「手动观察待做 / 已做」。

---

## 一、全量套件

| 项 | 值 |
| --- | --- |
| 命令 | `pnpm check:all`（9 项：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build） |
| RC | **0** |
| 失败清单 | 无（0 项） |
| commit | 门禁实测 `afe548e`（工作区干净）；整改提交 `663ec08`（**仅文档**，源码/测试零改动，证据按纪律不重跑） |
| 规模 | 10 个包 / 210 个测试文件 / 3,709 例，全 passed；主体包 `dsh-open-in-editor` 28 文件 484 例；消费包 `dsh-git-worktree` 40 文件 939 例 |

证据文件 `task-back/verify-full.md` 首行给 RC 与失败清单、末行为退出码，7.2 / 7.3 直接引用，不重跑。

---

## 二、覆盖矩阵（全部 21 条验收标准）

| 需求 | 实现位（文件:行） | 测试位（文件 › 测试名） | 状态 | 依据 |
| --- | --- | --- | --- | --- |
| 1.1 | `src/client/components/menu/builtin-editors.ts:119-125`（取 vscode 下标插入 qoder） | `tests/client/components/menu/builtin-editors.spec.ts:144` "qoder 可用且 vscode 在 → qoder 占 vscode 下标，vscode 从可见列表移除"；`tests/client/components/menu/open-in-app-menu.spec.tsx:639` | 满足 | 合并后 qoder 下标恒等于合并前 vscode 下标，vscode 同时出列。 |
| 1.2 | `builtin-editors.ts:122`（filter 掉 vscode）＋消费点 `open-in-app-menu.tsx:431-434`、`src/client/components/workspace-menu/rows.tsx:183-189` | `workspace-menu.spec.tsx:958` "Qoder 可用 → `app:vscode` 行不渲染"；`open-in-app-menu.spec.tsx:639`；`service-face.spec.tsx:476` | 满足 | 两菜单都经 `mergeBuiltinEditors` 判定可见性，隐藏只在可见层。 |
| 1.3 | `builtin-editors.ts:116`（未装 → 原样**同引用**返回） | `builtin-editors.spec.ts:159`（`toBe` 同引用）；`open-in-app-menu.spec.tsx:649`；`workspace-menu.spec.tsx:970`；`tests/routes/editors.spec.ts`；`tests/behaviors/editors-core.spec.ts:72` | 满足 | 四层（纯函数/host 探测/两菜单）各有「未装即现状」用例。 |
| 1.4 | `builtin-editors.ts:126-127`（cursor 后 / 首位） | `builtin-editors.spec.ts:149` "vscode 不在、cursor 在 → 插在 cursor 之后"；`:154` "两者都不在 → 插首位"；`open-in-app-menu.spec.tsx:740` | 满足 | 两条回落分支各有独立用例；作用域判定见 §三.1。 |
| 2.1 | `open-in-app-menu.tsx:431-434`（visible 驱动）＋`:555-578`（行构造） | `open-in-app-menu.spec.tsx:639`；`tests/client/i18n/locales.spec.ts:279` | 满足 | 会话头 Qoder 行出现且落在 vscode 原位。 |
| 2.2 | `rows.tsx:178-193`（`visibleWorkspaceItems`：`app:qoder` 以 `qoderAvailable` 为前置）＋`mount.ts:129` | `workspace-menu.spec.tsx:946` "条目清单含 `app:qoder` 且 Qoder 可用 → 渲染 Qoder 行"；`:970`（前置不成立时不出行）；`service-face.spec.tsx:476` | 满足 | 前置条件（清单含 `app:qoder`）与可用性双门都成立，且各有用例。 |
| 2.3 | `open-in-app-menu.tsx:555-578`（**单一** `officialItems.map`，无按 id 分叉）；`rows.tsx:98-158`（单一 `WorkspaceMenuRow`） | `open-in-app-menu.spec.tsx:671` "qoder 行与官方行逐属性同形"、`:701` "键盘可达：原生可聚焦 menuitem、同一焦点序"；`workspace-menu.spec.tsx:986` "逐属性同形（行结构/图标位/键盘可达）" | 满足 | 行结构与键盘可达两侧均有直接断言；会话头图标槽为构造性同形，窄缺口见 §三.2。 |
| 2.4 | `src/client/i18n/index.ts:168`（`appQoder` 键）＋`mount.ts:248`（`subscribeLocale` 重渲染） | `locales.spec.ts:291` "L1g 语言切换后文案即时更新"；`open-in-app-menu.spec.tsx:748`；`workspace-menu.spec.tsx:1008`（含订阅摘除） | 满足 | 两菜单各有切语言即时重算用例，工作区侧另断言订阅数 1 与 dispose 摘除。 |
| 3.1 | `open-in-app-menu.tsx:478-501`（`openBuiltin`）＋`:504-511`（分流） | `open-in-app-menu.spec.tsx:871`（成功写记忆并关菜单）、`:946`（主按钮即 qoder 也走新路由）；`tests/routes/open-editor.spec.ts` | 满足 | 会话头点击走 `/open-editor` 且 cwd 取会话工作区路径。 |
| 3.2 | `rows.tsx:125-131`（`builtin` 分流 → `openBuiltinEditor(QODER_ID, props.cwd)`） | `workspace-menu.spec.tsx:1174` "点击 B 工作区的 Qoder 行 → 打开请求的 cwd 取该条目自身路径" | 满足 | 装配器级用例钉住「被点工作区自身路径」，非会话路径。 |
| 3.3 | `open-in-app-menu.tsx:491-499`（失败不写记忆、不关菜单）＋`rows.tsx:277-281`（本地化落层） | `open-in-app-menu.spec.tsx:890`（502 → 保持打开、行内文案、不写记忆）；`workspace-menu.spec.tsx:1110`；`locales.spec.ts:302` | 满足 | 失败三要素（保持打开 / 当前语言 / 不写记忆）与复用错误键各有断言。 |
| 3.4 | `src/behaviors/core/editors.ts:101`（SSH 先于解析拒绝）＋`src/routes/open-editor.ts:42-52`（`launch-failed`→502） | `editors-core.spec.ts:120` "L3 SSH → launch-failed(reason=ssh-session)，不探测不启动"；`tests/routes/open-editor.spec.ts`（需求 3.4 ×2）；`tests/routes/index.spec.ts` | 满足 | 拒绝发生在 spawn 之前，并有「不探测不启动」的负向断言。 |
| 3.5 | `open-in-app-menu.tsx:388/455/479`（共享 inFlight 门）＋`rows.tsx:112-140`（一次性 `fired` 锁改为可重置门） | `open-in-app-menu.spec.tsx:918`；`workspace-menu.spec.tsx:1138`（在飞忽略）、`:1155`（结束后可再触发） | 满足 | 两处都同时钉住「在飞忽略」与「落地释放」两半。 |
| 4.1 | `open-in-app-menu.tsx:589-599`（`copyItems`，`showCopyPath !== false`）＋`:513-531` | `open-in-app-menu.spec.tsx`（需求 4.1 组）；`service-face.spec.tsx:507`（四 props 下复制行走组件内部能力） | 满足 | 会话头复制行本属既有能力，本 feature 回归用例覆盖。 |
| 4.2 | `rows.tsx:309-350`（`CopyPathRow`，`path = props.cwd`）＋`:192`（末尾恒追加） | `workspace-menu.spec.tsx:1253`（写入内容 = 该行 cwd）、`:1318`（B 行写 B 路径而非 A） | 满足 | 内容判别用路径本身而非布尔，能区分工作区。 |
| 4.3 | `rows.tsx:322-324`（成功才 `onClose`）＋`open-in-app-menu.tsx:520-523` | `workspace-menu.spec.tsx:1253`、`:1318`（宿主收到 Escape）；`open-in-app-menu.spec.tsx`（需求 4.3）；`service-face.spec.tsx`（需求 4.3） | 满足 | 成功关闭在两菜单各有断言。 |
| 4.4 | `rows.tsx:326-331`（`copyPath.failed` 行内）＋`open-in-app-menu.tsx:524-529` | `workspace-menu.spec.tsx:1264`、`:1344`（无 Escape、marker 仍在）；`open-in-app-menu.spec.tsx:811` | 满足 | 失败保持打开 + 行内当前语言提示，装配器级用例齐。 |
| 5.1 | `open-in-app-menu.tsx:446`（`visible.find(id === readRememberedApp())`） | `open-in-app-menu.spec.tsx:722` "记忆命中且仍在可见列表内 → 主按钮仍指向该编辑器" | 满足 | 记忆值经可见列表校验后才采用。 |
| 5.2 | 同 `:446` 的 `?? visible[0]` | `open-in-app-menu.spec.tsx:731` "记忆项被 qoder 隐藏（vscode）→ 回落可见首项" | 满足 | 回落发生在合并结果之上，天然覆盖被顶替项。 |
| 5.3 | 同 `:446` | `open-in-app-menu.spec.tsx:740` "无记忆 → 可见首项（此时为 qoder）" | 满足 | 无记忆与记忆命中为同一条表达式的两分支，均有断言。 |
| 6.1 | `packages/dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx:634-640`（不再传 `showCopyPath`）＋`open-in-app-menu.tsx:589-591`（缺省即渲染复制行） | `packages/dsh-git-worktree/tests/client/components/panels/manager-modal.spec.tsx:1283` "C1：键集恰两项、不得出现 showCopyPath"、`:504-508`；`service-face.spec.tsx:491`（真实调用形态下末尾为复制行本体） | 满足 | 跨包面经服务复用自动继承，两包各有一侧断言；文档侧矛盾见 §四。 |

**统计：21/21 条有实现位与测试位；满足 21；未满足 0；证据不足 0。**

---

## 三、四项遗留裁决

### 1. 需求 1.4 vs 工作区行顺序 → **满足**

**依据**：1.1 把「位置」的基准明确绑在**官方名册**（`requirements.md:21`「VSCode 在官方名册中的位置」），
1.4 是同一规则的回落分支（vscode 不在 → cursor 后 → 首位），二者同属「名册驱动列表」的作用域；
`requirements.md:22`（1.2）需要**显式写明「两个菜单」**才覆盖两个菜单，说明需求作者对作用域是逐条点名的。
工作区行菜单的排序权归用户配置：`requirements.md:33`（2.2）要求「与其它已配置编辑器行同形」并以前置条件
「条目清单包含 `app:qoder`」为门，实现 `rows.tsx:183` 把合并结果降为**成员集合**（`new Set(...)`）后
保序过滤（`:185-189`），即「可用性过滤、不重排」——该口径已作为已知限制登记在
`docs/limits/open-in-editor.md:39`（含「若在此再套一次顶替会让同一份清单在两张菜单里顺序不一致」的理由）。

**结论**：不构成 1.4 未满足。附注：这是对 1.4 作用域的读法裁决，若人工认定 1.4 必须覆盖工作区行，
则该改法会与 2.2 的配置保序直接冲突，需先改需求再改代码，不能在本 feature 内收口。

### 2. 需求 2.3 键盘可达与行结构 → **证据足够，判满足**（窄缺口已定位，不判 MANUAL_VERIFY_REQUIRED）

- **有直接断言的部分**：行结构两侧均为逐属性相等（`open-in-app-menu.spec.tsx:682` 的 `rowShape` 比
  `tag`/`type`/`role`/`disabled`/`haspopup`/`keyshortcuts`；`workspace-menu.spec.tsx:996` 的 `rowShape`
  比 `tag`/`type`/`role`/`disabled`/`icons`/`tabindex`）。键盘可达两侧均有：会话头 `:701-719`
  断言原生 `button[type=button]`、非 disabled、无自设 `tabindex`、`focus()` 后 `document.activeElement`
  命中、且与官方行同一焦点序；工作区 `:1000-1002` 断言非 disabled、无 `tabindex`、无 `aria-hidden`。
- **缺什么**：会话头 Qoder 行的**图标槽**在本包单测里不可观测——`tests/stubs/ui-primitives.ts:150-193`
  的 `Menu` 替身**不渲染 `MenuItem.icon`**（也不实现 roving focus / Escape），`rowShape` 因此不含 icon 字段，
  `:671` 的「图标位同一渲染路径」只是注释级论证。工作区行侧这一项**有**直接断言（`rowShape` 含
  `span[aria-hidden="true"]` 计数）。
- **为何不判 MANUAL_VERIFY_REQUIRED**：缺的两件事（真实 `Menu` 的图标槽渲染、roving focus 行为）
  属平台包 `@deepseek-ai/dsh-client-ui-primitives`（`design.md:49` 的 Allowed Dependencies），
  本 feature 无法实现也无法在自己的测试里观测，归属 **UPSTREAM**；而需求 2.3 要求的「一致」由
  「单一 `officialItems.map` 为每行供同一 `icon` 槽」（`open-in-app-menu.tsx:555-578`，无按 id 分叉）
  构造性保证，三要素中两项已在至少一侧有直接断言。`design.md:336` 亦已把实机核对列为手动 E2E。
- **建议**：7.2 的手动 GUI 观察项补一条「会话头 Qoder 行的图标位与 Tab 焦点序」，作为残留缺口的收口。

### 3. `docs/limits/open-in-editor.md:24`「v0.9.2 起」→ **属本 feature 应修的文档勘误（待修，未自改）**

**证据链**：两级样式策略的 `menu-cell.ts` 首现于 `d39b1cd`（2026-09-26）；该提交的
`packages/dsh-open-in-editor/package.json` 版本为 **0.9.1**（`e5abf0e` 已于 2026-09-22 升到 0.9.1，
`d39b1cd` 未再升版），到本 feature 的 `9fa6ef8` 才升 0.10.0。`git log -S'0.9.2' --all` 无任何发布记录。
故正确值 = **`v0.9.1 起`**。

⚠️ **`task-back/review-5.md:87` 建议改成 `v0.10.0 起` 是错的**（0.10.0 是本 feature 的版本，不是该能力
首发版），按它改会用一个新失真替换旧失真。

**为何归本 feature**：本 feature 同一轮已改该文件（第 3 行版本号改 v0.10.0、第 30 行起新增限制节），
而「对应当前版本 v0.10.0」与同文件内「v0.9.2 起」并置构成文档内自相矛盾，落在 7.1 第三项核对范围内。

### 4. `dsh-git-worktree` 未提版本 → **需要在交付说明里显式登记**

用户裁决「不提，等该包下次发版」作为**版本决定**可接受（该包 0.14.2 未变）。但该包产物的用户可见行为
已经变了：`worktree-manager-modal.tsx:634-637` 不再抑制复制行，管理弹窗每行下拉现在多出
「复制工作区绝对路径」。因此：

1. 必须在交付说明中登记「本期未提版本（0.14.2）+ 该行为变化将在下次发版时随 `docs/limits/git-worktree.md`
   与 README 一并对齐」，否则下一版无从追溯（integration notes 142 只写了「尚未决定」，结论应落定为这条）。
2. 更紧要的是本次已把该包**已发布文档**留成错的（§四整改项 1）——**这一条不能等下次发版**。

---

## 四、跨任务一致性核对

| 契约 | 结论 |
| --- | --- |
| 编辑器 id 字面量 `qoder` | ✅ 三处一致：host `behaviors/core/editors.ts:36`、client `menu/builtin-editors.ts:23`、`workspace-menu/rows.tsx:55`。 |
| 线协议 | ✅ 单一真源 `src/shared/protocol.ts:123`，host/client 各自只 import，两侧类型对齐 design.md:291-306。 |
| 错误码集合 | ⚠️ 不新增码（复用 9 值）成立；但 `STATUS_BY_CODE` 在 `routes/run.ts` 与 `routes/open-editor.ts:42-52` 各一份、逐键一致却无漂移检查 —— 已按 Implementation Notes（2.2 S1）裁为**本期不合并**，属可接受遗留。 |
| 失败文案映射 | ⚠️ `openEditorFailureText` 两份（`open-in-app-menu.tsx:246`、`rows.tsx:277`），未出现第三份（符合 4.7 约束）；二者按隐式 wire 格式解析状态码，已在 Notes（4.4）登记为待正式暴露 `code` 字段。 |
| 版本 lockstep | ✅ `package.json:3` = `src/version.ts:13` = `README.md:3/139` = `docs/limits/open-in-editor.md:3` 均 0.10.0，`version.spec` / `settings-card.spec` 绿。 |
| 路由清册 | ✅ 三条路由均登记 `routes/index.ts:28-35`，`check:repo` 绿（Notes 125 的临时红灯已由 4.1 同批提交消解）。 |
| **实现 / 测试 / 文档三处一致性** | ❌ **唯一失败项**：`packages/dsh-git-worktree/README.md:108` 仍写「消费 open-in-editor 提供的菜单组件，**传 `showCopyPath={false}`**」；而实现 `worktree-manager-modal.tsx:634-640` 已不传（注释明写「不传 showCopyPath（契约缺省 → 渲染复制行）」），测试 `manager-modal.spec.tsx:504-508`、`:1296-1297` 断言「键集恰两项且**不得出现** `showCopyPath`」。实现与测试自洽，**只有文档没跟上**，且这条矛盾是本 feature 任务 6b 直接造成的（Notes 143 只豁免了 `历史计划归档` 历史裁决与不跟踪的 `lib/`，未豁免该包 README）。 |

**规划期追溯缺口（如实标注）**：`tasks.md:91` 给任务 5（版本 lockstep）的 `_Requirements: 2.1, 2.4_`
与版本收口无承载关系（需求 2 是「两个菜单的呈现」）。这是规划期错配，不影响 21 条覆盖
（每条都有真正的承载任务），但该行追溯应在 spec 侧更正（本任务只读，未改）。

---

## 五、设计端到端对齐

| design.md 锚点 | 结论 |
| --- | --- |
| §文件结构计划（:104-121） | ✅ 逐项落点：`behaviors/core/editors.ts`、`routes/editors.ts`、`routes/open-editor.ts`、`routes/index.ts`、`shared/protocol.ts`、`index.ts`、`client/menu/builtin-editors.ts`、`app-labels.ts`、`open-in-app-menu.tsx`、`workspace-menu/rows.tsx`、`mount.ts`、`i18n/index.ts` 全部存在，无缺失、无计划外新文件。 |
| §组件与接口 · EditorRuntime（:192-223） | ✅ `detect`/`launch` 形状一致；探测不缓存（每请求现探）；SSH 先于解析；失败抛 `EditorLaunchError` 复用码。 |
| §组件与接口 · EditorsRoute / OpenEditorRoute（:225-256） | ✅ `GET /editors` 403→405→探测 200 空表 fail-open→`no-store`；`POST /open-editor` 校验序 loopback→JSON→字段→目录→表内→启动，与 `open-editor.ts:64-104` 逐段对应。 |
| §组件与接口 · BuiltinEditorsClient（:259-279） | ✅ 缓存语义（成功才缓存 / 失败可重试 / 并发单飞）与 `builtin-editors.ts:60-94` 一致；合并四规则与 `:112-128` 一致；打开调用非 2xx 抛带码 Error。 |
| §使用点（:281-287） | ✅ `visible` 由合并结果驱动、`currentApp` 回落天然覆盖 5.2、`app:qoder` 分流、工作区 `copy-path` 行、两处 in-flight 语义一致。 |
| §数据模型（:289-309） | ✅ 五个已命名类型全部落地；记忆键 `dsh.open-in-editor.openInApp.lastApp` 未变，值可为 `qoder`。 |
| §错误处理（:311-321） | ✅ 七种场景逐条对上实现：探测失败空表、未知编辑器 400 `entry-not-found`、目录 400 `dir-missing`、SSH 502 `launch-failed(reason=ssh-session)`、spawn 500、观察窗早退含 exitCode/stderr、剪贴板失败行内 `copyPath.failed`。 |
| §系统流程（:135-160） | ✅ 挂载探测 / 装配探测 → 合并一次并缓存 → POST open-editor → 200 或错误信封，实际调用链一致。 |
| **漂移 1** | ⚠️ `design.md:129` 要求 `mount.ts` 注入 `writeClipboard`，实现取 `rows.tsx:37` 值导入。已在 Notes 138 裁定「不构成实质偏离」，但 **design.md 至今未补注**，属规格侧欠账（不阻塞代码，建议随整改补一行）。 |
| **漂移 2** | ✅ 无实质漂移：畸形 200 当空表缓存的口子（Notes 130 ③）由 `rows.tsx` / `open-in-app-menu.tsx` 侧把空表当「未装」兜住，与 design.md:315「探测失败当作未装」一致。 |
| 依赖方向（:43-50） | ✅ host 侧 `shared → behaviors → routes → index` 单向；client 侧 `menu/builtin-editors` 被 `open-in-app-menu` 与 `workspace-menu/rows` 引用，无反向 import；`builtin-editors.ts` 无任何 `@deepseek-ai/*` 值依赖（纯度门）。 |
| 冒烟启动 | ✅ `tests/smoke.spec.ts:13/35` 双半区 `apply` 不抛错（真 `Context` 实例 + 服务面注入）；本包无独立可执行入口，GUI 形态冒烟属 `design.md:336` 的手动 E2E。 |

---

## 六、结论与整改清单

**VERDICT：`GO`**（复判后；需求覆盖 21/21 满足）—— 首判 `NO-GO` 的三条整改已全部落地于 `663ec08`，逐项核实与最小门禁结果见 `## 复判（整改后）`。下列整改清单保留为**已完成记录**。

**BLOCKED_TASKS**：无（`tasks.md` 无 `_Blocked:_` 标记）。

**OWNERSHIP**：`LOCAL`（README 矛盾由本 feature 6b 造成）。

### 整改清单（全部为文档动作，改完即可重跑本校验）

1. **（阻塞）`packages/dsh-git-worktree/README.md:108`** —— 删除「传 `showCopyPath={false}`」，
   改为「按契约缺省渲染（行下拉末尾含「复制工作区绝对路径」行）」。依据：实现
   `worktree-manager-modal.tsx:634-640` 已不传，测试 `manager-modal.spec.tsx:1296-1297` 断言该键不得出现。
2. **（阻塞）`docs/limits/open-in-editor.md:24`** —— `（v0.9.2 起两级策略）` → `（v0.9.1 起两级策略）`。
   **不要**采用 `review-5.md:87` 建议的 `v0.10.0 起`（那是本 feature 的版本，会引入新失真）。
3. **（阻塞）交付说明登记** —— 写明「`dsh-git-worktree` 本期未提版本（0.14.2），管理弹窗新增复制行随
   下次发版补齐该包 `docs/limits/git-worktree.md` 与 README」。落点建议 7.2 的 FEATURE_GO 断言文件。
4. **（非阻塞，建议同批）`design.md:129`** —— 补注「`writeClipboard` 在 `rows.tsx` 取值导入，不经
   `mount.ts` 注入」，消掉 Notes 138 已裁定但 design 未回填的漂移。
5. **（非阻塞，spec 侧）`tasks.md:91`** —— 任务 5 的 `_Requirements: 2.1, 2.4_` 属规划期追溯错配，应更正。

整改 1–3 完成后，本校验可凭同一份 `task-back/verify-full.md`（若期间代码未改动）直接改判 `GO`，
无需重跑全量门。
