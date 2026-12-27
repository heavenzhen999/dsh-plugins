---
STATUS: DONE
TASK: 5
RC: 0
EVIDENCE: task-back/impl-5.log
---

## 变更摘要

- 整改 Finding 1（Critical）：`scripts/check-standards.mjs` 的 S5 在入口导出某条规则但目录缺对应规则文件时，于入口注册行报 `R-1-CM-RS-4` 缺失并非零退出；缓存入口源码行并抽出 `indexLineOfRule`，`sourceOf` 回退入口行供消息核对定位，不再静默回退。
- 整改 Finding 2（Important）：S6 新增规则文件 stem 集合与入口导出、本地规则登记表、配置启用面的双向差集断言；规则文件多出或登记/启用侧与规则文件集合不一致时以 `R-1-CM-RS-2` 报出集合差异，位置指向对应规则文件；已由 S5 报出的入口缺文件方向与既有登记/启用单一差异不重复报，零规则、零消息仍只报一条。
- 只改 `scripts/check-standards.mjs`（既有未提交适配上补齐并用 `oxfmt` 格式化）；未改规则文件、入口、配置、文档或 `tasks.md`，未暂存、未提交，临时探针改动逐项恢复并校验 `restored_cmp_rc=0`。
- 受控负例复核：入口导出缺规则文件在 `index.mjs:85` 报缺失（RC=1，1 条）；孤立规则文件 `R-1-CM-TYPE-9.mjs` 报四集合不一致（RC=1，1 条，指向该文件）；规则文件/入口有而登记与启用同时缺该规则报集合差异（RC=1，1 条）；其余 8 个既有负例复跑均 RC=1 且零规则/零消息仍各 1 条。
- 干净复验：四集合各 46 且双向差集为空、全部 `error`（`set-check RC=0`）；`node scripts/check-standards.mjs` RC=0、`node scripts/check-repo.mjs` RC=0、`pnpm check:all` 9 项全过 RC=0（含 `fmt:check`）。

## 证据明细

- 整改负例（`task-back/impl-5.log` 第 60–77 行）：probe 9 入口导出缺规则文件 → `scripts/oxlint-plugin-dsh/index.mjs:85: R-1-CM-RS-4: 本地规则「dsh/R-1-CM-TYPE-1」缺少对应规则文件 scripts/oxlint-plugin-dsh/R-1-CM-TYPE-1.mjs，消息核对回退入口定位`，RC=1；probe 10 孤立 `R-1-CM-TYPE-9.mjs` → `scripts/oxlint-plugin-dsh/R-1-CM-TYPE-9.mjs: R-1-CM-RS-2: 规则 R-1-CM-TYPE-9 的集合不一致：规则文件 有它，入口导出、本地规则登记表、配置启用面 缺它`，RC=1；probe 11 登记与启用同时缺规则 → `scripts/oxlint-plugin-dsh/R-1-CM-TYPE-1.mjs: R-1-CM-RS-2` 集合不一致，RC=1；均 `restored_*_cmp_rc=0`、无残留。
- 既有负例复跑（同文件第 1–59 行）：入口静态导入缺文件（Node `ERR_MODULE_NOT_FOUND`）、缺 `（R-…）` 括注、编号 `R-1-CM-TYPE-999` 不在生效集合、登记缺行、配置缺项、零规则、零消息、部分规则缺消息均 RC=1，均恢复成功；零规则/零消息输出各恰 1 条。
- 四集合核对（同文件第 80–95 行）：`ruleFiles=46`、`entryKeys=46`、`registryRows=46`、`enabledDsh=46`，六个方向差集为空，`nonErrorLevels: []`，`allSetsEqual: true`，`set-check RC=0`。
- 干净门禁（同文件第 97–105 行起）：`node scripts/check-standards.mjs` RC=0（19 族 / 145 条款 / 55 规则登记与启用）、`node scripts/check-repo.mjs` RC=0（22 段 / 9 包）、`pnpm check:all` RC=0（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build 9 项全过）。
