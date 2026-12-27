# 票 2.1 证据 · 条目形状与归一纯函数

## 结论

| 门禁 | 命令 | 退出码 |
|---|---|---|
| RED（用例已写、`normalizeEntry` 换抛错桩） | `pnpm -C packages/dsh-prompt-hub test` | `RED_RC=1`（28 failed / 9 passed / 37） |
| GREEN（实现恢复后） | `pnpm -C packages/dsh-prompt-hub test` | `TEST_RC=0`（37 passed / 4 files） |
| 类型 | `pnpm -C packages/dsh-prompt-hub typecheck` | `TYPECHECK_RC=0` |

## RED_PHASE_OUTPUT

命令：`pnpm -C packages/dsh-prompt-hub test`（实现文件被临时替换为 `throw new Error('RED 桩：normalizeEntry 尚未实现')`，测试文件已先写好）

```text
 FAIL  tests/shared/prompt-entry.spec.ts > ...
    171|   throw new Error('RED 桩：normalizeEntry 尚未实现')
       |         ^
 ❯ tests/shared/prompt-entry.spec.ts:212:20
 Test Files  1 failed | 3 passed (4)
      Tests  28 failed | 9 passed (37)
RED_RC=1
```

完整原始输出：`task-back/impl-2.1-red.log`（首行段标记，末行 `RED_RC=1`）。

## GREEN 原始输出

`task-back/impl-2.1.log`：

```text
=== GREEN: pnpm -C packages/dsh-prompt-hub test（实现已恢复） ===
 Test Files  4 passed (4)
      Tests  37 passed (37)
TEST_RC=0
=== TYPECHECK: pnpm -C packages/dsh-prompt-hub typecheck ===
$ tsc --noEmit
TYPECHECK_RC=0
```

恢复前后文件逐字节一致（`cmp` 通过，`RESTORE_IDENTICAL=yes`）。

## 用例面（`tests/shared/prompt-entry.spec.ts`，新增 29 条）

- 常量五值与设计同值（200 / 20000 / 10 / 24 / 40）。
- 修剪：标题、正文、字符串标签、数组标签、空段丢弃、不修改入参。
- 去重保序：重复标签、修剪后重复、大小写不归一。
- 上限：标题 200/201、正文 20000/20001、标签 10/11、单标签 24/25，并含 **emoji 24/25 按码点**判定（防 UTF-16 码元误判）。
- 空正文拒绝：空串、纯空白、缺省三种形态；空标题合法；`body` 与 `tags` 双错误并存。
- 兜底标题：正文首行前 40 字符、`title` 不回写（`title === ''`）、码点截断、正文为空时显示标题为空串。
- `validateDraft` 与 `normalizeEntry().errors` 一致；`source` 带角色与只带 `capturedAt` 两种透传。

## EVIDENCE 路径

- 实现：`packages/dsh-prompt-hub/src/shared/prompt-entry.ts`
- 测试：`packages/dsh-prompt-hub/tests/shared/prompt-entry.spec.ts`
- 原始日志：`task-back/impl-2.1-red.log`、`task-back/impl-2.1.log`
- 形状守卫：`tests/faces-layout.spec.ts`（6 项通过，`src/shared/` 无 `.tsx` / `.module.css` / `node:` / schemastery）
