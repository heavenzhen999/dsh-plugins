---
VERDICT: APPROVED
TASK: 2.2
ROUND: 1
---

# 评审 · 2.2 (P) Linux 桌面启动项解析

## 核查摘要

**机械检查（全部由评审自己跑，不采信实现者报告）**

| 检查 | 命令 | 结果 |
|---|---|---|
| 单文件用例 | `CI=true npx vitest run tests/behaviors/desktop-entries.spec.ts --maxWorkers=1` | RC=0，25 passed |
| 全包用例（含新文件） | `CI=true npx vitest run --maxWorkers=1` | RC=1，67 failed / 509 passed（576），14 failed 文件 |
| 全包用例（排除新文件＝基线复现） | 同命令加 `--exclude tests/behaviors/desktop-entries.spec.ts` | RC=1，67 failed / 484 passed（551），14 failed 文件 |
| 失败文件集 diff | 上两跑的失败文件清单 | **逐位相同**（14 文件，`FAILSET_IDENTICAL`）；通过数 +25 = 新增用例数 |
| 类型检查 | `pnpm -C packages/dsh-open-in-editor typecheck` | RC=2，26 条（＝基线）；`grep desktop-entries` 命中 0 |
| 格式门 | `pnpm fmt:check` | RC=0（568 文件） |
| Lint | `pnpm lint` | RC=0 |
| 占位标记 / 密钥 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'`、密钥模式 | 两文件 0 命中 |
| 边界 | `git diff --stat` + `git status --porcelain` | tracked 改动为空；仅 3 个未跟踪新增：impl 回执 + 2 个新文件。名册 / `design.md` / `requirements.md` / 2.1 的 `windows-registry.ts` 均未动 |
| 解析层无 IO | `grep -nE '^import \|require\(\|node:fs\|node:child_process'` | 0 命中（实现文件零 import） |
| RED 阶段证据 | `task-back/impl-2.2.log:2626`（实现前 `Cannot find module`）、`:2672`（GREEN 25 passed）、`:2767`（去缓存后 3 failed） | VERIFIED（模块缺失型 RED 较弱，但有变异 RED 补强） |

**零新增红点**：基线 67 failed 由我用「排除新 spec」复现，与含新文件的一跑失败文件清单完全一致；新增模块无任何既有文件 import（`grep -rn desktop-entries src/ tests/` 只命中它自己与自身 spec），不可能向既有用例注入新红。

**签名逐字对照（design.md:489-520）**：`DesktopEntry{exec,tryExec,icon}`（均 `readonly ... | null`）、`parseDesktopEntry(text: string): DesktopEntry`、`xdgDataDirectories(env: Readonly<Record<string,string|undefined>>): readonly string[]`、`findDesktopEntry(desktopId: string, dirs: readonly string[], exists: (path: string) => boolean): Promise<string | null>` —— 四个导出与设计逐字一致。
额外三件 `executableOf` / `createDesktopIndex` / `DesktopEntriesInternals`+`DesktopIndex` 为 design 未声明的实现细节，但**都由票面正文要求**：前者对应「先 `TryExec` 后 `Exec`」（design.md:385 亦将该口径挂在 `desktop` kind 上），后者对应「一轮探测内只枚举一次的 desktop 索引归本票」；命名与 2.1 `createRegistryView` 同构。判定：属必要的实现细节，非自创接口，也未替换 design 强制项。

**解析实测（自造 24 条探针，直接 `node` 导入实现，跑完即删）**：带引号路径 + 尾随 `%F`、四种占位符（含参数位与引号内）、`env VAR=x VAR2=y cmd`、`env /opt/ed`（无赋值）、`TryExec=code`（非绝对路径原样返回）、`TryExec` 带参数、重复键后者覆盖、值内 `#`、整行注释、行尾 `\` 续行、`[Desktop Action]` 组不污染、`Icon=` 原值、CRLF、TAB 分隔、空引号首 token、无组头 / 值在组前、`[desktop entry]` 小写组、XDG 各类取值（缺省 / 尾斜杠 / 全相对 / 前导空）—— **19 条符合预期**；5 条不符见 FINDINGS 1、4 与下文「退化输入」，均不在票面要求内。

**不变量可证伪性实测（变异 + 还原）**：删掉 `createDesktopIndex` 的 `located` 记忆化 → 恰好 3 条计数断言红（重复取 / 未命中只探一轮 / 读取失败不重试），按 `cp` 备份还原后 `cmp` 逐字节一致、复跑 25 passed。「一轮探测内只枚举一次」不是恒真断言。

## FINDINGS

1. `Suggestion` — `env` 前缀只识别「紧邻的 `VAR=`」，不认选项与引号值：实测 `Exec=/usr/bin/env -u X /opt/ed` → `-u`、`Exec=env -i /opt/ed` → `-i`、`Exec=env A="x y" /opt/ed` → `Ax y`、`Exec=env env A=1 /opt/ed` → `env`。票面与 design.md:497 只要求 `env VAR=x cmd`，故**不构成违约**；但真实 `.desktop` 里这几种写法一旦出现，得到的是点不开的行（需求 2.1 的反向）。建议：本票或 3.1 接线时跳过 `-` 开头的 env 选项并按引号还原赋值；做不到就在 tasks.md Implementation Notes / `docs/limits` 作为已知缺口登记（8.1）。
2. `FYI` — CONCERN ② 成立且**不可在本契约内消除**。`EditorInternals`（`editors.ts:75-97`）只有 `exists`/`readFile`/`run`/`home`，无 readdir；而 design.md:499、511-515 本身就把 desktop 查找定义为 `findDesktopEntry(desktopId, dirs, exists)`（按 id 逐个 `exists`）。因此 design.md:444 的「desktop 目录只枚举一次」按字面不可实现，本票交付的「按 id 记忆化索引」是可达上限。属规格措辞与已批准契约的不一致，**不是本票缺陷**；须在 8.1 登记，并由控制器把该假设写进 tasks.md Implementation Notes（2.1 有先例 :179），不要只留在回执里。
3. `FYI` — CONCERN ① 可接受。`dirs` 收 XDG 数据目录、模块内拼 `applications/<desktopId>`，与 design.md:498-499 的签名形状自洽（`findDesktopEntry` 收的是 data dirs）；3.1 接线时勿再传 `applications` 目录。
4. `FYI` — CONCERN ③ 可接受，但登记要不全：键名大小写不敏感是宽容取向（桌面规范为大小写敏感），实现**连组名也放宽**（实测 `[desktop entry]` 仍命中 `Exec`）。后果仅是非标准文件被误认，无害；8.1 登记时把「组名亦放宽」一并写明。
5. `FYI` — `executableOf` 是纯文本优先（`tryExec ?? exec`），不做 TryExec 存在性校验，与 design.md:385「`TryExec` 优先，否则 `Exec`」的字面读法一致。风险落给 3.1：若 TryExec 陈旧而 `Exec` 可用，3.1 的「已验证启动目标」会把整行判掉（需求 2.1 反向）。3.1 应在 TryExec 目标不存在时回落 `Exec`（或让该 helper 收 `exists`）。
6. `Suggestion` — `xdgDataDirectories` 对 `XDG_DATA_HOME` 的尾随斜杠不归一，而 `HOME` 分支做了归一：实测 `{XDG_DATA_HOME:'/opt/h/'}` → `['/opt/h/']`，`{HOME:'/home/me/'}` → `['/home/me/.local/share']`。`findDesktopEntry` 内部会去尾斜杠，故当前无功能后果；但任何直接用 dirs 拼接的消费方（6.2 图标目录）会得到 `//`，建议在 `appendDirectory` 统一 strip。
7. `FYI` — 退化输入两条各有实测、均不影响已批准的验收面：`Exec=%f /opt/ed` 取到 `/opt/ed`（首 token 只是占位符时跳到下一 token；该写法本身不符合桌面规范，而 `Exec=%f` 单独出现已由用例钉死为 `null`）；行尾 `\` 续行不被拼接（桌面规范的键值没有续行语义，且实测结果仍为 `/opt/ed`，无副作用）。

## REMEDIATION

无（APPROVED）。FINDINGS 1、6 为建议项，可在本票收口前或 3.1 接线时择机处理，不阻断接受；FINDINGS 2、4、5 需在 tasks.md Implementation Notes 与 8.1 落实；FINDINGS 3、7 为接线提示。

## SUMMARY

`.desktop` 纯解析 + XDG 查找 + 一轮 pass 索引都在 DesktopEntries 边界内，design 的四个契约逐字实现（索引与 TryExec 谓词是票面要求的实现细节），四类必测全绿、关键计数断言经变异实测可证伪，失败集与基线逐位相同、typecheck/fmt/lint 零新增红点。
