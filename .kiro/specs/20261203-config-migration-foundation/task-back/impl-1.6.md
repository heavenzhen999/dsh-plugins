# impl-1.6 · 共享面补口：标签取词键、深路径字段与只读态

任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 1.6
边界：`plugin-config-page`、`config-field-specs`、`SettingsFieldRow`、`i18n/plugin-config-page-text`
依赖：1.1–1.4（均已完成且评审通过）

## 1. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求） | 实现位 | 用例 |
| --- | --- | --- |
| 字段规格文字面按「键」携带：`label` → `labelKey`、`hint` → `hintKey`、`options[].label` → `options[].labelKey`（需求 11.1） | `settings/config-field-specs.ts`：`ConfigFieldBase.labelKey` / `hintKey`、select 分支 `options[].labelKey`；成品文案字段删除 | `config-field-specs.spec.ts`「标签与说明没有成品文案位：`label` / `hint` 不是规格的键（类型面锁住）」；「下拉项同样按取词键携带」；全文件夹具改键名（`settings.*`） |
| 取词发生在渲染期、由注册项的 `t` 落在字段行上；语言切换后标签与说明随之更新 | `i18n/plugin-config-page-text.ts`：新增 `configFieldText(t, key)`（缺键退化空串，不上屏键名）；`settings-field-row.tsx`：新增必填 prop `t`，标签 / 说明 / 下拉项 / 不可用原因一律渲染期取词 | `settings-field-row.spec.tsx`「标签 / 说明 / 下拉项都从键取词：同一份规格换词典后文字随之更新」「切成英文后字段标签不含中文字符」「键在字典里查不到时不上屏键名」；`plugin-config-page.spec.tsx`「同一条注册项换成英文词典后，字段标签取到英文且不含中文字符」（走真实注册入口 → 卡 → 字段行） |
| `disabledReasonKey` 与标签同形（同一条取词通道，不再并存「键 → 文案」表） | `settings-field-row.tsx`：`reasonTextOf(spec, t)`；`SettingsFieldRowLabels` 删除 `reasons` / `disabledFallback` | `settings-field-row.spec.tsx`「原因键与标签走同一个 `t`」「原因键缺表时回退说明位」「缺表时不把原因键名当文案上屏」 |
| 字段规格加可选 `path: readonly string[]`（缺省 `[field]`）；`field` 仍是配置路径首段（需求 3.3、6.1） | `config-field-specs.ts`：`ConfigFieldBase.path`、新导出 `fieldPathOf(spec)` | `config-field-specs.spec.ts`「缺省取 `[field]`」「显式 `path` 原样返回」「宿主转换表仍按单段 `field` 登记」 |
| 注册期按 `path` 造一层投影：快照把嵌套取值摊成模型可读的字段面（`value` / `base` / `user` 三处都摊，`overridden` 才不错），写入把单段 op 展开成深路径 op；`revision` / `status` / `writable` 原样透传 | `settings/plugin-config-page.tsx`：`projectConfigScope(scope, fields)`（`readonly`/`group` 不进投影）；`behaviors/plugins-config-slot.ts`：注册期 `projectConfigScope(raw, options.fields)`，模型与整页面共用这一个 scope | `plugin-config-page.spec.tsx`「快照把嵌套取值摊成模型可读的字段面：value / base / user 三处都摊」「叶值缺失时该字段在摊平面上缺席」「写入把单段 op 展开成深路径 op，浅路径与已深路径 op 原样交给真 scope」「注册时用命名空间 scope 与字段表构造表单模型」（slot spec：模型拿到的是投影而非真 scope，读面逐项相同） |
| 宿主草稿 / 单保存 / 复位 / 越界阻塞语义一字不变：嵌套键布尔字段编辑只进草稿、点保存才以一次深路径写入落地 | 同上（投影只改读面与 op 路径，不碰 `SettingsFormModel`） | `plugin-config-page.spec.tsx`「编辑只进草稿：点击开关后不写盘，草稿留在模型里、`dirty` 变真」「点保存才写入：一次 mutate，路径是完整深路径（a.b.enabled）而不是首段」「复位只改草稿：偏离态点击后不写盘，保存时才以一次深路径 unset 落地」 |
| 复位按钮默认态禁用、偏离态可点（需求 4.2、4.3） | 1.4 既有 `isAtDefault` 判据不变；本任务补「深路径字段也走同一判据」的整页用例 | `plugin-config-page.spec.tsx` 同三条用例（默认态 `disabled === true`、偏离态可点）；`settings-field-row.spec.tsx` 默认态 / 偏离态组保持绿 |
| `fieldPaths`（保存路径全集，需求 3.3）反映 `path`，不漏嵌套项、不多出重复 | `config-field-specs.ts`：`fieldPaths` 改为返回全段路径数组，按 `JSON.stringify(path)` 去重 | `config-field-specs.spec.ts`「深路径项按 `path` 出全段路径」「同一深路径重复登记只出现一次，不同深路径即使首段相同也各留一条」「编辑过的可编辑路径都在列表里」「同一路径重复登记时只出现一次」 |
| `ConfigCardState` 恢复 `writable: boolean`（取宿主 `SettingsFormShell.writable`），卡据此禁用编辑类控件 | `plugin-config-page.tsx`：`ConfigCardState.writable`；`FormConfigPage` 取 `shell.writable`；`DefaultValuesPage` 取真（见 §6 CONCERNS 2） | `plugin-config-page.spec.tsx`「宿主文档不可写时卡拿到的状态位为假」「宿主文档可写时状态位为真」「回退分支……状态位取真」 |
| 深项与浅项可以混在同一页 | `projectConfigScope` 的 `allRoutes` / `deepRoutes` 分离（浅项只进存在表、不产生展开） | `plugin-config-page.spec.tsx` 投影组用「一深一浅」夹具（`settings.completed` + `volume`）；`config-field-specs.spec.ts` 深路径组同样深浅混排 |
| 共享面不留手写成品文案 | 字段行不再持有任何成品文案：标签 / 说明 / 下拉项 / 原因全部来自 `t`；控件文案仍由调用方经 `labels` 传入 | `settings-field-row.spec.tsx` 的 `LABELS` 只剩控件文案六键；英文用例断言标签无中文字符 |

## 2. RED（先红后绿，失败输出）

先只改测试（含新增 21 条），实现未动时全包读数为 **25 failed / 277 passed (302)**，`RED_RC=1`。
完整日志：`logs/impl-1.6-red.log`。要点（节选）：

```
 ❯ tests/client/components/settings/config-field-specs.spec.ts (34 tests | 7 failed)
     × 八形态可构造：只有五种可编辑形态进宿主转换表，只读展示与分组标题不进
     × 编辑过的可编辑路径都在列表里，列表外没有别的路径
     × 深路径项按 `path` 出全段路径，不漏段也不落成首段
     × 同一深路径重复登记只出现一次，不同深路径即使首段相同也各留一条
     × 同一路径重复登记时只出现一次（保存入参不重复）
     × 缺省取 `[field]`：既有浅路径项不受影响
     × 显式 `path` 原样返回（多段深路径）
 FAIL  tests/client/components/settings/plugin-config-page.spec.tsx > PluginConfigPage · 只读态 > 宿主文档不可写时卡拿到的状态位为假
   AssertionError: expected undefined to be false
 FAIL  tests/client/components/settings/plugin-config-page.spec.tsx > projectConfigScope · 深路径投影 > 快照把嵌套取值摊成模型可读的字段面
   TypeError: projectConfigScope is not a function
 FAIL  tests/client/components/settings/settings-field-row.spec.tsx > SettingsFieldRow 控件形态分派 > 有限集合走原生下拉，选项等于值域
   AssertionError: expected [ '', '' ] to deeply equal [ '软限', '硬限' ]
 FAIL  tests/client/components/settings/settings-field-row.spec.tsx > SettingsFieldRow 控件形态分派 > 布尔字段走宿主开关，切换回写布尔草稿文本
   AssertionError: expected null to be '启用'
 Test Files  3 failed | 19 passed (22)
      Tests  25 failed | 277 passed (302)
```

## 3. GREEN 读数

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | **22 files / 303 tests 全绿**，`TEST_RC=0`（`logs/impl-1.6-green.log`） |
| `pnpm -C packages/dsh-plugin-shared typecheck` | `RC=0`（`logs/impl-1.6-typecheck.log`） |
| `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-plugin-shared` | `RC=0`（0 problem） |
| `pnpm exec oxfmt packages/dsh-plugin-shared` | 已格式化（55 files） |
| `pnpm -r typecheck` | **9/10 通过，`dsh-session-notification` 失败 1 条**：`src/client/components/settings/notifications-section.tsx(82,5) TS2353 'label' does not exist in ConfigFieldBase…`。该文件是 2.8 已落地的 `CONFIG_FIELDS`（`label: KEY.volume`），属消费包调用点，改动落点越出本任务边界 → 见 §6 CONCERNS 1。其余 9 包（含 cost-panel / open-design-mcp）全通过 |

本文件三条改动量最大的用例文件条数：`config-field-specs.spec.ts` 34、`settings-field-row.spec.tsx` 56、
`plugin-config-page.spec.tsx` 22、`plugins-config-slot.spec.ts` 6。

## 4. 改动文件与 diffstat

只动 `packages/dsh-plugin-shared/**`（README.md 的改动是开工前已存在的并行改动，同 worktree 内
`docs-shared-consumers` 所为，**不是本任务**；本次未改它）。

```
 .../src/client/behaviors/plugins-config-slot.ts     |   5 +-
 .../src/client/i18n/plugin-config-page-text.ts      |  20 ++
 .../src/client/components/settings/config-field-specs.ts       |  67 ++++-
 .../src/client/components/settings/plugin-config-page.tsx      | 131 ++++++++-
 .../src/client/components/settings/settings-field-row.tsx      |  62 ++--
 .../client/behaviors/plugins-config-slot.spec.ts    |  13 +-
 .../client/settings/config-field-specs.spec.ts      | 175 +++++++++--
 .../client/settings/plugin-config-page.spec.tsx     | 320 ++++++++++++++++++++-
 .../client/settings/settings-field-row.spec.tsx     | 192 ++++++++++---
 9 files changed, 871 insertions(+), 114 deletions(-)
```

实现位摘要：

- `config-field-specs.ts`：`labelKey` / `hintKey` / `options[].labelKey` / `path`；`fieldPathOf`（路径唯一取值面）；`fieldPaths` → 全段路径数组（按全段去重）。
- `plugin-config-page.tsx`：`ConfigCardState.writable`；新增并导出 `projectConfigScope`（`readValue` / `flattenLayer` / `flattenPresence` 三个内部件）；两分支各填 `writable`。
- `settings-field-row.tsx`：必填 prop `t`；`configFieldText` 取标签 / 说明 / 下拉项 / 原因；`labels` 收窄到控件文案（删 `reasons` / `disabledFallback`）。
- `plugin-config-page-text.ts`：`configFieldText`（缺键 → 空串）。
- `plugins-config-slot.ts`：注册期把真 scope 包成投影 scope，模型与整页面共用它。

## 5. 边界核对

- 只动 `packages/dsh-plugin-shared/**`：✅（未碰三个消费包、`docs/**`、`scripts/**`、`tasks.md`、`.kiro/**` 的既有内容；回执与日志是任务要求的新增文件）。
- 未创建提交：✅（无 `git add` / `git commit`）。
- 无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`、无 `.only`/`.skip`/`it.todo`：✅（`grep` 全包 RC=1 无命中）。
- 未改宿主侧 `~/Workspaces/deepseek-harness`：✅（只读查阅 `form-model.ts` / `form-model.d.ts`）。
- 未跑根级 `pnpm test` / `check:all`：✅（只跑 `-C packages/dsh-plugin-shared`、`-r typecheck`、包级 oxlint/oxfmt）。
- 未留桩 / 占位：✅（投影、取词、只读位都是真实实现，且由渲染 / 写入用例守护）。

## 6. CONCERNS

1. **`pnpm -r typecheck` 被 `dsh-session-notification` 拦下（消费包调用点，边界外）**
   - 位置：`packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx:82`，2.8 落地的 `CONFIG_FIELDS` 里写的是 `label: KEY.volume`。
   - 报错：`TS2353 'label' does not exist in type 'ConfigFieldBase & { kind: "number"; … }'`。
   - 改法只有一处、一个词：`label: KEY.volume` → `labelKey: KEY.volume`（该文件头注也已自称「`label` 存字典键」，语义本就对齐）。属 2.9/2.10 或控制器的落点，本任务不动它。
   - 我开工时任务的背景描述是「三个消费包的 `FIELDS` 都还是 `[]`」，实际 2.8 已落地非空表——这处偏差请控制器按「谁承接 session-notification 的字段键化」补派。
2. **回退分支的 `writable` 取真（判断项，非实现缺陷）**
   - `ConfigCardState.writable` 的唯一定义源是宿主 `SettingsFormShell.writable`，但 `DefaultValuesPage` 分支没有 shell（命名空间不可用，或注册期就没有 `configForms`），且该分支不含保存行、草稿只在页内生效。
   - 若此处取假，卡按「不可写」禁用编辑类控件，页面会变成设计明令禁止的整页只读（design「配置命名空间解析」：`非启用字段保持可编辑 不抛错`；需求 3.4）。故取真，并在代码里写明这是「卡可以改草稿」而非「宿主接受写入」。
   - 已补用例「回退分支没有写入通道但字段仍须可编辑：状态位取真」，把这个判断摆到明面上。
3. **投影层对 `overridden` 的处理**
   - `overridden` 的判据是宿主模型的 `Object.hasOwn(user, field)`，因此投影的 `user` 层不是「原样透传」而是**按登记字段重建存在表**（`flattenPresence`，浅项取 `[field]`、深项取全段）：只收登记字段，未登记的键不进——否则「父对象存在、叶值不存在」会被误读成「本字段已覆盖」，进而让复位后的保存多发一条无意义的 `unset`。
   - `value` / `base` 另走 `flattenLayer`：保留原层其余键（卡可能整块读命名空间段），再按深路径覆盖同名首段键。也就是说：**深路径字段按 `field`（首段）登记后，`state.value[field]` 是该深路径的叶值**，不再是首段那个父对象——这是「摊成模型可读的字段面」的直接后果，2.9 的卡按字段读叶值即可。
   - 用例：投影组前两条（三处都摊 / 叶值缺失时缺席）。
4. **`fieldPaths` 的形状变了（`readonly string[]` → `readonly (readonly string[])[]`）**
   - 原因：深路径必须是全段才不丢信息；返回 `['completed.enabled']` 这类拼接串会与宿主的 `path` 数组形态脱节。
   - 影响面：本包导出面（`config-field-specs.ts`）与两条既有用例；`src/client/index.ts` 未导出它，消费包零调用点（`grep` 确认）。design.md 的接口片段仍写 `readonly string[]`（`.kiro/**` 不在本任务可改范围）——请规则面/设计面后续就地改这一行。
5. **`SettingsFieldRow` 的 `labels.reasons` / `disabledFallback` 被删除（1.4 已评审接口的收窄）**
   - 理由：`t` 已经进到字段行，`disabledReasonKey` 与 `labelKey` / `hintKey` 同形，再保留一张「键 → 文案」表就是同一事实两处真相（本仓「就地改写」口径）。
   - 行为差异：原因键缺表时不再有「调用方兜底一句」，改为回退 `hintKey`、再为空串（不把键名上屏）。
   - 用例：不可用态三条（命中 / 缺表 / 回退 hint）。
6. **`SettingsFieldRow.t` 是必填 prop**：三个消费包当前无调用点（`grep` 确认），故不产生越界改动；2.2 / 2.9 写卡时从 `ConfigCardProps.t` 直接透传即可。若后续希望「忘记传就退回键名」，那等于把键名当文案，本实现刻意不做。
7. **草稿文本的可见性仍是 1.2 契约的既有缺口（非本任务引入、也未在本任务扩面）**
   - `ConfigCardState` 只有页级 `dirty` / `invalid`，没有逐字段草稿文本与非法位；`SettingsFieldRow` 渲染的是调用方给的 `value`（已保存取值）。2.8 的卡已按「卡自持草稿文本」实现（`notifications-section.tsx` 的 `volumeDraft`），2.2 / 2.9 需照此办。
   - 我在本任务的整页用例里因此只断言「草稿进了模型（`model.field('a').text` / `shell().dirty`）、保存才落盘」，不对「控件回显草稿」设防——那需要 1.2 的契约补一个逐字段状态面，超出 1.6 边界，留作后续任务裁定。
8. **文档面（`.kiro/**`、`docs/**`）未同步**：design.md 的 `ConfigFieldSpec` 片段、`fieldPaths` 签名、`ConfigCardState` 片段仍是旧形状（`label` / `hint` / `options[].label`），本任务受边界限制未改；请设计面在同一 spec 内后续就地更新，避免 spec 与实现漂移。

## 7. 整改（评审后）

评审判定 `REJECTED`（1 阻断 + 3 承接 + 1 建议，见 `task-back/review-1.6.md`）。本节就地改写对应实现与用例；§1 的表格保持原文，被替换的口径以本节为准。

### 7.1 阻断 1 · `placeholder` 仍是成品文案位（已改）

- 实现：`config-field-specs.ts` 的 `text` 分支 `placeholder?: string` → `placeholderKey?: string`（随族写明「取词键，不携带成品占位文案」）；`settings-field-row.tsx` 把占位并入既有取词通道：

```ts
// 占位文案同样只携带取词键：缺键（或键在字典里查不到）时不带占位，不把键名当占位文案。
const placeholder = spec.kind === 'text' ? configFieldText(t, spec.placeholderKey) : ''
...
...(placeholder === '' ? {} : { placeholder }),
```

- 择一理由（按键化，不删除）：`placeholder` 与 `labelKey` / `hintKey` / `options[].labelKey` 同属「字段规格的文字面」这一族，族内规则统一为「只携带取词键」（需求 11.1）；删掉它会让 text 成为族里唯一没有占位位、又随时需要重开共享规格的形态。另附取证：`dsh-cost-panel` 的实例名卡片正把**动态通道名**塞进 `placeholder`（见 §7.4）——那是数据不是文案，键表达不了，处置留给消费包，不影响本族规则。
- 用例（2 条，均在 RED 阶段先红、GREEN 阶段转绿）：
  - 类型面 `config-field-specs.spec.ts`「占位文案同样按取词键携带：`placeholder` 不是规格的键（类型面锁住）」：`expectTypeOf` 锁 `placeholderKey?: string`，并用 `@ts-expect-error` 锁旧 `placeholder`——写上去 `tsc` 必报（RED 期该行报的是 `TS2578 Unused '@ts-expect-error' directive`，即旧位仍在）。
  - 渲染面 `settings-field-row.spec.tsx`「占位文案经 `t` 取词：换词典后控件占位随之更新，规格里没有成品文案」「占位键缺表或没登记时不带任何占位文案（不把键名当占位）」。

### 7.2 顺带 2 · 用例名与夹具不符（随 7.3 消失，判别力改挂存活缝）

原用例「不同深路径即使首段相同也各留一条」属 `fieldPaths` 去重组，随 7.3 一并删除，名实不符处不复存在。它想表达的判别力（首段相同、`field` 不同的两条深路径不得被并成一条）改在仍有生产消费方的 `fieldPathOf` 上覆盖：`config-field-specs.spec.ts`「首段相同、`field` 不同的两条深路径各出自己的全段（不被并成一条）」，夹具 `completedEnabled → ['completed','enabled']` 与 `completedNotify → ['completed','notify']`（首段同为 `completed`）。

### 7.3 顺带 3 · `fieldPaths` 无生产消费点（已删除）

- 取证：删前 `grep -rn "fieldPaths" packages --include=*.ts --include=*.tsx` 只命中定义、模块 doc 与其自身用例；零生产调用点。宿主 `SettingsFormModel.plan()` 自己按草稿算编辑路径——`fieldPaths` 是第二套真相，且与宿主可漂移。
- 处置：删 `fieldPaths` 与其 5 条用例（`fieldPaths · 保存只写可编辑路径` 4 条 + `保存入参 · fieldPaths 去重` 1 条）；模块 doc 与 `fieldPathOf` doc 就地改口径（保存路径全集归宿主 `plan()`，本模块只提供单条规格的路径取值面）。`fieldPathOf` 保留：`projectConfigScope` 是它的生产消费方，投影层靠它出全段路径。
- 边界：只动 `packages/dsh-plugin-shared/**`（零引用，无消费包牵连）。
- 待设计面同步（`.kiro/**` 不在本边界）：`design.md:438` 的 `fieldPaths(specs): readonly string[]` 一行与 `:500` 的单元清单需删。

### 7.4 CONCERNS（本轮新发现，需 2.x 主人或控制器拍板）

`packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx:278`（该文件正由 2.x 实现代理改）：

```ts
const nameSpec = { ...scopedFieldSpec(INSTANCE_NAME_FIELD, instance.id), placeholder: providerName }
```

`providerName` 是动态通道名（`channelLabel(instance.sourceProviderId, peers)`），不是字典文案，任何取词键都表达不了。整改后该属性被忽略，且**不报类型错**（变量赋值不走 excess property 检查），实例名输入框的占位会静默消失；`grep -rn placeholder packages/dsh-cost-panel/tests` 也没有守着它的断言，不会有红灯提醒。三条出路：① 去掉该占位（说明位已写「空名回落通道名」，卡头也显示通道名）；② 若确需动态占位，共享规格另开「数据位」通道，与取词键区分，不得塞回 `placeholderKey`；③ 换成静态字典键（如「未命名」）。我未碰消费包。

### 7.5 本轮读数

| 步骤 | 命令 | 读数 |
| --- | --- | --- |
| RED（只改测试，实现未动） | `pnpm -C packages/dsh-plugin-shared test` | **1 failed / 301 passed (302)**，`RC=1`（`logs/impl-1.6b-red.log`） |
| RED（类型面） | `pnpm -C packages/dsh-plugin-shared typecheck` | 5 条错：`TS2345` / `TS2339`（`placeholderKey` 不存在）+ **`TS2578 Unused '@ts-expect-error'`**（旧 `placeholder` 仍被接受）+ 两处消费用例写 `placeholderKey` 被拒 |
| GREEN | `pnpm -C packages/dsh-plugin-shared test` | **22 files / 302 tests 全绿**，`RC=0`（`logs/impl-1.6b-green.log`） |
| GREEN | `pnpm -C packages/dsh-plugin-shared typecheck` | `RC=0` |
| 全仓类型 | `pnpm -r --no-bail typecheck` | **7/9 包通过**；`dsh-open-design-mcp`、`dsh-cost-panel` 失败，错误全是 2.x 迁移中间态（`registerConfigPage` 未导出、卡 props 仍是 `state`、select 的 `defaultValue: number`），与 1.6 无关——失败清单里没有一条 `placeholder` / `fieldPaths` / shared 报错。复跑一次读数一致 |
| 静态面 | `pnpm exec oxlint --deny-warnings packages/dsh-plugin-shared`；`pnpm exec oxfmt` | 0 警告 0 错；已格式化（无再格式化差异） |

计数变化：**303 → 302**（删 5 条 `fieldPaths` 用例，加 4 条：占位类型锁 1、占位渲染 2、首段相同深路径 1）。未跑根级 test / `check:all`。

## 8. Status Report

```
STATUS: READY_FOR_REVIEW
TASK: 1.6 共享面补口：标签取词键、深路径字段与只读态（评审后整改）
ROUND: 整改轮（对应 review-1.6.md 的 1 阻断 + 顺带 2 条）
BLOCKING_FIXED: placeholder?: string → placeholderKey?: string；渲染走 configFieldText(t, …)，缺键不上屏键名；类型面 @ts-expect-error + 渲染面共 2 条用例锁住
ALSO_DONE:
  - fieldPaths 及其 5 条用例删除（零生产消费点，宿主 plan() 是唯一真相；design.md:438/500 待设计面同步）
  - 「首段相同」判别力改挂 fieldPathOf 并换成真夹具（completedEnabled / completedNotify）
NEW_CONCERN: dsh-cost-panel config-provider-card.tsx:278 把动态通道名塞进 placeholder——整改后被静默忽略且不报类型错，出路见回执 §7.4（未碰消费包）
TESTS_RUN:
  - RED  pnpm -C packages/dsh-plugin-shared test → 1 failed / 301 passed (302), RC=1
  - GREEN pnpm -C packages/dsh-plugin-shared test → 22 files / 302 tests 全绿, RC=0
  - pnpm -C packages/dsh-plugin-shared typecheck → RC=0
  - pnpm -r --no-bail typecheck → 7/9（open-design-mcp / cost-panel 为 2.x 迁移中间态，与 1.6 无关）
  - pnpm exec oxlint --deny-warnings packages/dsh-plugin-shared → 0/0
  - pnpm exec oxfmt → 已格式化
FILES_CHANGED:
  - packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts
  - packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx
  - packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts
  - packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx
EVIDENCE:
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-1.6b-red.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-1.6b-green.log
  - .kiro/specs/20261203-config-migration-foundation/task-back/review-1.6.md
```
