---
VERDICT: APPROVED
TASK: 7
RC: 0
EVIDENCE: task-back/review-7.md
---

## 评审摘要

第 2 轮整改解决了上一轮驳回点：三组负例样本写在日志内，未改动 `docs/standards/2-client-配置页形态.md` 的判定方式与期望句；样本与现行判据分离，按现行条款逐支判为「判不过（违规）」并命中对应违规形态/判定步骤。标准文档判读前后 sha256 与基线逐字节一致，门禁与 V1–V4 复跑成立，未发现越界改动或残留。批准。

## 机械核验（评审复跑）

- `node scripts/check-standards.mjs` RC=0（`check:standards通过（19 个族登记、145 条条款、31 条规则登记 / 31 条启用）`）。
- `node scripts/check-gate.mjs` RC=0（`check:gate通过（9 个步骤）`）。
- `node scripts/check-repo.mjs spec` RC=1；唯一命中为无关既有中间态 `.kiro/specs/20261215-config-page-form-revision/ui-design.md: -: ui_design.required 为 true 时该契约必须存在`，无 `20261215-config-page-rules` 命中行。
- `git -c core.quotepath=false diff --name-only` 恰 3 个文件：`docs/standards/2-client-设计稿.md`、`docs/standards/2-client-配置页形态.md`、`docs/standards/README.md`；`git diff -- scripts/` 为 0 字节。
- `R-2-CL-CFG-24` 条款块 HEAD 与工作区逐字相同；`docs/standards/1-common-工程基线.md` 不在改动集，`R-1-CM-RT-2` / `-10` 零改动；`packages/**`、`20261215-config-page-form-revision/**` 无已跟踪改动；稿面文件不在改动集。
- 三份标准文档当前 sha256 与 `impl-7-negative-replay.log` 基线一致（`97b7f229…` / `f85d8f55…` / `37df42c3…`）；23 项未跟踪文件全部位于 `.kiro/specs/`。
- 占位标记与硬编码密钥无新增；非行为性任务，RED 阶段 N/A。

## 负例复核

- `-12`：样本为有限集合字段用 `SegmentedControl`（无 `select` / `aria-haspopup`）。现行 `**判定方式**` 要求有限集合字段为下拉且选项集等于取值域，期望比例 100%；样本比例 0%，命中违规形态「取值来自有限集合……却用文本输入或分段控件」，判不过成立。
- `-17`：样本 `onTest()` 读已保存快照、重读失败 catch 返回旧值后直接 `postTest`、不报错。按现行 ④/⑦ 与静态取值来源断言，命中「自动读取型测试读已保存快照」「重新读取失败……未当场报错，或沿用旧值发起测试、写入」，判不过成立。
- `-19`：样本在已有测试结果后由状态读数刷新把描述行覆盖为档位句。按现行 ④「描述行文字保持为测试结果句、未被读数回填」，保持断言不成立，命中「状态读数刷新在有测试结果时改写描述行」，判不过成立。
- 三支样本仅存在于日志，日志引用的条款句、判定方式句、期望句与当前标准文档逐字一致；标准文档全程未改。

## FINDINGS

1. **FYI（非阻塞）**：`-12` 样本落在「九种形态之外的控件」这一违规支，未使用 `input[type="range"]` 缺读数或 `min`/`max` 的滑块负例；这与上一轮 REMEDIATION 明确给出的备选一致（「或九种形态之外的控件」），不构成驳回。若后续需要验证滑块归类本身，可另补一条 range 负例。

## REMEDIATION

无。

## SUMMARY

三组负例对照现行判据判不过、与判定方式分离，标准文档字节未变，门禁与文本回归 V1–V4 均成立，任务 7 通过。
