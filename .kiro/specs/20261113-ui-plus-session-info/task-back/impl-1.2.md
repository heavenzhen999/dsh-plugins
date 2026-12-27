---
STATUS: READY_FOR_REVIEW
TASK: 1.2 (P) 扩展本包测试替身
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/impl-1.2.log
---

## 变更摘要

- `tests/stubs/ui-primitives.ts`：新增官方 `SegmentedControl` 忠实替身（`role=tablist` + 每段 `button[role=tab]`、`id=<id>-<value>` / `aria-controls=<id>-<value>-panel`、选中项 `tabIndex=0`、整体与单项 `disabled` 合并、点击只在非选中段回调、方向键与 Home/End 走位同官方 `walk`），并导出 `SegmentedControlOption` / `SegmentedControlProps` 同形类型；文件头导出面清单同步。
- `tests/stubs/model-catalog.ts`（新增）：模型目录快照替身——`makeModelCatalog()` 默认两组 provider（deepseek-official / opencode-go，含三档思考等级与 `defaultEffort`），传参即自定义且按叶子深拷贝；`makeCatalogStore()` 给出 `readCatalog`（记录查询过的会话 id）/ `subscribeCatalog`（解绑可撤销）/ `push`（换快照并通知），全程纯内存。
- `tests/stubs/segmented-control.spec.tsx`（新增，jsdom）：替身自检 11 例——alias 同实例、tablist/aria/顺序/焦点、整体与单项锁定、点击三段语义、走位键落点与跳过锁定项。
- `tests/stubs/model-catalog.spec.ts`（新增）：替身自检 7 例——默认快照可读名与思考等级、按次深拷贝隔离、自定义结构原样、按会话查询留档、push 后自愈、订阅/解绑、`fetch` 桩证明零网络。
- 现有用例零改动：`--maxWorkers=1` 全包 136 → 154 条全绿；未触碰徽章/设置卡生产代码，未改 `tasks.md`，未提交。

## 证据明细

- RED：先写两份替身规格后跑 `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → RC=1，`Tests 9 failed | 136 passed (145)`；失败原因全为替身缺能力（`SegmentedControl` 未导出 → `Element type is invalid`；`Cannot find module './model-catalog.ts'`），现有 136 条不受影响。
- GREEN：补 `ui-primitives.ts` 的 `SegmentedControl` 与新建 `model-catalog.ts` 后同命令 → RC=0，`Test Files 14 passed (14)`，`Tests 154 passed (154)`。中途 1 条失败系校验用例的预期写错（受控组件 `value` 不变时 Home 落点即当前项，官方语义本就不回调），已拆成按初始值分别驱动的两例。
- 类型：`pnpm -C packages/dsh-ui-plus typecheck` → RC=0（`tsc --noEmit` 无输出）；替身的目录类型按 design 的 `ModelProviderGroupLike` 自持声明，生产结构面（任务 2.1）落地后由结构兼容对齐。
- 格式：`npx oxfmt --check` 四个改动文件 → RC=0（首轮 3 个文件不合，`oxfmt` 就地修正，随后复验用例/类型/格式均绿；printWidth 120）。
- 改动面：`git status --porcelain -uall` 仅 `packages/dsh-ui-plus/tests/stubs/` 下 4 个文件（1 改 3 新增），与票面预期一致。
- 边界：未触碰 `ModelBadge` / `SettingsCard` 生产代码（1.3 / 3.2 / 4.1 承接），未创建提交。
- 需求 4.5 / 4.7 的驱动面：复制成功标记与在途去重所需的 `writeClipboard` 三路径替身沿用既有（`writeClipboardCalls` 可断言「连点只写一次」）；三选一控件与目录快照补齐后，badge 与 settings 用例无需触网即可构造。
