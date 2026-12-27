---
STATUS: DONE
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.log
---

## 变更摘要
- 冻结锁文件安装依赖：RC=0（幂等复核，node_modules 已存在）
- 单包测试基线：18 文件 / 430 用例全通过
- 新增证据：task-back/impl-1.1.log（命令原文）、task-back/impl-1.1.md（本文件）

## 证据明细

## Task Brief

- **验收标准**：以冻结锁文件（`pnpm-lock.yaml`，不更新锁文件）安装依赖，安装退出码为 0；随后运行 `packages/dsh-figma-mcp` 测试套件，记录测试文件数、用例数与通过状态，并把基线结论落盘。
- **完成定义**：`pnpm install --frozen-lockfile` 与 `pnpm -C packages/dsh-figma-mcp test` 两条命令均退出码 0；`impl-1.1.log` 含两条命令的原文输出与退出码；本文件记录可复核的基线数字（文件数 / 用例数 / 通过状态）。不修改任何产品代码、不改 `tasks.md`、不创建 git 提交。
- **设计约束**：本任务为搭建与基线，非行为类，不走 RED→GREEN。设计文档 `Testing Strategy` 定义的单元测试与集成测试（工具面预算、硬约束白名单、常量真源、kind 映射、装配、版本一致性）在本任务只作为「后续任务的既有测试面」被记录，不在本任务新增或修改。基线测试面按 `File Structure Plan` 的 `packages/dsh-figma-mcp/tests/**` 观察，其中 `tests/tools/tool-registry.spec.ts`、`tests/tools/shared/tool-map.spec.ts`、`tests/behaviors/index.spec.ts`、`tests/skill-bundle.spec.ts`、`tests/version.spec.ts` 是后续任务将改动的测试文件。
- **验证方式**：命令退出码 + 测试框架汇总行（Test Files / Tests / Duration）逐项对照 `impl-1.1.log` 原文；数字只取自真实输出。

## 命令原文与结果

### 命令 1：安装依赖

```
pnpm install --frozen-lockfile
```

- 退出码：**0**
- 关键输出：`Done in 211ms using pnpm v11.7.0`（工作区已存在 `node_modules`，安装为幂等复核）
- 锁文件：未变更（`--frozen-lockfile` 下不允许变更）

### 命令 2：测试基线

```
pnpm -C packages/dsh-figma-mcp test
```

- 退出码：**0**
- 测试文件数：**18**
- 用例数：**430**
- 通过状态：**全绿（18/18 文件通过，430/430 用例通过，0 失败、0 跳过）**
- 汇总行原文：

```
Test Files  18 passed (18)
     Tests  430 passed (430)
  Duration  678ms (transform 1.75s, setup 0ms, import 2.38s, tests 577ms, environment 223ms)
```

### 逐文件基线（摘自 `impl-1.1.log`）

| 测试文件 | 用例数 |
| --- | --- |
| tests/behaviors/bridge-client.spec.ts | 20 |
| tests/behaviors/config.spec.ts | 14 |
| tests/behaviors/index.spec.ts | 14 |
| tests/behaviors/mount.spec.ts | 16 |
| tests/behaviors/probe.spec.ts | 10 |
| tests/behaviors/session-port.spec.ts | 26 |
| tests/behaviors/skill-contract.spec.ts | 9 |
| tests/behaviors/skill.spec.ts | 14 |
| tests/bundle-entry-id.spec.ts | 3 |
| tests/client/i18n/locales.spec.ts | 5 |
| tests/client/components/settings/figma-mcp-settings-card.spec.tsx | 17 |
| tests/client/components/settings/register.spec.ts | 2 |
| tests/routes/index.spec.ts | 10 |
| tests/shared/protocol.spec.ts | 11 |
| tests/skill-bundle.spec.ts | 5 |
| tests/tools/shared/tool-map.spec.ts | 192 |
| tests/tools/tool-registry.spec.ts | 59 |
| tests/version.spec.ts | 3 |
| **合计** | **430（18 文件）** |

## 需求映射（只读章节）

- `requirements.md` 需求 1.1：5 个工具声明合计 ≤ 7,000 字符——本任务仅记录基线（现存测试 `tool-registry.spec.ts` 当前断言的预算为 ≤ 16,384 字节，属改动前基线，符合预期）。
- `requirements.md` 需求 6.4：参数名与取值结构不变——基线测试面已存在对应断言（`tool-map.spec.ts` 192 用例等），本任务不新增加严/放宽。

## 自审

- 上文所有数字均直接摘自 `impl-1.1.log` 的命令输出与汇总行，无估计值。
- 本任务未修改任何源文件，仅新增 `task-back/impl-1.1.log` 与本文件。
