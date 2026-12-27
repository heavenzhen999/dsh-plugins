# 调研与设计决策：20261203-config-migration-foundation

## 概要

- **功能**：`20261203-config-migration-foundation`
- **调研范围**：扩展（既有系统）——以集成为中心的轻量发现，三路取证：宿主按包配置槽契约、共享包聚合形态现状、三个包的配置面现状与已登记偏差。
- **关键发现**：
  1. `plugins.bundle.config` 不传 `form`（`PluginManagerPage.tsx:822`），包级配置页唯一的数据通道是注册点自建 `SettingsFormModel`（`ctx.configForms.get(ns)`），范例 `client-ui-cot-translation/src/client/mount.ts:81-83`。
  2. 宿主字段复位按钮以 `overridden` 为外层条件（`settings-form/fields.tsx:79-93`），与 `R-2-CL-CFG-8`「按钮常驻、默认态禁用」不相容；字段类 CSS Module 无导出面，跨包 import 被客户端打包门禁拒（`packages/client/tsdown.client.ts:848-864`）。
  3. 配置命名空间（profile 条目 id）与按包槽 key（npm 包名）不是同一个字符串，两者需在注册点显式映射；沿用原命名空间即无数据搬迁。
  4. 行开关关闭后该包 `plugins.bundle.config` 条目随 browser half 一起消失（`ui-plugin-manager/README.md:151`），停用态只能按组件级快照判定。
  5. 现状偏差实测：open-design 保存写 `enabled: true`（`open-design-mcp-settings-card.tsx:204`）、测试用已保存值（`card-api.ts:120-126` 空 body）、启用开关与保存按钮同行（`:344-379`）；cost-panel 新增实例弹窗内联在设置卡 `.card` 内（`cost-panel-settings-card.tsx:513-524`）；session-notification 音量是 `range` 滑块（`notifications-section.tsx:238-247`），不在 CFG-12 的八形态内。

## 调研日志

### 宿主按包配置槽契约

- **背景**：设计要确定三包各自的注册槽、key 形态、注入面与数据通道。
- **参考来源**：`~/Workspaces/deepseek-harness/packages/client/ui-plugin-manager/src/client/slot-contract.ts:26-31`、`:159`、`:167`、`:190-195`；`PluginManagerPage.tsx:819-825`、`:1565-1568`；`ui-settings/src/client/config-form-types.ts:8-31`、`:55`；`ui-primitives/src/settings-form/*`。
- **发现**：
  - 两槽均 `kind: 'keyed'`、`scope: 'root'`、`owner: PluginConfigViewProps`；bundle 槽 key = 包名，row 槽 key = `<包名>#<rowId>`（`config-ledger.ts:36`）。
  - `PluginConfigViewProps = { view: 'summary' | 'page'; form?: ConfigPageForm }`；`form` 只在 `plugins.item` 与 `plugins.row.config` 注入，bundle 槽为 `undefined`。
  - `ConfigPageForm = { state: ConfigFormSnapshot; mutate(ops, expectedRevision?) }`；快照字段 `status` / `value` / `base` / `user` / `revision` / `writable`，`user` 存在即已覆盖。
  - `SettingsForm` 自带底部操作行、失败文案左置、卸载丢弃草稿；`SettingsValueField` 为受控纯展示（`text` / `onEdit`），`overridden: false` 只跳过 badges 块，其余照常。
  - 宿主导出面含 `Button`（variant `primary|ghost|outline|toolbar`）、`Switch`、`Checkbox`、`Input`、`Tag`、`StateDot`、`Modal`。
- **影响**：注册点必须自建 model 并做注入面映射；字段复位需自绘常驻按钮；结构元素（按钮、标签、状态点、弹窗）改取宿主组件。

### 共享包聚合形态现状

- **背景**：要判断「新路径可用、旧聚合 Tab 保留」的中间态在代码上是否成立。
- **参考来源**：`packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx`、`components/plugins-settings-tab.tsx`、`behaviors/plugins-settings-seat.ts`、`contracts/slot-names.ts`、`index.ts`。
- **发现**：
  - `SettingsCardShell` 只渲染折叠壳 chrome（`.shell` / `.header*` / `.body` / `.loading`）；字段行由 `components/setting-row.tsx` 承载；字段、复位、徽章、保存行全在卡内自绘，宿主类零引用。
  - 注册链 `registerPluginsSettingsCard(ctx,{id,order,localeNs,scope,card,tab})` 注入面固定 `{scope}`；子槽声明挂在聚合 Tab 条目的 `children` 上。
  - 聚合 Tab 无独立注册方，唯一注册方是「先到的消费包」调 `ensurePluginsSettingsTab`，故保留 Tab 不需要新开关：只要还剩一个包走旧路径它就在。
  - 容器不筛条目（`plugins-settings-tab.tsx:63` 无条件渲染全量），同一包新旧都注册会在两处重复出现。
- **影响**：中间态成立，但每包切换必须「卸旧 + 接新」原子完成；旧导出全部保留到末批。

### 三个包的配置面与已登记偏差

- **背景**：确定每包要搬什么、偏差修在何处、版本点位在哪。
- **参考来源**：`dsh-cost-panel/src/client/components/settings/*`、`dsh-open-design-mcp/src/client/components/settings/*`、`dsh-session-notification/src/client/components/settings/notifications-section.tsx`、`src/shared/config.ts`、`src/shared/types.ts`。
- **发现**：
  - cost-panel 配置项：刷新频率（下拉六档）、实例名（单行）、限制模式（两档段控）、三窗口阈值（数字）、额度类型与状态点（只读）；实例持久字段 `id / label / sourceProviderId / kind / thresholds{rolling|weekly|monthly MinAvailablePercent}`；实例 CRUD 走 REST，列表由单例 store 持有。
  - open-design 配置项：`rawConfig`（多行原文）、`enabled`（布尔）；状态五支映射 `idle|off|warn|ok|fail` 到四档渲染色，徽章与状态点都自带色载体。
  - session-notification 配置项：`volume`（滑块）与三行 `EventRow.enabled`（布尔），写走 `commit` / `commitPath` 深路径。
  - 三包均无「恢复默认」按钮、无「已覆盖」徽章。
- **影响**：cost-panel 的限制模式段控与 session-notification 的音量滑块都要换形态（CFG-12）；实例 CRUD 的数据源不动，只改渲染归属与字段形态。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| A 每包各自接槽 | 三包各写注册点与字段行 | 零共享抽象 | 字段行与复位按钮三份实现，几何漂移必然 | 否决 |
| B 共享包出注册器 + 字段行 | 共享包新增按包槽注册器与字段行组件，三包只声明字段规格 | 复位与几何一处改；注册点映射集中 | 共享包新增面要活到末批之后 | 选定 |
| C 等宿主提供常驻复位 | 停手等宿主改 | 无自绘件 | 阻塞整条迁移链 | 否决 |

## 设计决策

### 决策：包级槽 + 注册点自建 model

- **背景**：bundle 槽不传 `form`，卡需要一个可保存的 model。
- **考虑过的备选**：① 改用 `plugins.item`（有 form，但 CFG-1 只认两处按包槽）；② 用 `plugins.row.config`（需要伪造行 id，且三包都不是单行配置）。
- **选定的做法**：三包统一注册 `plugins.bundle.config`，key 取包名；注册点从 `ctx.configForms.get(ns)` 取 scope，`new SettingsFormModel(scope, specs)`，把 model 派生出的 props 交给卡。
- **理由**：CFG-1/CFG-3 只认这两处槽；包级槽的渲染位置正好是「描述之后、行列表之前」。
- **取舍**：得自己管 revision 与保存失败文案（宿主 `SettingsForm` 已代管大部分）。
- **后续事项**：model 的 `baseline.revision` 只在首次编辑时抓取，长开页面后保存可能撞 revision 冲突，需要失败提示。

### 决策：复位按钮自绘、字段三件套仍取宿主组件

- **背景**：CFG-8 要求按钮常驻且默认态禁用；宿主 `SettingsValueField` 只在 `overridden` 时渲染复位。
- **考虑过的备选**：① 复用宿主复位（默认态无按钮 → 违规）；② 自绘整个字段行（字段类无导出面，几何必漂）。
- **选定的做法**：字段行 = 宿主 `SettingsValueField`（固定 `overridden: false`，抑制宿主 badges 块）+ 同级自绘复位文字按钮（宿主 `Button` variant `ghost` size `sm`），`disabled` 由「取值是否等于默认值」算。
- **理由**：既保住 CFG-14 的字段类归属，又满足 CFG-8 的常驻与禁用态；顺带满足 CFG-10（不出现覆盖徽章）。
- **取舍**：复位按钮不是宿主 settings-form 的原生位，几何由共享包 CSS 用 `--dsw-*` token 自持。
- **后续事项**：宿主若日后导出字段类或提供常驻复位变体，本决策可回收。

### 决策：命名空间沿用 profile 条目 id

- **背景**：需求 3 要求旧配置仍读得到。
- **选定的做法**：注册点继续用各包现有 NS 常量（profile 条目 id）取 `configForms`；槽 key 用包名；两者在注册点一个函数里显式映射，不做数据搬迁。
- **理由**：现状配置本就存在该命名空间下，保持即零搬迁、零丢失；`status === 'unavailable'` 时按需求 3.4 回退默认并提示。
- **取舍**：`NS` 与槽 key 不同名，读代码时容易误用，故只在注册点出现一次映射。
- **后续事项**：profile 条目 id 变更（用户改名）时 `unavailable` 的提示文案要能指向「条目 id 变了」。

## 风险与缓解

- 宿主 `ConfigFormSnapshot.status` 为 `unavailable`（宿主裁剪 ui-settings 或命名空间不存在）→ 卡渲染只读空态并给出范围说明，不抛错（现状 fail-open 守卫保留）。
- 停用态全链路不可达（行关闭即条目消失）→ 需求 7.5 只在组件级满足，差异登记 `docs/todo/`。
- 逐包切换若漏摘旧注册，同一配置页在聚合 Tab 与包详情页各出现一次 → 每包一次提交内完成「卸旧 + 接新」，并在包测试里断言旧注册点零命中。
- 滑块改数字输入后取值范围校验必须在草稿层做（0–100），越界不进草稿。

## 参考资料

- `.kiro/specs/20261125-spec-plugin-config-unified/requirements.md`、`ui-design.md`、`research.md` — 条款落地与 19 屏清单的事实源。
- `docs/standards/2-client-配置页形态.md`（`R-2-CL-CFG-1`–`24`）、`docs/standards/2-client-设计稿.md`（`R-2-CL-DESIGN-7`–`12`） — 判定真源。
