---
STATUS: DONE
TASK: 5.2
RC: 0
EVIDENCE: logs/spec-settings-card-migration-verify.log
---

## 变更摘要
全量门禁收口（5.1 + 5.2）。九项全绿，末行 `check:all 通过（9 项）`，与需求 8.1 判据逐字一致。

| 项 | 结果 |
| --- | --- |
| lint / fmt:check / check:repo / check:standards | ok |
| check:gate / check:git / typecheck / test / build | ok |
| `pnpm check:all` 进程 RC | **0** |

`dsh-plugin-shared` 无退化：15 files / **157** tests 全绿，与 1.2 基线记录持平。

## 证据明细
`验证证据：logs/spec-settings-card-migration-verify.log ｜ RC=0 ｜ 失败清单=无`
末行 `check:all 通过（9 项）`；`logs/` 下九项分项日志各含 `# exit: 0`。

**过程中修复的一处基线红（已裁决）**：首轮 `check:all` 为 1/9 失败，红在样板包 `dsh-ui-plus` 的 `ui-plus-settings-card.spec.tsx:247`——`makeScope({ enabled: true })` 未传 `onSet`，mock 的 `set` 返回 `undefined`，而壳的结算判据（shell-path spec 的 D7 决定）要求 `accepted === true` 才算成功，故该用例断言「已更新」必红。这是 `20261104-spec-shell-path-write` 的遗留（同文件另两条用例已补 `onSet`，此条漏了）。经用户裁决后只改测试一行（补 `async () => true` 与说明注释），不碰壳与 ui-plus 源码，零产品行为变更。提交 `1003da8`。
