# Brief: 20261212-loopback-shared-guard

> 基线：`worktree/auto-0074a9f1` @ `dc152c3c`（2026-12-12），工作区干净；`pnpm check:all` 9/9 绿。
> 定位：规则面 spec。只改一条判据的名字集合与它的条款正文，不装功能新增、不装缺陷修复、不动任何包源码。
> 裁决来源：本会话 untangle-codebase 收尾清单第 2 项（共享守卫与共享读体对 `dsh(loopback-first)` 是盲区），用户 2026-12-12 指示「开展这个任务」。

## Problem

`R-1-HS-ROUTE-3` 的判据 `dsh(loopback-first)`（`scripts/oxlint-plugin-dsh/index.mjs`）在判「handler 内先读体、后过围栏」时，按名字认形态：围栏只认 `isTrustedRequest` / `isLoopbackRequest`，读体只认 `readJsonBody`。

共享包收拢路由面后，六包 handler 的围栏与读体都改成共享助手 `guardRoute` / `readObjectBody`（`packages/dsh-plugin-shared/src/host/routes/route-face.ts`）。结果判据对真实代码成为盲区：围栏在、顺序也对，但判据认不出围栏名；读体走了助手，判据也认不出读体名——把读体提到围栏之前同样不会被报出。这属于「判据实现窄于条款要判的形态」：条款要判的是「围栏是否先于读体」，不是「是否用了某两个字面量名」。

已否决两条捷径：① 在各包 handler 里保留一份字面量 `isTrustedRequest(req)` 只为喂判据（把围栏实现拆成两份，与本次结构收拢相反）；② 不改判据、只在条款里加一句「共享助手不在判定面内」（等于把闸门关掉，且违反条款本意）。

## Desired Outcome

- 判据把 `guardRoute` 认作信任围栏、把 `readObjectBody` 认作请求体读取；两个旧名与 `readJsonBody` 的行为不变。
- 判别力可证：读体助手写在围栏之前会被报出；撤销后回到零命中。
- 条款正文、判定方式、负例复验与新判据逐个对应（旧写法别名不删）。
- 存量零红：本仓当前代码 `pnpm lint` 零命中该规则，全量门禁 9/9。

## 边界

- 改：`scripts/oxlint-plugin-dsh/index.mjs` 的两个名字集合与规则注释、`docs/standards/1-host-路由与端面.md` 的 `R-1-HS-ROUTE-3` 条款块（正文 / 判定方式 / 负例复验）、本 spec 目录。
- 不改：判定结构（仍只判同一函数体内的词法顺序）、其它规则与门禁段、`docs/门禁规范.md` 与 `docs/standards/1-common-规则集承载.md`（两处只列规则名与条款号的对应，不列判据认的名字，改动后仍成立）、任何 `packages/**` 源码。
- 不推远端；本地一笔提交，全量门禁 9/9 后干净提交（不带 `--no-verify`）。
