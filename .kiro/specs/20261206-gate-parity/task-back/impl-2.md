---
STATUS: DONE
TASK: 2
RC: 0
EVIDENCE: task-back/impl-2.log
---

## 变更摘要

- `scripts/check-standards.mjs`：S5 消息循环在「无条款编号」分支之后、编号集合比对之前插入句末括注形态断言（`TAIL_ANNOTATION` + `tailAnnotationOf()`）；「编号须整体落在句末 `（R-…）` 括注内容里」与「括注内编号集合 ⇄ 全文命中集合逐字相等」违反任一项报一条 `R-1-CM-RS-4`，消息点名规则名；模块头 S5 描述就地改写。
- 形态判定返回 `{ ids, covered }`：设计稿草稿的 `closers`（括注字符）对判定无用，改用 `covered` 表达「括注内容整段由编号构成」。
- `docs/standards/1-common-规则集承载.md`：`R-1-CM-RS-4` 的 `**判定方式**` 行补句末括注形态与括注集合的实测依据（31 条零命中、RC=0），`**负例复验**` 行追加本例读数。
- `docs/门禁规范.md` §1 `R-1-CM-RS-` 行承载描述：S5 由「全文找编号」改为「句末括注形态 + 集合比对」。
- 按 lead 裁决整改：`1-common-规则集承载.md:44` 的 `R-1-CM-RS-4` 条款正文按 `docs/规范维护.md` §2.4 就地改写为「判据面覆盖编号存在 + 在集合内 + 位置与括注形态」，旧口径以括注保留在同一条目内；不加 `′`、不改编号、不新增条目。

## 证据明细

- `pnpm check:standards`：基线 RC=0（19 族 / 143 条 / 31 条规则登记）；改坏点下实现前 RC=0 零命中（RED 成立）；落地后改坏点 RC=1 命中 1 条（点名 `dsh/no-any`）；还原 RC=0 零命中；再次改坏 RC=1 命中 1 条、还原 RC=0 零命中。
- 需求 1.3：消息整体删掉编号 → RC=1 且只报 1 条「消息未带条款编号」，无形态条目（不重复报）。
- `covered` 分支：`（R-1-CM-TYPE-1 见前条）` → RC=1 命中 1 条形态条目。
- 正文同宽修订后重跑 `pnpm check:standards`：RC=0，零命中（19 族 / 143 条 / 31 条规则登记），正文改动未引入新条目。
- `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings scripts/check-standards.mjs`：RC=0，零诊断（零 warning）。
- `pnpm check:repo`：RC=1，唯一失败为既有基线红 `R-1-CM-RT-14`，无新增红。
- 命令原始输出：`task-back/impl-2.log`。
