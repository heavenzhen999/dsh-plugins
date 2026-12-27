# impl-2.3 · 成本面板两处弹窗改宿主弹窗 + 实例卡状态点同档

任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 2.3
边界：`cost-panel 实例卡与弹窗`
依赖：2.1、2.2（均已落地并评审通过）
需求：10.2、10.6；UI：SC-14

## 1. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求） | 实现位 | 用例 |
| --- | --- | --- |
| 新增实例由包内自绘层改宿主 `Modal`，门户到 frame 根（10.2） | `src/client/components/settings/add-provider-dialog.tsx`：`<Modal open title closeLabel onClose footer>`（非 headless，标题行 / 关闭钮 / 体部 / 脚行都由宿主出）；删掉自绘 `overlay` / `sheet` / `head` / 脚两枚自绘钮 | `add-provider-dialog.spec.tsx` M1（`role=dialog` + `aria-modal=true` + portal 根挂在 body + `data-add-dialog` 自绘根归零）、M2（挂在 `[data-plugin-config]` 里渲染，弹窗仍门户到条目之外）；`settings.spec.tsx` A5（真实卡路径：弹窗不在 `[data-cost-panel-card]` 子树内） |
| 实例详情由包内自绘 sheet 改宿主 `Modal`，`headless` + `className` 保留稿件 sheet 版式（10.2） | `src/client/components/panels/instance-dialog.tsx`：`<Modal open headless title={实例详情} className={css.sheet} onClose>`；头 / 列表 / 脚三段原样留在 children。样式表删 `.overlay`，`sheet` 保留 360 宽与卡片皮，新增 `.sheet[role='dialog']{gap:0;padding:0;width:360px}` 覆盖宿主 `.dialog` 的默认间距与底内距（属性复合选择器提高特异性，不依赖样式表加载顺序） | `instance-dialog.spec.tsx` M1（宿主节点 + portal + `className` 透传 `sheet` + `data-instance-dialog` 归零）、M2（`[data-plugin-config]` 子树外）、D0（sheet 360 / 一列到底 / 三段间距 / 自绘皮肤退场断言） |
| `Esc` 关闭不退化 | 宿主 `Modal` 的 `useModalLayer` 独占键盘出口；删掉详情组件里**本地**的 document 键盘监听（留下会记两次关闭） | `add-provider-dialog.spec.tsx` M3；`settings.spec.tsx` A6；`instance-dialog.spec.tsx` M3；`sidebar-strip-panel.spec.tsx` D2 |
| 遮罩点击关闭不退化 | 宿主 `Modal` 的 `.mask` → `onClick={onClose}`；组件不再自绘遮罩、也不在 `onClick` 里比 `event.target === currentTarget` | 同上文件 M4 / A6 / D3 |
| 两处弹窗都不落在配置条目子树内（DOM 祖先关系） | 两处都走宿主 portal（不再有卡内自绘层） | 两文件 M2 各一条（`entry.querySelector('[role=dialog]') === null`、`entry.contains(dialog) === false`、`dialog.closest('[data-plugin-config]') === null`）+ `settings.spec.tsx` A5（`[data-cost-panel-card]` 同一判据）；`sidebar-strip-panel.spec.tsx` D4 追加 `dialog.parentElement?.parentElement === document.body` |
| 实例卡状态点改宿主状态点组件，与同屏徽章同档（10.6） | `src/client/behaviors/status-tier.ts`（新）：`TIER_OF_READOUT`（读数四档 → 渲染色四档）、`TAG_TONE_OF_TIER`（→ 宿主 `Tag` 的 tone）、`DOT_STATE_OF_TIER`（→ 宿主 `StateDot` 的 state）；`config-provider-card.tsx` 首行按**同一个** `statusTier` 渲染状态点与额度类型徽章；档位来源是额度条的纯判据 `readoutTierOf`（新增，与 `dotOfCells` 共用 `tierOfTones` 单点优先级），设置卡不自写阈值比较 | `config-provider-card.spec.tsx` C4c（四档逐一：`data-state` = done/warning/error/idle 且 `data-tone` = success/warning/danger/neutral）、C4/C4b 保持；`instance-dialog.spec.tsx` M5（详情段同一实例行：状态点与徽章的 `data-state`/`data-tone` 四档一一对应） |
| 样式收口方向与 2.2 一致（只留布局类与 token 载体） | `instance-dialog.module.css` 删 `.overlay` / `.kind`（胶囊皮）/ `.badgeBroken` / `.btn` 全套，留 `.kindSlot`（右端位）与 `.footButton`（`flex:1`）两个布局类；`add-provider-dialog.module.css` 删 `.overlay` / `.sheet` / `.head` / `.title` / `.foot` / `.cancelButton` / `.confirmButton`，只留体部四类布局与字色 | `instance-dialog.spec.tsx` D0 的「自绘控件皮肤退场」断言（`.kind` / `.btn` / `.btn.primary` / `.badgeBroken` / `.overlay` 全不在样式表里）+ `.footButton` 存在；`sidebar-strip-panel.spec.tsx` D4（两处弹窗样式表不再声明 `.overlay`、不再写 `z-index`） |
| 弹层层级交给宿主（副作用：自绘遮罩的 z-index 40 退场） | 两处样式表不再声明 `.overlay` / `z-index` | `sidebar-strip-panel.spec.tsx` D4（原「40 < 1000 且两处同值」改为「本包不自造层」+ portal 根在 body） |

## 2. RED（先红后绿，失败输出）

先改/补用例、未动实现，`pnpm -C packages/dsh-cost-panel test` 的读数：

```
 Test Files  7 failed | 71 passed (78)
      Tests  65 failed | 1918 passed (1983)
```

失败面（节选，完整列表见 `logs/impl-2.3-red.log`，65 条）：

```
× 宽 360、一列到底、头段脚三处内边距、末段无边线、双钮各占一半高 32
× 着色不再自造：读数取额度条样式表的哈希类名，状态点取宿主 `StateDot` 的状态位
× 反向自证：同一计数口径在弹层根上能数到脚上两个按钮（计数器非空转）
× 打开后关闭：实例投影逐字段不变、无任何写请求、不抛
× M1 渲染树里是宿主弹窗节点（aria-modal + portal 到 body + className 透传）…
× M2 不落在配置条目子树内…
× M4 遮罩点击关闭一次；点卡片内部不关…
× M5 同一实例行状态点与徽章同档（'可用'/'低于阈值'/'已耗尽'/'无数据'）
× C4c 同一实例行状态点与徽章同档：宿主 StateDot 的状态位与宿主 Tag 的色调四档一一对应
× D1 点额度条打开详情…  / D2 Esc 关闭…  / D3 遮罩点击…  / D4 层级…
× A5 新增弹窗不落在配置条目子树内…  / A6 两处关闭出口…
× three-face-consistency / recovery-three-face / delete-chain 的详情用例（仍按自绘标记取节点）
```

`M1`/`M2` 的红是「找不到 `[role="dialog"][aria-modal="true"]`」，`C4c` 的红是徽章 `data-tone` 恒 `outline`/`neutral` 与状态点不同档——都指向实现缺口，不是测试写错。

## 3. 判别力自证（变异 → 红，复原后绿）

| # | 变异 | 期望 | 实测 | 复原 |
| --- | --- | --- | --- | --- |
| M1 | 测试替身 `Modal` 不 portal（原地渲染） | 祖先关系断言全红 | **3 files / 5 tests**：instance M1/M2、add M1/M2、settings A5 | `cp` 回，`diff` 零差异 |
| M2 | 实例卡徽章 tone 写死 `neutral` | 同档断言红 | **1 file / 1 test**：C4c | 同上 |
| M3 | 详情状态点写死 `state="idle"` | 同档断言红 | **1 file / 4 tests**：D0 一条 + M5 三条 | 同上 |
| M4 | 两处 `onClose` 都摘成空实现 | 关闭出口断言红 | **3 files / 8 tests**：instance M3/M4/D5×2、sidebar D2/D3、add M3/M4 | 同上 |
| M5 | 只摘新增弹窗的 `onClose` | 关掉一次就不该绿 | **2 files / 3 tests**：add M3/M4、settings A6 | 同上 |

## 4. GREEN 读数

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | **78 files / 1991 tests 全绿，`TEST_RC=0`**（基线 1970，+21） |
| `pnpm -C packages/dsh-cost-panel typecheck` | `RC=0` |
| `pnpm exec oxfmt packages/dsh-cost-panel` | `FMT_RC=0`（170 files） |
| `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel` | `RC=0`（修掉 2.2 遗留的 6 处，见 CONCERNS 5） |
| `.only` / `.skip(` / `it.todo` | 全包 tests `grep` RC=1（零命中） |
| `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` | 全包 `src` + `tests` `grep` RC=1（零命中） |
| `MUTANT` | 全包 `grep` RC=1（零残留） |

测试数变化（1970 → 1991，+21）：新增 M 段 13 条（add ×4、instance ×5 含 `it.each` 四档、C4c 1 条、A5 1 条、A6 1 条、类型级契约 1 条）+ 原 8 条用例改写后的净增（D0 拆出「自绘皮肤退场」、D4 重写、着色用例重写等）。

## 5. 改动文件与 diffstat

只动 `packages/dsh-cost-panel/**`；`.kiro` 只新增本回执，`logs/**` 被 `.git/info/exclude` 排除。

**本票独占（HEAD 干净、diff 即本票改动）**：

```
 src/client/behaviors/status-tier.ts                    |  104 +（新增）
 src/client/components/panels/instance-dialog.tsx                  |   85 ++ / 78 ---
 src/client/components/panels/instance-dialog.module.css           |   21 ++ / 86 ---
 src/client/components/panels/instance-strip-card.tsx              |   35 ++ /  6 ---
 src/client/components/settings/add-provider-dialog.tsx            |   83 ++ / 77 ---
 src/client/components/settings/add-provider-dialog.module.css     |    9 ++ /112 ---
 tests/client/components/panels/instance-dialog.spec.tsx           |  141 ++ / 31 ---
 tests/client/components/panels/sidebar-strip-panel.spec.tsx       |   44 ++ / 36 ---
 tests/client/components/settings/add-provider-dialog.spec.tsx     |   93 ++ / 17 ---
```

**与 2.1/2.2 未提交改动共用（numstat 含前序票的改动，本票触碰部分见 §1）**：

```
 src/client/i18n/index.ts                               |  41 ++（本票 +3：instanceClose 键 + zh/en）
 src/client/components/settings/config-provider-card.tsx           | 310 ++ /372 ---
 tests/stubs/ui-primitives.ts                           | 471 ++ /  2 ---（本票 +Modal 替身约 130 行）
 tests/client/components/settings/settings.spec.tsx                | 496 ++ /282 ---（本票 +A5/+A6，删死函数 chooseOption）
 tests/client/components/settings/config-provider-card.spec.tsx    | 354 ++ /948 ---（本票 +C4c/三个夹具，恢复类型级契约用例）
 tests/three-face-consistency.spec.tsx / recovery-three-face.spec.tsx | 各 1 行（openDetail 改取宿主弹窗节点）
 tests/client/components/settings/delete-chain.spec.tsx            | 1 行（同上）
```

实现位摘要：
- `behaviors/status-tier.ts`（新）：四档归并与两张穷尽映射表（读数 → 渲染色 → `Tag` tone / `StateDot` state），包内零色值。
- `panels/instance-strip-card.tsx`：抽出 `tierOfTones`（档位优先级的单一实现），`dotOfCells` 改为调它；新增 `readoutTierOf(thresholds, reading)`——不出类名的纯档位判据，供设置卡实例卡与额度条共用同一套阈值口径。
- `settings/config-provider-card.tsx`：首行状态点 → `<StateDot state={DOT_STATE_OF_TIER[statusTier]} size={6} />`、额度类型徽章 → `<Tag tone={TAG_TONE_OF_TIER[statusTier]}>`；档位经 `readoutTierOf(卡面阈值, stripReadingOf(quota))` 求一次。
- `panels/instance-dialog.tsx`：`<Modal headless className={css.sheet}>` 承载；段内状态点 → `StateDot`、额度类型胶囊 → `Tag`（同档）、损坏徽标 → `Tag tone="danger"`；脚两钮 → 宿主 `Button`；删本地 `Esc` 监听与自绘遮罩。
- `settings/add-provider-dialog.tsx`：`<Modal>`（宿主 chrome）+ 宿主 `Button` 脚行；体部只剩两级选择与说明行。
- 两份样式表：删自绘遮罩 / 胶囊 / 按钮皮肤，只留布局类与 token 载体。

## 6. 边界核对

- 只动 `packages/dsh-cost-panel/**`：✅（`git status` 里其余改动来自 2.1/2.2 未提交工作与并行代理的 `dsh-open-design-mcp`，本票未写）。
- 未改共享包：✅（`packages/dsh-plugin-shared/**` 零改动；宿主 `Modal` 的支持面够用，无缺口需上报）。
- 未改 `docs/**`、`scripts/**`、`tasks.md`、`.kiro/**` 既有内容：✅（`.kiro` 只新增本文件）。
- 未创建提交：✅；未跑根级 `pnpm test` / `check:all`：✅。
- 无桩 / 占位 / 假路径：✅（两处弹窗都是真宿主组件，关闭、门户、同档都由真实渲染面断言；测试替身 `Modal` 是对官方实现的逐条镜像）。
- 无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`、`.only`/`.skip`/`it.todo`：✅（§4 的 grep 读数）。

## 7. CONCERNS

1. **宿主 `Modal` 的真机支持面（读的是 `@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2`）**：
   - 门户：`createPortal(..., document.body)` 自带，调用方不再包一层——这正是「不落在配置条目子树内」的实现面，也是用例的观察面（卡片是 body 的直接孙节点）。
   - `headless`：children 直接进卡片，遮罩 / 卡片 / `Esc` / `aria-label` 仍保留；**`closeLabel` 在该形态下是 `never`**，故详情弹窗没有 X 钮（与稿件一致：关闭走遮罩 / `Esc`）。
   - `className`：落在卡片上（`clsx(css.dialog, className)`），故 `.sheet` 与宿主 `.dialog` 同时生效。
   - `Esc`：`useModalLayer` 在 document 上监听、只有栈顶层响应、`preventDefault` 且不吃 repeat——所以**必须删掉**组件自己的 document 监听，否则一次 `Esc` 计两次关闭。
   - 遮罩点击：`.mask` 上 `onClick={onClose}`。
   - 非 headless 形态必须给 `closeLabel`：新增弹窗用新键 `instanceClose`（`关闭` / `Close`），与「取消」区分开，避免同一弹窗里两枚同名按钮。
2. **版式保留手法与已登记差异**：详情用 `headless` + `className`，但宿主卡片骨架带 `gap:20px` / `padding:0 0 24px` / `width:min(380px,100%)`，稿件 sheet 是三段贴合、360 宽。覆盖用**属性复合选择器** `.sheet[role='dialog']`（特异性 0,2,0 > 宿主 `.dialog` 的 0,1,0），不依赖两份样式表的加载顺序；卡片皮（底 / 边 / 圆角 / 阴影）与宿主 `.dialog` 同特异性，按「插件样式后注入」取胜——**这一条只能在装进宿主后目视**（归 SC-14 的人工对照与 4.5 的差异清单）。
3. **「徽章」的语义取舍**：这两屏上唯一的徽章是设计稿的额度类型胶囊（`settings.html` 的 `.tag`、`detail.html` 的 `.item-kind`）。10.6 的「同档」由它的 `Tag tone` 承载，即额度类型徽章的渲染色随读数档变化（可用绿 / 低于下限黄 / 耗尽红 / 无数据灰）。这是「同屏只有一枚徽章」前提下满足 10.6 的最小落法；如果规则面要求额度类型保持中性色、另立一枚状态徽章，需要新增文案键与设计稿节点——本票不造 UI，登记待裁定。
4. **灰档的取色是同一档、不是同一个 token**：绿 / 黄 / 红三档在宿主 `StateDot` 与 `Tag` 上同源（`--dsw-alias-state-success|warn|error-primary`），灰档是 `state-idle-primary`（点）对 `bg-module-platform + label-secondary`（徽章），色族相同但不是同一个变量。若要严格同值，需要宿主侧给 `Tag` 补一个 idle 端点（共享面缺口，本票未动宿主与共享包）。
5. **顺带修掉 2.2 遗留的 6 处 oxlint 报错**（都在本票已触碰或同包文件里，否则包级 lint 门禁红）：`config-provider-card.tsx` 的死变量 `providerName`；`config-provider-card.spec.tsx` 的未用 `LimitMode` 导入、失效的 `TYPE_CONTRACTS` 值面落点（2.2 删掉了 `describe('类型级契约')`，两条编译期闭集断言因此静默失效，本票恢复）、死解构的 `onThreshold`；`settings.spec.tsx` 的死函数 `chooseOption`。其中「恢复类型级契约用例」不止是消警告——不留使用点等于没断言。
6. **判据的执行面**：`readoutTierOf` 落在 `panels/instance-strip-card.tsx`（额度条那份投影旁边），设置卡 import 它。之所以不搬进 `behaviors/`：它依赖 `toneOfWindow` / `WINDOW_THRESHOLD_KEY`，而把这两者迁走会扩大对 2.4 边界的改动面。`dotOfCells` 与它共用 `tierOfTones`，档位优先级只有一处。若后续把 `toneOfWindow` 迁进 `behaviors/`，`readoutTierOf` 可一并搬走。
7. **未在真实宿主里点验**：本票的「宿主弹窗节点」由测试替身按官方实现逐条镜像（portal / `aria-modal` / `className` / `Esc` / mask），真机目视仍归特性收尾的 SC-14 人工对照。

## 8. Status Report

```
STATUS: DONE_WITH_CONCERNS
TASK: 2.3 成本面板实例弹窗改宿主弹窗
TASK_BRIEF: 新增实例与实例详情两处弹窗改宿主 Modal（门户到 frame 根；详情用 headless + className 保留 sheet 版式，Esc 与遮罩关闭不退化）；两者都不落在配置条目子树内；实例卡状态点改宿主 StateDot 并与同屏徽章同档；样式收口只留布局类
FILES_CHANGED:
  - packages/dsh-cost-panel/src/client/behaviors/status-tier.ts（新）
  - packages/dsh-cost-panel/src/client/components/panels/instance-dialog.tsx
  - packages/dsh-cost-panel/src/client/components/panels/instance-dialog.module.css
  - packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.tsx
  - packages/dsh-cost-panel/src/client/components/settings/add-provider-dialog.tsx
  - packages/dsh-cost-panel/src/client/components/settings/add-provider-dialog.module.css
  - packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx
  - packages/dsh-cost-panel/src/client/i18n/index.ts
  - packages/dsh-cost-panel/tests/stubs/ui-primitives.ts
  - packages/dsh-cost-panel/tests/client/components/panels/instance-dialog.spec.tsx
  - packages/dsh-cost-panel/tests/client/components/panels/sidebar-strip-panel.spec.tsx
  - packages/dsh-cost-panel/tests/client/components/settings/add-provider-dialog.spec.tsx
  - packages/dsh-cost-panel/tests/client/components/settings/config-provider-card.spec.tsx
  - packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx
  - packages/dsh-cost-panel/tests/client/components/settings/delete-chain.spec.tsx
  - packages/dsh-cost-panel/tests/three-face-consistency.spec.tsx
  - packages/dsh-cost-panel/tests/recovery-three-face.spec.tsx
REQUIREMENTS_CHECKED: 10.2, 10.6
DESIGN_CHECKED: design.md「宿主导出面」的 Modal / Tag / StateDot 三件；Data Models「状态档位」（四档归并与渲染色载体）；Traceability 10.1–10.6 行；ui-design.md SC-14 的五条核对要点（① 宿主弹窗且不在配置条目子树内 ② 损坏态可执行下一步 ③ 不带「恢复默认」 ④ 状态点与徽章同档 ⑤ 数值单位不自行加后缀）
RED_PHASE_OUTPUT: 7 files / 65 tests failed（1918 passed，共 1983），失败集中在「找不到宿主弹窗节点 / 徽章 tone 与状态点不同档 / 仍按自绘标记取节点」；变异自证 5 组（不 portal 5 红、徽章写死 1 红、状态点写死 4 红、两处关闭出口摘掉 8 红、只摘新增弹窗关闭 3 红）
TESTS_RUN:
  - pnpm -C packages/dsh-cost-panel test → 78 files / 1991 tests 全绿（RC=0）
  - pnpm -C packages/dsh-cost-panel typecheck → RC=0
  - pnpm exec oxfmt packages/dsh-cost-panel → FMT_RC=0
  - pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel → RC=0
  - .only / .skip / it.todo 与 TBD / TODO / FIXME / HACK / XXX → 零命中；MUTANT 零残留
CONCERNS:
  - 宿主 Modal 支持面：自带 portal 到 body；headless 下 closeLabel 为 never；className 落卡片；Esc 由 useModalLayer 独占（组件本地监听必须删）；非 headless 必须给 closeLabel（新增 instanceClose 键）
  - 详情版式保留靠 headless + className，并用 .sheet[role='dialog'] 覆盖宿主 .dialog 的 gap/padding/width（不依赖加载顺序）；卡片皮的覆盖依赖插件样式后注入，需装进宿主目视
  - 10.6 的「徽章」= 设计稿的额度类型胶囊，其 tone 随读数四档变化（同屏只有一枚徽章的前提下的最小落法；另立状态徽章需新键与设计节点，待裁定）
  - 灰档在两枚宿主组件上同族不同 token（state-idle-primary vs bg-module-platform/label-secondary），绿/黄/红三档同源
  - 顺带修掉 2.2 遗留的 6 处 oxlint 报错，含恢复被删的「类型级契约」值面落点（否则两条编译期闭集断言静默失效）
  - readoutTierOf 暂落 panels/instance-strip-card.tsx（避免为搬 toneOfWindow 扩大 2.4 边界改动面），与 dotOfCells 共用 tierOfTones 单点优先级
EVIDENCE:
  - .kiro/specs/20261203-config-migration-foundation/task-back/impl-2.3.md（本文件；读数全部写在正文里）
  - 不引用 `logs/impl-2.3-*.log`：`logs/` 被 `.git/info/exclude` 排除、评审侧读不到（评审 R5）。
    §2 / §4 / §3 / §10 正文即读数本身（RED 65 条失败、GREEN 78/1991、变异五组逐组计数、整改后 79/1995）。
```

## 9. 复现命令

```bash
pnpm install --frozen-lockfile
pnpm -C packages/dsh-cost-panel test        # 78 files / 1991 tests，TEST_RC=0
pnpm -C packages/dsh-cost-panel typecheck   # TSC_RC=0
pnpm exec oxfmt packages/dsh-cost-panel     # FMT_RC=0
pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel   # RC=0
```

## 10. 整改（评审后）

评审结论 `REJECTED`（`task-back/review-2.3.md`），阻断 1 条（R1）。本轮只按 R1 的处方整改，
评审已认可的四面（两处宿主 `Modal`、`Esc` 与遮罩各关闭一次、四档映射与变异自证）未回退。

### 10.1 R1 · 宿主 `Tag` 的 `data-*` 在真机被丢弃，用例靠替身通透才绿

| 项 | 原稿写法 | 改法 | 结果 |
| --- | --- | --- | --- |
| 实例卡损坏徽标 | `<Tag tone="danger" data-head-part="broken">` | `<span data-head-part="broken"><Tag tone="danger">…</Tag></span>`（`config-provider-card.tsx:309`） | 钩子落包内 `span`，与状态点同形 |
| 实例卡额度类型 | `<Tag data-head-part="kind" data-instance-kind=…>` | `<span data-head-part="kind" data-instance-kind=…><Tag tone=…>…</Tag></span>`（`:322`） | 同上；`head.children` 的序号不变（仍是每段一个承载节点） |
| 详情额度类型 | `<Tag className={kindSlot} data-dialog-kind-pill>` | `<span className={kindSlot} data-dialog-kind-pill><Tag tone=…>…</Tag></span>`（`instance-dialog.tsx:239`） | `.kindSlot`（`flex:none` + `margin-left:auto`）随钩子一起挪到承载节点，版式不变 |
| **详情损坏徽标（评审未列）** | `<Tag tone={TAG_TONE_OF_TIER.red} data-dialog-broken-badge>` | 同法包 `<span data-dialog-broken-badge>`（`instance-dialog.tsx:199`） | 替身收紧后这三条用例先红了才被发现：`instance-dialog` D3 ×2 + `recovery-three-face` C1 |
| 替身 `Tag` | `({tone, className, children, ...rest})` + `TagPropsStub` 的 `[key: \`data-${string}\`]` 索引签名 | 逐键解构、无 `...rest`、删索引签名；注释改注「真机签名只有这三位，其余属性不透传」 | `tests/stubs/ui-primitives.ts` |
| 用例取节点 | `[data-head-part="kind"]` 上读 `data-tone` | `[data-head-part="kind"] [data-tone]` / `[data-dialog-kind-pill] [data-tone]` | 两个 helper（`headBadgeToneOf` / `badgeToneOf`）各改一处，其余取 `data-head-part` 的用例不受影响（钩子在承载节点上） |

`src` 现有 4 处 `<Tag>`（card ×2、detail ×2），全部只带 `tone` + children，
`grep -n "<Tag\b" packages/dsh-cost-panel/src` 逐行核对无 `data-` 属性。

### 10.2 同类自查：替身里还有没有「比真机宽松」的地方

逐条对照安装态 `@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 的 `lib/index.js` 与
`lib/types/*.d.ts`（不是凭签名印象），本包替身 20 个渲染属性里只有 6 处有真实读者，
且全部比真机宽松：

| 替身属性 | 真机是否有 | 本包读者 | 处理 |
| --- | --- | --- | --- |
| `Tag` 的 `...rest` | **无**（`{tone, className, children}`） | 15 tests（R1） | 删 `...rest` + 索引签名，见 10.1 |
| `SettingsForm` 的 `data-host-form` | **无**（`div.form`，无 `data-*`） | `settings.spec.tsx` G2、G2b | 改判宿主页脚保存键：`queryByRole('button', {name:'保存'})` 为 null / 存在 |
| `SettingsValueField` 的 `data-settings-field-label` | **无**（`label[htmlFor]`） | `config-provider-card.spec.tsx` C8、`settings.spec.tsx` P1 | 改取 `label[for], [data-settings-field-label]`（后者是本包生产代码 `dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:329/346/358` 给自绘下拉 / 段控件打的标签，真机存在） |
| `SettingsValueField` 的 `data-host-field-badge` | **无**（`overridden` 分支渲染宿主 `Tag tone="neutral"`） | C8、P1 | 替身改成真机形态（`span` → 宿主 `Tag` + 原生 button），断言改取「字段行内零 `[data-tone]`」 |
| `Pill` 的 `data-active` | **无**（只落 CSS class） | 0 | 删（`active` 不再参与渲染，签名保留） |
| `Button` 的 `data-host-button` / `data-size` | **无**（只落 CSS class） | 0 | 删；`...rest` 保留（真机 `Button` 实现体确有 `...rest`，这一点不是宽松） |
| `SettingsValueField` / `SettingsSecretField` 余下 9 个 `data-host-*` / `data-field` | **无** | 0 | 删 |
| `SettingsForm` 的 `data-host-form-footer` | **无** | 0 | 删 |
| `SettingsSecretField` 的状态位 | 真机是宿主 `Tag`（`configured ? neutral : quiet`） | 0（按文本取） | 替身改成宿主 `Tag`，与真机同形 |
| `StateDot` 的 `data-state` / `aria-hidden` | **有** | 多处 | 保留（真机契约） |
| `DisclosureRow` 的 `data-open` / `data-disclosure-row` / `data-expandable` | **有**（`src/DisclosureRow.tsx`） | 多处 | 保留（真机契约） |
| `Switch` 的 `role=switch` / `aria-checked` / `aria-label` | **有** | 多处 | 保留（真机契约） |
| `Menu` / `Modal` / `useDismissOnOutsidePointer` | 逐键解构，无 `...rest` | — | 无 `...rest`；`Modal` 有意不实现的 Tab 焦点环 / 动画 / `shortcutModal` 作用域已在文件头注明，属「更窄」不属「更宽」 |

替身文件头新增「观察面纪律」一节，把这条写成显式规则（只渲染真机也渲染的属性；给逐键解构的
组件加 `...rest` 就是把真机不存在的观察面造出来）。`Button` 的 `variant` / `size` 现改为
`_variant` / `_size` 解构丢弃——否则它们会落进 `...rest` 被当成 DOM 属性。

### 10.3 新增「宿主 `Tag` 不透传属性」的自证断言（4 条，防下次复发）

| 断言 | 位置 | 钉的是什么 |
| --- | --- | --- |
| T1 `tone` 落 `data-tone`，`className` / children 照收 | `tests/host-primitives-surface.spec.tsx` | 替身与真机的**有**面 |
| T2 未声明属性不透传（`data-head-part` / `data-instance-kind` / `data-dialog-kind-pill` 全不落），且替身不自造 `data-host-tag` | 同上 | 替身与真机的**无**面——替身一旦加回 `...rest` 立即红 |
| C4d 实例卡首行：承载 `span` 在、`Tag` 在它里面；`[data-tone][data-head-part]` / `[data-tone][data-instance-kind]` 恒无 | `config-provider-card.spec.tsx` | 生产侧的落点纪律（钩子挂宿主组件即红） |
| M6 详情段：同上（`[data-tone][data-dialog-kind-pill]` / `[data-tone][data-dialog-broken-badge]` 恒无） | `instance-dialog.spec.tsx` | 同上 |

T2 与 C4d/M6 是互补的：T2 守替身形态，C4d/M6 守生产落点。只守一边都会漏——若替身放宽而
生产回退（旧写法），只有 C4d/M6 里的「Tag 不带钩子」逐条断言会红；若生产回退而替身保持真机形态，
取节点的用例直接取不到节点（见 10.4 变异 C）。

### 10.4 变异自证（本轮新做，`cp → 改 → 跑 → cp 回`，复原后 `md5 -q` 逐字相同）

| # | 变异 | 读数 | 结论 |
| --- | --- | --- | --- |
| A | 替身 `Tag` 加回 `...rest`（真机形态被破坏） | RC=1，**1 test 红**：T2（1994 passed） | 替身纪律有断言，不是注释 |
| B | 旧写法整体回归：钩子挂回宿主 `Tag` + 替身同时放宽 | RC=1，**3 tests 红**：T2、C4c、C4d | 「替身放宽」与「生产回退」同一提交出现时当场红 |
| C | 只回退生产（钩子挂回宿主 `Tag`，替身保持真机形态） | RC=1，**5 tests 红**：C1、C3、C4c、C4d、R5 | 这正是评审指出的形态：真机上取不到节点，用例转红 |
| D | 只回退详情损坏徽标（`data-dialog-broken-badge` 挂回宿主 `Tag`） | RC=1，**3 tests 红**：`instance-dialog` D3 ×2、`recovery-three-face` C1 | 评审漏列的第三处也被守住 |

**替身收紧后的 RED（实现未改时）**：RC=1，**4 files / 18 tests 红**——
`instance-dialog` 8（M5 四档 ×4、D1 ×2、D3 ×2）、`config-provider-card` 6（C1、C3、C4c、C8、C18、C25）、
`settings` 3（P1、R5、G2b）、`recovery-three-face` 1（C1）。与评审自做的「替身改回真机形态
→ 4 files / 15 tests 红」同向；多出的 3 条是 `data-host-form` / `data-settings-field-label` 的读者。
复原核对：`instance-dialog.tsx` `c2058a4d…`、`config-provider-card.tsx` `4f9f0c03…`、
`tests/stubs/ui-primitives.ts` `d10a7551…`，四处变异复原后 `md5 -q` 与变异前逐字相同。

### 10.5 整改后读数（全部落在正文，不引用 `logs/`）

| 项 | 命令 | 读数 |
| --- | --- | --- |
| 单包测试 | `pnpm -C packages/dsh-cost-panel test` | RC=0，**79 files / 1995 tests 全绿**（基线 78/1991；新增 T1、T2、C4d、M6 四条，用例数净增 4、无删减） |
| 类型检查 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0（`tsc --noEmit`） |
| 格式 | `pnpm exec oxfmt --check packages/dsh-cost-panel` | RC=0，171 files |
| lint | `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel` | RC=0，160 files，0 warnings / 0 errors |
| 占位标记 | `src` + `tests` 全包 | `.only(`=0、`.skip(`=0、`it.todo`=0、`TODO`=0、`FIXME`=0、`HACK`=0、`MUTANT`=0 |
| 边界 | `git status` | 只动 `packages/dsh-cost-panel/**` 与本回执；未提交 |

### 10.6 未处理 / 仍待裁定

- 评审 Suggestion（R2 详情无可见关闭钮、R3 `.sheet` 卡片皮顺序依赖、R4 新增弹窗壳变化、
  R6 M3 重复断言、R7 M1 portal 断言判别力、R8 `readoutTierOf` 落点、R9 第三处自绘弹窗）
  本轮未动：均为非阻断项，按「只整改阻断项、不回退已认可四面」的指令处理；R5 已随本文件
  EVIDENCE 段修正（不再引用 `logs/`）。
- `dsh-open-design-mcp/tests/stubs/ui-primitives.ts` 的 `Tag` 替身已核为真机形态（无 `...rest`），
  2.7 若往宿主 `Tag` 挂过 `data-*`，按评审 R1 第 5 条在特性级校验时复核；本票不越界改它。

```text
STATUS: READY_FOR_REVIEW
TASK: 2.3 成本面板实例弹窗改宿主弹窗
REVIEW: 第一轮 REJECTED（R1 阻断）→ 本轮已整改；R2–R9 为 Suggestion，未动（R5 已修 EVIDENCE）
REQUIREMENTS_CHECKED: 10.2, 10.6
FILES_CHANGED:
  - packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx（两枚 Tag 各包 span 承载钩子）
  - packages/dsh-cost-panel/src/client/components/panels/instance-dialog.tsx（额度类型 + 损坏徽标两处同法；kindSlot 随钩子挪到承载节点）
  - packages/dsh-cost-panel/src/client/components/panels/instance-dialog.module.css（kindSlot 注释说明落在承载节点上）
  - packages/dsh-cost-panel/tests/stubs/ui-primitives.ts（Tag 回真机形态；删 6 处有读者的替身专属面 + 9 处无读者的；SettingsValueField/SecretField 的徽章改宿主 Tag；文件头加「观察面纪律」）
  - packages/dsh-cost-panel/tests/host-primitives-surface.spec.tsx（新：T1/T2 替身属性面自证）
  - packages/dsh-cost-panel/tests/client/components/settings/config-provider-card.spec.tsx（C4d 新增；C8 标签/徽章改真机面；helper 取 Tag 内的 data-tone）
  - packages/dsh-cost-panel/tests/client/components/panels/instance-dialog.spec.tsx（M6 新增；badgeToneOf 改取承载节点内 data-tone）
  - packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx（P1 标签/徽章改真机面；G2/G2b 改判宿主保存键）
  - task-back/impl-2.3.md（§10 整改 + EVIDENCE 修正）
RED_PHASE_OUTPUT: 替身收紧后、实现未改 = 4 files / 18 tests 红（M5 四档 ×4、D1 ×2、D3 ×2、C1/C3/C4c/C8/C18/C25、P1/R5/G2b、recovery C1）
TESTS_RUN:
  - pnpm -C packages/dsh-cost-panel test → RC=0，79 files / 1995 tests 全绿（基线 78/1991，净增 4 条，无删减）
  - pnpm -C packages/dsh-cost-panel typecheck → RC=0
  - pnpm exec oxfmt --check packages/dsh-cost-panel → RC=0（171 files）
  - pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel → RC=0（160 files，0 warnings / 0 errors）
  - 变异 A/B/C/D：1 / 3 / 5 / 3 红，复原后 md5 逐字相同
CONCERNS:
  - 宿主 Tag 是逐键解构且无 ...rest：任何 data-* 只有挂在包内节点上才在真机可见；本票 4 处 <Tag> 均只带 tone + children
  - 评审 R1 列的 3 处之外还有第 4 处（instance-dialog 损坏徽标 data-dialog-broken-badge），已同法整改
  - 替身里余下无读者的标识属性已删；此后「按替身私有属性取节点」的写法会直接取不到节点
  - .sheet 卡片皮仍整块声明（评审 R3 未处置），压宿主 .dialog 的顺序依赖待目视
  - 详情弹窗仍无可点关闭钮（评审 R2 未处置）；可用出口 = Esc / 遮罩，生产唯一调用点恒传 onClose
NOT_COMMITTED: true
```
