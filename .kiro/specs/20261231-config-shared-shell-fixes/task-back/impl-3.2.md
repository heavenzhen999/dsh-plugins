---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

只改两个测试文件，生产源码 / CSS / docs / tasks.md 零改动。

1. **改写「字典缺键」用例**（共享包 `settings-field-row.spec.tsx`）：断言由原来的「说明位文案为空 + 标签为空 + 不出现键名」改为「**不存在** `[data-settings-field-hint]` 节点 + 标签为空 + 不出现键名」。旧断言依赖一个已不再创建的空提示位节点，是本任务接手时的两处遗留红之一；意图仍是隐私不外泄（缺键与「没登记 `hintKey`」走同一条判据：文案为空即不建节点）。
2. **新增「提示位存在判据」用例组**（三条，自带宿主字段样式表夹具）：
   - 无文案不渲染：四个自绘形态（boolean / select / slider / multiline）在未声明 `hintKey` 时零提示位节点、四个字段壳仍在、四个标签仍在；并按形态钉死壳内子节点数（布尔 1、其余 2 = 标签 + 控件），使「壳内只剩标签与控件」可定位，而非只断言一个空集合。
   - 有文案仍渲染：四个形态各用带 `hintKey` 的覆盖规格，提示位**计数为 4**（先钉计数再断类，避免落进空集合恒真），文案逐字等于取词结果、类为宿主 hint 角色 `zzz_hint`、`data-invalid="false"`；布尔形态的 `title` 与提示位同源（同一句文案）。
   - 非法态必带文案（上任务评审 Suggestion）：即便规格没有 `hintKey`，`invalid` 也建提示位，文案取 `labels.invalid`、类切到宿主非法态角色 `zzz_invalid`；并先断言夹具文案非空（`labels.invalid` 类型未约束非空，此断言把「空文案会吞掉原因」这一前提钉住）。
3. **消除两处空转断言**（既有宿主类用例）：`三种自绘形态：字段壳 / 标签 / 控件 / 说明都挂宿主字段类` 的挂载规格改用带提示文案的覆盖规格，并补一句提示位计数 3 的前置断言——原来遍历提示位断言类名的循环因集合为空而恒真；同组的滑块用例同样改用带文案的覆盖规格。
4. **补开关控件类归属断言**：`[data-host-switch]` 的类逐字等于本组件模块的 `css.switchEnd`（共享定位类）、不含宿主输入类 `zzz_input`，同壳仍挂宿主字段类 `zzz_field`——两条证据各记一处，说明「开关样式来自宿主组件本身，不借用字段类」。
5. **消费包改写**（`packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx`）：两处「遍历提示位断言文案为空」的循环改为「提示位节点数为 0」的正向断言。该包九个字段均无提示文案，改动后两处循环的集合必然为空、断言恒真，故一并改写（一处整页范围，一处逐事件行组范围）。
6. **兜底结构断言未动**：`宿主字段类借不到 → 包内兜底` 用例保持原样，未新增节点、未新增断言。

覆盖情况：任务列的六种情形各有可定位的正向断言——无文案不渲染、有文案仍渲染且类为宿主 hint 角色、非法态照旧渲染（文案 / 类）、字典缺键不外泄、滑块与开关的类归属、消费包无提示位。本任务未新增测试文件、未改 `tasks.md`、未创建提交。

## 证据明细

- 完整输出：`task-back/impl-3.2.log`（7 段：RED 基线 2 段、GREEN 2 段、typecheck 1 段、定点 verbose 2 段）。
- RED（改写前，`pnpm -C packages/dsh-plugin-shared test`，退出码 **1**，`Tests 2 failed | 323 passed (325)`）：失败例正是上一任务遗留的两处——`键在字典里查不到时不上屏键名`（`Error: 缺少节点：[data-settings-field-hint]`）与 `滑块形态：…说明仍挂宿主字段类`（同一 `缺少节点`），证明旧断言确实依赖已被移除的空提示位节点。
- RED 基线（改写前，`pnpm -C packages/dsh-session-notification test`，退出码 **0**，`Tests 457 passed (457)`）：全绿即「两处循环恒真」的实证——旧断言在集合为空时不会报错。
- GREEN 1（改写后，`pnpm -C packages/dsh-plugin-shared test`，退出码 **0**，`Tests 329 passed (329)` / `Test Files 22 passed (22)`）：较改动前 325 例多 4 例（新增提示位判据 3 例 + 开关类归属 1 例），原两处红转绿。
- GREEN 2（改写后，`pnpm -C packages/dsh-session-notification test`，退出码 **0**，`Tests 457 passed (457)` / `Test Files 24 passed (24)`）：例数不变（改写为正向断言，未增删用例），两个受影响用例名逐字保留在原文件。
- typecheck（`pnpm -C packages/dsh-plugin-shared typecheck`，`tsc --noEmit`，退出码 **0**）：新增的 `{ ...SPEC, hintKey }` 覆盖规格与 `LABELS.invalid` 断言类型成立。
- 附加自查（不在任务指定命令内，用于确认未把门禁项改红）：`pnpm lint`（oxlint `--deny-warnings`）退出码 **0**、`pnpm fmt:check`（oxfmt）退出码 **0** 且覆盖全部 1111 个文件。
- 定点 verbose 逐例命中（退出码均 0）：`settings-field-row.spec.tsx` 91 例，其中 `… 提示位存在判据 > 无提示文案的自绘形态不建提示位节点：壳内只剩标签与控件`、`… 有提示文案的自绘形态仍渲染提示位：文案照取，类为宿主 hint 角色`、`… 非法态必带文案：规格没有提示文案也建提示位，类切到宿主非法态角色`、`… 宿主字段类借用（A-09） > 三种自绘形态…`、`… 滑块形态…`、`… 开关形态：控件只挂共享定位类，不挂宿主字段类`、`… 取词键 · 渲染期取词 > 键在字典里查不到时不上屏键名（不建提示位、标签为空，不泄键名）` 全部 ✓；声音提醒包 `settings.spec.tsx` 66 例全 ✓，含改写后的 `默认渲染 — 音量是范围滑块…` 与 `三事件行保持开关加「试听」「上传」同排…`。
- 空转自查：改写后两文件里「对 `querySelectorAll` 结果直接遍历断言」的提示位循环为 0 处（原共享包 1 处、消费包 2 处）。共享包仍有 3 处 `for (const hint of hints)`，但 `hints` 均取自先钉过计数的数组（`toHaveLength(3)` / `toHaveLength(4)`），集合为空即先失败，不会走到循环；消费包两处则改为「节点数 0」的正向断言。
