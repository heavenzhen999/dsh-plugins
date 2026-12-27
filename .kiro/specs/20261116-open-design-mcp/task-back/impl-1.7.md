---
STATUS: READY_FOR_REVIEW
TASK: 1.7
RC: 0
EVIDENCE: task-back/logs/impl-1.7-{red-test,red-typecheck,typecheck,test,rg-any,lint,fmt,fmt-check,check-repo}.log
---

# 任务 1.7 回执 · 定义共用契约（纯类型面 + 一个常量）

## 变更摘要

按 RED → GREEN 落定共用面，本票**不写任何运行时逻辑**：新增两个类型模块与一份契约 spec。

### 1) 契约 spec 先行（RED 阶段）

`packages/dsh-open-design-mcp/tests/shared/contracts.spec.ts`（16 个用例）

- 两层断言纪律：**类型层**靠夹具的形状注解 + `assertNever` 穷尽性兜住（联合新增变体而夹具不跟随即 `tsc` 红），**值层**只判唯一常量的取值与判别联合的运行时判别字段；
- 覆盖：`SERVER_NAME` 取值与字面量类型双向钉死、`ParsedServer` 四必填 + 三可缺省、`ParseResult` 两支与四类失败（含点路径字段名）、`RegistrationState` 五态、`StatusView` 的 `hasConfig` / `command?` 三形态、`StatusReaders` 三方法、`ProbeOutcome` / `DetectOutcome` 两支；
- 该 spec 与源同为「跨半区共用面」，故一份 spec 覆盖 `server.ts` 与 `paste.ts` 两个模块（两者互为类型导入，拆两份会把同一组夹具抄两遍）。

### 2) 两个类型模块（GREEN 阶段）

`packages/dsh-open-design-mcp/src/shared/server.ts`
- `SERVER_NAME`（值 `'open-design'`）、`ParsedServer`（含 `scriptPath?` / `dataDir?`）、`RegistrationState`（五态）、`StatusView`（含 `hasConfig` 与 `command?`）、`ProbeOutcome`、`DetectFailure`、`DetectOutcome`、`ManagedServerView`、`ResolvedConfigView`（`enabled: boolean` / `parsed: ParseResult | null`）、`StatusReaders`（`getResolved()` / `getViews()` / `getMountError()`）。

`packages/dsh-open-design-mcp/src/shared/paste.ts`
- `ParseFailure`（四类闭集）、`ParseResult`（`ok` 判别联合）。**不含** `parsePastedConfig` 实现。

字段名与联合支数逐项照 design 原文，无一自创字段。

### 3) 两处需要交代的形态选择（均为 design 内的一致化，非新结构）

1. **落点**：design 的 `src/shared/` 只列两个文件（`server.ts` / `paste.ts`），故 `StatusFeed` 段的 `ManagedServerView` / `StatusReaders` 与 `PluginEntry` 的 Service Interface `ResolvedConfigView` 一并落 `server.ts`，不新开文件；`getViews()` 的条目类型直接用 `ManagedServerView`，未另立结构。
2. **`ParsedServer.name` 写 `typeof SERVER_NAME`**：与 design 的 `name: 'open-design'` **同型**（仍是该字面量），好处是常量与字段共用一处字面量，改一处即三处（条目键 / 注册名 / 工具前缀）同步；`ParseFailure` 的 `missing-entry.expected` 仍按 design 写字面量，spec 用 `SERVER_NAME` 填它来证明两者同型。

### 4) 类型环的处置

`server.ts` ↔ `paste.ts` 互为 `import type`（未解析态携带 `ParseFailure`，成功支携带 `ParsedServer`）。两条导入都在编译期抹除，运行期无模块边，不在 lint / 构建面留环；已在 `paste.ts` 首部写明该前提。

## 证据明细

### RED（实现在前，先红）

命令：`pnpm -C packages/dsh-open-design-mcp exec vitest run --maxWorkers=1` / `pnpm -C packages/dsh-open-design-mcp typecheck`
日志：`task-back/logs/impl-1.7-red-test.log`、`impl-1.7-red-typecheck.log`

```
RED_TEST_RC=1      Test Files  1 failed | 2 passed (3)
RED_TYPECHECK_RC=2 tests/shared/contracts.spec.ts(15,29): error TS2307: Cannot find module '../../src/shared/server.ts'
                   tests/shared/contracts.spec.ts(27,48): error TS2307: Cannot find module '../../src/shared/paste.ts'
```

三条 TS2307（两模块 + 其类型引用）即 RED 的判据；同批的 `never` 传参错误是模块缺失的连带结果，GREEN 后全部消失。

### GREEN · typecheck（票面主验收）

命令：`pnpm -C packages/dsh-open-design-mcp typecheck` → `TYPECHECK_RC=0`（日志 `impl-1.7-typecheck.log`，输出仅 `$ tsc --noEmit`）

### GREEN · test

命令：`pnpm -C packages/dsh-open-design-mcp exec vitest run --maxWorkers=1` → `TEST_RC=0`
日志 `impl-1.7-test.log`：

```
 Test Files  3 passed (3)
      Tests  33 passed (33)
```

新增 spec 16 条（既有 `behaviors/config.spec.ts` 12 + `version.spec.ts` 5 = 17，合计 33）。

### 无 `any`

命令：`rg -n '\bany\b' packages/dsh-open-design-mcp/src/shared` → `RG_ANY_RC=1`（零命中，日志 `impl-1.7-rg-any.log` 为 0 行）。

### 门禁（票面未要求，按仓内惯例补跑，均为单文件/单包面）

| 命令 | RC | 日志 |
|------|----|------|
| `oxlint --config .oxlintrc.json packages/dsh-open-design-mcp/{src,tests}/shared` | 0（0 warnings / 0 errors） | `impl-1.7-lint.log` |
| `oxfmt --check` 同上路径 | 0（首轮 1 文件待格式化，`oxfmt` 后就地收敛） | `impl-1.7-fmt.log` / `impl-1.7-fmt-check.log` |
| `node scripts/check-repo.mjs` | 0（全仓零命中，含本包新增路径） | `impl-1.7-check-repo.log` |

格式化后**重跑** typecheck / test 仍为 `TYPECHECK_RC=0` / `TEST_RC=0`，上列日志即最终状态。按票面要求**未**跑 `pnpm check:all`。

### 改动面核对

`git status --porcelain -uall` 仅三个新文件（无修改、无删除）：

```
?? packages/dsh-open-design-mcp/src/shared/paste.ts
?? packages/dsh-open-design-mcp/src/shared/server.ts
?? packages/dsh-open-design-mcp/tests/shared/contracts.spec.ts
```

未改 `tasks.md`、未提交；未写 `parsePastedConfig`（归 2.1）与 `readStatus`（归 2.3）；未碰 status 路由、其它路由与 client 组件。落在票面边界 `ServerShape` / `PasteParser（类型面）` / `StatusFeed（类型面）` 之内。

> 过程记录：首次落文件时 `cd` 到尚不存在的 `src/shared` 失败，第二条 heredoc 把 `server.ts` 写到了仓根；已当场删除（`git status` 复核仓根无残留），随后 `mkdir -p` 再重写，上列 `git status` 为清理后状态。

### 章节对照

- **requirements.md 需求 1 / 1.1**（解析出口的形状：命令、参数、环境变量可供界面核对）：`ParsedServer` 四必填字段与 `ParseResult` 成功支即为该呈现面的数据来源；失败面由 `ParseFailure` 四类而非笼统报错承载。
- **requirements.md 需求 5 / 5.1、5.4**（入口显示是否已注册与连接是否可用、折叠态与展开态一致）：`StatusView` 的 `enabled` / `hasConfig` / `state` / `command?` 与 `RegistrationState` 五态是折叠态徽标与展开态结果区的唯一数据面；`hasConfig` 独立于 `enabled`，正是六形态里 `idle` 两支的判据（5.4 一致性的形态学前提）。
- **design.md 共用面 · PasteParser**：`ParseFailure` / `ParseResult` 逐支照抄，`invalid-field` 的 `field` 定为点路径（spec 用 `servers.open-design.args` 钉住）。
- **design.md 共用面 · ServerShape**：`ParsedServer` / `RegistrationState` / `StatusView` / `SERVER_NAME` 字段与五态逐项一致，未加字段；`StatusView.command` 的取值口径（解析成功才取，未启用或未解析缺省）写进类型注释，供聚合面照做。
- **design.md 共用面 · StatusFeed**：`ManagedServerView` 保持扁平四字段（`name` / `state` / `toolCount?` / `reason?`），`StatusReaders` 三方法签名逐字一致，`getMountError()` 的优先判据写进类型注释。
- **design.md Node 侧面 · PluginEntry 的 Service Interface**：`ResolvedConfigView` 两字段与前置/后置条件一致（未启用时 `parsed` 仍可非空）。
- **design.md 文件结构计划 · 目录结构**：落点取 `src/shared/server.ts` 与 `src/shared/paste.ts` 两个文件、spec 镜像到 `tests/shared/`，与目录计划一致；未新增 `src/shared/` 下的第三个文件。
- **design.md 数据模型 · 逻辑数据模型**：`ParsedServer` 属性表与 `ProbeOutcome` 属性表（`ok` 为真时 `toolNames` 与 `toolCount` 一致）逐项覆盖。
- **上游事实（task-back/api-findings.md 第二、三项）**：注册 entry 只传 `transport` / `command` / `args` / `env` / `cwd`，故 `ParsedServer` 不携带 `url` / `headers` / `enabled` 一类管理器侧字段；`list()` 的条目是嵌套 `{ name, configured, status }`，`ManagedServerView` 按 design 保持扁平（`reason` 取 `lastError`，缺失时由聚合面兜底），本票不提前引入上游类型，避免把管理器形态泄漏进共用面。
