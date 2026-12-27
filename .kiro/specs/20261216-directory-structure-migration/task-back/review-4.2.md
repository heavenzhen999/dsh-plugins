## Review Verdict
- VERDICT: APPROVED
- TASK: 4.2
- MECHANICAL_RESULTS: Tests PASS（`test --maxWorkers=1` RC=0 42 文件/894 用例；`typecheck` RC=0；`check-standards` RC=0；`check-repo` 全局 RC=1 但 `dsh-git-worktree` 命中 0）；TBD/TODO CLEAN；Secrets CLEAN；Static PASS；Boundary WITHIN（50 R + 1 D + 6 M，无越界文件）；Boundary audit CLEAN（转出集合仅路径变、恒等面仅 `shared/config.ts` 1 行注释）；RED phase N/A（机械迁移）
- FINDINGS:
  1. CONCERN① 判定：包 README 5 行 7 处 `src/host/*`、`tests/host/*` **不属本任务必须修范围**——该布局由 `2279ad01`（20261101 六面收口）退役，其中 `host/commands.ts`（拆两文件）、`host/settings.ts`（并入 `shared/config.ts`）无 1:1 映射，PathMap 无法命中；同 README 另有同期遗留的 `src/client/worktree-panel.tsx`，属该 spec 的文档欠账；需求 4.2 的「旧 Node 面路径」= 本批四张面，实测残留 0。建议另开文档票或在收口批人工定映射后修。
  2. CONCERN② 成立：`client/index.ts:196/430` 实读为 `ctx.get?.('uiWorkspace')`、`:345` 为 `openInEditorMenu`（原 `:266/460` 均非目标符号，`:554` 越界，文件 490 行）；`2-common`/`1-common` 本包全部条目逐行实读同符号（`index.ts:80/94/97/159/167/179`、`lookup-service.ts:60/82`、`resolve-cwd.ts:13`、`workspace.ts:62`、`git.ts:44`、`manager.ts:59`、`index.ts:87`→`:94-96` 为 catch 归一），闸门文档未动条款语义；`docs/limits` 仅 1 行路径，版本 v0.16.0 与限制描述未变。
  3. Suggestion：`packages/dsh-plugin-shared/README.md:60/61/63` 通配条目 `packages/*/src/routes/shared/route-face.ts` 对已迁 4 包已不成立（非本包特有），沿用批 3.1/4.1 口径未改；建议收口批按包拆行。
  4. FYI：`verify-batch-6` 证据与本次独立实测逐项一致（42/894、本包 `check-repo` 0、typecheck 0、`.gitignore` 删后根覆盖 4/4），无虚报；`.kiro/steering/roadmap.md` 的未暂存改动为预存，非本批产物，提交时不得纳入。
- REMEDIATION: —（APPROVED；FINDINGS 1/3 为非阻塞建议）
- SUMMARY: 50 项 `git mv`（含 11 处拍平、无同名冲突、历史保留）与路径/行号/标签同步均与需求 1.1–8.3 一致，测试与门禁独立复测通过，边界内无越界改动。
