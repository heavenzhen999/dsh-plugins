---
STATUS: READY_FOR_REVIEW
TASK: 14.4 真实探测回归：本机终端行
RC: 0
EVIDENCE: task-back/terminal-rows.md
---

## 变更摘要

- 本票为集成验证票：生产代码、测试、名册与判据**零改动**（`git status` 仅新增本回执与证据文件）。
- 用仓库真代码跑通一次真实探测：`src/behaviors/core/editors.ts` 的 `makeEditorRuntime(ctx).detect()`，只桩宿主 `ctx.subprocess.resolveExecutable`（以真实 `/usr/bin/which` 解析），探测与结算本身无 mock、无手写、不读缓存。
- 本机实测已装 4 项：`finder` / `vscode` / `ghostty` / `terminal`；经 `visibleEditorIds` 结算得可见 3 项：`finder` → `vscode` → `ghostty`。
- 需求 1.8 成立：`ghostty` 独立成行，泛化 `terminal` 行（本机也已装）按条件剔除让位；空态分支未触发（可见列表非空、`current = finder`）。
- 需求 1.9 的正向分支本机不可复现（本机有终端族命中），按实测记为缺项，由 `tests/client/components/menu/visible-editors.spec.ts` 守护，未改判据凑证据。

## 证据明细

- 探测命令 `node /tmp/probe-14-4/probe.ts` → RC=0；输出逐项含 `detect()` 的 4 项（含 `resolved`）、可见列表 3 项与行序、`terminalMembersInstalled = ["ghostty"]`、`含 ghostty: true` / `含 terminal: false` / `可见列表为空: false`、`current: finder`。
- 基线 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，28 文件 / 504 用例全通过（当前 HEAD `9f57a1e1`；与 14.2 / 14.3 记录同规模，代码零改动故只跑一次）。
- 宿主事实：`xcode-select -p` = `/Library/Developer/CommandLineTools`（Xcode 行不出现，与 12.7 记录一致）；`qoder` / `warp` / `iterm` / `kitty` 声明 bundle 不存在。
- 原始输出落 `task-back/impl-14.4.log`（不提交）；临时脚本在 `/tmp`，用后未留仓库痕迹。
- 证据正文见 `task-back/terminal-rows.md`（实测时刻、探测入口文件与函数、已装集合 → 可见列表 → 结论，逐行齐备）。
