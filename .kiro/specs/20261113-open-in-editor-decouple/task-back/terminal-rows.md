# 14.4 真实探测回归：本机终端行

需求 1.8 / 1.9 的集成面取证：真实宿主探测 → 可见行结算 → 结论。不写生产代码、不写新测试。

## 实测环境

| 项 | 值 |
|---|---|
| 实测时刻 | `2026-11-21T14:12:10+0800`（探测命令执行时刻；本文件的 mtime 以 `stat` 为准，不在文内自指） |
| 平台 | macOS（`process.platform = 'darwin'`）、Node v24.22.2 |
| 工作区 | worktree `auto-44ad1e42`，HEAD `9f57a1e1`（14.3 收口提交） |
| 宿主事实 | `xcode-select -p` = `/Library/Developer/CommandLineTools`（不以 `.app` 结尾 → Xcode 未装）；`qoder` / `warp` / `iterm` / `kitty` 的声明 bundle 均不存在 |

## 探测入口（真实执行的那一层）

- 生产探测：`packages/dsh-open-in-editor/src/behaviors/core/editors.ts` 的 `makeEditorRuntime(ctx)` 返回对象上的 `detect()`（`:240-251`），返回值即「已装集合」（`{ id, name, resolved }`，未装项不出现，空表合法）。
- 判定口径（同文件）：`resolveTarget`（`:214-228`）→ `appSourceOf`（`:193-207`）——声明 `macApp` 的项只看 bundle 路径是否存在；声明 `macDeveloper` 的项（仅 `xcode`）读 `xcode-select -p` 且要求以 `.app` 结尾；未声明安装源的 6 项（`explorer` / `filemanager` / `windowsterminal` / `gitbash` / `gnometerminal` / `konsole`）退回可执行解析。
- 生产链路同一函数：`src/routes/editors.ts:51`（`GET /api/dsh-open-in-editor/editors`，探测异常按空表 fail-open）→ `src/client/components/menu/editors-api.ts:65` `listInstalledEditors` → `src/client/components/menu/visible-editors.ts:56-65` `visibleEditorIds`。
- 本次调用形态：临时脚本 `/tmp/probe-14-4/probe.ts`（Node 24 原生 type-stripping，直接执行 `.ts`）`import` 上述 `editors.ts` 的 `makeEditorRuntime` 与 `visible-editors.ts` 的 `visibleEditorIds` / `resolveVisibleEditors`（仓库真代码，未经 `lib/` 中转）。**只桩宿主壳**：`ctx` 收窄为 `{ subprocess: { resolveExecutable } }`，其中 `resolveExecutable` 用真实 `/usr/bin/which` 做 PATH 解析——探测判定本身、结算本身零 mock、零手写、零缓存文件读取。

## 本机已装集合（`detect()` 实测，名册顺序）

名册共 35 项，本机实测命中 4 项：

| 已装列表序 | id | name | resolved |
|---|---|---|---|
| 0 | `finder` | finder | `/System/Library/CoreServices/Finder.app/Contents/MacOS/Finder` |
| 1 | `vscode` | vscode | `/Applications/Visual Studio Code.app/Contents/MacOS/Electron` |
| 2 | `ghostty` | ghostty | `/Applications/Ghostty.app/Contents/MacOS/ghostty` |
| 3 | `terminal` | terminal | `/System/Applications/Utilities/Terminal.app/Contents/MacOS/Terminal` |

其余 31 项未出现（含 `qoder`、`warp`、`iterm`、`kitty`、`xcode` 与全部仅 Windows / Linux 的行）。

## 可见列表（`visibleEditorIds` / `resolveVisibleEditors` 实测）

已装集合经共用结算（名册顺序 × 已装 → 终端条件剔除 → 位置替代合并）得到 3 项：

| 行序 | id |
|---|---|
| 0 | `finder` |
| 1 | `vscode` |
| 2 | `ghostty` |

- `resolveVisibleEditors(installed, null).current` = `finder`（默认项为可见列表首个；记忆键传 `null` 不影响行集合）。

## 结论

- **需求 1.8（终端族成员各自成行）**：成立。`ghostty` 已装且以独立行出现（行 2）。
- **需求 1.8（有终端族命中时泛化「终端」行不显示）**：成立。`terminal` 实测已装（`/System/Applications/Utilities/Terminal.app`），但可见列表**不含** `terminal`——已装集合与 `TERMINAL_FAMILY` 的交集为 `['ghostty']`，泛化行让位。
- **空态分支**：未触发。可见列表长度 3 ≠ 0，`current` 有值（`finder`），「可见列表为空」的空态渲染分支在本机进不去。
- **需求 1.9（无终端族命中时保留泛化行）**：本机不适用（有命中），其正向分支由单测 `tests/client/components/menu/visible-editors.spec.ts`（15 用例）守护；真机侧无从复现，按实测记为缺项，不为凑证据改判定口径。

## 命令与 RC

- 探测：`node /tmp/probe-14-4/probe.ts` → **RC=0**（输出含本机已装 4 项、可见 3 项、`ghostty=true` / `terminal=false` / `可见列表为空=false`）。
- 包内基线：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → **RC=0**（28 文件 / 504 用例全通过；与 14.2 / 14.3 记录的规模一致，本票代码零改动，未重复跑第二遍）。
- 原始输出：`task-back/impl-14.4.log`（含上述两条命令的时间戳与尾部，不提交）。
- 临时脚本 `/tmp/probe-14-4/probe.ts` 用后已删除，不进仓库、不是交付物（本文件已记下入口文件与函数，必要时可照此重写一次）。
