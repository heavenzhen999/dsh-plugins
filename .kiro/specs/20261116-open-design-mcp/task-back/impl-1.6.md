---
STATUS: READY_FOR_REVIEW
TASK: 1.6
RC: 0
EVIDENCE: task-back/logs/impl-1.6-{red,green,typecheck,check-repo}.log
---

# 任务 1.6 回执 · 在共享席位登记本插件（shared 侧）

## 变更摘要

按 RED → GREEN 两步落定「机械登记票」，只动 shared 侧的 order 表与其钉子 spec。

### 1) 钉子 spec 先行改（RED 阶段）

`packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts`

- `toEqual` 键值表补 `'open-design-mcp': 100`；
- 条目数断言 `Object.keys(...).toHaveLength(9)` → `10`；
- 用例标题「order 表恰为 9 个 plugin-short」→「10 个」，与断言同步。

先跑红确认钉子生效（此时表里还没有该键）。

### 2) 共享席位表补一行（GREEN 阶段）

`packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts`

- `PLUGINS_SETTINGS_CARD_ORDER` 追加 `'open-design-mcp': 100,`；
- 表头注释「9 张卡的 order 常量表」→「10 张卡」。

order 取 `100`：与既有 `git-worktree: 10` 无冲突，且延续表中 10 递增、末位追加的既有约定（既有 9 项为 10–90）。包内不写 order 字面量（design.md `SeatRegistration` 职责约束），本票只在 shared 表内登记，未触碰 `packages/dsh-open-design-mcp/**`（注册点由 1.9 落地）。

## 证据明细

### RED（先红）

命令：`pnpm -C packages/dsh-plugin-shared test --maxWorkers=1`
日志：`task-back/logs/impl-1.6-red.log`

```
RC=1
- "open-design-mcp": 100,
 ❯ tests/client/behaviors/plugins-settings-seat.spec.ts:393:41
 Test Files  1 failed | 14 passed (15)
      Tests  1 failed | 162 passed (163)
```

失败点正是 `toEqual(PLUGINS_SETTINGS_CARD_ORDER)`：期望含 `open-design-mcp: 100`，实际缺该键——证明钉子 spec 先于实现落位。

### GREEN（后绿）

命令：`pnpm -C packages/dsh-plugin-shared test --maxWorkers=1`
日志：`task-back/logs/impl-1.6-green.log`

```
TEST_RC=0
 Test Files  15 passed (15)
      Tests  163 passed (163)
```

注意：本仓 `-- <name>` 过滤不生效，故此处为 shared 包全量 suite（15 文件 / 163 用例），非过滤子集。

### typecheck

命令：`pnpm -C packages/dsh-plugin-shared typecheck`（脚本存在：`tsc --noEmit`）
日志：`task-back/logs/impl-1.6-typecheck.log`

```
TYPECHECK_RC=0
```

### 仓库门禁

命令：`pnpm check:repo`
日志：`task-back/logs/impl-1.6-check-repo.log`

```
CHECK_REPO_RC=0
check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））
```

共享席位相关门禁条款零命中。按票面要求**未**跑 `pnpm check:all`（由父控制器提交时统一跑）。

### 改动面核对

`git status --porcelain -uall` 仅两项：

```
 M packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts
 M packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts
```

未改 `tasks.md`、未提交、未越界。

### 章节对照

- requirements.md 需求 5 / 5.1（入口与状态呈现：设置区提供入口——席位登记是本条的前置机械步骤）；
- design.md `SeatRegistration`（从 shared `PLUGINS_SETTINGS_CARD_ORDER` 取键值注册卡、包内不写 order 字面量；不变量：新增一行后 shared 钉值 spec 同步更新——本票两处断言均已同步）。
