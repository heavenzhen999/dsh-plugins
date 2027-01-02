---
VERDICT: APPROVED
TASK: 8.1
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 8.1
- MECHANICAL_RESULTS:
  - 整改面：`git status --porcelain` = ` M docs/todo/20261206-补漏清单.md` + 3 个未跟踪 `task-back/{impl-8.1,review-8.1,validate-full}.md`；该文件工作区 diff `1 insertion / 1 deletion`（仅 `:88` 一行就地替换，未扩面、未新增文件）；`git diff --name-only 6df4c53` 剔本 spec 前缀仍 **12**，敏感面 `docs/standards|scripts|packages|docs/projects/internal-contracts` 交集 **0**。
  - F1 已消解（自跑）：`docs/todo/20261206-补漏清单.md:88` 现为 `结论（2026-12-31 改判；原 2026-12-08 的「已落」作废）` + C1 句；该文件旧落位句 `描述与行列表之间|简介与行列表之间` = **0**（改前 1），且 12 文件面逐文件计数命中 **0 个**非零文件；`Settings 页签、Components 之前` = 1；`不修的理由` 0→0、`后果` 4→4 不变（与 §七 观测项 1 一致）；同文件 B-01 结论行形态对齐，A-01/B-01 处理不再不对称。
  - F2 已消解（自跑）：`validate-full.md:43` 判定命令 `grep -c '已被 \`20261211-config-page-basics\` 撤回'` 实测 **9 / 3 / 4 / 2**，与表内读数逐项相同，并注明同面 `grep -c '撤回'` = 17 / 5 / 9 / 6「两者不可混用」；`:88` 已补入 5.1 实现位列表。
  - 证据新鲜度：`/tmp/check-all-8.1.log` mtime **21:43** 晚于最后一次内容改动（`20261206` mtime **21:40**），15 条 `ok`、尾行 `check:all 通过（15 项）`，`check:gov` 头部指向 HEAD `337b850` → 证据产生于整改后工作区状态；自跑 `node scripts/check/r-docs/index.mjs` **RC=0**（`check:docs通过（扫描 12 项）`）；12 文件 TBD/密钥各 **0**。
  - 其余判据复跑仍成立：C1 六份 = 1+2+1+2+1+1 = **8**（20261206 的 +1 不在六份判定集内，不影响 1.1）；`#组件详情页` 全仓（剔本 spec 与 task-back）**0**；`须另立 spec` 9/3/4/1；`ui-design.md` 三行指针在位；diffstat（含整改）**54 / 59**，与 `validate-full.md:18` 的「已提交 53/58 + 工作区 54/59」自洽。
- FINDINGS:
  1. FYI（N1）：整改与回执仍未提交（1 行文档改动 + 3 个未跟踪回执）。收口提交须用显式路径暂存（含 `task-back/*.md`，不含 `*.log`），不用 `git add -A`。
  2. FYI（N2）：`20261206:88` 新句「包详情页一张整包卡，由宿主渲染在包详情页 Settings 页签、Components 之前」中「包详情页」重复出现，C1 句本身逐字在位，属措辞冗余、不影响判据，可留待后续统一。
  3. FYI（N3）：`validate-full.md:52` 措辞「五份被改文档旧落位句各 0」的集合标签偏窄（实测 12 文件面全部为 0，结论更强），不构成读数错误。
  4. FYI（N4）：§七 已登记的两处边界外残留（`docs/todo/20261203-配置页迁移差异.md:149`、`packages/dsh-{figma,open-design}-mcp/README.md` 各 1 处）经复核确实存在且均在 design Out of Boundary 内，本 spec 不改，留作后续 0.4.0 升级面的候选。
- REMEDIATION: 无阻断项。8.3 可直接读本证据（`validate-full.md`、`/tmp/check-all-8.1.log`、`/tmp/r-docs-8.1.log`），无需重跑全量门禁；按 N1 用显式路径提交 1 行文档改动与 `task-back/impl-8.1.md`、`task-back/validate-full.md`、`task-back/review-8.1.md`。
- SUMMARY: F1（A-01 结论行漏改致新旧并存）与 F2（5.1 命令与读数不符）经独立复跑均已消解，12 文件面不变、门禁与证据新鲜，特性级 GO 结论成立。
