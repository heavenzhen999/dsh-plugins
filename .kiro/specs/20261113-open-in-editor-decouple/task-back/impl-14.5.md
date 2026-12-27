---
STATUS: READY_FOR_REVIEW
TASK: 14.5 新可见行的图标与启动抽验
RC: 0
EVIDENCE: task-back/icons-manual.md
---

## 变更摘要

- 生产代码、测试、名册与判据**零改动**；改动面只有两份证据文档（`task-back/icons-manual.md` 追加 + 该文件内 12.7「终端」行就地标失效、`task-back/terminal-rows.md` 表头修正）。
- 图标：走仓库真代码 `makeEditorRuntime` → `makeIconStore(runtime).load('ghostty')`，返回 20914 字节、PNG 魔数成立、128×128 RGBA，sha256 `43450ae6…fca403`；与 bundle 内 `Ghostty.icns` 经独立 `sips -Z 128` 转换的产物**逐字节相同**，故字节来源可归到该应用自身图标。
- 「非线稿」的机械判据：线稿兜底是客户端 `<svg>`（`icon.tsx`），仓库无任何 PNG 编码器（`icon-paths.ts` 零处 PNG/base64），故拿到 PNG 即排除线稿；再经真 HTTP `GET /icon/ghostty` 得 200 `image/png`、`content-length` 20914、响应体与 `load` 字节相同。
- 启动：`ghostty` 行解析为 `/Applications/Ghostty.app/Contents/MacOS/ghostty --working-directory=<cwd>`（自身包内可执行），与泛化「终端」行的 `/usr/bin/open -a Terminal <cwd>` 形态可区分。
- 真跑一次：`POST /open-editor` → 200，`result.resolved` 同上；`pgrep -fl` 看到该 pid 的完整命令行含 Ghostty 二进制与工作区路径；Terminal.app 进程数前后不变（未打开通用终端）。跑完只回收本次新起的 pid，无遗留进程与窗口。
- 12.7 的「终端」行结论已就地改为「已失效：该行按新口径不再出现」，摘要句同步改写，文件内不再有「终端行为真图标/可核验」的旧结论。

## 证据明细

- 图标判据链（`load` → bundle 反查 → `CFBundleIconFile` → `.icns` → 独立 `sips`）：`CFBundleIconFile = Ghostty` → `/Applications/Ghostty.app/Contents/Resources/Ghostty.icns`（96373 字节，sha256 `84b0de80…10b230`）；独立转换产物 20914 字节、sha256 与 `load` 返回**完全一致**；`sips -g pixelWidth -g pixelHeight -g hasAlpha` 复核 = 128 / 128 / yes。
- 目视核对（`read_image`）：深蓝渐变圆角方块 + 浅蓝幽灵形底衬与 `>_` 字形，即 Ghostty 品牌图标，非通用几何图形。
- 路由层（真 loopback HTTP，`isTrustedRequest` 围栏未被绕开）：`GET /api/dsh-open-in-editor/icon/ghostty` → 200 / `image/png` / `content-length: 20914` / 体与 `load` 字节相同。
- 启动形态（注入 `launch` 捕获真实解析结果，不 spawn）：`command=/Applications/Ghostty.app/Contents/MacOS/ghostty`，`args=["--working-directory=/tmp/probe-14-5/workspace"]`；对照行 `terminal` → `command=/usr/bin/open`，`args=["-a","Terminal","/tmp/probe-14-5/workspace"]`。
- 真跑（生产 `launchDetached`，未注入）：`POST /api/dsh-open-in-editor/open-editor` `{"editorId":"ghostty","cwd":"/tmp/probe-14-5/workspace"}` → 200 `{"result":{"ok":true,"editorId":"ghostty","resolved":"/Applications/Ghostty.app/Contents/MacOS/ghostty","cwd":"..."}}`；`pgrep -fl` = `80114 /Applications/Ghostty.app/Contents/MacOS/ghostty --working-directory=/tmp/probe-14-5/workspace`；`TERMINAL-APP-OPENED=false`（Terminal.app pid 30433 前后一致）。
- 处置：启动前 `ghosttyPids=[]`（应用未运行），跑完 SIGTERM 本次新起 pid，`stillAlive=[]`；事后 `pgrep -i ghostty` 无命中，无遗留窗口。
- 命令与 RC：`node /tmp/probe-14-5/probe.ts` 两轮均 **RC=0**（首轮 `ps` 在本沙箱不可执行，argv 改由 `pgrep -fl` 取得后复跑）；原始输出落 `task-back/impl-14.5.log`（不提交）。
- 包内基线引用（本票不改代码，未重跑）：`pnpm -C packages/dsh-open-in-editor test` → RC=0（28 文件 / 504 用例，见 14.2–14.4 记录）。临时脚本与 PNG 中间产物已从 `/tmp/probe-14-5/` 删除，仓库零残留。
- 表头修正：`task-back/terminal-rows.md:25` 的 `#` 列改为「已装列表序」（该列实为 `detect()` 已装列表下标，非名册序号），仅动表头。
