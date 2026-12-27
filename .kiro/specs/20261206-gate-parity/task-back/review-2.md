---
STATUS: DONE
TASK: 2
RC: 1
EVIDENCE: task-back/review-2.md
---

## 变更摘要

- VERDICT: **APPROVED**。任务 2、需求 1.1–1.4 与 12.1–12.2 均由实跑证据支撑；边界内、RED 真实、控制器追加的条款正文同宽修订形态合规。
- RC: 1 只来自基线 `pnpm check:repo`（唯一红点 `R-1-CM-RT-14`，非本任务）；本任务门禁 `pnpm check:standards` 三跑均 RC=0。
- 改动面（`git status --porcelain`）：`scripts/check-standards.mjs`（30/2）+ `docs/standards/1-common-规则集承载.md`（3/3）+ `docs/门禁规范.md`（1/1），外加未跟踪的 `task-back/impl-2.md`；无第五个文件，`packages/**` 零改动。
- 控制器追加要求：`R-1-CM-RS-4` 正文（该文件 :44）已就地改写为「判据面覆盖 编号存在 + 在集合内 + 位置与括注形态」，旧口径以「（原口径：…不在本条判定）」括注保留在同一条目内；全文 `′` 计数 0、标题行与编号未动、无新增条目；正文 / 判定方式 / `docs/门禁规范.md` 承载描述三处无矛盾（§2 的「消息末尾全角括注」与正文指向前提一致）。
- 判据自检（实跑，非采信报告）：负例改坏 `no-any` 句末括注 → RC=1、恰 1 条并点名 `dsh/no-any`、消息为「未在句末以（R-…）括注内声明条款编号」；字节级还原（md5 相同）→ RC=0 零命中。
- 另两分支独立复验：集合不等（正文多一枚、句末括注只留一枚）→ RC=1 恰 1 条；整体删编号 → RC=1 只报 1 条「未带条款编号」，无形态条目（需求 1.3 不重复报）。
- RED 复核：用 `git show HEAD:scripts/check-standards.mjs`（实现前版本）+ 同一改坏点实跑 → RC=0 零命中，RED 成立且确为实现前口径；与 `impl-2.log` [1]/[2] 两段读数一致。
- 静态面：`oxfmt --check` RC=0、`oxlint --deny-warnings scripts/check-standards.mjs` RC=0；改动文件无 `TBD/TODO/FIXME/HACK/XXX`、无密钥。
- 残留缺陷（均 Suggestion，不阻断）：集合比对按多重集长度（同一编号在括注外重复出现会被报，比文档「集合逐字相等」偏严、无误放）；集合不等与形态缺失共用同一句消息，未表达「括注编号与全文不一致」；实现对设计稿 `{ ids, closers }` 改返回 `{ ids, covered }`，属已说明的偏离（`closers` 无消费方）。

## 证据明细

- `pnpm check:standards` ×3（基线 / 还原后 ×2）：RC=0，`check:standards通过（19 个族登记、143 条条款、31 条规则登记 / 31 条启用）`。
- 消息条数核对：`node -e` 遍历 `scripts/oxlint-plugin-dsh/index.mjs` 的 `rules` → `rules=22 messages=31`，与文档「31 条既有消息」一致。
- 负例 1.1（`no-any`，`（R-1-CM-TYPE-1）` 删掉、编号挪句中）：`scripts/oxlint-plugin-dsh/index.mjs:197: R-1-CM-RS-4: 本地规则「dsh/no-any」的消息未在句末以（R-…）括注内声明条款编号`，RC=1，条目数 1；还原后 md5 与备份相同、RC=0。
- 负例 1.2（消息正文 `（R-1-CM-TYPE-1）` + 句末 `（R-1-CM-TYPE-2）`）：RC=1，恰 1 条形态条目（`R-1-CM-TYPE-2` 在条款集合内，无额外「集合外编号」条目）。
- 负例 1.3（整条消息去掉编号）：RC=1，`R-1-CM-RS-4` 条目数 1，消息为「未带条款编号」，无「句末」条目。
- RED 复现：`cp` 备份 → 打坏点 → `git show HEAD:scripts/check-standards.mjs > scripts/check-standards.mjs` → `pnpm check:standards` RC=0 零命中；随后两份文件按备份还原（md5 校验通过），`git status --porcelain` 回到原三项。
- `pnpm check:repo`：RC=1，`check:repo失败（1 处）`，条款编号计数 `1 R-1-CM-RT-14`，无其它编号（基线红，非本任务）。
- `npx oxfmt --check scripts/check-standards.mjs` RC=0；`npx oxlint --config .oxlintrc.json --format=unix --deny-warnings scripts/check-standards.mjs` RC=0。
- 形态核对：`grep -c '′' docs/standards/1-common-规则集承载.md` → 0；`git diff -U0` 中无 `## R-1-CM-RS-` 标题行改动（无新增/改号）；文档 diff 恰为条款 / 判定方式 / 负例复验三行。
- 判据落点核对：`scripts/check-standards.mjs:289-306` 消息循环内，`ids.length === 0` 分支（:292-295，含 `continue`）之后、`clauseIds.has(id)` 循环（:302）之前插入 `tailAnnotationOf()` 断言（:296-301），与任务落点描述一致；`TAIL_ANNOTATION` 定义于 :218-219，函数于 :244-260。
- 未跑全量 `pnpm test`：本任务仅动 `scripts/**` 与 `docs/**`，`packages/**` 零改动；本 spec 的全量证据按 tasks.md 15.3 由收尾任务统一落盘。
