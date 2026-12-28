---
VERDICT: APPROVED
TASK: 4.2
RC: 0
EVIDENCE: task-back/review-4.2.md
---

## 评审摘要

- 增量复评结论：上一轮 2 项 Important 均已按 REMEDIATION 修正并复核，其余结论与改动范围保持不变；本次复评通过（APPROVED）。
- 阻塞 1 已解除：`docs/projects/internal-contracts/open-in-editor.md:137-138` 测试目录现为 `tests/client/components/menu/` 与 `tests/client/components/settings/`，与 `find packages/dsh-open-in-editor/tests/client` 实际目录及 `design.md:203` 一致；`verify-static.md:23` 同步记录该修正，且保留 `tests/client-index.spec.ts` 位于 `tests/` 根。
- 阻塞 2 已解除：`verify-static.md:18` 失败反馈现指向 `session-menu-contribution.ts:64-75,104-113`（复制 `failureLabel` :69、打开失败 `notify` :110）与 `workspace-menu-contribution.ts:66-77,79-89`（打开失败 `notify` :72、复制 `failureLabel` :83），逐行核对实现一致；`verify-static.md:19` 注销/中止改引实现 `session-menu-contribution.ts:83-91,147-151`、内部契约 `:90` 与测试 `session-menu-contribution.spec.ts:627-668`（AbortError 中止）及 `:684-709`（注销后返回空数组/旧动作不执行），移除不支持的 limits 引用。
- 可观察完成成立：独立复跑 `node scripts/check/r-docs/index.mjs`、`node scripts/check/r-repo/index.mjs`、`pnpm exec oxfmt --check` 均 RC=0，失败清单为空；`git diff` 仍仅修改 DocsSet 文档 `docs/projects/internal-contracts/open-in-editor.md`（1 file +7/-6），未改生产源码/测试/配置/版本号/`tasks.md`/需求设计正文/旧 spec 产物；未运行全量测试套件；结论已落盘且无未解决项。

## 证据明细

- 独立复跑（整改后当前工作区）：
  - `node scripts/check/r-docs/index.mjs` → RC=0（`check:docs通过（扫描 12 项）`）
  - `node scripts/check/r-repo/index.mjs` → RC=0（`check:repo通过（扫描 6 项）`）
  - `pnpm exec oxfmt --check` → RC=0（1066 文件全通过）
  - 首轮 9 项静态门禁（r-repo/r-pkg/r-code/r-docs/r-test/r-host/r-client/r-config/r-gov）与首轮 oxfmt 已于上一轮独立复跑全部 RC=0，本轮未改代码/配置，无需重跑其余项。
- 整改差异核对：
  - `docs/projects/internal-contracts/open-in-editor.md` 相对首轮仅新增两处路径前缀 `components/`（`:137`、`:138`），其余 3 处原有修正（§5 `:92` 共存条、§6 `:111,114` `fields.ts`/`FIELDS` 与中英文显示名/说明、`:132` 源码布局）未回退，与实现事实一致。
  - `verify-static.md` 第 18-19、23、26 行已按上述事实更新；第 14-17、20-22、24 行其余核对口径与行号经上轮抽查仍成立（双目标/order、开关文案与独立、cwd 降级、旧入口退役、能力登记 `client/index.ts:155/169` 与 `host/index.ts:46`、共享使用方清单、DocsSet 旧口径 grep 无匹配）。
- 边界与机械检查：`git status --porcelain` 仅 `M docs/projects/internal-contracts/open-in-editor.md` 与 task-back 产物（`impl-4.2.md`、`verify-static.md`、`review-4.2.md`）；占位符/密钥 grep 无新增命中；未创建提交，未触碰 `.log` 版本跟踪。
- 结论：两项阻塞已解除，无剩余必须修复项，任务 4.2 通过。
