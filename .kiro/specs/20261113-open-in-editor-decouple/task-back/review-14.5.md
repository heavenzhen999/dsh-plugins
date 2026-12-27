---
STATUS: DONE
TASK: "14.5"
RC: 0
EVIDENCE: task-back/icons-manual.md
---

## 变更摘要

- VERDICT: APPROVED（文档证据票；生产代码 / 测试 / `tasks.md` 零改动）。
- 判据链独立复现成立：我另起 `sips -s format png -Z 128 <Ghostty.icns>` 连转两次，产物均为 20914 B、sha256 `43450ae6…fca403`、两份 `cmp` 相同；`.icns` 96373 B / `84b0de80…` 亦吻合。sips 输出确定（PNG 内无时间戳），故「`load` 字节 == 独立 sips 产物」可复跑核对，哈希不是只能事后填写。
- 启动形态确来自仓库真代码：`ghostty.args[0] = '--working-directory={path}'` ≠ `-a` → `usesOpenWrapper=false` → 命令取 `resolveTarget` 的包内 `Contents/MacOS/ghostty`；泛化行 `candidates:['open','xdg-open'] + args:['-a','Terminal',{path}]` → `/usr/bin/open`。证据的 `SHAPE` 两行与源码逐项一致，非脚本自造。
- 12.7「终端」行结论已就地标失效（`icons-manual.md:17`）、段落同步改写（`:19`），全文 67 行无并存断言。
- 边界与流程：`terminal-rows.md` 仅表头一处，且正是 14.4 Suggestion 建议的「已装列表序」；基线引用 14.4 的 28 文件 / 504 用例 RC=0，本票零代码改动 → 按 kiro-heaven-custom 新鲜判据可接受，未重跑。
- 3 条非阻塞 Suggestion（见下），均不阻断接受。

## 证据明细

### 1. 机械检查

| 项 | 结果 |
|---|---|
| Tests | 读落盘证据 `impl-14.4.log`：`Test Files 28 passed` / `Tests 504 passed` / RC=0；本票 `git status` 仅 `task-back/` 两文档 + 新增回执，生产代码零改动、HEAD 仍 `25ada41a` → 基线新鲜，按覆盖层不重跑 |
| TBD/TODO grep | CLEAN（两改动文件各 0 命中） |
| Secrets grep | CLEAN（无凭据；`/tmp` 路径、pid、哈希非密钥） |
| Static checks | N/A（无代码改动） |
| Boundary | WITHIN（`.kiro/specs/…/task-back/icons-manual.md`、`terminal-rows.md`、新增 `impl-14.5.md`；`git diff --stat` = 2 files, 51+/3-） |
| Boundary audit | CLEAN（未触碰 packages/**、tests/**、`tasks.md`；terminal-rows 仅表头 1 行） |
| RED phase | N/A（文档证据票，无行为代码） |

### 2. 图标判据链独立复现（本评审实跑）

`mkdir -p /tmp/review-14-5 && sips -s format png -Z 128 /Applications/Ghostty.app/Contents/Resources/Ghostty.icns --out a.png`（再转一次得 `b.png`）：

```
43450ae628a050269587d27158b5afc10ff12a9210af1b2d4e91956390fca403  a.png
43450ae628a050269587d27158b5afc10ff12a9210af1b2d4e91956390fca403  b.png
84b0de8051ce20702ca9edd0a1a3cfd052c07fd32a6947a7afd071d79410b230  Ghostty.icns
20914 / 20914 / 96373（字节）   IDENTICAL
```

- 与 `icons-manual.md:41-43` 的 20914 B、`43450ae6…fca403`、96373 B、`84b0de80…` 逐字相同。
- 等价性：`icons.ts:199` 即 `sips -s format png -Z <ICON_SIZE_PX=128> <icns> --out <tmp>/icon.png`，`icons.ts:203-204` 读回该文件并按魔数校验；同一机器同一 sips（sips-316）同参数 → `load` 返回值即该产物，无二次编码。
- 「拿到 PNG 即排除线稿」成立：`client/menu/icon.tsx` 兜底为 `<svg viewBox="0 0 16 16">`；`client/menu/icon-paths.ts` 中 `base64|.png|data:image` 命中数 = 0（本评审实测 `grep -c` = 0），仓库无 PNG 编码器。
- 目视独立核对：我对自己转换的 `a.png` 跑 `read_image` → 深蓝渐变圆角方块 + 浅蓝幽灵形与 `>_` 字形，与 `icons-manual.md:46` 描述一致，为 Ghostty 品牌图标而非线稿。

### 3. 启动判据链与源码对照

| 证据项 | 源码依据（本评审实读） |
|---|---|
| `ghostty` 启动命令 = `/Applications/Ghostty.app/Contents/MacOS/ghostty` | `shared/editor-catalog.ts:330-334`：`macApp` + `macExecutable: 'Contents/MacOS/ghostty'`；`editors.ts:214-219` 已装 bundle 取包内可执行 |
| argv = `--working-directory=<cwd>` | `editor-catalog.ts:335`：`args: ['--working-directory=${PATH_TOKEN}']`；`editors.ts:97-99` `expandTemplate` 全量替换 |
| 不套 `open -a` | `editors.ts:145-147` `usesOpenWrapper(spec) = spec.args[0] === OPEN_APP_FLAG` 为 false → `spawnCommandOf` 直接回 executable（`editors.ts:235-238`） |
| 泛化行 = `/usr/bin/open` + `['-a','Terminal',cwd]` | `editor-catalog.ts:357-363`：`id: TERMINAL_ROW_ID`、`candidates:['open','xdg-open']`、`args:['-a','Terminal',PATH_TOKEN]` → `usesOpenWrapper` true → `resolveFirst` 得 `/usr/bin/open` |
| `SHAPE` 行非脚本自造 | `editors.ts:165-167`：`internals.launch` 可注入，脚本以记录桩取 `command/args`，走的仍是 `launchEditor` → `spawnCommandOf` → `expandTemplate` 真链（`:263-265`） |
| 「该行本机已不出现」 | `client/menu/visible-editors.ts:61`：`terminalHit && id === TERMINAL_ROW_ID` 时剔除；本机 `ghostty` 已装 → 泛化行不渲染（需求 1.8） |

进程侧证据（`impl-14.5.log:36-39`）两轮独立运行一致：`POST → 200`、`pgrep -fl` 得 `80114 … --working-directory=/tmp/probe-14-5/workspace`、`terminalAppPids` 前后同为 `30433`（`TERMINAL-APP-OPENED=false`）、`killed/stillAlive` 收尾为空。本评审另跑 `pgrep -fl ghostty` 当前无命中，`/tmp/probe-14-5` 已不存在 —— 与「无遗留进程/窗口、脚本用后删除」一致。

### 4. 新旧结论不并存

- `icons-manual.md:17` 结论列已改为「已失效：该行按新口径不再出现（14.5 起泛化行让位于已装的终端族成员）」，旧实测值列保留但不承担判定力。
- `icons-manual.md:19` 同步改为「本机可核验 2 行（VS Code / Finder…）」，并指向文末 14.5 节的新结论。
- 全文 67 行内无其它「终端行可抽验 / 真图标」断言（已整读核对）。

### 5. 非阻塞发现

1. **Suggestion**：`icons-manual.md:19` 的「该行按新口径不再出现」未点明剔除发生在**客户端可见列表**（`visible-editors.ts:61` / `AppRoster.visibleEditorIds`），而服务端 `detect` 仍会返回 `terminal`（`impl-14.5.log:8`：`detect: finder,vscode,ghostty,terminal`）。结论对（菜单不渲染该行），但补半句可免读者把「不出现」误读成探测面也剔除。
2. **Suggestion**：`task-back/impl-14.5.md` 仍为 untracked。提交 14.5 时须把 `icons-manual.md`、`terminal-rows.md`、`impl-14.5.md`、`review-14.5.md` 一并显式暂存（`.log` 不入库），符合覆盖层「task-back 随任务提交」。
3. **Suggestion**：`/tmp/probe-14-5/probe.ts` 已删，HTTP 与启动两段只剩日志可查（图标一段已被本评审用 sips 独立复现）。后续同类抽验可把探针脚本正文写进 `.log` 或留一份 `task-back` 副本，使核验不依赖一次性产物。

### 6. requirements / design 一致性

- 需求 1.8（`requirements.md:28`）：已装终端族成员单独成行且不显示通用行 —— 本票以 Ghostty 行抽验闭合。
- 需求 1.9（`:29`）：无终端族时保留通用行 —— 本机不具备该条件，12.7 旧结论标失效即符合本条与新口径的切换。
- 需求 2.1（`:37`）：点击该行用该行对应工作区路径启动 —— 证据的包内可执行 + `--working-directory=<cwd>` + 真实 POST 闭合。
- design `IconStore`（`:505-541`）/`IconRoute`（`:542-558`）/`EditorIcon`（`:583-614`）/`AppRoster` 终端剔除（`:561-582`）与证据引用的入口一致，未发现静默替换。
