---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## Task Brief

- 范围：`packages/dsh-open-in-editor/src/behaviors/core/windows-registry.ts`（新）+ `tests/behaviors/windows-registry.spec.ts`（新）。
- 验收标准：
  1. `parseRegistryDump` 纯解析（无 IO）：按值类型列（`REG_SZ` / `REG_EXPAND_SZ`）切分值行；默认值标签按「括号包裹」归一为 `(Default)`，不匹配任何本地化文案；键路径按反斜杠分段并作完整键保留；兼容 CRLF。
  2. `createRegistryView` 三条根（本机 App Paths / 用户 App Paths / 卸载记录）在一次视图内每条根只 `run` 一次，`appPaths()` / `installRecords()` 惰性且按视图复用；`run` 走注入面。
  3. `appPaths()` → `Map<小写 exe, 路径>`（用户级覆盖系统级）；`installRecords()` → `Map<小写 displayName, InstallRecord>`，`DisplayIcon` 去 `,<index>`、`InstallLocation` 去引号与尾分隔符（供「安装目录 + 相对启动器」拼接）。
  4. `reg.exe` 失败 → 对应视图空表、不抛错、不重试；非 win32 平台不跑子进程。
- 完成定义：三个必备用例（非英文默认值标签命中 / 安装目录 + 相对启动器 / 图标索引剥除）+「同一次视图内三条根各只查询一次」计数断言全绿；类型检查零新增错误；`fmt:check` 通过。
- 设计约束：接口签名照 design.md:466-483（`RegistryInternals` / `InstallRecord` / `parseRegistryDump` / `createRegistryView` / `WindowsRegistryView`），不自创；解析函数不接 `child_process`；不改名册 / tasks.md / design.md；不建提交。
- 验证方式：单文件 vitest（RED/GREEN）、`pnpm -C packages/dsh-open-in-editor test`（全包，记录失败条数与基线 67 对比）、`pnpm -C packages/dsh-open-in-editor typecheck`（基线 26 条）、`pnpm fmt:check`。

## 变更摘要

1. 新增 `packages/dsh-open-in-editor/src/behaviors/core/windows-registry.ts`：`parseRegistryDump` 纯解析（按 `REG_SZ`/`REG_EXPAND_SZ` 类型列切分、默认值标签按括号包裹归一为 `(Default)`、键路径按反斜杠分段、CRLF/LF 等价、`REG_EXPAND_SZ` 保留原文）+ `createRegistryView`（三条根各记忆化一次、两个视图惰性共享、失败降级空表不重试、非 win32 零子进程）。
2. `appPaths()` 合并两条根且用户级覆盖系统级（需求 1.1）；`installRecords()` 键为小写 `displayName`，`InstallLocation` 去引号与尾分隔符（供拼相对启动器），`DisplayIcon` 剥 `,<index>`。
3. 新增 `tests/behaviors/windows-registry.spec.ts`（15 条）：非英文默认值标签中/日/德命中、安装目录 + 相对启动器、图标索引剥除、三条根各查询一次、两条惰性、失败降级、非 win32。
4. 零新增红点：全包 67 failed 与基线逐位相同（基线为移走本票两文件后同命令实测），新增 15 条全过；typecheck 26 条不变且本票文件 0 条；`fmt:check` 通过。

## 证据明细

| 命令 | RC | 结果 | 日志 |
|---|---|---|---|
| `CI=true pnpm -C packages/dsh-open-in-editor exec vitest run tests/behaviors/windows-registry.spec.ts --maxWorkers=1`（RED，实现前） | 1 | 1 suite failed，`Cannot find module '../../src/behaviors/core/windows-registry.ts'` | task-back/impl-2.1.log |
| 同命令（GREEN） | 0 | 15 passed (15) | 同上 |
| `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` | 1 | 67 failed / 484 passed（551） | 同上 |
| 同命令（基线核对：移走本票两文件） | 1 | 67 failed / 469 passed（536） | 同上 |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 2 | 26 条（= 基线），本票两文件 0 条 | 同上 |
| `pnpm fmt:check` | 0 | All matched files use the correct format | 同上 |

- 基线口径说明：控制器给的「67 failed / 536 passed」中 536 实为**测试总数**；本票前实测 67 failed / 469 passed（536 总），本票后 67 failed / 484 passed（551 总）——失败集合逐位不变、新增 15 条全过，即零新增红点。
- 关键断言（可证伪性）：「同一次视图内三条根各只查询一次」用计数假 `run` 断言 `calls.length === 3` 且 HKLM App Paths / HKCU App Paths / Uninstall 各 1 次（两个视图各调两次后仍 3 次）；惰性与失败不重试各自另有断言。

### 逐条验收标准核实

1. **按值类型列匹配**：用例「只认 REG_SZ / REG_EXPAND_SZ 列」——`SystemComponent REG_DWORD` 不进值表；`REG_EXPAND_SZ` 原文保留。
2. **默认值标签按括号包裹归一，不依赖本地化文案**：用例「默认值标签按括号包裹归一：中文 / 日文 / 德文都命中 (Default)」——`(默认)`、`(既定)`、`(Standard)` 三份 dump 均经归一后命中 `(Default)`，且原标签键不存在。
3. **键路径按反斜杠分段、兼容 CRLF**：用例「键路径按反斜杠分段：父子键各自成键」+「CRLF 与 LF 解析结果一致，值不带回车残留」（两 Map 逐项相等）。
4. **一次探测内注册表只读一次**：`createRegistryView` 内 dump 以根为键记忆化、两个视图共用；用例「三条根各只查询一次」直接计数。
5. **三类必测项**：非英文默认值标签（上条）、安装目录 + 相对启动器（`installLocation` + `\bin\studio64.exe` 拼出期望启动器）、图标索引剥除（`...,\studio64.exe,0` → 无 `,0`）。

### 代码路径清单（仅新增，无越界改动）

- `packages/dsh-open-in-editor/src/behaviors/core/windows-registry.ts`（新，281 行）
- `packages/dsh-open-in-editor/tests/behaviors/windows-registry.spec.ts`（新，15 条）
- `.kiro/specs/20261121-open-in-app-cross-platform/task-back/impl-2.1.md` / `.log`（回执）

设计对齐：接口签名逐字照 design.md:466-483；无 IO（本文件不 import `node:child_process`，子进程只经注入面 `RegistryInternals.run`）；未改名册、`tasks.md`、`design.md`；未建 git 提交。

### 自审与遗留

- 无 TBD / TODO / FIXME / 桩。
- `git status`：仅上列 3 个未跟踪新增文件。
- CONCERNS：
  1. design 写输出键为「displayName 前缀」，实际不可能在解析前知道前缀，故键取**小写完整 displayName**，前缀匹配由消费方（3.1 的 `install-record` 定位器）用 `startsWith` 做——语义等价，消费方需按此接线。
  2. design 前置条件写「非 win32 不实例化」，实现额外在视图内守卫（非 win32 两视图空表、零子进程），给 `RegistryInternals.platform` 一个真实消费点；装配时仍应按平台只建 win32 视图。
  3. 卸载记录根按票面只查 HKLM 一条（`...\Windows\CurrentVersion\Uninstall`）；WOW6432Node 与 HKCU 卸载记录不在本票三条根内，如需求 1.1 后续需要用户级 `install-record` 行，另立票。
