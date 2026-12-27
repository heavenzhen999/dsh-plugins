# 任务 2.10 回执 · 三包框架文案补键

- 任务：tasks.md 2.10「三包框架文案补键」
- 依赖：1.2（已落地）已在位
- 需求：11.1（每条可见文案都能在包字典里逐条查到）、11.2（字典未覆盖只允许范围说明/状态说明且以句号收尾）
- 结论：**完成**。三包各补 5 键 × zh/en（30 条），`en` 取词五句均无中文字符；包字典优先、缺键才落共享中文兜底，且页级 en 渲染已断言。

## 1. 五个新键 × 三包 × 两语言（30 条，含取值）

键值逐字取自共享包 `CONFIG_PAGE_KEY`（字典里 `KEY.configPage* = CONFIG_PAGE_KEY.*`，不写第二份字面量）。

| 包 | 键（locale key） | zh | en |
| --- | --- | --- | --- |
| cost-panel | `settings.namespaceUnavailable` | 宿主当前不提供该插件的配置命名空间，以下按字段默认值显示；启用该插件或核对条目 id 后可恢复读写。 | The host does not provide a configuration namespace for this plugin, so the fields below show their default values. Enable the plugin or check the entry id to restore reading and writing. |
| cost-panel | `settings.readOnly` | 本部署把配置保存为只读，字段可以查看但不能保存。 | This deployment saves configuration as read-only: fields are visible but cannot be saved. |
| cost-panel | `settings.saveFailed` | 本部署没有接受这些值，已保留供你修改。 | This deployment did not accept these values; they are kept for you to edit. |
| cost-panel | `settings.save` | 保存 | Save |
| cost-panel | `settings.saving` | 保存中… | Saving… |
| open-design-mcp | `settings.namespaceUnavailable` | 宿主当前不提供该插件的配置命名空间，以下按字段默认值显示；启用该插件或核对条目 id 后可恢复读写。 | The host does not provide a configuration namespace for this plugin, so the fields below show their default values. Enable the plugin or check the entry id to restore reading and writing. |
| open-design-mcp | `settings.readOnly` | 本部署把配置保存为只读，字段可以查看但不能保存。 | This deployment saves configuration as read-only: fields are visible but cannot be saved. |
| open-design-mcp | `settings.saveFailed` | 本部署没有接受这些值，已保留供你修改。 | This deployment did not accept these values; they are kept for you to edit. |
| open-design-mcp | `settings.save` | 保存 | Save |
| open-design-mcp | `settings.saving` | 保存中… | Saving… |
| session-notification | `settings.namespaceUnavailable` | 宿主当前不提供该插件的配置命名空间，以下按字段默认值显示；启用该插件或核对条目 id 后可恢复读写。 | The host does not provide a configuration namespace for this plugin, so the fields below show their default values. Enable the plugin or check the entry id to restore reading and writing. |
| session-notification | `settings.readOnly` | 本部署把配置保存为只读，字段可以查看但不能保存。 | This deployment saves configuration as read-only: fields are visible but cannot be saved. |
| session-notification | `settings.saveFailed` | 本部署没有接受这些值，已保留供你修改。 | This deployment did not accept these values; they are kept for you to edit. |
| session-notification | `settings.save` | 保存 | Save |
| session-notification | `settings.saving` | 保存中… | Saving… |

> 上表为去重展示（三包同值）；完整 30 条 = 5 键 × 3 包 × 2 语言，逐条由各包 `tests/client/i18n/config-page-keys.spec.ts` 断言非空。框架文案跨包同值是本票的选择：共享包只持中文兜底，英文只能由包字典提供，故三包各自登记同一批英文句（差异化的诉求见 CONCERNS 1）。

`satisfies` 锁：三包 `zh` / `en` 均已有 `satisfies Record<XxxKey, string>`，`KEY` 加键后任一语言侧缺失即 `tsc` 报错（本次 `typecheck` 四包全绿）。

## 2. 取词点核对（7 键 → 哪两个已被覆盖）

取词点全在 `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx`（`configPageText(t, CONFIG_PAGE_KEY.*)`）：

| # | 包装组件取词键 | 取词点 | 现状 | 本票动作 |
| --- | --- | --- | --- | --- |
| 1 | `summary`（= `settings.description`） | `SummaryLine`，:386 | cost-panel / session-notification 由**本包字典** `settings.description` 覆盖；open-design-mcp 字典**没有**该键，落**通用层默认值**（`shell-text.ts:49,58`：「此插件的设置项」/「Settings for this plugin」） | 不重抄（取舍见 §10.1） |
| 2 | `unavailableScope`（`settings.namespaceUnavailable`） | `DefaultValuesPage`，:378 | 无包字典取值（落共享中文兜底） | **新增** |
| 3 | `loading`（=`settings.loading`） | `formLabelsOf.unavailable`，:392 | 已由通用层覆盖（`registerPluginLocale` 把 `SHELL_TEXT_ZH` / `SHELL_TEXT_EN` 垫底） | 不重抄 |
| 4 | `readOnly`（`settings.readOnly`） | `formLabelsOf.readOnly`，:393 | 无包字典取值 | **新增** |
| 5 | `saveFailed`（`settings.saveFailed`） | `formLabelsOf.saveFailed`，:394 | 无包字典取值 | **新增** |
| 6 | `save`（`settings.save`） | `formLabelsOf.save`，:395 | 无包字典取值 | **新增** |
| 7 | `saving`（`settings.saving`） | `formLabelsOf.saving`，:396 | 无包字典取值 | **新增** |

即：7 键里 `summary` 与 `loading` 已可查明，其余 5 键本次补齐。三包的已覆盖取词点**并不统一**：`summary` 只有 cost-panel / session-notification 落在包字典，open-design-mcp 与 `loading` 一样落通用层默认值（两层都有 zh/en 取值，英文不会落中文）。

## 3. 优先级与断言（为什么「补了键页面仍用兜底」不会发生）

- 取词实现：`configPageText(t, key)` 先取 `t(key)`，只有解析回键名（宿主缺键规则）才落 `CONFIG_PAGE_TEXT_ZH[key]`。`t` 由宿主按注册项的 `locale: NS` 合成（`registerBundleConfigPage` 写入 `locale: options.namespace`；三包注册点分别是 `register.ts` / `register.ts` / `client/index.ts`，open-design 的注册用例还显式断言 `entry.meta.locale === NS`）。
- 断言三处：
  1. **字典面**（每包 `config-page-keys.spec.ts`）：五个键与 `CONFIG_PAGE_KEY` 逐一等值；`zh`/`en` 各 5 条非空；用 `registerPluginLocale` 真实注册后的 `en` 字典造 `t`，五句 `en` 取词均不匹配 `/[\u4e00-\u9fa5]/`，且取值等于包字典 `en`、不等于共享中文兜底；再用恒等 `t` 证明缺键时才落中文兜底。
  2. **页级面**（每包一条，新增）：以包 `en` 字典造 `t` 渲染注册出来的整页，断言底部保存键的可访问名是 `Save`——若页面仍走共享中文兜底，取到的是「保存」，该断言必红（期望值写死字面量 `Save`，不从包字典取值：页面落共享中文兜底、或包字典 `en` 被改成中文，两种都红；补键前 `en` 落中文兜底，同样红）。
  3. 共享包既有用例（`plugin-config-page.spec.tsx`）持续锁「缺键落中文默认值」与「`t` 解析出非键名时以 `t` 为准」，两者叠加即本票要求的优先级。

## 4. 共享包状态：只留中文兜底，未新增英文兜底

`packages/dsh-plugin-shared/src/client/i18n/plugin-config-page-text.ts` **本票零改动**：

- `CONFIG_PAGE_TEXT_ZH` 在 1.6 落地时已包含这 5 键的中文兜底（`unavailableScope` / `readOnly` / `saveFailed` / `save` / `saving`），无需再登记；
- 该模块只有 `CONFIG_PAGE_TEXT_ZH` 一份兜底表，不存在 `CONFIG_PAGE_TEXT_EN`（全仓 grep 无此符号），因此英文不可能靠兜底落到中文——英文只能来自包字典，这正是本票给三包补 `en` 的原因。

## 5. RED 失败输出（先写断言跑到失败）

命令（RED 只对 cost-panel 单独落盘：`.kiro/specs/20261203-config-migration-foundation/logs/2.10-red-cost-panel.log`，5441 B；open-design / session-notification 的 RED 运行未单独留日志，本回执不以不存在的文件为证据，只以这份实测原文 + 同形断言说明。`logs/` 不入库）：

```
pnpm -C packages/dsh-cost-panel exec vitest run tests/client/i18n/config-page-keys.spec.ts
```

cost-panel 读数（三包断言文件同形，`4 failed | 1 passed`）：

```
 ❯ tests/client/i18n/config-page-keys.spec.ts (5 tests | 4 failed)
     × 五个键的取值与包装组件的取词键逐一相同
     × 五个键在 zh 与 en 两侧都有取值（5 × 2 = 10 条）
     × 五句 en 取值均不含中文字符
     × 包字典命中时以包字典的 en 取值为准，而不是共享包的中文兜底
     ✓ 包字典缺键时才落到共享包的中文兜底

AssertionError: expected [ undefined, undefined, …(3) ] to deeply equal [ …(5) ]
-   "settings.namespaceUnavailable",
-   "settings.readOnly",
-   "settings.saveFailed",
-   "settings.save",
-   "settings.saving",
+   undefined,
+   undefined,
+   undefined,
+   undefined,
+   undefined,
```

最硬的那条（en 落中文）的失败原文：

```
AssertionError: settings.namespaceUnavailable 的 en 取词落到了中文：
  expected '宿主当前不提供该插件的配置命名空间，以下按字段默认值显示；启用该插件或核对条目 id 后可恢复读写。' not to match /[\u4e00-\u9fa5]/
```

即 RED 同时命中了本票两种失败模式：**键缺失**（`undefined`）与 **en 取词落到中文兜底**。

## 6. 验证读数

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | **81 files / 2039 tests 全绿**（本票前实测 80/2033，+1 文件 / +6 用例） |
| `pnpm -C packages/dsh-cost-panel typecheck` | `tsc --noEmit` 退出码 0 |
| `pnpm -C packages/dsh-open-design-mcp test` | **24 files / 296 tests 全绿**（基线 23/290，+1 文件 / +6 用例） |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 退出码 0 |
| `pnpm -C packages/dsh-session-notification test` | **16 files / 239 tests 全绿**（基线 15/233，+1 文件 / +6 用例） |
| `pnpm -C packages/dsh-session-notification typecheck` | 退出码 0 |
| `pnpm -C packages/dsh-plugin-shared test` | **22 files / 319 tests 全绿**（共享包源文件零改动） |
| `pnpm -C packages/dsh-plugin-shared typecheck` | 退出码 0 |
| `pnpm exec oxfmt --check <四包>` | `All matched files use the correct format.`（335 files，本票改动的 9 个文件均在列；未对整包做 `oxfmt` 写入，避免覆盖他票在途改动） |

> 基线偏差：任务书给 cost-panel 80/2008，本 worktree 在本票改动前实测为 80/2033（同一工作树里其他在途任务的测试改动已多出 25 条用例），本票增量仍为 +1 文件 / +6 用例。

## 7. 改动文件与规模

新增（各 108 行，本票新写）：

- `packages/dsh-cost-panel/tests/client/i18n/config-page-keys.spec.ts`
- `packages/dsh-open-design-mcp/tests/client/i18n/config-page-keys.spec.ts`
- `packages/dsh-session-notification/tests/client/i18n/config-page-keys.spec.ts`

字典改动（各 +16 行 `configPage` 相关新增：1 行 import + 5 KEY + 5 zh + 5 en，另含分组注释与模块头注就地修订）：

- `packages/dsh-cost-panel/src/client/i18n/index.ts`
- `packages/dsh-open-design-mcp/src/client/i18n/index.ts`
- `packages/dsh-session-notification/src/client/i18n/index.ts`

既有测试就地修订（补页级英文断言 + 解除与本票冲突的「历史键黑名单」）：

- `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`（+1 页级用例；黑名单拆成「框架键必须在 + 其余历史键不得出现」）
- `packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx`（同上）
- `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`（+1 页级用例）
- `packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts`（`REQUIRED_GROUPS` +1 组：框架文案五键，否则「每个词条都归属某个界面分支」会红）

合计：源字典 3 文件、测试 7 文件（3 新 + 4 改）、回执 1 文件；本票新增用例 18 条（3 包 × (5 键面 + 1 页级)）。

> diffstat 说明：本 worktree 已带其他在途任务对 `cost-panel/src/client/i18n/index.ts`、两个 `settings.spec.tsx`、`locales.spec.ts` 的未提交改动，`git diff --stat` 对这些路径的读数混有他票内容，故上表按「本票新增/改写的块」计，不引用混算后的 diffstat。

## 8. 边界核对

| 允许面 | 落实 |
| --- | --- |
| 三包 `src/client/i18n/index.ts` | 已改（唯一源改动） |
| 共享包 `plugin-config-page-text.ts` 中文兜底（仅允许加中文） | **未改**：5 键中文兜底 1.6 已在位，无需再登记；英文兜底未新增 |
| 共享包不得新增英文兜底 | 未新增；`CONFIG_PAGE_TEXT_EN` 不存在 |
| 禁改：逻辑与组件 | 未改任何 `src/client/**` 组件/逻辑（源改动只有字典） |
| 禁改：其他包 / `docs/**` / `scripts/**` / `tasks.md` / `.kiro/**` | 未改（`.kiro` 下只新建本回执 `task-back/impl-2.10.md`） |
| 不留 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`、`.only`/`.skip`/`it.todo` | 已 grep，零命中 |
| 不创建提交 | 未提交 |

> 测试文件超出「允许改」的字面清单：本票的可观察完成要求「有断言」，且两处既有测试把 `settings.save` / `settings.saveFailed` 列为「不得出现的历史键」，与本票要求直接冲突（不改则包级 `test` 必红）。已就地改写为「这五个框架键属当前形态、必须在包字典里；其余保存/放弃类历史键仍不得出现」，并在 CONCERNS 3 登记请评审确认。

## 9. CONCERNS

1. **三包框架文案同值**：`settings.save` 等五句在三包取值完全一致。这满足 11.1（逐条可查）与「英文不落兜底」，但若后续要求按包差异化措辞，需另立票（共享兜底仍是同一份中文）。
2. **共享包零改动是结论而非遗漏**：5 键中文兜底在 1.6 已写入 `CONFIG_PAGE_TEXT_ZH`，本票只做核对；如评审期望「共享包也出现一次 2.10 的改动」，请注意加会破坏「不得新增英文兜底」且无功能收益。
3. **两处既有断言被就地改写**（见上节边界说明）：若评审认为不该动这两个测试文件，需要控制器裁决替代方案——否则 `pnpm -C packages/<pkg> test` 必红。
4. **页级 en 断言只覆盖 `save` 一个取词点**：其余四个取词点分别要失败态 / 只读态 / 不可用态快照才会渲染，代价高；它们的取值齐备与「en 无中文」由字典面 5 键断言覆盖，取词路径与 `save` 共用 `formLabelsOf`（共享包用例已锁 7 键都经 `configPageText`）。
5. **基线读数与任务书不一致**：cost-panel 任务书 80/2008，实测本票前 80/2033（+25 条来自他票在途测试）。本票增量 +1 文件 / +6 用例，未见既有用例转红。

## 10. 整改（评审后）

评审结论 APPROVED + 2 Important + 1 Suggestion。整改只动回执与三处页级断言的期望值，**源字典与用例数零变化**；整改基线 = 首轮读数（cost-panel 81/2039、open-design 24/296、session-notification 16/239）。

### 10.1（Important）§2 的「`summary` 三包都由本包字典覆盖」不成立 —— 改口径，不补键

- **原发现**：`grep -n description packages/dsh-open-design-mcp/src/client/i18n/index.ts` 只有 `settings.title` / `statusIdle` 两个点分键，**没有** `settings.description`；该包的摘要走通用层默认句。
- **取舍：选 ①（改口径）**，理由三条：
  1. 通用层默认值是 1.6 定下的**合法兜底**而非缺漏：`shell-text.ts:49` 是 `'此插件的设置项'`、`:58` 是 `'Settings for this plugin'`，英文有独立取值，不会落中文（本票给三包补 `en` 的理由正是「共享包只有中文兜底」，这条对通用层不成立）。
  2. 11.1 要求「可见文案能逐条查到」，查得到即满足；第 7 键 `loading` 同样落在通用层，本票本就把它算作「已覆盖」。若要求每条都进包字典，`loading` 也得补，票面会被撑大。
  3. ②（补键）会改变 open-design 页面**可见文案**（「Settings for this plugin」→ 新写的摘要句），属超出「补框架 5 键」的行为改动，还要连带看其 `locales.spec.ts` 的键集口径。
- **改法**：§2 表行 1 与表下结论句就地改正——写明 open-design 落通用层默认值、并给出该默认句原文；不再出现「三包都有」。
- **新读数**：无需运行；复核 `grep -c "description: 'settings.description'" packages/dsh-open-design-mcp/src/client/i18n/index.ts` → **0**（cost-panel / session-notification 各 1）。注意该文件里 `settings.description` 字面量另有 1 处命中在 :15 的模块注（讲的是别包的点分键），不是键条目。

### 10.2（Important）§5 引用了不存在的两份 RED 日志 —— 改成实际读数

- **原发现**：`logs/` 下 `2.10-red-*.log` **只有 1 份**（`2.10-red-cost-panel.log`，5441 B），另有 4 份 `2.10-verify-*.log`；open-design / session-notification 的 RED 运行当时未单独落盘。
- **改法**：§5 抬头与 Status Report 的 `EVIDENCE` 一并改为「只此一份」，并写明另两包以同形断言 + cost-panel 失败原文为证据；删掉「另有同名两份」这类指向不存在文件的话。RED 失败原文（含最硬的 en 落中文那条）本就在 §5 正文，不受影响。
- **新读数**：`ls logs/2.10-red-*.log | wc -l` → **1**。

### 10.3（Suggestion，已做）页级用例期望值改为字面量 `'Save'`

- **原发现**：三包页级用例用 `en[KEY.configPageSave]` 作期望值，输入与期望同源——包字典的 `en` 值写成中文也照样绿。
- **改法**：三处断言改字面量 `'Save'`（`cost-panel/tests/client/components/settings/settings.spec.tsx` G2c、`session-notification/tests/client/components/settings/settings.spec.tsx`、`open-design-mcp/tests/client/components/settings/register.spec.tsx`），注释同步改成「落中文兜底 / `en` 被改成中文都会红」；§3 里描述该断言的话术随之改正（原写「引用的 `KEY.configPageSave` 在补键前是 `undefined`」，现已不成立）。
- **变异自证**（`cp → 改 → 跑 → cp 回`，全部在 `packages/dsh-cost-panel` 内）：
  - 变异：`src/client/i18n/index.ts:370` 的 `[KEY.configPageSave]: 'Save'` → `'保存'`；
  - 命令：`pnpm -C packages/dsh-cost-panel exec vitest run tests/client/components/settings/settings.spec.tsx -t 'G2c'`；
  - 实测：**❌ 红**，`Tests 1 failed | 52 skipped`，报 `TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "Save"`（日志 `logs/2.10-remediation-mutation-red.log`）；
  - 复原：`cp` 回备份，md5 `05ebb90d050290856ec473cde577f364` 与变异前一致，取值回到 `'Save'`。
- **新读数**：

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | 81 files / **2040** tests 全绿（连跑三次一致） |
| `pnpm -C packages/dsh-open-design-mcp test` | 24 files / **296** tests 全绿 |
| `pnpm -C packages/dsh-session-notification test` | 16 files / **239** tests 全绿 |
| 三包 `typecheck` | 均退出 0 |
| `pnpm exec oxfmt --check <三处改动的 spec>` | `All matched files use the correct format.`（3 files） |

> cost-panel 读数从首轮 2039 变 2040：整改只替换一条断言的期望值表达式，零增删用例；差 1 条来自同树在途票对 `src/client/components/settings/register.ts` 的并发改动（该文件在 19:39 之后仍有他人写入，19:40 曾出现一次瞬时红读数，随后三次复跑稳定全绿）。

## Status Report

```
STATUS: READY_FOR_REVIEW
TASK: 2.10 三包框架文案补键
TASK_BRIEF: 包装组件 7 个框架键中 summary（cost-panel / session-notification 落本包 settings.description，open-design-mcp 落通用层默认值）与 loading（通用层）已可查明，其余 5 键（范围说明/只读/保存失败/保存/保存中）写进 cost-panel、open-design-mcp、session-notification 三包字典；zh/en 两侧齐备（5×3×2=30 条），en 取词无中文字符；共享包只留中文兜底、不新增英文兜底；取词优先级为包字典优先、缺键才落兜底，并有断言。
FILES_CHANGED:
  - packages/dsh-cost-panel/src/client/i18n/index.ts（+16 行 configPage 相关：import + 5 KEY + 5 zh + 5 en；模块头注就地修订）
  - packages/dsh-open-design-mcp/src/client/i18n/index.ts（同上）
  - packages/dsh-session-notification/src/client/i18n/index.ts（同上）
  - packages/dsh-cost-panel/tests/client/i18n/config-page-keys.spec.ts（新增 108 行 / 5 用例）
  - packages/dsh-open-design-mcp/tests/client/i18n/config-page-keys.spec.ts（新增 108 行 / 5 用例）
  - packages/dsh-session-notification/tests/client/i18n/config-page-keys.spec.ts（新增 108 行 / 5 用例）
  - packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx（+1 页级 en 用例；历史键黑名单改写为「框架键必须在 + 其余历史键不得出现」）
  - packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx（同上）
  - packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx（+1 页级 en 用例）
  - packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts（REQUIRED_GROUPS +1 组，框架五键）
  - .kiro/specs/20261203-config-migration-foundation/task-back/impl-2.10.md（本回执）
  共享包源文件：无改动
REQUIREMENTS_CHECKED:
  - 11.1：5 键 × 3 包的可见文案逐条登记在包字典（zh/en 各 15 条 → 30 条），断言非空。
  - 11.2：本票新增的「范围说明」（settings.namespaceUnavailable）以句号收尾；「只读 / 保存失败」为状态说明同样句号收尾，未把字典文案与运行时文本拼句。
DESIGN_CHECKED:
  - 键名沿用 shared CONFIG_PAGE_KEY（字典值直接引用该常量，不写第二份字面量），与包装组件取词点逐字一致。
  - 双层文案模型不变：通用层仍自持 settings.* chrome 键；共享包对框架键只持中文兜底。
  - 取词路径未改（仍 configPageText → t，缺键落中文兜底），本票只补字典取值。
RED_PHASE_OUTPUT:
  - 文件 tests/client/i18n/config-page-keys.spec.ts（三包同形），5 用例 4 失败 1 通过。
  - 失败一：五个键取值与包装组件取词键不等值 → 收到 [undefined ×5]（键缺失）。
  - 失败二：zh/en 两侧取值 → `zh[undefined] 缺键: expected undefined to be truthy`。
  - 失败三（最硬）：`settings.namespaceUnavailable 的 en 取词落到了中文：expected '宿主当前不提供该插件的配置命名空间…' not to match /[\u4e00-\u9fa5]/`。
  - 失败四：`expected '<中文兜底句>' to be undefined`（包字典无 en 取值，取词落到共享中文）。
  - 通过项仅「包字典缺键时才落到共享包的中文兜底」（原本就成立，用来说明 RED 非全红而是定点失败）。
TESTS_RUN:
  - pnpm -C packages/dsh-cost-panel test → 81 files / 2040 tests passed（整改后连跑三次一致；本票首轮 81/2039，差 1 条来自同树在途票的并发改动，整改零增删用例）
  - pnpm -C packages/dsh-cost-panel typecheck → exit 0
  - pnpm -C packages/dsh-open-design-mcp test → 24 files / 296 tests passed（整改后复跑）
  - pnpm -C packages/dsh-open-design-mcp typecheck → exit 0
  - pnpm -C packages/dsh-session-notification test → 16 files / 239 tests passed（整改后复跑）
  - pnpm -C packages/dsh-session-notification typecheck → exit 0
  - pnpm -C packages/dsh-plugin-shared test → 22 files / 319 tests passed
  - pnpm -C packages/dsh-plugin-shared typecheck → exit 0
  - pnpm exec oxfmt --check <四包> → All matched files use the correct format（335 files）
  - 未跑根级 pnpm test / check:all（按任务约束）
CONCERNS:
  1. 三包框架文案同值（满足 11.1；差异化需另立票）。
  2. 共享包零改动属核对结论：5 键中文兜底 1.6 已在位，英文兜底不得新增。
  3. 两处既有测试的「历史键黑名单」与本票直接冲突，已就地改写；请评审确认这一改动。
  4. 页级 en 断言只覆盖 save 取词点（其余四键需失败/只读/不可用快照），它们由字典面 5 键断言覆盖。
  5. cost-panel 基线读数与任务书差 25 条（他票在途测试所致）；本票增量为 +1 文件 / +6 用例。
EVIDENCE:
  - RED 日志（**只此一份**）：.kiro/specs/20261203-config-migration-foundation/logs/2.10-red-cost-panel.log；open-design / session-notification 未单独落盘
  - 整改读数日志：logs/2.10-remediation-{cost-panel,open-design,session-notification}.log、logs/2.10-remediation-mutation-red.log（logs/ 不入库，原文读数见 §10）
  - 验证日志：logs/2.10-verify-{cost-panel,open-design,session-notification,shared}.log（logs/ 不入库，读数已在本回执正文）
  - 取词点：packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx:378,386,392-396
  - 兜底表：packages/dsh-plugin-shared/src/client/i18n/plugin-config-page-text.ts:47（CONFIG_PAGE_TEXT_ZH，无 EN 表）
  - 注册项 locale 座位：packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts（locale: options.namespace）
```
