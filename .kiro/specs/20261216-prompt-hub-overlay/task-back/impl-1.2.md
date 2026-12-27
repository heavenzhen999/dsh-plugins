---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.log
---

## 变更摘要

- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 追加第 11 条 `CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay' as const`，既有 10 条槽名语义未动；`src/client/index.ts` 槽名 re-export 列表加该常量并把注释由「其余 9 条」改为「其余 10 条」。
- 先写测试后实现：`tests/client/contracts/slot-names.spec.ts` 钉住新常量取值、断言 11 条槽名两两不同、模块只导出这 11 条常量；`tests/client/contracts/client-entry.spec.ts` 的 client 入口槽名集合同步到 11 条（改前 3 条用例失败）。
- `packages/dsh-plugin-shared/README.md` 槽名表改为「十一条」并列入新常量；导出使用方清单新增 `CONVERSATION_INPUT_OVERLAY_SLOT` 行。
- `docs/limits/plugin-shared.md` 槽名清单/计数由九条改十条口径（含新常量、静默失效入口补「输入区浮层」、零消费槽清单与「十一条钉值」口径同步）。
- 版本四处 lockstep 核对为 `0.17.0`（`package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md`），未设 `0.18.0`；`src/version.ts` 未改。
- CONCERNS（中间态）：使用方清单消费包列登记为「无」而非任务原文的 `dsh-prompt-hub`——`R-2-CM-SHARE-4` 判据要求消费包列与实际 `import` 等集，`dsh-prompt-hub` 尚未导入该常量（其导入属任务 3.1），登记为 `dsh-prompt-hub` 会让门禁当场报漂移；该行随 3.1 落地时改为 `dsh-prompt-hub` 与实际消费文件。
- 6 个改动文件全部在 `_Boundary: dsh-plugin-shared_` 与 `docs/limits/plugin-shared.md` 内；未改 tasks.md、未提交、未提前加入 hero/shell 槽名。

## 证据明细

- RED：`.log` 内 `=== RED` 段（`:1`–`:133`），`pnpm -C packages/dsh-plugin-shared test` RC=1，Test Files 2 failed / Tests 3 failed（326 中 323 通过）。
- GREEN：`.log` 内 `=== GREEN` 段，`typecheck` RC=0、`test` RC=0、Tests 326 passed。
- 格式与门禁：`.log` 内 `=== format/lint/gate` 段，`oxfmt` RC=0、`oxfmt --check` RC=0、`oxlint` RC=0（0 warnings / 0 errors）、`check-repo shared`/`deps`/`docs`/全段均 RC=0（`R-2-CM-SHARE-4` 零违规）。
- 全文日志：`task-back/impl-1.2.log`。

---

model: deepseek-v4.1-flash；reasoning_effort: high
