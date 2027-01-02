---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 1
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

1. 只改一个文件：`packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`。自绘字段壳的提示位节点由「无条件创建」改为「最终文案非空才创建」：新增 `hintText = invalid ? labels.invalid : hint` 与 `hintNode = hintText === '' ? null : createElement('p', …)`，壳的子节点改为 `...(hintNode === null ? [] : [hintNode])`（与既有 `label === null ? [] : [label]` 同形）。判据只看最终文案，不按形态分支，故 boolean / select / slider / multiline 四种自绘形态同一条规则（design.md「System Flows」放行条件）。
2. 类归属与非法态口径原样保留：节点存在时 `className = invalid ? (host.invalid ?? host.hint) : host.hint`，`data-invalid` 仍挂同一节点；非法文案取必填的 `labels.invalid`、不可用态文案取 `disabledReasonKey` 取词（`reasonTextOf`），两处取词逻辑均未改，因此这两种情形照旧渲染。
3. 布尔形态「提示文案同时挂 `title`」的既有条件 `hint === '' ? {} : { title: hint }` 未动，避免两处口径分叉（design.md「System Flows」第二条）。
4. 未改 CSS（`settings-field-row.module.css` 零改动）、未改宿主字段组件、未改 docs/**、未改 tasks.md、未改任何既有测试文件、未新增入库测试、未创建提交。
5. 本仓无特性开关机制，按任务要求以「测试先行的 RED→GREEN」证明：一次性临时用例放包内 `tests/…/__tmp-hint-gate.spec.tsx`，RED 与 GREEN 各跑一次后即删除（`git status` 已确认消失）。

## 证据明细

### RED（旧行为下目标断言失败）

临时用例 6 例，旧实现下 `2 failed | 4 passed`（退出码 1）：

- × 四种自绘形态在未声明 hintKey 时，壳内没有提示位节点 —— `expected <p data-settings-field-hint …(1)></p> to have a length of +0 but got 1`
- × 字典缺键（取词为空串）时同样不创建提示位节点 —— 同上，仍建出 1 个空提示位节点
- ✓ 有提示文案时仍在、类仍是宿主 hint 角色（`zzz_hint`）
- ✓ 非法态：文案取必填的非法文案、类切到 `zzz_invalid`、`data-invalid="true"`
- ✓ 不可用态：文案取原因键取词结果、类 `zzz_hint`
- ✓ 布尔形态：提示文案同时挂 `title` 的既有条件不变

后四例在旧实现下即通过，说明本次 RED 只钉「文案为空时节点是否存在」这一条差异，未把既有三种情形（有文案 / 非法态 / 不可用态）的行为一并改写。

### GREEN

同一临时用例新实现下 `6 passed (6)`，退出码 0；随后删除该文件。

### 现有用例结果

| 命令 | 退出码 | 读数 |
| --- | --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | **1** | `Tests 2 failed | 323 passed (325)`、`Test Files 1 failed | 21 passed (22)` |
| `pnpm -C packages/dsh-session-notification test` | **0** | `Tests 457 passed (457)`、`Test Files 24 passed (24)` |
| `pnpm -C packages/dsh-plugin-shared typecheck` | **0** | `tsc --noEmit` 无输出 |

`dsh-plugin-shared` 的 2 例红均为「旧断言依赖空提示位节点」，按分工由任务 3.2 承接改写，本任务不越界修测试：

1. `SettingsFieldRow 取词键 · 渲染期取词 > 键在字典里查不到时不上屏键名（说明位与标签都退化为空，不泄键名）` —— `Error: 缺少节点：[data-settings-field-hint]`。该用例断言字典缺键时提示位 `textContent === ''`，前提是空提示位节点存在；按需求 1.1（缺键与未声明 `hintKey` 判定等价），节点已按判据不再创建。
2. `SettingsFieldRow 宿主字段类借用（A-09） > 滑块形态：字段壳 / 标签 / 说明仍挂宿主字段类，范围输入与读数不挂宿主输入类` —— `Error: 缺少节点：[data-settings-field-hint]`。该用例用无 `hintKey` 的滑块规格断言提示位挂 `zzz_hint`，节点不存在后 `mustQuery` 抛错；3.2 承接改为按「无文案不渲染 / 有文案仍渲染」的正向断言。

`dsh-session-notification` 两处「遍历提示位断言为空」的循环在节点不再渲染后恒真，按现语义通过（本身已失去判定力），改写同样由 3.2 承接。

### 消费包回归抽查（不改文件，仅跑用例）

按 design.md「Implementation Notes」的回归判据补做一次低成本的消费面抽查，五个包的 `tests/client/components/settings` 全绿：`dsh-prompt-hub` 43 / `dsh-open-in-editor` 62 / `dsh-figma-mcp` 50 / `dsh-open-design-mcp` 103 / `dsh-ui-plus` 40。

### 边界自查

- `git status --porcelain` 仅一行：` M packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`。
- 无残留在库的临时测试文件；`task-back/impl-3.1.log` 为命令原始输出（含 RED / GREEN / 两条包级 test / typecheck 四段，本机路径已按 `~/` 脱敏，不入库）。
- 需求 1.1 / 1.2 / 1.3 的判据与设计 constrains 逐条对齐：节点存在 ⇔ 最终文案非空；有文案时类为 `host.hint`，非法态切 `host.invalid`；借不到宿主类时仍按既有兜底挂未定义类。
