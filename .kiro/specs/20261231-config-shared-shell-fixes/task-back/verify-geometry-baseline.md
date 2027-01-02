# 改动前几何基线量测（任务 2）

> 特性：20261231-config-shared-shell-fixes ／ 量测时间：2026-12-31 20:09–20:17 +08:00
> 本文件即任务 6.2 的「改动前」比对对象，同时供任务 6.1 并列读数。读数全部为实测值，不引用登记档旧值作为结论。

## 1 结论

| 位点 | 上侧读数 A | 下侧读数 B |
| --- | --- | --- |
| 声音提醒 ·「音量」行（SC-3 主位点） | **18.00px** | **17.25px** |

- 「音量」行两侧不等距：按两侧留白口径（定义见 §9），上侧 **18.00**（= 6px 空提示位 flex gap + 12px 行底内衬）、下侧 **12.00**（= B 减去实测线宽与 4.25px 标签行高 leading；本次实例实测线宽 1.00px，见 §4），差值 6.00px 全部来自空提示位占用的 flex gap。
- 其余七页抽测行（改动前基线，任务 6.2 逐项比对）：

| 页（插件页侧栏名） | 抽测行 | 提示位高 | A | B |
| --- | --- | --- | --- | --- |
| 成本面板 | 刷新频率 | 18.00 | 36.00 | n/a |
| Figma MCP | 启用 | 18.00 | 36.00 | n/a |
| Git工作树 | worktree 徽章 | 18.00 | 36.00 | 17.25 |
| Open Design MCP | 启用 | 18.00 | 36.00 | n/a |
| 在编辑器中打开 | 会话菜单打开入口 | 36.00 | 54.00 | 17.25 |
| 提示词库 | 「提示词」按钮 | 18.00 | 36.00 | 17.25 |
| 界面增强 | 启用侧栏样式修正 | 18.00 | 52.00 | n/a |

## 2 实例与环境

- **隔离实例**：`DSH_HOME=/tmp/dsh-geom-baseline`，profile 名 `geom`（`dsh --profile geom --from-default-profile web --dump-config` 初始化），监听 `127.0.0.1:3083`；起实例前 `lsof -nP -iTCP:3083 -sTCP:LISTEN` 为空（未干扰并行会话实例，本机在用端口仅 3030 / 3081 系以外无冲突）。
- **版本**：`dsh 0.4.0-rc.2`；浏览器 Chrome `159.0.8154.113`（两套独立实例交叉验证：会话内 Chrome DevTools 与独立 headless Chrome）。
- **构建**：worktree 内 `pnpm install --frozen-lockfile && pnpm -r build`，RC=0；实例加载本轮源码产物（八包 `lib/` 为本轮构建）。
- **profile 装载**（复现要点）：把 8 个 `@heavenzhen999/dsh-*` 包名写入 profile `package.json` 的 `dsh.profile.bundles`，并在 `profiles/geom/node_modules/@heavenzhen999/` 下软链到 `packages/<dir>`；**还必须在同一 `package.json` 的 `dependencies` 写入同名 `link:` 项**——只写 `bundles` 时 `--dump-config` 里八条目齐全，但插件页侧栏不列出八包（本轮踩到并回证）。
- **浏览器口径**：视口 1512×900 CSS px、DPR 2、页面缩放 100%；深色主题（系统偏好深色，`color-scheme: dark`，正文底 `rgb(21,21,23)`）；配置卡内容宽 600px，横向无溢出。
- **采集方式**：`getBoundingClientRect()` + `getComputedStyle()` 的 DOM 读数（非目测）；取数脚本见 §6。

## 3 量测位置与公式（6.1 / 6.2 复现口径）

八页统一用同一组位点：

1. **行**：`[data-settings-field-row]`，以行内 `[data-settings-field-label]` 的文本定位（§1 表与 §5 表已列出各行原文）。
2. **控件**：该行 `[data-settings-field-shell]` 内首个 `input | select | textarea | button`；滑块取 `input[data-settings-slider]`，开关取 `button`，下拉取 `select`。
3. **分隔线**：该行之后、距行底 ≤ 80px 内最近的一条 `border-top-width > 0` 横向分隔线元素，取其 border-box 顶边（不是内边）。
4. **下一行标签盒顶**：该分隔线之下第一个 `[data-settings-field-label]` 的 border-box 顶边。

读数定义：

- **A（上侧）** = 分隔线顶边 − 控件 border-box 底边
- **B（下侧）** = 该分隔线下第一个字段标签 border-box 顶边 − 分隔线顶边；该页分隔线之下无字段行时记 `n/a`

公式关系（本轮逐页实测成立）：有提示文案时 `A = 6（壳 flex gap）+ 提示位高 + 12（行底内衬）`；无文案但空提示位仍在时 `A = 6 + 0 + 12 = 18`。

## 4 声音提醒页（SC-3 主位点）逐项分解

- 行：「音量」，控件 `input[data-settings-slider]`，盒 top 489.98 / bottom 513.98（高 24）。
- 壳 `[data-settings-field-shell="slider"]`：`gap: 6px`、`padding: 12px 0`；空提示位 `p[data-settings-field-hint]` **高 0**（`line-height: 18px`，文本为空串 `""`）。
- 行底 = 531.98；分隔线 = 「完成」事件组容器 `div.KhFzGG_eventGroup` 的 `border-top`。该线由 `packages/dsh-session-notification/src/client/components/settings/settings-card.module.css:16` 的 `.rows > * + * { border-top: 0.5px solid var(--dsw-alias-border-l2) }` 给出，**源码声明 0.5px**；本次实例上 `getComputedStyle(...).borderTopWidth` 返回 **1px**，布局也按 1.00px 占位（线外沿顶 531.98 → 下一行 `rowHead` 顶 532.98）。其 border-box 顶边 531.98（与行底齐平）。
- 下一行标签「完成」盒顶 549.23：其 `rowHead` 顶 532.98 + `padding-top: 12px` = 544.98，标签 `line-height: 19.5px` 与 13px 字号带来 4.25px leading。

| 读数 | 实测 | 分解 |
| --- | --- | --- |
| A | 18.00 | 6 gap + 0 空提示位 + 12 行底内衬 |
| B | 17.25 | 1.00 实测线宽 + 12 下一行内衬 + 4.25 标签 leading |

两侧留白口径（SC-3 的 12 / 12 指这一对；该取值来自既有稿面 `20261219-config-page-panel-refine` 的 SC-3 与 `docs/todo/20261228-配置页面板收口遗留项.md` 2.1 的登记）：上侧 18.00 / 下侧 12.00，不等距，差 6.00px。

## 5 其余七页抽测明细

| 页 | 抽测行（标签原文） | 控件 | 提示位高 | 分隔线元素（实测） | A | B | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 成本面板 | 刷新频率 | `select` | 18.00 | `div._8dpq9W_row` 的 `border-top`（实测元素，非字段行） | 36.00 | n/a | 线下方无字段行 |
| Figma MCP | 启用 | `button`（开关） | 18.00 | `section.KhFzGG_divider` 的 `border-top` | 36.00 | n/a | 线下方无字段行 |
| Git工作树 | worktree 徽章 | `button`（开关） | 18.00 | 下一字段行（`div[data-settings-field-row]`）的 `border-top` | 36.00 | 17.25 | 后续行为「「⋯」菜单分叉入口」 |
| Open Design MCP | 启用 | `button`（开关） | 18.00 | `section.KhFzGG_section` 的 `border-top` | 36.00 | n/a | 线下方无字段行 |
| 在编辑器中打开 | 会话菜单打开入口 | `button`（开关） | 36.00 | 下一字段行的 `border-top` | 54.00 | 17.25 | 提示位两行；后续行为「工作区菜单打开入口」 |
| 提示词库 | 「提示词」按钮 | `button`（开关） | 18.00 | 下一字段行的 `border-top` | 36.00 | 17.25 | 后续行为「剪藏入口」 |
| 界面增强 | 启用侧栏样式修正 | `button`（开关） | 18.00 | `button.X0Fo2q_save`（「保存」按钮上边框，**非字段行分隔线**） | 52.00 | n/a | A 比「6 + 提示位 + 12」多 16.00px，差额落在「保存」按钮上边框之上（本轮未逐项归因）；**只作同锚点自比**，不得与其它页横向比较；线下方无字段行 |

## 6 截图与取数脚本

截图目录：`tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/`（仓内相对路径；`.kiro/specs/**` 的布局允许集不含 PNG 目录，故按仓规「中间成果落会话工作区根 `tmp/<feature>/`」存放，被根 `.gitignore` 的 `/tmp/` 覆盖、不入库）。每张只含配置卡 `[data-plugin-config]` 的裁剪，不含带本机路径的「代码来源」栏；逻辑尺寸 × DPR 2 输出：

| 文件 | 逻辑尺寸 |
| --- | --- |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/session-notification.png` | 584×1023 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/cost-panel.png` | 584×530 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/figma-mcp.png` | 584×280 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/git-worktree.png` | 584×668 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/open-design-mcp.png` | 584×280 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/open-in-editor.png` | 584×840 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/prompt-hub.png` | 584×431 |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/ui-plus.png` | 584×214 |

取数脚本（浏览器控制台或 CDP `Runtime.evaluate` 直接运行；对当前打开的插件配置页生效）：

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
  })
}
```

## 7 稳定性复核

- **视口高度无关性**：同一实例在 1512×900 与 1512×1600 两种视口下，§1/§5 选定的 8 个抽测行 A/B 读数逐项完全一致（差异 0）；两套独立浏览器实例（会话内 Chrome 与独立 headless Chrome）读数也一致。
- **不列为抽测点的行**：带尾随动作行的事件行（声音提醒「完成 / 提问 / 授权」）的「最近分隔线」会随视口高度选中不同元素（实测 A 在两种视口下不同），故不选作抽测点。
- 结论：§1/§5 的读数可作 6.2 前后严格比对的基线。

## 8 与登记档既有读数（18.0px / 16.75px）的关系

- **A 与旧档一致**：本轮 18.00，与 `docs/todo/20261228-配置页面板收口遗留项.md` 2.1 记录的 18.0px 相同，分解同为「6 gap + 0 空提示位 + 12 内衬」。
- **B 相差 0.5px，差值与线宽差相等**：代入同一公式 `B = 实测线宽 + 12 下侧内衬 + 4.25 标签 leading`——本轮 1.00 + 12 + 4.25 = 17.25，旧档 0.5 + 12 + 4.25 = 16.75，两者下侧内衬同为 12.00。
- **线宽取值需显式交代**：源码声明是 0.5px（`settings-card.module.css:16`），本轮实例的 `getComputedStyle().borderTopWidth` 与布局占位均为 1.00px。**该取整的成因未验证**（现有假设是浏览器按设备像素对齐把 0.5px 折成 1px，本轮未在同一实例上复核 DPR 与线宽的对应关系），故 B 的绝对值含实例相关的取整量；跨实例比对 B 前须先核对各自的实测 `borderTopWidth`。两侧留白是否等距的判据不依赖该取整（见 §9）。
- 按任务口径以本轮实测为准，旧值仅作参照。

## 9 6.1 / 6.2 判读口径

- **6.1**：按 §3 同一位点重测「音量」行 A、B，只用下面一套口径判定——
  - 上侧留白 **U = A**（控件底 → 分隔线外沿顶），改动前 18.00；
  - 下侧留白 **L = B − 实测线宽 − 4.25（标签行高 leading）**，改动前 12.00；
  - 改动前 U / L = 18.00 / 12.00，差 6.00 = 空提示位占位；落地后应读到 U = 12.00、L = 12.00，即两侧留白 12 / 12。
  - B 的绝对值随实例线宽取整浮动（0.5px 档为 16.75），因此判据取 L = 12.00，不把 B 的绝对值当判据。
- **6.2**：对 §5 七行用同一锚点重测，A 逐项等于上表即「无可见位移」；B 亦应相等，但若两侧实例的实测线宽取整不同（0.5px / 1px），B 允许相差 0.5px，此时先核对各自的 `borderTopWidth` 再判。B 为 `n/a` 的页只比 A。

## 10 复现步骤

```bash
# 1) 构建（worktree 内）
pnpm install --frozen-lockfile && pnpm -r build

# 2) 隔离 profile（勿动 ~/.dsh 与 ~/.dsh-plugins-workspace）
DSH_HOME=/tmp/dsh-geom-baseline dsh --profile geom --from-default-profile web --dump-config
# 再向 profile package.json 写入 dsh.profile.bundles 的 8 个 @heavenzhen999/dsh-* 与同名 dependencies: "link:<worktree>/packages/<dir>"，
# 并把 profiles/geom/node_modules/@heavenzhen999/<pkg> 软链到 <worktree>/packages/<dir>

# 3) 起实例（端口先自检）
lsof -nP -iTCP:3083 -sTCP:LISTEN
DSH_HOME=/tmp/dsh-geom-baseline dsh --profile geom --port 3083 --no-open

# 4) 打开启动日志给出的 token URL → 插件 → 侧栏插件名 → §6 脚本取数
```

## 11 限制

- 截图落在 `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/`：`.kiro/specs/**` 不允许放 PNG 目录（`R-REPO-LAYOUT`），改放 `tmp/<feature>/` 后由根 `.gitignore` 的 `/tmp/` 覆盖，不入库亦不被 `git status` 视为待提交改动。
- 量测在深色主题下完成。几何不含颜色，浅色主题不改变 A/B，但为可复现，6.1 / 6.2 建议沿用深色主题与同视口。
- 「界面增强」页的抽测分隔线是「保存」按钮上边框（非字段行分隔线），A 比「6 + 提示位 + 12」多 16.00px（差额落在按钮上边框之上，未逐项归因）；该页读数只作同锚点自比，不与其它页横向比较。
