# 设置卡重构手册：快照订阅 / 文案分层 / 实时写入

> 状态：**shared + ui-plus 已落地并验证**；其余 8 个消费包已知损坏，按第五 + 六 + 七节的步骤逐包迁移。
> 落点代码：`packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx`
> 启动指令：对本仓任一插件说「按 重构内容.md 的方案调整」，即按本文第五 / 六 / 七节执行，不改本文档以外的既定口径。
> 验证基线：shared 132 条、ui-plus 55 条用例通过；`pnpm check:all` 的 lint / fmt / repo / standards / gate / git 六项通过，
> typecheck / test / build 三项因其余 6 包未迁移而红（详见 7.5）。
>
> 本篇覆盖三件事，按落地顺序：
> 1. **二~五节**：快照订阅下沉进壳（`current` 已并入 `value`），删掉各卡的 `UNAVAILABLE_SNAPSHOT`；
> 2. **第六节**：文案分两层，壳 chrome 文案上提 shared，各包只留自定义层；
> 3. **第七节**：配置改实时写入，去掉保存/放弃按钮，改为行内「已更新 / 更新失败」。

---

## 一、问题

`SettingsCardShell` 的 render prop 原本只给 `{ draft, setDraft, disabled }`，**没有给「当前已保存值」**。但每张消费卡的 `buildOps` 都需要它做 diff 基准（判断「草稿与已保存值是否不同」）。

结果每张卡只能绕回去自己订阅一遍。**壳本来就在订阅**（它要 `revision` 做保存围栏、要 `writable` 判断可编辑），于是同一份快照被订阅两次：

```tsx
// 壳内（settings-card-shell.tsx）
const snapshot = useSyncExternalStore(subscribe, getSnapshot)

// 每张消费卡又各写一遍
const snapshot = useSyncExternalStore(subscribe, getSnapshot)
const current = snapshot.value ?? INITIAL_DRAFT
```

由此派生出三种写法、三份兜底常量，其中一份语义已经失准：

| 包 | 现状 | 问题 |
| --- | --- | --- |
| `dsh-ui-plus` | `UNAVAILABLE_SNAPSHOT = { status: 'loading', … }` | **语义错**：scope 不存在是永久性的，`loading` 表示「等一会儿会好」 |
| `dsh-figma-mcp` | `UNAVAILABLE_SNAPSHOT = { status: 'unavailable', … }` | 语义正确 |
| `dsh-git-worktree` | 改用 `makeFallbackScope()` 造一个假 scope | 第三种方案 |
| `dsh-cost-panel` / `open-in-editor` | 无兜底（`scope` 是必填 prop） | 类型层面不允许缺，但没有共用路径 |

同名常量两个取值，六张卡三种写法。之所以都能跑，是因为壳只判 `status === 'ready'`，`loading` 与 `unavailable` 效果相同——**这是靠巧合成立的，不是契约**。

---

## 二、方案

把「快照订阅 + 值推导」从消费卡下沉进 `SettingsCardShell`，render prop 多给一个 `current`。壳已经付了订阅成本，顺带多推一个派生值。

> **注意**：本节的 `current` / `draft` 形态已被**第七节的 `value` / `commit`** 取代（实时写入落地后不再有草稿）。
> 保留本节是为了说明「为什么订阅要下沉进壳」——这条结论没有变，只是字段名与形态变了。

### 2.1 共享壳（唯一改动点）

```ts
// settings-card-shell.tsx
export interface SettingsCardShellRenderCtx<T> {
  draft: T
  setDraft: (next: T) => void
  disabled: boolean
  /** 已保存值（快照 value，未就绪时回落 initialDraft）。 */
  current: T
}
```

壳内部本来就持有订阅，只需把算好的值传下去：

```ts
const current = snapshot.value ?? initialDraft
// …
{ready ? children({ draft, setDraft, disabled, current }) : …}
```

**为什么回落 `initialDraft` 而不是新造一个常量**：`initialDraft` 本就由消费卡提供、且是职责内的缺省值对象，复用它就不需要再造第三份 `UNAVAILABLE_SNAPSHOT`。

### 2.2 消费卡的标准形态

删掉订阅与兜底常量，`buildOps` 直接拿 `current`。以 ui-plus 的最终形态为准：

```tsx
export function UiPlusSettingsCard({ scope, t }: UiPlusSettingsCardProps): JSX.Element | null {
  const translate = useCallback((key) => (t === undefined ? key : t(key)), [t])

  // buildOps 变成无依赖纯函数：current 由壳经 render prop 传入。
  const buildOps = useCallback((draft: ConfigValues, current: ConfigValues): readonly SettingsPathOp[] => {
    if (draft.enabled === current.enabled) return []
    return [{ op: 'set', path: ['enabled'], value: draft.enabled }]
  }, [])

  if (scope === undefined) return null

  return (
    <SettingsCardShell<ConfigValues>
      …
      initialDraft={CONFIG_DEFAULTS}
      buildOps={(draft) => buildOps(draft, CONFIG_DEFAULTS)}
    >
      {({ draft, setDraft, disabled, current }) => (
        <UiPlusSettingsBody
          t={translate}
          current={current}
          enabled={draft.enabled}
          disabled={disabled}
          onChange={(next) => setDraft({ ...draft, enabled: next })}
        />
      )}
    </SettingsCardShell>
  )
}
```

要点：**`current` 就是普通 prop，直接穿透给卡体**，不要为它再包一层容器组件。

### 2.3 有副作用时把 `useEffect` 放进卡体，不要另起包裹组件

需要「已保存值变化 → 命令式副作用」的卡（ui-plus 切样式、figma-mcp 拉状态），
把 effect 直接写在卡体组件里，依赖取 `current` 派生出的标量：

```tsx
function UiPlusSettingsBody(props: { t; current: ConfigValues; enabled: boolean; onChange; disabled }) {
  const { t, current, enabled, onChange, disabled } = props
  useEffect(() => {
    setUiPlusStylesEnabled(current.enabled)   // 依赖 current.enabled（布尔）→ 只在真的翻转时跑
  }, [current.enabled])
  return <ul>…</ul>
}
```

判据：

- **正确做法**：`current` 作为普通 prop 穿透进卡体，`useEffect` 写在卡体内部。`useEffect` 有依赖数组，
  父组件 re-render 不会让 effect 重跑，所以**不需要额外的隔离容器**。
- **不要写** `<StyleSync current={current}>{children}</StyleSync>` 这类包裹组件：它不改变任何运行行为
  （依赖比较规则相同），只是把组件层级从 2 层变成 3 层，并把 `current` 从卡体 props 里藏起来。
- **不要写**「透传 4–5 个 props 的 Body 组件」而卡体不承担任何职责：那是把逻辑搬了个地方，没有消除职责。

### 2.4 边界：壳只透传「值」，不透传「元信息」

| 数据 | 归属 | 判据 |
| --- | --- | --- |
| `value` → `current` | 壳透传 | **每张卡都算一遍、算法完全相同**（`value ?? initialDraft`），故下沉 |
| `revision` | 卡自己读 `scope` | 只在保存时用，壳已内部取用；卡若需要（cost-panel 的包装层）自取 |
| `writable` | 卡自己读 `scope` | 壳已折算成 `disabled` 传下去，卡不需要原始值 |
| `status` | 卡自己读 `scope` | figma-mcp 的状态行要看 `status !== 'ready'`，属卡的业务判断 |

**总判据：只有「每张卡都算一遍且算法相同」的才下沉。** 把 `revision` / `status` 塞进 render prop 会让壳的契约面翻倍膨胀。

---

## 三、默认值纪律（随本次一并执行）

| 位置 | 改前 | 改后 |
| --- | --- | --- |
| 默认值常量 | `INITIAL_DRAFT = { enabled: true }` 字面量；后又改成 `INITIAL_DRAFT = CONFIG_DEFAULTS` 别名 | **两者都删**，直接 `initialDraft={CONFIG_DEFAULTS}` |
| 读值兜底 | `draft.enabled ?? true` | **整个兜底函数删掉**，直接用 `draft.enabled` |
| 包内类型别名 | `type UiPlusSettings = ConfigValues` | **删掉**，直接用 `ConfigValues` |

改前 `true` 在 `ui-plus-settings-card.tsx` 里出现三次（字面量、兜底、别名指向），schema 那边用的是 `CONFIG_DEFAULTS.enabled`。三份真源，缺一个 lockstep 测试兜底。改后本文件只剩 `CONFIG_DEFAULTS` 与 `ConfigValues` 两个权威名字。

**适用于全部 8 张卡**：同一份默认值不允许有两个名字；能直连 `CONFIG_DEFAULTS` 就不要包一层别名。

### 3.1 `ConfigValues` 字段由可选收成必填

`packages/dsh-ui-plus/src/shared/config.ts`：

| 项 | 改前 | 改后 |
| --- | --- | --- |
| `ConfigValues.enabled` | `enabled?: boolean` | `enabled: boolean` |
| `CONFIG_DEFAULTS` 的类型 | `Required<ConfigValues>` | `ConfigValues` |

理由：`ConfigValues` 描述的是「宿主 schema 已补完默认值之后」的形状；`Required<>` 只是用来绕开可选字段，
字段本身收成必填后那层包装就多余了。`enabled: boolean` 因此在所有消费点都不再需要 `?? true` 兜底（见上表第二行）。

### 3.2 副作用入口签名跟随类型面

`packages/dsh-ui-plus/src/client/behaviors/styles.ts`：

```ts
// 改前：installUiPlusStyles(ctx, opts: { enabled: boolean })
// 改后：installUiPlusStyles(ctx, opts: ConfigValues)
```

判据：该函数传入的就是「apply 期读到的配置值」，形状应当直接用配置类型面，而不是就地声明一个结构等价的匿名类型。

**失败姿态**：若某条线真出现「快照到达但缺键」，宿主侧 `decode()` 会返回 `undefined` 使 `status` 停在 `loading`，卡体不渲染——风险落在「不显示」而非「显示错开关」，可接受。

---

## 四、验证

```
pnpm -C packages/<pkg> typecheck
pnpm -C packages/<pkg> test
pnpm -C packages/dsh-plugin-shared test   # 只在动壳时
pnpm -r --no-bail typecheck               # 改完确认没有别的包被波及
pnpm check:all                            # 九项全绿才算完
```

### 4.1 目标包实测基线（shared + ui-plus）

| 包 | 用例数 | 说明 |
| --- | --- | --- |
| `dsh-plugin-shared` | 132 条通过 | 其中壳 `settings-card-shell.spec.tsx` **17 条**，覆盖卡头 chrome / 实时写入 / 同值不写 / 行内四态 / 连点禁用 / 无保存按钮 |
| `dsh-ui-plus` | 55 条通过 | 其中卡 `ui-plus-settings-card.spec.tsx` **11 条**，覆盖实时写接线 / 行内「已更新」2 秒消失 / 拒绝落「更新失败」/ 快照驱动样式 |

`check:all` 九项中 `lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` 六项通过；
`typecheck` / `test` / `build` 三项因其余 6 包未迁移而红（见 7.5）。

### 4.2 迁移一个包后应生效的检查

- `pnpm -C packages/dsh-plugin-shared test` 的 **`shell-css-consistency.spec.ts`**：壳 CSS 的顶层类名集与
  `components/classes.ts` 的导出键集必须双向一致。删 CSS 类时必须同步删 `classes.ts` 导出，否则这条会红。
- `pnpm lint`：`no-unused-vars` 会抓出改成实时写入后不再使用的 import（如 `SettingsPathOp`）。

壳新增的两条用例钉住 `current` 语义（已存在，不要删）：

- `current = 已保存值`：改草稿后 `current` **不动**（diff 基准不能跟着变）
- `current` 在快照无值时回落 `initialDraft`

每迁一个包，同步在其设置卡单测里补一条：**改草稿后开关显示变、但样式/副作用不生效；保存后副作用才落地**（ui-plus 的 `ui-plus-settings-card.spec.tsx` 里「拨动开关只改草稿」那条即为模板）。

---

## 五、迁移清单（执行顺序）

`current` 是**增量**字段，未迁移的包类型检查照过、行为不变，所以可以逐包推进、逐个验证。

| 序号 | 包 | 要删的东西 | 备注 |
| --- | --- | --- | --- |
| — | `dsh-ui-plus` | `UNAVAILABLE_SNAPSHOT` + `useSyncExternalStore` | **已完成**，作为样板 |
| 1 | `dsh-figma-mcp` | `:76` 常量 + `:259` 订阅 | 卡体有「测试连接」状态行，**需保留** `scope` 直读 `status` |
| 3 | `dsh-cost-panel` | `:212` 订阅 + `toShellScope` 包装层 | 先拆清包装层职责：写回包装（该留）与快照订阅（该删）分开 |
| 4 | `dsh-git-worktree` | `makeFallbackScope()` 整个函数 | 假 scope 可彻底删掉；`buildOps` 里的 `readWorktreeSwitches` 改吃 `current` |
| 7 | `dsh-open-in-editor` | `:406` 订阅 | 633 行、卡体逻辑重，最后做；注意 `:419`/`:478` 还在别处裸读 `scope.getSnapshot()` |

### 统一后的目标形态

```tsx
{({ draft, setDraft, disabled, current }) => (
  <XxxBody
    current={current}          {/* 普通 prop 直接穿透；副作用 effect 写在 XxxBody 内 */}
    enabled={…}
    onChange={…}
    disabled={disabled}
  />
)}
```

`buildOps` 一律为 `useCallback((draft) => …, [current])` 形式的纯函数或壳外纯函数。
**不要**为 `current` 再包一层 `<XxxEffects>` 容器（见 2.3）。

### 每包的完成判据

1. 该包 `src/client/components/settings/` 下 `grep -n "useSyncExternalStore"` **零命中**（除非该卡确实要读 `revision` / `status`，须在注释里写明理由）；
2. `grep -n "UNAVAILABLE_SNAPSHOT\|makeFallbackScope"` **零命中**；
3. `grep -n "INITIAL_DRAFT\|read[A-Z]\w*(draft)"` **零命中**（别名与兜底函数都删掉，直连 `CONFIG_DEFAULTS`）；
4. `pnpm check:all` 九项全绿。

---

## 六、文案分两层：通用层由 shared 自持（本轮已落地）

### 6.1 问题

壳自己渲染卡头与行内提示，这些文案的键由壳硬性规定。此前**每个消费包都把同一批键抄进自己的字典**：
9 包 × 16 行（8 键 × 2 语言）= 144 行纯复制，且已经抄出不一致——保存失败文案在 `cost-panel` 用全角冒号「：」，
其余 6 包用半角「:」，同一个壳在 9 个插件里渲染出两种文案。
另有 3 包用 `settings.cardTitle` / `cardDescription`、6 包用 `settings.title` / `description`，同义异名。

> 那 8 个键在第七节（实时写入）落地后收缩为 3 个（`updated` / `updateFailed` / `loading`），
> 本节方法论不变，键数以后续的 `shell-text.ts` 为准。

### 6.2 方案：两层文案

| 层 | 维护方 | 内容 |
| --- | --- | --- |
| **通用层** | `packages/dsh-plugin-shared/src/client/i18n/shell-text.ts` | 壳 chrome 键（现为 `updated` / `updateFailed` / `loading`）+ `settings.title` / `settings.description` 的默认值；zh/en 双字典 `SHELL_TEXT`；键名常量 `SHELL_KEY` |
| **自定义层** | 各包 `src/client/i18n/index.ts` | 只写本包独有键（如 `settings.enabledLabel`）；标题/描述可写同名键覆盖默认值 |

注册经 `registerPluginLocale(locale, NS, { zh, en })`，内部 `{ ...SHELL_TEXT.zh, ...text.zh }` —— **通用层垫底、本包覆盖**。

**`title` / `description` 为什么各包还要写**：通用层给的只是**兜底占位**（`'插件设置'` / `'此插件的设置项'`），
不是真实文案。若各包不覆盖，9 张卡的卡头会一模一样、无法分辨属于哪个插件。所以：

- chrome 键 → 上提后各包**不写**（通用值即真实值）；
- `settings.title` / `settings.description` → 上提的是**键名统一 + 兜底值**，文案值天然属于各包，**必须写**。

### 6.3 壳的改动

`SettingsCardShellProps` 删掉 `titleKey` / `descriptionKey` 两个必填 prop，改为壳内置 `SHELL_KEY.title` / `SHELL_KEY.description`。
消费卡不再声明标题常量、也不再传这两个 props。

### 6.4 ui-plus 落地形态

```ts
// src/client/i18n/index.ts —— 只剩 3 键，键名用常量对象（与 shared 的 SHELL_KEY 同形态）
export const KEY = {
  title: 'settings.title',
  description: 'settings.description',
  enabledLabel: 'settings.enabledLabel',
} as const

export type UiPlusKey = (typeof KEY)[keyof typeof KEY]

export const zh = {
  [KEY.title]: '界面增强',
  [KEY.description]: '侧栏展开态的几何与槽排布修正（…）',
  [KEY.enabledLabel]: '启用侧栏样式修正',
} satisfies Record<UiPlusKey, string>
```

**键名形态纪律（适用于全部包）**：

- 用 `export const KEY = { ... } as const` 常量对象，**不要用 `UI_PLUS_KEYS = [...] as const` 数组**；
- 键的字面量只写一遍：`zh` / `en` 用计算属性 `[KEY.x]`，组件里写 `t(KEY.enabledLabel)`；
- 数组形态的问题：键名要在「数组 + zh + en」写三遍，且 `UI_PLUS_KEYS` 除推导类型外零运行时用途；
- 已验证 `satisfies Record<UiPlusKey, string>` 配合计算属性键仍能推导出**字面量联合**（不会退化成 `string`），
  缺键/多键照样在 tsc 阶段报错。

```ts
// src/client/index.ts —— 注册时自动垫底通用层
ctx.effect(() => {
  void registerPluginLocale(locale, NS, { zh, en })
  return () => { /* 平台自带字典回收 */ }
}, 'dsh-ui-plus: dictionaries')
```

```tsx
// 卡：没有 TITLE_KEY / DESCRIPTION_KEY / ENABLED_LABEL_KEY，也不传 titleKey/descriptionKey
<SettingsCardShell<ConfigValues> t={translate} metaName={…} metaVersion={…} …>
// 开关行：label={t(KEY.enabledLabel)}——直接引 i18n 的 KEY 常量
```

### 6.5 各包要改的文件

6 个包的设置卡都在同一侧位置，迁移时逐一核对：

| 包 | 卡文件 | 存在两段式错误 |
| --- | --- | --- |
| `dsh-cost-panel` | `client/settings/cost-panel-settings-card.tsx` | 是（另含 `applySettingsPathOps` 导入） |
| `dsh-figma-mcp` | `client/settings/figma-mcp-settings-card.tsx` | 是 |
| `dsh-git-worktree` | `client/settings/worktree-settings-card.tsx` | 是 |
| `dsh-open-in-editor` | `client/settings/open-in-editor-settings-card.tsx` | 是 |
| `dsh-session-notification` | `client/settings/notifications-section.tsx` | 是 |

实际报错与错误数见 **7.5**（第六、七两轮改动叠加后的真实状态）。

**迁移每个包的文案侧四步**：

1. 卡里删掉 `TITLE_KEY` / `DESCRIPTION_KEY` 常量与传给壳的 `titleKey` / `descriptionKey` 两个 prop；
2. 字典里删掉全部壳 chrome 键（保存按钮类 + 行内提示类）；
3. 注册点把 `ctx.locale.register(NS, { zh, en })` 换成 `registerPluginLocale(locale, NS, { zh, en })`；
   若该包用了旧键名 `settings.cardTitle` / `cardDescription`，一并改名为 `settings.title` / `description`；
4. 键集改成 `KEY` 常量对象形态（见 6.4），并把组件里抄写的字面量换成 `KEY.x`。

---

## 七、实时写入：去掉保存/放弃按钮（本轮已落地）

### 7.1 口径与官方依据

配置改为**实时写入**：拨动控件即写，无「保存 / 放弃」按钮。三项关键决策都有宿主先例：

| 决策 | 官方依据 | 做法 |
| --- | --- | --- |
| 即时写、无按钮 | `packages/client/ui-theme/src/client/index.ts:233 setTheme()`：`void this.host.set(field, id)` | `onChange` 直接 `commit(field, value)` |
| 同值不写 | 同上：`if (this.preference === id) return` | `commit` 内先比 `snapshot.value[field]` |
| 连点 | `ConfigFormController`（`config-form.ts:58-71`）：串行 `tail` 队列 + `writeGeneration` 代际 + `pendingRevision` 接力，只发布最新一次结算 | **不写防抖**；写期间壳 `disabled` 挡后续点击 |
| 失败 | `ConfigForm.set` 返回 `Promise<boolean>`，`false` = Host 拒绝且宿主 `recover()` 重读镜像 | 返回 `false` / reject / 无 `set()` 都落 `error` 态 |

### 7.2 壳的新契约

```ts
export interface SettingsCardShellRenderCtx<T> {
  /** 当前值（快照，未就绪回落 initialDraft） */
  value: T
  /** 立即写一个标量字段；同值不发写 */
  commit: (field: string, value: unknown) => void
  /** 读某行的写入反馈状态 */
  statusOf: (field: string) => FieldStatus          // 'idle' | 'saving' | 'saved' | 'error'
  /** 写入中或宿主文档不可写 */
  disabled: boolean
}
```

**删掉的 props / 导出**：`buildOps`、`draft`、`setDraft`、`current`、`applySettingsPathOps`。
`SettingsCardShellProps` 现在只剩 `t` / `scope` / `initialDraft` / `metaName` / `metaVersion` / `children`。

壳内的 `save()` / `discard()` / `dirty` / `revision` 围栏 / footer 全部删除；`settings-card-shell.module.css` 里
`.footer` / `.save` / `.discard` / `.unsaved` / `.saved` / `.saveFailed` / `.error` 七个类同步删除，
`classes.ts` 的对应导出一并移除。

### 7.3 行内提示

`SettingRow` 新增 `status` + `statusText` 两个 prop：

```tsx
<SettingRow label={t(KEY.enabledLabel)} first last status={statusOf('enabled')} statusText={statusTextOf(t, status)}>
  <Switch … />
</SettingRow>
```

| 状态 | 文案键 | 显示 | 生命周期 |
| --- | --- | --- | --- |
| `saved` | `settings.updated`「已更新」 | 绿灰字，`role="status"` | **2 秒后自动清除** |
| `error` | `settings.updateFailed`「更新失败」 | 红字 `state-error-primary`，`role="alert"` | 留到下次改动 |
| `saving` / `idle` | — | 不渲染 | — |

CSS 落在 `setting-row.module.css` 的 `.status` / `.statusSaved` / `.statusError`（含淡入动画与
`prefers-reduced-motion` 降级），并同步导出到 `classes.ts`。

### 7.4 通用文案层同步收缩

`SHELL_KEY` 从 10 个键减到 5 个：

| 保留 | 删除 |
| --- | --- |
| `title` / `description` / `updated` / `updateFailed` / `loading` | `save` / `discard` / `unsaved` / `saveSucceeded` / `saveFailed` / `saveFailedMark` / `saveRejected` |

### 7.5 其余 6 包当前状态（**已知损坏，待迁移**）

壳的 render prop 面变更后，6 包全部红掉，原因是同一个：

- `Property 'draft' / 'setDraft' does not exist on type SettingsCardShellRenderCtx<T>`
- `Property 'buildOps' does not exist on type SettingsCardShellProps<T>`
- `Type '{ … titleKey: … }' is not assignable to SettingsCardShellProps<T>`（上一轮遗留）
- `'"@heavenzhen999/dsh-plugin-shared/client"' has no exported member named 'applySettingsPathOps'`（仅 cost-panel）

逐包错误数：cost-panel 4 / figma-mcp 3 / git-worktree 3 / open-in-editor 6 / session-notification 5。

**每个包的迁移步骤**（在第六节三步之外追加）：

4. 删掉 `buildOps` prop 与 `buildOps` 函数（不再有草稿 diff）；
5. render prop 解构从 `{ draft, setDraft, disabled, current }` 改为 `{ value, commit, statusOf, disabled }`；
6. 控件的 `onChange` 从 `setDraft(...)` 改为 `commit(field, next)`；`checked` / `value` 从 `draft.x` 改 `value.x`；
7. 每个 `SettingRow` 补 `status={statusOf(field)}` 与 `statusText={statusTextOf(t, status)}`；
8. 原来用 `applySettingsPathOps` 做降级写回的包，改为直接用 `scope.set`（壳已裁决失败语义）。

**ui-plus 的样板**：`packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx` 的现有形态即可照抄。

---

### 7.6 ui-plus 落地形态（照抄样板）

`packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx` 的完整职责链：

```tsx
export function UiPlusSettingsCard({ scope, t }: UiPlusSettingsCardProps): JSX.Element | null {
  const translate = useCallback((key) => (t === undefined ? key : t(key)), [t])
  if (scope === undefined) return null
  return (
    <SettingsCardShell<ConfigValues>
      t={translate}
      metaName={pluginDisplayName(PLUGIN_NAME)}
      metaVersion={PLUGIN_VERSION.version}
      scope={scope}
      initialDraft={CONFIG_DEFAULTS}
    >
      {({ value, commit, statusOf, disabled }) => (
        <UiPlusSettingsBody
          t={translate}
          value={value}
          commit={commit}
          status={statusOf('enabled')}
          disabled={disabled}
        />
      )}
    </SettingsCardShell>
  )
}
```

卡体三件事，缺一不可：

1. **样式跟随快照**（不是跟随点击）：`useEffect(() => setUiPlusStylesEnabled(value.enabled), [value.enabled])`；
2. **控件写回走 `commit`**：`onChange={(next) => commit('enabled', next)}`，`checked={value.enabled}`；
3. **行内提示**：`status={statusOf('enabled')}` + `statusText={statusTextOf(t, status)}`，
   其中 `statusTextOf` 把 `saved` → `t(SHELL_KEY.updated)`、`error` → `t(SHELL_KEY.updateFailed)`、其余 → `undefined`。

### 7.7 本轮改动文件总表

**`dsh-plugin-shared`**

| 文件 | 改动 |
| --- | --- |
| `src/client/i18n/shell-text.ts` | **新增**：`SHELL_KEY`（5 键）+ `SHELL_TEXT_ZH/EN` + `registerPluginLocale` + `PluginLocaleFace` / `PluginLocaleText` |
| `src/client/components/settings/settings-card-shell.tsx` | 重写：实时写 `commit` / `statusOf` / `FieldStatus`；删 `save` `discard` `dirty` `revision` 围栏 `buildOps` `applySettingsPathOps` `titleKey` `descriptionKey` |
| `src/client/components/settings/settings-card-shell.module.css` | 删 `.footer` `.save` `.discard` `.unsaved` `.saved` `.saveFailed` `.error` 七类 |
| `src/client/components/base/setting-row.tsx` | 新增 `SettingRowStatus` 类型与 `status` / `statusText` props |
| `src/client/components/base/setting-row.module.css` | 新增 `.status` `.statusSaved` `.statusError` 与淡入动画、`prefers-reduced-motion` 降级 |
| `src/client/components/base/classes.ts` | 删壳的 7 个类导出；新增 `status` `statusSaved` `statusError` |
| `src/client/index.ts` | 导出 `SHELL_KEY` `SHELL_TEXT` `registerPluginLocale` `FieldStatus` `SettingRowStatus` 等；删 `applySettingsPathOps` 导出 |
| `tests/client/components/settings/settings-card-shell.spec.tsx` | 重写为 17 条（实时写 / 同值不写 / 四态 / 连点禁用 / 无按钮） |

**`dsh-ui-plus`**

| 文件 | 改动 |
| --- | --- |
| `src/client/i18n/index.ts` | 11 键 → 3 键；键名改 `KEY` 常量对象；标题键统一为 `settings.title` |
| `src/client/index.ts` | `locale.register` → `registerPluginLocale`；服务结构面类型改 `ConfigValues`；删 `servicesOf` 包装 |
| `src/client/components/settings/ui-plus-settings-card.tsx` | 重写为实时写形态（见 7.6） |
| `src/client/behaviors/styles.ts` | `installUiPlusStyles` 入参 `{ enabled: boolean }` → `ConfigValues` |
| `src/shared/config.ts` | `ConfigValues.enabled` 可选 → 必填；`CONFIG_DEFAULTS` 去掉 `Required<>` |
| `tests/client/i18n/locales.spec.ts` | 断言本包字典不再持有壳键 + 通用层提供行内提示 |
| `tests/client/components/settings/register.spec.ts` | `UI_PLUS_KEYS` 数组 → `Object.values(KEY)` |
| `tests/client/components/settings/ui-plus-settings-card.spec.tsx` | 11 条：实时写接线 / 行内提示两态 / 快照驱动样式；`makeScope` 改为 `set` 形态 |

---

## 八、未做的事（有意留下）

- **实时模式下不再做 revision 围栏**：每次写直接用宿主 `ConfigForm.set(field, value)` 的最新 revision；
  并发覆盖由宿主 `ConfigFormController` 的串行队列与「只发布最新结算」承担，冲突语义从「报错让用户重试」
  变为「后写胜出」。`mutate(ops, expectedRevision)` 仍留在 `SettingsScopeFace` 上（供将来需要原子多字段写的卡），
  但壳不再调用它。
- **没有抽通用卡体**：`open-in-editor` / `session-notification` 的卡体是编辑器形态，不是表单，硬抽会付出比省下更多的代价。
- **没有做写入失败重试**：失败只标记该行「更新失败」，用户再拨一次即重试。宿主 `recover()` 已把该字段恢复成
  服务端真值，界面不会停在错误值上。
- **`deriveDraftState` 的三 ref 咬合已随实时写入整体删除**（原 `settings-card-shell.tsx:128-159`）——草稿不存在了，
  那段状态机没有存在理由。取代它的是按字段的 `pending` 计数 + `marks` 表，逻辑量大幅下降。
- **没有处理多字段卡的批量写**：实时模式下每个控件独立发写，原来的「一次保存合并 6 个字段」能力随之消失。
  对当前 9 个包的字段量（1–6 个开关）无影响；若将来出现「必须原子提交的一组字段」，再考虑给壳加一个
  `commitMany(ops)` 走 `mutate`。
