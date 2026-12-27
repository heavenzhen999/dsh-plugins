# 负例不适用说明（任务 5.2）

- 日期：2026-12-17（Asia/Shanghai）
- 适用任务：5.2 内容唯一真源、主题文档与改动边界核对

## 判定

本 spec 不修改规则条款与门禁判据，**不新增负例**；任务 5.2 是核对、边界内主题文档修正与证据落盘，不注入违规样本、不改任何规则面文件。改动边界核对已确认：相对基线 HEAD `db30313573d7f1961be8b046a257cfc15f505250`，`docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`scripts/**` 全部零改动；`docs/projects/配置页整包配置槽契约.md` 第 4 节的修正属任务 5.2 的 `Topic Docs Extraction` 允许范围（见 `task-back/integration-content.md` §2 / §4）。

## 依据

1. **规则面负例复验已在 `20261216-readme-bilingual-rules` 完成**：
   - 注入矩阵与实测记录：`.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md`（3.1–3.5，覆盖 `R-1-CM-DOC-2` / `-5` / `-8` / `-10` 与 `R-1-CM-RT-10` / `-11` 的负例注入、消息逐字回填）；
   - 条款回填与复核：`impl-3.5.md`、`impl-4.1.md`；
   - 收尾断言与复核：`complete-assertion.md`、`evidence-recheck.md`。
   本 spec 复用该结论，不重跑负例注入矩阵。
2. **迁移期既有门禁在真实迁移结果上零命中**：
   - `node scripts/check-repo.mjs docs coordinates deps root package-json packages shared spec` 退出码 `0`、零条目（`check:repo通过（扫描 8 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。其中 `docs` 段在 10 对成对 README 与 11 篇主题文档上执行 `R-1-CM-DOC-5` / `-8` / `-10` 等既有判定，`coordinates` 段执行 `R-1-CM-DOC-2` 坐标判定，`root` / `package-json` / `packages` / `shared` 段覆盖白名单与机器解析表，全部零违规。
   - 任务 5.1 已核对英文表非解析源：仅改根 `README.en.md` 包清单表与共享库 `README.en.md` 导出使用方表各一行时，`node scripts/check-repo.mjs packages shared` 判定与基线逐字一致，还原后零条目（见 `task-back/impl-5.1.md`、`task-back/integration-tables.md`），证明 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 未因双语迁移改变解析源。
   - `R-1-CM-DOC-2` / `-8` 既有检查在真实产物上零条目：包 README 中英文无计划期坐标；根 README、主题文档与包 README 无死链、无裸路径引用、`sh` 代码块首行符合约定（`docs` / `coordinates` 段合并输出零条目、退出码 0）。

## 结论

任务 5.2 及本 spec 的负例面**不适用**：规则面判据与条款未被本 spec 改动，无新增负例可跑；负例能力由 `20261216-readme-bilingual-rules` 的注入复验证据承担，迁移期的正确性由既有门禁在真实迁移结果上的零命中、5.1 的英文表非解析源核对与 `R-1-CM-DOC-2` / `-8` 既有检查共同证明。本任务不注入违规样本、不改规则文件，也不重跑规则面负例矩阵。
