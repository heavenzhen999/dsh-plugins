# 实现计划

> 范围唯一来源：review-10.3 的裁决 §「裁决：`R-1-CM-RT-14` 的 1 处红是假阳性」与本次任务书。
> 三条任务 + 一条复验 + 一条收口，同属一次规则面提交（`AGENTS.md`：条款改写与判据实现同属规则面，可同一提交）。
> 全量 `pnpm check:all` 只在开工（修前读数）与收口（修后读数）各跑一次，中间只跑本段。

- [x] 1. 判据收窄：`checkVersionConstantHome()` 的字面量比对加放行面
  - 改动：字面量正则改为取所有 `export const/let/var X = '<串>'` 的值，由代码侧过滤；新增 `dependencyVersions`（`dependencies` ∪ `peerDependencies` 的声明值集合）；命中条件为「等于本包版本 且 不在该集合内」。工厂形态与消息文案不动。
  - 口径：选 A（比声明版本），否决 B（再加同文件包名常量）——理由见 `design.md` §「口径抉择」：B 把放行绑在书写风格上，A 只依赖 `package.json` 的事实。
  - 实测：`node scripts/check-repo.mjs halves` → `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`，RC=0（修前该段报 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14`）。

- [x] 2. 条款正文同步：`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-14`
  - 条款正文加限定：本条只判本包插件版本常量，上游/依赖版本常量不在判据内；与 `dependencies` / `peerDependencies` 某条依赖的声明版本逐字相同的字面量按该依赖的版本处理。
  - 判定方式加放行口径（只比声明值，不认命名、不认文件位置）与「期望零命中」。
  - 负例复验行补记本次两例读数（见任务 4）。

- [x] 3. 门禁规范口径补记：`docs/门禁规范.md` §1 的 `R-1-CM-RT-` 承载描述行
  - 在该行「已落地（…）」括注内补一句：`R-1-CM-RT-14` 的判据按 2026-12-09 裁决收窄为只判本包插件版本常量，与声明版本逐字相同的字面量按上游/依赖版本放行。
  - 实测：`pnpm check:gate` → `ok`（`STEPS` 与根脚本同名关系未受影响）。

- [x] 4. 负例复验两例（缺一不可，临时文件验完即删、不入提交）
  - ① 放行例：`packages/dsh-figma-mcp/src/shared/rt14-probe.ts` 注入 `export const X = '0.6.0'`（= `@figwright/mcp` 的声明版本，与本包版本撞数）→ `halves` 段零命中，`RC=0`。
  - ② 仍报例：`packages/dsh-cost-panel/src/shared/rt14-probe.ts` 注入 `export const Y = '0.14.0'`（= 本包版本，该包无声明成 `0.14.0` 的依赖）→ `halves` 段报 1 处、`RC=1`，条目为 `packages/dsh-cost-panel/src/shared/rt14-probe.ts: R-1-CM-RT-14: 版本常量只允许从 src/version.ts 导出`。
  - 两例选包不同：`dsh-figma-mcp` 的包版本与依赖声明版本同值，在其上无法构造「真违规」样本；`dsh-cost-panel`（`0.14.0`，无同名依赖）是干净对照面。
  - 读数落盘：`task-back/verify-rt14.md`。

- [x] 5. 收口与提交
  - 修前：`pnpm check:all` → `8/9`（唯一 `FAIL check:repo`，1 处：`packages/dsh-figma-mcp/src/shared/config.ts`，R-1-CM-RT-14）。
  - 修后：`pnpm check:all` → `9/9`、RC=0。
  - 工作区只含四处改动（`scripts/check-repo.mjs`、两份 `docs/`、本 spec 目录），无临时验证文件；干净提交，不带 `--no-verify`，不推远端。
