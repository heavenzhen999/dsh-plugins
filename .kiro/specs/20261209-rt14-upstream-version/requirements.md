# 需求文档

## 引言

`R-1-CM-RT-14` 管的是「版本常量只允许从 `src/version.ts` 导出」。它的语义面是**本包插件版本**，判据实现却只比字面量与 `package.json` 的 `version`，于是 `packages/dsh-figma-mcp/src/shared/config.ts` 里那条上游桥的锁定版本（`'0.6.0'`，与 figma-mcp 自己的包版本撞数）被当成违规，`pnpm check:all` 常态 8/9。

本 spec 是规则面改动：条款正文、判据实现、门禁规范口径行三处同批对齐，把这条误红转成真绿，同时证明收窄没有放过真违规。范围唯一来源是 review-10.3 的裁决与本次任务书；不复评裁决本身。

## 边界上下文

- **范围内**：`R-1-CM-RT-14` 的条款正文与判定方式行、`checkVersionConstantHome()` 的判定面、`docs/门禁规范.md` §1 该族承载描述行的口径补记、两例负例复验。
- **范围外**：`packages/**` 的任何改动（含 `config.ts` 的 `BRIDGE_VERSION` 与 `package.json`）、其它条款与其它段的判据、新增或作废条款、`pnpm check:all` 的步骤增删。
- **相邻期望**：`docs/门禁规范.md` §1 仍是「哪条条款由什么判定」的唯一真源，本 spec 只补口径、不另建第二份归属表；`scripts/check-repo.mjs` 的 `halves` 段仍是该条款的唯一判定载体。

## 需求

### 需求 1：条款正文写明判据面只到本包插件版本

**目标：** 作为规则维护者，我希望条款读起来就知道它不管上游/依赖版本，以便判据实现不会再次宽于条款。

#### 验收标准

1. `docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-14` 条款正文应当含一句限定：本条只判本包插件版本常量；上游/依赖版本常量不在判据内。
2. 该条款的判定方式行应当写出放行口径：导出的字符串字面量与 `package.json` 的 `dependencies` / `peerDependencies` 中某条依赖的声明版本逐字相同时放行，且只比声明值、不认常量命名与文件位置。
3. 该条款的负例复验行应当记录本次两例复验的实测读数。

### 需求 2：判据按声明版本识别上游/依赖版本常量

**目标：** 作为规则维护者，我希望「上游版本恰好等于本包版本」不再产出条目，以便门禁只报真的把本包版本搬到别处的情况。

#### 验收标准

1. 当包内非 `src/version.ts` 的文件导出的字符串字面量等于本包 `package.json` 的 `version`、且该值不同时出现在 `dependencies` / `peerDependencies` 的声明版本中时，门禁应当报出 `R-1-CM-RT-14`。
2. 当该字面量同时等于 `dependencies` / `peerDependencies` 中某条依赖的声明版本时，门禁应当不报。
3. 当包内非 `src/version.ts` 的文件经共享工厂 `definePluginVersion(` 产出常量时，门禁应当照旧报出——该形态不经字面量比对，收窄不触及。
4. 在 `dsh-figma-mcp` 当前源码不变的情况下，`node scripts/check-repo.mjs halves` 应当零命中、退出码 0。
5. 收窄只看 `dependencies` 与 `peerDependencies` 两处声明；`devDependencies` 不进豁免面。

### 需求 3：全量门禁与本项读数的对应关系

**目标：** 作为维护者，我希望这条红点归零后全量门禁是 9/9，且没有别的步骤因此变红。

#### 验收标准

1. `pnpm check:all` 应当 9/9 通过，退出码 0。
2. `node scripts/check-standards.mjs` 与 `node scripts/check-gate.mjs` 应当保持零命中——条款块与门禁规范口径行的改动不破坏元断言与门禁清单自检。
3. 提交后的工作区应当干净，且提交内容不含任何临时验证文件。
