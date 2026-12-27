---
STATUS: DONE
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.md（本文件「证据明细」节）
---

## 变更摘要

语音白名单收为三类、删除失败音频：`src/routes/voice.ts` 的 `VALID_KINDS` 由 `{completed, failed, question, approval}` 收为 `{completed, question, approval}`（语言仍 `zh/en`）；删除 `assets/voice/zh/failed.mp3`、`assets/voice/en/failed.mp3`，每语言剩 `completed/question/approval` 三项。测试同步收窄：`tests/package-assets.spec.ts` 断言每语言三项、合计六项，并在目录层面断言每语言 mp3 集合恰为三类（不含 `failed.mp3`），保留「`files` 含 `assets`」的发布文件集合断言；`tests/routes/voice.spec.ts` 的装配类 200 遍历由四类改为三类（3×2=6 组合），「读文件失败 → 404」用例改用受支持类别 `completed` 并故意缺失文件，`kind=failed` 归入「三类之外的 kind 均 404」。评审第 1 轮指出的守护缺口以新增 V3e 用例闭合：虚拟 FS 里**存在** `zh/failed.mp3` 时仍断言 404 且 `readVoice` 未被调用，从而把 404 的成因钉在白名单拒绝而非 ENOENT。

## 证据明细

- V3e RED（白名单临时放宽回四类）：`pnpm -C packages/dsh-session-notification test` RC=1，1 failed / 198 passed，`V3e … failed 不在白名单 → 404: expected 200 to be 404` — `/tmp/t13-red-v3e.log`
- V3e GREEN（白名单还原三类）：`test` RC=0，12 文件 / 199 用例全绿 — `/tmp/t13-green-v3e.log`
- 首轮 RED（断言先改、实现未动）：`test` RC=1，2 failed / 196 passed，`zh 目录 mp3 集合 expected [4] to equal [3]`、`?kind=failed&lang=zh expected 200 to be 404` — `/tmp/t13-red.log`
- typecheck：`pnpm -C packages/dsh-session-notification typecheck` RC=0（`tsc --noEmit` 无输出）— `/tmp/t13-tc.log`
- 终态复核：`git status --porcelain` 仅 5 项（`src/routes/voice.ts`、两个测试、两个被删 mp3），`VALID_KINDS` 终态为三类
- 已知非阻塞项：`src/client/**`（`engine.ts`、`i18n/index.ts`、`client/index.ts`）与 `README.md:103` 仍留 `failed` / 旧 `kind` 端点引用，属 4.x 与 7.x 任务面，本任务按边界未触碰
