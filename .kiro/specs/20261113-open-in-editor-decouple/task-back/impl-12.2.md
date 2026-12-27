---
STATUS: DONE
TASK: 12.2
RC: 0
EVIDENCE: task-back/impl-12.2.md
---

## 变更摘要

- `EditorRuntime` 新增可注入面 `platform` / `exists` / `developerDirectory`（生产缺省 `process.platform` / `existsSync` / `xcode-select -p`）。
- 已装判定改按应用：`macApp` 项只看声明的 bundle 是否存在；`macDeveloper` 项（仅 xcode）要求开发者目录以 `.app` 结尾且存在；两者未命中即未装，不退回可执行解析。
- 未声明安装源的项（explorer / filemanager / windowsterminal / gitbash / gnometerminal / konsole）在 macOS 上仍走候选解析。
- 判定与启动共用 `resolveTarget` 一个源：命中 bundle 时启动命令即 `<bundle>/<macExecutable>`，不再按命令名解析。
- 坑 1 处理：`finder` / `terminal` 的 `open -a <AppName> {path}` 包装形态按模板首参 `-a` 识别，探测给包内可执行（供图标反查 bundle），启动仍 spawn 包装命令 + 展开模板，未把 Finder/Terminal 二进制当启动命令。
- 坑 2 处理：未删 `candidates`，macOS 分支上它只在「未声明安装源的项」与「包装命令解析」两处使用；错误分类（entry-not-found / command-not-found+detail.tried / launch-failed / spawn-failed）与 SSH 先于判定的顺序不变。

## 证据明细

- 包内全量：`pnpm -C packages/dsh-open-in-editor test` → `RC=0`，`Tests 446 passed (446)`，`Test Files 25 passed (25)`，日志 `/tmp/t-12.2.log`。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → `RC=0`。
- lint / fmt：`oxlint --deny-warnings packages/dsh-open-in-editor` → `RC=0`；`oxfmt --check packages/dsh-open-in-editor` → `RC=0`。
- RED：新增 13 条用例在实现前全红（日志 `/tmp/red-12.2.log`，`13 failed | 39 passed`），失败原因均为「旧口径按命令名解析把带 macApp 的行列出」（例：`expected [ 'finder', 'explorer', …(33) ] to deeply equal [ 'explorer', …(4) ]`；`expected 'resolved:code' to be '/Applications/Visual Studio Code.app/Contents/MacOS/Electron'`）。
- 越界说明（未改 spec / 未提交）：`tests/routes/index.spec.ts`、`tests/routes/open-editor.spec.ts` 各改 1 处（给真实运行时注入 `platform: 'linux'`），因其断言的是「探测不缓存 / fail-open 空表 / 名册 35 项值域」这些与宿主装了什么无关的契约，平台不钉会随新判定口径变红；macOS 按应用判定的断言落在 `tests/behaviors/editors-core.spec.ts`（M/X 组）与 `tests/routes/editors.spec.ts`（三条路由级用例）。
