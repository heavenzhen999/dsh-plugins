# Brief: 20261209-rt14-upstream-version

> 基线：`worktree/auto-fd04b131` @ `78700b9b`（2026-12-09），工作区干净；`pnpm check:all` 8/9，唯一红为 `R-1-CM-RT-14`。
> 定位：规则面 spec。只改一条条款的判据口径与它的条款正文，不装功能新增、不装缺陷修复、不动 `packages/dsh-figma-mcp` 的源码与常量。
> 裁决来源：`.kiro/specs/20261205-config-migration-tail/task-back/review-10.3.md` §「裁决：`R-1-CM-RT-14` 的 1 处红是假阳性」。

## Problem

`packages/dsh-figma-mcp/src/shared/config.ts` 的 `BRIDGE_VERSION = '0.6.0'` 是上游桥 `@figwright/mcp` 的声明版本，与 figma-mcp 自己的包版本撞了数（升级前是 0.5.0，不撞）。判据只比「导出的字面量是否等于 `package.json` 的 `version`」，不区分「本包插件版本」与「上游/依赖版本」，于是把一条事实常量判成违规——语义上它根本不是本包版本常量。

条款 `R-1-CM-RT-14` 的正文本身是窄的（「凡对外暴露版本常量的包，`src/version.ts` 是该常量的唯一出口」），误报来自判据实现宽于条款，不是条款写错。已否决三条捷径：从 `BRIDGE_PLUGIN_RELEASE_URL` 派生（为过判据改实现，把事实常量变成拼接产物）、移动文件（判据扫包内全部 `src`，无效）、只改判据不动条款（判据与条款口径脱节）。

## Desired Outcome

- 条款 `R-1-CM-RT-14` 的正文与判定方式写明：本条只判**本包插件版本**常量；上游/依赖版本常量不在判据内。
- 判据按 `package.json` 的**声明值**识别上游/依赖版本：字面量与 `dependencies` / `peerDependencies` 中某条依赖的声明版本逐字相同时放行——机械判定，不认命名约定、不认文件位置。
- 误红归零：`pnpm check:all` 9/9，本项是该提交后唯一的增量变化。
- 收窄不放过真违规：非 `version.ts` 导出本包版本常量仍然报出。

## 边界

- 改：`scripts/check-repo.mjs` 的 `checkVersionConstantHome()`、`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-14` 条款块、`docs/门禁规范.md` §1 的 `R-1-CM-RT-` 承载描述行、本 spec 目录。
- 不改：`packages/dsh-figma-mcp` 的任何源码与常量（含 `package.json`）、其它条款的判据、其余包。
- 不推远端；本地一笔提交，全量门禁 9/9 后干净提交（不带 `--no-verify`）。
