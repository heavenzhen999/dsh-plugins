# 设计文档：20261212-loopback-shared-guard

## Overview

把 `R-1-HS-ROUTE-3` 判据 `dsh(loopback-first)` 的名字集合扩到共享助手形态（`guardRoute` 认作围栏、`readObjectBody` 认作读体），并把条款正文、判定方式与负例复验同批对齐。判定结构（同一函数体内的词法先后）一字不动。

### Goals

- 共享助手形态被判据看见：围栏用 `guardRoute` 时判据不误报，读体用 `readObjectBody` 时判据不漏报。
- 条款与判据逐条对应，旧写法别名保留。
- 存量零红、判别力可证。

### Non-Goals

- 不改判定结构（间接围栏、闭包延后读取仍不在判定面内）。
- 不新增规则、不改 `scripts/check-repo.mjs` 的任何段。
- 不动任何 `packages/**` 源码。

## Boundary Commitments

### This Spec Owns

- `scripts/oxlint-plugin-dsh/index.mjs` 中 `dsh(loopback-first)` 规则段：两个名字集合的成员、规则 JSDoc 的描述、`notFirst` 报错文案里的围栏标签（去掉写死的 `isTrustedRequest`，改为不带名字的「信任围栏」）。
- `docs/standards/1-host-路由与端面.md` 的 `R-1-HS-ROUTE-3` 条款块：条款正文里的围栏写法、判定方式里认的名字、负例复验里的一条实测。

### Out of Boundary

- 判定算法本身与 `messageId`（`notFirst` 不动）；报错文案只改围栏标签一处，其余字面不动。
- `scripts/check-repo.mjs`、其它 oxlint 规则、`docs/门禁规范.md` 与 `docs/standards/1-common-规则集承载.md`。
- 各包 handler 的围栏与读体写法（已是共享助手，本 spec 只让判据跟上）。

### Allowed Dependencies

- 判据实现只依赖 oxlint 自身的 AST 遍历与两份名字集合常量，不引入新依赖。
- 条款文本与判据实现的对应关系靠「名字逐字相同」维持，不引入自动生成。

### Revalidation Triggers

- 共享包再次改换围栏 / 读体助手的名字或形态（例如拆成两个函数、或改成方法调用形态）时，本条判据要重新对齐。
- 条款 `R-1-HS-ROUTE-3` 的判定面若要扩到间接围栏，等同重写本规则，需要重新立项。

## Architecture

### Existing Architecture Analysis

判据是 `scripts/oxlint-plugin-dsh/index.mjs` 里的一条本地 oxlint 规则，按 `.oxlintrc.json` 挂在 `error` 档；只为 `packages/*/src/routes/**` 生效。判定读 AST：先收集同一函数体内信任围栏调用的起止位置，再逐个比较读体调用/头部读取的位置，同一个 handler 只报第一处。

### Architecture Pattern & Boundary Map

`oxlint`（宿主）→ `dsh(loopback-first)`（规则）→ 两份名字集合（可配置面）。名字集合是本规则唯一的「形态词汇表」，扩表即扩判定面，不动算法。

### Technology Stack

TypeScript / oxlint 本地插件（ESM `.mjs`）、`node:test` 不在本 spec 的测试面（判别力靠 lint 实跑）。

## File Structure Plan

### Directory Structure

```
scripts/oxlint-plugin-dsh/index.mjs        # 两个名字集合 + 规则 JSDoc（修改）
docs/standards/1-host-路由与端面.md          # R-1-HS-ROUTE-3 条款块三处（修改）
.kiro/specs/20261212-loopback-shared-guard/ # 本 spec 四件 + task-back（新增）
```

### Modified Files

- `scripts/oxlint-plugin-dsh/index.mjs`：`TRUST_FENCE_HELPERS` 增 `guardRoute`；`BODY_READ_CALLEES` 增 `readObjectBody`；规则 JSDoc 与 `loopbackFirst.meta.docs.description` 说明共享助手形态。
- `docs/standards/1-host-路由与端面.md`：`R-1-HS-ROUTE-3` 的条款正文（围栏写法加共享助手，旧名保留）、判定方式（列出全部 5 个名字：3 个围栏名 + 2 个读体名）、负例复验（补一条 `readObjectBody` 写在围栏之前的实测）。

## System Flows

1. 开发者写 handler：`if (!guardRoute(req, res, writeError, opts)) return` → `await readObjectBody(req)`。
2. `pnpm lint` → 规则收集同函数体内的 `guardRoute` 起点作为围栏，`readObjectBody` 起点作为读体，读体起点晚于围栏 → 零命中。
3. 反向：读体写在围栏之前 → 报「『readObjectBody』出现在信任围栏之前」——文案不再点名某个围栏函数，因为围栏可能是三个名字中的任意一个。

## Requirements Traceability

| 需求 | 承载 |
| --- | --- |
| 1.1 / 1.2 | `TRUST_FENCE_HELPERS` 增 `guardRoute`；判别力用例「`guardRoute` 移到读体之后 → 报出」（证明助手名被认作围栏） |
| 2.1 / 2.2 | `BODY_READ_CALLEES` 增 `readObjectBody`；负例复验第 3 条（读体先于围栏 → 报出并指出名字） |
| 3.1 / 3.2 / 3.3 | `docs/standards/1-host-路由与端面.md` 的 `R-1-HS-ROUTE-3` 条款块三处 |
| 4.1 | 全仓 `pnpm lint` 零命中，证据落 `task-back/verify-loopback.md` |
| 5.1 | 任务 2 的差异核对（固定基线 `dc152c3c`）：`git diff dc152c3c -- scripts/oxlint-plugin-dsh/index.mjs` 的 hunk 只落在三处——名字集合成员、规则说明（JSDoc 与 `meta.docs.description`）、报错文案的围栏标签；无判定顺序 / 判定面 / `messageId` 变更 |
| 5.2 | 任务 3 的差异核对（固定基线 `dc152c3c`）：`git diff --name-only dc152c3c` 只含规则实现、条款文件与 spec 目录三处 |
| 5.3 | 任务 2 的注入在验证后撤回：`git status --porcelain` 与 `git diff dc152c3c --name-only` 均不含 `packages/**` |

## Components and Interfaces

### 规则段（`scripts/oxlint-plugin-dsh/index.mjs`）

```ts
const TRUST_FENCE_HELPERS = new Set(['guardRoute', 'isLoopbackRequest', 'isTrustedRequest'])
const BODY_READ_CALLEES = new Set(['readJsonBody', 'readObjectBody'])
```

- 契约：集合只装「调用表达式的被调用者标识符名」；成员一旦加入即对 `packages/*/src/routes/**` 全域生效。
- 约束：不区分导入来源——本地同名的自有函数也会被认作围栏/读体。这是既有判据就有的口径（`isTrustedRequest` 亦然），本次沿用，不在本 spec 内收紧。

## Error Handling

- 判据说不出形态时（AST 掩码不可信）沿用既有「判不了即失败」的上游处理，本 spec 不改。
- 条款与判据失配的表现是「条款说要判、门禁判不到」或反之；本次以「名字逐字相同」作对齐手段，并在条款判定方式段逐个列出名字，便于人工核对。

## Testing Strategy

- **存量零红**：`pnpm lint`（`packages` + `scripts`）RC=0，`dsh(loopback-first)` 零命中。
- **判别力（一次注入，两次实跑）**：在 `packages/dsh-open-in-editor/src/routes/open-editor.ts` 的 handler 里把 `await readObjectBody(req)` 一行移到 `guardRoute(...)` 之前 → oxlint 报 `R-1-HS-ROUTE-3` 且文案点名 `readObjectBody`；撤销后同一命令回到零命中。这贴同时证明「读体名被认」与「围栏名被认」：若 `guardRoute` 没被认作围栏，`fences.length === 0` 会直接放行、不会报出。
- **不回归对照**：不做单独的 `isTrustedRequest` 注入——改造后 `packages/**/src/routes/**` 已无任何 `isTrustedRequest(` 调用点，原样全仓 `pnpm lint` 零命中即是这两个旧名的回归基线。
- **条款一致性**：人工核对条款判定方式段列出的 5 个名字与两个集合成员逐个相同，且负例复验引用的报错文案是改后的形态。
- **全量门禁**：`pnpm check:all` 9/9。
