STATUS: READY_FOR_REVIEW
TASK: 1.4
RC: 0
EVIDENCE: .kiro/specs/20261129-standards-enforcement/task-back/impl-1.4.md

## 变更摘要

1. `docs/standards/1-common-规则集承载.md` 新增 `R-1-CM-RS-5 · 判据类型首句二择一、机械判据不带立据核查`：块结构（`## 编号 · 标题` + `**条款**` + `**判定方式**` + `**负例复验**`）与 RS-1～RS-4 同形态；`**条款**` 写清两半判据（首句二择一全覆盖、机械判据不得带立据核查）与载体（`scripts/check-standards.mjs` 的 S3 / S4，违规落该条款编号、消息尾带 `（R-1-CM-RS-5）`）。
2. 该条自身按 `docs/规范维护.md` §2.2 准入写成静态可判形态：`**判定方式**` 首句逐字 `机械判定。`；无 `**立据核查**` 段；负例复验为 `未复核——注入 …`（首句改 `机械算吧。`、另加一段立据核查），已复核实证留待 1.5 回填，未伪造。
3. `docs/门禁规范.md` §1 的 `R-1-CM-RS-` 行：承载载体补「S1 / S2 判结构，S3 / S4 判 RS-5 的首句二择一与机械判据的立据核查」；状态列同步为「RS-5 的 S3 / S4 已落地，S3 的『缺首句即报』半边待落地」。
4. `docs/standards/README.md` §1 的 `R-1-CM-RS-` 区间行改为 `R-1-CM-RS-1` – `R-1-CM-RS-5`。
5. 同文件两处一致性同步（未越出该文件）：头部「定位」补第五项职能（判据类型首句二择一与机械判据不带立据核查）；「规则集登记」节的「判定器状态」句补 S1–S4 实况——原句称「只判编号前缀、索引双向等集与条款区间」，1.3 落地 S3 / S4 后已失实。
6. 条款计数：该文件内无文本计数（头部「定位」是职能列表，不是条数），计数由标题计数与 README 区间共同承载——实测该文件 5 条、全仓 143 条。

## 证据明细

### 门禁
- `pnpm check:standards` → RC=0，输出 `check:standards通过（19 个族登记、143 条条款）`（143 = 142 存量 + RS-5）。
- `pnpm check:all` → RC=0，9 项全绿（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），日志 `logs/task-1-4.log`。

### 计数核对
- `grep -c '^## R-' docs/standards/1-common-规则集承载.md` = 5
- `grep -c '^## R-' docs/standards/[12]-*.md` 汇总 = 143
- S1 / S2 的「区间与实际逐条相符」在 142 → 143 后仍绿（`check:standards` RC=0）。

### 边界与残留
- `git -c core.quotePath=false status --porcelain`：仅 3 个允许文件，另有开工前已存在的 `.kiro/steering/roadmap.md`（非本任务改动）。
- `git -c core.quotePath=false diff --stat -- docs/`：3 文件、+14 / −4。
- 三文件无 TBD / TODO / FIXME 残留（README 第 26 行「TODO 归属」是 `R-1-CM-DOC-` 条款的说明文字，非残留标记，未改动）。

### 口径偏差
- 无。任务点名的三处登记与条款本体均已落；第 5 条是同一文件内的一致性同步，若控制器认为应归维护层任务，回退那两行不影响任何门禁。
