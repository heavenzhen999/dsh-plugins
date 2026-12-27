# impl-26 · 任务 6 收口（I-3 裁决 ① 落地 + 缺口账补账 + 提交）

review-24 判 APPROVED 后剩四项遗留。2026-12-07 用户裁决：I-3 取「① 四处契约写明」，并授权提交任务 6、
把四项补进 `docs/todo`。本轮只做这三件，不动判据行为。

## 已做

1. **I-3 → ① 契约承诺落地**：四处契约（`docs/规范维护.md` §2.6、`docs/standards/1-common-规则集承载.md`
   的 `R-1-CM-RS-2`、`docs/门禁规范.md` 的 `R-1-CM-RS-` 归属行、`.kiro/specs/20261206-gate-parity/design.md`）
   的判定面段落各补一句「这一条是显式承诺、不是漏判」：`**本条款已作废了**`、`**…作废，原因：无**`、
   `**…作废（原因：无**` 这类「作废」后再接实词的写法一律按正文句处理；未收尾的加粗按行判，关键字落在
   后续行时首行片段没有「作废」，同样不报。四处段落同步替换，读数 886 字、四份 md5 全等
   （`307900fbe416a07c9980554de8c40baf`）。
2. **新探针 `probes/shape-pass.mjs`**：把①承诺的四种写法 + 反向对照各注入一次，断言
   `retired=false` / 形态违规 0 条 / RC=0，结尾校验基线 md5（`fc39efa9238df06a4244a7417e9833d8`）。
   实测 5 条 0 失败。
3. **缺口账补账**：`docs/todo/20261202-规则编号与作废清理判据缺口.md` 追加「## 结论（2026-12-07）」
   （第 9、10 行闭合结论与读数）与「## 收口后残余（2026-12-07 登记）」四行（I-2 / I-3 已闭合 / I-4 / S-1～S-3），
   原两行条目未删、未改。

## 读数

- `node scripts/check-standards.mjs`：RC=0，19 族 / 143 条条款 / 31 条规则登记、31 条启用。
- `pnpm fmt:check`：RC=0（719 文件；该门禁面是 `packages scripts`，本轮 md 改动不在其面内，md 由 `check-repo` 的文档面覆盖）。
- `node scripts/check-repo.mjs config`：RC=0。
- 四处契约判定面段落：886 字，四份 md5 全等。

## 边界

改动面：四处契约 + `docs/todo/20261202-…md` + 新增 `probes/shape-pass.mjs` + `task-back/impl-26.md`；
判据实现（`scripts/lib/clauses.mjs`、`scripts/check-standards.mjs`）本轮零改动，读数与 impl-25 末态一致。
