---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-T04.1.log
---

## 变更摘要

1. **2 段深路径**：四类事件 `enabled`/`sound` 走 `commitPath([kind,'<field>'], v)`（开关 / 下拉 / 行文案点击三处），行内状态按**同一路径** `statusOf([kind,'<field>'])` 取；`volume` 单段标量走 `commit('volume', n)`。卡内零 `scope.set/unset/mutate/write`，无整行 `commit(kind, {...})`。
2. **`commitOps` 未接线**：本卡没有「一次交互写多处」的场景（实时写入无整段保存），旧 `buildOps`(diffOps) 的保存期 diff 已随草稿契约消失——如需批次写入口请以本条为裁决点。
3. **类型面**：`src/shared/config.ts` 新增**卡内消费面 `ConfigValues`**（字段全必填）；`Config` 顶层字段**保持可选**（行为入口面：`engine.ts` 的 `shouldPlay(config: Readonly<Config>)` 被 `tests/client/behaviors/engine.spec.ts:599-601` 以 `{}` 调用，收必填即越界击穿）；`Stored*` 保持可选。三者共用 `CONFIG_DEFAULTS`（`satisfies ConfigValues`）。
4. **默认值**：删卡内 `DEFAULT_DRAFT`/`DEFAULT_VOLUME`/`resolve()` 与包内 `NotificationsSettings`/`EventRowValue` 别名，`initialDraft={CONFIG_DEFAULTS}` 直连；行为入口（`index.ts` 的 `configOf`）的回落值同样只指 `CONFIG_DEFAULTS`（评审整改 F1 后已无第三份字面量）；卡内无 `?? <字面量>` 二次兜底，`sound` 只经叶子 `normalizeStoredSound` 归一。
5. **壳面**：删 `useSyncExternalStore` 订阅、`buildOps`、`titleKey`/`descriptionKey`，改模板 A 骨架（`translate` useCallback + `scope === undefined → null` + Body 传 `statusOf` 函数）；行内两态用私有 `rowStatusTextOf`（`SHELL_KEY`）。
6. **文案/注册点**：`i18n` 改 `KEY` 常量对象 + `satisfies Record<NotificationsKey,string>`（标题/描述改 `settings.title`/`settings.description` 覆盖通用层），删 8 个 chrome/保存类历史键与死键 `enabled`/`writeError`；`client/index.ts:244` 改 `registerPluginLocale`；卡 props 名 `notificationsSettings` → `scope`（与 shared `inject` 缝同名直传）。
7. **用例整块改写**：`makeScope(initial, onSet, onMutate, opts)` 提供 `set` **与 `mutate`**；新增 saved/error 两态、2 段深路径断言（`['completed','enabled']`、`['failed','sound']`）、单段音量走 `set` 且不增 `mutate`、同值不发写、写入中 disabled、fail-open；整块删除 `buildOps`/`save`/`draft`/Save 按钮/`revision` 围栏/`classes.footer` 相关用例。

## 证据明细

Command RC 汇总（详见 `task-back/impl-T04.1.log`）：

| 命令 | RC | 结论 |
| --- | --- | --- |
| 基线 `typecheck` | 2 | 5 处 `error TS`（含 `settings.spec.tsx:408` 的 `classes.footer`） |
| RED `test`（先改用例、未改实现） | 1 | 失败原因正确：`TypeError: Cannot read properties of undefined (reading 'completed')`（`KEY` 对象尚未导出） |
| `pnpm -C packages/dsh-session-notification typecheck` | 0 | `error TS` 计数 0（基线 5 处归零） |
| `pnpm -C packages/dsh-session-notification test` | 0 | 13 files / 203 tests 全绿 |
| 四符号 `rg`（`src/client/components/settings/`） | 1 | 零命中 |
| `oxlint --deny-warnings`（本包） | 0 | 无告警 |
| `oxfmt --check`（本包） | 0 | 格式齐 |

改动文件（5 处，全部在 `_Boundary` 内；未触碰 `src/behaviors/config.ts`、`tests/client/client-inject.spec.ts`，未触碰 `dsh-open-in-editor`）：

- `src/client/components/settings/notifications-section.tsx`
- `src/client/i18n/index.ts`
- `src/client/index.ts`
- `src/shared/config.ts`
- `tests/client/components/settings/settings.spec.tsx`

### 需评审裁决的点（评审已裁决，留档）

1. **`commitOps` 未接线**（F3）：已由评审判 **PASS**——旧 `buildOps` 由壳的 Save 消费，Save 已消失，现卡内四个写点各只写一个叶子；design.md 的记载过时，由控制器在收口时登记，本任务不改 design。
2. **`Config` 未整面收必填**（F2 CONCERN，评审判「本轮不改」），改为「必填的 `ConfigValues`（卡内）+ 可选的 `Config`（行为入口）」。原因：`tests/client/behaviors/engine.spec.ts:599-601` 以 `{}` 调 `shouldPlay(config: Readonly<Config>)` 断言「零配置放行」，该文件不在本任务文件面内；整面收必填会产生 3 处越界 `error TS`。此处与 design §类型面收敛的风险处置一致（「改回可选、把兜底集中到 `initialDraft`」），仅把必填面收在卡内那一层。

## 评审整改（F1 · 已闭环）

**阻塞项**：`src/client/index.ts:114-124` 持有 `const DEFAULT_VOLUME = 80` 与 `DEFAULT_ROW`（四行 `{ enabled: true, sound: 'default' }`），构成需求 4.5 禁止的第三份字面量真源（卡与 schema 已直连 `CONFIG_DEFAULTS`，只剩行为入口这一处）。

**改前形态**：

```ts
const DEFAULT_VOLUME = 80
const DEFAULT_ROW: Record<EventKind, { enabled: boolean; sound: SoundChoice }> = {
  completed: { enabled: true, sound: 'default' },
  failed: { enabled: true, sound: 'default' },
  question: { enabled: true, sound: 'default' },
  approval: { enabled: true, sound: 'default' },
}
// configOf: enabled: r?.enabled ?? DEFAULT_ROW[kind].enabled / sound: … ?? DEFAULT_ROW[kind].sound
//           volume: … : DEFAULT_VOLUME
```

**改后形态**（两个常量**整体删除**，不留「保留字面量 + 注释说明」的半改法）：

```ts
import { CONFIG_DEFAULTS, type Config, type ConfigValues, type EventKind, type SoundChoice } from '../shared/config.ts'

function configOf(raw: ConfigValues | undefined): Readonly<Config> {
  const row = (kind: EventKind): { enabled: boolean; sound: SoundChoice } => {
    const r = raw?.[kind]
    const fallback = CONFIG_DEFAULTS[kind]
    return {
      enabled: r?.enabled ?? fallback.enabled,
      sound: normalizeStoredSound(r?.sound ?? fallback.sound),
    }
  }
  return {
    volume:
      typeof raw?.volume === 'number' && raw.volume >= 0 && raw.volume <= 100 ? raw.volume : CONFIG_DEFAULTS.volume,
    completed: row('completed'), …
  }
}
```

`:206`–`:212` 的 `configOf` 头注同批改写：明确「回落值一律取自 `CONFIG_DEFAULTS`（唯一真源，需求 4.5）；卡 / 行为入口 / schema 三处指向同一常量，本文件不持有任何默认值字面量」。

**新增 lockstep 断言**（`tests/client/components/settings/settings.spec.tsx`，新 describe「契约 · 默认值单一真源（需求 4.5）」）：取一条 `getSnapshot()` 返回 `value: undefined` 的空快照走真实 `apply()`，从被 mock 的 `startEngine` 实参里取 `getConfig()`，断言其返回值逐键 `toEqual(CONFIG_DEFAULTS)`。强制走**回落分支**（而非镜像读值），故行为入口一旦重新持有默认值字面量、与 `CONFIG_DEFAULTS` 漂移，该用例先红。

**整改后验收**（`task-back/impl-T04.1.log` 第 8–12 段）：

| 命令 | RC | 结论 |
| --- | --- | --- |
| `pnpm -C packages/dsh-session-notification typecheck` | 0 | `error TS` 计数 0 |
| `pnpm -C packages/dsh-session-notification test` | 0 | 13 files / **204** tests 全绿（原 203 + 新增 lockstep 1 条） |
| `rg -n 'DEFAULT_VOLUME\|DEFAULT_ROW' …/src/client/index.ts` | 1 | 零命中（两个字面量常量已整体删除，连引用点都不留） |
| `oxlint --deny-warnings` / `oxfmt --check`（本包） | 0 / 0 | 无告警、格式齐 |
