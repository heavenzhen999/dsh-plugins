---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/verify-4.1.md
---

## 变更摘要

- 首轮：`scripts/check-repo.mjs` 的 `package-json` / `config` / `scripts` 段补 RT-1、RT-2（多出键、
  `types`、双键与产物指向、共享库 src 直指、纯 Node 三键档）、RT-8 `engines.dsh`、RT-6 固定集、
  RT-4 纯 Node 分档、RT-13 包内重复脚本；新增 `artifacts` 段（RT-12），`SEGMENTS` 18 → 19。
- 第 1 轮：R1 补 RT-3 的 `extends` 目标判定；R2 补 RT-13 后缀判据；R3 把 RT-1 改为 major 语义；
  R4 重写 `verify-4.1.md` §1 两行；R5 把 `artifacts` 入库面改走 `listTrackableFiles()`。
- 第 2 轮（R7）：`configFactoryModules()` 改由 `parseImports()` 解析包配置的**导入语句**得出放行集
  （注释与普通字符串提及不产生放行）；放行只免「后缀非 `.mjs`」一项，命名面独立按 `KEBAB_STEM`
  判（`tsdown.base.ts` 合规、`Evil.ts` 违规）；条款口径三处（代码注释、`inventory.md` 差异列、
  `verify-4.1.md` §1/§4）同步为「导入说明符」。
- `inventory.md`：RT 族「缺口」列清空；RT-1/2/3/4/6/8/10/11/12/13 的「差异」列按实况改写；波次汇总
  按本族 4 条缺口递减（波次 3 33 → 29，合计 54 → 50）。
- 整改后 33 例注入（含 8 例合规对照）+ R7 的 7 例成对验证全按预期；验收 10 条命令全 RC=0。

## 证据明细

- 判据集合映射表（RT 15 条，含 RT-1 / RT-3 / RT-13 整改后的口径）：`task-back/verify-4.1.md` §1。
- 第 1 轮处置表（R1–R5）：`verify-4.1.md` §2；逐例注入读数（33 例）：§2.1。
- 第 2 轮 R7 成对验证（注释 → 红、字符串 → 红、真实 import → 绿、删 import → 红、放行不免命名、
  现仓两处工厂仍绿）：`verify-4.1.md` §2.2。
- 验收读数（6 段 + 全段 19 段 + `check:standards` + `lint` + `fmt:check`，全 RC=0）：`verify-4.1.md` §3。
- 命令原始输出：`task-back/impl-4.1.log`（不入库，末段为第 2 轮整改后的注入与验收记录）。
- CONCERNS 5 条（RT-8 inject ⇄ devDependencies 未建、RT-10 允许集含 `SKILL.md`、RT-11 不判根级
  目录越界、RT-6 判定面止于 `packages/*/tsconfig.json`、RT-13 对 `scripts/lib/*.ts` 的登记偏离）：
  `verify-4.1.md` §4，同批落在 `inventory.md` 的「差异」列。
- 边界：未改 `tasks.md`；未创建任何提交（`git add` / `git commit` 均未执行）；未引入新依赖
  （`resolve` 来自已引入的 `node:path`；`node:child_process` 已不再由本文件引用）。
