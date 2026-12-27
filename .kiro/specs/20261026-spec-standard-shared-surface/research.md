# 调研与设计决策：spec-standard-shared-surface

## 概要

- **功能**：`spec-standard-shared-surface`
- **调研范围**：扩展（既有仓库的跨包共享面收敛；非 greenfield）
- **关键发现**：
  1. `R-1-CL-SLOT-1` 的判定器（`check-repo.mjs` 的 `slots` 段）只登记 4 条槽名，且**按路径整文件豁免** `slot-contract.ts`；实测只有 3 处命中，但仓内实际存在 **9 条槽名 × 23 处源码字面量**（含 6 条从未被检测的上游官方槽）。
  2. `R-1-CL-I18N-1` 的判定器只读 `export const NS = '<字面量>'` 的正则，故 `dsh-figma-mcp`（`NS = ENTRY_ID`）不被检测；两个违规包各自另持一份「条目 id」常量才让设置表单可用——**命名空间在包内有第二份**，其中 `dsh-open-in-editor` 的那份还出现在槽注册 meta 的 `locale` 字段与函数形参类型里（共 4 处）。
  3. `R-1-CM-TYPE-6` 的三处越界按对象性质分属两条不同落点：`fmt` / `messageOf` 是**运行期函数**，受 `R-2-CM-PKG-1`（`src/shared/` 只放类型与常量）约束**不能进 `src/shared/`**，只能经共享包**入口**取值；`MAX_CACHE_IDS` 是**常量**，进本包 `src/shared/`。
  4. `dsh-git-worktree` 的 `NS` 改名会命中一处**运行期断点**：`client/fork-entry-menu.ts` 的 `ctx.locale.bind('dsh-git-worktree')` 是代码里的旧 NS 字面量，改名后 bind 落到未注册命名空间 → fork 菜单文案静默回落 key 原文。

## 调研日志

### [实测基线：三段读数]

- **背景**：需求与设计都要以实测读数而非推断为依据；roadmap 已给出粗口径（`TYPE-6` 3、`SLOT-1` 3、`I18N-1` 2），需在 worktree 内复核并补出分母。
- **参考来源**：`node scripts/check-repo.mjs slots locales imports`（只读门禁）。
- **结论**：
  - `slots`：`R-1-CL-SLOT-1` 3 处 / 3 文件——`dsh-git-worktree/src/client/index.ts`、`dsh-open-in-editor/src/client/components/menu/open-in-app-menu.tsx`、`.../menu/register.ts`。
  - `locales`：`R-1-CL-I18N-1` 2 处 / 2 文件——`dsh-git-worktree`（`NS='dsh-git-worktree'` vs id `heavenzhen999-dsh-git-worktree`）、`dsh-open-in-editor`（`NS='open-in-editor'` vs id `heavenzhen999-dsh-open-in-editor`）。
  - `imports`：`R-1-CM-TYPE-6` 2 处 / 1 文件——`dsh-plugin-shared/src/client/settings-card-shell.tsx:3,4`。
  - 附带盘点（判定器盲区）：全仓 `packages/*/src` 的槽名引用共 23 处代码行（含 `slot-contract.ts` 之外的 6 条官方槽），别名常量 3 个（`OPEN_MENU_SLOT` / `NATIVE_WS_ROW_MENU_SLOT` / `ASSISTANT_STEP_SLOT`）。

### [判定器实现细节：为什么要区分「注册点」与「合并键」]

- **背景**：brief 要求「把 `SLOT-1` 的命中位置逐个人工核对，区分注册点传字符串与 `declare module` 的模块合并键」。
- **参考来源**：`scripts/check-repo.mjs:286-300`（`checkSlots`）、`docs/standards/1-client-注册与槽位.md` 的 `SLOT-1` 与 `SLOT-6`。
- **结论**：
  - `checkSlots` 遍历 `srcFiles(pkg)`，**先剥离 `/* */` 与 `//` 注释**，再用 `['"\`]literal['"\`]` 匹配 `SLOT_LITERALS` 的 4 条；`slot-contract.ts` 按路径 `continue` 整文件跳过；shared 包整包跳过。
  - 故 `slot-contract.ts` 里的 `'settings.plugin.item'`（合并键）**天然不在判定面**，而同一字符串若出现在注册点则必被判。3 处命中全部是**注册点或包内常量**，无一处是合并键。
  - 由此定下设计口径：**注册点与类型位置改常量；`declare module` 的合并键保留字面量**（`SLOT-6` 管辖）；测试里的字面量保留作**钉值**（判定器不扫 `tests/`，且改成引用常量会让「常量被改错」失去防护）。

### [命名空间逐包核对]

- **背景**：需求 2 要统一十个包的 `NS` 形态，必须先知道谁不合规、谁有第二份常量。
- **参考来源**：`packages/*/src/client/locales.ts`、`packages/*/cordis.patch.yml`、`packages/*/src/index.ts`。
- **结论**：

| 包 | `NS` 形式 | 与 patch id 一致 | 第二份命名空间常量 |
| --- | --- | --- | --- |
| cost-panel / session-notification / ui-plus | `heavenzhen999-dsh-*` 字面量 | 是 | — |
| figma-mcp | `ENTRY_ID`（间接引用） | 是（判定器不检测此形态） | 无 |
| git-worktree | `dsh-git-worktree` | **否** | `SETTINGS_ENTRY_ID` |
| open-in-editor | `open-in-editor` | **否** | `OPEN_IN_EDITOR_NS` + `menu/register.ts` 的 `locale: 'open-in-editor'` ×2（字段类型 + 形参类型） |
| plugin-shared | `PLUGINS_SETTINGS_TAB_NS`（席位文案 NS） | 不适用（无 patch 文件） | 无 |

- **影响**：`dsh-git-worktree` 无 `LocaleNamespaceMap` 合并（`bind(NS)` 结果被收宽），故该包无类型键需同步；`dsh-open-in-editor` 有合并键，**必须同批改**且判定器看不到。

### [兼容性核对：改 `NS` 会不会让既有用户配置读不到]

- **背景**：brief 要求评估「已存在用户配置落在旧命名空间下」的后果，并按 `docs/limits/<pkg>.md` 的取值口径登记。
- **参考来源**：两个包的 `src/client/index.ts` 现状 + `docs/standards/1-host-配置与设置.md` 的 `CFG-4`（命名空间 = 条目 id）+ `cordis.patch.yml`。
- **结论**：**零配置迁移**。两个包改造前**已经**用条目 id 取设置表单（`SETTINGS_ENTRY_ID` / `OPEN_IN_EDITOR_NS`，值都是长名），本次删的是这两个常量本身、改用的 `NS` 同值；`cordis.patch.yml` 一字不动，故配置存储键不变。旧短名的历史后果（v0.12.0 之前的 `dsh-git-worktree` 命名空间）是**既有**的事，只在 limits 文档补登记，不属本次引入。
- **落点**：`docs/limits/git-worktree.md`、`docs/limits/open-in-editor.md` 各加一行，后果取值 **静默失效**（`configForms.get` 取不到 scope → 卡按 fail-open 早退，不报错）。

### [越界对象的三分法]

- **背景**：三处 `client`→`host` 越界需要给出「下沉到哪、原文件怎么改、谁跟着改」。
- **参考来源**：`docs/standards/2-common-插件包骨架.md` 的 `PKG-1`（`src/shared/` 只放类型与常量）、`1-common-类型与依赖.md` 的 `TYPE-6`。
- **结论**：

| 对象 | 性质 | 可否进 `src/shared/` | 选定落点 |
| --- | --- | --- | --- |
| `fmt`（`host/text.ts`） | 运行期函数 | 否（`PKG-1` 禁运行期逻辑） | 共享包**入口**（client 侧自引用 `@heavenzhen999/dsh-plugin-shared`） |
| `messageOf` / `openErrorMessage` …（`host/error-message.ts`） | 运行期函数 | 否 | 同上 |
| `MAX_CACHE_IDS`（`host/routes.ts`） | 数值常量 | 是 | 本包 `src/shared/protocol.ts`（跨半区契约既有单点） |

- **否决的替代方案**：把 `fmt` / `messageOf` 搬进 `src/shared/`——虽能过 `PKG-1` 的静态判定（无 `.tsx` / `react` / `node:`），但违反条款语义并给后来者立坏先例；把 `MAX_CACHE_IDS` 放进共享包——只被本包两半区使用，会给全仓增加无第二消费方的导出（并触发 `SHARE-4` 的伴随义务）。

### [自引用解析风险与预演设计]

- **背景**：`dsh-plugin-shared/src/client/**` 要在共享包内部引用自己的包名；该包 `tsconfig` 是 `moduleResolution: bundler` + `exports` 两键。
- **参考来源**：仓库现状 + 既有先例（九包 `client` 半区早已值 import `@heavenzhen999/dsh-plugin-shared` 的 `fmt`；`src/version.ts` 头注显式声明「host 入口同时被 client 半区值 import」）。
- **结论**：TS 与 vite 均支持 `exports` 自引用，但**本 worktree 无 node_modules/typescript**（只有 `oxlint` / `oxfmt`），无法在规划期实测 → 设计把它降级为**任务 1.2 的预演**（临时加一行 type import 跑 tsc + vitest），并把「两道都不过则停下报告、不改 `PKG-1`、不新增出口」写成停止条件。

### [共享面出口与镜像例外]

- **背景**：`SLOT-6` 与 `SHARE-2` 已把 8 份 `slot-contract.ts` 与 3 份 `css-modules.d.ts` 登记为逐字镜像例外；`SHARE-3` 固定共享包只有两个出口。
- **结论**：本 spec 不改镜像文件、不新增出口。

## 设计决策与取舍

| 编号 | 决策 | 取舍理由 | 否决的替代 |
| --- | --- | --- | --- |
| D1 | 新建 `client/slot-names.ts` 承载**全部 9 条**字面量，两个既有模块改为 re-export | 条款要求「槽名字面量唯一来源是那张表」；字面量留三处则表不是真源 | ①只登记官方槽、自有槽留原地（表非真源）②官方槽塞进 seat / settings-slot（语义错位） |
| D2 | 官方槽常量命名 `<位置大写下划线>_SLOT` | 与既有 `SETTINGS_PLUGIN_ITEM_SLOT` 同族，一眼可辨归属 | 用对象表 `SLOT_NAMES.x`（`typeof` 类型实参写法变长、与既有风格断裂） |
| D3 | 合并键保留字面量，与常量靠钉值 spec 咬合 | `declare module` 的键是类型座位；`SLOT-6` 按路径豁免已承认该分工 | 把合并键改成常量表达式（无既有先例，且让镜像比对失去可读性） |
| D4 | 纯函数走包入口自引用、常量走 `src/shared/` | `PKG-1` 对 `src/shared/` 的对象有硬约束 | 函数进 shared（违条款语义） |
| D5 | 删除包内三个槽名别名（不保留同值再导出） | `SLOT-1` 明文禁「本地别名」 | 保留别名并指回共享包（等价于两套名字） |
| D6 | 删除 `SETTINGS_ENTRY_ID` / `OPEN_IN_EDITOR_NS`，`NS` 升为唯一命名空间常量 | `I18N-1` 明文禁「包内第二份命名空间字符串」 | 两常量保持同值（永远靠人肉 lockstep） |
| D7 | 不改 `cordis.patch.yml` 的条目 id | 改 id = 配置存储键变化 = 真实用户配置迁移；而改 `NS` 取值即已满足条款 | 把 `NS` 改成短名（则设置表单取不到 scope） |
| D8 | 覆盖率不足的 6 条官方槽名不扩判定器，用清单类 grep 兜底 | roadmap 明令「不新增条款、不改判据」 | 扩 `SLOT_LITERALS`（越界改判定逻辑） |

## 风险与未决

| 编号 | 风险 | 现状 | 处理 |
| --- | --- | --- | --- |
| R1 | 共享包自引用解析（tsc / vitest） | 规划期无法实测（无 typescript 依赖） | 任务 1.2 预演；两道都不过 → 停止并报告 |
| R3 | `checkLocales` 只认字面量形态，`figma-mcp` 的 `NS = ENTRY_ID` 永不检测 | 既有盲区 | 本 spec 不扩判定器；在设计里显式登记 |
| R4 | 6 条官方槽名不在 `SLOT_LITERALS` | 既有盲区 | 清单类 grep（验收 ④）+ 提交说明留数 |
