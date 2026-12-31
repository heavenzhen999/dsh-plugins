---
STATUS: READY_FOR_REVIEW
TASK: 2
RC: 0
EVIDENCE: task-back/verify-geometry-baseline.md, tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/（8 张，未入库）
---

## 变更摘要

1. 任务 2 为非行为类基线量测任务，不承载代码改动：未改任何 `packages/**`、`docs/**`、`scripts/**` 或 `tasks.md`；改动的只有证据文件：`task-back/impl-2.md`、`task-back/verify-geometry-baseline.md`，以及 `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/` 下 8 张 PNG（中间成果，不入库）。
2. 用**隔离 profile** 起实例完成量测：`DSH_HOME=/tmp/dsh-geom-baseline`、profile `geom`（`--from-default-profile web` 初始化）、`127.0.0.1:3083`（起前 `lsof` 确认空闲，与并行实例错峰），`dsh 0.4.0-rc.2`；实例加载 worktree 本轮 `pnpm install --frozen-lockfile && pnpm -r build`（RC=0）的产物。`~/.dsh` 与 `~/.dsh-plugins-workspace` 未被触碰。
3. 主位点实测（声音提醒「音量」行）：**A = 18.00px**（滑块底 → 分隔线顶，分解 6 gap + 0 空提示位 + 12 内衬）、**B = 17.25px**（分隔线顶 → 下一行「完成」标签盒顶，分解 1 线宽 + 12 内衬 + 4.25 标签 leading）。两侧内衬口径 18.00 / 12.00 → **不等距，差 6.00px**，与登记档 2.1 的 18px/12px 判据同指一事。
4. 其余七页各取一处有提示文案的字段行，同一组读数：成本面板「刷新频率」36.00 / n/a、Figma MCP「启用」36.00 / n/a、Git工作树「worktree 徽章」36.00 / 17.25、Open Design MCP「启用」36.00 / n/a、在编辑器中打开「会话菜单打开入口」54.00 / 17.25、提示词库「「提示词」按钮」36.00 / 17.25、界面增强「启用侧栏样式修正」52.00 / n/a（该页分隔线为「保存」按钮上边框，A 比公式多 16.00px 留白）。
5. 量测位置、公式、锚点选择器、取数脚本、视口/DPR/主题、实例与端口、截图清单、6.1/6.2 判读口径全部写入 `task-back/verify-geometry-baseline.md`，可被 6.1、6.2 直接引用；旧读数 18.0px / 16.75px 仅作参照：B 的 0.5px 差等于线宽差（本轮实例实测线宽 1.00px，源码声明 0.5px，取整成因未验证）。
6. 读数稳定性已复核：同一实例在 1512×900 与 1512×1600 两种视口下，选定的 8 个抽测行 A/B 逐项一致；会话内 Chrome 与独立 headless Chrome 两套实例读数一致。
7. 量测结束后只停掉自建实例（3083 已释放）并删除自建临时目录与 headless Chrome 实例。

## 证据明细

**可观察完成项逐条核对**

| 判据（tasks.md 任务 2） | 实测 | 结论 |
| --- | --- | --- |
| 基线文件存在且含「音量」行两侧读数（预期不等距） | `task-back/verify-geometry-baseline.md` §1/§4：A=18.00、B=17.25，两侧内衬 18.00 / 12.00 | 满足 |
| 含七页抽测读数 | 同上 §1 表与 §5 明细表，七页各一处，含控件、提示位高、分隔线元素、A、B | 满足 |
| 读数可被 6.1、6.2 直接引用 | §3 给出锚点与公式、§6 给出取数脚本、§9 给出两票判读口径、§10 给出复现步骤 | 满足 |
| 用隔离 profile 起实例（3083 系、错峰） | `/tmp/dsh-geom-baseline` + profile `geom` + `127.0.0.1:3083`；起前 `lsof` 无监听 | 满足 |
| 截图落固定子目录并在 md 列出 | `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/` 8 张（584×n 逻辑尺寸），§6 逐张列出（原 `task-back/` 下目录会触发 `R-REPO-LAYOUT`，已按仓规移至 `tmp/<feature>/`） | 满足 |
| 先构建再量测 | `pnpm install --frozen-lockfile && pnpm -r build` RC=0（八包 `lib/` 为本轮产物） | 满足 |

**口径与关键事实**

- 读数定义（八页统一）：A = 该行控件 border-box 底 → 其后最近一条 `border-top-width > 0` 分隔线顶边；B = 该分隔线顶边 → 其下第一个字段标签 border-box 顶边（无后续字段行记 `n/a`）。
- 空提示位是 6px 来源的确证：`p[data-settings-field-hint]` 高 **0**（`line-height 18px`、文本空串），壳 `gap: 6px` 仍生效 → A = 6 + 0 + 12。七页有文案行 `A = 6 + 提示位高 + 12` 逐页成立（18→36、36→54）。
- 复现要点（本轮踩到并回证）：profile 只写 `dsh.profile.bundles` 时 `--dump-config` 八条目齐全但插件页侧栏不列出八包；须同时写同名 `dependencies: "link:<worktree>/packages/<dir>"` 才在 UI 侧可见。

**改动面**：`task-back/impl-2.md`、`task-back/verify-geometry-baseline.md`（入库证据），以及 `tmp/20261231-config-shared-shell-fixes/screenshots-geometry-baseline/*.png`（8 张，被 `/tmp/` 规则忽略、不入库）。`git status --porcelain` 无 PNG 目录待提交项，无已跟踪文件被修改。

**边界留痕**：未改 `packages/**`、`docs/**`、`scripts/**`、`tasks.md`；未触碰 `docs/todo/20261231-todo项状态汇总.md`；未创建提交；证据内不含本机家目录与应用目录的绝对路径（按家目录绝对路径检索 `task-back/` 全文零命中）。

**评审整改（第 1 轮）**

1. 线宽表述改正：§4/§8 不再称分隔线为 `border-top: 1px`。改按源码 `settings-card.module.css:16` 的 `border-top: 0.5px solid var(--dsw-alias-border-l2)` 声明 0.5px，并并列本轮实测 `getComputedStyle().borderTopWidth` = 1px 与 1.00px 布局占位；17.25 / 16.75 的 0.5px 差以同一公式（线宽 + 12 + 4.25）解释，取整成因标注为**未验证假设**，并加「跨实例比对 B 前先核对实测线宽」的前置。
2. 口径统一：§9 删除 `A − 6`，改为唯一一套定义（上侧留白 U = A、下侧留白 L = B − 实测线宽 − 4.25），改动前 U / L = 18.00 / 12.00，6.1 判据取 L = 12.00，不再以 B 绝对值判定，消除假 FAIL。
3. 锚点与出处标注：§5/§11 写明「界面增强」的分隔线是「保存」按钮上边框、非字段行分隔线，只作同锚点自比；§4 注明「SC-3 的 12 / 12」来自既有稿面 `20261219-config-page-panel-refine` 的 SC-3 与 `docs/todo/20261228-配置页面板收口遗留项.md` 2.1。

**未做（按边界/职责）**：未跑全量门禁（留给 7.1）；未在 spec 目录外留证据；未替 6.1/6.2 落读数（本任务只出「改动前」值）。
