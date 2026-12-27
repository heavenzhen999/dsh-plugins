# 调研与设计决策

## 概要

- **功能**：`20261113-open-in-editor-decouple`
- **调研范围**：扩展（既有系统集成）——轻量 discovery，聚焦集成点、既有模式与兼容性
- **关键发现**：
  1. `src/client/` 根下只允许落点表十二项目录（`scripts/lib/src-scan.mjs` 的 `CLIENT_TABLE_DIRS`），`assets` **不在**其中，brief 设想的 `src/client/assets/editors/` 会被 `check:repo` 的 `faces` 段判 `R-2-CM-PKG-3` 违规。
  2. 共享 tsdown 工厂（`scripts/lib/tsdown.base.ts`）只对 `*.module.css` 装了虚模块插件，没有任何 `.svg` 资源处理；走 `.svg` 文件导入必须改这份被九个包共用的构建基建。
  3. 启动与探测通道**已经自持**：本包现有 `/api/dsh-open-in-editor/open-editor` 与 `/api/dsh-open-in-editor/editors` 两条路由，加上 `EditorRuntime` 与 `launchDetached`（擦洗 env + detached + 观察窗），无需新建通道，只需把值域从「仅 qoder」扩到全量名册。
  4. 当前仍然依赖官方的是三处：`/open-in-app/apps`（已安装候选）、`/open-in-app/icon/<id>`（图标）、`/open-in-app/open`（启动）。三者都在 `src/client/components/menu/apps-api.ts` 一个文件里。
  5. 默认态只在会话头菜单存在（`Menu` 的 `selectedId={currentApp}`），工作区行菜单没有任何默认态标记；`currentApp = visible.find(记忆) ?? visible[0]`，在替代后的可见列表上计算，故回落语义天然成立。
  6. `dsh-git-worktree` 的 `client/menu/open-in-editor-entries.ts` 本地镜像了本包的 run 路由与错误码，但**没有生产消费点**（只被自身测试引用）；`dsh-plugin-shared` 的 `OPEN_ERROR_KEYS` 含 `custom-empty` 键。
  7. 官方 `open-in-app` 的两个包**没有任何随包图标文件**（无 `.svg` / `.png` / `.icns`）：图标一律运行时由 host 从 macOS 的 `.app` bundle 读 `.icns`、经 `plutil` + `sips` 转 128px PNG；Windows 走 PowerShell 抠 exe 图标，Linux 走 desktop entry。早期「从官方随包图标资源抄录」的前提不成立。
  8. 官方对「已安装」的判定**按应用而非按命令**：macOS 用 `macApp('<Name>.app')` 检查 `/Applications`；`xcode` 单独走 `xcode-select -p` 且要求输出目录以 `.app` 结尾。本机实测 `xcode-select -p` 返回 `/Library/Developer/CommandLineTools`，官方因此不列 Xcode，而按静态路径判定的实现会列——即需求 1.1「与解耦前相同」的实现偏差。
  9. `/usr/local/bin/code` 是 bash shim，软链到 `/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code`；从命令行反推 bundle 不可靠，这正是官方选择「按 app 判定」的原因。

## 咨询的技能与指引

- `kiro-heaven-custom` — 本仓覆盖层：规格产物整读一次的口径、评审轮次上限、验收命令形态。
- `session-hygiene` — 命令输出门、读取分档、验证合并与失败漏斗。
- `.kiro/settings/rules/design-principles.md` — 边界优先、类型安全（禁 `any`）、依赖方向、纯 Mermaid 图表约束。
- `.kiro/settings/rules/design-synthesis.md` — 泛化 / 自建与采纳 / 简化三个视角。
- `docs/standards/` 本轮未涉及（本 feature 无 Figma 落稿）。

## 调研日志

### 落点表对图标资源目录的约束

- **背景**：brief 设想新增 `src/client/assets/editors/`，并要求落地前先跑 `pnpm check:repo` 确认 `faces` / `types` 段接受新目录。
- **参考来源**：`scripts/check-repo.mjs` 的 `checkClientTableDirs()`；`scripts/lib/src-scan.mjs:44` 的 `CLIENT_TABLE_DIRS`。
- **发现**：`CLIENT_TABLE_DIRS` 冻结为 `settings / panels / components / menu / workspace-menu / legacy / usage / badge / assistant / behaviors / i18n / contracts` 十二项；`src/client/` 根下的直接子目录必须命中其一，否则报 `R-2-CM-PKG-3`。`assets` 不在表内。`check:repo` 的段表里没有 `types` 段（段名为 `packages / package-json / config / root / scripts / barrel / halves / faces / styles / imports / shared / deps / locales / slots / docs / limits / tests / coordinates`）。
- **影响**：图标资源不能落 `src/client/assets/`。落点必须在既有面内——选 `src/client/components/menu/editors/`（`menu` 是既定落点，且图标服务于菜单，归属自洽）。

### tsdown 对静态资源的处理形态

- **背景**：确认 SVG 以文件形态随包进 client bundle 是否可行。
- **参考来源**：`scripts/lib/tsdown.base.ts`（`cssModulesPlugin`）、`packages/dsh-open-in-editor/tsdown.config.ts`、`src/client/contracts/css-modules.d.ts`。
- **发现**：工厂只注册了 `*.module.css` 的 `resolveId`/`load` 虚模块，没有 `*.svg` / `?raw` / `?url` 分支；类型垫片也只有 `*.module.css` 与 `*.css`。走 `.svg` 文件导入需要同时改共享构建工厂（跨九包）与垫片。
- **影响**：`scripts/lib/tsdown.base.ts` 是九个包共用的共享基建，改它属于跨包面扩张，与 roadmap「一份 spec 一个包、文件面互斥」「四份都不改共享基建」相悖。图标改以面内 TS 自持（见「架构模式评估」）。

### 既有自持面可复用的程度

- **背景**：确认「启动自持」是否需要新写通道。
- **参考来源**：`src/routes/open-editor.ts`、`src/routes/editors.ts`、`src/behaviors/core/editors.ts`、`src/behaviors/core/exec.ts`、`src/shared/protocol.ts`。
- **发现**：`open-editor` 路由已有完整的「校验 → 委派 → 响应」三段与 9 码错误映射（loopback / body / 字段 / 目录存在 / 表内且已解析 / 启动）；`EditorRuntime.launch` 已处理 SSH 拒绝、解析失败与观察窗；`/editors` 已是只读探测路由且空表合法。三者的值域都只覆盖 `'qoder'`。
- **影响**：解耦不需要新通道，只需把 `BuiltinEditorId` 从字面量 `'qoder'` 扩到名册全量 id，并给 `EditorRuntime` 的解析表补上每项的可执行名候选与 argv 模板。错误码集合保持 9 值不动。

### 应用图标的可取用来源（2026-11-20 复核）

- **背景**：需求 1.4 要求显示编辑器应用自身的品牌图标，需要先确定图标从哪来。
- **参考来源**：`DSH/packages/host/open-in-app/src/icons.ts`、同目录 `resolver.ts:495`（`xcode` 分支）、`packages/client/ui-open-in-app/src/client/context-menus.tsx:221`。
- **发现**：官方链路是「探测 → bundle 路径 → `plutil` 读 `Info.plist` 的 `CFBundleIconFile`（缺则扫 `Resources/*.icns`）→ `sips -Z 128` 转 PNG → 进程内按 app 缓存 promise」；前端 `<img>` 失败时回落通用箭头图标。三平台各一套提取器。
- **影响**：本包可在不依赖官方包的前提下复刻这条链路——它只用系统命令与 Node 内置模块，不新增第三方依赖（`R-1-CM-RT-9` 不破）。本期只实现 macOS。

### 探测口径与官方的一致性（2026-11-20 复核）

- **背景**：需求 1.1 要求集合与解耦前相同，而现行实现按「可执行名候选」判定，与官方「按应用」判定不一致。
- **参考来源**：`packages/dsh-open-in-editor/src/shared/editor-catalog.ts` 的候选序列；本机实测 `xcode-select -p`、`ls /Applications/Xcode.app`、`readlink /usr/local/bin/code`。
- **发现**：本机同时装了 Xcode.app 与 VS Code，但 `xcode-select -p` 指向 CLT，现行实现因此多出一行 Xcode，官方不会列；反过来 `xcode` 候选末位是 `/usr/bin/xed`（CLT 自带），在未装 Xcode 的机器上会列出点了打不开的行。
- **影响**：探测必须改为「按应用安装源判定」，并与启动路径共用同一个源；否则图标（取自 bundle）与判定（取自命令）会指向两个不同的东西。

### 终端族的呈现规则（2026-11-20 复核）

- **背景**：菜单把终端族整族剔除、只留一个泛化「终端」行，导致本机装了 Ghostty 却看不到它。
- **参考来源**：`deepseek-harness` 仓 `packages/client/ui-open-in-app/src/client/controller.ts:41,108`（官方 client 仅两处过滤：滤掉无标签 id、滤掉非字符串）、`packages/host/open-in-app/src/catalog.ts:352`（`terminal` 与 `ghostty` 是平级条目，`terminal` 指向系统自带 `Terminal.app`）。
- **发现**：官方 client **没有任何终端族剔除**，装了几个终端就列几行；「整族剔除」是本包自有写法，不是承接官方。「剔除整族」这个结论此前在 `design.md:35` 被当成既有语义承接，前提不成立。`editor-catalog.ts:32` 与 `app-labels.ts:9-10` 两处注释已按「剔除泛化行」书写，只有 `visible-editors.ts:54` 的实现方向相反。
- **影响**：需求 1.8 / 1.9 要求反转该判据。剔除点必须收敛在 `visibleEditorIds` 一处；现有 3 个测试 helper（`open-in-app-menu.spec.tsx:118`、`service-face.spec.tsx:267`、`workspace-menu.spec.tsx:146`）各自复刻了一份判据，须同批改掉，否则判据会有四份副本。

### 与 `20261110-qoder-builtin` 的冲突条款

- **背景**：相邻 spec 的边界声明与本改造直接冲突，需要逐条对照后覆盖。
- **参考来源**：`.kiro/specs/20261110-qoder-builtin/design.md`。
- **发现**：其 `Non-Goals` 第 20–22 行写「不修改官方 `open-in-app` 的名册、字典与图标」「不打包 Qoder 品牌图标」；`Out of Boundary` 第 37–41 行写「官方名册内容与顺序、官方图标路由、官方 locale 字典」「自定义命令的配置面与语义」「图标品牌资源、设置卡新增配置项」。本 spec 在图标、设置面与自定义命令三处与这些条款直接相反。
- **影响**：必须在 design 中显式写覆盖关系，并说明「不改官方文件」的前提被替换为「不再依赖官方文件」。

### 跨插件面的实际耦合度

- **背景**：判断移除自定义命令是否会打断下游包。
- **参考来源**：`packages/dsh-git-worktree/src/client/components/menu/open-in-editor-entries.ts`、`worktree-manager-modal.tsx`、`tests/client/components/menu/open-in-editor-entries.spec.ts`、`packages/dsh-plugin-shared/src/host/i18n/error-message.ts`。
- **发现**：git-worktree 的该模块是**本地字面量镜像**（不 import 本包），且只被自身单测引用，生产链路未接线；`OPEN_ERROR_KEYS` 是 `Record<string, string>`，多一个键无害但少键会让 `openErrorMessage` 找不到文案。
- **影响**：移除 run 路由不会让下游编译失败，但会让那个镜像模块悬空。本 spec 不改 git-worktree 文件面（保持 roadmap 的文件面互斥），改为在 `docs/limits/open-in-editor.md` 登记契约下线，并把它列为 Revalidation Trigger。错误码与 `error.*` 文案键**保留 9 值不动**，避免跨包文案缺口。

## 架构模式评估

图标资源三种落地形态的对比：

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
|--------|-------------|-----------|---------------------|-------|
| host 现读应用图标 + 线稿兜底 | host 从 `.app` 的 `.icns` 转 PNG，新增图标路由；client `<img>` 失败回落线稿 | 图标是应用自身品牌图标；不依赖官方包；不新增第三方依赖 | 多一条路由、每 app 两个子进程（有缓存）、本期只覆盖 macOS | **选定** |
| 面内 TS 线性自持 | 35 项手绘几何路径，渲染成单色 `<svg>` | 零构建改动、零子进程、永远成功 | 不是品牌图标，用户认不出应用（第一版实测观感差距明显） | 降级为**兜底** |
| 借官方 `/open-in-app/icon/<id>` | client 直接 `<img>` 指向官方路由 | 一行改动即有真图标 | 重新运行期依赖官方部件（本 spec 的核心目标）；`qoder` 恒 404 | 否决 |
| `.svg` 文件 + tsdown 插件 | 改共享工厂加 svg 虚模块 | 保留 `.svg` 形态 | 改九个包共用的构建基建，跨包 revalidation | 否决 |

启动通道两种形态的对比：

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
|--------|-------------|-----------|---------------------|-------|
| 扩既有 `open-editor` 值域 | 名册全量 id 进 `EditorRuntime` 解析表 | 复用既有校验与错误映射，零新通道 | 需扩展协议类型值域 | **选定** |
| 新建独立 app 启动路由 | 仿官方 `/open-in-app/open` 新建一条 | 与内置编辑器分离 | 两套校验与错误映射，语义重复 | 否决 |

## 设计决策

### 决策：兜底线稿落在 `src/client/components/menu/icon-paths.ts`

- **背景**：图标主路径改为 host 现读应用图标，线稿退为兜底，但仍需要一处「id → 图形」。
- **考虑过的备选**：① `src/client/assets/editors/`（撞落点表 `R-2-CM-PKG-3`）；② `src/client/components/menu/editors/`（自仓库根起 7 段，违反 `R-1-CM-NAME-3` 的 ≤6 段）；③ 平铺 `src/client/components/menu/icon-paths.ts`。
- **选定的做法**：线稿表平铺在 `menu/` 面内，与 `icon.tsx` 同级。
- **理由**：`menu` 是落点表既有项，零门禁改动、零构建改动；线稿只被 `icon.tsx` 消费，归属自洽。
- **取舍**：35 项几何不再自称「品牌图标」，只作兜底；术语从「图标数据表」改为「兜底线稿表」。
- **后续事项**：实现期先跑 `pnpm check:repo faces` 确认零违规。

### 决策：图标由 host 现读应用图标，client 只消费 URL

- **背景**：需求 1.4 要求品牌图标；官方两个包没有任何随包图标文件，无可抄录对象。
- **考虑过的备选**：① 借官方图标路由；② host 自持提取 + 图标路由；③ 继续手绘线稿。
- **选定的做法**：`behaviors/core/icons.ts` 复刻官方提取链路（`plutil` 读 `Info.plist` → `.icns` → `sips` 转 128px PNG），`routes/icons.ts` 暴露 `GET /api/dsh-open-in-editor/icon/<id>`，`client/icon.tsx` 用 `<img>` 优先、`onError` 回落线稿。
- **理由**：同时满足「显示应用自身图标」与「不依赖官方包 / 路由」；依赖面只有系统命令与 Node 内置模块。
- **取舍**：新增一条路由与一批子进程调用，用「每 id 一个 promise 缓存、失败也缓存」把成本压到每个应用一次；404 属正常降级路径，前端静默回落线稿。
- **后续事项**：Windows / Linux 提取器由后续 spec 承接，本期直接回 `null` → 线稿。

### 决策：启动与探测复用既有两条路由

- **背景**：`/open-editor` 与 `/editors` 已具完整校验与错误映射，但值域只有 `qoder`。
- **考虑过的备选**：① 新建通用启动路由；② 扩展既有两条路由的值域。
- **选定的做法**：`BuiltinEditorId` 从 `'qoder'` 扩为名册全量 id；`EditorRuntime` 的解析表按名册给每项配可执行名候选与 argv 模板；`/editors` 返回全部可解析项，`/open-editor` 按 id 启动。
- **理由**：一套校验、一套错误码、一套 SSH 拒绝逻辑，重复实现会带来两套语义。
- **取舍**：`/editors` 的载荷从「至多一项」变成「至多 35 项」，探测成本上升——用模块级缓存承担（既有模式）。
- **后续事项**：`dsh-git-worktree` 的 `service-face` 组测试须仍绿。

### 决策：配置面三键，错误码集合不变

- **背景**：`workspaceMenuItems: string[]` 要收敛为布尔；自定义命令下线会牵动 `customCommands` 与 `custom-empty`。
- **考虑过的备选**：① 三键（删 `customCommands`，`workspaceMenuItems` 换布尔）；② 四键（保留 `customCommands` 空置）；③ 连错误码一起删。
- **选定的做法**：`Config` 收敛为 `showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows` 三键；错误码保留 9 值，`custom-empty` 只作历史保留值不再产生。
- **理由**：保留 `customCommands` 等于留半截入口；删 `custom-empty` 会让 `dsh-plugin-shared` 的 `OPEN_ERROR_KEYS` 与本包 `error.*` 文案出现跨包缺口，属把「不把跨插件服务面收窄当作本 spec 目标」这条约束踩掉。
- **取舍**：配置面是破坏性变更——旧 `customCommands` / `workspaceMenuItems` 键在本地配置里残留时按「忽略该键、其余照常」处理。
- **后续事项**：`tests/behaviors/config.spec.ts` 与设置卡测试需同步改键集。

### 决策：工作区菜单注入门改为「布尔 × 名册」

- **背景**：既有注入链路是「`showWorkspaceMenu` 开关 × `workspaceMenuItems` 清单」，清单为空则整段不注入。
- **选定的做法**：`showWorkspaceMenu && showWorkspaceEditorRows` 为真即按名册全量注入编辑器行（含 Qoder 与末尾复制行），零清单判断。
- **理由**：需求 3.3/3.4 只要求「开=注入编辑器行、关=不注入」，名册已是唯一真源，清单不再承担选择职责。
- **取舍**：用户不再能只注入部分编辑器行——这正是人已拍板的收敛方向。
- **后续事项**：`normalizeItems` 与 `app:` / `cmd:` 前缀解析随清单一并退化，行装配改为按名册直出。

### 决策：泛化「终端」行让位于具体终端行

- **背景**：需求 1.8 / 1.9 要求装了具体终端就为该终端成行、且不留泛化行；一个都没装才留泛化行。
- **选定的做法**：`visibleEditorIds` 在「名册顺序 × 已装」之后、位置替代合并之前做一次条件剔除——已装集合与 `TERMINAL_FAMILY` 有交集时移除 `TERMINAL_ROW_ID`，否则保留。判据只此一处实现。
- **理由**：`TERMINAL_ROW_ID` 指向系统自带 `Terminal.app`，几乎恒可解析；不做条件剔除的话，装了终端的人菜单里会永久多一行自己从不用的终端。条件剔除后泛化行只在「本机确实没有别的终端」时出现，正好是回退形态。
- **取舍**：与官方集合在这个维度上不同（官方两行都给）。人已拍板选这条，需求 1.1 已显式让位给第 8、9 条。
- **后续事项**：`open-in-app-menu.tsx` 的空态分支（`visible.length === 0` → 返回 null）形态不变；反转后 macOS 上泛化行恒有行，空态只在 Windows / Linux 既无具体终端又解析不到 `open` 时出现。

## 风险与缓解

- **风险：`/editors` 探测把 35 项都算作「已安装」**，菜单变长且塞满终端类。→ 缓解：已安装判定改按应用安装源（未装的行不出现）；终端类按需求 1.8 / 1.9 的条件剔除呈现（装了具体终端才剔泛化行）；`qoder` 位置替代不变；其余项须与解耦前菜单集合等价（需求 1.1 的验收点，终端维度让位给 1.8 / 1.9）。
- **风险：图标提取拖慢菜单**（每个新应用两个子进程）。→ 缓解：`IconStore` 每 id 只提取一次、失败也缓存；`<img>` 不阻塞菜单渲染，未就绪时先行显示线稿，到达后替换。
- **风险：`plutil` / `sips` 行为差异导致图标为空**。→ 缓解：`CFBundleIconFile` 缺失时扫 `Resources/*.icns`；转换结果按 PNG 魔数校验；一切失败回 `null` → 线稿（需求 1.5）。
- **风险：非 macOS 平台的图标退化被误读为缺陷**。→ 缓解：`docs/limits/open-in-editor.md` 登记已知缺口，并在 Revalidation Triggers 写明由后续 spec 承接。
- **风险：git-worktree 的镜像模块悬空无人察觉**。→ 缓解：写进 `docs/limits/open-in-editor.md` 的「依赖的非公开契约」节，并在 Revalidation Triggers 明列。
- **风险：配置键改名后旧配置残留导致设置卡报错**。→ 缓解：schema 侧对未知键 fail-open，需求 5.4 单列验收。
- **风险：版本 lockstep 八处（六文件）漏改**。→ 缓解：实测点位为 `package.json` / `src/version.ts` / `tests/version.spec.ts` / 包 README 两处 / `docs/limits/open-in-editor.md` 版本头 / `tests/client/components/settings/settings-card.spec.tsx` 两行版本断言（本包**没有** `src/client/plugin-meta.ts` 与 `tests/client/version.spec.ts`）；改版本后以 `grep -rn` 复核，测试标题里的历史标记不参与，禁止全局替换。

## 参考资料

- `.kiro/specs/20261110-qoder-builtin/design.md` — 上游 spec 的边界声明与被本 spec 覆盖的条款原文。
- `.kiro/specs/20261113-open-in-editor-decouple/brief.md` — 需求上下文与边界候选。
- `.kiro/steering/roadmap.md` §阶段 3 — 本 feature 的 Scope In / Shared seams / Constraints。
- `scripts/lib/src-scan.mjs` — `CLIENT_TABLE_DIRS` 落点表十二项（`R-2-CM-PKG-3`）。
- `scripts/lib/tsdown.base.ts` — 共享构建工厂对静态资源的处理形态。
- `packages/dsh-open-in-editor/src/routes/open-editor.ts`、`src/behaviors/core/exec.ts` — 既有自持启动通道。
- `packages/dsh-git-worktree/src/client/components/menu/open-in-editor-entries.ts` — 下游镜像面（无生产消费点）。
- `DSH/packages/host/open-in-app/src/icons.ts`、`resolver.ts:495` — 官方图标提取链路与 `xcode` 的 `xcode-select` 判定（只作口径对照，不抄录）。
- 本机实测（2026-11-20）：`xcode-select -p` → `/Library/Developer/CommandLineTools`；`readlink /usr/local/bin/code` → `/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code`。
