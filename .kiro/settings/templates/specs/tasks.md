# 实现计划

## 任务格式模板

选用最贴合工作拆分的模式：

### 仅主任务
- [ ] {{NUMBER}}.{{PARALLEL_MARK}} {{TASK_DESCRIPTION}}
  - {{DETAIL_ITEM_1}}（只在需要时写细节。如果这个任务本身独立成立，就省略这些条目。）
  - _Requirements: {{REQUIREMENT_IDS}}_

### 主任务 + 子任务结构
- [ ] {{MAJOR_NUMBER}}. {{MAJOR_TASK_SUMMARY}}
- [ ] {{MAJOR_NUMBER}}.{{SUB_NUMBER}}{{SUB_PARALLEL_MARK}} {{SUB_TASK_DESCRIPTION}}
  - {{DETAIL_ITEM_1}}
  - {{DETAIL_ITEM_2}}
  - {{OBSERVABLE_COMPLETION_ITEM}}（至少有一条细节要写出本任务可观察的完成条件。）
  - _Boundary: {{COMPONENT_NAMES}}_（只用于 (P) 任务。范围显而易见时省略。）
  - _Depends: {{TASK_IDS}}_（只用于不显而易见的跨边界依赖。多数任务省略此项。）
  - _Requirements: {{REQUIREMENT_IDS}}_（只写 ID；不要加描述或括号。）

> **并行标记**：对可以并行执行的任务，在任务号后紧跟插入 ` (P)`。以 `--sequential` 模式运行时省略该标记。
>
> **可选测试覆盖**：当子任务是可延后的、与验收标准挂钩的测试工作时，把复选框标成 `- [ ]*`，并在细节条目中说明所引用的需求。

## 收尾三票格式

任务清单的最后三张票，编号接续 Integration 阶段。三票顺序固定、不可并行、不可标可选：

```markdown
- [ ] {{N}}. 收尾：特性级校验
- [ ] {{N}}.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: {{REQUIREMENT_IDS}}_

- [ ] {{N}}.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [ ] {{N}}.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，同一份证据只跑一次，没有各跑一次
  - 将已有最终结论、日期与证据路径写入 `spec.json.validation` 的 `final_verdict`、`final_closed_at`、`final_closeout`；不以 `phase` 或任务勾选替代验收证据，任务勾选只作进度
  - 可观察完成：`spec.json.validation` 的 `final_closeout` 指向 `task-back/` 下存在的证据文件（相对规格目录），且能按该路径复跑得到相同退出码
```

> V1 与 V2 不得合并为一张票：V1 出结论，V2 判能否把它说成 GO。合并会让「有报告就算过」的漏洞重新出现。V3 只把已有结论、日期与证据路径写回 `spec.json.validation`，不替代 V1/V2 出具结论，也不改判既有 verdict；`phase` 与任务勾选只作进度。
