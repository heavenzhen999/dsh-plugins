---
STATUS: APPROVED
TASK: 1.2
RC: 0
EVIDENCE: task-back/review-1.2.md
---

## 变更摘要

- 结论 APPROVED：需求 8.1（槽名 + 导出）、8.2（测试/清单/limits）、8.3（四处版本 `0.17.0`）、8.4（总数 11、不越界）由评审者自跑命令与读 diff 逐条核实，非采信实现者报告。
- 用户点名的问题：README 消费包列登记「无」而非 `dsh-prompt-hub` **属可接受，且为本时点唯一自洽写法**——`R-2-CM-SHARE-4` 的清单面是清单与实际 import 的**等集**比较（`scripts/check-repo.mjs:2864`），而消费包 import 属任务 3.1（`_Depends: 1.2`），本任务 `_Boundary: dsh-plugin-shared` 不得越界改消费包；提前登记会当场报漂移、并违反本任务自己的「`R-2-CM-SHARE-4` 零违规」完成判据。
- 现态为真：`grep -rn CONVERSATION_INPUT_OVERLAY_SLOT packages`（除共享包自身）零命中，登记「无」与实况一致；3.1 落地 import 后该行必然被门禁判红，翻转不会被静默漏掉。
- 遗留承接（非本任务可解）：`docs/limits/plugin-shared.md` 把该槽列入「零消费方」的文字无门禁覆盖；`tasks.md` 3.1 未写明「同批翻转 README 该行 + 移除 limits 零消费表述」，建议控制器在 3.1 验收补记。

## 证据明细

### 机械检查（评审者自跑，2026-12-17）

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-plugin-shared typecheck` | 0 | 无输出 |
| `pnpm -C packages/dsh-plugin-shared test` | 0 | 23 files / 326 tests passed（与实现者报告一致） |
| `node scripts/check-repo.mjs shared` | 0 | `check:repo通过（扫描 1 段 / 9 包）` |
| `node scripts/check-repo.mjs deps` / `docs` | 0 / 0 | 通过 |
| `node scripts/check-repo.mjs`（全段） | 0 | `扫描 25 段 / 9 包` 通过 |
| `pnpm exec oxfmt --check <6 改动文件>` | 0 | All matched files use the correct format |
| `pnpm exec oxlint --config .oxlintrc.json --deny-warnings <6 改动文件>` | 0 | 无告警 |

- 占位标记（TBD/TODO/FIXME/HACK/XXX）：CLEAN（命中项均为「token」「access」等既有词，非占位）。
- 硬编码密钥：CLEAN。
- 边界：改动面 `packages/dsh-plugin-shared/{src/client/contracts/slot-names.ts, src/client/index.ts, tests/client/contracts/{slot-names,client-entry}.spec.ts, README.md}` + `docs/limits/plugin-shared.md`，全部落在 `_Boundary: dsh-plugin-shared` 与其文档面内；未触及上游 `20261216-ui-context-menus` 产物、未加 hero/shell 常量、未改 `tasks.md`、未提交。
- RED 阶段：VERIFIED。`task-back/impl-1.2.log:1-45` 实测 RC=1，`slot-names.spec.ts` 13 用例 2 失败（新常量钉值、模块导出清单）、`client-entry.spec.ts` 1 失败，合计 2 files / 3 tests，与任务验收面对应。

### 需求逐条核实（自读 requirements.md 与 diff）

- 8.1：`slot-names.ts:38` 为 `'conversation.input.overlay' as const`；`src/client/index.ts` 槽名 re-export 列表新增该名并同步注释「其余 10 条」；既有 10 条取值与顺序未动（diff 只有追加与注释计数）。槽名字面量在共享包 `src/client/**` 仅此 1 处（`grep -rn conversation.input.overlay packages/dsh-plugin-shared/src` 单命中），符合「唯一落点」。
- 8.2：`slot-names.spec.ts` 新增取值钉死 + 「11 个槽名两两不同」`Set(...).size === 11` + 模块导出清单；`client-entry.spec.ts` 入口 `_SLOT` 集合断言同步为 11 条（该文件未在原任务清单中列出，但不改则包测试必红，属必要同批修正，仍在边界内）。README 槽名表条数改为「十一条」，limits 计数「九条→十条」+ 失败面补「输入区浮层」+ 零消费方清单补该槽 + 「十条钉值→十一条钉值」。
- 8.3：四处版本点位实测同为 `0.17.0`——`package.json:3`、`tests/version.spec.ts:59`、`README.md:3`（`> 当前版本：**v0.17.0**`）、`docs/limits/plugin-shared.md:3`（`> 对应当前版本：**v0.17.0**`）；`src/version.ts` 未在 diff 内，无字面量。未出现 `0.18.0`。
- 8.4：11 条口径（槽名表注释、README 表、limits 表、两处测试）一致；上游 10 条语义未改；无 hero/shell 常量。

### 用户点名问题的判定依据

1. 门禁口径是**等集**不是子集：`parseShareRegistry` 取消费包列的反引号项（`scripts/check-repo.mjs:2806-2829`），`checkSharedExports` 把它与各包 `src/`、`tests/` 实际 import 的包名集合做 `join()` 全等比较（`:2852-2870`）。因此「清单写 `dsh-prompt-hub`、实际无 import」与「清单写「无」、实际有 import」**两个方向都报**。
2. 顺序是硬约束：任务 1.2 与任务 3.1 的 `_Depends: 1.2` 决定了 import 只能晚于本任务；本任务 `_Boundary: dsh-plugin-shared` 禁止先改 `packages/dsh-prompt-hub/src/client/components/panels/register.ts`。故 requirements 8.2 与 design:164/277 中「登记消费包 `dsh-prompt-hub`」与本任务「`R-2-CM-SHARE-4` 零违规」在 1.2 时点互斥，属 spec 内部时序张力，非实现缺陷。
3. 实现者的选择正确：登记「无」既真（实测零消费方）又过门禁；若强行登记 `dsh-prompt-hub`，本任务的可观察完成（`R-2-CM-SHARE-4` 零违规）当场失败，且把假事实写入共享包 README。CONCERNS 已如实披露，非静默替换。
4. 风险可控：3.1 一旦落地 import，`:2864` 的等集比较立刻判红，该行翻转被门禁强制；因此「中间态被遗忘」不成立（README 侧）。**未被门禁覆盖的是** `docs/limits/plugin-shared.md:12` 的「`CONVERSATION_INPUT_OVERLAY_SLOT` 本仓当前零消费方」一句——3.1 之后即为错述，而 `tasks.md` 3.1/3.3/3.4 均未点名改它（3.3 的边界只含 `docs/limits/prompt-hub.md`）。这是本条唯一需要控制器补记的承接项。

### 其它观察（不阻断）

- `slot-names.spec.ts` 的「11 个槽名两两不同」在 RED 期能以 `undefined` 充当第 11 个成员而通过（`Set` 里 undefined 也计入 size）；该断言本身不能证明 11 条都是真常量，但取值钉死与出口清单断言已覆盖该行为，故仅作提示。
- README 使用方清单行内「消费文件」列写 `—` 与既有零消费行形态一致，未越出 design:164 的「实际导入处」口径（当前无导入处）。
