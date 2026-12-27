## Review Verdict
- VERDICT: APPROVED
- TASK: 3.1
- MECHANICAL_RESULTS: Tests PASS（落盘证据 RC=0、25 文件/295 用例=基线；独立 `tsc --noEmit` RC=0）｜TBD/TODO CLEAN｜Secrets CLEAN｜Static PASS（`check-repo faces` RC=0 本包 0 命中；全库 RC=1 的 242 处均他包存量）｜Boundary WITHIN｜Boundary audit CLEAN｜RED N/A（机械搬迁，等价=用例数+转出集）
- FINDINGS: 1) FYI `docs/standards/2-client-配置页形态.md:258,286` 的陈旧符号（`BadgeTone`/`badgeOf`/`.badge:57-101`）经 HEAD 复核实为 20261215 改版遗留、本批未引入，迁移自有引用（`host/behaviors/status.ts:33-60`=foldState、`:22`=command、`i18n:92/93/95/96/97/119`、`settings-card.spec.tsx:386-394`）逐条同符号 → 不属本任务应修范围，另立文档修复项
  2) FYI 共享 README 的 `oxfmt` 重排他包两行纯空白（`git diff -w` 内容差 1 行），为保 `fmt:check` 绿的合理副作用，无内容变更
  3) IMPORTANT（控制器动作，非实现缺陷）工作区仍留早前阻塞轮 `tasks.md` 的 `_Blocked:` 行（与 READY_FOR_REVIEW 矛盾）与未跟踪 `task-back/debug-3.1.md`；实现者被边界禁止改 `tasks.md`
- REMEDIATION: 无（准入通过）；提交前删除 `tasks.md` 陈旧 `_Blocked:` 行、勿夹带 `roadmap.md` 既有改动，并为 FINDINGS 1 另立文档修复项
- SUMMARY: 19 rename/拍平无冲突/深度 5/冻结面未动/@module 与活引用同步全部核对通过，两处 CONCERNS 均不在本任务整改范围
