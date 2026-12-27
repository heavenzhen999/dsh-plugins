# 调研日志：20261205-config-migration-tail

## 范围与方法

- **类型**：既有系统扩展（配置页迁移收尾批），按 `design-discovery-light.md` 执行：聚焦集成点、既有范式与兼容性，不做外部调研（无新依赖、无外部 API）。
- **读入的上下文**：`requirements.md`（12 条）、`.kiro/specs/20261203-config-migration-mid/{requirements,ui-design,tasks}.md`、`.kiro/specs/20261125-spec-plugin-config-unified/ui-design.md`、`.kiro/specs/20261204-client-config-gate/requirements.md`、`docs/standards/2-client-配置页形态.md`、`docs/standards/2-client-设计稿.md`、`docs/todo/` 四份登记簿。
- **代码勘察**：三路只读子代理，结论落 `notes/research-01-codebase.md`、`notes/research-02-debt.md`、`notes/research-03-std.md`。
- **咨询的技能与指引**：`session-hygiene`、`kiro-heaven-custom`（本仓覆盖层）、`.kiro/settings/rules/design-{principles,discovery-light,synthesis,review-gate}.md`、`.kiro/settings/rules/ui-design-gate.md`。

## 关键发现

1. **迁移面只剩两张卡**：六包已走 `registerBundleConfigPage`；仍走 `registerPluginsSettingsCard` 的只有 `dsh-ui-plus`（2 字段：`modelBadge` 三值 + `enabled` 布尔）与 `dsh-prompt-hub`（1 字段 `promptButtonEnabled`）。聚合层四文件（405 / 118 / 65 / 24 行）的生产消费方也只有这两包。
2. **共享注入面已足够承接两者**：`ConfigFieldSpec` 已含 `boolean` / `select` 七形态，`SettingsFieldRow` 已原生渲染布尔、下拉与多行并自带标签 / 说明 / 常驻复位；末两包不需要新的字段组件，只需注册点与卡面改形。
3. **删聚合层是四处机械连带**：seat 模块（聚合注册 + 卡序表 + 聚合 Tab 字典）、四个聚合层文件、共享桶导出与 `classes.ts` / `css-modules.d.ts` 的引用、`shell-css-consistency.spec.ts` 的 `SHARED_MODULES`（三份 → 两份）。
4. **票面读数与现状不一致**：B5 现测 11px×14 / 15px×2 / 14px×3 / 6px×9 / 999px×4（票面 6/1/4/14/6），且 cost-panel `--dcp-*` 私有刻度解析后另有 10px×5 / 6px×4 / 999px×1；字号 / 圆角条款已重排为 `R-2-CL-DESIGN-9` / `-10`；A9 / A10 / D5 的实际登记出处是 `20261026-规范落地差距.md` §12.2、`20261119-cost-panel-config.md`、`20261203-配置页迁移差异.md`。需求已按实测写，不照抄票面数字。
5. **CFG-19 在两包口径不同**：`dsh-open-design-mcp` 四动作（挂载 / 保存 / 启用 / 清除）已齐；`dsh-figma-mcp` 只有挂载 + 测试后各一次，且本包无清除动作（`R-2-CL-CFG-17` 已把它列为无连接参数的合法例外）。
6. **四屏来自统一项 spec**：`SC-04` / `SC-08` / `SC-10` / `SC-15` 的屏定义在 `20261125-spec-plugin-config-unified/ui-design.md`，稿子在 Open Design 项目 `dsh-plugins`（`04-ui-plus.html`、`08-prompt-hub.html`）；稿子节点与本批形态一致（ui-plus 的徽章档位已是下拉、启用是开关）。

## 设计综合

### 泛化

- 「末两包迁入按包槽」与「已迁六包」是同一底层问题：**注册点四件套（包名、命名空间、字段表、卡）→ 宿主槽**。本批不新增抽象，复用 `registerBundleConfigPage` 与 `SettingsFieldRow`；两张卡只是字段表内容不同。
- 「CFG-11 说明位」与「CFG-19 重拉」都不是新机制：前者复用字段行的 `hintKey` 取词通道，后者复用卡片对 `state.saving` 的观察（ODM 已有范式）。

### 自建与采纳

- **采纳**既有共享字段行 / 注册器 / 宿主字段类，不自建字段组件（自建会违 `R-2-CL-CFG-14` 的字段类一套）。
- **采纳** `20261125` 的四屏稿子作为事实源，不重画；本批只在自己的 UI 契约里把四屏落成可判的核对要点。
- **自建**的只有：两张卡的字段表（`fields.ts`）、ui-plus 的「启用为假」说明键，以及 cost-panel 一处端点对齐。

### 简化

- 不给末两包新建独立注册文件（既有 `register.ts` 就地改）；不新增共享 CSS（D-04 的字段行 CSS 属另立 spec）；不引入新依赖、不改宿主。

### 关键设计决定

| # | 决定 | 理由 |
| --- | --- | --- |
| D1 | 卡面吃 `ConfigCardProps { state, actions, t }`，删两张卡的座位包装组件 | 注册器已在注册点做注入面映射（`R-2-CL-CFG-4`） |
| D2 | ui-plus 的「启用为假」说明位由卡按**草稿**选择 `hintKey`（常态键 / 假态键），不改共享字段行 | 共享行只接受一条 `hintKey`；改共享行会牵动六包与 D-04 的守卫面 |
| D3 | A9 用接口计算属性键 `[NS]` 收口第二处字面量；仍不可行时退回「单段常量 + 类型推导」并在任务卡记录判定读数 | 条款要求「全包单一常量」；`declare module` 的键支持字面量类型常量 |
| D4 | A10 用 `ConfigSchema.parse(config ?? {})` 取代 `config ?? ConfigSchema(defaultConfig)`，删 `defaultConfig` 导出 | 默认值只留 schema `.default(...)`，与 `R-1-HS-CFG-5` 的违规示例对齐 |
| D5 | D5 让 `/state` 改调 `buildInstanceViews`，并补「两端口逐字段相等」用例 | 单一数据来源 + 可复算判据 |
| D6 | figma 重拉=挂载 / 保存落定 / 启用切换三处；清除子句按 `R-2-CL-CFG-17` 同类例外豁免并写入 UI 契约 | 本包无清除动作，补按钮会新造结构 |
| D7 | B5 先删 cost-panel `:root` 私有刻度，再按解析值把使用点收敛到宿主档位；不新增包内刻度 | 字面量 grep 漏掉变量刻度，按基线条款「按解析值判」 |
| D8 | 版本：行为形态变更走 minor（ui-plus 0.6.0 / prompt-hub 0.2.0 / shared 0.4.0 / cost-panel 0.14.0 / figma 0.6.0 / session-notification 0.9.0），纯取值收敛走 patch（git-worktree 0.15.1 / open-in-editor 0.13.1 / open-design-mcp 0.2.1） | 与既有发版惯例一致；shared 删导出属破坏性变更 |

## 风险与缓解

- **中间态红**：删聚合层时共享包导出先消失、两包引用随后改，包级测试会短时红。缓解：同一条提交内先改两包再删共享面，提交说明写明承接（`docs/规范维护.md` 6.4）。这与 mid 批的「逐票提交」不同：本批收尾面小，压成一次提交更安全。
- **稿子与说明位**：稿子里没有「启用为假」的说明句（只有常态 hint）。缓解：该句是行为面文案（需求 3），稿子按既有字段行几何画即可；差异登记 `docs/todo/` 并在下一次稿子轮次补画。
- **守卫面**：`SHARED_MODULES` 三份 → 两份是删壳的机械后果；D-04 另立 spec 时会把它扩成三份，两处需按先后落地。
- **版本 lockstep 漏点**：九个包各自有 5–6 个点位；缓解：任务卡逐包列点位，改版前 `grep -rn` 复核（含根 `README.md`）。
