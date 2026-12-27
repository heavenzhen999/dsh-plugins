---
STATUS: READY_FOR_REVIEW
TASK: 15.verify
RC: 0
EVIDENCE: task-back/installed-rows-verify.md
---

## 变更摘要

- 零代码 / 零测试 / 未碰 `tasks.md` / 未提交 git；仓库内仅新增本回执与 `installed-rows-verify.md`。
- `finder` 图标：`IconStore.load` → 12418 B PNG，128×128 RGBA，sha256 `68fa22ef…ae09af4`，与 `Finder.icns` 独立 `sips` 产物 `cmp` RC=0 → 是应用自身图标。
- `vscode` 图标：7910 B PNG，128×128 RGBA，sha256 `f53cf5da…2933a60`，与 `Code.icns` 产物 `cmp` RC=0 → 是应用自身图标。
- `finder` 启动：`open -a Finder /tmp/verify-15-installed/workspace`，`{result:{ok:true,resolved:"/usr/bin/open"}}`，Finder pid 564 前后不变（launchd 常驻），窗口已打开未自动关闭 → 打开的是 Finder 本身。
- `vscode` 启动：**失败**，`EditorLaunchError command-not-found`，`detail.tried=["/Applications/Visual Studio Code.app/Contents/MacOS/Electron"]`；重跑 2 轮同错。
- 根因（详见证据 §4）：名册 `vscode.macExecutable='Contents/MacOS/Electron'`，bundle 内实际只有 `Code`（133376 B，可执行）；spawn ENOENT → 归 `command-not-found`，候选 `'code'` 不兜底（非包装行不解析 candidates）。
- 进程事实：本次无任何新增进程（`vscode` spawn 失败）；快照中的 pid 8566 是用户已在运行的 VS Code，未 `kill`。
- 未回收：Finder 窗口按「已打开、未自动关闭」记录；未执行 `killall` 类操作。

## 证据明细

- 交付文档：`.kiro/specs/20261113-open-in-editor-decouple/task-back/installed-rows-verify.md`（图标字节表、启动表、缺陷登记、局限、复现命令）。
- 取证入口均为仓库真代码：`makeIconStore`（`src/behaviors/core/icons.ts:220`）、`makeEditorRuntime`（`src/behaviors/core/editors.ts:165`）、`launchDetached`（`src/behaviors/core/exec.ts:47`）；`launch` 仅做 argv 记录后转发，不改行为。
- 最小桩：`ctx.get` 恒 `undefined`（SSH 判定回落 `process.env`，本机非 SSH）、`ctx.subprocess.resolveExecutable` = `which` 等价（仅解析 `open` 这类命令名）。
- 局限：`ps` 在沙箱内不可用（`/bin/ps` Operation not permitted）；`finder` 窗口目标目录未做自动化核验（避免「控制 Finder」授权弹窗）；host `detect()` 返回 4 行、客户端可见 3 行（终端族让位，`visible-editors.ts:58`）。
- 临时脚本与产物在 `/tmp/verify-15-installed/`，取证后已删除。
- 实测时间：2026-11-21 14:24–14:26（+08:00）。
