---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.md
---

## 变更摘要

- 为既有 21 条本地规则各建负例（`R-1-CM-NAME-7` 下划线前缀与标识符大小写两面各 1 条，共 22 条），逐条在拆分后单规则配置下运行 oxlint 命中。
- 基线取 `git show 48fb65b0^:scripts/oxlint-plugin-dsh/index.mjs`，按条款映射旧规则名，逐条比对命中数、文件/行/列与消息文本，全部一致。
- 汇总：`COVERAGE rules=21/21 cases=22 failures=0`；`RESIDUE fixture=false cfg=false`，临时负例与配置已清理。
- `pnpm check:all` 9 项通过，`RC=0`。
- 原始输出：`task-back/impl-6.1.log`（未跟踪，不提交）。

## 证据明细

基线提交：`48fb65b0^` 旧插件单体；拆分后入口：`scripts/oxlint-plugin-dsh/index.mjs`。逐条使用只启用目标规则的临时配置运行 oxlint（`--format=unix`），断言退出码 1、规则名 `dsh(R-1-…)`、消息含条款编号括注，并与旧规则同名映射逐项比对（差异 0）。

| 规则 | 负例（`packages/probe-regression-6-1/…`） | 命中位置 | 条款编号与消息摘要 | 旧规则基线 |
|---|---|---|---|---|
| R-1-CM-NAME-1 | `src/BadFile.ts` | 1:1 | R-1-CM-NAME-1 文件名「BadFile」不是 kebab-case 形态 | file-name-case 一致 |
| R-1-CM-NAME-2 | `src/BadDir/probe.ts` | 1:1 | R-1-CM-NAME-2 目录名「BadDir」不是 kebab-case 形态 | dir-name-case 一致 |
| R-1-CM-NAME-3 | `src/a/b/c/d/probe.ts` | 1:1 | R-1-CM-NAME-3 路径自仓库根起 8 段超过上限 6 | max-path-depth 一致 |
| R-1-CM-NAME-4 | `src/same/same/probe.ts` | 1:1 | R-1-CM-NAME-4 出现相邻重复段「same」 | no-repeated-path-segment 一致 |
| R-1-CM-NAME-7（下划线前缀） | `src/probe-name7-underscore.ts`（类字段 `_secret`） | 2:3 | R-1-CM-NAME-7 标识符「_secret」用下划线前缀模拟私有 | no-underscore-member 一致 |
| R-1-CM-NAME-7（标识符大小写） | `src/probe-name7-case.ts`（`probe_value`） | 1:7 | R-1-CM-NAME-7 标识符「probe_value」用下划线连接词命名 | identifier-case 一致 |
| R-1-CM-TYPE-1 | `src/probe-type1.ts`（`any`） | 1:26 | R-1-CM-TYPE-1 禁止使用 any 类型 | no-any 一致 |
| R-1-CM-TYPE-2 | `src/probe-type2.ts`（`as never`） | 1:27 | R-1-CM-TYPE-2 禁止 as never 断言 | no-as-never 一致 |
| R-1-CM-TYPE-8 | `src/probe-type8.ts`（默认导出） | 2:1 | R-1-CM-TYPE-8 禁止默认导出 | no-default-export 一致 |
| R-1-CM-DOC-1 | `src/probe-doc1.ts`（`v0.1.0 已移除`注释） | 1:1 | R-1-CM-DOC-1 注释写了变更史 | no-change-history 一致 |
| R-1-CM-DOC-2 | `src/probe-doc2.ts`（`// P-03`） | 1:1 | R-1-CM-DOC-2 文本引用了计划期坐标 | no-plan-coordinate 一致 |
| R-1-HS-LIFE-1 | `src/probe-life1.ts`（顶层 `setInterval`） | 1:1 | R-1-HS-LIFE-1 「setInterval」写在 `ctx.effect` 之外 | effect-for-resources 一致 |
| R-1-HS-LIFE-2 | `src/probe-life2.ts`（effect 内 `ctx.on`） | 3:5 | R-1-HS-LIFE-2 `ctx.on(` 写在 `ctx.effect` 回调内 | no-wrapped-on 一致 |
| R-1-HS-LIFE-3 | `src/probe-life3.ts`（apply 写模块级集合） | 4:3 | R-1-HS-LIFE-3 `apply` 内写模块级集合「registry」 | reentrant-apply 一致 |
| R-1-HS-LIFE-4 | `src/probe-life4.ts`（`ctx.get('probe').value`） | 2:17 | R-1-HS-LIFE-4 `ctx.get('probe')` 结果直接解引用 | optional-service 一致 |
| R-1-HS-ROUTE-1 | `src/routes/probe-route1.ts`（工厂引用 `ctx`） | 1:8 | R-1-HS-ROUTE-1 工厂函数 `createProbeRoute` 内触达 `ctx` | route-factory 一致 |
| R-1-HS-ROUTE-3 | `src/routes/probe-route3.ts`（读体在围栏前） | 2:16 | R-1-HS-ROUTE-3 「readJsonBody」出现在信任围栏之前 | loopback-first 一致 |
| R-1-HS-ROUTE-6 | `src/routes/probe-route6.ts`（effect 外 register） | 2:3 | R-1-HS-ROUTE-6 `ctx.webServer.register` 写在 `ctx.effect` 之外 | route-effect 一致 |
| R-1-CL-VIEW-1 | `src/client/ProbeView.tsx` | 1:1 | R-1-CL-VIEW-1 文件名「ProbeView」不是 kebab-case | component-file-case 一致 |
| R-1-CL-VIEW-2 | `src/client/probe-fc.tsx`（`React.FC`） | 1:25 | R-1-CL-VIEW-2 组件用 `React.FC` 声明 | no-react-fc 一致 |
| R-1-CL-I18N-3 | `src/client/probe-i18n3.tsx`（JSX 中文文本） | 2:15 | R-1-CL-I18N-3 面向用户的文案字面量未经注入的 `t()` 取值 | no-hardcoded-text 一致 |
| R-1-CL-I18N-5 | `src/client/probe-i18n5.tsx`（静态 style 对象） | 2:15 | R-1-CL-I18N-5 行内 style 属性值全为字面量 | no-inline-style 一致 |

- 探针清理核验：`RESIDUE fixture=false cfg=false`，`git status --porcelain` 无探针残留。
- 门禁复核：`pnpm check:all` `RC=0`（lint、fmt:check、check:repo、check:standards、check:gate、check:git、typecheck、test、build 共 9 项通过）。
- 原始输出落盘：`task-back/impl-6.1.log`。
