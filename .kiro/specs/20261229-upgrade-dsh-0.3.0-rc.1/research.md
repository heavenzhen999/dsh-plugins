# 差距分析：20261229-upgrade-dsh-0.3.0-rc.1

> 日期：2026-12-29 ｜ 需求状态：`requirements-generated`（尚未获用户批准，按技能规则继续分析）
> 分析方法：按 `.kiro/settings/rules/gap-analysis.md` 执行；依据为 `brief.md`、`requirements.md`、当前仓库代码与工作区配置，以及前序临时副本预演结果（typecheck / build / 真实 0.3.0-rc.1 CLI 启动冒烟）。
> 上下文警告：`.kiro/steering/` 仅有 `roadmap.md`，缺少 `product.md` / `tech.md` / `structure.md`；以下分析基于仓内规范、roadmap、需求文档与实际代码。

## 1. 分析摘要

- 需求 1、3、6 的差距是**确定性清单**：9 个包的 `engines`、依赖区间、锁文件、旧客户端包引用与旧槽位引用、README / limits 旧基线，均可直接定位与批量改写。
- 需求 2、4 有 3 处真实 API 断点：React 19 类型（47 文件 / 153 处）、`dsh-open-design-mcp` 的 `probeServer` 导出移除、`dsh-open-in-editor` 的 `SettingsScopeSnapshot` 类型移除；前序预演已证明有可落地的修复路径（typecheck / build / 启动冒烟通过）。
- 需求 5 有两个待查点：React 19 下 2 个 `dsh-cost-panel` 用例失败的真实根因；真实 profile 下 `mcpClientHost` 服务探测路径尚未经 GUI 手动验证（预演只覆盖类型、构建与启动）。
- 需求 7 无代码差距，是交付边界约束：不增版本号 / changeset / 发布；规则面（含 `AGENTS.md` 的版本与发布分离约定）另走独立提交或规格。
- 建议实施方式为**就地扩展现有包（方案 A）**，必要时仅在宿主服务访问处保留最小可注入接缝（方案 C 的轻量部分）；不建议为硬切升级新建兼容包或抽象层。

## 2. 现状调查

### 2.1 资产与目录布局

- 9 个包：8 个插件包（`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`）与共享库 `dsh-plugin-shared`。
- 版本：8 个插件包除 `dsh-open-in-editor` 为 `0.2.0` 外均为 `0.1.2`；共享库为 `0.0.0`。本特性不改版本号。
- 共享构建 / 测试工厂在 `packages/dsh-plugin-shared/tsdown-base.ts` 与 `packages/dsh-plugin-shared/vitest-base.ts`；包级测试位于各包 `tests/`，测试替身位于各包 `tests/stubs/`（`ui-primitives` 等）。
- 质量与安装脚本在 `scripts/`；`scripts/base/install/shared.mjs` 维护 `REPO_ROOT` 与 `PACKAGES_DIR`。
- 文档：根 README（中英）、9 个包 README（中英）、`docs/limits/*.md`、`docs/standards/*.md`（规则面，不在本特性范围）。

### 2.2 既有约定

- 9 个包的 `engines.node` 均为 `>=24.9.0`，`.nvmrc` 为 `24.22.2`。
- 8 个插件包顶层 `engines.dsh` 均为 `>=0.2.2-rc.2 <0.3.0`；共享库不声明 `engines.dsh`（门禁 `R-PKG-ENGINES-DSH` 只扫描插件包并要求全仓一致）。
- 依赖形态：宿主包 devDependencies 与 peerDependencies 混有 `^0.1.1-rc.2`、`^0.1.7-rc.1`、`>=0.2.2-rc.2 <0.3.0` 等；`@deepseek-ai/cordis` 为 `^4.0.4`；`@deepseek-ai/schemastery` 为 `^3.18.4`（`pnpm-workspace.yaml` 另有 overrides 钉到 `^3.18.4`）；React peer `^18.2.0`、dev `^18.3.1`（`dsh-git-worktree` 无 React peer）。
- 客户端接线：各包通过 `dsh.client.inject` 列客户端平台包；`src/client` 按宿主服务注入面使用 `slots`、`locale`、`configForms` 等。
- 规则面与功能面分离：`AGENTS.md` 明确规则面改动须单独成 spec / 提交。

### 2.3 集成面

- 宿主 0.3.0-rc.1 相对当前基线：Node 要求 `^24.22.3 || >=26.13.1`；React 19.3.1；`@deepseek-ai/cordis` 4.2.0；`@deepseek-ai/schemastery` 3.20.0；旧客户端包 `dsh-client-runtime` 与 `dsh-client-ui-settings-plugins` 不存在；`@deepseek-ai/dsh-mcp-client` 不再从主入口公开导出 `probeServer`；`ui-settings` 配置快照类型改名为 `ConfigFormSnapshot`。
- 客户端 bundle 的平台外置表在 `packages/dsh-plugin-shared/tsdown-base.ts`，当前含 `react`、`react/jsx-runtime`、`react-dom`、`react-dom/client`、`@deepseek-ai/cordis`、`ui-slots`、`ui-primitives` 与已不存在的 `dsh-client-runtime/client` 豁免。
- 验证入口：`pnpm check:all`、各包 `typecheck` / `test` / `build`、`pnpm smoke`（需 PATH 上有 `dsh` CLI）。当前 `pnpm smoke` 因 `scripts/base/install/shared.mjs` 的 `REPO_ROOT` 少上一级而在 `scripts/packages` 查找包目录，无法运行。

## 3. 需求可行性分析

### 3.1 需求-资产映射

| 需求 | 相关资产 | 当前差距 | 标签 |
| --- | --- | --- | --- |
| 需求 1 宿主 / Node / React 兼容基线 | 9 个 `package.json`、`.nvmrc`、`pnpm-workspace.yaml`（overrides / `minimumReleaseAgeExclude`）、`pnpm-lock.yaml` | 8 个插件包 `engines.dsh` 为旧区间；9 个包 `engines.node >=24.9.0`；`.nvmrc` 24.22.2；宿主 dev 依赖混旧版；cordis `^4.0.4`、schemastery `^3.18.4`；React 18；锁文件未更新；本机 nvm 最高 24.22.2（缺 24.22.3） | Missing / Constraint |
| 需求 2 React 19 类型与运行兼容 | 9 个包 `src/**`、`tests/**`、类型检查配置、构建产物 | 47 个文件、153 处 `JSX.Element`（32 源码文件 + 15 测试文件）；预演确认无 `ReactDOM.render` / `findDOMNode` / `defaultProps` 命中；类型检查在旧 `@types/react` 下不会暴露，需先升级依赖 | Missing / Constraint |
| 需求 3 已删除包与旧槽位清理 | 9 个 `package.json`、`dsh.client.inject`、9 个源码文件与 5 个测试文件的 runtime 引用、`settings.plugin.item` 的 8 个源码文件与 1 个测试、共享槽常量 / 契约镜像、`tsdown-base.ts` | 9 个 `package.json` 仍含 `dsh-client-runtime`；8 个插件 `inject` 含 runtime、5 个含 `ui-settings-plugins`；`tsdown-base.ts` 含 runtime 豁免；旧槽位常量、类型座位与镜像仍存在；客户端类型仍从旧包导入 | Missing |
| 需求 4 宿主接口适配与行为保持 | `packages/dsh-open-design-mcp/src/host/behaviors/probe.ts` 及对应测试；`packages/dsh-open-in-editor/src/client/components/menu/register.ts`、`src/client/index.ts` 及测试 | `open-design-mcp` 使用已移除的 `probeServer` 导出（1 源码文件 + 1 测试）且探测配置缺新必填字段；`open-in-editor` 使用已移除 `SettingsScopeSnapshot`（3 个源码文件）与一处 `ctx.configForms` 不兼容强转、1 处测试隐式 `any`；真实 profile 下 `mcpClientHost` 探测路径未验证 | Missing / Unknown |
| 需求 5 构建、测试与真实宿主验证 | `dsh-cost-panel` 的 `route-panel.spec.tsx`（R10）、`settings.spec.tsx`（W8）、各包 `build` / `test` 脚本、`scripts/base/install/shared.mjs`、真实 0.3.0-rc.1 CLI 与临时 `DSH_HOME` | React 19 下 2 个用例失败（预演读数）；`pnpm smoke` 的 `REPO_ROOT` 计算错误；Node 24.22.3 未安装；4 个包在预演中因缺 `@deepseek-ai/dsh-error` devDependency 导致测试无法加载；真机 GUI 与「测试连接」尚未实测 | Missing / Unknown / Constraint |
| 需求 6 文档同步 | 根 README、9 个包 README（中英）、`docs/limits/open-design-mcp.md`、`docs/limits/figma-mcp.md`、`docs/limits/plugin-shared.md`、`docs/limits/cost-panel.md`、`docs/limits/ui-plus.md`、`tsdown-base.ts` 注释 | README 仍写 Node 24.22.2 / `>=24.9.0` 与旧 dsh 区间；`open-design-mcp` limits 写旧区间与旧 `probeServer` 说明；`figma-mcp` limits 写 `dsh-tools` 旧区间；部分 limits 仍把已删包或旧槽位描述为现行能力 | Missing |
| 需求 7 交付边界与解耦 | 全仓变更面、`AGENTS.md`、既有 spec 目录 | 无代码差距；需在实现与提交中守住不发版、不改规则面、不改旧 spec 产物；`AGENTS.md` 的「版本号与发布动作另立步骤」按用户要求另行处理 | Constraint |

### 3.2 关键差距与约束

1. **基线对齐是全局一次性动作**：9 份 `package.json` 与同一份锁文件、共享构建工厂互相牵连，不能按包各自升级，否则会出现锁文件与 peer 解析不一致。
2. **旧上界存在“假兼容”陷阱**：`>=0.2.2-rc.2 <0.3.0` 在宿主 `includePrerelease` 校验下会放行 `0.3.0-rc.1`，必须以 typecheck / 测试 / 冒烟 / GUI 为验收，不能以 `dsh plugin add` 成功判兼容。
3. **旧客户端包在 npm 仍有旧版**：`dsh-client-runtime@0.1.1-rc.2` 仍可安装，使当前引用在安装期不报错；升级必须主动删除，不能等安装失败暴露。
4. **React 19 测试失败根因未知**：预演只看到 `route-panel` R10 多一次 `/route` 重读、`settings` W8「已更新」2 秒后未清；可能是 effect / 定时器调度差异，也可能是组件实际副作用，需在设计阶段定位。
5. **探测接口需要真实宿主验证**：`open-design-mcp` 预演仅证明类型与启动不报错；真实 profile 中 `mcpClientHost` 服务是否总在 `mcp-manager` 之后可用、新配置字段的默认值路径，需要真机或宿主源码复核。
6. **Node 环境是执行前置**：本机 nvm 最高 24.22.2，需先安装 24.22.3 并确认 CI 可获取该版本；否则无法按需求完成 Node 基线验证。
7. **测试运行依赖**：`autoInstallPeers: false` 下，Node 测试加载宿主库所需的 peer 需显式补进对应包的 devDependencies（预演至少涉及 `@deepseek-ai/dsh-error`），需按实际报错收窄到最小集合。
8. **规则面隔离**：`R-PKG-ENGINES-DSH` 只要求全仓 `engines.dsh` 一致，不需要改条款；`r-code-platform-imports` 中残留的 `dsh-client-runtime` 旧条目按边界保持不动。

## 4. 实施方式选项

### 方案 A：就地扩展现有包

- **方式**：直接修改 9 个包的清单与锁文件；在现有源码文件中替换客户端类型入口、修复探测与配置读取断点、删除旧槽位引用；在现有测试中修复 2 个用例；更新共享构建表与文档。
- **涉及文件**：各包 `package.json` / `src/**` / `tests/**`、`pnpm-workspace.yaml`、`.nvmrc`、`pnpm-lock.yaml`、`packages/dsh-plugin-shared/tsdown-base.ts` 与 `vitest-base.ts`（如需要）、`scripts/base/install/shared.mjs`、根与包 README（中英）、`docs/limits/**`。
- **兼容性评估**：对外配置键、命令、工具、槽位与文案保持不变；0.3.0-rc.1 以下宿主不再支持，符合已确认的硬切口径。
- **取舍**：✅ 新增文件最少、沿用既有模式与测试基建；✅ 与前序预演一致，风险可控。❌ 触碰文件多且跨 9 个包，评审需要按面看；❌ 若设计阶段不固定开放设计断点的测试接缝，探测路径的替身方式可能与现有测试风格混杂。

### 方案 B：新建兼容层 / 独立适配组件

- **方式**：新建小型适配模块或新包，把宿主服务访问、探测、配置读取、旧类型映射集中封装；或保留面向 0.2.2-rc.5 的运行时分支。
- **新建理由**：关注点分离清晰、便于单独测试；若需要双版本兼容则只能靠运行时分支。
- **取舍**：✅ 单一适配面便于测试与替换；❌ 用户已明确硬切且偏好最小实现，新增包 / 抽象层会引入多余结构；❌ 双兼容分支会显著放大实现与测试矩阵，不符合本次需求；❌ 现有代码已有注入式测试替身，独立层收益有限。

### 方案 C：混合方式（就地迁移 + 最小接缝）

- **方式**：主体按方案 A 就地修改；仅在宿主服务访问的 API 断点处（例如 `open-design-mcp` 的探测调用）保留现有的可注入函数/依赖形态，设计阶段决定是否用极薄的适配函数隔离宿主服务；不新增独立包。
- **取舍**：✅ 兼顾最小改动与断点可测性；✅ 可复用既有测试注入方式；❌ 需要设计阶段明确哪些断点值得保留接缝，避免把最小接缝扩大成抽象层。

**供设计阶段参考的倾向（非最终决策）**：以方案 A 为主，在探测调用点采用方案 C 的最小可注入接缝；不采用方案 B。

## 5. 工作量、风险与复杂度

- **工作量：M（3–7 天）**。理由：9 个包清单与锁文件、47 个文件的类型修正、3 处 API 断点、2 个待定位的测试失败、约 20 份文档更新、真实宿主冒烟与 GUI 验证；前序预演已给出技术路径，减少探索成本。
- **风险：中**。理由：外部 API 变化已通过预演核实，构建 / 启动路径可通；剩余不确定性集中在 React 19 测试行为、真实 profile 的探测路径与真机界面验证，均可在设计或实现前期定位。
- 无架构级改动，不涉及数据迁移与向后兼容分支，复杂度信号为「依赖 / 类型 / 测试适配 + 文档收口」。

## 6. 设计阶段需调研项（Research Needed）

1. React 19 下 `dsh-cost-panel` 两个失败用例的根因（组件 effect / 定时器调度差异 vs 测试假定时器与 `act` 写法）及修复责任面。
2. 真实 0.3.0-rc.1 profile 中 `ctx.get('mcpClientHost')` 的可用性与探测调用形态（含新 `StdioConfig` 必填字段默认值路径）；补做实机「测试连接」验证。
3. `docs/limits/cost-panel.md` 中 `ui-settings-plugins/PluginCard.module.css` 样式镜像描述在 0.3.0-rc.1 下应更新为现行来源还是明确标为历史条目。
4. 实现新依赖后实际缺失的参与测试的宿主 peer devDependencies 最小清单（预演已知至少含 `@deepseek-ai/dsh-error`）。
5. 本机与 CI 的 Node 24.22.3 获取路径；更新后的 `pnpm-workspace.yaml` 中 `minimumReleaseAgeExclude` 是否仍需豁免及实际安装是否被年龄策略拦截。
6. 升级后 8 个插件的 `dsh.client.inject` 是否有除两个已删包之外的失效客户端平台包，需按 0.3.0-rc.1 宿主包清单核对。
7. 是否存在其它 React 19 相关类型或运行期报错只在完整测试 / 真机 GUI 中出现（预演已跑全量测试，仅 2 个用例失败；真机仍需覆盖）。

## 7. 面向设计阶段的建议

- 优先确定**依赖与锁文件的一步到位升级**，再按类型 / API 断点 / 构建测试 / 文档的顺序给出设计；`pnpm smoke` 的 `REPO_ROOT` 修复作为验证前置。
- 设计需明确：`@deepseek-ai/dsh-mcp-client` 在 0.3.0-rc.1 下的探测调用方案（含服务缺席与异常分支）、`SettingsScopeSnapshot` 的替代类型与 `ctx.configForms` 类型合并方案、旧槽位与旧客户端类型清理的落点。
- 设计需把真机 GUI 检查（含「测试连接」）列入验收步骤；冒烟只覆盖启动，不覆盖浏览器渲染。
- 保持需求 7 的交付边界：不改 `package.json` 版本号、不加 changeset、不触碰规则面文件；`AGENTS.md` 中「版本号与发布动作另立步骤」作为独立规则面工作另行安排。

---

## 8. 设计阶段调研补充与综合（2026-12-29）

### 咨询的技能与指引

- 加载 `dsh-doc` 的 `references/upgrading.md` 与 `references/ui-plugin.md` 核对升级口径与客户端插件形态；按 `design-discovery-light.md`（扩展类）执行集成点调研；按 `design-principles.md`、`design-synthesis.md`、`design-review-gate.md` 校验边界与设计质量；模板按 `.kiro/settings/templates/specs/design.md` 与 `research.md` 使用；会话纪律按 `session-hygiene` 与 `kiro-heaven-custom`。

### 宿主 0.3.0-rc.1 接口调研

- 宿主包可用性：以 npm registry 核对当前依赖表中除 `dsh-client-runtime` 外的 `@deepseek-ai/dsh-*` 包在 0.3.0-rc.1 均存在；`@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/schemastery@3.20.0` 存在；`dsh-client-ui-settings-plugins` 不存在。
- 旧 `ClientContext` 只是 `Context` 的别名（旧 runtime 包把服务 augmentation 收在自身）；0.3.0-rc.1 各服务各自声明到 `@deepseek-ai/cordis` 的 `Context`：
  - `slots` ← `@deepseek-ai/dsh-client-ui-renderer/client`
  - `configForms` ← `@deepseek-ai/dsh-client-ui-settings/client`（同时导出 `ConfigFormSnapshot<T>` / `ConfigForm<T>` / `ConfigForms`）
  - `locale` ← `@deepseek-ai/dsh-client-locale/client`
  - `sessions` ← `@deepseek-ai/dsh-api-session-controller/client`（同时导出 `SessionSummary` / `SessionListState`）
  - `workspaces` ← `@deepseek-ai/dsh-api-workspace-controller/client`
  - `uiWorkspace` ← `@deepseek-ai/dsh-client-ui-workspace/client`
  - `contextMenus` ← `@deepseek-ai/dsh-client-ui-context-menu/client`
  - `conversation` / `uiConversation` ← `@deepseek-ai/dsh-client-ui-conversation/client`
  - `mcpClientHost` ← `@deepseek-ai/dsh-mcp-client`（`Context.mcpClientHost: McpClientHost`；`McpClientHost.probe(config, options)` 与 `validate(input, path)`；新 `Config` 必填 `toolLoading: 'eager'`、`catalogDescriptionMaxLength: 160`，默认值取自上游 `src/config.ts`）
- Cordis 4.2.0 的 `ctx.get<K extends string & keyof this>(name)` 在 augmentation 存在时返回 `this[K] | undefined`，适合读取可选服务（`mcpClientHost` / `configForms` / `sessions`）而不触发注入守卫。
- 槽类型模块改为 `@deepseek-ai/dsh-client-ui-slots/client`：宿主各槽声明者增强这个模块名；本地所有 `declare module '@deepseek-ai/dsh-client-ui-slots'` 与类型导入必须改为 `/client`，否则本地 `SlotMap` 增强与 `SlotRegistry` 不是同一模块。`ui-primitives` 的运行时值导入仍用包根（模块表兼容，可继续被 `vitest-base.ts` 的根 specifier 替身替换，`tsdown-base` 的 externals 也以根名登记）。
- 宿主 `ui-sidebar` 已声明 `sidebar.footer.action` 且 owner 为 `{ wide: boolean }`，与本地镜像一致；本地保留 `sidebar.footer.action` 镜像时改投 `/client` 即可，不新增宿主包依赖。
- 包依赖缺口与补齐清单（均只进 `devDependencies`，钉 `0.3.0-rc.1`）：`@deepseek-ai/dsh-client-ui-renderer` 补到 cost-panel / figma-mcp / open-design-mcp / open-in-editor / ui-plus；`@deepseek-ai/dsh-api-session-controller` 补到 session-notification / open-in-editor；`@deepseek-ai/dsh-client-locale` 与 `@deepseek-ai/dsh-client-ui-settings` 补到 ui-plus；`@deepseek-ai/dsh-error` 补到 cost-panel / figma-mcp / git-worktree / open-in-editor（测试依赖，最终按全量测试实际报错收窄或补齐）。
- 类型适配探针（TypeScript 5.7.2 + `@deepseek-ai/cordis@4.2.0` + ui-renderer / ui-settings / ui-slots `0.3.0-rc.1`）：加载增强后的 `Context` 可直接赋值给共享 `ConfigSlotContext`，`tsc --strict` 无报错；无需桥接对象、强转或改动共享结构面。

### 综合结论（设计决策摘要）

- **泛化**：所有客户端类型断点归并为一条规则——删除旧 `ClientContext` / `SettingsScopeSnapshot` / 旧槽位镜像，统一用 `Context` + 宿主 augmentation 包 + `/client` 槽模块；不新增共享 `ClientContext` 别名，避免 shared 反向耦合一批宿主服务类型。
- **自建/采纳**：采纳宿主公开类型与服务（`Context`、`McpClientHost`、`ConfigFormSnapshot`、`SessionSummary` / `SessionListState`、slot `/client`）；不新建适配包或兼容层；`ProbeDeps.probeServer` 注入接缝保留（既有单测形态），不新增抽象。
- **简化**：`JSX.Element` 采用在 47 个文件追加 `import type { JSX } from 'react'`、保留原写法的局部最小改法；`ui-primitives` 根值导入不动；`toProbeConfig` 手工补两个新必填默认值而非新引入 `validate` 依赖；不引入 0.2.2-rc.5 双路径；删除死槽位文件而不保留兼容导出。
- **风险**：真实 profile 的 `mcpClientHost` 可用性与 GUI 渲染需真机复核；本机 Node 24.22.3 需先安装（现有最高 24.22.2）；`limits` / 内部契约中的历史表述需按现行事实收口。`dsh-cost-panel` 两个失败用例与 `ConfigSlotContext` 可赋值性已在验证修复阶段复现并闭环，见第 9 节。详细设计见 `design.md`。

---

## 9. 验证评审问题修复与复核证据（2026-12-29）

### 两个 React 19 测试失败的复现与修法

- 复现环境：临时副本 + React 19.3.1 / react-dom 19.3.1 / `@types/react` `~19.3`，不改 worktree 代码与清单。
- `route-panel.spec.tsx` R10：复现失败为 `expected "vi.fn()" to be called 3 times, but got 4 times`。根因是测试未启动 store（`status` 为 `idle`），`store.reload()` 先写 `loading` 再写 `ready` 两次快照，React 19 的 `act` 两次都触发 RoutePanel effect。修法：`setCostPanelStore(store)` 与 `render` 前先 `await store.reload()` 预热到 `ready`；复测该文件 20 个用例全通过。
- `settings.spec.tsx` W8：复现失败为 2020 ms 后 `queryByText('已更新')` 仍非空。根因是假定时器推进未包在 `act` 内，React 19 下定时器回调的 `setRowStatus('idle')` 未在断言前 flush。修法：引入 `act`，用 `await act(async () => { await vi.advanceTimersByTimeAsync(...) })` 包裹定时器推进；复测该文件 71 个用例全通过。

### 类型适配与执行前置

- `ConfigSlotContext` 可赋值性已在临时 TypeScript 探针中验证：`Context`（加载 `@deepseek-ai/dsh-client-ui-renderer/client` 与 `@deepseek-ai/dsh-client-ui-settings/client` 增强后）可赋值给 `ConfigSlotContext`，`tsc --strict` 退出码 0。
- 新 devDependencies 清单已写入 `design.md` 的 `ClientRuntimeSurface`；`mcpClientHost` 真机存在性作为验证步骤记录。
- 本机 nvm 已装 Node 版本最高为 24.22.2，无 24.22.3；已在 `design.md` 中列为阻塞执行前置（`nvm install 24.22.3 && nvm use 24.22.3`）。
