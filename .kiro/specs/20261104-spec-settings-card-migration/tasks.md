# 实现计划

> **批次不是文件冲突**：8 个消费包的改动面两两互斥（design §Migration Strategy 的「并行可行性判定」——各包只写自己的 `src/client/components/settings/**`、`src/client/i18n/index.ts`、`src/client/index.ts`、`src/shared/config.ts`、`tests/client/components/settings/**`；`dsh-plugin-shared` 与 `dsh-ui-plus` 零改动，消费包之间零引用）。A / B / C 三批之间**没有跨包数据依赖**，分批只为按风险排队（低 → 高）；批内逐包标 `(P)`，`_Depends:` 用于三类：① 逐包任务依赖批 0 的模板与默认值落点（`1.1`，`cost-panel` / `session-notification` / `open-in-editor` 另加 `1.3`）；② 批末收口依赖本批各包；③ 全仓收口依赖三批收口。
>
> **验收命令照抄票面形态**：`pnpm -C packages/<pkg> typecheck`、`pnpm -C packages/<pkg> test`（`-- <name>` 过滤不生效，恒跑全包，一律不写过滤形式）、`rg -n '<pattern>' packages/*/src/client/components/settings/`。门禁类命令全文落盘、只回退出码与尾部：`<cmd> > /tmp/<name>.log 2>&1; echo RC=$?; tail -n 30 /tmp/<name>.log`。
>
> **四符号 `rg` 会命中注释**：迁移前 11 个文件、56 处命中里 23 处是描述旧草稿契约的文件头/行内注释，其中 `dsh-cost-panel/src/client/components/settings/provider-panel.tsx:118` 一处不在 design 的改造面表内。逐包实例因此把「同批改写这些注释」列为必做项，否则需求 8.6 的零命中收口不成立。

## 迁移模板（6 包共同基线）

> 由 1.1 一次写定；其后 6 条逐包实例只写「本包差异 + 本包验收」，不重复本节。要素出处：design §Components and Interfaces 的「统一卡体骨架」/「文案两层化」/「类型面收敛」。

**A 卡体三段（缺一不可）**
1. 外壳 `XxxSettingsCard`：`translate` 用 `useCallback` 包一层（`t` 缺省回退 key 名）；`if (scope === undefined) return null`；`SettingsCardShell<ConfigValues>` 传 `t` / `metaName={pluginDisplayName(PLUGIN_NAME)}` / `metaVersion={PLUGIN_VERSION.version}` / `scope` / `initialDraft={CONFIG_DEFAULTS}`；children **只**解构 `{ value, commit, commitPath, commitOps, statusOf, disabled }`（`commitPath` / `commitOps` 按本包是否有非单段字段取用，见模板 H）。
2. 卡体 `XxxBody` props 面固定为 `{ t, value, commit, commitPath, commitOps, statusOf, disabled }`——传 `statusOf` **函数**而非单值；行内辅助 `const row = (target) => ({ status: statusOf(target), statusText: rowStatusTextOf(t, statusOf(target)) })`，`target` 取 `string` 或 `readonly string[]` 皆可（`SettingsPathTarget`）。
3. 控件写回按路径深度选入口（design §写入口裁决表）：单段标量 `onChange={(next) => commit('<field>', next)}`；多段路径 `onChange={(next) => commitPath(['<a>', '<b>', ...], next)}`；一次交互写多处 `commitOps(ops)`。`checked` / `value` 读 `value.<field>`；可编辑性取 `disabled`；末行加 `last`。卡内**不得**调 `scope.set` / `unset` / `mutate` / `write`，也不得包装 scope 交壳（需求 1.9a）。只有带副作用的卡才写 `useEffect(() => sideEffect(value.<field>), [value.<field>])`，且直接写在 Body 内，**禁**为 `value` 另起包裹组件。

**B 行内提示**：每包私有的 4 行 `rowStatusTextOf(t, status)`——`saved → t(SHELL_KEY.updated)`、`error → t(SHELL_KEY.updateFailed)`、其余返回 `undefined`。不进 `dsh-plugin-shared`（会新增 shared 导出面），命名不改（figma-mcp 先把它既有的同名函数改名为 `bridgeStatusTextOf`）。

**C 文案两层**：`export const KEY = { ... } as const`（只列本包自定义层，含 `settings.title` / `settings.description` 以覆盖壳占位文案）+ `export type XxxKey = (typeof KEY)[keyof typeof KEY]` + `zh` / `en` 用 `[KEY.x]` 计算属性键并以 `satisfies Record<XxxKey, string>` 收口；删 `XXX_KEYS = [...] as const` 数组；组件内只写 `t(KEY.x)`。三条纪律：用 `satisfies` 不用类型注解、键写 `[KEY.x]` 不写裸字面量、类型取 `(typeof KEY)[keyof typeof KEY]` 不写 `keyof typeof KEY`。

**D 注册点**：`ctx.locale.register(NS, { zh, en })` → `registerPluginLocale(ctx.locale, NS, { zh, en })`。

**E 默认值一份一名**：`initialDraft={CONFIG_DEFAULTS}` 直连；删 `INITIAL_DRAFT` 别名、删 `read[X](draft)` 与 `?? <字面量>` 二次兜底、删包内 `type XxxSettings = ConfigValues`。`ConfigValues` 按三条判据收必填（① 有 `CONFIG_DEFAULTS` 默认值；② schema 侧挂了 `.default(CONFIG_DEFAULTS.x)`；③ 卡内不需区分「未写入」与「值为假」），判据不全成立就保留可选、把兜底只留在 `initialDraft`。`dsh-cost-panel` / `dsh-open-in-editor` / `dsh-session-notification` 三包当前**没有** `CONFIG_DEFAULTS`（默认值在卡内自造），其唯一落点由 1.3 先定，B / C 批实例直接引它。
  - **E 补充一（类型面形态）**：现为 `CONFIG_DEFAULTS: Required<ConfigValues>` 的包（`dsh-figma-mcp` `src/shared/config.ts:47`）在字段收必填后一并把注解收成 `CONFIG_DEFAULTS: ConfigValues`，不得留 `Required<>`。`dsh-session-notification` 只收紧卡内消费的 `ConfigValues`，描述宿主存储面的 `Stored*` **保持可选**——它表达「用户没写过的字段」，与「schema 已补默认值之后的形状」不是同一层。
  - **E 补充二（本包默认值真源不在 `src/shared/config.ts`）**：`dsh-git-worktree` 的 `WORKTREE_SWITCH_DEFAULTS` 在 `src/shared/worktree-switches.ts:31`，不在五处文件面内——只读引用，不搬运、不改名、不另抄一份。需求 4.3 的「引用各自 `src/shared/config.ts` 现有的默认值来源」对该包读作「引用本包现有的默认值真源」。

**F 测试基线**：各包 `tests/client/components/settings/` 内复制 `makeScope(initial, onSet, onMutate?)`（`getSnapshot` / `subscribe` 引用稳定，`set` 推 `setCalls`，`mutate` 推 `mutateCalls`；**非单段字段的包必须提供 `mutate`**，否则按 design §写入口裁决表 rc.2 无 `mutate` 时会落到私有 `write`，mock 里没有它即恒 `error`），补「同值不发写」（`setCalls.length === 0`）与行内 `saved` / `error` 两态至少一项；键集断言改 `Object.values(KEY)`；删掉对 `buildOps` / `save` / `draft` 的断言；断言「Save 按钮存在 / revision 围栏 / 未保存标记 / 深路径 op」的**整块**用例同批改写或删除，不能只删单条断言（cost-panel 的 S1 / S3 / S6 / S7、open-in-editor 与 session-notification 的存量套件属此列）。

**G 注释同步**：文件头与行内解释旧草稿契约（`buildOps` / `draft` / 一次提交 / 降级逐 op）的注释同批改写成实时写口径。

**H 写入口分流（需求 1.9 / 1.9a）**：逐字段按路径形状选 `commit` / `commitPath` / `commitOps`，判据见 design §写入口裁决表。本 spec 中三包有非单段字段——`cost-panel`（`['providers', id, field]` 3 段）、`session-notification`（`[kind, 'enabled' | 'sound']` 2 段），其余三包全为单段标量。**`cost-panel` 另有 4 段叶子**（`['providers', id, 'progress', 'dimension']` 与 `['providers', id, 'quota', key]`，见「实测差异」第 7 条），同样走 `commitPath`。**op 列表产出器可以保留，但符号名不得含 `buildOps`**（`buildOps` 是需求 8.6 零命中判据的四个符号之一，且判据覆盖整个 `src/client/components/settings/`；同名留存会让判据恒红）。`cost-panel` 因此改名为 `buildProviderOps`。产出器只做 diff，不得自行发往宿主。
  - **H 逐包字段路径形状（6 包点名，已实测核对）**：
    - 多段三包——`dsh-cost-panel`：**3 段** `['providers', id, 'baseUrl' | 'apiKey' | 'warnThreshold' | 'lowThresholdPercent']`（`src/client/components/settings/settings-model.ts:302` / `:312` / `:324` / `:336`）；`dsh-session-notification`：**2 段** `[kind, 'enabled' | 'sound']`（`notifications-section.tsx:148` / `:149`，同文件 `volume` 是单段 `:140`）。
    - 单段标量三包——`dsh-figma-mcp`（同形，`figma-mcp-settings-card.tsx:99`）、`dsh-git-worktree`（同形，`worktree-settings-card.tsx:109`，4 个 switch）、`dsh-open-in-editor`（`['showMenuItems']` / `['customCommands']` / `['showWorkspaceMenu']` / `['workspaceMenuItems']`，其中 `workspaceMenuItems` 是**整数组单段写** `:445`，不得按元素拆成 2 段）。

**A–H 共同附则：`rowStatusTextOf` 与 `makeScope` 都不上提 shared**

- **对象性质**：两者都是各包私有的纯辅助（`rowStatusTextOf` 4 行、`makeScope` 十几行），不是跨包契约。`rowStatusTextOf` 依赖各包自己的 `t` 签名；`makeScope` 依赖各包自己的 `ConfigValues` 形态，且「非单段字段的包必须提供 `mutate`」（模板 F）本身是按包差异的。
- **上提的后果**：会向 `dsh-plugin-shared` **新增导出面**（两个符号 + 一套泛型签名），并让 8 张消费卡的迁移顺手改到基线公开契约——而本 spec 的边界是 shared 零改动（需求 1.10「不新增壳能力」、需求 5.3「shared 既有套件全绿不动」）。故一律**就地复制**：`rowStatusTextOf` 每包私有一份（模板 B），`makeScope` 每包 `tests/client/components/settings/` 私有一份（模板 F），不建第三处共享落点。
- **用例数口径**：需求 5.3 的验收原文记的是 `dsh-plugin-shared` **132** 条；实测当前基线为 **157** 条（15 files，`pnpm -C packages/dsh-plugin-shared test` RC=0）。本 spec 的判据一律取**实测基线**，即任务 1.2 落盘的那个数（157），5.2 只需断言「不少于该数、零失败」。需求原文的 132 属旧读数，不在本 spec 修正范围内，故两数并存时以 1.2 的落盘证据为准。
- **零改动面**：`dsh-plugin-shared` 与 `dsh-ui-plus` 在本 spec 中零改动——不新增导出、不改壳 render prop 面与 CSS 类、不动 `shell-text.ts` / `SettingRow` / `classes.ts`；`dsh-ui-plus` 是已完成迁移的样板卡，只作参照，不是迁移对象。

## 6 包文件面清单

每包可触碰的只有下表 5 处（相对 `packages/<包>/`），6 条逐包实例的 `_Boundary` 如实列出同一组。

| 包 | `src/client/components/settings/` | `src/client/i18n/index.ts` | `src/client/index.ts` | `src/shared/config.ts` | `tests/client/components/settings/` |
| --- | --- | --- | --- | --- | --- |
| `dsh-git-worktree` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `dsh-figma-mcp` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `dsh-cost-panel` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `dsh-session-notification` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `dsh-open-in-editor` | ✅ | ✅ | ✅ | ✅ | ✅ |

> **另有 1.3 独占的一处，不计入上面五处**：`dsh-cost-panel` / `dsh-open-in-editor` / `dsh-session-notification` 三包**额外**由批 0 的 1.3 独占 `src/behaviors/config.ts`（实测三处文件均存在）。3.2 / 4.1 / 4.2 只读它落定的结果，不写它。
>
>
> **4.2 的第六处同类例外：`dsh-open-in-editor/tests/client/client-index.spec.ts`**
> 实测 `:248` `expect(localeRegisterCalls[0]!.dicts).toEqual({ zh, en })`，同样会在换 `registerPluginLocale` 后变红，授权动作同上。
>
> **全仓定论（三轮探针实测，终结此问）**：真正逐字断言「注册时收到的 dicts 等于本包 `{ zh, en }`」的**共三处**，均已授权同义改写：`dsh-cost-panel/tests/client/client-inject.spec.ts`（3.2 已处理）、`dsh-open-in-editor/tests/client/client-index.spec.ts` 与 `dsh-open-in-editor/tests/smoke.spec.ts`（4.2 处理）。
>
> 以下包**不受影响，不要误改**：`dsh-session-notification/tests/client/client-inject.spec.ts`（用 `Map` 接收 dicts 做绑定，不断言相等）、`dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx`（`registeredDicts` 收集后不断言逐字相等）、`dsh-open-in-editor/tests/client/components/menu/service-face.spec.tsx`（同上）。
>
> **探针教训（三次都漏的原因）**：这类断言有三种不同写法，逐个猜变量名必漏——① `locale.calls[0].dicts`（属性链）、② `localeRegisterCalls[0].dicts`（驼峰变量）、③ `expect(localeRegister).toHaveBeenCalledWith(NS, { zh, en })`（**mock 匹配器形态，没有任何 `dicts` 字样**）。终局检索式必须同时覆盖三种：`rg -n "\.dicts\)|\.dicts\?|toHaveBeenCalledWith\(.*\{ zh" packages/*/tests`。另注意 `tests/smoke.spec.ts` 这类**非 `tests/client/` 路径**的冒烟测试同样会命中，按目录前缀排查会漏。
>
> **3.2 的第六处同类例外：`dsh-cost-panel/tests/client/client-inject.spec.ts`**
> 同一文件在同一位置断言 `locale.calls[0].dicts` 逐字等于 `{ zh, en }`（实测 `:266`），换成 `registerPluginLocale` 后必然失败。授权动作与 2.1 完全相同（同义改写为通用层垫底形态，`toEqual` 不降级，仅此一处 + 一行注释）。
> **检索教训**：初次排查用的检索词是 `localeCalls`，而本包写的是 `locale.calls`（属性链形态），故当时误判为「其余五包无同类断言」。正确检索式必须同时覆盖两种拼法：`rg -l 'locale(C|\\.c)alls' packages/*/tests`。按此式复测全仓，只有 `dsh-cost-panel` 一包有此断言，其余五包确无。
>
> **2.2 / 2.3 / 3.3 / 4.2 的第七处例外：`tests/client/i18n/locales.spec.ts`（四包各有此文件）**
>
> 三包的 `tests/client/i18n/locales.spec.ts` 硬断言本包字典**齐备**壳 chrome 键与旧键名。需求 3.1（删 chrome 键）与 3.5（`cardTitle` → `title`）一旦执行，这些断言必红，与本任务的「`test` RC=0」判据直接冲突——**不改该文件就做不完任务，改它又越界**，属票面漏登记。实测各包命中数（`rg -c 'saveFailed|saveSucceeded|cardTitle|cardDescription|unsaved|saveRejected'`）：`dsh-git-worktree` 1 处（仅 `cardTitle`/`cardDescription`）、`dsh-figma-mcp` 5 处、`dsh-open-in-editor` 5 处。`dsh-session-notification` / `dsh-cost-panel` 无此文件或无 chrome 键断言，不适用。
>
> 授权动作（**只此一类，不得扩大**）：把断言里的旧键改名（`settings.cardTitle` / `settings.cardDescription` → `settings.title` / `settings.description`），并把已迁往通用层的 chrome 键从「本包必须有」的清单里移出。**不得**顺手删其他断言、不得把 `toEqual` 降级为 `toMatchObject` / `expect.any` / `toHaveProperty`，不得改动被测的 `KEY` 集合本身。移出 chrome 键时保留一行注释说明「已由通用层自持」，便于后来者看懂为何少了这些键。

**互斥核对（可复跑，实测结论见下）**：

```bash
python3 - <<'PY'
import re, pathlib, itertools
t = pathlib.Path('.kiro/specs/20261104-spec-settings-card-migration/tasks.md').read_text()
bs = re.findall(r'_Boundary: (dsh-[a-z-]+)/\{([^}]*)\}_', t)
sets = {p: frozenset('packages/%s/%s' % (p, x) for x in s.split(',')) for p, s in bs}
print('boundary 行数=%d 唯一包=%d' % (len(bs), len(sets)))
print('每包 5 处=%s' % all(len(s) == 5 for s in sets.values()))
print('跨包交集=%s' % [(a, b) for a, b in itertools.combinations(sets, 2) if sets[a] & sets[b]])
PY
```

实测输出：`boundary 行数=8 唯一包=8`、`每包 5 处=True`、`跨包交集=[]`（并集 40 条路径）。

> **求交前必须把相对路径补成 `packages/<包>/...`**——直接用相对路径求交会得到「6 包两两都有交集」的假阳性（同一字符串、不同包）。`dsh-plugin-shared` 与 `dsh-ui-plus` 不出现在任何一包的清单里：前者是本 spec 的既有基线（壳、`shell-text.ts`、`SettingRow`、`classes.ts` 全部不动），后者是已完成迁移的样板卡。

## 每包差异清单

数据来源：design §逐包改造面操作表与 §六个「本包特殊」点的留删判据；括号内行号为**实测**核对结果（允许轻微偏移，均已逐一打开源文件确认存在）。

| 包（批） | 特殊点 | 要删的兜底常量 / 中间层（实测位置） | 字段路径形状 | 默认值来源 | 有 `CONFIG_DEFAULTS` |
| --- | --- | --- | --- | --- | --- |
| `dsh-git-worktree`（A） | 2 | `makeFallbackScope()`（`:73`，唯一调用点 `:100`）、伪造快照的 `readDraft`（`:68`–`:70`，`getSnapshot: () => ({ status: 'ready', value: draft })`） | 单段标量 ×4（`showSessionBadge` / `showForkEntries` / `showArmingPanel` / `showWorkspaceMenuRow`） | `WORKTREE_SWITCH_DEFAULTS`（`src/shared/worktree-switches.ts:31`） | 否（沿用 `WORKTREE_SWITCH_DEFAULTS`） |
| `dsh-figma-mcp`（A） | 1 | `INITIAL_DRAFT`（`:73`）、`UNAVAILABLE_SNAPSHOT`（`:76`，供 `:259`） | 单段标量 | `src/shared/config.ts:47` `CONFIG_DEFAULTS`（`Required<…>` → `ConfigValues`） | 有 |
| `dsh-cost-panel`（B） | 5 | `toShellScope`（包装 scope，`settings-model.ts`）、`initialDraft` 由卡内 `useMemo` 现造（`:224`）、`savedAt` / `setSavedAt` / `onSaved` 三件套；`buildOps` 改名 `buildProviderOps` | `providers.*` **3 段**，其余单段（如 `refreshMs`） | 无（卡内现造）→ 由 1.3 落 `src/shared/config.ts` | 否，由 1.3 落定 |
| `dsh-session-notification`（C） | — | `DEFAULT_DRAFT`（`:106`，供 `:288`）——符号名是 `DEFAULT_DRAFT` | `volume` 单段 + 四类事件 **2 段**（`[kind, 'enabled' \| 'sound']`） | 无（卡内 `DEFAULT_DRAFT`）→ 由 1.3 落 `src/shared/config.ts` | 否，由 1.3 落定 |
| `dsh-open-in-editor`（C） | 4 | `const DEFAULTS`（`:70`，供 `:458`）、`EMPTY_ITEMS`（`:75`）；无三件旧兜底常量 | 全部单段（含 `workspaceMenuItems` 整数组） | 无（卡内 `DEFAULTS`）→ 由 1.3 落 `src/shared/config.ts` | 否，由 1.3 落定 |

**实测差异（与 spec 字面不一致处，已按实测登记）**：

1. **三件旧兜底常量只覆盖三包**：`INITIAL_DRAFT` 与 `UNAVAILABLE_SNAPSHOT` 仅存在于 `dsh-figma-mcp`；`makeFallbackScope` 仅存在于 `dsh-git-worktree`。其余三包对四符号是纯零命中（**注意分母换过**：此处「三包」是按四符号口径算的余数，即 6 包减去 `figma-mcp` / `git-worktree` 这三包；若只看「三件兜底常量」则覆盖面是 3 包）。它们的「删」清单只剩数组键集、别名与包装层。
2. **两处默认值真源不在 `src/shared/config.ts`**：`WORKTREE_SWITCH_DEFAULTS` 在 `src/shared/worktree-switches.ts:31`、`CACHE_DEFAULTS` 在 `src/shared/protocol.ts:77`。需求 4.3 的「引用各自 `src/shared/config.ts` 现有的默认值来源」对这两包读作「本包现有的默认值真源」——**此重解释需在收口时回报需求侧**，本 spec 不改需求原文。两文件都在五处文件面之外，只读不改。
4. **`dsh-open-in-editor` 的 `workspaceMenuItems` 是单段整数组写**（`:445` `path: ['workspaceMenuItems']`），不是 2 段；执行时不得按元素拆路径。
5. **`dsh-cost-panel` 没有 `const DEFAULTS` 可删**：默认值由卡内 `useMemo`（`:224`）现造，与 tasks 1.3 描述一致——1.3 的动作是「上提为 `CONFIG_DEFAULTS`」，不是删同名常量。
7. **`dsh-cost-panel` 的深路径不止 3 段，`quota.*` 与 `progress.dimension` 是 4 段**：`settings-model.ts:270` 产出 `['providers', id, 'progress', 'dimension']`、`:284` 产出 `['providers', id, 'quota', key]`，而 `['providers', id, field]` 只是基础三字段（`baseUrl` / `apiKey` / `warnThreshold` / `lowThresholdPercent`）的形态。design 的写入口裁决表与 H 节只写「3 段」，属记载不全。`commitPath` 支持任意深度（壳 `commitPath` 原样包成 1 条 `set` op、`leafOf` 接受任意深度），故 4 段写法正确，无需改设计。执行 3.2 时**按实测段数**取路径与 `statusOf`，不要按「3 段」硬编码。
6. **`makeFallbackScope()` 只有一处调用，不是一个函数加两处调用**：design `:348`（逐包改造面操作表）与 `:456`（特殊点 2）都写「整函数（`:73`）与两处调用（`:69` / `:100`）」，实测 `worktree-settings-card.tsx` 内只有 `:100` 一处调用；`:69` 是 `readDraft` 里伪造快照的 `getSnapshot` 构造，不是 `makeFallbackScope` 的调用点。执行 2.2 时以 `rg -n 'makeFallbackScope' packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx` 的实测为准，**不要按 design 的「两处」去找第二处而误删 `:69` 的既有逻辑**。

## 1. 批 0：模板与基线

- [x] 1.1 写定 6 包统一的迁移模板（含每包差异清单）
  - 按 design §Components 把模板 A–H 一次写定（**含 H 写入口分流节**，它是需求 1.9 / 1.9a 的承载节），作为其后全部逐包实例的共同基线，并逐包记下「本包差异」（特殊点编号、要删的兜底常量、字段路径形状）
  - 同时开出 6 包的文件面清单，确认互斥：每包只有 `src/client/components/settings/`、`src/client/i18n/index.ts`、`src/client/index.ts`、`src/shared/config.ts`、`tests/client/components/settings/` 五处（另加 1.3 为 cost-panel / open-in-editor / session-notification 三包新增的 `src/behaviors/config.ts` 一处，由 1.3 独占，不计入这五处），`dsh-plugin-shared` 与 `dsh-ui-plus` 不出现在任何一包的清单里
  - 模板落点写明「`rowStatusTextOf` 与 `makeScope` 都不上提 shared」的判据，防止执行者顺手抽到共享层
  - 模板落点就是本文件顶部「迁移模板」节，A–H 八段就地成型，不另建文件
  - 可观察完成：模板 A–H 八段齐备且每段都能直接照抄成代码；H 节须逐包标出该包的字段路径形状（单段 / 多段，多段包点名 `cost-panel` / `session-notification`）；6 条逐包实例边界并集与本文件「迁移模板」一致、两两无交集；`rg -n 'dsh-plugin-shared|dsh-ui-plus' .kiro/specs/20261104-spec-settings-card-migration/tasks.md` 的命中只出现在「基线不动」语境
  - _Requirements: 1.9, 1.10, 2.5, 3.6, 3.7, 5.3, 5.6, 6.3_

- [x] 1.2 落盘迁移基线读数（供三批批末对照）
  - 跑 `pnpm -r --no-bail typecheck > /tmp/tc-baseline.log 2>&1; echo RC=$?; tail -n 30 /tmp/tc-baseline.log`，记 RC 与逐包错误数（requirements 引言的出现状基线为 6 包 24 处：cost-panel 4 / figma-mcp 3 / git-worktree 3 / open-in-editor 6 / session-notification 5）
  - 跑 `rg -n 'INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps' packages/*/src/client/components/settings/`，记当前 8 个命中文件（cost-panel 3 个、figma-mcp 1、git-worktree 1、open-in-editor 1、session-notification 1），并标出其中属于注释的行
  - 同时跑一次 `pnpm -C packages/dsh-plugin-shared test` 确认基线 132 条全绿（本 spec 不得让它变红）
  - 可观察完成：三份读数落盘为 `验证证据：/tmp/tc-baseline.log ｜ RC=<n> ｜ 报错数=31` 形态；四符号命中文件数记为 11；`dsh-plugin-shared` 用例数记为 132，三者作为 2.4 / 3.4 / 4.3 / 5.1 / 5.3 的对照基准
  - _Requirements: 8.2, 8.4, 8.6_

- [x] 1.3 为三个「默认值在卡内」的包落定唯一默认值落点
  - 三包现状：`dsh-cost-panel` 在卡内用 `useMemo` 现造默认值、`dsh-open-in-editor` 卡内 `:70` 的 `DEFAULTS`（`:458` 传给 `initialDraft`）、`dsh-session-notification` 卡内 `:106` 的 `DEFAULT_DRAFT`（`:288` 传给 `initialDraft`）；三者 `src/shared/config.ts` 均无 `CONFIG_DEFAULTS`，故模板 E 的 `initialDraft={CONFIG_DEFAULTS}` 对它们没有落点
  - 把三份卡内默认值上提为各自 `src/shared/config.ts` 的 `export const CONFIG_DEFAULTS`，成为唯一真源；schema 侧落在 `src/behaviors/config.ts`（三包分别有 9 / 7 / 7 处 `.default(...)`），归点搬迁后同批把该文件里引用默认值的 `.default(...)` 改为指向 `CONFIG_DEFAULTS`，确保「卡 / 行为入口 / schema」三处同一常量
  - 文件面只有这三包的 `src/shared/config.ts` 与 `src/behaviors/config.ts`（B / C 批实例的 `_Boundary` 含同名文件，故本任务必须先于 3.2 / 4.1 / 4.2 完成，不得与之并行）；design §Modified Files 表只登记了「6 包共通五类」与三个特殊点文件，未逐包列出这三处新增 `CONFIG_DEFAULTS`，由本任务承接并在实现提交说明里注明；本任务只落归点与类型，不动 render prop 面；卡内本地 `DEFAULTS` / `DEFAULT_DRAFT` / `useMemo` 现造由 3.2 / 4.1 / 4.2 的迁移删除（此处不得顺手改卡体，避免与实例任务的文件面交叠）
  - 可观察完成：三包 `pnpm -C packages/<pkg> typecheck` 的报错数与 1.2 基线**逐条相同**（cost-panel 4 / open-in-editor 6 / session-notification 5，剥掉行列号后 diff 为空）——本任务是纯「上提常量 + 引用替换」，不修任何旧契约报错（那些属 3.2 / 4.1 / 4.2），故判据是**无新增**而非 RC=0；`rg -n 'export const CONFIG_DEFAULTS' packages/dsh-cost-panel/src/shared/config.ts packages/dsh-open-in-editor/src/shared/config.ts packages/dsh-session-notification/src/shared/config.ts` 三处各命中 1 行；`src/behaviors/config.ts` 内 `.default(` 与 `defaultConfig` **不再有复写默认值的字面量**（逐处核，含 `defaultConfig` 里形如 `refreshMs: 300_000` 这类同值字面量也须改指常量）；其余三包已有落点（figma-mcp 的 `CONFIG_DEFAULTS`，git-worktree 的 `WORKTREE_SWITCH_DEFAULTS`——后者不在 `src/shared/config.ts`，见「实测差异」第 2 条），不重复造第二份
  - _Requirements: 4.3, 4.5_

## 2. 批 A：两包并行（字段少、最接近样板）

- [x] 2.2 (P) `dsh-git-worktree` 按模板迁移并删假 scope（特殊点 2）
  - 卡文件 `src/client/components/settings/worktree-settings-card.tsx`：删 `makeFallbackScope()` 整函数（`:73`）与其唯一调用（`:100`），并删用 `getSnapshot: () => ({ status: 'ready', value: draft })` 伪造 scope 的 `readDraft`（`:68`–`:70`，它把 draft 包成假 scope 再喂 `readWorktreeSwitches`）、删 `buildOps`（`:102` / `:103` / `:125`）、删 `titleKey` / `descriptionKey`（`:119` / `:120`），换 render prop 面
  - `src/client/components/settings/switches.ts`：**`readWorktreeSwitches(scope)` 的签名、`SettingsSnapshotRead` 接口（`:14`）与 fail-open 三态口径全部保持不动**——它在 `src/client/index.ts` 另有 4 处行为侧调用（`:377` / `:504` / `:535` / `:579`），改签名会把这些调用点与三态判定拆散。只把 `!== false` 判据抽成私有 `project(value)`，并新增导出 `switchesOf(value)` 供卡内使用；判据仍「仅显式 `false` 才关」，不得写成 `=== true`
  - 卡内取值改 `switchesOf(value)`；壳的 `value ?? initialDraft` 已承接「未就绪 → 全开」这一态，故卡内等价
  - 文案与注册点：`WORKTREE_KEYS` 数组改 `KEY` 常量对象，`i18n:22` / `:23` 的 `settings.cardTitle` / `cardDescription` 改名 `title` / `description` 并同步 `t()` 调用点与测试断言，`src/client/index.ts:195` 改 `registerPluginLocale`
  - 类型面与默认值按模板 E 处理；同批改写 `:10` / `:102` 一带解释旧契约与降级逐 op 的注释
  - 用例须含**三态回归**断言（`readWorktreeSwitches(undefined)` 与 `readWorktreeSwitches({ getSnapshot: () => ({ status: 'unavailable' }) })` 均返回全开），以保护「签名与 fail-open 口径保持不动」这一决定；新增 `switchesOf(value)` 的「仅显式 false 才关」断言；另补「同值不发写」与行内 `saved` / `error` 两态；落点 `tests/client/components/settings/settings-register.spec.tsx`
  - 可观察完成：`pnpm -C packages/dsh-git-worktree typecheck` RC=0；`pnpm -C packages/dsh-git-worktree test` RC=0；`rg -n 'INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps' packages/dsh-git-worktree/src/client/components/settings/` 零命中；`rg -n 'cardTitle|cardDescription' packages/dsh-git-worktree/src` 零命中
  - _Boundary: dsh-git-worktree/{src/client/components/settings/,src/client/i18n/index.ts,src/client/index.ts,src/shared/config.ts,tests/client/components/settings/}_
  - _Depends: 1.1_
  - _Requirements: 1.3, 2.1, 2.2, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.3, 4.4, 5.1, 5.2, 5.4, 5.5, 6.1, 6.2, 6.4, 7.2, 8.3_

- [x] 2.3 (P) `dsh-figma-mcp` 按模板迁移，保留唯一 status 豁免（特殊点 1）
  - 先做改名：该文件既有的 `statusTextOf(t, BridgeStatusSnapshot | null)`（`:119`）改名为 `bridgeStatusTextOf` 并同步 `:237` 调用点，再接模板 B 的 `rowStatusTextOf`，避免两个同名不同义的函数混用
  - 卡文件 `src/client/components/settings/figma-mcp-settings-card.tsx`：删 `INITIAL_DRAFT`（`:73`）、`UNAVAILABLE_SNAPSHOT`（`:76`）、`:259` 的值订阅与 `:262` 的 `current` 推导、`buildOps`（`:263` / `:275`）、`titleKey` / `descriptionKey`（`:269` / `:270`）
  - 保留唯一豁免：只订阅标量 `status`（`subscribeStatus` + `readStatus` 两个 `useCallback` 稳定引用），注释写明豁免理由，形态上杜绝「第二次值订阅」；卡体值改由壳的 `value` 提供，「测试连接」状态行仍三段式
  - 文案与注册点：`KEY` 常量对象 + 删壳 chrome 键，`src/client/index.ts:61`（另 `:10` / `:41` 为注释）改 `registerPluginLocale`；类型面按模板 E（现为 `CONFIG_DEFAULTS: Required<ConfigValues>`，收必填后去掉 `Required<>`）
  - 同批改写 `:8` 一带的旧契约文件头注释；用例 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 补行内 `saved` / `error` 两态与「status 订阅不引起值重渲染」
  - 可观察完成：`pnpm -C packages/dsh-figma-mcp typecheck` RC=0；`pnpm -C packages/dsh-figma-mcp test` RC=0；`rg -n 'INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps' packages/dsh-figma-mcp/src/client/components/settings/` 零命中；`rg -n 'useSyncExternalStore' packages/dsh-figma-mcp/src/client/components/settings/` 只剩这一处标量 `status` 订阅（全仓唯一豁免点的终态由 4.3 / 5.3 收口）
  - _Boundary: dsh-figma-mcp/{src/client/components/settings/,src/client/i18n/index.ts,src/client/index.ts,src/shared/config.ts,tests/client/components/settings/}_
  - _Depends: 1.1_
  - _Requirements: 1.2, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 7.1, 8.3_

- [x] 2.4 批 A 收口核对
  - 两包逐包复跑 `typecheck` / `test` / 四符号 `rg`，任一红即回退**该包**的最近一次提交，其余两包保留（文件面互斥，可独立回退），禁止回退 `dsh-plugin-shared` 或 `dsh-ui-plus`
  - 跑 `pnpm -r --no-bail typecheck > /tmp/tc-batch-a.log 2>&1; echo RC=$?; tail -n 30 /tmp/tc-batch-a.log`，报错数须从基线 24 处下降到只剩 B / C 四包（批 A 两包归零）
  - 跑 `pnpm lint > /tmp/lint-a.log 2>&1; echo LINT=$?; pnpm fmt:check > /tmp/fmt-a.log 2>&1; echo FMT=$?; tail -n 20 /tmp/lint-a.log`，把 `lint` / `fmt:check` 前移到批内解决——`oxlint --deny-warnings` 与 `oxfmt` 的报红不得留到 5.2 才暴露
  - 可观察完成：两包 `typecheck` / `test` 均 RC=0；`pnpm -r` 报错只出现在 cost-panel / session-notification / open-in-editor；四符号命中文件数从 8 降到 6（批 A 两包清零）；`LINT=0` 且 `FMT=0`
  - _Depends: 2.1, 2.2, 2.3_
  - _Requirements: 8.2, 8.3, 8.6_

## 3. 批 B：两包并行（多字段 + 写回包装 + 类型面收敛）

- [x] 3.2 (P) `dsh-cost-panel` 按模板迁移，`toShellScope` 整体删除并改走 `commitPath` / `commitOps`（特殊点 5）
  - 卡文件 `src/client/components/settings/cost-panel-settings-card.tsx`：删 `:212` 的卡内订阅与 `:219` 的「取当前值」职责、删 `buildOps`（`:232` / `:233` / `:246`）、删 `titleKey` / `descriptionKey`（`:240` / `:241`），换 render prop 面并逐行接状态
  - `src/client/components/settings/settings-model.ts`：删 `applySettingsPathOps` 导入与深路径降级分支；**`toShellScope` 整体删除**（新壳只接原始 `scope` 与 `initialDraft`，不接受包装 scope，其 `getSnapshot` / `subscribe` / `mutate` 三件都无处挂载）；`buildOps` **改名为 `buildProviderOps`** 并只产出 op 列表，供卡体的 `commitOps` 消费——必须改名：原符号落在需求 8.6 的零命中判据目录内，同名保留会让该判据永久恒红
  - 卡文件删 `savedAt` / `setSavedAt` / `onSaved` 三件套与其 `useEffect`（该项的清理对象在实时写入下已不存在）；`apiKey` 改逐字符原文直写、不再跨渲染暂存；阈值文本中间态改为输入框 `onBlur` 时提交，**不得**依赖写回回调触发
  - provider 行一律 3 段深路径：单字段 `commitPath(['providers', id, '<field>'], v)`，整段保存用 `commitOps(buildProviderOps(...))`；行内状态按同一路径取 `statusOf(['providers', id, '<field>'])`
  - 同批改写 `provider-panel.tsx:118` 与卡文件解释旧「深路径 op 由 `buildOps` 产出」的注释（该文件不在 design 改造面表内，但四符号判据会击中它）
  - 文案与注册点：`KEY` 常量对象 + 删壳 chrome 键，`src/client/index.ts:97` 改 `registerPluginLocale`；类型面与默认值按模板 E 处理
  - 用例 `tests/client/components/settings/settings.spec.tsx`：补三条：「改 `refreshMs`（单段标量）→ `setCalls` 增 1 且 `mutateCalls` 不增」证明单段仍走 `set`、「拨到同值不发写」、「深路径一行经 `mutate` 到达、收到 3 段 op `['providers', id, field]`」；mock 必须提供 `mutate`（rc.2 无 `mutate` 时壳会落到私有 `write`，mock 里没有它即恒 `error`）
  - 可观察完成：`pnpm -C packages/dsh-cost-panel typecheck` RC=0；`pnpm -C packages/dsh-cost-panel test` RC=0；`rg -n 'INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps' packages/dsh-cost-panel/src/client/components/settings/` 零命中；该包不再出现 `applySettingsPathOps` 无导出成员的 `tsc` 报错
  - _Boundary: dsh-cost-panel/{src/client/components/settings/,src/client/i18n/index.ts,src/client/index.ts,src/shared/config.ts,tests/client/components/settings/}_
  - _Depends: 1.1, 1.3_
  - _Requirements: 1.1, 2.1, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 4.1, 4.3, 4.4, 5.1, 5.2, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 7.5, 8.3, 8.4_

- [x] 3.4 批 B 收口核对
  - 逐包复跑 `typecheck` / `test` / 四符号 `rg`；类型面收敛若引发别处错误，先查 `pnpm -r` 输出定位：报错来自**本包卡内 `value.<field>` 直读**说明必填化没做干净，补收必填；只有报错来自**该字段被跨包消费**才按 design 的风险表改回可选、把兜底只留在 `initialDraft`（本 spec 不改共享契约）；回退单元仍是单包一次提交
  - 核对两个特殊点的边界：`cost-panel` 的卡内**零** `scope` 写调用与零包装 scope（`rg 'scope\.(set|unset|mutate|write)\('` 应为空）、`switchesOf` 只做值投影不碰 status（两者均不得回头介入取值或 status）
  - 跑 `pnpm -r --no-bail typecheck > /tmp/tc-batch-b.log 2>&1; echo RC=$?; tail -n 30 /tmp/tc-batch-b.log`
  - 跑 `pnpm lint > /tmp/lint-b.log 2>&1; echo LINT=$?; pnpm fmt:check > /tmp/fmt-b.log 2>&1; echo FMT=$?; tail -n 20 /tmp/lint-b.log`
  - 可观察完成：两包 `typecheck` / `test` 均 RC=0；`pnpm -r` 报错只剩 C 批两包；四符号命中文件数从 6 降到 2（仅剩 session-notification 与 open-in-editor）；`LINT=0` 且 `FMT=0`
  - _Depends: 3.2, 3.3_
  - _Requirements: 4.5, 8.2, 8.3, 8.6_

## 4. 批 C：两包并行（编辑器形态，风险最高）

- [x] 4.1 (P) `dsh-session-notification` 按模板迁移（手册漏列的第八包）
  - 卡文件 `src/client/components/settings/notifications-section.tsx`：删 `buildOps`（`:14` / `:169` / `:289`）与卡内订阅、删 `titleKey` / `descriptionKey`（`:283` / `:284`），换 render prop 面；音量行是单段标量走 `commit('volume', v)`，四类事件的 `enabled` / `sound` 是 **2 段深路径**走 `commitPath([kind, '<field>'], v)`，行内状态按同一路径取 `statusOf([kind, '<field>'])`；整段保存用 `commitOps`。**不得**整行写 `commit(kind, {...})`——该包 `:146` 注释已自证 Host 会以 `Config field "<kind>" is not volatile` 拒绝
  - 类型面：卡内消费的 `ConfigValues` 收必填，`Stored*`（宿主存储面）**保持可选**——它描述「用户没写过的字段」，与「schema 已补默认值之后的形状」不是同一层，不得一并收紧
  - 文案与注册点：`KEY` 常量对象 + 删壳 chrome 键，`src/client/index.ts:244` 改 `registerPluginLocale`；默认值按模板 E（`initialDraft={CONFIG_DEFAULTS}`，删别名与读值兜底）
  - 同批改写 `:14` / `:169` 一带解释旧「一次提交 + `buildOps` diff」的注释
  - 用例 `tests/client/components/settings/settings.spec.tsx`：补「同值不发写」与行内 `saved` / `error` 两态
  - 可观察完成：`pnpm -C packages/dsh-session-notification typecheck` RC=0；`pnpm -C packages/dsh-session-notification test` RC=0；`rg -n 'INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps' packages/dsh-session-notification/src/client/components/settings/` 零命中
  - _Boundary: dsh-session-notification/{src/client/components/settings/,src/client/i18n/index.ts,src/client/index.ts,src/shared/config.ts,tests/client/components/settings/}_
  - _Depends: 1.1, 1.3_
  - _Requirements: 1.5, 2.1, 2.4, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.4, 5.5, 6.1, 6.2, 6.4, 8.3_

- [x] 4.2 (P) `dsh-open-in-editor` 按模板迁移，两处裸读改消费 `value`（特殊点 4）
  - 先删订阅：`:406` 的 `readScopeSnapshot` 与 `:407` 的 `useSyncExternalStore` 一并删；再把 `:419` 的 `const current = scope.getSnapshot().value ?? {}` 与 `:478` 的 `scope.getSnapshot().value?.workspaceMenuItems ?? EMPTY_ITEMS` 改为消费壳传入的 `value`（`value.workspaceMenuItems`），使渲染值来源唯一
  - 前提核对：`initialDraft` 必须指向本包 `CONFIG_DEFAULTS`（不得传 `{}`）；`EMPTY_ITEMS` 这类空集合常量改由 `CONFIG_DEFAULTS.workspaceMenuItems` 提供；若原 `?? {}` 的语义（空对象 → 各界读 `undefined`）与 `CONFIG_DEFAULTS` 不等价，逐处核对后在实现里说明等价依据
  - 删 `buildOps`（`:15` / `:28` / `:69` / `:459`）与 `titleKey` / `descriptionKey`（`:453` / `:454`），换 render prop 面并逐行接状态
  - 文案与注册点：`KEY` 常量对象 + 删壳 chrome 键，`src/client/index.ts:161` 改 `registerPluginLocale`；类型面与默认值按模板 E；同批改写 `:15` / `:28` 一带的旧契约注释
  - 用例 `tests/client/components/settings/settings-card.spec.tsx`：补「改 scope 快照不重渲染、改 `value` 后重渲染」这条渲染值来源断言，另补同值不发写
  - 可观察完成：`pnpm -C packages/dsh-open-in-editor typecheck` RC=0；`pnpm -C packages/dsh-open-in-editor test` RC=0；`rg -n 'INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps' packages/dsh-open-in-editor/src/client/components/settings/` 零命中；`rg -n 'getSnapshot\(\)\.value' packages/dsh-open-in-editor/src/client/components/settings/` 零命中
  - _Boundary: dsh-open-in-editor/{src/client/components/settings/,src/client/i18n/index.ts,src/client/index.ts,src/shared/config.ts,tests/client/components/settings/}_
  - _Depends: 1.1, 1.3_
  - _Requirements: 1.4, 2.1, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 4.1, 4.3, 4.4, 5.1, 5.2, 5.4, 5.5, 6.1, 6.2, 6.4, 7.4, 8.3_

- [x] 4.3 批 C 收口核对
  - 逐包复跑 `typecheck` / `test` / 四符号 `rg`；open-in-editor 的 `initialDraft` 语义若与原 `?? {}` 不等价，只回退该包一次提交，不动另一包
  - 跑 `pnpm -r --no-bail typecheck > /tmp/tc-batch-c.log 2>&1; echo RC=$?; tail -n 30 /tmp/tc-batch-c.log`
  - 全仓再核一次唯一豁免：`rg -n 'useSyncExternalStore' packages/*/src/client/components/settings/ --glob "!packages/dsh-plugin-shared/**"` 只允许 figma-mcp 一处（需求 2.1；**必须带 `--glob` 排除 `dsh-plugin-shared`**——壳 `settings-card-shell.tsx` 自身有 2 处订阅，不排除则判据恒定恒红）
  - 跑 `pnpm lint > /tmp/lint-c.log 2>&1; echo LINT=$?; pnpm fmt:check > /tmp/fmt-c.log 2>&1; echo FMT=$?; tail -n 20 /tmp/lint-c.log`
  - 可观察完成：两包 `typecheck` / `test` 均 RC=0；`pnpm -r` 零报错；四符号命中文件数从 2 降到 0；`LINT=0` 且 `FMT=0`
  - _Depends: 4.1, 4.2_
  - _Requirements: 2.1, 8.2, 8.3, 8.6_

## 5. 收口：全仓门禁与机检

- [x] 5.1 全仓 typecheck 零报错
  - 跑 `pnpm -r --no-bail typecheck > /tmp/tc-final.log 2>&1; echo RC=$?; tail -n 30 /tmp/tc-final.log`
  - 逐条确认四类旧契约报错消失：`Property 'draft' / 'setDraft' does not exist`、`Property 'buildOps' does not exist`、`Property 'current' does not exist`、cost-panel 的 `applySettingsPathOps` 无导出成员
  - 可观察完成：RC=0（零报错，不只是「报错数下降」）；对比 1.2 的基线 31 处归零；报错清单为空
  - _Depends: 2.4, 3.4, 4.3_
  - _Requirements: 8.2, 8.4_

- [x] 5.2 九项门禁全绿并落盘一次全量证据
  - 跑 `pnpm check:all > logs/spec-settings-card-migration-verify.log 2>&1; echo RC=$?; tail -n 30 logs/spec-settings-card-migration-verify.log`，确认 `build` / `typecheck` / `test` / `lint` / `fmt:check` / `check:repo` / `check:standards` / `check:git` / `check:gate` 九项全绿
  - 在同一份证据里核对 `dsh-plugin-shared` 无退化：`shell-css-consistency.spec.ts` 通过、该包用例数不少于 1.2 记录的 132 条
  - 三个验证环节（评审 / 特性级校验 / 完成校验）此后一律读这份落盘证据，不各跑一次全量；除非代码在其后又改动
  - 判据按 `scripts/check-all.mjs` 的实际输出形态写：stdout 末行为 `check:all 通过（9 项）`、进程 `RC=0`；分项日志落在 `logs/<step>.log`，其中 `# exit: 0` 为逐项证据（stdout 里没有这行，不得把它当末行判据）
  - 可观察完成：证据文件末行为 `check:all 通过（9 项）` 且 `RC=0`；记为 `验证证据：logs/spec-settings-card-migration-verify.log ｜ RC=0 ｜ 失败清单=无`；`logs/` 下九个分项日志各含 `# exit: 0`；shared 用例数与基线持平、132 条全绿
  - _Depends: 5.1_
  - _Requirements: 6.5, 8.1, 8.5_

- [x] 5.3 四符号机检收口与残留核对
  - 跑 `rg -n "INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps" packages/*/src/client/components/settings/`，须零命中（`rg` 退出码 1；注释里的同词同样算命中，故逐包注释改写是前置条件）
  - 补一条 tsc 抓不到的收口闸：`rg -n 'ctx\.locale\.register\(' packages/*/src/client/` 零命中（6 包注册点全部换成 `registerPluginLocale`，注释口径同批改，故含注释在内也须归零）
  - 核对需求 1.9a：`rg -n 'scope\.(set|unset|mutate|write)\(' packages/*/src/client/components/settings/ --glob "!packages/dsh-plugin-shared/**"` 零命中（卡内不得调 scope 写方法）；且 6 包卡内不出现把 scope 包装后交给 `SettingsCardShell` 的形态（`scope={` 的右值必须是 `scope` 本身，不是某个 `to*Scope(...)` 调用）
  - 核对卡内无自写并发控制：`rg -n 'setTimeout|debounce|retry|rac[ei]|queue' packages/*/src/client/components/settings/ --glob "!packages/dsh-plugin-shared/**"` 的命中只允许出现在「测试连接」轮询与本包既有业务逻辑，不得出现写入防抖、串行队列、代际号或自动重试
  - 核对只读基线未被改动：`git diff --stat -- packages/dsh-plugin-shared packages/dsh-ui-plus` 为空，且 `git status --porcelain` 只含 6 包与 `tasks.md`/`spec.json` 的预期文件——`logs/spec-settings-card-migration-verify.log` 作为证据文件允许以未跟踪状态出现（仓库 `logs` 忽略规则只写在未入库的 `.git/info/exclude`，不据此判违规）
  - 可观察完成：四符号 `rg` 零命中、退出码 1；上一条 `rg` 无新增写入控制命中；`git diff --stat` 对 shared 与 ui-plus 为空
  - _Depends: 5.2_
  - _Requirements: 1.9a, 2.2, 5.6, 5.7, 8.6_
