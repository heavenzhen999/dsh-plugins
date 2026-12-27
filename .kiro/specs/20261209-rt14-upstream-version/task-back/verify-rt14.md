---
STATUS: DONE
TASK: 4
RC: 0
EVIDENCE: task-back/verify-rt14.md
---

# `R-1-CM-RT-14` 收窄复验读数（2026-12-09）

基线 `78700b9b`，工作区干净。临时文件两例均在验完当条命令内删除，未入提交。

## ① 放行例：依赖声明版本（收窄生效）

```bash
printf "export const X = '0.6.0'\n" > packages/dsh-figma-mcp/src/shared/rt14-probe.ts
node scripts/check-repo.mjs halves
```

```
NEG1_RC=0
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

口径：`'0.6.0'` 等于 `packages/dsh-figma-mcp/package.json` 的 `dependencies["@figwright/mcp"]`，按上游/依赖版本常量放行。收窄前同一份文件报 `R-1-CM-RT-14`（即 review-10.3 裁决的那处假阳性）。

## ② 仍报例：本包版本常量（真违规没被放过）

```bash
printf "export const Y = '0.14.0'\n" > packages/dsh-cost-panel/src/shared/rt14-probe.ts
node scripts/check-repo.mjs halves
```

```
NEG2_RC=1
packages/dsh-cost-panel/src/shared/rt14-probe.ts: R-1-CM-RT-14: 版本常量只允许从 src/version.ts 导出
check:repo失败（1 处）
```

口径：`'0.14.0'` 等于 `packages/dsh-cost-panel/package.json` 的 `version`，且该包 `dependencies` / `peerDependencies` 无任何一条声明成 `0.14.0`，故不在放行面内。

选包说明：`dsh-figma-mcp` 的包版本与依赖声明版本同值（`0.6.0`），在它身上无法构造「本包版本≠任何依赖声明版本」的干净样本；`dsh-cost-panel` 两处声明分别是 `^…` 形态的其它版本、零同值，故用它做对照。

## 收口

```
修前 pnpm check:all   RC=1   8/9（唯一 FAIL check:repo；1 处：packages/dsh-figma-mcp/src/shared/config.ts R-1-CM-RT-14）
修后 pnpm check:all   RC=0   9/9（check:all 通过（9 项））
```

`node scripts/check-repo.mjs halves` 修后：`check:repo通过（扫描 1 段 / 9 包）`，RC=0。
`node scripts/check-standards.mjs` 修后：`check:standards通过（19 个族登记、144 条条款、31 条规则登记 / 31 条启用）`，RC=0。
