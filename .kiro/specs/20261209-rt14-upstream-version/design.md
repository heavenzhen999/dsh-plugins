# 设计文档

## Overview

`checkVersionConstantHome()` 现在的判定面是「非 `src/version.ts` 的文件里，导出的字符串字面量逐字等于本包 `package.json` 的 `version`」。条款语义面是「本包插件版本常量」，实现面却只有「一个数字串」，于是当某条依赖的声明版本与本包版本撞数时，上游版本常量被误判成本包版本常量——`dsh-figma-mcp` 的 `BRIDGE_VERSION = '0.6.0'`（`@figwright/mcp` 的锁定版本）就是这一类。

本次只做一件事：把判据面收回条款语义面。做法是在字面量比对上补一条**放行面**，判据的其余部分（工厂形态、文件面、消息、段归属）一字不动。

### Goals

- 误红归零：条款不变的红在 `pnpm check:all` 里消失，全量 9/9。
- 判据与条款同口径：条款正文、判定方式、门禁规范口径行三处都写出「只判本包插件版本」。
- 收窄可机械复现：两例负例（放行 / 仍报）都能用两条命令重放。
- 机械判定：放行面只依赖 `package.json` 的声明值，不依赖命名约定、注释、文件位置或人的书写习惯。

### Non-Goals

- 不改 `packages/dsh-figma-mcp` 的任何源码与常量（含 `package.json`）：`BRIDGE_VERSION` 保持 `'0.6.0'`，不派生、不搬迁。
- 不改其它条款、其它段、`pnpm check:all` 的步骤集。
- 不为「本包版本恰好与某依赖声明版本相同」的场景另设二次判据（见下文「已知代价」）。

## Boundary Commitments

### This Spec Owns

- `scripts/check-repo.mjs` 的 `checkVersionConstantHome()`：放行面与它的注释。
- `docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-14` 条款块（条款 / 判定方式 / 负例复验三行）。
- `docs/门禁规范.md` §1 的 `R-1-CM-RT-` 承载描述行里的口径补记。

### Out of Boundary

- `packages/**`（含 `dsh-figma-mcp` 的 `src/shared/config.ts` 与 `package.json`）。
- `scripts/lib/**`：本次不需要新的共享原语，`srcFiles()` / `readText()` / `add()` 够用。
- 其它条款的判定方式行、`docs/standards/README.md` 索引。

### Revalidation Triggers

- `listPackages()` 的元素形状变化（`pkg.pkg` 不再是 `package.json` 原文）→ 放行面的取值路径要跟。
- 条款 `R-1-CM-RT-14` 的语义面再变（例如扩到「数据格式版本号也管」）→ 本设计的放行面要重定。

## Architecture

### Existing Architecture Analysis

判定器是单遍扫描：`halves` 段逐包遍历 `srcFiles(pkg)`，对非 `src/version.ts` 的文件读全文，命中两种形态之一即报 `R-1-CM-RT-14`——`definePluginVersion(` 工厂形态，或字面量形态。字面量形态原先写成一条带 `package.json` 版本值的正则，等价于「文件里出现过这个数字串的导出」。

误报的根因是**判定面缺一维**：字面量只有一个值可比，而这个值在「本包版本」与「依赖声明版本」两个语料里可能同值。补的这一维不是「这个常量叫什么」，而是「这个值在别处是否也作为依赖声明出现」——后者是 `package.json` 里的事实，可以逐字比对。

### 口径抉择：A（比声明版本）vs B（再加同文件包名常量）

| 口径 | 判据 | 机械性 | 依赖书写习惯 |
| --- | --- | --- | --- |
| **A（采用）** | 字面量与本包 `dependencies` / `peerDependencies` 中某条依赖的**声明版本**逐字相同 → 视为依赖版本，放行 | 完全机械：只读 `package.json` 的两个字段 | 无。不要求同文件写包名常量，也不要求注释 |
| B（否决） | A 之上再加「同文件存在对应包名常量」（如 `BRIDGE_PACKAGE = '@figwright/mcp'`） | 半机械：需要把「字面量 ↔ 哪个依赖」的对应关系从同文件里猜出来 | 重。只有当作者恰好把包名也写成常量才放行；写成字符串实参、注释或别处引用即退回误报 |

**选 A，理由**：判据应当只依赖事实，不依赖书写风格。B 把「是否放行」绑在「作者有没有顺手写一个包名常量」上——同一份事实（依赖声明版本是 `0.6.0`）会因为写法不同而得到两种判定，这正是「靠命名/书写约定判定」的形态，规则面不接受。A 的输入只有 `package.json` 的两个字段，任何人重放都得到同一结果，且与条款语义（「上游版本的锁定值不是本包版本常量」）严格对齐。

**已知代价**：若某包的本包版本恰好等于某条依赖的声明版本，则「在非 `version.ts` 里导出本包版本」与「导出上游版本」在文本上不可分辨，A 会放行前者。这正是本条误报的成因，也是收窄的边界——判据不能从同一串字节里读出第二个语义。该代价写进条款的判定方式行后不再是隐藏行为；出现真违规时依靠「本包版本与依赖声明版本撞数」这一前提被破坏（版本演进通常自然破坏它）或人工复核兜住，不为它加二次判据（会重新引入误报）。

### 判定面变化（最小 diff）

1. 字面量正则从「锁定本包版本值」改为「取所有 `export const/let/var X = '<串>'` 的字面量」，由代码侧过滤，这样同一文件里既有依赖版本又有本包版本时能分别判。
2. 新增 `dependencyVersions`：`{ ...pkg.pkg.dependencies, ...pkg.pkg.peerDependencies }` 的值集合（只取 `string` 类型值，`workspace:*` / `catalog:` 这类非版本声明同样进集合但不会与本包版本同值）。
3. 命中条件：`match[2] === version && !dependencyVersions.has(match[2])`。

`devDependencies` 不进放行面：它是开发期依赖的声明，把它的版本当「上游/依赖版本」会放宽到不该放的地方（例如测试工具版本恰等于包版本），而条款语义的「上游」指运行期依赖的锁定值。这一取舍写进设计而不写进条款正文——条款正文只写判据面，实现细节留在判定方式行的「只比声明值」一句里。

### Technology Stack

Node ESM 脚本（`scripts/check-repo.mjs`），无第三方依赖；判定即 `node scripts/check-repo.mjs halves`。

## File Structure Plan

### Modified Files

| 路径 | 改动 |
| --- | --- |
| `scripts/check-repo.mjs` | `checkVersionConstantHome()` 的字面量比对加放行面，注释补口径；约 8 行净增 |
| `docs/standards/1-common-工程基线.md` | `R-1-CM-RT-14` 的条款正文加一句限定、判定方式加放行口径、负例复验加本次读数 |
| `docs/门禁规范.md` | §1 `R-1-CM-RT-` 行的承载描述补口径补记 |

### New Files

| 路径 | 用途 |
| --- | --- |
| `.kiro/specs/20261209-rt14-upstream-version/**` | 本 spec 四件 + `spec.json` + `task-back/` 复验读数 |

## System Flows

### 判定链（收窄后）

```
listPackages() → 逐包
  └ isShared? → 跳过（源码直出的共享库不适用）
  └ version = pkg.pkg.version
  └ dependencyVersions = Set(values(dependencies ∪ peerDependencies))
  └ 逐 srcFiles(pkg)
      └ 是 src/version.ts → 跳过（唯一合法出口）
      └ factory 形态（definePluginVersion(）→ 报
      └ 任一 export 字面量 === version 且 ∉ dependencyVersions → 报
      └ 否则 → 放行
```

### 负例复验的统一流程

两例都是「注入临时文件 → 跑本段 → 记读数 → 删文件」，临时文件不入提交：

1. **放行例（收窄生效）**：`packages/dsh-figma-mcp/src/shared/` 注入 `export const X = '0.6.0'`（= `@figwright/mcp` 的声明版本，与本包版本撞数）→ 期望 `halves` 段零命中、RC=0。
2. **仍报例（真违规没被放过）**：`packages/dsh-cost-panel/src/shared/` 注入 `export const Y = '0.14.0'`（= 本包版本，该包无声明成 `0.14.0` 的依赖）→ 期望 `halves` 段报 1 处、RC=1，条目落在注入文件上。

两例选不同包不是随手：`dsh-figma-mcp` 的包版本与依赖声明版本同值，在它身上无法构造「真违规」样本（同值即不可分辨）；`dsh-cost-panel` 版本 `0.14.0` 与两处依赖声明均不同值，是干净的对照面。

## Requirements Traceability

| 需求 | 落点 |
| --- | --- |
| 需求 1（条款正文 / 判定方式 / 负例复验） | `docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-14` 块 |
| 需求 2（判据放行面） | `scripts/check-repo.mjs` 的 `checkVersionConstantHome()` |
| 需求 3（全量 9/9 与元断言） | 收口验证：`pnpm check:all`、`pnpm check:standards`、`pnpm check:gate` |
