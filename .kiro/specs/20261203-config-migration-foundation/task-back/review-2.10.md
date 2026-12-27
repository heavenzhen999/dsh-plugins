---
STATUS: DONE
VERDICT: APPROVED
TASK: 2.10 三包框架文案补键
RC: 0
EVIDENCE: task-back/review-2.10.md
---

## 结论

2.10 的可观察完成在**我自己的复跑与变异**下成立：三包 `KEY` 各有 5 键、zh/en 共 30 条取值齐备且 `en` 五句无中文字符、共享包只有中文兜底（5 条在 HEAD 已在位，本票零改动）、取词优先级「包字典 → 共享中文兜底」由真实注册链（`registerPluginLocale` 垫通用层 + 槽写入 `locale: NS`）贯通。**阻断项 0**；两条 Important 承接项都落在回执的**事实陈述**（不是实现）：回执把 `summary` 的覆盖面说成「三包都有本包 `settings.description`」（open-design 没有该键，实际落通用层默认值），以及声称三包各有一份 RED 日志（实际只有 cost-panel 一份）。另有一条页级断言的自指弱点（Suggestion，字典面已咬住同一错误，故不阻断）。

## 1. 机械读数（本人本轮跑出）

| 检查 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | RC=0，**81 files / 2039 tests**（19:27 首跑；19:30 复原后复跑 81 / **2040**，见注） |
| `pnpm -C packages/dsh-open-design-mcp test` | RC=0，**24 files / 296 tests**（复原后复跑同值） |
| `pnpm -C packages/dsh-session-notification test` | RC=0，**16 files / 239 tests**（复原后复跑同值） |
| `pnpm -C packages/dsh-plugin-shared test` | RC=0，**22 files / 319 tests**（复原后复跑同值） |
| 四包 `typecheck` | 各自 RC=0（`tsc --noEmit` 无输出） |
| `.only` / `.skip` / `it.todo` | 10 个改动文件 0 命中；唯一 `skipped` 字样是 `settings.spec.tsx:1962` 的**夹具字段** `skipped?: readonly {...}[]`（`RouteVerdict` 的数据成员），不是测试修饰符 |
| `TBD|TODO|FIXME|HACK|XXX` | 10 个改动文件 0 命中 |
| 密钥形态（`sk-` / `Bearer` / `api_key=` / `-----BEGIN`） | 0 命中 |
| 边界 | 本票内容面只在三包 `src/client/i18n/index.ts` + 三包新增 spec + 四个既有测试；共享包源文件本票零改动（见 §3） |

> 注（并发票干扰）：19:30:50 另一并行票向 `dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` 追加了 1 条用例，故 cost-panel 由 2039 变 2040；本票自身的增量为 **+1 文件 / +6 用例**（新 spec 5 条 + G2c 1 条），与回执自报一致。两轮读数都 RC=0。

## 2. 判据 → 实现位 → 用例

| 判据 | 实现位 | 用例 | 我核到的状态 |
| --- | --- | --- | --- |
| 5 键取词键 = 共享 `CONFIG_PAGE_KEY.*` | 三包 `i18n/index.ts` 的 `KEY.configPage*` 直接引用共享常量（不写第二份字面量） | 各包 `tests/client/i18n/config-page-keys.spec.ts`「五个键的取值与包装组件的取词键逐一相同」 | **真实**：我的独立脚本把 15 个键名逐一与 `CONFIG_PAGE_KEY` 比对，全等 |
| zh/en 两侧齐备（5×3×2=30） | 三包 zh / en 字典各 5 条 | 同上「5 × 2 = 10 条」+ `satisfies Record<XxxKey, string>`（三包 zh/en 各一处，`index.ts:357/499`、`:250/342`、`:158/198`） | **真实**：`tsc` 四包 RC=0，缺一侧即红 |
| `en` 取词无中文字符 | 三包 en 取值 + `configPageText` | 同上「五句 en 取值均不含中文字符」 | **真实**：我遍历 30 条，`/[\u4e00-\u9fa5]/` 零命中（§4） |
| 包字典优先、缺键才落共享中文兜底 | 共享 `plugin-config-page-text.ts:68-71`（`text === key` 才兜底） | 各包 spec「包字典命中时以 en 取值为准」「缺键才落兜底」+ 共享包既有 `plugin-config-page.spec.tsx` | **真实**：变异 B（见 §5）三层全红 |
| 页级取词真的走包字典 | `formLabelsOf` → `configPageText(t, CONFIG_PAGE_KEY.save)`；`t` 由宿主按 `locale: NS` 合成 | 三包各一条页级用例（cost-panel `G2c`、open-design `register.spec.tsx:226`、session-notification `settings.spec.tsx:259`） | **有判别力**：变异 B 下三条页级用例全红 |
| 共享包只留中文兜底 | `CONFIG_PAGE_TEXT_ZH` 单表；无 `CONFIG_PAGE_TEXT_EN` | 我的脚本断言 `'CONFIG_PAGE_TEXT_EN' in shared === false` | **真实**：全仓无该符号；5 条中文兜底在 HEAD 已在位 |
| 通用层垫底（`loading` 覆盖） | `registerPluginLocale` 合并 `{ ...SHELL_TEXT, ...text }` | `shell-text.ts:95-101` + 各包注册调用 | **真实**：`settings.loading` 由 `SHELL_TEXT_EN` 命中，三包均不重抄（L2 断言 chrome 三键不得出现） |

## 3. 「7 键里哪两个已覆盖」的裁决

- **`loading`：成立。** `CONFIG_PAGE_KEY.loading = SHELL_KEY.loading`；`registerPluginLocale` 把 `SHELL_TEXT_ZH/EN` 垫在各包字典下，`t('settings.loading')` 必然命中，三包字典也确实不含该键（cost-panel L2、session-notification 契约用例都断言 chrome 键不得出现）。
- **`summary`：两包成立、一包不成立。** `CONFIG_PAGE_KEY.summary = SHELL_KEY.description`；cost-panel（`KEY.description`）与 session-notification（`KEY.description`）在包字典里写了真实描述，`t` 命中包字典。**open-design-mcp 的字典里没有 `settings.description`**（`src/client/i18n/index.ts` 只有 `KEY.title`，全文件无该字面量），故其 summary 落到通用层默认值「此插件的设置项」/「Settings for this plugin」。
  - 这**不违反**需求 11.1：该句不是「本包自持」文案，出处是 `SHELL_TEXT`（design.md:264 把 11.1–11.3 的出处写作「三包 `i18n/index.ts` 与 `SHELL_TEXT_ZH`」），英文也不会落中文。
  - 但回执 §2「三包都有该键与真实文案」是**事实错误**，且掩盖了一个文案质量面：open-design 在宿主列表的摘要行是三包通用的占位句。是否补 `settings.description` 属产品取舍（补了在 2.10 边界内，不补也不违 11.1），由控制器裁决，见承接项 1。

## 4. 30 条取值核对表（三包逐字一致，折叠为一张）

三包的 15 条 zh 与 15 条 en **取值完全相同**（我逐条比对：三包同键的 zh 全等、en 全等），故下表每行代表 3 包 × 2 语言 = 6 条；合计 30 条。

| 键（`KEY.configPage*` / 平台键） | zh | en |
| --- | --- | --- |
| `configPageUnavailableScope` / `settings.namespaceUnavailable` | 宿主当前不提供该插件的配置命名空间，以下按字段默认值显示；启用该插件或核对条目 id 后可恢复读写。 | The host does not provide a configuration namespace for this plugin, so the fields below show their default values. Enable the plugin or check the entry id to restore reading and writing. |
| `configPageReadOnly` / `settings.readOnly` | 本部署把配置保存为只读，字段可以查看但不能保存。 | This deployment saves configuration as read-only: fields are visible but cannot be saved. |
| `configPageSaveFailed` / `settings.saveFailed` | 本部署没有接受这些值，已保留供你修改。 | This deployment did not accept these values; they are kept for you to edit. |
| `configPageSave` / `settings.save` | 保存 | Save |
| `configPageSaving` / `settings.saving` | 保存中… | Saving… |

逐条断言（我的独立脚本，`packages/dsh-cost-panel/tests/__review-scratch.spec.ts`，取证后已删除）：键名 == `CONFIG_PAGE_KEY.*`（15/15）；zh/en 均为非空字符串（30/30）；`en` 不含 CJK（15/15）；zh 含 CJK（15/15）；`en !== zh`（15/15）；共享兜底 5 条均含 CJK（5/5）。`Saving…` 的 `…` 是 U+2026，不属 CJK 区间，符合判据。

## 5. 变异自证表（只动四包，`cp → 改 → 跑 → cp 回 → md5`）

| # | 变异 | 落点 | 结果 | 判定 |
| --- | --- | --- | --- | --- |
| A | 把 cost-panel `en[KEY.configPageSave]` 从 `Save` 改成 `保存` | `dsh-cost-panel/src/client/i18n/index.ts:370` | 本包 `config-page-keys.spec.ts` **2 failed / 3 passed**（含「en 取词落中文」与「以 en 取值为准」）；我的独立脚本红 | **红**，符合预期 |
| A′ | 同上，观察页级用例 | cost-panel `settings.spec.tsx -t G2c` | **绿（1 passed）** | **页级断言自指**：期望值取自 `en[KEY.configPageSave]`，输入与期望一起变成中文，故抓不到「en 值本身等于中文兜底」。字典面已咬住（A 红），故不阻断；建议改字面量（承接项 3） |
| B | `configPageText` 改为恒返回 `CONFIG_PAGE_TEXT_ZH[key]`（即「页面取词只走共享兜底」） | `dsh-plugin-shared/src/client/i18n/plugin-config-page-text.ts:68-71` | cost-panel：字典面 **2 failed**、页级 **G2c failed**；open-design：字典面 **2 failed**、页级 **failed**；session-notification：字典面 **2 failed**、页级 **failed** | **红**：页级断言对「只走共享兜底」确有判别力，不是只有字典面 |

复原核对：`md5 -q` 两文件与备份逐一相同（`05ebb90d050290856ec473cde577f364` / `7182899ff3c8c2271e708c682872bb54`），临时脚本已删除，复原后四包复跑全绿（读数见 §1）。**变异纪律说明**：19:30:50 另一并行票改动了 `settings.spec.tsx`，故复原后的 cost-panel 读数是 2040 而非 2039；两轮均 RC=0。

## 6. 边界

| 允许面 | 落实 |
| --- | --- |
| 三包 `src/client/i18n/index.ts` | 已改：每包 +1 import、+5 `KEY`、+5 zh、+5 en（diff 的 `configPage` 新增行逐包 16 行，形态一致） |
| 共享包中文兜底表（仅可加中文） | **本票零改动**：5 条中文兜底在 **HEAD 已在位**（`git show HEAD:...plugin-config-page-text.ts` 的 `CONFIG_PAGE_TEXT_ZH` 已含 5 条），文件当前未提交 diff 只有 `configFieldText`（1.6 的内容），与本票无关 |
| 共享包不得新增英文兜底 | 未新增；`CONFIG_PAGE_TEXT_EN` 全仓不存在 |
| 测试 | 新增 3 个 spec（各 5 用例）+ 改 4 个既有测试（cost-panel/session 各 1 页级用例 + 黑名单改写；open-design 1 页级用例 + `locales.spec` 的 `REQUIRED_GROUPS` +1 组）。`locales.spec` 那组是**必需**的：该文件 `DECLARED_KEYS` 必须等于 `Object.values(KEY)`，不给 5 个新键登记分组就红 |
| 禁改：组件/逻辑/其他包/docs/scripts | 未改。共享包的 `plugin-config-page.tsx` / `plugins-config-slot.ts` / README 里出现的 `configPage` 是 **HEAD 已提交**的 1.x 既有面（`git show HEAD:` 各命中 10 / 2 处），不是本票新增；本票的 `configPage*` **新增**只在三包字典与上述测试 |

## 7. CONCERNS 裁决

- **① 三包文案同值：接受，不要求差异化。** 共享兜底本来就只有一份中文；英文必须由包字典提供，三包登记同一批英文句是「同一句框架 chrome 不按包分叉」的自然结果。按包差异化会让同一枚宿主导航键出现三套措辞，反而增加审阅面。若产品要按包改口，另立票。
- **② 两处历史键黑名单改写：接受，无漏网。** 逐行比对 HEAD：cost-panel 的 `settings.save` / `settings.saveFailed` 从「不得出现」移入「必须有」，其余 `discard` / `unsaved` / `saveSucceeded` / `saveRejected` / `saveFailedMark` 仍在禁列；session-notification 同样只移这两个，`writeError` 等 6 键仍在禁列。被移出的两键正是本票新增的框架键，改后**没有**任何原本被守护的键失去守护。唯一遗留：cost-panel 的禁列只查 `zh`（不查 `en`），这是 HEAD 的既有口径，本票未扩大也未收窄。
- **③ 25 条基线差：未算进本票增量。** 本票增量逐条可数：新 spec 5 条 + G2c 1 条 = **+6**（我单跑新 spec 得 5 passed、单跑 G2c 得 1 passed）。session-notification 的 233 基线可由 2.9 回执（15/233）佐证；open-design 290→296 同形。cost-panel 的 2033 与任务书 2008 之间的 25 条来自同一工作树里 2.2/2.3/2.4 等并行票的用例改写（2.2 自报 1932→1972），与本票内容无关。

## 8. 必修项

**阻断（本票）**

- 无。

**承接（不计入本票，须在特性级 GO 前落其一）**

1. **[Important] 回执 §2 的 `summary` 覆盖结论须改正。** 事实：open-design-mcp 字典无 `settings.description`，其摘要落通用层默认句。二选一：①把回执改为「cost-panel / session-notification 由本包 `settings.description` 覆盖，open-design 由通用层默认值覆盖」；②在 open-design 字典补 `settings.description`（zh/en，边界内），使三包一致——若选②需同时补一条「摘要不落通用占位」的断言。
2. **[Important] 回执 §5 的 RED 日志证据与实物不符。** 回执称「三包各跑一次，产物在 `logs/2.10-red-*.log`」，实际只有 `logs/2.10-red-cost-panel.log`。二选一：①补跑 open-design / session-notification 两份并落盘；②把措辞改为「三包 spec 同形（仅 `@module` 行不同），RED 只留 cost-panel 一份代表日志」。RED 本身是真的（日志 `4 failed | 1 passed` 与回执引用逐字一致），缺的是两份产物。
3. **[Suggestion] 页级断言的期望值改成字面量。** 三包页级用例都写 `getByRole('button', { name: en[KEY.configPageSave] })`，输入与期望同源，无法咬住「en 值本身等于中文兜底」（变异 A′ 仍绿）。改 `'Save'` 后，字典面与页级面各自独立成立。
4. **[Suggestion] `logs/2.10-verify-*.log` 只有 `tsc` 尾部，没有测试输出。** 读数只存在于回执正文（我已复跑对齐），不影响结论；若后续要按日志审计，应把 `Test Files / Tests` 两行留在日志里。
5. **[FYI] 三包 zh 取值与共享兜底逐字相同。** 这是任务「两侧都写」+ `satisfies` 锁的必然结果，不是冗余错误；但它意味着 zh 侧在包字典里没有产生任何差异化，若日后共享兜底改词，三包会出现「包字典压住新兜底」的静默偏离——这是双层文案模型的既有代价，登记备查。
