# impl-2.2 回执 · 字段行布尔壳：开关右缘对齐

- 任务：2.2（行为类：形态变化；RED → GREEN）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只改共享层字段行组件、其样式表与单测；未改其它包、未改宿主字段类、未改 `tasks.md`、未建提交。

## 改动

- `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`
  - 布尔形态的宿主 `Switch` 传入 `className: css.switchEnd`，开关成为字段壳内末端对齐的控件。
- `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.module.css`
  - 新增 `.switchEnd { align-self: flex-end; }`：堆叠布局下开关右缘与同行头行末项的「恢复默认」按钮右缘对齐。
  - 禁用态不改节点归属、不加位移规则；开关仍带同一对齐类，只由 `disabled` 改变可用性。
- `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx`
  - 新增两条用例：多项布尔行开关挂同一末端对齐类且规则为 `align-self: flex-end`、各行复位键仍在头行末项；开关禁用（行禁用与字段锁定两种来源）后位置类与节点归属不变、仅 `disabled` 为真。

## TDD 过程

### RED

写入用例后执行：

```bash
pnpm -C packages/dsh-plugin-shared test
```

结果：`RC=1`，`Test Files 1 failed | 22 passed (23)`，`Tests 2 failed | 299 passed (301)`。

失败均为功能缺失：
- 多布尔行用例：`expected '' to be '_switchEnd_099738'`（开关未挂末端对齐类）。
- 禁用态用例：`expected '' to be '_switchEnd_099738'`（开关未挂末端对齐类）。

RED 全文：`task-back/red-2.2.log`。

### GREEN

实现后执行：

```bash
pnpm -C packages/dsh-plugin-shared test
```

结果：`RC=0`，`Test Files 23 passed (23)`，`Tests 301 passed (301)`。全文：`task-back/green-2.2.log`。

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | 0 | `Test Files 23 passed (23)` / `Tests 301 passed (301)` | `task-back/green-2.2.log` |
| `pnpm --filter @heavenzhen999/dsh-plugin-shared typecheck` | 0 | `tsc --noEmit` 通过 | `task-back/typecheck-2.2.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | `All matched files use the correct format.`（729 文件） | `task-back/oxfmt-check-2.2.log` |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` | `task-back/gate-2.2.log` |

## 需求与设计核对

- 需求 2.1：布尔字段行的开关取行末端对齐，与同行头行末项的复位按钮同在行右缘（用例 1 + CSS 规则断言）。
- 需求 2.2：连续多个布尔行共用同一末端对齐类，各行右缘一致（用例 1 断言两行开关均挂同一类）。
- 需求 2.3：字段被禁用（行 `disabled` 或规格 `disabledReasonKey`）时开关位置类、父节点归属与头行结构不变，仅开关可用性置为禁用（用例 2）。
- design.md「Components and Interfaces → 共享层 → 字段行布尔壳」（:204）：堆叠布局下开关 `align-self` 取末端，右缘与同行复位按钮一致；字段禁用时位置不变、只改可用性；props 不变。
- design.md「Testing Strategy → 共享层单测」（:241）：断言布尔壳在堆叠布局下的对齐属性。

## 备注

- 无阻塞项；未动 `tasks.md`、未建提交。
