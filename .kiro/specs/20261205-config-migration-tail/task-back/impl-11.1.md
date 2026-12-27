---
STATUS: DONE
TASK: 11.1
RC: 0
EVIDENCE: task-back/logs/impl-11.1-acceptance.log, task-back/logs/impl-11.1-test-names.log, task-back/logs/impl-11.1-scan.log, task-back/logs/impl-11.1-typecheck.log, task-back/logs/impl-11.1-lint.log, task-back/logs/impl-11.1-check-repo.log, task-back/logs/impl-11.1-check-repo-baseline.log
---

## 变更摘要

新增两份注册点**渲染层级**集成用例，并补一处替身面（渲染整页才需要）：

- `packages/dsh-ui-plus/tests/client/components/settings/register-render.spec.ts`（新，8 条）
- `packages/dsh-prompt-hub/tests/client/components/settings/register-render.spec.ts`（新，8 条）
- `packages/dsh-prompt-hub/tests/stubs/ui-primitives.ts`（改）：补 `SettingsForm` 及其两份 props 类型。
  共享整页包装 `settings/plugin-config-page.tsx` 的**就绪分支**在渲染期值 import 它；本包替身此前
  只有 `SettingsFormModel`（注册期唯一值依赖），因此任何 `view: 'page'` 的整页渲染都会拿到
  `undefined` 组件。头注已同步（6.2 回执「若后续要渲染整页需补 `SettingsForm`」的交接项）。

做法与分工：两文件各自用**替身 ctx 调真实 `registerSettingsCard`**，取回注册进
`plugins.bundle.config` 的组件，喂宿主真实形状的注入面 `{ view, t }`（`t` = 本包字典查表，缺键回退
键名，与宿主口径一致）。`view` 的两个分支是唯一变量——同一 ctx、同一组件，只换注入面。
注册项形态（槽 key / `locale` / 无 `order`）、保存载荷、两面互不写入归 6.1 / 6.2，本文件不重复。

**未改 src、未改 `tasks.md`、未 `git add` / `git commit`、未碰其它包。**

## 1) `view: 'page'`：字段行齐出（断言原文）

ui-plus（两行：模型徽章档位 + 启用侧栏样式修正；`register-render.spec.ts:228-238`）：

```ts
    // 行数 = 字段表声明数（两行），不另抄一份清单。
    expect(rows()).toHaveLength(UIPLUS_FIELDS.length)
    expect(rows()).toHaveLength(2)
    // 行的身份：字段表顺序 = 徽章档位 → 启用，标签逐字取本包字典（缺译文会是空串）。
    expect(labels()).toEqual([zh[KEY.modelBadgeLabel], zh[KEY.enabledLabel]])
    // 每行的控件形态：一枚下拉 + 一枚开关，各带一枚常驻复位键。
    expect(selects()).toHaveLength(1)
    expect(switches()).toHaveLength(1)
    expect(resetButtons()).toHaveLength(2)
    // 卡体在整页里，摘要位不在（`summary` 是另一分支，见下一条用例）。
    expect(host().querySelector('[data-ui-plus-settings-card]')).not.toBeNull()
```

prompt-hub（一行：词库按钮启用；`register-render.spec.ts:224-233`）：

```ts
    // 本包字段表只有一项：恰一行，标签逐字取本包字典（缺译文会是空串）。
    expect(rows()).toHaveLength(1)
    expect(labels()).toEqual([zh[KEY.settingsRowPromptButton]])
    // 字段形态是布尔：一枚开关，不是下拉；行尾一枚常驻复位键。
    expect(switches()).toHaveLength(1)
    expect(host().querySelectorAll('[data-settings-select]')).toHaveLength(0)
    expect(resetButtons()).toHaveLength(1)
    // 卡体在整页里，摘要位不在（`summary` 是另一分支，见下一条用例）。
    expect(host().querySelector('[data-prompt-hub-settings-card]')).not.toBeNull()
```

两包同一份附加判据（证明走的是**整页就绪分支**而不是默认值回退分支，且保存行唯一）：

```ts
    expect(host().querySelector('[data-host-form="settings"]')).not.toBeNull()
    expect(saveButtons()).toHaveLength(1)
```

判别力说明：`[data-host-form="settings"]` 只由共享包装的 `FormConfigPage` 渲染（宿主 `SettingsForm`
替身），回退分支 `DefaultValuesPage` 不挂它；行数 / 标签 / 控件形态三者同时成立才通过。

## 2) `view: 'summary'`：只出摘要行（断言原文）

ui-plus（`register-render.spec.ts:261-274`）；prompt-hub 同形（`register-render.spec.ts:255-268`）：

```ts
    // 摘要文案逐字 = 本包字典的通用描述键（包装组件按通用层描述键取词，本包覆盖它）。
    expect(SUMMARY_TEXT).not.toBe('')
    expect(host().textContent).toBe(SUMMARY_TEXT)
    // 整页字段面整体缺席：行、控件、复位键、卡体、宿主表单与保存行全 0。
    expect(rows()).toHaveLength(0)
    expect(selects()).toHaveLength(0)          // prompt-hub 无 select 项，该行换成 switches()
    expect(switches()).toHaveLength(0)
    expect(resetButtons()).toHaveLength(0)
    expect(host().querySelector('[data-ui-plus-settings-card]')).toBeNull()   // prompt-hub: [data-prompt-hub-settings-card]
    expect(host().querySelector('[data-host-form="settings"]')).toBeNull()
    expect(host().querySelectorAll('button')).toHaveLength(0)
```

`SUMMARY_TEXT` 取本包字典的通用描述键（ui-plus `KEY.description` / prompt-hub `KEY.settingsDescription`，
两处值都是 `settings.description`）——即宿主列表回退位那一句；断言是 `textContent` **全等**，多一个
元素（哪怕一行空话）都会红。

## 3) 零第二入口 / 设置弹窗面零聚合页条目（断言原文）

两包同一形态（ui-plus `:280-291`，prompt-hub `:273-284`）：

```ts
    const first = registerSettingsCard(harness.ctx)
    // 宿主 keyed 槽对同 key 第二条注册直接抛错：去重必须在注册器里完成，第二次不得再落条目。
    const second = registerSettingsCard(harness.ctx)

    // 注入面白名单**等式**：恰一条按包配置槽。设置弹窗面的聚合页槽若被注入，等式立刻失败；
    // 聚合槽名不写出来（`R-1-CL-SLOT-1`），「零聚合页条目」由这条正面等式覆盖。
    expect(harness.injected).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
    // 注册面：恰一条，槽名 = 按包配置槽（聚合页条目不在这个槽上）。
    expect(harness.registered).toHaveLength(1)
    expect(harness.registered.map((entry) => entry.meta.name)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])
```

为什么这是「零第二入口」的完整判据：注入面是**正面等式**（不是「不含某个名字」那类恒真断言）——
同一 ctx 上凡是注入第二个配置类槽，等式立刻失败；注册面同样按「条数 = 1 且槽名 = 按包配置槽」判，
聚合页条目要么另开槽（注入等式红）要么挤在同 key（宿主 keyed 槽抛错 → 注册器去重后仍只有 1 条，
但若绕过注册器直接多注册一条，条数断言红）。聚合槽名不写出来：`R-1-CL-SLOT-1` 管 tests，
两包需要的槽常量全部 import 共享包（`PLUGINS_BUNDLE_CONFIG_SLOT`）。

## 4) 卡片不解构宿主注入对象：源码扫描面与命中数

扫描面（**卡组件源码全文**，含注释；判定为整词 `\bview\b` / `\bform\b`，大小写敏感——
`SettingsForm` 这类类型名不算命中）：

| 文件 | 为什么在扫描面内 | `view` 命中 | `form` 命中 |
| --- | --- | --- | --- |
| `packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx` | 本包卡组件本体 | **0** | **0** |
| `packages/dsh-prompt-hub/src/client/components/settings/prompt-hub-settings-card.tsx` | 本包卡的声明面（字段表 / 根标记 / 两枚文案键） | **0** | **0** |
| `packages/dsh-plugin-shared/src/client/components/settings/boolean-only-settings-card.ts` | prompt-hub 的卡体**实际实现**（共享工厂 `createBooleanOnlySettingsCard`） | **0** | **0** |

扫描面**不含**：注册点 `settings/register.ts`、共享包装 `settings/plugin-config-page.tsx` 与
`behaviors/plugins-config-slot.ts`——`view` / `form` 的判读合法地落在那里（卡吃的是派生后的
`{ state, actions, t }`）。这一点有正控用例钉住：同一对正则在同一份包装层源码上命中
（`impl-11.1-scan.log` 里 6 处：`view` 5 处 + `form-model.ts` 1 处，grep RC=0），所以「卡内 0 命中」
不是正则写歪导致的空断言。

用例内还有两道防恒真：

- **判据自检**：`'function Page({ view, form }: Props) { return [view, form] }'` 必须被同一对正则命中；
- **读面自检**：每个扫描文件必须先命中它的卡内独有标记（ui-plus `data-ui-plus-settings-card`；
  prompt-hub `createBooleanOnlySettingsCard` / `export function createBooleanOnlySettingsCard`），
  再加一条 `cwd` 就是本包根（读 `package.json` 的 `name`）——路径基准跑偏时先在这里红，而不是
  让后面的「0 命中」对着空读面通过。

另附一条同题材判据：卡文件不认识包名 / 命名空间（`expect(card).not.toContain(PACKAGE_NAME)` /
`not.toContain(NS)`），钉住「注册点持有映射、卡不另开取数入口」。

## 命令读数（本票实测，原始输出见 EVIDENCE）

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-ui-plus test` | **RC=0**，`Test Files 15 passed (15)`、`Tests 222 passed (222)`（基线 14 / 214 → +1 文件 +8 用例） | `impl-11.1-acceptance.log` |
| `pnpm -C packages/dsh-prompt-hub test` | **RC=0**，`Test Files 22 passed (22)`、`Tests 561 passed (561)`（基线 21 / 553 → +1 文件 +8 用例） | 同上 |
| `pnpm -C packages/dsh-ui-plus typecheck` | **RC=0**（`tsc --noEmit` 无诊断） | `impl-11.1-typecheck.log` |
| `pnpm -C packages/dsh-prompt-hub typecheck` | **RC=0**（同上） | 同上 |
| `pnpm exec oxfmt --check` 3 改动文件 | **RC=0**，`All matched files use the correct format.` | `impl-11.1-lint.log` |
| `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings` 3 改动文件 | **RC=0**，无输出 | 同上 |
| `pnpm check:repo` | **RC=1**，**1 处**：`packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14` | `impl-11.1-check-repo.log` |
| 同上（本票三处改动全部撤出后的基线） | **RC=1**，同样那 **1 处** | `impl-11.1-check-repo-baseline.log` |
| `view`/`form` 源码扫描（3 文件） | 各 **0 命中**（grep RC=1）；正控包装层 6 命中（RC=0） | `impl-11.1-scan.log` |
| 新用例内槽名字面量扫描 | **0 命中**（`'(plugins|settings|conversation|sidebar|heaven)…'` 一条不中，grep RC=1） | 同上 |

`check:repo` 的红不是本票引入：撤出本票全部改动后读数同样 RC=1 / 1 处，违规点是
`dsh-figma-mcp/src/shared/config.ts`（该包在本轮 spec 里的在途改动，不属本票边界）。
**本票对其零新增**（两包 tests 面与 `dsh-plugin-shared/README.md` 都未新增 `R-2-CM-SHARE-4` 违规）。

## 边界与疑点

1. **`check:repo` 基线即 RC=1**（见上表）：票面的「仍 RC=0」在本 worktree 当前状态下不可达，
   原因是 `dsh-figma-mcp/src/shared/config.ts` 的 `R-1-CM-RT-14`（版本常量导出位）。本票以
   「与基线逐处相同、零新增」作为通过口径，并把基线读数落盘。若上游要求 `check:repo` 全绿，
   该处属 figma-mcp 的承接票，不在本票可动范围。
2. **为不新增 `R-2-CM-SHARE-4` 违规，两处断言刻意不 import 共享包的两个导出**：
   `SETTINGS_PLUGIN_ITEM_SLOT`（设置弹窗聚合页槽）与 `CONFIG_PAGE_KEY`（框架文案键表）。
   该规则把 `packages/*/tests/**` 也算作「消费方」，共享包 README 的使用方清单尚未登记这两包；
   新增 import 会让 `check:repo` 多两条清单不一致，而清单在 `dsh-plugin-shared/README.md`（不在本票边界）。
   替代方案：摘要文案的期望值取**本包字典**的通用描述键（`KEY.description` / `KEY.settingsDescription`），
   聚合页零条目由注入面**正面等式**覆盖。**疑点（建议归 11.2 / 共享包 README 收口）**：若日后再有
   包引用这两个导出，`R-2-CM-SHARE-4` 的使用方清单需同步登记 `dsh-ui-plus`、`dsh-prompt-hub`。
3. **prompt-hub 替身面的新增不是本票越界**：`SettingsForm` 属「渲染整页才需要」的替身，6.2 回执已明确
   交接；本次只在 `tests/stubs/ui-primitives.ts` 内加实现，语义与 ui-plus 同名替身一致（`available`
   闸门 / 只读提示 / 页脚唯一保存键）。替身仍**未补** `SettingsValueField` / `SettingsSecretField`：
   本包与 ui-plus 的卡都不渲染宿主值字段 / 凭据控件，按「随票据增长、只镜像实际加载到的面」收敛。
4. **本票不重复 6.x 的 meta 断言**：注册项的 `key` / `locale` / 无 `order` 一律不在本票断言里（那三条
   在 6.1 的 `register.spec.ts` 与 6.2 的 `index.spec.ts`）；本票对注册面只判「注入条数 = 1、注册条数 = 1、
   槽名 = 按包配置槽」，且用例注释写明这处分界。
5. **`view` 两个分支的驱动方式是注入面真渲染，不是单元拆函数**：两包都从真实注册入口取组件，`t` 用
   本包字典查表（缺键回退键名）。因此语言切换带来的差异也会在这里显形（标签断言取 `zh` 真值，
   卡若改字典即红）。
6. **未覆盖面（属其它票）**：注册项 meta、保存载荷、两面互不写入（6.x）；命名空间不可用 →
   默认值回退分支（`DefaultValuesPage`，3.x / 4.x）；旧槽名 / 聚合面静态零命中（11.2）。
