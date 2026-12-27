---
STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## Task Brief

- 范围：`packages/dsh-open-in-editor/src/behaviors/core/desktop-entries.ts`（新）+ `tests/behaviors/desktop-entries.spec.ts`（新）。
- 验收标准（照 tasks.md:50-56）：
  1. 只取可执行字段与图标字段（`Exec` / `TryExec` / `Icon`）。
  2. 可执行字段处理**引号**（`Exec="..."` 整段引号内空格不切分、引号内转义还原）、**占位符**（`%f` / `%F` / `%u` / `%U` 全部剥离，`%%` 还原为字面 `%`）、**`env VAR=x cmd` 前缀**（含 `/usr/bin/env` 形态）。
  3. 桌面数据目录按 `XDG_DATA_HOME` → `XDG_DATA_DIRS`（缺省 `/usr/local/share`、`/usr/share`）优先级；启动项查找按目录顺序首个命中即赢；取值顺序先 `TryExec` 后 `Exec`。
  4. 一轮探测内只枚举一次的 desktop 索引归本票：定位层只消费该索引、不另建缓存。
  5. 解析函数无 IO；索引枚举只走注入面（`exists` / `readFile`），单测注入假 `.desktop` 文本，宿主机不跑 Linux。
- 完成定义：四类必测（带引号路径 / 占位符剥离 / `env` 前缀 / 多目录优先级）全绿；「同一 id 重复取零新增 IO」计数断言可证伪；单文件 25 条全过；包级 test 失败集合与基线逐位相同；typecheck 零新增错误；`fmt:check` / `lint` 通过。
- 设计约束：`DesktopEntry` / `parseDesktopEntry` / `xdgDataDirectories` / `findDesktopEntry` 名字与签名逐字照 design.md 的 DesktopEntries 章节；索引工厂按 2.1 的 `createRegistryView` 同构命名（design 只说 locator「持有 desktop 索引」，未给工厂签名）。不改名册 / tasks.md / design.md；不建提交。
- 验证方式：单文件 vitest（RED/GREEN + 可证伪性 RED）、`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`、`typecheck`、`pnpm fmt:check`、`pnpm lint`。

## 变更摘要

1. 新增 `src/behaviors/core/desktop-entries.ts`（288 行）：`parseDesktopEntry` 纯解析（只读 `[Desktop Entry]` 组的 `Exec`/`TryExec`/`Icon`，引号 + 字段码 + `env` 前缀三段还原，键名大小写不敏感、重复键后者覆盖）、`executableOf`（`TryExec` 优先于 `Exec`）、`xdgDataDirectories`（`XDG_DATA_HOME` → `XDG_DATA_DIRS`，忽略相对路径 / 空条目）、`findDesktopEntry`（`<data dir>/applications/<desktopId>`，首个命中即赢）、`createDesktopIndex`（按 id 记忆化的新一轮 pass 索引，读取失败归一为 `null` 不重试）。
2. 解析层零 IO：本文件**零 import**（不碰 `node:fs` / `node:child_process`），文件存在性与读取全经 `DesktopEntriesInternals.exists` / `readFile`。
3. 新增 `tests/behaviors/desktop-entries.spec.ts`（332 行 / 25 条）：四类必测各成组，另有 `%%`、重复键、大小写、`Desktop Action` 组隔离、XDG 缺省与无效取值、索引计数与读取失败。
4. 零新增红点：包级 test 失败集合与基线**逐位相同**（同 14 个失败文件、同 67 条失败；通过数 484 → 509，恰为新增 25 条）；typecheck 26 条不变、本票两文件 0 条；`fmt:check` / `lint` RC=0。

## 证据明细

| 命令 | RC | 结果 | 日志 |
|---|---|---|---|
| 基线：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` + `typecheck`（本票文件未创建） | 1 / 2 | 67 failed / 484 passed（551 总）；typecheck 26 条 | task-back/impl-2.2.log §0 |
| RED：`CI=true npx vitest run tests/behaviors/desktop-entries.spec.ts --maxWorkers=1`（实现前） | 1 | `Cannot find module '../../src/behaviors/core/desktop-entries.ts'`，Test Files 1 failed / no tests | 同上 §1 |
| GREEN：同命令（实现后） | 0 | 25 passed (25) | 同上 §2 |
| 可证伪性 RED：临时删掉索引记忆化后同命令（随后已还原） | 1 | 3 failed / 22 passed ——「重复取各只一次」「未命中只探测一轮」「读取失败不重试」三条计数断言变红 | 同上 §3 |
| 最终门禁：同命令 / 全包 test / typecheck / `pnpm fmt:check` / `pnpm lint` | 0 / 1 / 2 / 0 / 0 | 25 passed；67 failed / 509 passed（576）；26 条（= 基线，本票 0 条）；格式与 lint 全绿 | 同上 §5–§6 |

- 基线口径说明：控制器给的「67 failed / 484 passed」逐位吻合（551 总）；本票后 67 failed / 509 passed（576 总），失败文件清单与基线 `diff` 为空（SUITES_IDENTICAL，14 个失败文件），失败测试行数两跑均 67。
- 关键断言（可证伪性）：删掉 `createDesktopIndex` 的按 id 记忆化后，恰好 3 条计数断言变红（`exists` / `readFile` 调用数翻倍、未命中重复探测、读取失败重试），恢复后全绿——「一轮探测内只枚举一次」是真断言，不是恒真。

### 逐条验收标准核实

1. **只取可执行与图标字段**：用例「只取 Exec / TryExec / Icon」断言 `Object.keys(entry)` 恰为三键；`[Desktop Action new-window]` 组的 `Exec` 与 `Name`/`Type`/`MimeType` 均不入结果。
2. **引号**：`Exec="/opt/My Editor/editor" %f` → `/opt/My Editor/editor`；`Exec="/opt/My \"Quoted\" App/editor"` 转义还原为含双引号的路径。
3. **四类占位符**：`%f` / `%F` / `%u` / `%U` 逐一循环断言（含引号路径变体）均不残留；`%%` 还原为 `%`；仅有 `Exec=%f` 的条目回 `null`。
4. **`env` 前缀**：`env ELECTRON_RUN_AS_NODE=1 GDK_BACKEND=x11 /opt/ed %U`、`/usr/bin/env LANG=... /opt/ed`、`env /opt/ed`（无赋值）三种形态都取到真正的可执行。
5. **XDG 优先级**：`XDG_DATA_HOME` 在 `XDG_DATA_DIRS` 各项之前；缺省回落 `/usr/local/share`、`/usr/share`；`XDG_DATA_HOME` 无值且有 `HOME` 时前置 `$HOME/.local/share`；相对路径与空条目被忽略、整项为空时回落缺省。
6. **先 TryExec 后 Exec**：`executableOf` 三态用例（TryExec 优先 / 仅 Exec / 皆无回 null）。
7. **多目录优先级 + 多目录同 id**：`findDesktopEntry` 首命中即停止探测（`probed` 长度 1）、仅低优先级命中时落到低优先级、全未命中回 `null`；索引取高优先级那份的 `Icon`。
8. **一轮探测只枚举一次**：同一 id 连取 `entryOf` 两次再取 `pathOf`，`exists` 调用恰为 2 次（两个目录各一次）、`readFile` 恰 1 次，第二次取回同一对象；未命中与读取失败同样只探测/读取一轮。
9. **无 IO / 注入面**：实现文件零 import，无 `node:fs`、无 `node:child_process`；测试用 `exists` / `readFile` 假注入，不碰宿主机文件。

### Requirements 承接

- **2.1**（桌面启动项出现）：本票交付 `desktopId → { exec, tryExec, icon }` 的一次索引，定位器（3.1）命中即出行；启动项缺失时 `entryOf` 回 `null`。
- **2.2**（desktop 与 CLI 并存只一行）：索引对同一 id 只回一份解析结果，链序（`desktop` 先于 `cli`，名册已声明）由 3.1 消费，本票不引入第二来源。
- **2.3**（仅 CLI 时仍出行）：`desktop` 未命中回 `null` 且不抛错，链上后续 `cli` 环照常可判（需求 4 容错在索引层已归一）。

### 代码路径清单（仅新增，无越界改动）

- `packages/dsh-open-in-editor/src/behaviors/core/desktop-entries.ts`（新，288 行）
- `packages/dsh-open-in-editor/tests/behaviors/desktop-entries.spec.ts`（新，25 条）
- `.kiro/specs/20261121-open-in-app-cross-platform/task-back/impl-2.2.md` / `.log`（回执）

### 自审与遗留

- 无未完成标记、无桩、无占位实现；`git status` 只有上列两个新增源码文件（`.log` 被仓库 `.gitignore` 忽略）。
- 设计对齐：`DesktopEntry` 三字段与 `parseDesktopEntry` / `xdgDataDirectories` / `findDesktopEntry` 签名逐字照 design.md 的 DesktopEntries 章节；额外两件是本票票面要求的落点——`executableOf`（「先 TryExec 后 Exec」）与 `createDesktopIndex` + `DesktopEntriesInternals`（「一轮探测内只枚举一次的 desktop 索引归本票」，工厂命名与 2.1 `createRegistryView` 同构）。
- 沿用约定：`dirs` 一律是 **XDG 数据目录**，模块内拼 `applications/<desktopId>`；3.1 消费时勿再传 `applications` 目录。
- 登记给 8.1 的两条实现假设：①「枚举」按名册 desktopId 逐个 `exists` 探测（注入面没有 readdir，非真实目录遍历）；② 键名大小写不敏感是宽容取向（桌面规范为大小写敏感）。
