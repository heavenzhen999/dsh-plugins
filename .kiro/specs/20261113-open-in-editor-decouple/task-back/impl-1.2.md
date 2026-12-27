---
STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: 1
EVIDENCE: task-back/impl-1.2.md
---

## 变更摘要

- `src/shared/config.ts`：`Config` / `ConfigValues` / `CONFIG_DEFAULTS` 收敛为三键 `showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows`，默认值全 `true`；删掉 `CustomCommandEntry` 值类型导入与两个数组键。
- `src/behaviors/config.ts`：schema 同步为三键，每键 `.default(CONFIG_DEFAULTS.x).volatile()`；删除 `customCommandSchema` 与两个数组键声明（旧键残留即按未知键忽略，无额外剥离逻辑）。
- `tests/behaviors/config.spec.ts`：键表改三键；新增「三键默认全 true」「CONFIG_DEFAULTS 恰三键全 true」「旧两键残留不抛错且其余键生效」三组断言。
- 目标文件 `tests/behaviors/config.spec.ts` 8 项全绿；包级 RC=1 来自 24 项**越界**失败（见 CONCERNS）。

## 证据明细

### RED 阶段（实现前）

`pnpm -C packages/dsh-open-in-editor test`（日志 `/tmp/t12-red.log`）：

```
RC=1
Test Files  1 failed | 28 passed (29)
     Tests  7 failed | 495 passed (502)
FAIL  tests/behaviors/config.spec.ts > 根 dict 恰 3 个键（多键即越界到别的插件命名空间）
FAIL  tests/behaviors/config.spec.ts > 三键都带 volatile 标记
FAIL  tests/behaviors/config.spec.ts > 三键 schema default 全为 true（需求 3.2）
FAIL  tests/behaviors/config.spec.ts > 默认值真源 CONFIG_DEFAULTS 恰三键且全 true
FAIL  tests/behaviors/config.spec.ts > 缺省输入 → 三键全为 true
FAIL  tests/behaviors/config.spec.ts > round-trip：显式 false 被保留
FAIL  tests/behaviors/config.spec.ts > 旧两键残留时加载不抛错，其余键照常生效（需求 5.4）
```

典型失败：`showWorkspaceEditorRows` 尚未存在，`dict()` 仍返回 4 键且含 `customCommands` / `workspaceMenuItems`；`CONFIG_DEFAULTS` 仍是四键含两个 `[]`。

### GREEN 阶段（实现后）

`pnpm -C packages/dsh-open-in-editor test > /tmp/t12-test.log 2>&1`：

```
RC=1
Test Files  2 failed | 27 passed (29)
     Tests  24 failed | 478 passed (502)
  23  tests/client/components/settings/settings-card.spec.tsx
   1  tests/smoke.spec.ts
```

目标文件单独结果（同一份日志）：`✓ tests/behaviors/config.spec.ts (8 tests)`。

24 项失败全部源于**边界外**文件仍按旧四键取值，与落矛盾：
- `src/client/components/settings/open-in-editor-settings-card.tsx:446,449,592` 读 `value.customCommands` / `value.workspaceMenuItems`（配置位在手，属 6.1 设置卡边界）；连带 476 行 `selectedItems.filter` 在 `undefined` 上抛错，致 23 项渲染用例连锁失败。
- `src/index.ts:87` 读 `config.customCommands.get()`（属 3.x 自定义命令运行时下线边界）。
- `tests/smoke.spec.ts:52-53`、`tests/behaviors/index.spec.ts:77`、`tests/client/components/settings/settings-card.spec.tsx` 18 处字面量仍写旧两键（属 10.1 测试迁移 / 6.1 边界）。

### typecheck

`pnpm -C packages/dsh-open-in-editor typecheck > /tmp/t12-tc1.log 2>&1`：

```
RC=2
  10 src/client/components/settings/open-in-editor-settings-card.tsx
   2 src/index.ts
   1 tests/behaviors/index.spec.ts
  18 tests/client/components/settings/settings-card.spec.tsx
```

31 条错误全为同一原因：`Property 'customCommands' / 'workspaceMenuItems' does not exist on type 'Config' | 'ConfigValues'`（外加随之失去元素类型的 `TS7006` 隐式 any）。三键本身无类型错误，`CONFIG_DEFAULTS satisfies ConfigValues` 通过。

### Feature Flag Protocol 说明

本仓无实验开关设施（全仓 `rg -ni 'feature.?flag'` / `DSH_*FLAG` / `EXPERIMENTAL` 零命中），无合适开关位可挂默认 OFF 的 flag，故按标准 RED → GREEN 执行，已留 RED 失败输出（上）。开关此处能达成的效果等同于「先删 schema 键再回填」，不改变可观察行为，未引入占位开关。

### 边界遵守

仅改三文件：`src/shared/config.ts`、`src/behaviors/config.ts`、`tests/behaviors/config.spec.ts`。`git status --porcelain` 其余路径未触碰。
