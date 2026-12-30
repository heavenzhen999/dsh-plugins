---
STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: 1
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-1.2.log
---

# 任务 1.2 实现报告：扩展共享配置与字段契约

## 变更摘要

本任务只动共用面配置模型（`ConfigModel`）：默认值、值面类型、字段单表。改 3 个源码文件、新增 1 个测试文件。

- `packages/dsh-session-notification/src/shared/config.ts`
  - `CONFIG_DEFAULTS` 追加五项：`waitForBackground: true`、`waitForSubagents: true`、`repeatIntervalMinutes: 10`、`systemNotification: true`、`quietHours: ''`；既有 `volume: 80` 与三行 `{ enabled: true }` 原样不动（同对象内保持原位）。
  - 新增取值域常量 `REPEAT_INTERVAL_MINUTES = [0, 5, 10, 15, 30] as const`（`0` 即关闭），默认值仍只在 `CONFIG_DEFAULTS` 出现，选项常量用 `satisfies readonly RepeatIntervalMinutes[]` 与类型面锁步。
- `packages/dsh-session-notification/src/shared/types/config.ts`
  - 新增 `RepeatIntervalMinutes`（`0 | 5 | 10 | 15 | 30`）。
  - `ConfigValues` 登记九键：既有四键必填，新增五键可缺省（原因见下「类型面取舍」）；`Config`（Host 形状）九键全部为 `Volatile`，`quietHours` 为 `Volatile<string>`、`repeatIntervalMinutes` 为 `Volatile<RepeatIntervalMinutes>`。
- `packages/dsh-session-notification/src/shared/fields.ts`
  - 字段行形态由「滑块 + 事件」扩到「滑块 + 事件 + 顶层开关 + 枚举下拉 + 文本」，新增 `ToggleFieldEntry` / `SelectFieldEntry` / `TextFieldEntry`。
  - `CONFIG_FIELD_TABLE` 按设置卡渲染顺序追加五项：`waitForBackground`、`waitForSubagents`（开关）→ `repeatIntervalMinutes`（下拉）→ `systemNotification`（开关）→ `quietHours`（`kind: 'text'`，底层文本，多行编辑器由设置卡负责），全表 9 行。
  - 重复间隔选项由 `REPEAT_INTERVAL_MINUTES` 投影而来，字典键走 `Record<RepeatIntervalMinutes, string>`（漏一档即类型错）：`repeatIntervalOff` / `repeatInterval5` / `repeatInterval10` / `repeatInterval15` / `repeatInterval30`。
  - `configFieldOf` 为新键补三条类型收窄重载（开关 / 下拉 / 文本），未登记键仍抛错。
- `packages/dsh-session-notification/tests/shared/config.spec.ts`（新增，10 用例）：默认值 9 键与顺序、既有值不变、五项新默认值、取值域、旧键并入兼容、Host `Volatile` 形状、字段表 9 行顺序与去重、形态与默认值、下拉五选项与文案键、文案位不含成品文案。

**类型面取舍（需评审留意）**：五项新字段在 `ConfigValues` 里声明为可缺省。原因：`ConfigValues` 的唯一全量构造点是客户端入口的 `configOf`（`src/client/index.ts`），它按当前四键投影设置快照，而该投影的改写属客户端入口范围、不在本任务边界内；若五项设为必填，`pnpm typecheck` 会在边界外文件报缺键。故本任务保持「声明齐备 + 可缺省」，消费方一律回落 `CONFIG_DEFAULTS`（新建的旧键兼容用例即按此口径验证），Host 侧 `Config` 仍是九键全必填的 `Volatile` 形状。

TDD 顺序：先写测试并跑出失败（8 失败 / 2 通过），再实现到该用例全绿，然后跑全包套件与类型检查。未改 `tasks.md`、未提交、未引入 Feature Flag（本任务为配置/类型面，非行为类）。

## 证据明细

### 1. RED 阶段（实现之前）

```
pnpm -C packages/dsh-session-notification exec vitest run tests/shared/config.spec.ts --maxWorkers=1
```

失败输出（节选，逐字）：

```
Error: 未登记的配置字段：repeatIntervalMinutes
 ❯ configFieldOf src/shared/fields.ts:66:34
 ❯ tests/shared/config.spec.ts:102:14
 ...
Error: 未登记的配置字段：waitForBackground
 ❯ tests/shared/config.spec.ts:137:21

 Test Files  1 failed (1)
      Tests  8 failed | 2 passed (10)
RC=1
```

10 条用例中 8 条失败，失败原因即「字段表只有 4 行 / 默认值只有 4 键」；通过的 2 条是仅校验既有四键值的用例与一条在运行期被剥掉编译期断言的形状字面量用例，符合「先失败后实现」的判据。

### 2. GREEN 阶段（实现之后）

```
pnpm -C packages/dsh-session-notification exec vitest run tests/shared/config.spec.ts --maxWorkers=1
==> ✓ tests/shared/config.spec.ts (10 tests) 4ms
    Test Files  1 passed (1)
    Tests  10 passed (10)
RC=0
```

### 3. 任务验收命令（父级指定）

完整输出 181 行全文落盘：`task-back/impl-1.2.log`。

| 命令 | RC | 摘要 |
|---|---|---|
| `pnpm -C packages/dsh-session-notification test` | 1 | `Tests 3 failed \| 279 passed (282)` |
| `pnpm -C packages/dsh-session-notification typecheck` | 0 | `tsc --noEmit` 无输出 |

3 条失败均为「配置面只应有 4 键」的既有断言，与本任务强制新增五键直接冲突，且其宿主落在后续任务的边界内（本任务的 `_Boundary: ConfigModel_` 不允许改这些文件）：

| 失败断言 | 失败点 | 承接 |
|---|---|---|
| `config.spec.ts` C0「defaultConfig 可赋给严格值面」 | `Object.keys(typed)` 期望 4 键 | 宿主配置 schema 任务（1.5）改写该断言为九键 |
| `config.spec.ts` C1「配置面零开关：恰为 volume + 三行事件」 | `Object.keys(defaultConfig)` 期望 4 键 | 同上（1.5） |
| `settings.spec.tsx`「行为入口的回落值与 CONFIG_DEFAULTS 逐键相同」 | `getConfig()` 与 `CONFIG_DEFAULTS` 深比较 | 客户端入口改写任务（4.3）替换 `configOf` 投影 |

本任务新增的「旧键兼容」两条用例本身通过（旧四键并入九键值面、Host `Volatile` 形状），即任务卡「旧键兼容测试通过、类型检查通过」两项判据均成立。

### 4. 附加门禁（未由任务卡指定，用于确认未引入新问题）

- `pnpm lint`：RC=0。
- `pnpm check:repo`：RC=1，唯一报错为工作区既有未跟踪目录 `.research: R-REPO-LAYOUT`（本任务未创建该目录，`git status` 显示其在开工前已在），与本次改动无关。

### 5. 需求映射

| 需求 | 落地位置 | 判据 |
|---|---|---|
| 7.1 保留音量与三类事件及试听/上传 | `shared/config.ts` 四键原位不变；`shared/fields.ts` 表内前四行仍是滑块 + 三类事件 | 既有默认值与表序用例 |
| 7.2 两个等待开关默认开启 | `CONFIG_DEFAULTS.waitForBackground/waitForSubagents`；表内两个 `ToggleFieldEntry` | 默认值与字段形态用例 |
| 7.3 重复间隔五个选项、默认 10 分钟 | `REPEAT_INTERVAL_MINUTES`；`REPEAT_INTERVAL_FIELD` 的五个选项与默认值 | 取值域与下拉选项用例 |
| 7.4 系统提醒开关默认开启 | `CONFIG_DEFAULTS.systemNotification`；表内第三个顶层开关 | 默认值与字段形态用例 |
| 7.6 旧键保留、新键由默认值补齐 | 新增「旧键兼容」用例：旧四键覆盖默认值、五项回落默认值 | `tests/shared/config.spec.ts` 旧键兼容段 |

### 6. 边界与自审

- 改动文件仅 4 个，全部落在 `ConfigModel`（`shared/config.ts`、`shared/fields.ts`、`shared/types/config.ts`）与本任务测试内；未改 host schema、未实现静音时段解析、协议常量与宿主 schema（1.3 / 1.4 / 1.5 内容）、未改 `tasks.md`、无提交。
- 无 `TBD` / `TODO` / `FIXME`；无 mock、桩或占位路径——字段表与默认值都是真实被测试读取的取值。
- `shared/**` 未引入 schemastery（沿用零校验库依赖），默认值字面量只在 `CONFIG_DEFAULTS`，表内 `defaultValue` 全部引用该常量。
