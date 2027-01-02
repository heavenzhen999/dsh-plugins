# Brief: 20270101-worktree-cwd-compat

## Problem

DSH 0.4.0 把会话目录语义分为「会话创建时目录」与「当前工作目录」，并新增官方 worktree UI。当前 `git-worktree` 与 `open-in-editor` 仍按旧目录字段读取，会打开旧目录、让 lookup 未命中、让分叉挂到错误的 workspace；官方 worktree 入口与本包 hero 武装面板可能同屏出现双入口；`worktree_create` 描述没有说明它不切换当前目录；workspace v3 归属在 `sessionIds` 未命中时按路径回退，多个 workspace 共享同一路径时会猜错归属。

## Current State

- `git-worktree`、`open-in-editor` 仍读取 `header.cwd` 或 `sessions.list.byId[].cwd`，没有以 `workingDirectory`（宿主 `ctx.workingDirectory.get(session)` / 客户端投影）为主，冷会话兜底与分叉 `sourceCwd` 语义也未一并覆盖。
- 宿主 `worktrees` 可选服务与官方 hero 槽条目 `worktree-ui.option` 的存在可用于检测官方入口，但当前没有默认避让或显式恢复开关。
- `worktree_create` 工具描述与 `docs/limits/git-worktree.md` 尚未说明官方共存与「只创建、不切换工作目录」。
- `forkNewSession` 在 `sessionIds` 未命中时按 `items[].path === sourceCwd` 回落；路径不唯一时会选错 workspace。

## Desired Outcome

- 当前目录以权威 `workingDirectory` 为准；冷会话按缓存或 `header.cwd` 兜底，分叉路径的 `sourceCwd` 同步处理。
- 检测到官方 worktree 入口或 `ctx.get('worktrees')` 状态时默认不注册本包 hero 面板，并提供显式开关恢复；开关形态与检测归属在设计阶段决定。
- `worktree_create` 描述明确「只创建、不切换会话工作目录」；`docs/limits/git-worktree.md` 补官方共存结论。
- workspace v3 归属优先按 `sessionIds` 与权威映射；缺失时不猜 workspace；补同目录多 workspace 与会话移动后的回归测试及 limits 事实。

## Scope

- **In**：`B-05`（cwd 语义）、`B-06`（官方 worktree 双入口避让与恢复开关）、`B-07`（`worktree_create` 描述与 limits 结论）、`B-08`（workspace v3 归属与多 workspace 回归）。
- **Design 内待定**：命名避让的目标方案与迁移范围（`B-Q1`、`B-Q2`，是否实施及目标名称）；worktree 检测放宿主还是客户端（`B-Q6`）。
- **Out**：其他非规则 spec 的内容；`B-16` 等 P3 项；`B-X1` 整体改用官方 `ctx.worktrees` 等不纳入项；规则面条款改写；无证据的猜测性迁移。

## Source Pointers

- `tmp/entropy-reduction/规格地图.md`（非规则 03 所在行及 §3）
- `tmp/entropy-reduction/内容项清单.md`（§2.2、§2.6）
- `docs/todo/20261230-0.4.0-限制升级调查.md`（§2.2、§4 P1、§5）

## Constraints

- 项目启用 UI 设计门：需求阶段按 `.kiro/settings/rules/ui-design-gate.md` 判定 `ui_design.required`，不得预设 `false`。
- 若命名避让涉及配置键、用户可见文案、工具标识与已有调用方/文档/测试/instruction 文本，必须作为同一规格的范围决策处理；目标名称不明确时在设计前报 blocker。
- 只修改本规格目录内的规格产物；不写实现代码、不提交、不推远端。
