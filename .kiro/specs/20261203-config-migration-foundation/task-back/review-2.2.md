---
STATUS: DONE
VERDICT: REJECTED
TASK: 2.2 成本面板配置项字段行化与样式收口
RC: 0
EVIDENCE: task-back/review-2.2.md（本文件）；命令读数见 logs/impl-2.2-green.log、logs/impl-2.2-red.log、logs/impl-2.2-red-p3.log
---

## 机械读数

| 检查 | 命令 / 方法 | 读数 |
| --- | --- | --- |
| 回归 | `pnpm -C packages/dsh-cost-panel test` | `RC=0`，78 files / 1972 tests 全绿（与基线一致；变异复原后复跑仍为同一读数） |
| 类型 | `pnpm -C packages/dsh-cost-panel typecheck` | `RC=0` |
| `.only` / `.skip(` / `it.todo(` | `grep -rn` 于 `src` + `tests` | 零命中（`RC=1`） |
| `TBD/TODO/FIXME/HACK/XXX` | 同上 | 零命中（`RC=1`） |
| 密钥形态 | `sk-[A-Za-z0-9]{16,}` 等 | 5 处命中全部落在**本任务未改**的 `tests/behaviors/credentials*.spec.ts` 既有夹具，非新增 |
| 边界 | `git diff --stat -- packages/dsh-cost-panel` | 14 改 + 1 新增（`settings/config-fields.ts`），全在 `packages/dsh-cost-panel/**` |
| 边界外改动 | `git status` / `git diff -- .kiro` | 工作树另有 `dsh-open-design-mcp/**`、`dsh-plugin-shared/**`、`.kiro/…/{design,tasks}.md` 未提交改动，内容分别属 2.5/2.6、1.6 与控制器，不归本任务 |
| RED 证据 | 回执 §2 + `logs/impl-2.2-red.log` 末行 | `3 failed / 56 failed (1972)`，与回执一致；RED 成立 |
| 静态锁 | `grep -rn "heaven.plugins.settings.item" packages/dsh-cost-panel/src` | 零命中 |

## 判据 → 实现位 → 用例

| 判据（任务 / 需求） | 实现位 | 用例 | 判 |
| --- | --- | --- | --- |
| 刷新频率下拉改用字段行（2.3、8.1、8.2） | `cost-panel-settings-card.tsx:296-308`（`SettingsFieldRow` + `REFRESH_SELECT_FIELD`） | `settings.spec.tsx:541` R1、`:1330` P1 | ✅ 静态（成行 / 下拉 / 复位同排）；❌ 行为（见 C-1） |
| 阈值数字改用字段行（8.1、8.2） | `config-provider-card.tsx:381-406`（`DraftFieldRow` → `SettingsFieldRow`，`thresholdFieldOf` min/max 0–100） | `config-provider-card.spec.tsx:327` C12、`:254` C8 | ✅ |
| 限制模式段控改下拉（8.2） | `config-fields.ts:81-88`（`select`，两项 = `LIMIT_MODES`）+ 卡 `:362-379` | C8、`:381-400` L1–L5 | ✅ |
| 实例名单行改字段行（8.6） | `config-fields.ts:66-72` + 卡 `:340-360` | C5–C7、`settings.spec.tsx:996` S1–S3 | ✅ |
| 文字面只带取词键（11.1） | `config-fields.ts` 全表仅 `labelKey`/`hintKey`/`options[].labelKey`；无 `label`/`hint`/`placeholder`；两个 TSX 与规格模块中文串面 = 0 | `settings.spec.tsx:1369` P3 | ✅（P3 变异转红） |
| 四项各带一枚恢复默认（4.1、4.2） | 共享 `SettingsFieldRow` + `SettingsResetButton`（`data-settings-reset` 由真组件发出） | P1（6 行 / 6 枚）、C8（5 行 / 5 枚）、`:362` C12b（默认禁用） | ✅ 计数与默认禁用；⚠️ 标签侧计数锚在测试替身自造属性（S-4） |
| 偏离态可点、点后只改草稿（4.3、4.4） | 刷新频率：`isAtDefault` 判**已保存**值；实例字段：`DraftFieldRow` 本地草稿 | 已保存偏离态：实测可点、点后不发写、保存发 `unset`（本轮探针）；**草稿偏离态**：探针 `expected true to be false` | ❌ C-1（刷新频率）／✅ 实例字段 |
| 分组标题只在所辖字段 >5 时出现（8.4） | 卡 `:79-82` `instanceFieldCountOf` + `:331` `> 5` | `settings.spec.tsx:1354` P2（5 → 无；7 → 有） | ✅（非「恒不出现」假绿；变异转红） |
| 样式收口：无字段类 / 徽章类 / 按钮自绘类 | `cost-panel-settings-card.module.css` 顶层类 65 → 19，无 `.input`/`.badge`/`.button`/`.seg*` | `settings.spec.tsx:1401` P4（21 名黑名单 + 原生控件选择器） | ⚠️ 只覆盖 CSS 面（I-1） |
| 页面无覆盖徽章（5.1） | 共享字段行 `overridden: false` 恒假 | P1、C8、`settings.spec.tsx:1822` E1/E2 | ✅（代码面成立；判据锚在替身属性，S-4） |
| 先攒草稿、点保存才写（6.1） | 刷新频率：宿主模型草稿；实例字段：即时写 | W1（`mutate` 恰为 1 次 `{op:'set',path:['refreshMs'],value:900000}`） | ⚠️ 实例字段构成偏差（I-2） |
| 凭据遮蔽（12.1） | 本卡无凭据字段（实例卡无凭据面） | E1/E2、C14/C15 | 不适用（无违反） |
| 旧注册面回归 | 删除 G1c 静态扫描 | `settings.spec.tsx:1211` G1（`injectCalls` 恰为 `['plugins.bundle.config']`、meta 逐项、无 `order`）+ `:1253` G2b | ✅ 理由已在回执 §6.5 给出，风险仍被正向断言兜住 |

## 变异自证（全部在 `packages/dsh-cost-panel` 内，`cp → 改 → 跑 → cp 回`）

| # | 变异 | 期望 | 实测 | 复原 |
| --- | --- | --- | --- | --- |
| M1 | 刷新频率改回自绘 `<label>`+`<select>` | 字段行判据红 | ❌ 红：R1、P1（`2 failed / 48 passed`） | md5 `c31c659a…` 一致 |
| M2 | 分组标题门槛改为恒假 | 标题判据红 | ❌ 红：P2（`1 failed / 49 passed`） | 同上 |
| M3 | 把退场类名写回 JSX（`css.input` / `css.button`） | 样式判据红 | ✅ **全绿**（`2 files / 79 passed`）→ 判据无量 | 同上 |
| M4 | 阈值规格 `defaultValue + 1`（等价于复位启用态写反） | 复位态判据红 | ❌ 红：C12b（`1 failed / 28 passed`） | `a6b0f854…` 一致 |
| M5 | 规格里塞成品文案（`label: '实例名'`） | 取词键判据红 | ❌ 红：P3（`1 failed / 49 passed`） | 同上 |
| M6 | 退场类名写回 CSS（`.input` / `.button`） | 样式判据红 | ❌ 红：P4（`1 failed / 49 passed`） | `c46c752c…` 一致（与回执同值） |

复原后复跑 `test` → `RC=0`、78/1972 全绿；`typecheck` → `RC=0`；`git diff --stat` 与开工时逐字相同（14 改 + 1 新增）。

## 两处自报取舍的判断

**① `refreshMs` 用 number 登记 + select 呈现 —— 结论：存储与默认值判定没有错位，但它不是 C-1 的解药。**
- 存储形态一致：`CONFIG_FIELDS` 按 `number` 登记，W1 实测写回 `{ op:'set', path:['refreshMs'], value: 900000 }`（数字），与 schema `z.number()` 相符；没有出现字符串落盘。
- `isAtDefault` 本身不判错：呈现规格的 `defaultValue = String(CONFIG_DEFAULTS.refreshMs)`、行拿到的也是字符串，两侧同形；模型侧用 number 规格比较，`dirty`/`overridden` 亦自洽。
- 真正的问题不在「number vs select」，而在「行拿的是**已保存**值」：`state.value` 恒等于宿主快照的已保存段（`plugin-config-page.tsx:278-286`），草稿只活在模型内且不经卡的 props 面暴露，故下拉无法回显。**结论：① 不构成形态不一致的缺陷，但也不能用来解释 C-1；C-1 的修法是卡自持草稿。**

**② 实例字段沿用即时写（回执称 4.4 只对命名空间字段成立）—— 结论：对照 6.1 原文构成偏差（Important，非 2.2 可独立修复）。**
- 4.4 原文是「当用户点击该按钮时，只有该字段的草稿值回到默认值，在点击「保存」之前不应当写盘」；6.1 原文是「配置页的改动应当先进入草稿，只有用户点击「保存」之后才写入配置」。实例名 / 限制模式 / 阈值都是**配置页上的配置项**（落在 `Config.configProviders` 这同一个配置命名空间键里），改动当场经 `api.updateInstance` / `POST …/limit-mode` 落盘，**构成 6.1 的偏差**；`design.md:65` 也把「即时写模型」列为本轮要回收的技术债，说明这不是有意保留。
- 归因：任务 2.2 的需求清单只含 4.1（不含 4.4/6.1），tasks.md 里 6.1 由 1.2、1.6 承接（且都是命名空间字段面），**全 spec 无人承接实例字段的草稿+保存**——属规格面含糊，按 `kiro-review` 的「停止/上报」处理，不单算 2.2 的边界违约。
- 结构性障碍为真：宿主 `SettingsFormModel` 只按单段路径寻址，而 `configProviders` 是数组，索引路径被宿主 `validatePaths` 直接拒绝（`src/behaviors/config-write.ts` 头注释）。故修法必然跨共享/宿主面。

## 必修项

### 阻断（本轮必须整改）

**C-1（Critical）刷新频率下拉不持有草稿：选值不回显，草稿偏离时「恢复默认」仍禁用。**
- 证据（本轮探针，挂在 `settings.spec.tsx` W1 上，读后即复原）：
  - 选 15m 后 `select.value` 实测 `'300000'`（`expected '300000' to be '900000'`）——控件弹回已保存档；
  - 同一时刻 `[data-settings-reset].disabled === true`（`expected true to be false`）——草稿已偏离默认但按钮仍禁用；
  - 对照：已保存值本就偏离（`user: { refreshMs: 900000 }`）时，下拉正确显示 `'900000'`、复位可点、点击不发写、保存发 `{ op:'unset', path:['refreshMs'] }`（全绿）。
- 违背：需求 4.3（偏离态可点）、4.4（复位只改草稿）、6.1（草稿是页面上可操作的中间态）、8.2（下拉须承载所选档）。用户选择后界面立刻回到原档，点「保存」却写入一个界面从未显示过的值。
- 定位：`cost-panel-settings-card.tsx:94-95, 296-308`（`value={String(refreshMs)}` 取自 `state.value`）。
- REMEDIATION：给刷新频率行加**卡内本地草稿**，与同包 `config-provider-card.tsx:117-189` 的 `DraftFieldRow`、2.8 的 `volumeDraft` 同形：`value={draft ?? String(refreshMs)}`；`onEdit` 同时 `setDraft(next)` 与 `actions.edit('refreshMs', next)`；`onReset` 清 draft 后调 `actions.reset('refreshMs')`；保存成功后（或 `state.value` 变化）清 draft。并补四条断言（可落在 `settings.spec.tsx` W1 旁）：改档后 `select.value` = 新档；此时复位按钮 `disabled === false`；点复位后 `select.value` 回默认且 `mutateCalls` 仍为 0；点保存后写入数字 900000。

**I-1（Important）样式收口只完成 CSS 面：`number-field-row.tsx` 仍带 4 个已删除的字段类，且 P4 对 JSX 面无量。**
- 事实：`number-field-row.tsx:74,79,93` 仍用 `css.controlCluster` / `css.input` / `css.numberInput` / `css.invalid`，这 4 个类已从 `cost-panel-settings-card.module.css` 删除（现 19 个顶层类里没有它们）→ 悬空引用；该模块共用同一份 CSS，`tsc` 因 `contracts/css-modules.d.ts` 的 `Record<string, string>` 垫片看不见。
- 判据无量：P4 只 `readFileSync` CSS 源；M3（把 `css.input`/`css.button` 写回 JSX）**全绿**，M6（写回 CSS）才转红。
- 加重项：`NumberFieldRow` 已是死代码——`packages/dsh-cost-panel` 内除自身外零调用点，仅 `settings.spec.tsx:678-760` 的 K1–K3 在渲染它；它同时是「自带字段容器 + 自绘控件」的遗留形态（需求 2.3 明令不得再有一套）。
- REMEDIATION：删 `NumberFieldRow` 与 K1–K3（`prune-tests` 口径：不守护任何行为的用例），或把它迁成 `SettingsFieldRow` 的一层薄封装；把 P4 扩成**双面一致性**：解析 `cost-panel-settings-card.module.css` 的类名集合，与 `cost-panel-settings-card.tsx` / `config-provider-card.tsx` / `number-field-row.tsx` 中 `css.<name>` 引用集合双向比对，差集非空即红。

### 承接（不在 2.2 边界内，交控制器裁定）

| # | 事项 | 落点 |
| --- | --- | --- |
| I-2 | 实例字段即时写 vs 需求 6.1（见上文判断 ②） | 三选一由控制器裁：① 在 `docs/todo/20261203-配置页迁移差异.md` 登记为待裁定（4.5 已留位）并在 tasks.md 增一条承接任务；② 若坚持 6.1，须共享/宿主面支持数组项草稿（跨边界）；③ 在 requirements 注记「6.1 仅命名空间字段」——不建议（design.md:65 已把即时写列为待回收债） |
| S-1 | `instanceFieldCountOf` 硬编码 `3 + 2`，与渲染侧 `PROVIDER_WINDOWS[kind]` 不同源：`command-code` / `open-design` 只有 rolling+weekly 两窗口，实渲染 4 行而计数 5。当前不产生错误标题（5 未过门槛），门槛一改即漂移 | 改为 `PROVIDER_WINDOWS[kind].length + 2`（与卡面过滤同源） |
| S-2 | 刷新频率存在两份规格：`CONFIG_FIELDS` 收 30s–1h 区间、`REFRESH_SELECT_FIELD` 只有 6 档。历史配置里非枚举的合法值（schema 容许任意整数）会渲成空白下拉 | 共享补「数值下拉」变体，或把 schema 收成枚举 |
| S-3 | P4 的 21 名黑名单只是旧 65 个顶层类的抽样（`windowEditor` / `thr` / `instanceName` / `presetRow` 等不在列），回填未覆盖类名仍绿 | 改为「白名单式」：只允许现存的 19 个布局类 |
| S-4 | `data-settings-field-label` / `data-host-field-badge` 是测试替身自造属性，宿主真 `SettingsValueField`（`ui-primitives/src/settings-form/fields.tsx`）不发出它们。故「标签数 = 复位按钮数」的标签侧（6 个中 5 个来自替身）与「无覆盖徽章」判据对真机不可证；需求 5.1 / 4.1 在真机面靠 `overridden: false` 与「每行一个宿主 label」的结构成立 | 改用真组件可观察面（如 `label[for]` 计数、`Tag` 文本查询），或断言 `overridden` 恒假 |
| F-1 | 回执 §4 的「51 行 / 461 行」是 diffstat 的增删行数，不是文件行数：实际 650 → 240 行、顶层类 65 → 19 | 回执改正读数口径 |
| F-2 | 回执 §2 的 md5 四选三里与交付文件不符（现 `c31c659a` / `906155b7` / `a6b0f854`，回执写 `818c4024` / `b1a9b144` / `07ec2de6`；`module.css` 的 `c46c752c` 一致），复核心跳不可复核 | 回执只写可复核读数，或改记「复原后 = 交付文件 md5」 |
| F-3 | G1c 删除（2.1 承接项 4）：理由已在回执 §6.5 给出，旧注册面回归由 `settings.spec.tsx:1211` G1（精确 `injectCalls` + slot meta + 无 `order`）与 `:1253` G2b 行为面兜住 → 可接受 | 无需动 |

## 一句话总结

四项确已落到共享字段行与宿主 model、字典键与分组标题门槛经变异自证在有判别力，但刷新频率下拉不持有草稿（选值不回显、草稿偏离时「恢复默认」仍禁用）使该配置项在页面上不可操作，且样式收口的 JSX 面残留 4 个已删类名而 P4 对其无量——故驳回。
