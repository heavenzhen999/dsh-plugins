---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: 8 个 packages/<pkg>/screenshots.json 解析成功且各含 1 条包内相对路径 assets/screenshots/overview.png；8 个 overview.png 存在、均为 1280×800 PNG（213537–251686 B）；node /tmp/validate-shots.mjs 输出 ALL_OK、RC=0；node scripts/check-repo.mjs RC=1（102 处均属既有/2.4 承接项，screenshots 相关 0 条）；8 张图由 Open Design MCP 真实 run 产出并逐张渲染目检
---

# 任务 2.3 实现回执

## 变更摘要

- 为 8 个非共享包各新增 `packages/<pkg>/screenshots.json`，内容统一为 `{ "screenshots": ["assets/screenshots/overview.png"] }`（55 B，对象形态、1 条、包内相对路径）。
- 为 8 个非共享包各新增 `packages/<pkg>/assets/screenshots/overview.png`：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`（复用既有 `assets/` 下新增 `screenshots/`）、`dsh-ui-plus`。
- 未改动 `packages/dsh-plugin-shared`、`package.json`、README、规则面与既有 `icon.svg`；未修改 `tasks.md`；未创建提交。

## 来源与许可

- 截图源文件由 Open Design MCP 项目 `dsh-plugins` 产出，8 个自包含 HTML（1280×800、内联 CSS/SVG、无外部 URL/图片/字体/脚本，系统字体栈）位于 `~/Workspaces/open-design-workspace/dsh-plugins/assets/screenshots-src/`，本任务用本机 Google Chrome headless 以 `--window-size=1280,800` 机械光栅化为 PNG 后原样复制到各包 `assets/screenshots/overview.png`（未手工改图、未手写设计稿）。
- Open Design 真实 run 记录（`od-mcp.mjs` 调用）：
  - `a64bb0af-2ede-4ed8-b359-2d0c506e7ed7`：首轮方案（succeeded，仅输出计划未落盘文件）。
  - `b1026d4a-2b1a-45de-a048-035bf6bf81a1`：确认执行，落盘 8 个 HTML（succeeded）。
  - `4f44e112-70c3-4782-ba70-dfca6249a55f`：整改 `dsh-figma-mcp` 版本徽章 v0.3.2→v0.16.0、工具名改为真实 `figma_*`，并修复 `dsh-ui-plus` 模型徽章卡片右侧文字裁切（succeeded）。
  - `839510f8-4bff-4ce5-96b6-0ab86150fae9`：整改 `dsh-figma-mcp` 工具流步骤映射为 `figma_read` / `figma_read` / `figma_edit`（succeeded）。
- 原创性与再分发：8 张图均为 Open Design 以 HTML/CSS/SVG 原创绘制的界面示意，未使用第三方图片、图标库、字体或品牌 logo，示例数据为通用占位；可按本仓 MIT 许可再分发。
- 逐包主功能（已与各包 README 核对）：cost-panel = 侧栏实例额度条 + 按实例三窗口阈值配置（不显示金额）+ 只读工具；figma-mcp = Figwright 桥配置卡（启用/连接测试/前置）+ 画布节点与 figma_read/figma_edit 工具流；git-worktree = 新建会话行尾武装面板 + 会话头工作树徽章与手动 finish/bring-back/remove；open-design-mcp = servers.open-design 粘贴解析 + 即时注册/停用注销 + 连接测试（工具数与耗时）；open-in-editor = 会话头 split button 编辑器菜单 + 工作区行注入 + 复制目录；prompt-hub = 输入框左侧提示词按钮 + 浮层词库 + 选中文本剪藏；session-notification = 完成/提问/授权三类事件开关与试听/上传 + 音量 + 波形时间线（只做声音）；ui-plus = 紧凑侧栏 + 会话头模型徽章（点击复制两行）+ 设置卡两行。

## 证据明细

- 文件与大小（PNG，1280×800 RGB，sha256 前 16 位）：
  - cost-panel 249008 / c5a14f85e496ba00；figma-mcp 234289 / 68219fe0f0a635c6；git-worktree 231311 / 44a6c6e3bc32fc10；open-design-mcp 248338 / 349fb1bc1d97280c；open-in-editor 213537 / b7b0eeb7c5face65；prompt-hub 227559 / 107c41157196e97b；session-notification 221283 / e4c491216c9123bf；ui-plus 251686 / 44bde365d3aaad51。
- 源 HTML 大小（B）：cost-panel 16802、figma-mcp 14873、git-worktree 13954、open-design-mcp 13257、open-in-editor 12523、prompt-hub 14079、session-notification 15096、ui-plus 20503。
- 结构校验 `node /tmp/validate-shots.mjs`：8/8 manifest 解析成功、各 1 条、路径为包内相对路径且指向存在文件；8/8 PNG 头部签名合法且 1280×800；输出 `ALL_OK`、RC=0（脚本输出见上表哈希）。
- 外链检查：对 `assets/screenshots-src/*.html` 检索 `https?://|<img|<link|@import|url\(|<script`，无匹配，确认自包含无外部资源。
- 目检：8 张渲染图逐张查看，构图统一、文字无溢出裁切（ui-plus 裁切已修复）、figma-mcp 版本与工具名已对齐当前实现。
- 门禁：`node scripts/check-repo.mjs` RC=1、102 处（R-1-CM-RT-16 78、R-1-CM-RT-2 8、R-1-CM-RT-8 16），均属既有基线或任务 2.4 的 `package.json` 字段/`files` 覆盖承接项；全日志检索 `screenshots` 命中 0 条，说明本次新增 `screenshots.json` 与截图文件未产生违规。
- 范围检查：`git status --short -- packages` 仅显示 8 个 `screenshots.json` 与 8 处 `assets/`（含 `assets/screenshots/overview.png`）新增，无其他包内改动。
- 验证方式说明：本任务为静态资产落地（非行为类），无测试脚手架；以自动化结构校验 + PNG 渲染目检 + 内容与 README 核对作为验收证据。
