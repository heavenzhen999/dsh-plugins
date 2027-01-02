# 改动后几何实测（任务 6.1）

> 特性：20261231-config-shared-shell-fixes ／ 量测时间：2026-12-31 21:22–21:26 +08:00
> 本文件是任务 6.1 的改动后读数，与 `task-back/verify-geometry-baseline.md`（任务 2，改动前）并列阅读；锚点、公式与判读口径完全沿用该文件 §3、§9。

## 1 结论

| 位点 | 读数 | 改动前（基线 §1 / §4） | 改动后（本轮实测） | 差 |
| --- | --- | --- | --- | --- |
| 声音提醒 ·「音量」行（SC-3 主位点） | 上侧 A（控件底 → 分隔线外沿顶） | 18.00px | **12.00px** | −6.00px |
| 同一分隔线 | 下侧 B（分隔线外沿顶 → 下一行标签盒顶） | 17.25px | **17.25px** | 0.00px |

按基线 §9 的判读口径（U = A；L = B − 实测线宽 − 4.25）：

| 分项 | 改动前 | 改动后 |
| --- | --- | --- |
| U（上侧留白） | 18.00 | **12.00** |
| 实测线宽（`borderTopWidth`） | 1.00 | 1.00 |
| L（下侧留白）= B − 线宽 − 4.25 | 12.00 | **12.00** |

**结论：U = L = 12.00px，两侧留白等距，满足需求 1.4 与 `20261219-config-page-panel-refine` 的 UI 契约 SC-3（两侧 12 / 12）。** 改动前 U / L = 18.00 / 12.00 的 6.00px 差额，正是被去掉的空提示位占用的壳 flex gap。

## 2 实例与环境

- **隔离实例**：`DSH_HOME=/tmp/dsh-geom-after`（临时目录，量测后已清理），profile 名 `geom`（`dsh --profile geom --from-default-profile web --dump-config` 初始化），监听 `127.0.0.1:3083`；起实例前 `lsof -nP -iTCP:3083 -sTCP:LISTEN` 为空，`~/.dsh`、`~/.dsh-plugins-workspace` 与其它会话实例全程未触碰。
- **版本**：`dsh 0.4.0-rc.2`（与基线同版本）；浏览器两套独立 headless Chrome `159.0.0.0`。
- **构建**：worktree 内 `pnpm -r build`，RC=0；实例加载的是本轮源码构建出的 `lib/` 产物，其中已含任务 3.1 的改动（`settings-field-row.tsx` 在提示文案为空串时不创建提示位节点）。
- **profile 装载**（与基线 §2 同形）：profile `package.json` 的 `dsh.profile.bundles` 写入 8 个 `@heavenzhen999/dsh-*`，`dependencies` 写同名 `link:<worktree>/packages/<dir>`，并将 `profiles/geom/node_modules/@heavenzhen999/<pkg>` 软链到对应包目录。
- **浏览器口径**：视口 1512×900 与 1512×1600 CSS px、DPR 2、页面缩放 100%；深色主题（`color-scheme: dark`，body 底实测 `rgb(21, 21, 23)`）；配置卡宽 600px。
- **采集方式**：`getBoundingClientRect()` + `getComputedStyle()` 的 DOM 读数（非目测）；脚本见 §3。

## 3 量测位置与公式（沿用基线 §3 / §9）

锚点与基线逐项一致，保证前后读数可并列：

1. **行**：`[data-settings-field-row]`，按行内 `[data-settings-field-label]` 文本 `音量` 定位。
2. **控件**：该行 `[data-settings-field-shell]` 内首个 `input | select | textarea | button`；本行实测为 `input[data-settings-slider]`。
3. **分隔线**：该行之后、距行底 ≤ 80px 内最近的一条 `border-top-width > 0` 横向分隔线元素，取其 border-box 顶边。
4. **下一行标签盒顶**：该分隔线之下第一个 `[data-settings-field-label]` 的 border-box 顶边（本轮为「完成」）。

读数定义：**A** = 分隔线顶边 − 控件 border-box 底边；**B** = 下一行标签 border-box 顶边 − 分隔线顶边。
判读：**U = A**；**L = B − 实测线宽 − 4.25**（4.25 = 13px 字号配 19.5px 行高的标签 leading）。

取数脚本（浏览器控制台或 CDP `Runtime.evaluate` 直接运行；对已打开的该插件配置页生效）：

```js
const r2 = (n) => Math.round(n * 100) / 100
const row = [...document.querySelectorAll('[data-settings-field-row]')].find((r) => {
  const l = r.querySelector('[data-settings-field-label]'); return l && l.textContent.trim() === '音量'
})
const hint = row.querySelector('[data-settings-field-hint]')
const shell = row.querySelector('[data-settings-field-shell]')
const ctrl = shell.querySelector('input,select,textarea,button')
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
console.log({
  hintNodePresent: !!hint,
  hintHeight: hint ? r2(hint.getBoundingClientRect().height) : null,
  ctrlBottom: r2(ctrl.getBoundingClientRect().bottom),
  dividerTop: r2(div.t),
  dividerBorderTopWidth: getComputedStyle(div.el).borderTopWidth,
  nextLabelTop: nl ? r2(nl.t) : null,
  A: r2(div.t - ctrl.getBoundingClientRect().bottom),
  B: nl ? r2(nl.t - div.t) : null,
})
```

## 4 逐步分解（本轮实测）

| 项 | 实测 | 与改动前的关系 |
| --- | --- | --- |
| 行 `[data-settings-field-row]`（「音量」） | top 452.48 / bottom 525.98 | 行底由 531.98 上移 6.00（去掉了空提示位占用的 gap） |
| 控件 `input[data-settings-slider]` | top 489.98 / bottom 513.98（高 24） | 与基线 §4 完全一致 → 「音量」行及以上内容零位移 |
| 壳 `[data-settings-field-shell="slider"]` | `row-gap: 6px`、`padding: 12px 0` | 与基线一致；壳内**无** `p[data-settings-field-hint]` 节点（基线时期该节点存在、高 0.00） |
| 分隔线 `div.KhFzGG_eventGroup`（「完成」事件组容器） | border-box 顶边 525.98；`borderTopWidth` 1px | 与行底齐平；线宽与基线同为 1.00px |
| 下一行标签「完成」盒顶 | 543.23 | = 525.98 + 1.00 线宽 + 12.00 `rowHead` padding-top + 4.25 标签 leading |
| **A** | 525.98 − 513.98 = **12.00** | 基线 18.00 = 6 gap + 0 空提示位 + 12 行底内衬；gap 随空提示位一起消失，只剩 12.00 |
| **B** | 543.23 − 525.98 = **17.25** | 与基线同值（线宽、下侧内衬、标签 leading 三项均未变） |

## 5 交叉复核

四种组合（两套浏览器 × 两种视口）逐项一致，差异 0：

| 浏览器实例 | 视口（CSS px） | A | B | 提示位节点 | 线宽 |
| --- | --- | --- | --- | --- | --- |
| 会话内 Chrome DevTools 控制的 headless Chrome 159 | 1512×900 | 12.00 | 17.25 | 不存在 | 1px |
| 同上 | 1512×1600 | 12.00 | 17.25 | 不存在 | 1px |
| 独立 headless Chrome 159（独立 user-data-dir、CDP 直连） | 1512×900 | 12.00 | 17.25 | 不存在 | 1px |
| 同上 | 1512×1600 | 12.00 | 17.25 | 不存在 | 1px |

两种视口的读数完全一致，说明该位点与视口高度无关（与基线 §7 的结论一致）。

## 6 截图

目录 `tmp/20261231-config-shared-shell-fixes/screenshots-geometry/`（仓内相对路径；`.kiro/specs/**` 不允许放 PNG 目录，按仓规「中间成果落会话工作区根 `tmp/<feature>/`」，被根 `.gitignore` 的 `/tmp/` 覆盖、不入库）。截图只含配置卡 `[data-plugin-config]` 的裁剪，不含「代码来源」栏，按 DPR 2 输出：

| 文件 | 逻辑尺寸 | 像素 |
| --- | --- | --- |
| `tmp/20261231-config-shared-shell-fixes/screenshots-geometry/session-notification.png` | 600×982.5 | 1200×1965 |

截图取自与读数同一构建、同一隔离配置的新起实例，裁剪框为配置卡 `[data-plugin-config]` 的 border-box（600×982.5 CSS px）。该实例同时复测「音量」行（视口 1512×1500，第三档高度）：A = 12.00、B = 17.25，与本文件 §1 一致，故截图所示页面与 §1/§5 的读数同一形态。

## 7 限制

- 本轮只取 SC-3 主位点（「音量」行）；其余七页的回归抽测属任务 6.2。
- 「音量」行的读数口径只用于判断 SC-3 的两侧等距；声音提醒页本轮所有字段行均无提示文案（`hintNodePresent: false`），故该页 A 一律 12.00，有文案行不在此页，不在本任务判读范围。
- B 的绝对值随实例的线宽取整浮动；改动前后两轮实测 `borderTopWidth` 同为 1.00px，B 可直接比对，判据仍取 L = 12.00。
- 本机独立 headless Chrome 需加 `--no-sandbox` 才能起渲染进程（否则 page target 崩溃），该开关不改变布局与读数。

## 8 复现步骤

```bash
# 1) 构建（worktree 内）
pnpm -r build

# 2) 隔离 profile（勿动 ~/.dsh 与 ~/.dsh-plugins-workspace）
DSH_HOME=/tmp/dsh-geom-after dsh --profile geom --from-default-profile web --dump-config
# 再向 profile package.json 写入 dsh.profile.bundles 的 8 个 @heavenzhen999/dsh-* 与同名 dependencies: "link:<worktree>/packages/<dir>"，
# 并把 profiles/geom/node_modules/@heavenzhen999/<pkg> 软链到 <worktree>/packages/<dir>

# 3) 起实例（端口先自检）
lsof -nP -iTCP:3083 -sTCP:LISTEN
DSH_HOME=/tmp/dsh-geom-after dsh --profile geom --port 3083 --no-open

# 4) 打开启动日志给出的 token URL → 插件 → 侧栏「声音提醒」→ §3 脚本取数
```
