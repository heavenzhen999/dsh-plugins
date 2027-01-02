---
STATUS: READY_FOR_REVIEW
TASK: 7.1
RC: 0
---

## 变更摘要

同步更新 prompt-hub 文档与限制，使其与 `bd5a358`（有效行为同 `5e566f6`）及两项配置实现一致：

- `packages/dsh-prompt-hub/README.md` / `README.en.md`：简介与功能改为宿主槽内 CSS 锚定 + `useAnchoredMaxHeight`、始终渲染；剪藏入口改为桌面右键与网页引用胶囊动作；设置卡与配置表收口为两项，删除已移除的方向配置文案；记录旧键被忽略、不阻断加载。
- `docs/limits/prompt-hub.md`：删除旧定位链、旧标记/自持入口与已移除方向配置条目；新增输入区槽 CSS 锚定/宿主 hook 依赖失效后果、网页引用胶囊与次级动作槽依赖、两端来源角色不可判定；补真实 GUI 验证结论与限制（含原生桌面、其它次级动作、8100 长选区、草稿收展与会话滚动未验证）。
- `docs/projects/internal-contracts/prompt-hub.md`：§3 改为两键 schema/字段表/设置卡/读取；§4 组装根更新为网页 `mountSelectionClipAction` 与桌面互斥、共用 `createClipCapture` 与 `saveClipText`、保留既有筛选语义；更正按钮槽注册契约（按钮 `inject = { state, trigger }`、`PromptHubLauncher` 不读草稿；浮层 `inject` 带 `state/trigger/saveEntry/deleteEntry/onReturnFocus`，`PromptHubOverlay` 消费 `useInput`/`inputActions`）；§5/§6 改为槽内锚定、删除独立锚点模块与旧剪藏模块、补 `clip-selection-action.ts` 与当前测试布局。
- `docs/projects/配置页整包配置槽契约.md`：`dsh-prompt-hub` 仅两项开关。
- `packages/dsh-prompt-hub/tests/host/behaviors/config.spec.ts`：oxfmt 格式化（无语义变化；原文件在 HEAD 即未格式化，属跨 Docs 边界的格式化修复，已披露）。
- 复评整改：README 中英文统一为「在宿主槽锚点内经面板 CSS 锚定」；内部契约按钮/浮层槽 `inject` 与 `useInput` 消费方已按 `register.ts:164-215` 更正。

## 验证

- `pnpm check:all`：RC=0，15/15 项通过（含 lint、fmt:check、check:repo、check:pkg、check:docs、typecheck、全量 test、build）。
- 目标文档旧口径检索（`clipAnchorDirection` / `clip-anchor` / `panel-anchor` / 四向 / 浮标 / 探针 / ResizeObserver / portal / 降级面板 / 三项配置 / 三行字段 / `mountClipAction` / `clip-action.ts`）在 prompt-hub README、limits、内部契约与配置页契约中零命中（配置页契约中公共 `Select` 缺省的 `portal` 为既有无关条目）。
