# 设计文档

## Overview

**Purpose**：让插件包可以合法导出 `./locale/*.json` 并把 `locale` 目录纳入 `files`，从而解除宿主读取展示元数据时的门禁阻塞。
**Users**：维护本仓门禁与条款的人，以及后续功能面 spec `20261215-plugin-display-meta` 的实现者。
**Impact**：修订 `R-1-CM-RT-2` 与 `R-1-CM-RT-10` 两条框架层条款及其 `scripts/check-repo.mjs` 判据与负例复验；不改任何包的清单与 locale 文件。

### Goals

- `R-1-CM-RT-2` 放行 `./locale/*.json` 资源导出键且校验其目标值，不把它当产物键要求 `types` / `default`。
- 包根存在 `locale/` 目录时要求声明 `./locale/*.json`，不存在时不要求；未知键与既有产物键校验不变。
- `R-1-CM-RT-10` 的 `files` 允许集加入 `locale`，其余禁止项保持不变。
- 条款正文、判定方式、负例复验与判据同批一致；`pnpm check:all` 保持 9/9。

### Non-Goals

- 不落地八包 `locale/*.json`、`package.json` 改动、断言与宿主 3081 实测（归 `20261215-plugin-display-meta`）。
- 不强制所有插件包声明展示名，不校验 `meta.title` / `meta.description` 内容，不做 `files` 完整性检查。
- 不改宿主代码、设计稿、版本发布或旧 spec 的规格产物。

## Boundary Commitments

### This Spec Owns

- `docs/standards/1-common-工程基线.md` 中 `R-1-CM-RT-2` 与 `R-1-CM-RT-10` 的条款正文、判定方式、负例复验。
- `scripts/check-repo.mjs` 的 `package-json` 段中与上述两条条款对应的判据（locale 资源键允许集、目标校验、条件必齐、`files` 允许集）。
- 两条条款的注入式负例复验证据（写入条款负例复验段）。

### Out of Boundary

- 八包 `locale/zh.json` / `locale/en.json` 内容、八包 `package.json` 的 `exports` / `files` 实际改动、功能断言与打包检查——由 `20261215-plugin-display-meta` 承接。
- `files` 完整性校验、所有包强制展示名条款、locale 元数据内容校验。
- 宿主实现、图标 `./icon`、详情文档、设计稿、README / `docs/limits` 与版本 lockstep。
- 旧 spec `20261214-config-page-design-alignment` 的规格产物改写；其需求 12 的延后记录保留。

### Allowed Dependencies

- 既有 `scripts/check-repo.mjs` 的 `package-json` 段与 `add(clause, file, message)` 报告器、`SEGMENTS` 入口。
- `scripts/lib/repo.mjs` 的包清单与路径助手：`listPackages()`、`hasClientHalf()`、`dirExists()`、`fileExists()`。
- 仓库现行规则文档 `docs/规范维护.md`、`docs/门禁规范.md` 与 `docs/standards/1-common-工程基线.md`；无新增第三方依赖。

### Revalidation Triggers

- 宿主 locale 元数据入口路径或导出键形态变化（如不再使用 `./locale/*.json`）。
- 包形态分档（`hasClientHalf` / `dsh.bundle`）或 `exports` 产物键集发生变化。
- `files` 允许集需要再次增删，或功能面 spec 决定增加 `files` 完整性门禁。
- `scripts/check-repo.mjs` 的 `package-json` 段职责或报错消息形态调整。

## Architecture

### Existing Architecture Analysis

`scripts/check-repo.mjs` 是单脚本门禁，`package-json` 段由 `checkPackageJson()` 实现并注册在 `SEGMENTS` 中；它遍历 `scripts/lib/repo.mjs` 的 `listPackages()`，按 `pkg.isShared` 与 `hasClientHalf(json)` 分档判定 `exports`，并在末尾按硬编码允许集判定 `files`。所有违规通过 `add(条款编号, 文件, 消息)` 统一输出，退出码由门禁主流程决定。本 spec 沿用它，不新增门禁段或新模块。

### Architecture Pattern & Boundary Map

**Architecture Integration**：
- 选定模式：在既有 `package-json` 判定函数内扩展局部校验，保持单一门禁入口。
- 领域/功能边界：规则文本归 `docs/standards/1-common-工程基线.md`；判据归 `scripts/check-repo.mjs`；二者在同一提交内保持一致。
- 保留的既有模式：`add()` 输出一行一处违规、`expectedKeys` 分档、产物键 `types` / `default` 双键循环、`files` 白名单循环。
- 新组件的理由：无新组件；只增加常量与分支。
- Steering 符合度：不引入抽象层、不加依赖、不扩大条款职责；`docs/规范维护.md` §2.4 的条款就地修订与 `docs/门禁规范.md` §2 的负例要求。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 门禁脚本 | Node.js ESM（`scripts/check-repo.mjs`） | 执行 package-json 判定并输出违规行 | 无新增依赖 |
| 规则文档 | Markdown（`docs/standards/1-common-工程基线.md`） | 承载条款、判定方式与负例复验 | 受 `check-standards` 元断言检查 |
| 验证 | `node scripts/check-repo.mjs`、`node scripts/check-standards.mjs`、`pnpm check:all` | 正向通过与负例复验 | 验收输出 ≤40 行 + 退出码 |

## File Structure Plan

### Directory Structure

```
docs/standards/
└── 1-common-工程基线.md        # 修改：R-1-CM-RT-2、R-1-CM-RT-10 条款/判定方式/负例复验
scripts/
└── check-repo.mjs              # 修改：checkPackageJson() 的 locale 资源键与 files 允许集判据
```

### Modified Files

- `docs/standards/1-common-工程基线.md` — 改写 `R-1-CM-RT-2` 的 exports 键集口径（加入资源导出键 `./locale/*.json` 与 `locale/` 目录存在时的必齐条件），改写 `R-1-CM-RT-10` 的 `files` 允许集（加入 `locale`）；同步两条条款的判定方式与负例复验消息段，保留既有原口径括注。
- `scripts/check-repo.mjs` — 在 `checkPackageJson()` 内增加 locale 资源键常量、允许键集与目标校验、`locale/` 目录存在时的必齐检查，并把 `locale` 加入 `files` 允许集；不改其他段、不改输出格式。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 数据 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 合法 `./locale/*.json` 不误报 | Package Manifest Gate | `LOCALE_EXPORT_KEY`、允许键集 | package-json 判定 |
| 1.2 | 资源键不要求 `types`/`default` | Package Manifest Gate | 产物键循环仅遍历 `productKeys` | package-json 判定 |
| 1.3 | 目标值必须是 `./locale/*.json` | Package Manifest Gate | 目标校验分支 + `add('R-1-CM-RT-2', ...)` | package-json 判定 |
| 1.4 | 既有产物键约束不变 | Package Manifest Gate | `productKeys` 双键校验 | package-json 判定 |
| 1.5 | 未允许键仍被拒绝 | Package Manifest Gate | 允许键集与未知键分支 | package-json 判定 |
| 2.1 | 有 `locale/` 目录时必须声明导出键 | Package Manifest Gate | `dirExists` 条件 + `add('R-1-CM-RT-2', ...)` | package-json 判定 |
| 2.2 | 无 `locale/` 目录时不强制 | Package Manifest Gate | `dirExists` 条件分支 | package-json 判定 |
| 3.1 | `files` 允许 `locale` | Package Manifest Gate | `allowed` 集合追加 `locale` | package-json 判定 |
| 3.2 | `files` 其他违规项不变 | Package Manifest Gate | `allowed` 集合其余项不变 | package-json 判定 |
| 4.1 | `R-1-CM-RT-2` 条款同步 | Standards Clauses | 条款正文 | 文档修订 |
| 4.2 | `R-1-CM-RT-10` 条款同步 | Standards Clauses | 条款正文 | 文档修订 |
| 4.3 | 判定方式与负例复验同步 | Standards Clauses、Package Manifest Gate | 判定方式段、负例复验段、`add` 消息 | 注入式复验 |
| 5.1 | `check:all` 保持 9/9 | Package Manifest Gate、Standards Clauses | 无新增违规 | 门禁全量运行 |
| 5.2 | 输出形态与退出码不变 | Package Manifest Gate | `add()` 输出行、`SEGMENTS` 退出码 | 门禁运行 |
| 5.3 | 改动限于规则面 | 文件结构计划 | 仅 `docs/standards/**` 与 `scripts/**` | 提交范围检查 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| Package Manifest Gate | 门禁 / `scripts/check-repo.mjs` | 判定 package.json 的 locale 导出与 files 允许集 | 1.1–1.5、2.1–2.2、3.1–3.2、4.3、5.1–5.2 | `scripts/lib/repo.mjs` 助手（P0）、`add()` 报告器（P0） | State |
| Standards Clauses | 规则文档 / `docs/standards` | 承载修订后的条款、判定方式与负例复验 | 4.1–4.3、5.3 | `docs/规范维护.md` §2.4（P1） | 文档 |

### 门禁层

#### Package Manifest Gate

| 字段 | 细节 |
| ---- | ---- |
| Intent | 在既有 `package-json` 段内放行并校验 locale 资源导出键与 `files` 的 `locale` 允许项 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 3.1, 3.2, 4.3, 5.1, 5.2 |

**Responsibilities & Constraints**

- 维护 locale 资源键常量与两个集合：必齐键集（现有分档：产物键 + `./src/*` + `./package.json`）与允许键集（必齐键集 + `./locale/*.json`）。
- 对非共享包：`exports['./locale/*.json']` 若存在，值必须严格等于 `'./locale/*.json'`，否则报 `R-1-CM-RT-2`；若包根存在 `locale/` 目录且该键缺失，报 `R-1-CM-RT-2`。
- `./locale/*.json` 不进入产物键 `types` / `default` 双键校验；产物键与未知键判定沿用既有分支。
- `files` 允许集固定为 `lib`、`cordis.patch.yml`、`README.md`、`assets`、`SKILL.md`、`locale`；不检查 locale 文件内容与完整性。
- 所有命中通过 `add('R-1-CM-RT-2' | 'R-1-CM-RT-10', file, message)` 输出一行；不改变门禁退出码逻辑。

**Dependencies**

- 入向：`scripts/lib/repo.mjs` — `listPackages()`、`hasClientHalf()`、`dirExists()`、`fileExists()`（P0）。
- 入向：`scripts/check-repo.mjs` 的 `add()` 与 `checkPackageJson()` 既有分档（P0）。
- 外部：无。

**Contracts**：State

**Implementation Notes**

- 判定数据：
  - `LOCALE_EXPORT_KEY = './locale/*.json'`
  - `LOCALE_TARGET = './locale/*.json'`
  - 缺失消息：`` `exports` 缺 ./locale/*.json 键（存在 locale/ 目录时须导出） ``
  - 目标错误消息：`` `exports["./locale/*.json"]` 指向 ${String(target)}，必须为 ./locale/*.json ``
- 校验：不改 `pkg.isShared` 分支；共享库不入 locale 判定；纯 Node 侧包的 `./client` 处理保持原样。
- 风险：不得把 `./locale/*.json` 加入 `productKeys`，否则误触发双键校验；不得放宽 `expectedKeys` 的产物键必齐条件。

### 规则文档层

#### Standards Clauses

| 字段 | 细节 |
| ---- | ---- |
| Intent | 让条款、判定方式与负例复验准确描述并对应门禁判据 |
| Requirements | 4.1, 4.2, 4.3, 5.3 |

**Responsibilities & Constraints**

- `R-1-CM-RT-2` 条款正文写明：`exports` 允许资源导出键 `./locale/*.json`（指向自身），不要求 `types` / `default`；包根存在 `locale/` 目录时必须声明该键；双侧包/纯 Node 侧包的产物键集及共享库分支保持既有口径；保留原口径括注并按 §2.4 加修订说明。
- `R-1-CM-RT-10` 条款正文写明 `files` 允许项包含 `locale`，其余禁止项不变。
- 两条条款的判定方式段写明上述条件判定与消息形态；负例复验段更新为本次实测消息（含注入 → 失败 → 恢复 → 通过）。
- 不改条款编号、不新增条款、不改索引与 `docs/门禁规范.md` 的归属表。

**Dependencies**

- 入向：`docs/规范维护.md` §2.4 与 `docs/门禁规范.md` §2（P1）。
- 出向：`docs/standards/1-common-工程基线.md` 自身（无外部依赖）。

**Contracts**：无（文档）。

**Implementation Notes**

- 条款正文保持「机械判定。」首句；负例复验消息段与 `scripts/check-repo.mjs` 的实际输出逐字一致。
- 原口径括注保留，新增修订说明写在同一条目内，不另起条款。

## Error Handling

### Error Strategy

门禁命中违规时继续沿用 `add()` 收集并按行输出 `<文件>: <条款编号>: <消息>`，命令以退出码 1 结束；无违规时以退出码 0 结束。定向校验使用 `dirExists()` / 属性访问，不抛异常；不引入新的错误类型。

### Error Categories and Responses

- 资源导出键缺失（包有 `locale/` 目录）：`R-1-CM-RT-2` 一行，消息为缺失提示。
- 资源导出键目标错误：`R-1-CM-RT-2` 一行，消息含实际目标与期望目标。
- 产物键 / 未知键 / `files` 禁止项：沿用既有 `R-1-CM-RT-2` / `R-1-CM-RT-10` 消息。
- 包根无 `locale/` 目录且未声明 locale 键：不报违规。

### Monitoring

无运行时监控；验证依赖 `node scripts/check-repo.mjs`、`node scripts/check-standards.mjs` 与 `pnpm check:all` 的命令输出与退出码。

## Testing Strategy

本 spec 不新增自动化测试文件；按 `docs/门禁规范.md` §2 与条款负例要求做注入式复验，并在 `docs/standards/1-common-工程基线.md` 负例复验段记录实测消息段。

- **正向**：在临时包清单中声明 `"./locale/*.json": "./locale/*.json"`（或先建临时 `locale/` 目录再声明）时，`node scripts/check-repo.mjs package-json` 退出码 0；撤销后零命中。
- **负向（1.3 / 2.1）**：目标写成错误值（如 `./locale/wrong.json`）报 `R-1-CM-RT-2`；建临时 `locale/` 目录但不声明键报 `R-1-CM-RT-2` 缺失键消息；各自还原后退出码 0。
- **回归（1.4 / 1.5 / 3.2）**：删 `.` 的 `types`、加 `./extra` 键、向 `files` 加 `src` 仍分别报 `R-1-CM-RT-2` / `R-1-CM-RT-10`；撤销后零命中。
- **允许项（3.1）**：向 `files` 加 `locale` 不报 `R-1-CM-RT-10`；撤销后保持零命中。
- **全量（5.1 / 5.2）**：规则面改动完成后运行 `pnpm check:all`，确认 9/9 且输出形态/退出码不变；提交前核对 `git diff --stat` 只含两个规则面文件（与负例临时改动无残留）。
