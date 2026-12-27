# T8.3 证据落盘与复核

`RC=0` · 失败清单：无 · 证据：`task-back/logs/check-all.log`（972 行）· 命令：`pnpm check:all`

## 一、证据即唯一一份

| 读取方 | 读的证据 | 是否另跑 |
| --- | --- | --- |
| 8.1 覆盖矩阵 | 本文件 + `logs/check-all.log` + `validate-full.md` | 否 |
| 8.2 完成断言 | 同一份 `logs/check-all.log` + `logs/T7.1-smoke.log` | 否 |
| 8.3 复核 | 同一份（首行 / 末行读数逐字取自本文件） | 否 |

本 feature 生命周期内只跑过一次 `pnpm check:all`（2026-12-05 12:11–12:19），三次读取读的是同一份日志。

## 二、首行与末行

- 首行：`RC=0`，失败清单为空。
- 9 项门禁读数：`lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build` 均 `ok`。
- 用例读数：9 包 · 271 文件 · 5733 例全过（shared 325 / figma-mcp 475 / open-in-editor 645 / git-worktree 913 / cost-panel 2065 / prompt-hub 535 / open-design-mcp 323 / session-notification 260 / ui-plus 192）。
- 末行：`check:all 通过（9 项）`；进程退出码 **0**。

## 三、改动后的增量复核

全量证据之后唯一改动：`docs/todo/20261203-配置页迁移差异.md:34` 的一处事实更正（SC-02 ① 的「标签在上方已成立」改为实机读数口径），文档面、不涉三包源码与共享包。

| 门禁 | 复跑结果 | 读数 |
| --- | --- | --- |
| `check:repo` | `RC=0` | 扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1） |
| `check:standards` | `RC=0` | 19 个族登记、143 条条款、31 条规则登记 / 31 条启用 |
| `check:gate` | `RC=0` | 9 个步骤 |

## 四、复跑口径

- 命令：`pnpm check:all`（与 `pre-push` 同款全量）。
- 本 feature 不再二次全量（票面「生命周期内唯一一次」）；改动后受影响的文档面三项门禁已复跑，退出码与全量时一致（均 0）。
- 若后续再动三包源码或共享包实现，`FEATURE_GO` 断言作废：重跑 `pnpm check:all` 并把新读数回填本节与 `validate-full.md` 首末行。

## 五、落盘位置

- 证据路径已写回 `tasks.md` 的「验证证据」段（三条：`validate-full.md` / `validate-go.md` / 本文件）。
- 命令原始输出在 `logs/`（`.git/info/exclude` 的 `logs/` 规则排除，不入库，属既成惯例）；需要长期留证的读数已逐条写进本文件与两份断言文档的正文。

退出码：0
