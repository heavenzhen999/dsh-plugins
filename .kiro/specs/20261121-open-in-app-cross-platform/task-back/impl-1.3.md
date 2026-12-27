---
STATUS: DONE
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.md
---

> RC:0 = 本票验收命令（名册单测）末次重跑退出码。包级 `test` / `typecheck` 仍红属 1.5 登记的预期中间态，
> 与 1.2 基线同数（67 failed / 26 条 TS 错误），零新增红点见「包级回归」。

## 变更摘要

- `shared/editor-catalog.ts`：26 行落 `win32` 链，链序 = 注册表（`app-paths` / `install-record`）→ 固定路径（`scan` / `file`）→ `cli` 命令名兜底；`cli` 恒为链末。
- 8 行不声明 `win32`（无 Windows 发行版）：`finder` / `xcode` / `iterm`（macOS）、`filemanager` / `gnometerminal` / `konsole`（Linux）、`kitty` / `ghostty`（macOS + Linux）——排死候选无意义，认不出即不显示（需求 1 第 3 条）。
- 系统打开器行：`explorer` = `[{ kind: 'cli', name: 'explorer' }]`（design.md:387/448「无 bundle 可定位的打开器型行走 cli」）。
- design.md kind 表点名的代表行逐条命中：`vscode`→`app-paths`、`androidstudio`→`install-record`、`intellij`→`scan`、`sublimetext`→`file`、`explorer`→`cli`。
- 名册基数仍 34；`id` / `group` / `args` / `darwin` / `linux` 一字未动；未改 `tasks.md` / `design.md`；未提交。
- 单测新增 7 条（同一 describe 块），其中「链序」与「代表行链首/链末」是可证伪断言（实测 RED 见下）。

## 证据明细

### Task Brief（规程第 1 步）

| 项 | 内容 |
|---|---|
| 验收标准 | ① 名册单测断言「每项 Windows 链非空」；② 名册单测断言「链序符合『注册表优先、固定路径次之、命令名兜底』」；③ 每 kind 至少被一行使用（`app-paths`/`install-record`/`scan`/`file`/`cli`）；④ `explorer` 用命令名；⑤ 名册仍 34 项、`args` 白名单不扩 |
| 完成定义 | `tests/shared/editor-catalog.spec.ts` RC=0；新增断言能红（有 RED 证据）；包级红点零新增 |
| 设计约束 | design.md:303-395（kind 表 :375-389、逐项链 :391、不变量 :394-395）、:387（cli 用于打开器型行）、:448（explorer 走 cli）；需求 1.1、1.2 |
| 验证方式 | `CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1`（包内）；`pnpm -C packages/dsh-open-in-editor test`；`pnpm -C packages/dsh-open-in-editor typecheck`；`pnpm fmt:check` |

### RED（先失败）

命令：`CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1` → **RC=1，5 failed | 34 passed (39)**
失败项（全部因名册尚无 `win32` 链）：

1. 每条 Windows 行都声明了非空 win32 链，且声明集合与名册顺序逐项相等
2. 链序：注册表在前、固定路径次之、命令名兜底
3. design.md 点名的 Windows 代表行真用上对应 kind，且注册表在链首、命令名在链末
4. 每个被用于 Windows 的定位器种类都有代表行，且不混入 macOS / Linux 专用种类
5. 系统打开器行（资源管理器）用命令名定位

另 2 条新断言此时「空过」（`macOS / Linux 专属行不声明 win32 链`、`注册表行给出带扩展名的 exe 名…`）——它们在数据落地前恒真，落地后成为数据质量守卫。

### GREEN（后通过）

- `CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1` → **RC=0，39 passed (39)**
- oxfmt 改写后重跑同一命令 → **RC=0，39 passed (39)**

### 可证伪性（顺序断言为何不是空话）

链内首命中即赢，数组顺序即优先级：把任一行里的 `cli` 挪到 `app-paths` 之前、或把 `file` 挪到 `app-paths` 之前，`WIN32_KIND_RANK` 的单调性断言立刻红；`vscode` 另有逐项钉死 `['app-paths','file','cli']`。为避免「链里根本没有两种 kind、顺序断言空洞」，另断言多环链行数 > 19（实测 24/26）。

### 逐条验收标准核实

| 标准 | 落地断言 | 结果 |
|---|---|---|
| 每项 Windows 链非空 | 声明集合 ≡ `EXPECTED_WIN32_IDS`（26 项、名册顺序）且每链 `length > 0` | ✓ |
| 链序「注册表优先、固定路径次之、命令名兜底」 | 每链 kind 的 rank 单调不减（`app-paths`/`install-record`=0，`scan`/`file`=1，`cli`=2），且链末恒为 `cli` | ✓ |
| 每 kind 有使用者 | `used` 集合 ≡ `WIN32_KINDS`（5 种）且各至少 1 行 | ✓ |
| `explorer` 用命令名 | `win32ChainOf('explorer')` ≡ `[{kind:'cli',name:'explorer'}]` | ✓ |
| 名册仍 34 项 | 既有 `名册恒为 34 项且冻结` / 键集 ≡ 名单 仍绿 | ✓ |
| `args` 白名单 | 未新增参数形态，既有逐元素白名单用例仍绿，未改弱 | ✓ |
| 需求 1.1（未进 PATH 也能出现） | 每行首端为注册表定位器（`app-paths`/`install-record`），`cli` 只在末尾兜底 | ✓ |
| 需求 1.2（多来源只出一行） | 名册层只声明链、不做去重；同来源命中即止由链内首命中保证，行级去重归 3.1/6.1 | ✓（本层无重复行） |

### 包级回归（中间态）

- `pnpm -C packages/dsh-open-in-editor test` → **RC=1，67 failed | 458 passed (525)** = 1.2 登记的 67 基线。
- `diff 基线失败清单(A) 基线失败清单(B)`：基线那一次（72 条，含本票 5 条 RED）→ 现在 67 条，**差异只有本票 5 条 RED 消失，零新增**。
- `pnpm -C packages/dsh-open-in-editor typecheck` → **RC=2，26 条 error TS** = 基线同数；其中 5 条提到 `editor-catalog` 的均为 `TERMINAL_ROW_ID` 已退役的消费方（`app-labels.ts`、`visible-editors.ts` 及其两个测试），承接票 6.1 / 6.3，非本票引入。
- 承接票（红点归属）：4.1 / 4.2 / 5.1 / 5.2 / 6.1 / 6.3。
- 格式门禁：`pnpm fmt:check` 首跑 RC=1（本票 2 文件）→ `oxfmt --write` 两文件 → **RC=0**（564 文件全通过）。

### 代码路径清单

- `packages/dsh-open-in-editor/src/shared/editor-catalog.ts:165-509` 区间的 `EDITOR_SPEC_LIST`：每项新增 `win32` 键（首条 `win32` 在 :174 `explorer`，:185 起为多环链）；`win32` 键共 26 处；:156-166 的链声明注释同步改写（1.3 落 win32、1.4 落 linux、8 行不声明 win32 的原因）。
- `packages/dsh-open-in-editor/tests/shared/editor-catalog.spec.ts:493-619`：`WIN32_KIND_RANK` / `WIN32_KINDS` / `NON_WIN32_IDS` / `EXPECTED_WIN32_IDS` / `WIN32_KIND_REPRESENTATIVES` / `win32ChainOf` 与 `describe('editor-catalog · Windows 定位器声明…')`（:543）7 条断言。

### 命令原始输出

`task-back/impl-1.3.log`（基线、RED、GREEN、包级回归、格式门禁各段）。

## CONCERNS

1. **链数据的真实性边界**：注册表 exe 名与「机器级固定路径」按各编辑器常见安装形态填写，未在 Windows 真机核验。真机边界属 design.md 测试矩阵已登记的豁免，7.1 会补「Windows / Linux 的发现与图标未在真实设备上验证」。`windowsterminal` 只有 `cli` 一环（Store 应用别名恒在 PATH 上，无机器级固定路径可写）。
2. **8 行不声明 win32 的取舍依据**：spec 未逐行点名排除集，本票按「该编辑器有无 Windows 发行版」判断并在测试里显式钉住（`NON_WIN32_IDS`）。若 3.1/3.2 的解析矩阵需要这些行在 win32 上有声明，属数据补充、不涉及模型改动。
3. 本票未引入新参数形态，`args` 白名单无需扩；`explorer.exe <path>`、`wt -d <path>`、`git-bash` 均落在既有白名单形态内。
