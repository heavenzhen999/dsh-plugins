# 任务 5.1 评审 · 全量套件与覆盖矩阵

- 评审对象：`.kiro/specs/20261203-config-migration-foundation/task-back/validate-full.md`（192 行，mtime `2026-12-03 22:18:05`）+ `task-back/logs/validate-full.log`（685 行，`logs/` 被 `.git/info/exclude:11` 排除）
- 任务文本：`tasks.md:260-267`（5.1「全量套件与覆盖矩阵」）
- 评审快照：`2026-12-03 22:29:23 +0800`，HEAD = `ed7cdb81`，`git status --porcelain` 见 §0
- 结论：**FAIL**

---

## 0 评审快照与工作树状态（先读）

回执写于 `22:18:05`。评审开始时的 `git status --porcelain` 只有 `?? task-back/validate-full.md`；`22:19:25` 与 `22:19:42` 工作树出现三处与回执 §7 相反的改动：

| 文件 | mtime | 改动内容（`git diff` 实读） |
| --- | --- | --- |
| `ui-design.md` | 22:19:25 | `:31` 组件映射由「项目字段类一套（`cfg-*`）／宿主 `.badge`/`.dot`／`.notice`」改为「共享字段行 `SettingsFieldRow` + 宿主 `Tag`/`StateDot` + 字段行说明位」 |
| `design.md` | 22:19:25 | `:180` 由「登记三项差异」改为「首批十一项 + 逐屏两项 + 待裁定项」 |
| `docs/todo/20261203-配置页迁移差异.md` | 22:19:42 | D-13 行末追加「**已收口（2026-12-03，5.1）**：…同批把 `design.md:183` 改为…」 |

`git show ed7cdb81:...ui-design.md | sed -n '31p'` 与 `git show ed7cdb81:...design.md` 显示 HEAD 版本仍是旧文——即**回执写的当时它是准确的**，但评审时它已与工作树相反（见 F2）。本评审的全部结论按 `22:29:23` 的快照判，不把这三处改动算作回执的有效交付。

---

## 1 逐项核对：可观察完成 5 条

| # | 可观察完成项（`tasks.md:266`） | 核对 | 结果 |
| --- | --- | --- | --- |
| 1 | `task-back/validate-full.md` 存在 | 文件存在，192 行，首段带任务号/边界/证据路径 | **成立** |
| 2 | 结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一 | `:6` 写 `MANUAL_VERIFY_REQUIRED`，三选一合规 | **成立** |
| 3 | 点名全部未满足需求 ID | `:7` 与 `:70` 点名 **6.1、7.3、7.5、8.5、10.5**（5 条 AC / 4 组需求）。逐条读 `requirements.md` 13 组 AC 复核：没有漏点的第六处。9.8 的「打开页面首拉」只有实现、无用例（`grep -rn refreshStatus packages/dsh-open-design-mcp/tests` 只命中 `card-model.spec.ts` 的 store 单测），但该 AC 要求的行为在实现里在位，不构成未满足，记为证据缺口（F4） | **成立**（清单完整；但 10.5 的「承接面」判定错，见 F1） |
| 4 | 5 屏逐屏有结论、0 屏空缺 | `:121-129` 表 5 行（SC-02/03/07/13/14），每行三列齐备且各有结论；`tasks.md` 的 `_UI:` 行号抽查全中：`:58`(SC-02/03/07)、`:80`(07)、`:91`(07)、`:102`(14)、`:112`(13)、`:122`(02)、`:135`(02)、`:143`(02)、`:154`(03)、`:163`(03)、`:246`(02/03/07)、`:257`(02/03/07/13/14)。第三列不是「全部改动文件」而是代表文件（F5），但三列在册 | **成立** |
| 5 | 存在未覆盖屏时结论只能是 `MANUAL_VERIFY_REQUIRED` | 本轮未覆盖屏 = 0，硬规则（`ui-design-gate.md` §八「收尾三处对齐｜不通过 → 标 `MANUAL_VERIFY_REQUIRED`」）未触发。回执 `:167-171` 明确写「规则未触发」并另给三条理由，没有偷换（0 屏空缺 ≠ 可 GO） | **判断成立** |

证据文件格式（任务 5.1 第一条要求）：

- 首行 `RC=0 · FAILURES: 无（0 个测试文件失败 / 0 条用例失败） · … · TESTS=5695 passed · START=… · END=…` —— **有 `RC` 与失败清单**，成立；
- 末行 `EXIT_CODE=0` —— **是退出码**，成立；
- 685 行、9 个包的 `Test Files N passed` / `Tests N passed` 两行读数在日志内可逐包复核（见 §3）。

---

## 2 抽查记录

### 2.1 矩阵抽查（实现位 / 测试位，24 组）

| 回执位置 | 声称（文件:行 / 用例） | 实读 | 结果 |
| --- | --- | --- | --- |
| `:56` | `plugins-config-slot.ts:81` 注册入口、`:98-106` 注入 | `:81` 函数定义、`:90` `configForms?.get`、`:98` `slots.inject`、`:101` 槽名 | ✅ 行号准 |
| `:56` | `slot-names.ts:21` 槽名常量 | `:21` `PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config'` | ✅ |
| `:56` | 三包注册点 `cost-panel/register.ts:79`、`open-design/register.ts:48`、`session-notification/index.ts:286` | 三处均为 `registerBundleConfigPage(ctx, {` | ✅ |
| `:56` | `plugins-config-slot.spec.ts:109/130/167` | 三个用例名与声称逐字相符（槽 key / 重复注册 / 两包不串台） | ✅ |
| `:57` | `plugin-config-page.tsx:284`（view 分支）、`:298-330`（props 派生） | `:284` 是 `view === 'summary'` 分支、`:287` 默认值回退、`:320` 宿主 `SettingsForm` | ✅ |
| `:57` | `plugin-config-page.spec.tsx:296`（宿主 key 不外泄）、`:254`（摘要一行）、`:436`（注册入口落地） | 三个用例均在 | ✅ |
| `:58` | `plugin-config-page.spec.tsx:347/370/382` | 用例名：快照不可用不早退 / 无 configForms 成页 / 不整页只读 | ✅ |
| `:59` | `settings-field-row.tsx:499-506`、`settings-reset-button.tsx:44` | `:499` 行根、`:506` `disabled` 由 `isDraftAtDefault` 算；**`settings-reset-button.tsx` 只有 42 行，`:44` 不存在**，正确位是 `:39`（宿主 `Button` 的 `variant/size/RESET_MARK`）或 `:36`（组件定义） | ✗ 行号漂移（F3-1） |
| `:59` | `settings-reset-button.spec.tsx:61/70/80/86/95` | 五个用例名（文案原样 / 计数标记 / 默认禁用 / 偏离可点 / 禁用不回调）逐字相符 | ✅ |
| `:59` | `settings-field-row.spec.tsx:409`（只读不计）、`:428`（标签数=按钮数） | 相符 | ✅ |
| `:60` | `settings-field-row.tsx:465`（`overridden:false`）、`open-design settings-card.spec.tsx:341`、`cost-panel settings.spec.tsx:1414-1417` | `:465` 是 `overridden: false`；两个反向用例均在 | ✅ |
| `:62` | `fields.ts:41`（`ENABLED_FIELD`）、`:66`（`enabledFieldSpecFor`） | **`ENABLED_FIELD` 的声明在 `:39`**；`:41` 是 `field: 'enabled'`。`:66` 准 | ✗ 行号漂移（F3-2） |
| `:62` | `parameters-section.spec.tsx:328/345/356` | 三例正是「行关+启用真 / 行关+启用假 / 行开」 | ✅ |
| `:63` | `config-field-specs.ts:39`（形态集）、`:181`（`toHostFieldSpec`）、`settings-field-row.tsx:304-380/446/459` | 全部命中（`:39` 的联合类型为 7 个字面量，注释写明「不可用态是叠加态，不是第八种形态」，见 F6） | ✅（口径见 F6） |
| `:64` | `settings-card.spec.tsx:209/218/232/239/253/390/425/438/618/639/656` | 逐个打开，用例名与声称一一对应 | ✅ |
| `:64` | `status-tone.spec.ts:162/174/197` | 五名归四档 / 只归四档 / 每支有档 | ✅ |
| `:64` | `routes/test.ts:140-155`、`routes/index.spec.ts:432/459`、`draft-invalid-route.spec.ts:147` | `:144/:152` 两处 `draft-invalid` 在区间内；三个用例均在 | ✅ |
| `:65` | `instance-strip-card.tsx:288`、`:433-483`、`:445-452` | `:288` 正是 `if (stale.length > 0) return { dot:'idle', cells: stale, when }`；`:436` 起 `data-strip="quota"`；`:450-451` 宿主 `StateDot` | ✅ |
| `:65` | `runtime-surface.spec.tsx:122/159/185/272/281` | 命中区 / 三档原因 / 同档 / 无复位文案（条 + 弹层） | ✅ |
| `:66` | `copy-audit.spec.ts` cost `:611`（分母 94）、`:619`（94/94）、`:631`（11.2 两类+句号）、`:659`（11.3） | `:611`/`:619`/`:659` 准；**`:631` 是「扫描面口径」用例，「两类 + 句号」在 `:646`** | ✗ 用例名对错行（F3-3） |
| `:67` | `settings-field-row.spec.tsx:707/720/727/734/741/751/758/765/781/801` | 抽查 `:707` `apiKey` 只靠字段名、`:720` `tokenUsage` 出路、`:727` `fontSizeToken` 出路、`:741` 双读法、`:801` 机械判据组，均相符 | ✅ |
| `:68` | `open-design version.spec.ts:38/44`；cost/session 两包「未核到断言」 | `:38` 读包 README 第 3 行、`:44` 读 `docs/limits` 第 3 行；两包 `version.spec.ts` 内 `grep README\|limits` 零命中，回执结论对；**但回执说「全文 27 行」，实际两份都是 29 行** | ✅ 结论对；✗ 行数描述（F3-4） |
| `:110` | `design.md:134` 的 `settings-field-row.module.css`「新」 | `:134` 确有该行；`packages/dsh-plugin-shared/src/client/components/settings/*.css` 只有 `settings-card-shell.module.css`，D-13（模块缺失）成立 | ✅ |
| `:110` | `ui-design.md:31` 组件映射「仍写 `cfg-*` / `.badge` / `.dot` / `.notice`」 | HEAD 版本确实如此（`git show ed7cdb81` 实读）；工作树版本已于 `22:19:25` 改成实现口径 → 回执写的当时对、评审时已不成立（F2） | ⚠ 已过时 |

### 2.2 4 组「满足」与 4 组「未满足」的判定复核

被判「满足」的四组（1 / 2 / 4 / 5）：

- **需求 1**：注册面（`:81-111`）、三包注册点、槽名常量都在；`plugins-config-slot.spec.ts:109/130/167`、`cost-panel settings.spec.tsx:1163/1268`、`open-design register.spec.tsx:202/219` 都在且名称相符。1.3 的五包侧用例（figma / git-worktree / open-in-editor / prompt-hub / ui-plus）回执给了路径，本轮只抽 `figma-mcp/tests/client/components/settings/register.spec.ts` 存在性（在），未逐个打开。**判定站得住**（1.1 的渲染位置由宿主 `PluginManagerPage.tsx:819-823` 保证——宿主检出实读：`configured ? <section data-plugin-config>{renderSlot('plugins.bundle.config', { view: 'page' }, { entryKey: pkg.name })}</section> : null`，位置在描述之后、行列表之前）。
- **需求 2**：`PluginConfigPage:284-289` 视图分支 + `:320` 宿主表单；`register.spec.tsx:257` 用例名相符。**站得住**。
- **需求 4**：复位按钮 `:39`、用例 `:61/70/80/86/95`，`overridden:false` 与「标签数=按钮数」用例都在。**站得住**。
- **需求 5**：`:465` `overridden:false` + 三个反向用例。**站得住**。

被判「未满足」的四组（6 / 7 / 8 / 10）及其承接条目：

| AC | 承接条目 | 差异簿里是否存在 | 承接面是否真在 spec 外（本轮核） |
| --- | --- | --- | --- |
| 6.1 | **D-11** | 在（`差异簿:22`，字段齐全） | 是。实例项是 `configProviders` 数组元素，宿主 `validatePaths` 不认数组下标；且页面只允许一枚宿主保存键（6.2），卡内自建「草稿 + 保存」会撞 6.2。宿主/上游面 |
| 7.3 | **D-10** | 在（`:21`） | 是。宿主 `ui-plugin-manager/src/client/slot-contract.ts:26-31` 的 `PluginConfigViewProps` 只有 `view` + 可选 `form`；`PluginRowRef.enabled` 在 `:36`（`plugins.detail.*` 面）。实读宿主源码，前提成立 |
| 7.5 | **D-01** | 在（`:12`） | 是。`PluginManagerPage.tsx:817-823` 的 `configured` 门与 `:1817` `ledger.bundles.has(...)` 决定整节是否渲染；行关后条目消失属宿主生命周期 |
| 8.5 | **D-02 + D-05** | 都在（`:13`、`:16`） | 是。宿主 `ui-primitives/src/index.ts` 只导出 `SettingsForm` / `SettingsSecretField` / `SettingsValueField`（`:83-86`），`fields.module.css` 的类只有 `.field` / `.head` / `.label` / `.labelGroup` / `.input` / `.invalid` / `.hint` 这一套（`:3-148`），没有 switch / select / textarea 的字段类，类表也不导出 |
| 10.5 | **D-12** | 在（`:100`） | **否——本 spec 内可修（F1）** |

### 2.3 跨任务一致性契约抽查（抽 3 组）

- **C1 保存入参不含启用字段**：`design.md:454`「保存只写 `rawConfig`；启用字段走同一草稿模型，保存时只写编辑过的 `enabled`」；实现 `plugin-config-page.tsx:320-327`（`onSave → actions.save`）；用例 `open-design register.spec.tsx:272/292`。**三处同口径，成立**。
- **C5 凭据遮蔽按草稿判、空值只免取值信号**：实现 `settings-field-row.tsx:239-263`（`:242` `text !== ''` 门、`:246` 引用名分支同门）、`:436` 两侧都看；用例 `:684/741/801`。文档位 `docs/standards/2-client-配置页形态.md:196-204` 只写「取值为空串时无值可泄，不进遮蔽判定」，未区分取值信号与字段名信号。**回执判「文档位缺口、归规则面」成立**。
- **C6 槽 key = 包名 / 取数 = profile 条目 id**：`design.md:487-496`（Data Models 表 + 「映射只在 `registerBundleConfigPage` 的调用参数里出现一次」）；实现 `plugins-config-slot.ts:81-111`；用例 `:109/167`。**三处同口径，成立**。

回执把契约组写成 7 组（任务只要求核对），多出的 C2/C3/C4/C7 抽查了 C4 的实现位（`status-tier.ts:25/37`、`card-model.ts:109/123`）与 C7 的用例（`:409/428`、`1390`、`417`），均在。

### 2.4 引用漂移清单（4 处）

| # | 回执位置 | 引用 | 正确读数 |
| --- | --- | --- | --- |
| F3-1 | `:59`（需求 4 实现位）、`:102`（§3 D5） | `settings-reset-button.tsx:44` | 文件共 **42 行**，`:44` 不存在；宿主 `Button` 的 props 行是 **`:39`**，组件定义 **`:36`**，计数标记 `RESET_MARK` 在 **`:28`** |
| F3-2 | `:62`（需求 7 实现位） | `fields.ts:41`（`ENABLED_FIELD`） | 常量声明在 **`:39`**；`:41` 是 `field: 'enabled'` |
| F3-3 | `:66`（需求 11 测试位，cost-panel 组） | `copy-audit.spec.ts:631`（11.2 两类+句号） | `:631` 是「扫描面口径」用例；「两类 + 句号」在 **`:646`** |
| F3-4 | `:68`（需求 13 备注） | 「`tests/version.spec.ts` 全文 27 行」 | cost-panel 与 session-notification 两份均为 **29 行** |

---

## 3 复跑读数

按派发要求只跑根级 `pnpm test`（不跑 `check:all`），另跑两道门禁。环境：NODE v24.22.2 / PNPM 11.28.5，`pnpm -r` 报 `Scope: 9 of 10 workspace projects`。

| 包 | Test Files | Tests |
| --- | --- | --- |
| `dsh-plugin-shared` | 23 | 323 |
| `dsh-figma-mcp` | 18 | 457 |
| `dsh-open-design-mcp` | 25 | 323 |
| `dsh-prompt-hub` | 20 | 535 |
| `dsh-open-in-editor` | 31 | 638 |
| `dsh-cost-panel` | 82 | 2062 |
| `dsh-ui-plus` | 13 | 192 |
| `dsh-session-notification` | 17 | 260 |
| `dsh-git-worktree` | 39 | 905 |
| **合计** | **268** | **5695** |

- `pnpm test`：**RC=0**，9 行 `Test Files … passed`、9 行 `Tests … passed`，**268 文件 / 5695 条**与回执逐包、逐数相同，**零出入**。
- `node scripts/check-repo.mjs`：**RC=0**，尾行 `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- `pnpm lint`（`oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts`）：**RC=0**，除命令行回显外零诊断（输出 1 行）。
- 回执 `:17` 说 `scripts/lib/gates.mjs` 的 `STEPS` 共 9 项并含 `test` / `lint`：实读 `:13-25` 为 lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build 九项，**成立**。
- 回执「全量只跑一次」的纪律成立：本评审复跑了一次，是因为需要独立读数，不是重复计费。

---

## 4 问题清单

### F1（Critical · FAIL 级）10.5 的承接面判错：本 spec 内可修而未修

- **位置**：`validate-full.md:148`（§5.1 表 10.5 行「可否在本 spec 内闭合：否」+「修法要动读数投影的互斥规则，交成本面板下一个 spec」）、`:65`（§1 需求 10 行）。
- **证据**：
  1. **可达链**：`packages/dsh-cost-panel/src/behaviors/balance-scheduler.ts:733-738`——失败但有历史成功值时 `return { ...previous, status: failed.status, ...(failed.reason !== undefined ? { reason: failed.reason } : {}) }`，`previous` 带 `windows`；随后 `instance-strip-card.tsx:248` 的 `stripReadoutOf` 在 `:288` 走 `if (stale.length > 0) return { dot:'idle', cells: stale, when }`，`reason` 被整条丢弃 → 条上次行只出三个破折号，三档原因一个都不出现。凭据过期 / 端点挂掉后的真实用户形态正是这条。
  2. **要求本身不豁免**：`requirements.md:124`（10.5）「三种原因应当各自可见」；`tasks.md:109`（2.4 可观察完成）「三档原因各有一条可见文案」。
  3. **文档口径也相反**：`docs/limits/cost-panel.md:34` 写「失败原因只在额度条与详情两处逐字出现」——该形态下额度条一侧是零处。
  4. **用例夹具未覆盖**：`runtime-surface.spec.tsx:159-184` 的 `REASON_CASES` 不带窗口位（回执 `:65` 承认），R1 只覆盖无窗口位形态。
  5. **可修性**：`stripReadoutOf` 就在本 spec 已改的 `instance-strip-card.tsx` 内；差异簿 D-12 自己的「建议」是「非 ok 且有原因时优先渲染原因（窗口位让位或并列一行）」——纯形态选择，不涉宿主、不涉条款判据，`instance-quota.ts` 也不需要动（原因文案已由 `stripReadingOf` 备好）。
  6. **旁证**：`review-2.4.md:33` 判「生产链可达：宿主 `failureView` 不带 `windows`，故条上走 `reason` 行」时只看 `balance/adapter.ts:52-56` 的单次失败视图，漏了调度器 `:738` 的「失败合并上一次成功」分支。
- **影响**：一处本 spec 内可修的实现缺口被记成「承接面在 spec 之外」，5.1 的结论依据因此不成立；2.4 的验收也把可达路径判窄了。
- **建议**：二选一，不允许维持现状表述。
  - (a) 本轮就地修：`stripReadoutOf` 在 `status !== 'ok'` 且 `reason` 存在时让原因位照出（窗口位可并列），补一条「带窗口位的失败态」夹具用例（三档各一），然后重跑 5.1；
  - (b) 若控制器/用户书面裁定延后，把回执 §5.1 的「可否在本 spec 内闭合」从「否（承接宿主/上游）」改为「否（用户裁定延后，落点：成本面板下一个 spec）」，并在差异簿 D-12 的「建议」列写明该裁定与裁定人——不能以「承接面在 spec 之外」表述。

### F2（Important）回执与工作树不同步，且同一事实存两份相反说法

- **位置**：`validate-full.md:189`（§7「未改 `ui-design.md`、`design.md`、`docs/todo/...`」）、`:161`（§5.2 第 3 条「有 1 处契约漂移未收口」）。
- **证据**：三文件 mtime `22:19:25` / `22:19:42`（回执 22:18:05 之后），`git diff` 内容见 §0；差异簿 D-13 行末出现「**已收口（2026-12-03，5.1）**」。回执说「未改」、差异簿说「5.1 已收口」，两份产物对同一事实给出相反陈述。
- **影响**：回执的边界声明失真；§5.2 的第 3 条理由在评审时已不成立（只剩两条）；「证据产生之后无改动」的口径在文档面被打破（`src/**` / `tests/**` / `scripts/**` 确实未动）。
- **建议**：三处改动若属 5.1，回执补记（§7 改为「新增 1 + 就地改 3」，§5.2 第 3 条改为「已就地收口」并给行号）；若不属 5.1，回执点名实际执行者与时间。改完用 `git status --porcelain` 复验，确保回执与树一致。

### F3（Important）4 处引用漂移

- 见 §2.4。影响：取证复核成本上升，「实读到的用例」这一声明的可信度受损；不改变任何判定。
- 建议：按 §2.4 右列改正；或统一改为「文件 + 用例名」，不把行号当唯一锚点。

### F4（Suggestion）9.8 的「打开页面首拉」只有实现、无用例，判定列仍写「满足」

- 证据：`open-design-mcp-settings-card.tsx:162` `useEffect` → `refreshStatus()`；测试侧 `refreshStatus` 只出现在 `card-model.spec.ts:108/124/141/144`（store 单测），无挂载计数断言。回执 `:64` 已如实标注，但判定列写「满足」。
- 建议：判定列改「满足（挂载支无用例）」；或补一条挂载即拉一次的计数用例（`parameters-section.spec.tsx:278` 已是同形断言，可直接照搬）。

### F5（Suggestion）三处对照第三列是「代表文件」，不是全部改动文件

- 证据：`git diff --name-only b82b8e95 HEAD -- packages/` 里，SC-07 还改了 `number-field-row.tsx`（新增）、`cost-panel-settings-card.module.css`；SC-03 还改了 `notifications-section.module.css`；SC-13 还改了 `instance-strip-card.module.css`、`instance-quota.ts`、`behaviors/status-tier.ts`；SC-02 还改了模块 CSS、`card-api.ts`、`client/index.ts`。
- 影响：gate §八 没规定穷尽，不构成不通过；但人工复核会漏看模块样式与辅助模块。
- 建议：第三列改「全部改动文件」，或在表头注「代表文件（略去模块 CSS / i18n / 辅助模块）」。

### F6（FYI）需求 8.1 的形态口径

- `config-field-specs.ts:39` 的联合类型是 7 个字面量，`:38` 注释写明「七种字段形态；『不可用态』是 `disabledReasonKey` 叠加态，不是第八种形态」。矩阵判 8.1「满足」成立，但引用点应写明「八形态 = 七形态 + 不可用态叠加」，否则读者会以为实现少了一种。

---

## 5 判定合理性评价

**`MANUAL_VERIFY_REQUIRED` 这个标签本身站得住，但它的支撑表有一处必须改。**

- 「不是 GO」成立，且不依赖已失效的 D-13 理由：
  1. 5 条 AC 未满足中，6.1 / 7.3 / 7.5 / 8.5 四条经本轮实读确认承接面在宿主/上游（宿主 `slot-contract.ts:26-31`、`PluginManagerPage.tsx:817-823`/`:1817`、`ui-primitives` 导出面），本 spec 内不可闭合；
  2. `ui-design-gate.md` §八 明写「收尾含一次部署后的观感对照……须在宣称特性完成之前做一次」，worktree 内无运行宿主、无可截图界面，这一步 5.1 做不了。仅这一条就足以不支持 GO。
- 「不是 NO-GO」的理由**不成立**：回执写「没有任何实现级回归或本 spec 内可修而未修的错误」，但 10.5 就是本 spec 内可修的缺口（F1）。正确表述应是「有一条本 spec 内可修的实现缺口，先整改再复核」。
- 「未覆盖屏 ⇒ `MANUAL_VERIFY_REQUIRED`」这条硬规则本轮未触发（0 屏空缺），回执没有拿它当结论依据，这一点判断正确；反过来说，0 屏空缺也不构成 GO 的理由，回执 `:171` 的自证成立。
- TASK 层面：5.1 的可观察完成 5 条全部成立，回执结构完整、证据面扎实（全量读数、矩阵、契约、设计对齐、三处对照都在），这部分的完成度是高的。FAIL 只挂在 F1 这一条：**把本 spec 内可修的 10.5 记成承接面之外**——按本次评审的判据，这是 FAIL 级问题，不是措辞问题。

---

## 6 边界声明

- 本评审只新增本文件（`task-back/review-5.1.md`）。未改被测文件，未 commit / push / 建分支，未回退 `aed525a0`、`ed7cdb81` 两个未推送提交。
- §0 列出的三处工作树改动**不是本评审产生的**（mtime 在评审开始前，且本评审未对其执行任何写操作），如实记录在案。
- 复跑 `pnpm test` 的原始输出按「只新增一个评审文件」的硬约束未落盘；读数已按包逐项写进 §3，可按同一命令复现（预计 RC=0、268 文件 / 5695 条）。
- 宿主侧断言读的是 `~/Workspaces/deepseek-harness/packages/client/ui-plugin-manager` 与 `ui-primitives` 的当前检出，与本仓 worktree 分开；宿主版本变动不属本评审面。
