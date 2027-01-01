---
STATUS: DONE
TASK: 5
RC: 0
EVIDENCE: task-back/impl-5.md
---

## 变更摘要

- 按审计台账回填审计范围内 70 份规格中的 30 份 `spec.json`：12 份 `phase` 由 `tasks-generated` 改为 `implementation-complete`，24 份补记 `validation` 三字段（均 `GO`，日期与 `final_closeout` 逐行取自台账原记录；其中 6 份同时回填 phase）。
- 保持原样 40 份：17 份无 `validation` 缺结论日期、1 份旧键 `20261111-figma-tools-context-slim` 缺日期（合计 18 份登记「验收结论未登记」）；其余 22 份为既有规范三字段或既有 `implementation-complete` 无变更项。
- 唯一未勾可执行任务 `20261211-config-page-basics-rules` 顶层任务 8 维持未勾（待验收）；未修改任何 `tasks.md`，未改本规格自身 `spec.json`/`tasks.md`，未改总待办台账、历史快照、既有报告、`packages/**`。
- 台账更新 phase 前→后、验收结论与动作列、汇总段及新增 §4 执行结果；独立只读重算与台账逐行一致。
- 新增 `task-back/brief-5.md` 与本回执；`.log` 不提交；未提交 git。

## 证据明细

- **已回填 phase（12 份，均 `tasks-generated`→`implementation-complete`）**：`20261211-config-page-basics`、`20261216-git-worktree-hero-slot`、`20261216-ui-context-menus`、`20261219-remove-ui-plus-model-badge`、`20261229-open-in-editor-menu-config`、`20261229-session-notification-host-playback`、`20261229-upgrade-dsh-0.3.0-rc.1`、`20261231-config-shared-shell-fixes`、`20261231-docs-ledger-corrections`、`20261231-security-criteria-guards`、`20261231-ui-plus-selector-migration`、`20270101-config-page-rule-closeout`。其中 host-playback 既有 `validation`（NO-GO，2026-12-31，`task-back/closeout-20261231.md`）未改写。
- **已补记 validation 三字段（24 份，均 `GO`）**：`20261129-standards-enforcement`（2026-12-02，`task-back/validate-full.md`）、`20261202-remove-whale-on-desk`（2026-12-02，`task-back/validate-full.md`）、`20261204-client-config-gate`（2026-12-04，`task-back/validate-full.md`）、`20261205-config-migration-tail`（2026-12-05，`task-back/validate-full.md`）、`20261211-config-page-basics`（2026-12-12，`task-back/validate-series.md`）、`20261214-config-page-design-alignment`（2026-12-18，`task-back/validate-full.md`）、`20261215-config-page-form-revision`（2026-12-16，`task-back/evidence-recheck.md`）、`20261215-config-page-rules`（2026-12-18，`task-back/validate-full.md`）、`20261215-locale-meta-gates`（2026-12-16，`task-back/validate-full.md`）、`20261215-plugin-display-meta`（2026-12-16，`task-back/validate-full.md`）、`20261216-cost-panel-provider-credentials`（2026-12-18，`task-back/validate-full.md`）、`20261216-cost-panel-storage-domain`（2026-12-18，`task-back/validate-full.md`）、`20261216-directory-structure-migration`（2026-12-18，`task-back/complete-assertion.md`）、`20261216-directory-structure-rules`（2026-12-17，`task-back/validate-full.md`）、`20261216-git-worktree-hero-slot`（2026-12-18，`task-back/validate-full.md`）、`20261216-oxlint-rule-migration`（2026-12-17，`task-back/validate-full.md`）、`20261216-prompt-hub-overlay`（2026-12-18，`task-back/validate-full.md`）、`20261216-readme-bilingual-rules`（2026-12-17，`task-back/validate-full.md`）、`20261216-ui-context-menus`（2026-12-18，`task-back/validate-full.md`）、`20261217-readme-bilingual-refactor`（2026-12-18，`task-back/validate-full.md`）、`20261228-cost-panel-quick-add`（2026-12-29，`task-back/validate-full.md`）、`20261231-config-shared-shell-fixes`（2026-12-31，`task-back/validate-full.md`）、`20261231-ui-plus-selector-migration`（2026-12-31，`task-back/validate-full.md`）、`20270101-config-page-rule-closeout`（2027-01-01，`task-back/validate-full.md`）。写回前逐份断言无既有 `validation`、日期与路径与原记录一致、路径位于 `task-back/` 下且文件存在、证据文内含对应 `GO` 与日期；`final_verdict` 只取 `GO`。
- **验收结论未登记（18 份，保持原样，不补造）**：17 份无 `validation` 且原最终记录缺结论日期：`20261104-spec-settings-card-migration`、`20261110-session-notification-trigger-align`、`20261113-cost-panel-usage-channels`、`20261121-open-in-app-cross-platform`、`20261123-cost-panel-channel-members`、`20261124-cost-panel-billing-endpoint`、`20261206-gate-parity`、`20261207-figma-two-level`、`20261212-loopback-shared-guard`、`20261216-package-manifest-gates`、`20261216-plugin-publish-metadata`、`20261219-open-in-editor-flat-catalog`、`20261219-remove-ui-plus-model-badge`、`20261229-open-in-editor-menu-config`、`20261229-upgrade-dsh-0.3.0-rc.1`、`20261231-docs-ledger-corrections`、`20261231-security-criteria-guards`；原因均为原记录缺少三要素中的结论日期。另 1 份旧键 `20261111-figma-tools-context-slim`（`result: GO` / `evidence` / `assert` / `audit`）三份证据存在但无日期，旧键原样保留，不补三字段。
- **仍待验收（保持未勾）**：`20261211-config-page-basics-rules` 顶层任务 8（`tasks.md:60`「门禁、文本回归与提交」）；现有证据未明确证明任务 8 的提交、三条门禁 RC=0 与文本回归完成，不补勾。`tasks.md` 零改动。
- **只读重算（独立脚本，重扫 71 个含 `spec.json` 的目录并排除本规格自身 = 70 份；与台账逐行比对）**：
  - `ledgerRows=70`、`scanned=70`；`phase`：`implementation-complete=70`、`tasks-generated=0`。
  - 可执行任务 `1286/1287`（完成/总数）；未勾可执行任务仅 `20261211-config-page-basics-rules:60 8`（1 项）；未勾容器标题 92（不计数）。
  - `validation`：规范三字段 52（既有 28 + 本轮补记 24）、旧键 1、无 17；规范三字段 52 份全部通过字段类型/日期格式/路径存在校验；`final_closeout` 缺失 0。
  - 70 份 `spec.json` 全部可解析；修改后 30 份均为 2 空格缩进 + 末尾换行（`badFormat=0`）；既有 `validation` 与额外键同 HEAD 逐份比对 `verdictDiff=0`（无改写）；非目标键变化 0。
  - `.kiro/specs/**` 的 `git diff --name-only` 为 30 个文件且全部为审计范围 `spec.json`；本规格自身变更 false；台账行与重算差异 0。
- **验证命令**（原始输出 `task-back/impl-5.log`，`.log` 不提交）：
  - `pnpm check:docs` → RC=0，`check:docs通过（扫描 12 项）`，失败 0。
  - `pnpm fmt:check` → RC=0，`All matched files use the correct format.`，失败 0。
- **变更文件面**（30 份 `spec.json` 均为下列路径；另加台账与 task-back 产物）：
  - 同时回填 phase + validation（6）：`20261211-config-page-basics`、`20261216-git-worktree-hero-slot`、`20261216-ui-context-menus`、`20261231-config-shared-shell-fixes`、`20261231-ui-plus-selector-migration`、`20270101-config-page-rule-closeout`。
  - 仅回填 phase（6）：`20261219-remove-ui-plus-model-badge`、`20261229-open-in-editor-menu-config`、`20261229-session-notification-host-playback`、`20261229-upgrade-dsh-0.3.0-rc.1`、`20261231-docs-ledger-corrections`、`20261231-security-criteria-guards`。
  - 仅补记 validation（18）：上述 24 份清单中除去同时回填 6 份后的其余 18 份（`20261129-standards-enforcement`、`20261202-remove-whale-on-desk`、`20261204-client-config-gate`、`20261205-config-migration-tail`、`20261214-config-page-design-alignment`、`20261215-config-page-form-revision`、`20261215-config-page-rules`、`20261215-locale-meta-gates`、`20261215-plugin-display-meta`、`20261216-cost-panel-provider-credentials`、`20261216-cost-panel-storage-domain`、`20261216-directory-structure-migration`、`20261216-directory-structure-rules`、`20261216-oxlint-rule-migration`、`20261216-prompt-hub-overlay`、`20261216-readme-bilingual-rules`、`20261217-readme-bilingual-refactor`、`20261228-cost-panel-quick-add`）。
  - 其他：`docs/todo/20270101-规格证据口径与回填台账.md`（修改）、`task-back/brief-5.md`（新增）、`task-back/impl-5.md`（新增）、`task-back/impl-5.log`（未跟踪、不提交）。
