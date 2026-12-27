---
STATUS: READY_FOR_REVIEW
TASK: 8
RC: 0
EVIDENCE: task-back/impl-8.md
---

## 变更摘要

- 重开本 spec 范围（用户 2026-12-16 同意）：新增需求 7，并在 requirements / design / research / tasks / spec.json 中同步旧状态口径交叉引用清理的范围与验收项。
- `R-2-CL-CFG-1`：条款与违规形态去掉「状态段」一级容器列举；保留原 `′` 括注并追加「本轮」括注。
- `R-2-CL-CFG-10`：连接状态引用改为描述行状态点与状态句（归 `-19`/`-20`），判定方式去掉「连接状态徽章」措辞；覆盖徽章判据与立据核查不变；追加 `′` 修订括注。
- `R-2-CL-CFG-18`：小节标题「文案与状态段」改「文案与状态」，条款去掉状态徽章/状态说明措辞，判定方式删去 `-21` 切分与 CFG-19 切出节点的引用；字典判据不变；追加 `′` 修订括注。
- `R-2-CL-CFG-24`：只更新对 `-19` 旧三段与「测试按钮与状态展示不同行」的交叉引用句；操作行判据与其余正文不变；追加 `′` 修订括注。
- 未改 `scripts/**`、`packages/**`、`docs/limits/**`、稿面文件与其他标准文件；未创建提交（规则面提交由父控制器在评审通过后执行）。

## 证据明细

- 改动文件：`docs/standards/2-client-配置页形态.md`（仅 `-1` / `-10` / `-18` / `-24` 四条条款块）；本 spec 的 `.kiro/specs/20261215-config-page-rules/` 下 requirements / design / research / tasks / spec.json。
- 门禁：`node scripts/check-standards.mjs` RC=0（19 个族登记、145 条条款、31 条规则登记 / 31 条启用）；`node scripts/check-gate.mjs` RC=0（9 个步骤）；`node scripts/check-repo.mjs spec` RC=1，唯一命中为无关外部 `.kiro/specs/20261215-config-page-form-revision/ui-design.md` 未生成，本 spec 命中 0 行。
- 旧口径核对：`grep -nE '状态段|状态徽章|由 `R-2-CL-CFG-21`|测试按钮与状态展示不同行|文案与状态段' docs/standards/2-client-配置页形态.md` 的命中仅落在 `-1` / `-10` / `-18` / `-24` 的修订括注（原口径）、`-19` / `-20` / `-22` 的违规形态/原口径括注与已作废 `-21` 正文；四条条款块的现行条款与判定方式不再含旧口径引用。
- 文本核对：`git diff --name-only` 中标准文档只有 `docs/standards/2-client-配置页形态.md`；`git diff -- scripts/` 为空；`packages/**` 与稿面文件零改动。
