---
STATUS: READY_FOR_REVIEW
TASK: 5.1 字典与文案
RC: 0
EVIDENCE: /tmp/t51-red.log（RED，RC=1）、/tmp/t51-test.log（464 通过，RC=0）、/tmp/t51-typecheck.log（tsc RC=0）
---

## 变更摘要

- `src/client/i18n/index.ts`：`testButton` 改「测试 / Test」（只写动作词，去掉对象名）；`testFail`、`statusNotMountedSummary`、`statusTestingSummary` 各 zh/en 同步换词，连同两处 KEY 注释共 10 处旧词清零。
- 新增 `labelEnabled` / `hintEnabled` 两键（zh、en 各一份，取值 `settings.field.enabled.label` / `settings.field.enabled.hint`），承接 `R-2-CL-CFG-11` 的标签与说明位。
- hint 文案：写明该字段管「工具是否注册给模型」，假态句「工具未注册给模型」，恢复动作「打开此开关后再保存」，并点明「只点保存不会生效」。
- `tests/client/i18n/locales.spec.ts`：新增两条断言（旧词零命中 + `testButton` 只含动作词；两新键 zh/en 各一份 + hint 的假态与恢复动作语义），文件头断言清单同步。
- 未触碰卡组件、注册点与服务端；无 `TBD` / `TODO` / `FIXME`。
- 注：hint 是单条静态文案；真态是否隐藏该句由 5.2 卡渲染承接，本票只保证假态语义齐备。

## 证据明细

| 项 | 命令 | 结果 |
| --- | --- | --- |
| RED | `pnpm exec vitest run --maxWorkers=1 tests/client/i18n/locales.spec.ts` | RC=1；`Tests 2 failed \| 7 passed (9)`，两条新增用例均为 assertion 级失败（旧词命中、`KEY.labelEnabled` 为 undefined），非测试收集失败 |
| 零命中 | `rg -c "测试连接\|Test connection" src/client/i18n/` | 无输出，RC=1（零命中） |
| 新键 | `rg -n "labelEnabled\|hintEnabled" src/client/i18n/index.ts` | 6 行：KEY 声明 `:43`/`:45`，zh `:112`/`:113`，en `:150`/`:151` |
| 全包测试 | `pnpm -C packages/dsh-figma-mcp test` | RC=0，`Test Files 18 passed (18)`、`Tests 464 passed (464)` |
| 类型检查 | `pnpm -C packages/dsh-figma-mcp typecheck` | RC=0（`tsc --noEmit` 无输出） |
| 改动面 | `git status --porcelain` | 仅 `packages/dsh-figma-mcp/src/client/i18n/index.ts`、`packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts` |
