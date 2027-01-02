# 其余七页改动后几何回归抽测（任务 6.2）

> 特性：20261231-config-shared-shell-fixes ／ 量测时间：2026-12-31 21:37–21:52 +08:00
> 本文件是任务 6.2 的改动后读数，与 `task-back/verify-geometry-baseline.md`（任务 2，改动前）的同位点读数逐项比对；锚点、公式与判读口径完全沿用该文件 §3、§9。SC-3 主位点（声音提醒页「音量」行）属任务 6.1，见 `task-back/verify-geometry.md`。

## 1 结论

七页抽测行的改动后读数与基线逐项一致，**A 的差异全部为 0.00，B 的差异也全部为 0.00，无可见位移**，满足需求 1.5「有文案字段行的改动前后读数逐项一致」。

| 页（插件页侧栏名） | 抽测行 | 提示位高（前 → 后） | A 改动前 | A 改动后 | ΔA | B 改动前 | B 改动后 | ΔB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 成本面板 | 刷新频率 | 18.00 → 18.00 | 36.00 | **36.00** | 0.00 | n/a | n/a | — |
| Figma MCP | 启用 | 18.00 → 18.00 | 36.00 | **36.00** | 0.00 | n/a | n/a | — |
| Git工作树 | worktree 徽章 | 18.00 → 18.00 | 36.00 | **36.00** | 0.00 | 17.25 | **17.25** | 0.00 |
| Open Design MCP | 启用 | 18.00 → 18.00 | 36.00 | **36.00** | 0.00 | n/a | n/a | — |
| 在编辑器中打开 | 会话菜单打开入口 | 36.00 → 36.00 | 54.00 | **54.00** | 0.00 | 17.25 | **17.25** | 0.00 |
| 提示词库 | 「提示词」按钮 | 18.00 → 18.00 | 36.00 | **36.00** | 0.00 | 17.25 | **17.25** | 0.00 |
| 界面增强 | 启用侧栏样式修正 | 18.00 → 18.00 | 52.00 | **52.00** | 0.00 | n/a | n/a | — |

**差异为零的明确记录**：

- A：7 行逐项相等，最大差 0.00px（不是四舍五入后的 0，原始读数为同一数值字符串，如成本面板两轮同为 36）。
- B：3 个有下侧读数的页（Git工作树 / 在编辑器中打开 / 提示词库）逐项相等，同为 17.25px；两轮实测 `borderTopWidth` 同为 1.00px，故基线 §9 给 B 的「允许 0.5px 浮动」容差**没有被用到**，本轮是严格相等。
- 提示位高：7 行改动前后同为 18.00 / 36.00，且 7 行**都仍有提示位节点**（`hintPresent: true`）——任务 3.1 的改动只在提示文案为空串时不建提示位节点，本七页抽测行均带文案，故零位移。
- 分解仍逐页成立：`A = 6（壳 row-gap）+ 提示位高 + 12（行底内衬）`——18 → 36、36 → 54；界面增强页 52 = 36 + 16（差额落在「保存」按钮上边框之上，同基线 §5 备注）。有 B 的三页按基线 §9 口径算下侧留白 `L = B − 1.00 − 4.25 = 12.00`，与改动前同为 12.00。

## 2 实例与环境

- **隔离实例**：`DSH_HOME=/tmp/dsh-geom-62`（`/tmp` 下临时目录，量测后已删除），profile 名 `geom`（`dsh --profile geom --from-default-profile web --dump-config` 初始化），监听 `127.0.0.1:3083`；起实例前 `lsof -nP -iTCP:3083 -sTCP:LISTEN` 为空（端口未被占用，故未改用 3083 系其它端口）。`~/.dsh`、`~/.dsh-plugins-workspace` 与其它会话实例全程未触碰。
- **版本**：`dsh 0.4.0-rc.2`（与基线同版本）；浏览器会话内 Chrome `159.0.0.0`（headless）。
- **构建**：worktree 内 `pnpm -r build`，RC=0；实例加载的是本轮源码构建出的 `lib/` 产物，其中已含任务 3.1 的改动（`settings-field-row.tsx` 在提示文案为空串时不创建提示位节点）。
- **profile 装载**（与基线 §2 同形）：profile `package.json` 的 `dsh.profile.bundles` 写入 8 个 `@heavenzhen999/dsh-*`，`dependencies` 写同名 `link:<worktree>/packages/<dir>`，并将 `profiles/geom/node_modules/@heavenzhen999/<pkg>` 软链到对应包目录。
- **浏览器口径**：视口 1512×900 与 1512×1600 CSS px、DPR 2、页面缩放 100%；深色主题（`color-scheme: dark`，body 底实测 `rgb(21, 21, 23)`）；配置卡宽 600px，横向无溢出。
- **采集方式**：`getBoundingClientRect()` + `getComputedStyle()` 的 DOM 读数（非目测）；脚本见 §3。

## 3 量测位置与公式（沿用基线 §3 / §9）

锚点与基线逐项一致，保证前后读数可并列：

1. **行**：`[data-settings-field-row]`，以行内 `[data-settings-field-label]` 的文本定位（各行原文见 §1 与 §4 表）。
2. **控件**：该行 `[data-settings-field-shell]` 内首个 `input | select | textarea | button`。
3. **分隔线**：该行之后、距行底 ≤ 80px 内最近的一条 `border-top-width > 0` 横向分隔线元素，取其 border-box 顶边。
4. **下一行标签盒顶**：该分隔线之下第一个 `[data-settings-field-label]` 的 border-box 顶边；该页分隔线之下无字段行时记 `n/a`。

读数定义：**A** = 分隔线顶边 − 控件 border-box 底边；**B** = 下一行标签 border-box 顶边 − 分隔线顶边；**L** = B − 实测线宽 − 4.25（4.25 = 13px 字号配 19.5px 行高的标签 leading）。

取数脚本（浏览器控制台或 CDP `Runtime.evaluate` 直接运行；对已打开的该插件配置页生效，逐行输出 A / B / 提示位高）：

```js
const r2 = (n) => Math.round(n * 100) / 100
const rows = [...document.querySelectorAll('[data-settings-field-row]')]
for (const row of rows) {
  const label = row.querySelector('[data-settings-field-label]')
  const hint = row.querySelector('[data-settings-field-hint]')
  const shell = row.querySelector('[data-settings-field-shell]')
  const ctrl = shell && shell.querySelector('input,select,textarea,button')
  const rb = row.getBoundingClientRect()
  let div = null
  for (const el of document.querySelectorAll('*')) {
    const t = el.getBoundingClientRect().top
    if (parseFloat(getComputedStyle(el).borderTopWidth) > 0 && t >= rb.bottom - 0.6 && t <= rb.bottom + 80) {
      if (!div || t < div.t) div = { t, el }
    }
  }
  let nl = null
  if (div) for (const el of document.querySelectorAll('[data-settings-field-label]')) {
    const t = el.getBoundingClientRect().top
    if (t >= div.t && (!nl || t < nl.t)) nl = { t, el }
  }
  console.log(label.textContent.trim(), {
    hintH: hint ? r2(hint.getBoundingClientRect().height) : null,
    A: div && ctrl ? r2(div.t - ctrl.getBoundingClientRect().bottom) : null,
    B: div && nl ? r2(nl.t - div.t) : null,
    lineW: div ? getComputedStyle(div.el).borderTopWidth : null,
  })
}
```

## 4 逐页明细（本轮实测）

| 页 | 控件（实测） | 控件底 | 行底 | 分隔线元素（实测） | 线宽 | 分隔线顶 | 下一行标签（盒顶） | 提示位高 | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 成本面板 | `select` | 547.78 | 583.78 | `div._8dpq9W_row` 的 `border-top`（实测元素，非字段行） | 1.00 | 583.78 | 无（n/a） | 18.00 | 36.00 | n/a |
| Figma MCP | `button`（开关） | 524.48 | 560.48 | `section.KhFzGG_divider` 的 `border-top` | 1.00 | 560.48 | 无（n/a） | 18.00 | 36.00 | n/a |
| Git工作树 | `button`（开关） | 548.28 | 584.28 | 下一字段行的 `border-top` | 1.00 | 584.28 | 「⋯」菜单分叉入口（601.53） | 18.00 | 36.00 | 17.25 |
| Open Design MCP | `button`（开关） | 524.48 | 560.48 | `section.KhFzGG_section` 的 `border-top` | 1.00 | 560.48 | 无（n/a） | 18.00 | 36.00 | n/a |
| 在编辑器中打开 | `button`（开关） | 548.28 | 602.28 | 下一字段行的 `border-top` | 1.00 | 602.28 | 工作区菜单打开入口（619.53） | 36.00 | 54.00 | 17.25 |
| 提示词库 | `button`（开关） | 524.48 | 560.48 | 下一字段行的 `border-top` | 1.00 | 560.48 | 剪藏入口（560.48 + 17.25 = 577.73） | 18.00 | 36.00 | 17.25 |
| 界面增强 | `button`（开关） | 524.48 | 560.48 | `button.X0Fo2q_save`（「保存」按钮上边框，**非字段行分隔线**） | 1.00 | 576.48 | 无（n/a） | 18.00 | 52.00 | n/a |

- 分隔线元素与基线 §5 逐页同名同源（类名一致），线宽两轮同为 1.00px，故 B 可直接比对。
- 界面增强页的 52.00 与基线一致：`A = 6 + 18 + 12 + 16`，那 16.00px 落在「保存」按钮上边框之上（基线未逐项归因，本轮同样只作同锚点自比，不与其它页横向比较）。

## 5 稳定性与交叉复核

两种视口 × 两轮取数的八种组合逐项一致，差异 0：

| 轮次 | 视口（CSS px） | 浮层状态 | 7 页 A / B |
| --- | --- | --- | --- |
| 第 1 轮 | 1512×900 | 页面启动浮层存在（`fixed` 覆盖层） | 36/36/36/36/54/36/52；B = n/a、n/a、17.25、n/a、17.25、17.25、n/a |
| 第 2 轮 | 1512×1600 | 同上 | 逐项与第 1 轮完全相同 |
| 第 3 轮（定稿读数） | 1512×1600 | 浮层已全部关闭（页面内 z-index ≥ 1000 的覆盖层计数为 0） | 逐项与第 1、2 轮完全相同 |

- 页面启动期有两个 `fixed` 覆盖层：「预览版说明」模态（含「继续」按钮）与「开始使用」引导卡（含「关闭」按钮）。它们不进入布局流，故第 1、2 轮读数不受影响；截图前已分别点「继续」「关闭」移除，第 3 轮即为 0 浮层状态下的复测，读数与带浮层时逐项相同，反证浮层不改几何。
- 定稿读数（第 3 轮）与第 3 节脚本同源，原始返回值见 `task-back/impl-6.2.log`。

## 6 截图

目录 `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-7pages/`（仓内相对路径；`.kiro/specs/**` 不允许放 PNG 目录，按仓规「中间成果落会话工作区根 `tmp/<feature>/`」，被根 `.gitignore` 的 `/tmp/` 覆盖、不入库）。每张只含配置卡 `[data-plugin-config]` 的裁剪（裁剪框 = 卡片 border-box 600 CSS px 宽），不含带本机路径的「代码来源」栏，按 DPR 2 输出：

| 文件 | 逻辑尺寸（CSS px） | 像素 |
| --- | --- | --- |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-7pages/cost-panel.png` | 600×538 | 1200×1076 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-7pages/figma-mcp.png` | 600×288 | 1200×576 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-7pages/git-worktree.png` | 600×676 | 1200×1352 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-7pages/open-design-mcp.png` | 600×288 | 1200×576 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-7pages/open-in-editor.png` | 600×848 | 1200×1696 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-7pages/prompt-hub.png` | 600×439 | 1200×878 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-7pages/ui-plus.png` | 600×222 | 1200×444 |

截图取自与 §1 读数同一构建、同一隔离实例、同一视口（1512×1600，页面整体可见，避免长卡片被视口截断），浮层清除后的状态。

## 7 限制与判读口径

- 本轮只覆盖其余七页各一处抽测行；声音提醒页「音量」行的 SC-3 主位点见任务 6.1（`task-back/verify-geometry.md`）。
- 「界面增强」页的抽测分隔线是「保存」按钮上边框（非字段行分隔线），A 比「6 + 提示位 + 12」多 16.00px（差额落在按钮上边框之上，未逐项归因）；该页读数只作同锚点自比，不与其它页横向比较（同基线 §11）。
- 截图裁剪框取卡片 border-box（600px 宽），基线截图取内容宽 584px；裁剪框宽度不同，不影响 A / B 读数。
- 浏览器只用一套实例（两视口交替），未像基线那样用两套独立浏览器交叉；改以「两视口 × 两浮层状态」共三轮复测替代，读数逐项一致。
- 量测在深色主题下完成；几何不含颜色，浅色主题不改变 A / B（同基线 §11）。
