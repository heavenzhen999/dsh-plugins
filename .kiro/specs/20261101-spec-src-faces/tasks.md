# 实现计划

> **交付面**：本计划只动 `packages/*/src/**`、`packages/*/tests/**`（含共享库 `src/client/` 的 9 个根文件归位）、`packages/dsh-plugin-shared/package.json` 的 `exports` 值、`docs/limits/*.md` 的 6 处现状路径、`scripts/check-repo.mjs` 的 `checkLocales` 取路径常量、`docs/standards/2-common-跨包共享与复制.md` 的 `R-2-CM-SHARE-2` 登记路径。**不动条款判据**（除该处登记项），**不动 `scripts/lib/gates.mjs`**，**不写 `scripts/lib/vitest.base.ts`**。
>
> **验收口径**：迁移期 `check:repo` 必然红（红面 = 设计 §3.3 的 154 条），批次的完成标志是「本批判定子段读数归零」，**不是每批全绿**。收口时九项门禁全绿才结案。**批 3.5 属条款/判定器登记动作，不参与任何读数归零判据**（批前批后读数完全相同）。
>
> **子项计数口径**（全篇共用）：子项计数一律从**当批自建**的落盘日志现算，**不新增 `report.mjs` 聚合输出**（本 feature 不改该文件）。命令形态固定为 `grep -cE '^[^:]+(:[0-9]+)?: <条款编号>: ' logs/spec-src-faces-batch<N>.log`（`(:[0-9]+)?` 不可省——带行号的条目会被 `[^:]*` 漏计）。上游 `logs/spec-gate-faces-negative.log` 是**迁移前的一次性基线证据**，只作对照，不用于断言本 feature 的归零。
>
> **每批断链判据**：`pnpm -r typecheck` 全绿（`tsconfig` 同时覆盖 `src` 与 `tests`，测试镜像漏搬会当场暴露）。**批内各提交允许短暂断链**：批 2 的 3.2–3.5 只建面文件与面清单，包入口的引用改写集中在 3.6，因此 typecheck 只在该批最后一个任务跑。批 1.5 与批 3 的每个任务都是自洽的（搬一个文件就同步改完全部引用），因此逐个都要求 typecheck 绿；4.5 只是读数收口。
>
> **前置阻塞**：`barrel` / `faces` / `styles` 三个判定段当前不存在（设计 §2.6）。任务 1.1 探测到任一缺失即**停工上报**，不自行实施上游判定器、不另立等价判据。测试基座 `inline` 接缝缺失同处置：它的唯一实现者是上游任务 1.3，本计划只探测与复核。

- [x] 1. Foundation：接缝探测与基线取证
- [x] 1.1 开工探测：判定七个判据段与测试基座接缝的状态，判定前置阻塞
  - 逐项确认七个判据段的形态：`halves` / `imports` / `tests` / `locales` 是否已按六面布局重写，`barrel` / `faces` / `styles` 三键是否已进 `SEGMENTS`，`scripts/lib/src-scan.mjs` 是否存在，`scripts/lib/vitest.base.ts` 是否已有 `inline` 选项
  - **前置阻塞分支**：`barrel` / `faces` / `styles` 任一段缺失，或 `halves` / `imports` / `tests` 仍是旧布局判据 ⇒ 立即停工并上报，逐条列出缺失项与上游 `20261101-spec-gate-faces` 的对应任务号；**不自行实施上游判定器**（`src-scan.mjs` + 27 条负例是其完整交付），**也不另立一套等价判据**
  - 前置阻塞解除后，用同一组判据对十包 `src/**` 实测，产出基线读数表并落盘 `logs/spec-src-faces-baseline.log`（全文落盘，stdout 只回各子段计数）
  - 核对基线读数与设计 §3.3 逐项相符：`NAME-6` 一级目录 72 / `PKG-3` 根文件 72（九包 63 + 共享库 9）/ 门面白名单 5 / 运行期注入 5 / `PKG-3` 二级目录 0 / 非 module CSS 0 / `styles/` 目录 0 / `TYPE-6` 0 / `TEST-1` 0
  - 如果读数与 §3.3 不符，判「判据写错」而不是「仓库有债」，停下来上报该差异，不擅自改判据
  - 可观察完成：探测结论逐项写明「已就绪 / 未落地」；若未就绪则停工上报且不产生任何文件改动；若就绪则 `logs/spec-src-faces-baseline.log` 存在且 stdout 末行为 `验证证据：logs/spec-src-faces-baseline.log ｜ RC=0 ｜ 失败清单=无`
  - _Boundary: AcceptanceEvidence_
  - _Requirements: 1.5, 16.2, 16.3, 16.4, 16.6_

- [x] 1.2 探测 `server.deps.inline` 追加入口并做等价性复核
  - 只读探测 `scripts/lib/vitest.base.ts`：`PluginVitestOptions` 是否已有 `readonly inline?: readonly (string | RegExp)[]`，产出是否为 `[...(inlineSchemaChain ? [SCHEMA_CHAIN_INLINE] : []), ...(inline ?? [])]`，合并为空时是否不产出 `test.server` 键
  - 若上游 `inline` 选项不存在，**与任务 1.1 同处置：停工上报，不自行实施**——该接缝的唯一实现者是上游 `20261101-spec-gate-faces` 的任务 1.3
  - 存在时做等价性复核（不重写）：三个声明 `inlineSchemaChain: true` 的包（`dsh-cost-panel` / `dsh-figma-mcp` / `dsh-git-worktree`）调用工厂后 `test.server.deps.inline` 长度为 1 且首元素为 schema 链正则；`inline: ['x']` + `inlineSchemaChain: true` 长度为 2 且 schema 链正则居首；只传 `inline` 长度为 1；两者皆空时 `test.server === undefined`；`plugins` / `environment` / `include` / `resolve` 行为逐字未变
  - 可观察完成：探测结论写明「已就绪并复核通过」或「缺失，已停工上报」；已就绪时上列四项复核结果逐条落盘
  - _Boundary: VitestInlineSeam_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 1.3 固化批次取证与收口命令形态
  - 定义每批的断链命令（`pnpm -r typecheck`）与子段读数命令（`node scripts/check-repo.mjs <段>`），两者都全文落盘、stdout 只回退出码与尾部
  - 定义收口命令：`pnpm check:all` 一次全量落盘 `logs/spec-src-faces-check-all.log`，设计 §9.3 的五项无门禁断言落盘 `logs/spec-src-faces-assert.log`，末行输出 `验证证据：<路径> ｜ RC=<n> ｜ 失败清单=<...>`
  - 明确纪律：同一验证命令在本 feature 生命周期内只跑一次全量，后续评审环节读同一份落盘证据
  - 可观察完成：任一批次的取证命令输出 ≤40 行且带退出码；收口命令的末行形态与设计 §9.4 逐字一致
  - _Boundary: AcceptanceEvidence_
  - _Requirements: 11.1, 15.2, 16.3, 16.4, 16.5_

- [x] 2. 批 1：共享库按运行环境分两侧
- [x] 2.1 共享库运行期 utils 迁入 `src/host/`
  - 前置：任务 1.1 的上游判定器探测必须已通过（`barrel` / `faces` / `styles` 三段存在）；未通过即停工上报，本任务不得启动
  - 以 `git mv` 把 `packages/dsh-plugin-shared/src/host/{error-message,http,loopback,text}.ts` 移到 `src/host/`；`src/version.ts` 留在 `src/` 根
  - 改写 `src/index.ts` 的 re-export 路径指向 `./host/**`，导出符号集合逐字不变
  - 同批改 4 个文件的 `@module` 为 `dsh-plugin-shared/host/<模块>`，并把 `tests/host/**` 镜像下沉到 `tests/host/**`
  - `package.json` 的 `exports` 键集合保持 `{ ".", "./client" }`，值不变
  - 可观察完成：`halves` 段对共享库报出的 `R-1-CM-NAME-6` 由 4 条降为 0；其它九包对共享库的导入语句逐字不变；`pnpm -r typecheck` 退出码 0
  - _Depends: 1.1_
  - _Boundary: SharedLibMigration_
  - _Requirements: 2.1, 2.4, 13.1, 13.2, 13.3, 13.4, 14.1, 15.1, 15.2_

- [x] 2.2 批 1 收口核对
  - 复核共享库 `src/` 只剩 `host/`、`client/` 两个一级目录与 `index.ts`、`version.ts` 两个根文件
  - 复核本批未动 `src/client/`：`client/` 的根文件归位属批 1.5，不在本批扫描面内
  - 可观察完成：`node scripts/check-repo.mjs halves` 的共享库条目为 0，其余包的 `NAME-6` 仍为 68（未动）；`git status --short` 只含 `src/host/**`、`src/index.ts`、`tests/host/**` 与 4 个改过 `@module` 的文件
  - _Depends: 2.1_
  - _Boundary: SharedLibMigration_
  - _Requirements: 2.4, 13.2, 13.3, 15.4_

- [x] 2.3 批 1.5：共享库 `src/client/` 9 个根文件按落点表归位
  - `git mv` 归位（不改文件内容，只改 `@module`）：`select.tsx`（共享 Select 控件）、`setting-row.tsx`（共享 SettingRow 行组件）、`plugins-settings-tab.tsx`（聚合 Tab 内容组件）、`classes.ts`（共享控件的 className 常量）→ `src/client/components/`；`settings-card-shell.tsx`（折叠卡外壳 `SettingsCardShell`）→ `src/client/components/settings/`；`menu-cell.ts`（宿主菜单注入行 DOM 桥接）、`plugins-settings-seat.ts`（宿主席位协商逻辑）→ `src/client/behaviors/`；`settings-slot.ts`（owner 类型，只承载类型）、`slot-names.ts`（槽名字面量常量表）→ `src/client/contracts/`
  - `src/client/index.ts` 留原位（`tsdown` browser 入口与 `package.json` 的 `exports["./client"]` 都指向它），只把 re-export 路径改到新落点，导出符号集合逐字不变
  - **硬约束：归位后的四个二级目录下不得建 `index.ts`**——否则撞上游需求 5.5「共享库只放行 `src/index.ts` 与 `src/client/index.ts` 两处 barrel」，`barrel` 段会当场报 `R-1-CM-NAME-5`
  - `packages/dsh-plugin-shared/package.json` 的 `exports` 键仍是 `{ ".", "./client" }`，值不变；包外导入形态不变（消费包仍从 `@heavenzhen999/dsh-plugin-shared/client` 取同一组符号，导入语句一个字符都不用改）
  - 同批改 9 个文件的 `@module` 为 `dsh-plugin-shared/client/<落点目录>/<模块>`，并把 `tests/client/**` 镜像下沉到 `tests/client/<落点目录>/`（`shell-css-consistency.spec.ts` 横跨 `settings/` 与 `components/` 两侧，按 `TEST-8` 留 `tests/client/` 根）
  - 可观察完成：`node scripts/check-repo.mjs faces barrel halves` 读数中 `faces` 段 `PKG-3` 根文件（共享库部分）由 9 降为 0、`PKG-3` 二级目录仍 0、`barrel` 段 0；`pnpm -C packages/dsh-plugin-shared test` 与 `pnpm -r typecheck` 退出码 0
  - _Depends: 2.2_
  - _Boundary: SharedLibClientRelocation_
  - _Requirements: 5.4, 13.1, 13.2, 13.3, 13.4, 14.1, 15.1, 15.2_

- [x] 3. 批 2：Node 侧面收口（`host/` 退役 + 动作拆分 + 配置面提级）
- [x] 3.1 九包配置面汇到 `src/behaviors/config.ts`（schema）与 `src/shared/config.ts`（值面）
  - `git mv` 六包 `src/host/config.ts` 与 `dsh-git-worktree` 的 `src/host/settings.ts` 到各包 `src/shared/config.ts`（当时）
  - 各包 `src/index.ts` 的 `Config` 改为「原样再导出」形态；`dsh-session-notification` 已合规，直接沿用
  - 同批改相关文件的 `@module` 与 `tests/host/config.spec.ts` 的镜像位置
  - **方向反转注记（后经 `20261103-spec-config-face-split` 定稿）**：上列各条是任务当时的执行记录，`src/shared/config.ts` 是**当时**的目标落点，不涂改成假历史。最终落点由 `.kiro/specs/20261103-spec-config-face-split/` 定为分工：schema（`z.object(...)`、`defaultConfig`、嵌套 schema）落各包 `src/behaviors/config.ts`；值面（类型 / `CONFIG_DEFAULTS` / 无 IO 纯函数 / 标识常量）留 `src/shared/config.ts`。本节的完成判据只按下一条现行口径读
  - 可观察完成：9 个插件包（`dsh-plugin-shared` 不是插件包、无 `Config`）的 `src/**` 下 `z.object(` 只在 `src/behaviors/config.ts` 出现（0 个包例外）；九包 `src/index.ts` 均以 `export { Config } from './behaviors/config.ts'` 原样再导出（不别名、不包装）；`pnpm -r typecheck` 退出码 0；九包 `build` RC=0
  - _Depends: 2.3_
  - _Boundary: ConfigConsolidation_
  - _Requirements: 12.1, 12.2, 12.4, 12.5, 15.1, 15.2_

- [x] 3.2 (P) 工具面拆分为一动作一文件（11 个）
  - `dsh-cost-panel` 的 2 个工具、`dsh-git-worktree` 的 3 个工具、`dsh-figma-mcp` 的 6 个工具各自独立成文件，文件名取工具名的 kebab 形态
  - `dsh-figma-mcp` 的 `tool-map.ts`（工具名真源 + 参数 schema，被 6 个动作共用）进 `src/tools/shared/tool-map.ts`，该子目录不放 `index.ts`
  - 新建 `src/tools/index.ts` 作为面清单，导出各动作的注册单元数组，导入集合恰等于该面动作文件集合
  - 同批把 `tools` 相关用例镜像下沉到 `tests/tools/`，并改各文件 `@module` 为 `<包名>/tools/<模块>`
  - 本任务不改各包 `src/index.ts`（包入口的引用改写由 3.6 统一完成），因此任务结束时该包 typecheck 仍红——这是批 2 允许的批内中间态，断链判据只在 3.6 跑
  - 可观察完成：`faces` 段的 `R-2-CM-PKG-7` 在工具面为 0（无「一文件多动作」、无清单差集）；`tools/` 下 11 个动作文件各含恰好一个动作定义
  - 并行分组：3.2 / 3.3 / 3.4 同属一个并行组，共同依赖 3.1；三者分别只动 `tools/`、`commands/`、`routes/` 三个目录，`src/index.ts` 的改写统一由 3.6 完成，故扫描面无交集
  - _Depends: 3.1_
  - _Boundary: ActionFaceSplit(tools)_
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 4.1, 4.2, 6.1, 6.3, 14.1_

- [x] 3.3 (P) 命令面拆分为一动作一文件（3 条）
  - `dsh-git-worktree` 的 1 条与 `dsh-open-in-editor` 的 2 条命令各自独立成文件，文件名取命令名的 kebab 形态
  - 新建两包的 `src/commands/index.ts` 面清单，导出注册单元数组
  - 同批把命令面用例镜像下沉到 `tests/commands/`，并改 `@module` 为 `<包名>/commands/<模块>`
  - 本任务不改各包 `src/index.ts`（由 3.6 统一完成），任务结束时 typecheck 仍红属批 2 允许的中间态
  - 可观察完成：`faces` 段的 `R-2-CM-PKG-7` 在命令面为 0；每条命令一个文件且恰含一个注册调用
  - _Depends: 3.1_
  - _Boundary: ActionFaceSplit(commands)_
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 4.1, 4.2, 6.1, 6.3, 14.1_

- [x] 3.4 (P) 路由面拆分为一动作一文件（18 条）
  - 六个 `routes.ts` 与 `voice-endpoint.ts` 的路由、以及 `dsh-session-notification` 的 `host-events.ts` 里那一条路由，各自独立成文件，文件名取 `path` 末段的 kebab 形态
  - `dsh-session-notification` 的 `host-events.ts` 按职拆开：路由部分进 `src/routes/`（本任务），事件订阅与 `webServer` 结构视图随 3.5 落 `src/behaviors/host-events.ts`（本任务不落 `behaviors/`，避免与 3.5 的边界重叠）
  - 新建七包 `src/routes/index.ts` 面清单，导出组合后的 `makeRoutes`
  - 同批把路由面用例镜像下沉到 `tests/routes/`，并改 `@module` 为 `<包名>/routes/<模块>`
  - 本任务不改各包 `src/index.ts`（由 3.6 统一完成），任务结束时 typecheck 仍红属批 2 允许的中间态
  - 可观察完成：`faces` 段的 `R-2-CM-PKG-7` 在路由面为 0；18 个动作文件各含恰好一条带 `path` 的路由定义
  - _Depends: 3.1_
  - _Boundary: ActionFaceSplit(routes)_
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 4.1, 4.2, 6.1, 6.3, 14.1_

- [x] 3.5 九包非动作 `host/` 文件下沉 `behaviors/`
  - 以 `git mv` 把 `host/` 其余文件按语义移入 `src/behaviors/`，保留 `dsh-cost-panel` 的 `balance/` 与 `usage/`、`dsh-git-worktree` 与 `dsh-open-in-editor` 的 `core/` 相对结构
  - 同批把对应用例镜像下沉 `tests/behaviors/**`，并改 `@module` 为 `<包名>/behaviors/<模块>`
  - 可观察完成：九包 `src/host/` 目录下不再有文件；`halves` 段的 `R-1-CM-NAME-6` 一级目录命中由 68 降为 0
  - _Depends: 3.1, 3.2, 3.3, 3.4_
  - _Boundary: NodeFaceMigration, TestMirrorSync_
  - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.3, 3.4, 11.1, 11.3, 14.1, 15.1_

- [x] 3.6 批 2 收口核对与包入口组合面改写
  - 改写九包 `src/index.ts` 的导入来源：注册单元经各面 `index.ts`，服务工厂经 `behaviors/`，`Config` 经 `shared/config.ts`
  - 复核面与面之间无互相 import、`src/index.ts` 作为组合点自由 import 各面、`src/` 下无 `.tsx` / `react` 值导入 / `node:` 越界
  - 跑 `node scripts/check-repo.mjs halves faces imports` 取读数并落 `logs/spec-src-faces-batch2.log`，stdout 只回各子段计数与退出码；子项计数从该日志现算：`grep -cE '^[^:]+(:[0-9]+)?: R-1-CM-NAME-6: ' logs/spec-src-faces-batch2.log`
  - **方向反转注记**：上列「`Config` 经 `shared/config.ts`」是任务当时的执行记录；`Config` schema 的落点后经 `.kiro/specs/20261103-spec-config-face-split/` 反转为 `src/behaviors/config.ts`，`src/shared/config.ts` 只留值面（类型 / `CONFIG_DEFAULTS` / 无 IO 纯函数 / 标识常量）。
  - 可观察完成：`halves` 的 `R-1-CM-NAME-6` = 0 且 `R-2-CM-PKG-1` = 0；`faces` 的 `R-2-CM-PKG-7` = 0 且面 barrel 互引 = 0；`imports` 的 `R-1-CM-TYPE-6` = 0；`pnpm -r typecheck` 退出码 0
  - _Depends: 3.5_
  - _Boundary: NodeFaceMigration, BarrelPlacement, FaceOwnershipGuard_
  - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 6.1, 6.2, 6.3, 10.1, 10.2, 10.3, 11.1, 11.3, 15.2_

- [x] 4. 批 3：client 侧面收口（`i18n/` + `contracts/` + 根文件归位 + 门面白名单）
- [x] 4.1 文案字典迁入 `src/client/i18n/index.ts`
  - `git mv` 九包 `src/client/locales.ts` 到各包 `src/client/i18n/index.ts`；`NS` 取值与 `zh`/`en` 字典内容逐字不变
  - 同批改该文件 `@module` 为 `<包名>/client/i18n`，并改所有引用方的相对导入路径
  - 同批把 `locales` 相关用例镜像下沉 `tests/client/i18n/`
  - 可观察完成：九包 `src/client/` 根不再有 `locales.ts`；`NS` 与各自 `cordis.patch.yml` 条目 id 仍同值；引用方 `pnpm -r typecheck` 退出码 0
  - _Depends: 3.6_
  - _Boundary: ClientRootRelocation_
  - _Requirements: 5.1, 14.2, 15.1, 15.2_

- [x] 4.2 两个契约文件迁入 `src/client/contracts/`
  - `git mv` 九包 `src/client/css-modules.d.ts` 与八包 `src/client/slot-contract.ts` 到各包 `src/client/contracts/`，文件内容不改
  - 同批把这两个文件的伴随用例镜像下沉 `tests/client/contracts/`
  - 可观察完成：`src/client/` 根不再有这两个文件，且 `checkSlots` 对 `slot-contract.ts` 的豁免仍成立（路径仍以 `/slot-contract.ts` 结尾）；`pnpm -r typecheck` 退出码 0
  - _Depends: 4.1_
  - _Boundary: ContractRegistration_
  - _Requirements: 5.2, 14.1, 15.1, 15.2_

- [x] 4.3 client 根组件与引擎逻辑归位
  - 按「组件与其同名 `.module.css` 一起平铺到注册所在落点表目录」搬 5 个 `.tsx` 与其 4 个 `.module.css`
  - 按「非渲染逻辑 → `client/behaviors/`」搬 `engine` / `store` / `api` / `sounds` / `polling` 类文件（含 `dsh-ui-plus/src/client/styles.ts` → `src/client/behaviors/styles.ts`，它是第 5 处运行期注入的载体，批 4 的 5.3 在新路径上改写它）；按「纯文案键表 → `i18n/` 或 `assistant/`」搬 `labels.ts` 类文件
  - 同批把对应用例镜像下沉 `tests/client/<落点表目录>/`，并改所有 `@module` 为 `<包名>/client/<落点表目录>/<模块>`
  - 可观察完成：`faces` 段的 `R-2-CM-PKG-3` 根文件命中由 63 降为 0（九包部分；基线 72 中的共享库 9 条已在批 1.5 归零），二级目录命中保持 0；`client/` 根只剩 `index.ts`；`pnpm -r typecheck` 退出码 0
  - _Depends: 4.1, 4.2_
  - _Boundary: ClientRootRelocation_
  - _Requirements: 3.2, 5.3, 5.4, 5.5, 11.2, 14.1, 15.1, 15.2_

- [x] 4.4 包入口门面白名单收口
  - 把四处越界值导出从包入口移出：`CONFIG_DEFAULTS`（`dsh-figma-mcp`）随 `Config` 留 `shared/config.ts` 且不再从包入口导出；`buildWorktreeInstruction` 落 `dsh-git-worktree/src/behaviors/`
  - 同批改本包用例对包入口的导入为这些新落点，并确认无跨包消费者
  - 可观察完成：`faces` 段的门面白名单命中由 5 降为 0；包入口只剩 `name` / `inject` / `apply` / `Config` 与 `./version.ts` 的来源符号，无 `export * from`
  - _Depends: 4.3_
  - _Boundary: FacadeTrim, BarrelPlacement, ConfigConsolidation_
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 4.3, 15.3, 15.4_

- [x] 4.5 批 3 收口核对
  - 跑 `node scripts/check-repo.mjs halves barrel faces imports` 取读数并落 `logs/spec-src-faces-batch3.log`
  - 子项计数从该批自建日志现算（**不新增 `report.mjs` 聚合输出**，本 feature 不改该文件）：`grep -cE '^[^:]+(:[0-9]+)?: R-2-CM-PKG-3: ' logs/spec-src-faces-batch3.log`
  - 复核 UI 面入口 `src/client/index.ts` 未改名、`tsdown` browser 入口未变、`package.json` 的 `exports["./client"]` 未变
  - 可观察完成：`faces` 段五个子项（`PKG-3` 二级目录 / `PKG-3` 根文件 / `NAME-5` 互引 / `PKG-7` 一动作 / `NAME-5` 门面）全部 0；`barrel` 段 0；`imports` 的 `TYPE-6` 0；`pnpm -r typecheck` 退出码 0
  - _Depends: 4.1, 4.2, 4.3, 4.4_
  - _Boundary: ClientRootRelocation, BarrelPlacement, FaceOwnershipGuard_
  - _Requirements: 4.1, 4.3, 4.4, 5.4, 5.5, 10.1, 10.2, 10.3, 15.3, 15.4_

- [x] 4.6 批 3.5：判定路径与登记项修正（不参与任何读数归零判据）
  - **本任务属条款/判定器登记动作，不参与任何读数归零**：批前批后 `check:repo` 读数完全相同，完成标志不是「某子段归零」
  - `scripts/check-repo.mjs` 的 `checkLocales`：**只改取文件路径的常量**（`src/client/locales.ts` → `src/client/i18n/index.ts`，过渡期两处都探），**不改任何判据逻辑**（匹配规则、报错编号、豁免条件都不动）
  - `docs/standards/2-common-跨包共享与复制.md` 的 `R-2-CM-SHARE-2`：两条登记路径与伴随断言的路径字样改为 `src/client/contracts/...`，两栏理由与判定方式不动——这是条款正文变更，已在设计 §1.2 显式登记为唯一例外
  - 用负例确认 `locales` 段仍在判：把某包 `NS` 改成与 patch 条目 id 不同的值 → 期望 `R-1-CL-I18N-1` 一条，随后还原
  - 可观察完成：负例报出 `R-1-CL-I18N-1` 一条并点名该包，撤销后该段零命中；`SHARE-2` 的两条登记路径与仓内实际文件逐一对应；本任务开工前后的 `node scripts/check-repo.mjs` 读数逐项相同
  - _Depends: 4.1, 4.2_
  - _Boundary: GatePathFix_
  - _Requirements: 5.6, 14.5, 14.4_

- [x] 5. 批 4：样式归零
- [x] 5.1 (P) `dsh-git-worktree` 三处运行期注入改静态 `.module.css`
  - `fork-entry-menu.ts`、`legacy/hero-arming-injection.ts`、`legacy/workspace-menu-adapter.ts` 的 `createElement('style')` + `textContent` 组合改写为静态 `.module.css`，用根元素属性或属性选择器做静态门控（`fallbackCellCss` 是纯静态文本，直接落类名）
  - 同批改断言样式注入的用例，逐包跑 `pnpm -C packages/dsh-git-worktree test`
  - 可观察完成：该包 `styles` 段运行期注入命中由 3 降为 0；`pnpm -C packages/dsh-git-worktree test` 退出码 0
  - 并行分组：5.1 / 5.2 / 5.3 同属一个并行组，共同依赖 1.2 与批 3 / 批 3.5 的收口（4.5、4.6）；三者分别只动三个不同包的文件，互不触碰
  - _Depends: 1.2, 4.5, 4.6_
  - _Boundary: StyleConsolidation(git-worktree)_
  - _Requirements: 9.1, 9.4, 9.5, 9.6_

- [x] 5.2 (P) `dsh-open-in-editor` 一处运行期注入改静态 `.module.css`
  - `workspace-menu/dom.ts` 的运行期注入改写为静态 `.module.css` 并用本插件独有类名前缀或属性选择器门控
  - 同批改依赖该注入的用例，逐包跑 `pnpm -C packages/dsh-open-in-editor test`
  - 可观察完成：该包 `styles` 段运行期注入命中由 1 降为 0；`pnpm -C packages/dsh-open-in-editor test` 退出码 0
  - _Depends: 1.2, 4.5, 4.6_
  - _Boundary: StyleConsolidation(open-in-editor)_
  - _Requirements: 9.1, 9.4, 9.5, 9.6_

- [x] 5.3 (P) `dsh-ui-plus` 一处运行期注入改静态 `.module.css`
  - `src/client/behaviors/styles.ts`（4.3 已把它从 `client/` 根归位）的运行期注入改用静态 `.module.css`（前缀与 dense 取值都是包常量，可直接落静态选择器）；若改写后该模块不再承载任何运行期逻辑，则删除它并同步清理引用
  - 同批改 `smoke.spec.ts` 对 `STYLE_TAG_ID` 的断言形态；该包若需 CSS Modules 走 Vite 管线则在其 `vitest.config.ts` 传 `inline`
  - 可观察完成：该包 `styles` 段运行期注入命中由 1 降为 0；`pnpm -C packages/dsh-ui-plus test` 退出码 0
  - _Depends: 1.2, 4.5, 4.6_
  - _Boundary: StyleConsolidation(ui-plus)_
  - _Requirements: 9.1, 9.4, 9.5, 9.6_

- [x] 5.4 `dsh-cost-panel` 399 行静态内联样式对象改 `.module.css`
  - `src/client/components/panels/styles.ts` 的静态内联样式对象改写为与消费组件同名的 `.module.css` 类名，消费组件改用类名引用；动态数值保留行内写出
  - 同批删掉该文件并跑 `pnpm -C packages/dsh-cost-panel test`
  - 可观察完成：`cost-panel/src/client/components/panels/styles.ts` 不再存在；该包无新增静态 `style={{` 字面量；`pnpm -C packages/dsh-cost-panel test` 退出码 0
  - _Depends: 5.1, 5.2, 5.3_
  - _Boundary: StyleConsolidation(cost-panel)_
  - _Requirements: 9.2, 9.4, 9.6_

- [x] 5.5 `rows` 局部类名化与 `isolation` 冗余 `:global()` 清理
  - `dsh-open-in-editor/src/client/components/workspace-menu/rows.module.css` 的 8 处 `:global(.dsh-open-in-editor-*)` 改为本文件局部类名（`.row` / `.rowIcon` / `.rowLabel` / `.rowError` 等），消费侧 `rows.tsx` 改用 `css.xxx` 映射；`dom.ts` 的 `ROW_CLASS` 字符串常量与 `${ROW_CLASS}-icon|-label|-error` 拼接一并替换（跨 `dom.ts` / `mount.ts` / `rows.tsx` 与两个 spec，约 31 处）
  - 选择器形态对齐同仓兄弟插件既有范例 `dsh-git-worktree/src/client/components/legacy/workspace-menu-adapter.module.css`（该文件已是「局部类名 + 标记属性」的完成态）：行基类走复合选择器 `.row[data-dsh-open-in-editor-row]`，hover / focus-visible 同前缀复合——借用官方 cell 类名成功时行不带本表类名，门控与互斥由复合选择器**静态**表达，不另造运行期判断；图标 / 文案 / 错误态三个子元素类名恒挂，用平铺局部类名 `.rowIcon` / `.rowLabel` / `.rowError`（借用成功时它们换成官方 `_itemIcon` / `_itemLabel`，天然互斥）
  - `dom.ts` 的 `ROW_CLASS` 常量随消费点归零**一并删除**（它不是跨包契约，跨包独立靠 marker）：外部 / 测试定位改由 `ROW_MARK_ATTR` 承担；`workspace-dom.spec.ts` 里钉值 `expect(ROW_CLASS).toBe('dsh-open-in-editor-row')` 随之删除，容器类名断言改为断言 CSS Modules 导出值（`legacy-menu.spec.tsx:20,563` 已有同款范例），不再钉字面量
  - `dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx` 的副作用导入**本任务不动**：它的 37 处 `:global` 属深选共享壳，随 6.5 的样式下沉一并处理（届时改为具名导入 + 局部覆盖）
  - 跑该包的测试
  - 可观察完成：`rows.module.css` 的 `:global(` 计数为 0；导入形态与实现相符（rows 具名）；`pnpm -C packages/dsh-open-in-editor test` 退出码 0
  - _Depends: 5.1, 5.2, 5.3_
  - _Boundary: StyleConsolidation(side-effect-imports)_
  - _Requirements: 9.3, 9.5_
  - _判据修订说明：原判据「全仓 `import '<x>.css'` 形态为 0 处」不可达成——`rows` 走局部类名后确实具名导入，但 `isolation` 是纯属性选择器样式表、CSS Modules 对其导出空对象，具名导入无对象可绑定；`worktree-settings-card` 待 6.5。故判据改为按文件形态分别给出，而非全仓归零。_

- [x] 5.6 批 4 收口核对
  - 跑 `node scripts/check-repo.mjs styles` 取三类形态读数并落盘
  - 复核每个组件与其 `.module.css` 同名同目录、无 `!important` 新增、无 `styles/` 目录
  - 处置 `dsh-plugin-shared` 的 `fallbackCellCss`：5.1 删本包 2 处消费、5.2 删 open-in-editor 1 处后已无任何生产消费者（只剩 shared 自身测试）——删除该导出并同步清测试与引用，或若判定保留则在本条写明保留理由，不允许「无消费者且无说明」
  - 可观察完成：`styles` 段三类形态全部 0（运行期注入由 5 归零）；参与本批的五个包 `pnpm -C packages/<pkg> test` 全部退出码 0；`fallbackCellCss` 要么全仓零命中、要么有明示保留理由
  - _Depends: 5.4, 5.5_
  - _Boundary: StyleConsolidation_
  - _Requirements: 9.5, 9.6_

- [x] 6. 批 5：收尾与路径同步
- [x] 6.1 `tests/` 镜像收尾与留根判据复判
  - 复核每包 `tests/` 一级目录集合 **⊆** 该包 `src/` 一级目录集合 ∪ `{stubs}`（**不是「等于」**：某面无专属用例时不该为镜像而建空目录，空目录本身是缺陷；反向包含由 `R-1-CM-TEST-1`「`tests/` 下不得出现 `src/` 不存在的目录」兜住）；确认 `tests/host/` 已随批消失、无空目录残留
  - 对留在 `tests/` 根的用例按 `R-1-CM-TEST-8` 复判（横跨两面或零 `src` 导入才可留根）
  - 口径裁定（**实测已验，勿重算**）：`check-repo.mjs` 的 `checkTests` 把「面」映射成 `/(?:\.\.\/)+src\/(client|host)\//` + 特例 `src/index.ts → 'host'`。`host` 作为面已在批 2（3.5）退役，但该特例在六面布局下**语义等价于「入口组合面」**：`src/index.ts` 是各面 barrel 的再导出位（4.4 门面白名单的判定对象），按 `1-common-测试形态.md:84`「`src/shared/` 与 `src/version.ts` 不计入面计数」的同一口径，入口**计入**一个面单位。故本任务**不改判定行为**，只把实现里的 `'host'` 概念名与注释改成「入口组合面」以免后续误读；全仓 **22** 个根用例逐一复判后**有 2 个是两面**（`open-in-editor/smoke.spec.ts`、`ui-plus/smoke.spec.ts`，均为 `{入口, client}`，合法留根），其余 20 个为 0 面、0 个一面（10 个 `version.spec.ts` 只 import `src/version.ts`；`figma-mcp/bundle-entry-id.spec.ts` 只 import `src/shared/config.ts`；其余零点导入），按同口径均合法留根
  - 可观察完成：`node scripts/check-repo.mjs tests` 的 `R-1-CM-TEST-1` 命中 0 条，`R-1-CM-TEST-8` 命中数不因迁移新增

  - _Depends: 5.6_
  - _Boundary: TestMirrorSync_
  - _Requirements: 11.1, 11.2, 11.3, 11.4_

- [x] 6.2 `@module` 标签残留核查与改写收尾
  - 全量核查 `packages/*/src/**` 的 `@module` 标签：含 `host` 段为 0 个、`/client/locales` 形态为 0 个，且每个 `.ts` / `.tsx` 文件都有标签
  - 补齐迁移中漏改与新建文件漏写的标签，形态一律 `<包名>/<面>/<模块>`（共享库取 `node` / `client`）
  - 注意：动作拆分与面清单会让标签总数**净增约 30**（新建 32 个动作文件 + 12 个面清单，删除 14 个聚合文件），因此断言的是「每个文件都有标签」而不是「总数不变」
  - 口径裁定（**已实测，勿重跑**）：`@module [^ ]+/host/` 与 `@module [^ ]+/client/locales` 两形态**当前均已为 0**；`packages/*/src` 下 `.ts` / `.tsx` 共 282 个，缺标签恰好 **9** 个，全部是 9 个包各自的 `src/client/contracts/css-modules.d.ts`（4.2 迁入的模块类型垫片，内容为 `declare module '*.module.css'` / `declare module '*.css'`）。**裁定：这 9 个 `.d.ts` 也要补标签**——`R-1-CM-DOC-3` 写的是「每个 `src/**/*.ts`」，未豁免声明文件，补标签能彻底消掉「`.d.ts` 算不算」这类口径争议。标签形态按「去掉扩展名」的双扩展名读法取 `@module <包名>/client/contracts/css-modules`（去掉 `.d.ts`，不写成 `css-modules.d`），定位句写清「CSS Modules 与纯 CSS 的模块类型垫片（宿主虚拟模块）」
  - **实测到的真实标签约定（30+ 文件一致，勿按字面「去掉扩展名」翻改）**：`src/index.ts` 写 `@module <包名>`（无面、无模块段）；`<dir>/index.ts` 写 `@module <包名>/<面>/<dir…>`（**省略尾段 `index`**），如 `src/client/i18n/index.ts` → `dsh-cost-panel/client/i18n`。按字面「相对 `src/` 去掉扩展名的路径」严格执行会在全仓产出 **49 个假阳性**（10 个 `src/index.ts` + 30 余个 `index.ts` + 9 个 `contracts/slot-contract.ts`），故本任务**不改这 30+ 个既有标签**，改为在 `R-1-CM-DOC-3` 的**条款段**就地补明这个省略约定（落条款段而非判定方式段：该段落定义标签形态本身，且 `check-repo` 并无 `R-1-CM-DOC-3` 的机械判定器，写进判定方式段是空话）。同时补一句 `.d.ts` 的双扩展名读法（`.d.ts` 整体视为扩展名），否则字面「去掉扩展名」会把 9 个 `css-modules.d.ts` 读成 `css-modules.d`
  - **`client/contracts/` 目录的目录级标签（本任务要修的真问题）**：`css-modules.d.ts` 共 **9** 个（9 个插件包，含 `dsh-ui-plus`），`slot-contract.ts` 只有 **8** 个（**`dsh-ui-plus` 没有这个文件，不要去创建**）。现状 `slot-contract.ts` 的标签是**目录级**的 `<包名>/client/contracts`，与「模块段 = 路径」不符。处置：这 8 个 `slot-contract.ts` 就地改为 `<包名>/client/contracts/slot-contract`、9 个 `css-modules.d.ts` 新增 `<包名>/client/contracts/css-modules`（对齐 `dsh-plugin-shared/src/client/contracts/` 的逐文件先例：`settings-slot` / `slot-names`）。实测底数：改前全仓 `@module` 标签 **273 个 / 重复 0 组**、标签与路径不符恰好 **8 条且全部是 `slot-contract.ts`**；改后应为 **282 个 / 重复 0 组 / 不符 0 条**
  - 可观察完成：`grep -rE '@module [^ ]+/host/' packages/*/src` 输出 0 行；缺标签的 `.ts` / `.tsx` 文件数为 0；8 个含 2 文件的 `contracts/` 目录内两标签互不相同、`dsh-ui-plus` 的目录 1 文件 1 标签；全仓 `@module` 标签数 = `src/**` 的 `.ts` / `.tsx` 文件数（282）、重复 0 组、标签与路径不符 0 条；`R-1-CM-DOC-3` 的条款段含 index 省略约定与 `.d.ts` 双扩展名读法；`pnpm check:standards` 退出码 0
  - _Depends: 6.1_
  - _Boundary: AnnotationSync_
  - _Requirements: 14.1, 14.2, 14.4_

- [x] 6.3 `docs/limits` 现状路径同步
  - 替换 `docs/limits/{cost-panel,git-worktree}.md` 里 5 处 `src/host/` 与 3 处 `tests/host/` 为目标路径。**映射表（已逐一实测，直接照用）**：
    - `git-worktree.md:16`：`src/host/manager.ts` → `src/behaviors/manager.ts`
    - `cost-panel.md:18` 与 `:35`：`src/host/usage/usage-index.ts` ×2 → `src/behaviors/usage/usage-index.ts`
    - `cost-panel.md:24`：`src/host/quota.ts` → `src/behaviors/quota.ts`
    - `cost-panel.md:21`：`tests/host/config.spec.ts` → `tests/shared/config.spec.ts`
    - `cost-panel.md:36`：`tests/host/usage/usage-index.spec.ts` → `tests/behaviors/usage/usage-index.spec.ts`
    - `cost-panel.md:37`：`tests/host/apply.spec.ts` → `tests/behaviors/apply.spec.ts`
    - `cost-panel.md:37`：`src/host/tools.ts` —— **该文件已不存在**（3.2 一动作一文件拆分后落在 `src/tools/session-usage.ts` / `src/tools/opencode-go-quota.ts` / `src/tools/index.ts`）
  - **`cost-panel.md:37` 的「未覆盖面①」须据实重写，不能只换路径**：该条现写「`src/host/tools.ts` 注册处的 `as never` 仍在」。实测 `git grep -n 'as never' HEAD -- 'packages/dsh-cost-panel/src'` **零命中**——该 cast 已在批 2（3.2，提交 `7c2c799`）随工具面拆分消失，也未被搬到新落点。故这条未覆盖面已闭合：就地改为「①已闭合：注册处的 `as never` 随 3.2 工具面拆分移除，`session_usage` 的参数与 `output.schema` 形状现由 `src/tools/session-usage.ts` 直接声明并受 `tsc` 检查」，保留 ②③ 两条未覆盖面原文不动（不夸大也不缩小结论）
  - 同步 `docs/limits/open-in-editor.md:24`：现写兜底为「用 `<style id="dsh-open-in-editor-menu-styles">` 幂等注入的自备表」，5.2 改为静态 `rows.module.css`、5.5 又把该表改成**局部类名 + 行标记属性复合选择器**（`.row[data-dsh-open-in-editor-row]`）后已成不实陈述，就地改为「构建期静态 `.module.css`、门控 = 局部类名 + `data-dsh-open-in-editor-row` 复合选择器；外部 / 测试定位一律用 marker 属性，类名已哈希不可作契约」措辞（5.2 / 5.5 收口时均已显式登记归属本任务）
  - 不改三节结构与后果词
  - 可观察完成：`grep -rn 'src/host' docs/limits/` 输出 0 行；`grep -rn 'tests/host' docs/limits/` 输出 0 行；`grep -rn '<style id=' docs/limits/` 输出 0 行；`docs/limits/cost-panel.md` 里不再出现「`as never` 仍在」；`node scripts/check-repo.mjs limits` 仍零命中
  - _Depends: 6.2_
  - _Boundary: AnnotationSync_
  - _Requirements: 14.3, 14.4_

- [x] 6.4 `locales` 段旧路径探测分支收口
  - 删掉 `scripts/check-repo.mjs` 的 `checkLocales` 里保留的旧路径（`src/client/locales.ts`）探测分支，只留 `src/client/i18n/index.ts`
  - 一并收口 4.x 阶段明确归口到本任务的两处缺陷：① figma 的 `NS = ENTRY_ID`（import 自 `shared/config.ts`）对 `/export const NS\s*=\s*'([^']+)'/` 恒 `match === null`，路径修好后该包仍静默不判——放宽正则到能吃标识符引用，或对该包单判 `ENTRY_ID` 与 patch 条目 id 同源；② 评估 `scripts/check-repo.mjs:482` 的 `if (!listTrackableFiles(srcDir).includes(target)) continue`（与 `checkLocales` 同族的「路径不在面就静默跳过」形态），能一行收紧就收紧，不能则写明为何保留
  - 口径裁定（**已实测，勿重跑**）：
    - ①的落地建议（可自行择优，但**负例必须能红**）：把 NS 提取改成「右值二选一」——右值是引号字面量就直取，右值是裸标识符就在**同包** `src/**/*.ts` 里找 `export const <标识符>\s*=\s*'([^']+)'` 取其值。实测 `dsh-figma-mcp/src/shared/config.ts:23` 是 `export const ENTRY_ID = 'heavenzhen999-dsh-figma-mcp'`，patch 条目 id 取自 `scripts/lib/repo.mjs:270` 的 `patchEntryId`（命中首个 `heavenzhen999-` 前缀的 `- id:` 行），两者当前同值，故修好判定后**读数仍应为 0 命中**——不是新增违规，而是把原本瞎掉的判定接上
    - ②的收紧是**零读数变更**：实测 10 个包**全部**有 `src/index.ts`，故把 `continue` 改成 `add('R-1-CM-NAME-5', …, '非共享包缺 src/index.ts 包入口')` 不会新增任何命中，只关闭「入口文件被改名 / 删除后门禁静默放行」这个洞。**按此收紧**，不保留静默跳过
  - 复跑 4.6（批 3.5）的负例（把某包 `NS` 改成与 patch 条目 id 不同的值）确认单口径下该段仍在判，随后还原
  - 可观察完成：`checkLocales` 只探一条路径且负例报出 `R-1-CL-I18N-1` 一条；**figma 包做同样负例也能报出**（改 `ENTRY_ID` 值与 patch 条目 id 不同 → 命中 figma）；单口径下 `node scripts/check-repo.mjs locales` 通过
  - _Depends: 6.3_
  - _Boundary: GatePathFix_
  - _Requirements: 14.5_

- [x] 6.5 共享组件样式自持（结构项·机制与试点）
  - **前提修正（已实测，勿重跑）**：原设想「消费包导入 shared 的 `.module.css`、再用局部类名追加覆盖」**不成立**——消费者无法对着另一个模块**哈希后**的类名写选择器，跨包 CSS import 没有合法用例。实测证据：`worktree-settings-card.module.css` 共 271 行，**零个**局部类选择器，37 条规则 100% 是 `:global(.dsh-plugin-shared-*)` 的**整份 chrome 副本**（不是覆盖）；9 包合计出现 26 个不同的共享类名，副本逐字一致（`shell-css-consistency.spec.ts` 已在守）。故本任务改为「共享组件样式自持」：视觉搬进 shared 自己的 `.module.css`，消费包副本整段删除，**不需要任何覆盖机制**。原「`resolveCssSource` 支持包名解析」随之作废，本任务**不碰 `scripts/`**。
  - `dsh-plugin-shared` 新增三份与其组件同名同目录的 `.module.css`：`src/client/components/settings/settings-card-shell.module.css`、`src/client/components/base/setting-row.module.css`、`src/client/components/plugins-settings-tab.module.css`（**与各自组件同目录**：`setting-row.tsx` 与 `plugins-settings-tab.tsx` 都在 `components/` 下，`R-1-CL-I18N-4` 要求同名同目录）。键名沿用 `components/classes.ts` 的局部命名（卡壳 `shell` / `shellOpen` / `header` / `headerText` / `headerTitle` / `headerMeta` / `headerVersion` / `headerDesc` / `chevron` / `chevronOpen` / `body` / `loading` / `error` / `footer` / `unsaved` / `saved` / `saveFailed` / `discard` / `save`；行 `row` / `rowText` / `rowTextClickable` / `title` / `desc`；Tab `tabList` / `tabEmpty`），共 26 个，须与 9 包副本里出现的类名集合**双向相等**
  - **派生源（已实测，勿手写数值）**：`dsh-git-worktree/src/client/components/settings/worktree-settings-card.module.css` 这一个文件就含**全部 26 个**共享类名，与全仓 9 包并集逐字相同（差集为空）。故三份共享 `.module.css` 由该文件**机械派生**：把 `:global(.dsh-plugin-shared-<名>` 替换成 `.<名>`，并去掉该选择器末尾的配对 `)`；声明体一律照抄。该文件的 **34 条顶层规则**（25 卡壳 + 7 行 + 2 容器；`save` 有两段故比 33 条选择器计数多 1）全部是 `:global(.类名)` + 伪类 / 属性后缀的简单形态（`:global(.dsh-plugin-shared-shell:hover)` → `.shell:hover`、`:global(.dsh-plugin-shared-row[data-first='true'])` → `.row[data-first='true']`），无后代选择器、无复合类名，变换无损。**键名一律 camelCase**（`.dsh-plugin-shared-shell-open` → `.shellOpen`、`-header-text` → `.headerText`），与 `classes.ts` 的导出名逐字对齐——`dual(key)` 靠的是同一个 key 同时索引 `css` 与 `classes`，用 kebab 名就索引不到。实测核对：把派生源的 kebab 名转 camel 后与三份新文件做「选择器 + 声明体」集合比对，**34 = 34、缺失 0、多出 0**。
    另注：源里有三条**多选择器规则**（`:global(.dsh-plugin-shared-discard), :global(.dsh-plugin-shared-save)` 及其 `:focus-visible` / `:disabled` 变体），派生后是 `.discard, .save` 形态，逐项替换即可。
  - 注意 `:global(.dsh-plugin-shared-save)` 出现 **2 次**（两段规则同选择器），派生后 `.save` 也会有两段——这是原样保留，不是错误，别合并（这也正是 34 = 19+5+2 之外多出的那 1 条规则的来源：键集并集仍是 26）。按组件归属拆三份：
    - `settings-card-shell.module.css`（19 键）：`shell` / `shellOpen` / `header` / `headerText` / `headerTitle` / `headerMeta` / `headerVersion` / `headerDesc` / `chevron` / `chevronOpen` / `body` / `loading` / `error` / `footer` / `unsaved` / `saved` / `saveFailed` / `discard` / `save`
    - `setting-row.module.css`（5 键）：`row` / `rowText` / `rowTextClickable` / `title` / `desc`
    - `plugins-settings-tab.module.css`（2 键）：`tabList` / `tabEmpty`
  - 过渡期落地方式：三个组件各加一个本文件内的 `dual(key)` 助手返回 `` `${css[key]} ${classes[key]}` ``，className 处改调 `dual(...)`（19 + 5 + 2 = 26 个应用点）。6.6 把 `classes` 退场时只需把 `dual` 收成 `css[key]` 再内联，不用重排 26 处。
  - **共享包是源码直出包（已实测，别按插件包的经验写验收）**：`dsh-plugin-shared/package.json` 的 `scripts` 只有 `typecheck` / `test`，**没有 `build`**，也没有 `tsdown.config.ts`；`exports` 直接指向 `src/index.ts` / `src/client/index.ts`。故本任务的验收只含 shared 的 `typecheck` 与 `test`，**不含 build**；shared 的 `.module.css` 会在**消费包**打包时被内联，`tagId = <消费包名>/<css 文件名>`。
  - **`export * as classes` 不可删（前置纠正）**：`packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx:43` 有 `classes as sharedClasses`，并在第 615/616 行用 `sharedClasses.title` / `sharedClasses.desc` 给自己的两个 `<span>` 上样式。故 6.5 只删零消费的 `TOKEN_SWITCH_*` 三个常量，**保留 `classes.ts` 与 `export * as classes`**；6.6 把 `classes.ts` 的 26 个导出**重新实现为三份 `.module.css` 的哈希类名合并映射**（导出名与键名都不变），这样 `sharedClasses.title` 这类消费点无需改动即可自动跟随。
  - `dsh-plugin-shared` 需补 `src/client/contracts/css-modules.d.ts`（本包至今零 CSS，没有这份垫片；9 个插件包各有同名文件，逐字复制 `declare module '*.module.css'` + `declare module '*.css'`，并按 6.2 的口径加 `@module dsh-plugin-shared/client/contracts/css-modules` 标签）
  - **过渡期双类（关键，不可省）**：三个组件渲染时节点同时挂 `css.xxx` 与 `classes.xxx`，后者标 `@deprecated 过渡期，6.6 移除`。理由：其余 8 包的 `:global(.dsh-plugin-shared-*)` 副本要到 6.6 才删，缺了旧字面量这 8 包的卡在本提交后会**瞬间无样式**。两套声明逐字相同（副本守卫已保证），故级联顺序不影响视觉
  - `dsh-git-worktree` 试点：`worktree-settings-card.module.css` 的 37 处 `:global(.dsh-plugin-shared-*)` 整段删除——删后文件内**零选择器**，故连文件与 `worktree-settings-card.tsx` 的副作用导入一并删除（该卡不含任何独有形态）。该包 `tests/` 下没有按共享类名写的断言（已核），无需同步
  - `classes.ts` 的去留：`TOKEN_SWITCH_OFF_BORDER` / `TOKEN_SWITCH_ON_BRAND` / `TOKEN_SWITCH_THUMB_FOREGROUND` 三个 token 常量全仓**零消费**，随本任务删除并同步 `src/client/index.ts` 的 `export * as classes`；`classes.ts` 本体与 26 个字符串常量保留到 6.6（过渡期双类要用）
  - 实测依据（勿重跑）：`tagId = \`${packageName}/${basename(fileId)}\`` 含 packageName，同一份 shared `.module.css` 被不同消费包导入会得到不同 tagId，不冲突；`classes.ts` 头注释里「共享 `.module.css` 会让 tagId 在不同消费包间重复注入」的理由**已实测证伪**，须就地改写而非另加段落
  - 同步四处「零 CSS」表述（一律就地改写，不得新旧并存）：`packages/dsh-plugin-shared/README.md:60`、同文件 `:96`、`docs/limits/plugin-shared.md:5`、同文件 `:18`
  - **连带要改的第二个守卫（任务卡原先漏了）**：`packages/dsh-plugin-shared/tests/divider-rules.spec.ts` 的 `CARD_FILES` 硬编码了 9 份消费包 `.module.css`，并断言每份里都有 `:global(.dsh-plugin-shared-row[data-first='true'])` / `[data-last='true']` 的去线规则且顺序正确。试点包删掉该文件后这个 spec 会直接读文件失败。处置：把断言主体改为 shared 的 `setting-row.module.css`（真源，选择器形态变为 `.row[data-first='true']` / `.row[data-last='true']`），并保留一段**过渡期**对「其余 8 份消费包副本」的循环（清单去掉 git-worktree），6.6 再把这段删掉。
  - 重写 `packages/dsh-plugin-shared/tests/client/shell-css-consistency.spec.ts`：**分两段**——① 新增「shared 三份 module ↔ 26 个类名」的双向键集守卫（引用 ↔ 定义，形态照 5.4 的双向差集守卫，`css.<key>` 引用集与 CSS 顶层规则 `<key>` 定义集互为子集）；② 原「9 包 `[CARD_START, CARD_END]` 段逐字一致 + 8 包 TAB 段」**暂时保留**（过渡期 8 包仍有副本，这段仍是必要守护），注释写明「6.6 删除本段」
  - **新增条款 `R-1-CL-I18N-6` 与门禁实现**（本条同时是目录结构标准 `1-client-locales与样式.md` 的增强）：条款为「共享组件（`SettingsCardShell` / `SettingRow` / `PluginsSettingsTab`）的视觉由其自身 `.module.css` 承载；消费包**不得**在自身 `.module.css` 里以 `:global(.dsh-plugin-shared-*)` 复制整段 chrome」。四处同步改：① `docs/standards/1-client-locales与样式.md` 新增 `## R-1-CL-I18N-6` 段（条款 / 判定方式 / 负例 / 实测依据，形态照该文件既有条款）；② `docs/standards/README.md` §1 的 I18N 区间由 `-1..-5` 改为 `-1..-6`；③ `docs/门禁规范.md` §1 的 `R-1-CL-I18N-` 行补新条款的判定方式，**并顺手订正该行的陈旧状态词**：现写「部分落地（I18N-2/3 待落地；I18N-4 的 `styles` 段待补）」——`I18N-4` 的 `styles` 段（三类形态：非 module css / `styles/` 目录 / 运行期注入）本 spec 批 4 已全部落地且读数归零，该处「待补」已不成立，改为「已落地（三类形态读数归零）」；④ `scripts/check-repo.mjs` 的 `checkStyles` 增第四类形态——逐文件统计 `:global(.dsh-plugin-shared-` 出现次数，`>0` 即 `add('R-1-CL-I18N-6', path, …)` 报文件不带行号（同 I18N-4 形态一）
  - 门禁读数预期：本条加入后，git-worktree 试点已清、其余 **8 包各报 1 条（共 8 条）**，由 6.6 归零——与本 spec 迁移期「`check:repo` 必然红、按子条款读数归零判完成」的口径一致
  - `check:standards` 必须随本次改绿：`scripts/check-standards.mjs` 会校验条款序号连续与区间一致，缺 README 区间同步即判红
  - 可观察完成：`node scripts/check-repo.mjs styles` 报 `R-1-CL-I18N-6` **恰好 8 条**且逐条可对应到 8 个文件名（git-worktree 不在其中）；`grep -c ':global(' packages/dsh-git-worktree/src --include=*.css` 为 0；git-worktree 与 shared 的 `test` / `typecheck` / `build` 退出码均 0；git-worktree build 后 `lib/client.js` 内壳样式只注入一次（tagId 指向 shared 文件名）；`pnpm check:standards` RC=0
  - _Depends: 5.5_
  - _Boundary: SharedStyleSink_
  - _Requirements: 9.4_

- [x] 6.6 其余八包 settings card 样式下沉（批量迁移）
  - 按 6.5 验证过的形态，删 `open-in-editor` / `ui-plus` / `session-notification` / `cost-panel` / `figma-mcp` 六包里 settings card 的 `:global(.dsh-plugin-shared-*)` 区段；删完仍零选择器的 `.module.css` 连文件与副作用导入一并删（照 git-worktree 试点），仍有独有形态的保留并只删共享区段
  - **6 包的实测规模（勿按「整份副本」理解）**：这 6 个包**全都另有本包独有规则**，故**一个文件都不能删**，只删共享区段。逐包「顶层规则数 / 共享区段规则数 / 自有规则数」：`cost-panel` 92 / 34 / 58；`figma-mcp` 46 / 32 / 14；`open-in-editor` 72 / 35 / 37；`session-notification` 48 / 34 / 14；`ui-plus` 35 / 34 / 1。合计要删 **203** 条共享规则块。区段边界稳定可依：所有需删的规则选择器都含 `:global(.dsh-plugin-shared-`。
  - 注意 `figma-mcp` 只有 32 条、`open-in-editor` 有 35 条（不是一律 34）——这两个包用到的共享类名子集与其余包不同，逐文件按实际删除，**不要按 34 硬套**；门禁只判「该文件 `:global(.dsh-plugin-shared-` 出现次数 > 0」，删干净即为 0。
  - `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.module.css` 的文件头注释（第 4 行附近）还写着「`dsh-plugin-shared-*` 这些类名不做哈希改写，由本文件用 `:global(...)` 承接视觉」——共享组件改为样式自持后这句话就反了，须就地改写为「共享组件由其自身 `.module.css` 承载视觉，本文件不再承接」。
  - 退场过渡期双类：三个共享组件去掉 `classes.xxx`，`components/classes.ts` 与 `src/client/index.ts` 的 `export * as classes` 一并删除；同步删 `shell-css-consistency.spec.ts` 的「9 包副本逐字一致」段（该段注释已写明归属本任务）
  - **条款 `R-1-CL-I18N-6` 的判定面在 6.6 期间被订正（暴露了条款与门禁不一致）**：迁移时发现 `open-in-editor-settings-card.module.css` 的第 35 条「共享」规则其实是**本包对共享 `SettingRow` 的局部覆盖**（`.wsToggleBlock > :global(.dsh-plugin-shared-row)` 把末行 `padding: 12px 0` / `border-bottom: 1px` 压成 `0 0 8px` / `none`），不是整段 chrome 副本——而门禁判的是「选择器里出现 `:global(.dsh-plugin-shared-` 字面量」，分不出这两者。处置：① 条款改写成与门禁一致（**整段复制与单节点局部覆盖都算违规**），并写清合规替代路径——用共享组件**显式输出的数据属性**作锚点（`data-first` / `data-last`，由 `SettingRow` 的 `first` / `last` props 输出），配本包局部类名限域；② 该规则改写为 `.wsToggleBlock > [data-last='true']`，命中集合与原规则完全相同（`.wsToggleBlock` 内恰有一个 `<ToggleRow last>` 直接子元素）；③ 条款里登记已知边界：共享组件目前无 `className` 透传，故「传自身局部类名」暂不可用，将来加上后应改为首选路径。
  - **路径纠正**：三份共享 `.module.css` 与三个 `.tsx` 的实际落点是 `src/client/components/settings/settings-card-shell.*` 与 `src/client/components/{setting-row,plugins-settings-tab}.*`（任务原型误写成 `src/client/components/settings/components/`），按实际路径操作。
  - 逐包跑 `test` 与 `typecheck`
  - 可观察完成：`node scripts/check-repo.mjs styles` 的 `R-1-CL-I18N-6` 归零（6.5 加入该判据时预计 8 条）；全仓 `packages/*/src/**/*.css` 的 `:global(` 归零或仅余已逐条写明理由的个别项（≤5）；六包 `test` / `typecheck` 全绿；9 包 build 全绿（`dsh-plugin-shared` 无 `build` 脚本，只有 `typecheck` / `test`）——**本项已移交 6.8**：9 包中 `figma-mcp` 的 build 红经归因实验确认是任务 3.1（`6929e68`）引入的 client-bundle-purity 回归（基线树 build RC=0；仅替换这三个 `shared/config.ts` 即 RC=1），与 6.6 改动无关，详见 6.8；`pnpm check:standards` 退出码 0
  - _Depends: 6.5_
  - _Boundary: SharedStyleSink_
  - _Requirements: 9.4_

- [x] 6.8 三包 client bundle 纯度红灯——配置面落点方向变更（不是 3.1 的缺陷修复；7.1 前须对齐）
  - **改判性质：方向变更，不是缺陷修复**。6.8 原先登记为「3.1 引入的回归」，现改判：3.1 的各子条都按方案**正确执行**，失效的是**当时选定的落点方向本身**——它由 `.kiro/specs/20261103-spec-config-face-split/` 反转。故本节不追责 3.1 的实现，判据与修法一律以新 spec 的形态为准。（当时曾以在三包拆出 `src/shared/defaults.ts` 作为过渡方案，该文件已随本方向撤回并删除。）
  - **实测事实（原文保留）**：`dsh-figma-mcp` 两包 `build` 报 `client bundle purity: "@deepseek-ai/schemastery" is not a platform module (CLIENT_EXTERNALS)`。根因链：这两包的 `src/client/**` 以**值**形式 import `src/shared/config.ts`（`CONFIG_DEFAULTS` / `resolveBool` / `ENTRY_ID` / `PLUGIN_SHORT` / `BRIDGE_PLUGIN_RELEASE_URL`），而 3.1 把 host 侧的 `z.object(...)` schema 并进了同一个文件 → client bundle 出现运行期边 → 纯度门禁红。对照：`dsh-session-notification` 的 client 只以 `import type` 引用该文件（类型被擦除、无运行期边），故 build 绿
  - **归因实验（原文保留，结论改挂在方向上）**：基线（`d07d63c^`）导出树实测两包 `build` **RC=0**；在基线树里**只**把那一个 `src/shared/config.ts` 换成当前版即 **RC=1**；引入提交锁定 `6929e68`（任务 3.1）。基线时该文件**不含** `schemastery`，而 client 面的 import 语句与现在**逐字相同**。读数指向的是落点：schema 与 client 的值引用被放进了同一个文件。另：用 `git stash` 在 HEAD 上复现「同样红」不能证明预存在——HEAD 已含该落点
  - **门禁缺口：`typecheck` 看不见 bundle 纯度**。3.1 的可观察完成只验了 `pnpm -r typecheck` RC=0，回归由此漏过——类型检查对 bundle 的运行期边不可见，唯一权威证据是 `build` 的退出码。自本节起，凡触碰 `src/shared/config.ts` 或 `src/behaviors/config.ts` 的任务，验收必须含九包 `build`，不得只凭 `typecheck` 放过
  - **不能靠放宽门禁**：`scripts/lib/tsdown.base.ts` 的 `PLATFORM_MODULES` 是「shell 冻结表，对齐 `dsh-web shared/web-platform.ts`，运行时由宿主 module table 提供」，往里加 `schemastery` 等于伪造平台模块表，浏览器运行期会崩。不得改 `scripts/lib/**`
  - **修法（本 spec 形态，取代原先进计划里的值面下沉形态）**：schema（`z.object(...)` / `Config` / `defaultConfig` / 嵌套 schema）迁各包 `src/behaviors/config.ts`；值面（类型 `ConfigValues`、`CONFIG_DEFAULTS`、无 IO 纯函数如 `resolveBool`、标识常量 `ENTRY_ID` / `PLUGIN_SHORT` / `BRIDGE_PLUGIN_RELEASE_URL`）留 `src/shared/config.ts`；client 面以**值**形式导入的这些符号一律指向 `src/shared/config.ts`（`import type` 的引用可留在原处，类型擦除不产生运行期边）。`src/behaviors/config.ts` 只从 `src/shared/config.ts` 取值面，不复制默认值表；`src/client/**` 对 `src/behaviors/config.ts` 零引用；`src/shared/` 下不再有第二个配置文件
  - **既有断言的处置已是既成事实（无待处置项）**：原本按源码文本断言的「schema 内零值字面量」与「默认值表只有一份」，已随本次迁移改指 `src/behaviors/config.ts` 与 `src/shared/config.ts`——`dsh-figma-mcp` 持有该类断言并已落地
  - 可观察完成：三包 `build` 均 RC=0；九包 `build` 全绿；`check-repo` 全段 RC=0；十包 `test` 全绿；`packages/*/src/client/**` 下**没有任何一行 import 语句**指向 `@deepseek-ai/schemastery`（值导入与类型导入皆不许；注释里提及该词不计）；`z.object(` 只在各包 `src/behaviors/config.ts`；`packages/*/src/client/**` 下**没有任何 import 语句**（含 `import type`）指向 `behaviors/config.ts`（注释里提及该路径不计）
  - 判定注记（上述两条 client 纯度判据的可机械判定形态）：核对命令 `grep -rnE "from ['\"].*(behaviors/config|@deepseek-ai/schemastery)" packages/*/src/client` 应为空（实测 0 行）。当前对 `schemastery` 与 `behaviors/config` 的**字面** `grep` 各 2 处命中（合计 3 处：`dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx:19`），全部为说明性注释（「client 不得 import `behaviors/config.ts`」这类警示文字），零 import 语句——属**允许情形**，不得为凑「grep 出 0」删除
  - _Depends: 6.6_
  - _Boundary: ConfigSplit_
  - _Requirements: 12.1, 12.2, 12.5_

- [x] 6.7 `fmt:check` 归零（本 spec 自身编辑引入的格式偏移）
  - 实测：`npx oxfmt --check packages scripts` 报 **27** 个文件不合规；这 27 个文件**全部是本 spec 改过的**（与 `d07d63c^..HEAD` 的改动集互为子集）。逐文件取基线版本（`d07d63c^`）复验：基线存在的 10 个当时**全部合规**，另 17 个是本 spec 新建或搬迁的文件——**故这 27 条不是既有债，是本 spec 自己引入的**，会直接挡住 7.1 的「九项门禁逐项 RC=0」
  - 处置：`npx oxfmt packages scripts`（写入模式）一次性归零，**不做任何手写格式调整**；随后必须证明「只改了格式、没改语义」：逐包跑 `test`，并核对 `check-repo` 全段与 `oxlint --deny-warnings` 仍绿
  - 若某个文件 `oxfmt` 无法自动修（需人工介入），在本条写明文件与原因，不得跳过
  - 可观察完成：`npx oxfmt --check packages scripts` RC=0；`node scripts/check-repo.mjs` 全段读数与 6.6 收口时一致（不因格式化新增或减少命中）；受影响包的 `test` 全绿
  - _Depends: 6.6_
  - _Boundary: FormatNormalize_
  - _Requirements: 16.1_

- [x] 7. 收口验收
- [x] 7.1 一次全量验收与证据落盘
  - 跑一次 `pnpm check:all`（九项：`lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build`），全文落盘 `logs/spec-src-faces-check-all.log`
  - 跑设计 §9.3 的五项无门禁断言（`Config` 落点唯一 / 包根原样再导出 / `@module` 无 `host` 残留 / `docs/limits` 无 `src/host` / 内联样式对象已归零），落盘 `logs/spec-src-faces-assert.log`
  - stdout 只回九项逐项 RC、五项断言逐项 RC 与末行证据行，总行数 ≤40
  - 本命令在本 feature 生命周期内只跑一次；后续评审环节读同一份落盘证据，不重跑
  - 可观察完成：九项门禁逐项 RC 全为 0，五项断言逐项 RC 全为 0；末行 `验证证据：logs/spec-src-faces-check-all.log ｜ RC=0 ｜ 失败清单=无`
  - _Depends: 6.3, 6.4, 6.5, 6.6, 6.7, 6.8_
  - _Boundary: AcceptanceEvidence_
  - _Requirements: 16.1, 16.3, 16.4, 15.3, 15.4, 12.1, 12.4, 12.5, 14.4_

- [x] 7.2 收口核对
  - 确认 `scripts/lib/gates.mjs` 的 `STEPS` 逐字未变、`pnpm check:gate` 退出码 0、`check:repo` 的段清单可完整跑通且未知段名仍以退出码 1 拒绝
  - 确认 `git log --follow` 对抽样搬迁文件（每批抽 1 个）能追到迁移前的提交历史
  - 确认迁移期红面单调递减、无「已归零子段重新变红」的记录
  - 可观察完成：三条命令退出码依次为 0 / 0 / 1（未知段名预期红）；抽样文件的 `git log --follow` 输出跨过迁移提交；`git status --short` 只含预期文件，无未追踪残留
  - _Depends: 7.1_
  - _Boundary: AcceptanceEvidence, AtomicMigration_
  - _Requirements: 15.1, 15.2, 16.2, 16.5_

- [x] 8. 批 6：内联样式回归守护（收口后补，用户 2026-11-03 裁定并入本 feature）

  - [x] 8.1 `dsh(no-inline-style)` 规则落地
    - 实现位置：`scripts/oxlint-plugin-dsh/index.mjs`（现有 10 条 `dsh/*` 规则同文件），并注册进 `.oxlintrc.json` 的 `rules`
    - **判据（必须按此实现，不许扩大）**：只报「JSX `style` 的对象字面量里**所有**属性值都是字面量」的情形；只要含任一非字面量（标识符、成员访问、条件表达式、调用、模板字面量、二元运算）即放行——`R-1-CL-I18N-5` 的唯一例外是「运行时计算得到的数值」
    - **起始读数（实测，不许按印象定）**：全仓 `style={{` 共 14 处，其中 `dsh-cost-panel/src/client/components/panels/tokens.ts:31` 在注释内（非 JSX）；余 13 处全为动态值：`PROVIDER_COLORS[...]` / `STATE_COLORS[...]` / `pending ? 0.3 : 0.6` / `formatPercent(...)` / `panelPos.left` / `entry.share` / `size + 'px'` / `20 + (id % 3) * 44` 等。故落地后必须为 **0**
    - **必须放行的边界样本**：`dsh-cost-panel/src/client/components/panels/balance-row.tsx:114` 的 `` style={{ height: `${CARD_HEIGHT}px` }} `` 是模板字面量，`tokens.ts:31` 已写明「高度是行内写出的、不落进 .module.css」是刻意决定。若规则把它判红，说明判据过严，**改规则而不是改代码**
    - 负例：任一 `.tsx` 临时写 `style={{ fontSize: '14px' }}` → `pnpm lint` 报 1 条 → 还原
    - `R-1-CL-I18N-5` 的「判定方式」与「实测依据」就地回填（现写「待门禁落地后按负例复验并回填消息段」）
    - 可观察完成：`pnpm lint` RC=0 且 `dsh(no-inline-style)` 零命中；负例可红；13 处动态用法与 1 处常量模板全部放行
    - _Depends: 7.2_
    - _Boundary: InlineStyleLint_
    - _Requirements: 9.2_

  - [x] 8.2 `!important` 判据归位（`R-1-CL-I18N-5` 的另一半）
    - **决策已定，执行者不得自行改选**：归 `scripts/check-repo.mjs` 的 `styles` 段（该段本就直读 `.module.css`），**不在 oxlint 侧新增 `no-important`**——oxlint 不解析 `.css`，塞进去只会得到一条名为规则实为空壳的东西
    - 实现：`checkStyles` 增**第五类形态**，逐 `.module.css` 扫 `!important`；报文件、不带行号（与前三类同形态），每文件一条
    - **注释不得命中**：全仓 `!important` 唯一命中在 `dsh-open-in-editor/src/client/components/workspace-menu/rows.module.css:14` 的注释里（「不用 `!important`」）。实现须剥注释后判，或按声明位置判；落地后必须为 **0**
    - 负例：某 `.module.css` 加 `color: red !important` → `styles` 段报 1 条 → 还原
    - 同步三处表述：`R-1-CL-I18N-5` 的「判定方式」改为 `pnpm lint`（`no-inline-style`）+ `pnpm check:repo` 的 `styles` 段（`!important`）两处；`docs/门禁规范.md` 的 I18N 行补第五类形态；需求 9.5 的「三类形态」改为「`styles` 段的全部形态」（6.5 已加第四类、本轮加第五类，原措辞已不实）
    - **收口证据重发**：8.1/8.2 落地后代码较 7.1 的证据已有改动，按 `session-hygiene` 的「新鲜」判据（证据须产生于最后一次代码改动之后）**必须重发一次**：`pnpm check:all > logs/spec-src-faces-check-all.log 2>&1`，并重跑五项断言回填 `logs/spec-src-faces-assert.log`
    - 可观察完成：`node scripts/check-repo.mjs styles` 的 `!important` 零命中、负例可红；`check-repo` 全段与 `check-standards` RC=0；十包 `test` / `typecheck` 与 9 包 `build` 全绿；两份证据日志已按新代码重发
    - _Depends: 8.1_
    - _Boundary: InlineStyleLint, AcceptanceEvidence_
    - _Requirements: 9.6, 16.1_



## Implementation Notes

- 1.1：`验证证据：<路径> ｜ RC=<n>` 中的 `RC` 取取证命令实测退出码，不套用 RC=0——迁移期 `check:repo` 必然红（tasks.md 顶部「验收口径」），「失败清单」列的是**已归零子段**，红面属预期。证据文件如实写 RC=1，不伪造。
- 1.1（**已过时，5.1 时段已处置**）：本笔记原记「`R-1-CM-TEST-8`（`scripts/check-repo.mjs`）仍内联 `/(?:\.\.\/)+src\/(client|host)\//`，`host/` 退役后对四个 Node 面的导入失去判别力；实测不产生红条目，按设计 §10.4 只登记不修」。实际在 5.1（`halves`→`faces`）重命名时已把该正则收窄为 `/(?:\.\.\/)+src\/client\//`，代码里也写明了为什么只收窄、不改判定语义（六面布局下可归属的目录面只剩 `client/`）。本条按现状订正，不再是待修项。
- 1.3：本仓 `.gitignore` 只忽略 `*.log`，`logs/` 目录未被整体忽略；`.md` 类证据产物须用 `.git/info/exclude` 本地排除，或改落 `.log` 后缀。本 feature 的收口证据 `spec-src-faces-check-all.log` / `spec-src-faces-assert.log` 均为 `.log`，天然被忽略。
- 1.3：子项计数除条款号必须字面写死（`(:[0-9]+)?` 不可省）外，同一条款承载多判据时必须再接文案前缀——`R-1-CL-I18N-4` 三类（运行期注入 / 非 module CSS / `styles/` 目录）、`R-1-CM-NAME-5` 四处（barrel 三层放行 / 面互引 / 门面白名单 / 星号再导出）、`R-2-CM-PKG-1` 三档，裸条款号计数会混算。命令形态清单见 `logs/spec-src-faces-evidence-commands.md`（本地 ignore，不入库）。
- 2.1：`src/index.ts:2` 头注释「host 入口」与 `src/host/routes/http.ts:6`「host 半区专用」在迁移后成为不实陈述，但既不在 2.1 的 Responsibilities 内，也不在 6.2（只扫 `@module`）/6.3（只扫 `docs/limits`）的可观察判据内——**归 6.2 的 AnnotationSync 边界顺带修正**，不留待无批次认领。
- 2.1：共享库 `@module` 散文里的上游出处路径（`loopback.ts:3`「adapt 自 dsh-web shared/host/…」）是溯源引用，不属过时路径，不得改。
- 2.3：`tests/client/**` 下沉后，用 `import.meta.url` 自算源码路径的用例须同步补一级深度（本批 2 处：`plugins-settings-seat.spec.ts` 取 `slot-names.ts`、`plugins-settings-tab.spec.tsx` 取 `src/client` 目录）。属镜像搬迁的必要伴随改写，判定断言不动。后续批（3.5 / 4.x）搬测试时同样先查 `import.meta.url`。
- 3.1：三个包（`figma-mcp` / `ui-plus`）原本已有 `src/shared/config.ts`（值面），迁入时用 `git mv -f` + 折叠合并，git 记为 `D host/config.ts` + `M shared/config.ts` 而非 rename 对；`git log --follow` 不跨旧路径，追溯 schema 行改用的办法是 `git log -S`。
- 3.1：`ui-plus` 值面接口因与 volatile 面同名冲突改名 `ConfigValues`（与 `figma-mcp` 同款命名）；值面接口从不经包根导出、跨包零引用，包根公开面不变。
- 3.1：`cost-panel/src/shared/config.ts` 仍 import `../host/quota.ts`（shared→host 反向边），`host/quota.ts` 不属本任务授权面，由 3.5 把 `host/` 退役时消除。
- 3.2：`tools/shared/` 允许存共用助手（需求 7.3「共用助手进该面 shared/ 且不放 index.ts」）；设计 §7.2 里「cost-panel / git-worktree 不建 shared/」的推导已过时——实测两包各建 `tools/shared/`（各被 2–3 个动作引用），判据满足。改设计文本时可一并更正，不动代码。
- 3.2（交 3.6）：`tests/host/commands.spec.ts:27` 仍 `vi.mock('../../src/host/tools.ts')`，目标模块已删致 mock 空转（73 用例仍过，属假绿），3.6 改包入口时须一并改指 `src/tools/index.ts`。
- 3.2（交 3.5）：tools 面现有 `tools → host` 边（figma `session-port` 的类型引用、git-worktree `manager`/`util`），`host/` 退役时须收口；`host` 不在 `NODE_FACE_DIRS` 内，无门禁兜底，靠 3.5/3.6 人工清。
- 3.3（已解决 3.2 的交接条）：`tests/host/commands.spec.ts` 的 `vi.mock('../../src/host/tools.ts')` 空转项随本次镜像下沉删除，3.6 无需再追。
- 3.3（交 3.6）：`packages/dsh-open-in-editor/tests/smoke.spec.ts:39` 仍 `import('../src/host/commands.ts')`，无任务文本点名，只靠 3.6 的 `pnpm -r typecheck` RC=0 兜底。
- 3.3：`open-in-editor` 两条命令共用一个 `ctx.effect`（逐字复原原 `host/commands.ts` 的同一 effect 与同一 label，注册顺序 open→open-list 不变）。「一动作一文件」约束的是动作定义与注册单元，不是 effect 粒度；面清单是组合根，共用装配合法。
- 3.4：`dsh-session-notification` 的拆法边界——`KIND_ENDPOINT_PATH` 唯一声明点在 `routes/kind.ts`；`CalibrationWebRoute` / `KindEndpointBus` / `VoiceWebRoute` 的类型定义只在 `host/host-events.ts`，`routes/` 侧一律 `import type`，不得在 `routes/` 另立同名结构视图。
- 3.4（交 3.5）：`VoiceEndpointBus` 仍留 `routes/voice.ts`，`KindEndpointBus` 在 `host/host-events.ts`。设计 §7.2 只点名 `host-events.ts` 的 `webServer` 结构视图，未点名该 bus，故不对称有据可留；3.5 把 `host-events.ts` 迁 `behaviors/` 时把两者并置收口。
- 3.4：多动作面（cost-panel / figma-mcp / git-worktree）的路由用例按面模块整份下沉为 `tests/routes/index.spec.ts`，未按动作再拆——describe 块共用同一套 req/res 与 fixture，与 3.2 的 `tool-registry.spec.ts` 同型，判合规。
- 3.5：96 个 `git mv`（src 48 + tests 48）全部 100% 相似，索引侧 0 增 0 删；`behaviors/` 下不建 `index.ts`，`balance/` / `usage/` / `core/` 的相对结构原样保留。
- 3.5（交 3.6，四项必闭合）：① 面 barrel 互引 4 条（figma `tools/index.ts`→`behaviors/session-port.ts` 是值导入需 DI；gw `commands/index.ts`+`tools/index.ts`→`behaviors/manager.ts`；notif `routes/index.ts`→`behaviors/host-events.ts`，后三条仅类型）② 门面白名单 5 条 ③ 42 条 `src/index.ts` 的 `./host/*` 说明符 ④ `PKG-3`×63。`DELIVERY_FACE_DIRS` 含 `behaviors`，故面 `index.ts` 一旦指向 `behaviors/` 即计入 `NAME-5`。
- 3.5（交 6.2）：搬迁后 `src/behaviors/**` 内仍有 13 处散文注释指向 `host/xxx.ts`（`src/index.ts` 外合计 80 处）。14.1/14.4 只判 `@module`（实测 0 残留），这类散文路径归 6.2 的 AnnotationSync 顺带修正。
- 3.6：四项交接全部闭合——42 条 `./host/*` 说明符改道（`from '\.{1,2}/host/` 全仓 0）、4 条面 barrel 互引归 0、`NAME-6`/`PKG-1`/`PKG-7`/`TYPE-6` 均 0、`pnpm -r typecheck` RC=0（RED 前 RC=2）。门面白名单 5 条与 `PKG-3`×63 原样留给 4.4 / 4.3，故 `check:repo` 总条数 73 属批 2 收口后的预期红面——73 = `PKG-3` 63 + 门面白名单 5 + `I18N-4` 运行期注入 5（最后 5 条归批 4 的 5.x）。本任务当时把总数误记为 68，漏的正是 `I18N-4` 这一块，4.1 实测 HEAD 为 73 时由实现者报出并更正。
- 3.6：**RED 证据取法要加 `--no-bail`**。`pnpm -r typecheck` 默认首失败即停，RED 日志在 `ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL` 处截断，只留下 figma 一个包的 8×TS2307 + 3×TS7006；HEAD 上另有 7 包共 34 条同类断链未进证据，RED 面被低估（数字本身准确，且 tasks.md:9 允许批内断链，故不影响验收）。后续批取证一律 `pnpm -r --no-bail typecheck`。
- 3.6：**3.3 的隐性缺口已由本任务补上**——3.3 让 `open-in-editor` 两条命令共用一个 `ctx.effect`（见上条 3.3 记录），但 HEAD 的组合根只调单动作 `registerOpenCommand`（仅注册 `/open`），`/open-list` 未注册。本任务把组合根改经面清单 `registerCommands` 后恢复拆分前行为（`38a867c^:src/host/commands.ts:138-203` 同一 effect、同 label、同注册顺序、同 disposer 汇总）。教训：「共用 effect」类约定必须在组合根调用点上验一遍，只验面清单形态会漏掉未注册的动作。
- 3.6：figma `registerFigmaTools` 第三参由可选转**必填**，端口工厂改由组合根注入，唯一生产调用方即组合点（需求 6.2）；测试 8 处补显式 `createSessionPort()`，无参即旧默认参数值，等价替换。副作用是同一端口概念现有两个声明点：真实声明在 `behaviors/session-port.ts`，`tools/index.ts` 用 `NonNullable<Parameters<typeof figmaStatusTool>[1]>` 推导别名——`PKG-7`/`TYPE-6` 均 0 合规，但动作文件签名变更时别名会静默跟随，改动该签名须两处同看。
- 3.6（交 4.4）：`NAME-5` 总数 9→5，余下 5 条全为门面白名单（figma `CONFIG_DEFAULTS`、gw `buildWorktreeInstruction`、ssp `SETTINGS_NS`），成员与迁移前逐一相同；4.4 把这 5 条搬走后该子项才归零。
- 3.6（交 6.2）：本任务只同步了「当前位置」类注释，锚定词 `自 src/host/x.ts 拆出` / `自 tests/host/x.spec.ts 镜像下沉` 属迁移出处记录，与 `loopback.ts:3` 的上游出处同性质，6.2 不得把它们当残留改掉。
- 3.6（交批 5）：`packages/dsh-figma-mcp/lib/types/host/tool-registry.d.ts` 是未跟踪的旧构建产物（`lib/` 已 gitignore），其中 `port?` 仍为可选，不入库；批 5 构建时重生，不要手改。
- 4.1：九包 `src/client/locales.ts` → `src/client/i18n/index.ts`，15 个改名全部被 git 识别为重命名对（源文件相似度 95–99%），91 个引用方只改导入行（96 文件 1 行 / 9 文件 2 行 / figma 3 行）。`NS` 9/9 与各自 `cordis.patch.yml` 条目 id 同值，`zh`/`en` 字典体一字未动；`@module` 统一 `<包名>/client/i18n`（短包名口径，与全仓既有 270 条标签一致，按 `package.json` 全名会与它们冲突）。`faces` 的 `PKG-3` 63→54，`I18N-4`×5 与 `NAME-5`×5 逐条不变。
- 4.1（交 4.6 / 6.4，**门禁现已假绿**）：`scripts/check-repo.mjs:756` 的 `checkLocales` 硬编码 `src/client/locales.ts` 且 `if (!fileExists(...)) continue`，属 fail-open——迁移后九包全部 `continue`，该段照样 RC=0 报「通过（扫描 1 段 / 10 包）」，前/后探针输出逐字相同，消息本身无法区分真判与全跳过。两处修法须同批做：① 路径改 `src/client/i18n/index.ts`；② 正则 `/export const NS\s*=\s*'([^']+)'/` 只认单引号字面量，figma 的 `NS = ENTRY_ID` 恒 `match === null`，路径修好后该包仍静默不判（tasks.md 的负例若挑其它 8 包会「通过」，挑 figma 才暴露）。
- 4.1（交 6.2 / 6.3）：`docs/limits/git-worktree.md:15`、`docs/limits/open-in-editor.md:13` 与 3 份 `README` 仍写 `src/client/locales.ts`。已核 design.md:524，14.3 的「6 处」专指 `src/host/` 路径、不含 locales，故不违 14.3；但批 5 清单也没点名它们——归 6.3（`docs/limits`）与 6.2（`README` 现状路径）顺带改，否则无主。
- 4.1（已就地修正）：figma 的 `tests/client/i18n/locales.spec.ts` 搬移后 `@module` 与首行散文仍指旧路径，全仓 `tests` 下 9 个 `@module` 里唯一与当前位置不匹配的一个。无条款直接覆盖（14.4/6.2 只扫 `packages/*/src/**`，`tests` 段只判镜像），但新旧并存违「就地改写」，已在本任务内改掉。
- 4.2：17 个契约文件 `git mv` 到各包 `src/client/contracts/`（9 个 `css-modules.d.ts` 100% 相似、0 行变更；8 个 `slot-contract.ts` 7 个 97%、figma 87%，差在 `@module` 一行 + figma 一处内部导入深度 `../shared/config.ts`→`../../shared/config.ts`）。契约体（类型、导出、字段、语义散文）总计 9 insertions / 9 deletions，一字未动。15 个消费方只改导入说明符。`faces` 的 `PKG-3` 54→37（恰 −9 −8），`contracts/` 二级目录未触发 `PKG-3`（落点表 12 项含 `contracts`）。
- 4.2：「文件内容不改」的口径——**契约体零改动是硬判据；`@module` 属位置元数据、内部相对导入深度属搬移的必要伴随**，这两类可改。后续搬移任务沿用同一口径，不要因「内容不改」四个字把 `@module` 一并冻在旧包名上。
- 4.2（评审驳回 1 条，已整改）：**教训：搬移时看到 `@module` 里带 `<...>` 占位符，按缺陷处理，不按「既有形态」放过。**
- 4.2（已独立验证，非 fail-open）：`checkSlots` 豁免是真判。`scripts/check-repo.mjs:779` 判 `path.endsWith('/slot-contract.ts')`，评审用 `scripts/lib/repo.mjs` 的 `srcFiles` 探针证 17 个新位置文件全在扫描面内、8 个 `contracts/slot-contract.ts` 均走到该分支，其中 6 个去注释后仍含 `settings.plugin.item` 字面量——取消豁免即产生 6 条 `SLOT-1`。此前 4.1 记的 `checkLocales` 假绿是个例，不可推广成「这个门禁整体 fail-open」。
- 4.2（交批 5 / `GatePathFix`，**防无主**）：`docs/standards/2-common-跨包共享与复制.md:20/30/33/34/37/43` 仍写 `src/client/{slot-contract.ts,css-modules.d.ts}`，属 `R-2-CM-SHARE-2`。tasks.md:179 把该条归 3.5，但 3.5 已过批未改（3.5 只做 `git mv`，未扫标准文档）——批 5 收口时须补，否则该条款带着旧路径进最终验收。
- 4.2：五包 `slot-contract.ts` 的 `:14` 形态约束散文仍写「文件名与相对位置固定为 `<pkg>/src/client/slot-contract.ts`」，搬入 `contracts/` 后该句不实。同款五包逐字镜像、改一处须改五处，且属语义散文（裁决口径内不动），故留归 6.2 一并处理，本任务不动。
- 4.3：63 个 `git mv`（37 src + 26 tests，相似度 R077–R100，4 个 `.module.css` 纯 R100）+ 44 个引用方改导入行。**37 个文件全部命中 design.md:234–247 落点表的具名行，表外推导 0 项**；`session-cache.ts` 按 :242 归 `usage/`（未套用 behaviors 规则）；`manager-modal-holder.tsx` 与 `worktree-manager-modal.module.css` 按 :237 成对落 `panels/`；`labels.ts` 两处按 :244 归 `assistant/`。`R-2-CM-PKG-3` 根文件 37→**0**、二级目录 0→0；十包 `src/client/` 根只剩 `index.ts`；`I18N-4` 5→5（载体位置变、条目不变）；typecheck RC=0、203 文件 / 3615 用例全绿。
- 4.3（裁决口径补充，后续搬移任务沿用）：「文件内容不改」下还有一类可改——**文件的自指位置句**（如镜像用例首行的 `* tests/client/xxx.spec.ts — …`）。它描述的就是该文件自身所在位置，不随迁就成了不实陈述，与「就地改写」冲突；`labels.spec.ts` 两份的 R077/R085 相似度即源于此。判据：句子主语是文件自身位置 → 可随迁改；主语是被测对象或他处文件 → 保留，交 6.2。`@module`、内部导入深度、自指位置句，这三类之外一律不动。
- 4.3（操作纪律）：实现者中途误跑过一次 `git add -A`（未提交）。本批评审核过索引污染面为零（107 项全在 `packages/*/src|tests` 内，无 `lib/`、无 `logs/`、无临时文件），但它只是运气好——`lib/` 恰好被 gitignore、`logs/` 恰好被 `.git/info/exclude` 挡掉。派发 prompt 里「不许 `git add -A`」这条要在后续任务继续显式写，且父控制器提交前应核 `git diff --cached --name-only` 的实际清单。
- 4.3：`I18N-4` 的 5 条运行期注入载体现位于 `git-worktree/src/client/components/menu/fork-entry-menu.ts:116` 与 `ui-plus/src/client/behaviors/styles.ts:84`。`styles.ts` 本次只改 `@module` 一行、注入逻辑逐字节未动，5.3 在新路径上改写时以这两处为准。
- 4.4：五处越界值导出移出包入口，`R-1-CM-NAME-5` 门面白名单类 **5→0**，`faces` 段 RC=**0**，`check:repo` 总红 **10→5**（余 `R-1-CL-I18N-4` 5 条，属批 4 的 5.3）。处置分两种：`CONFIG_DEFAULTS`×2 是**删 re-export / 删入口别名**（真源仍在 `shared/config.ts`、`routes/index.ts:38`）；`SETTINGS_NS` 与 `buildWorktreeInstruction` **原本就在 `src/index.ts` 内定义**，故是**迁定义**到 `src/shared/settings.ts` 与 `src/behaviors/worktree-instruction.ts`，定义体+JSDoc 与 HEAD 逐字节相同（`buildWorktreeInstruction` 唯一差异是 JSDoc 里 `tests/index.spec.ts` → `tests/behaviors/index.spec.ts`，属旧路径纠正）。后续任务看到「移出包入口」时先分清是删 re-export 还是迁定义，两者工序不同。
- 4.4：`R-1-CM-NAME-5` 的门面白名单判据形态是**值导出名集合 − `{name,inject,apply,Config}` − `versionExportSymbols(./version)`，`export *` 单列违规**（`scripts/check-repo.mjs:476-492` 的 `checkFacadeWhitelist`），不是符号名白名单——所以删导出是真归零，不是绕开判据。`export type` 不在判据内（十包里 `git-worktree` 仍 `export type WorktreeMessageSource`，合规）。
- 4.4（交 6.2 / 设计文本，**择一处理**）：边界承诺清单写的是落点 `src/shared/settings-ns.ts`（design.md:282），实现落 `src/shared/settings.ts`。任务卡与 §7.3 只规定目录 `src/shared/`，故不判缺陷；但两份文本对同名文件给了两个名字，收尾时须择一——按「就地改写」我倾向把 design.md:282 更正为 `src/shared/settings.ts`（代码已落、无第二个消费方），不要反向改代码。
- 4.4：包入口终态实测——三包只剩 `name`/`inject`/`apply`/`Config`；十包均无 `export * from`。
- 4.5：零改动收口。`node scripts/check-repo.mjs halves barrel faces imports` **RC=0**、日志 0 条红条目；`faces` 五子项全 0（`PKG-3` 根文件 / `PKG-3` 二级目录 / `NAME-5` 互引 / `PKG-7` 一动作 / `NAME-5` 门面白名单）、`NAME-5` 星号再导出 0、`barrel` 段 0、`imports` 的 `TYPE-6` 0、`halves` 的 `NAME-6`/`PKG-1` 0；`pnpm -r --no-bail typecheck` RC=0。全量对照 `check:repo` RC=1、总红 **5** 条且全为 `R-1-CL-I18N-4`（styles 段，归批 4 的 5.3）——「四段全 0 而全量仍有 5 红」这件事本身就是四段未被整体跳过的旁证。
- 4.5：**四段不是假绿，已用探针证实**。临时造 6 处违规后一次命中 7 条且逐条归段正确（`halves`←`src/bogusdir/` 的 `NAME-6`；`barrel`←深层 `index.ts` 的 barrel 文案；`faces`←`PKG-3` 两类 + 面互引 + 门面白名单；`imports`←`TYPE-6`），跑完即删。另核 `scripts/lib/repo.mjs:144-146` 的 `listTrackableFiles` 在 git 不可用/非仓时**抛错而非返空**——与 4.1 那个 fail-open 的 `checkLocales` 形态不同，不能类推。
- 4.5（**判据载体订正，评审驳回一条后修正**）：复核「UI 面入口未变」时，`packages/*/tsdown.config.ts` **不是** browser 入口的载体——它只是 3 行 shim（import、空行、`export default createPluginTsdownConfig({ packageName })`；九包各一份，`dsh-plugin-shared` 无构建故无此文件），不含任何 entry。真载体是 `scripts/lib/tsdown.base.ts:165` 的 `entry: { client: 'src/client/index.ts' }`。判据改为 `git diff 0273b1d..HEAD -- scripts/lib/tsdown.base.ts` 为空。最终验收（7.1/7.2）复跑此项时务必指向该文件，只看 shim 永远验不到 entry。
- 4.5（交 5.3，**`I18N-4` 5 条的精确落点**，比 4.3 记的更细）：git-worktree `client/legacy/hero-arming-injection.ts:116`、`client/legacy/workspace-menu-adapter.ts:103`、`client/menu/fork-entry-menu.ts:116`；open-in-editor `client/workspace-menu/dom.ts:113`；ui-plus `client/behaviors/styles.ts:84`。唯一发射点是 `scripts/check-repo.mjs:991-1007` 的 `checkStyles` → `checkRuntimeStyleInjection`。
- 4.5（残余结构性风险，只登记不修）：`scripts/check-repo.mjs:482` 的 `if (!listTrackableFiles(srcDir).includes(target)) continue` 与 `checkLocales:757` 是同一种「路径不在面就静默跳过」形态。当前 10/10 `src/index.ts` 在位故不空，但将来若有包入口改名，该门面子项会**静默转绿**。与 4.1 记的 `checkLocales` 假绿是同一族缺陷，宜在 6.4 一并评估。
- 4.5（口径澄清，无需整改）：`R-1-CM-NAME-5` 四类判据并非都在 `faces` 段——「barrel 三层放行」由 `barrel` 段报出（`check-repo.mjs:246-255` 的 `:252`），`faces` 段只有面互引（`:364`）、星号再导出（`:485`）、门面白名单（`:489`）三类。任务卡 `faces` 五子项本来就只列两份 `NAME-5`（互引 / 门面），与 `checkFaces()` 的五个函数 1:1 对应；1.3 那条「四处」枚举本身已把 barrel 那类划归 barrel，故无口径冲突。
- 4.6：两文件、14 行。`scripts/check-repo.mjs` 的 `checkLocales` 只改取路径常量——新增 `LOCALES_CANDIDATES = ['src/client/locales.ts', 'src/client/i18n/index.ts']` 两元素候选数组 + `find` 取首个存在者，并把 `add()` 第二参改走既有 `locales` 变量；匹配规则 `/export const NS\s*=\s*'([^']+)'/`、报错编号、消息文本、`continue` 分支的位置与条件**逐字节未动**。`docs/standards/2-common-跨包共享与复制.md` 的 `R-2-CM-SHARE-2` 六处路径字样改 `src/client/contracts/...`，两栏理由与判定方式未动。批前批后全量读数 `diff` 逐字节相同（RC=1、5 条 `R-1-CL-I18N-4`），零新增零归零。
- 4.6：**假绿已真修好，且必须靠负例验证，不能靠门禁那行消息**。`locales` 段通过时打的是「check:repo通过（扫描 1 段 / 10 包）」——它数的是**段数**不是命中数/文件数，修复前（九包全部 `continue`）与修复后**逐字相同**。所以 4.1 note 里「消息本身无法区分真判与全跳过」的判断仍然成立；本任务的达标证据只能是负例：把某包 `NS` 改成与 patch id 不同 → 报 `R-1-CL-I18N-1` 一条并点名该包 → 还原后零命中。实现者用 cost-panel、评审独立用 ui-plus 各做一次，均成立。
- 4.6（**交 6.4，明确归属，不许无主**）：figma 的 `NS = ENTRY_ID`（import 自 `shared/config.ts`）对 `/export const NS\s*=\s*'([^']+)'/` 恒 `match === null`，**路径修好后该包仍静默不判**。4.6 卡明文禁改匹配规则、6.4 正文只收「删旧路径探测分支」，两边都没接住这条——现裁定**归 6.4**：6.4 本来就在改同一处代码（删旧路径分支），顺手把正则放宽到能吃标识符引用（或对该包单独判 `ENTRY_ID` 与 patch id 同源）最经济。6.4 作业时必须一并做，否则这条半修法会带进最终验收。
- 4.6：双探的次序副作用——`find` 取**首个存在者**，即旧路径优先。当前旧文件已不存在故等价于新路径；但若将来两者并存，不会判新路径。6.4 删掉旧路径分支后此项自然消解，无需另立任务。
- 5.3：`I18N-4` 运行期注入全仓 5→4，本包 1→0。`styles.ts` 判定为**保留**，不删除——tasks.md 的删除条件是「不再承载任何运行期逻辑」，而改写后它仍有三件运行期职责：`<html>` 的 `classList.toggle(ARMED_CLASS, enabled)` 副作用、`ctx.effect(...)` 注册与返回 disposer（fiber 卸载/HMR 解除武装）、`setUiPlusStylesEnabled` 命令式导出被 `ui-plus-settings-card.tsx:119` 调用。它是「作用域类名的运行期开关」而非纯常量导出；静态 CSS 进 bundle 后无法按需卸载，`<html>` 上的激活类名是关闭开关时让三条规则全部不匹配的唯一等价手段，删掉会断掉设置开关与 `src/client/index.ts` 的接线。
- 5.3：**CSS Modules 无需 `inline`**。实测测试期拿到的是真实局部化哈希（`ARMED_CLASS = "_armed_17d112"`，非退化的裸 `armed`），证明 vite 管线已在处理 `.module.css`；故包内 `vitest.config.ts` 未改，`scripts/lib/vitest.base.ts` 亦未触碰。断言侧另加了「是非空字符串且 ≠ 裸 `armed`」这一层，避免将来退化成裸名时断言静默变绿。
- 5.3（口径收尾，父控制器就地补齐）：实现者的 6 处注释纠偏未覆盖 `src/index.ts:8`「样式的实际注入」、`tests/smoke.spec.ts:150`「恒注入」、`ui-plus-settings-card.tsx:6`「与样式默认注入的行为一致」三处旧口径，评审列为 Minor。因本任务主题即口径纠偏，且新旧口径并存违反「同一事实不得新旧并存」，由父控制器直接就地改写为「挂激活类名」，改后复跑 `typecheck`/`test` 仍 RC=0（52 passed）。
- 5.2：`I18N-4` 本包 1→0。`rows.module.css` 的选择器**全部**是 `:global(.dsh-open-in-editor-*)` 顶层形态，这是技术必要而非遗留：注入行渲染在宿主菜单 DOM 里，CSS Modules 的哈希类名在那里不可达，必须锁静态前缀。lightningcss 对全 `:global` 文件的默认导出实测是 `{}` 空对象，所以「断言类名映射」在本包根本不可行，测试改为读 `.module.css` 源文本做规则块断言。
- 5.2（**评审驳回 1 次，共两轮，教训值得复用**）：首轮写的是 `expect(SHEET_BODY).toContain('.' + ROW_CLASS)` 这类**子串匹配**。而文件里存在 `-icon` / `-label` / `-error` 后缀选择器，它们天然包含 `.dsh-open-in-editor-row` 这个子串，于是「行基类选择器存在」这件事**从未被断言**——评审用 4 组证伪实测，其中 3 组（行基类改名 / 删 hover+focus 两块 / 删行基类三块）全绿漏判。整改引入 `ruleBody(selectorPattern)`：`new RegExp('^' + pattern + '\\s*\\{([^}]*)\\}', 'm')`，两段式锁定「选择器全形态 + 该规则自己的声明体」，调用方强制 `not.toBeNull()`；复审用真实源文本独立复跑 4 组证伪全部变红。`class` 属性断言另改词边界正则 `/(^|[\s"'-])dsh-…-row(?![\w-])/`，避免只带 `-row-icon` 的行也绿。**教训：断言「某选择器存在」时，子串匹配会被同前缀的后缀选择器借道，必须锚到右括号或词边界。**
- 5.2：删掉 `workspace-dom.spec.ts` 一条恒真断言（「运行期不注入 style」——它调的 `cancelPointerLeaveClose` / `attachWorkspaceTrigger` 从不碰 `document.head`，加回运行期注入也照样绿）。真正的判别点在 `workspace-menu.spec.tsx` 的 `install(...)` → `fireEvent.click` → `waitFor` 之后那条零 `<style>` 断言，把注入加回 `mount.ts` 会立即变红，故删除不构成守护空白。
- 5.2（父控制器收口两条 Minor）：① 顶层规则数从 `toBe(7)` 放宽为 `toBeGreaterThanOrEqual(7)`——原本钉死会让将来合法新增一条规则时先误红，删块/清空仍红；② 负向断言 `not.toContain('min-height: 40px')` 改为 `not.toMatch(/min-height:\s*40px/)`（`outline` 同款）——原写法对 `min-height:40px` 漏过，评审实测注入无空格版本时四条负向断言全绿。
- 5.2（交 6.3，**显式归口，否则无主**）：`docs/limits/open-in-editor.md:24` 仍写兜底为「用 `<style id="dsh-open-in-editor-menu-styles">` 幂等注入的自备表」，本次改造后已成不实陈述。6.3 的判据只覆盖 `src/host/` 路径与 `grep 'src/host'` 归零，本条不在其内。6.3 作业时必须把它改为「静态 `rows.module.css` + `:global()` 前缀门控」，否则 limits 会误导后续任务重建 `<style>` 注入。
- 5.1：`I18N-4` 本包 3→0（全仓最后 3 条），`styles` 段运行期注入归零，`node scripts/check-repo.mjs` 整体 RC=0、18 段 / 10 包。三处 `adoptStyles()` 调用删除、`import css` 与类名映射同批补齐（评审核对 `git show HEAD:` 确认三者是同一次改动，非「前一轮已就位」）。
- 5.1：**测试环境 CSS Modules 的第三种形态**。本包实测是 **Proxy**——`Object.keys(css)` 返回 `[]`，但 `css.item` 取值得到 `_item_d370a6`（vitest `getCSSModuleProxyReturn` 生成 `new Proxy(Object.create(null), { get: (_, s) => \`_${s}_${hash}\` })`）。故断言必须写 `css.row`，既不能遍历 key、也不能写字面量类名；原硬编码 `ROW_CLASS = '.dsh-git-worktree-menu-row'` 全部失效，改 `` `.${css.row}` ``。**至此三个包三种形态并存**：ui-plus 拿到真实局部化哈希（`_armed_17d112`）、open-in-editor 全 `:global` 导出 `{}` 空对象、git-worktree 是 Proxy——后续批处理 CSS Modules 断言时必须先探形态，不能套用别包写法。
- 5.1：样式契约断言落在源码层（沿用本包 `manager-modal.spec.tsx` V2 的 `readFileSync` + `toMatch` 范式），运行期部分改断 `document.querySelectorAll('style')` 长度为 0。
- 5.1：`session-lookup.spec.ts` 未改而转绿已证实是**合理连锁**，非顺序带绿——其 3 个装配类用例经 `apply(clientFaceOf(...))`，而 apply 同步调 `installWorktreeWorkspaceMenu`，中途态（删了调用但 import 未就位）会抛错级联；单文件独跑 31 passed 可排除执行顺序因素。
- 5.1：`client-index.spec.ts` 两处 `.dsh-git-worktree-menu-row` → `[data-dsh-git-worktree-menu-row]`。该 marker 属性在 HEAD 即为既有（src:44/140），**非本次新增接口**，改动符合本包「禁按 CSS class 定位」红线。
- 5.1（父控制器收口评审的 3 条 Minor）：① **静态门控原本无任何断言守护**——把 `.row[data-…]` 属性选择器整体删掉，全部声明断言仍绿，而「用根元素属性或属性选择器做静态门控」正是任务文本的明文要求，属实质缺口。三处各补一条 it：`legacy-menu` / `fork-entry-menu` 的 `.row[data-…]`（基类 + `:hover` + `:focus-visible` 三条规则）、`legacy-hero-arming` 的 `.root[ARMING_ATTR]` 与其 `.divider`；并各加 `not.toMatch(/^\.row\s*\{/m)` / `^\.root` 防「无门控裸规则」回潮。② `--dsw-alias-menu-icon` 原用全文 `toContain`，会被文件头注释里的同名字样兜住（删掉 `.icon` 的 `color: var(...)` 仍绿），改为 `.icon\s*\{[^}]*--dsw-alias-menu-icon` 的块内断言。③ 数值断言（`min-height: 34px` 等）由 `toContain` 改 `\s*` 正则，负向断言同改——原写法对 `min-height:34px` 漏过（评审另实测 `oxfmt` 会把无空格写法归一化为带空格，故脆弱性低，但仍按稳写法改正）。改后 `typecheck` RC=0、`test` 927 passed（924 + 3 条新门控 it）RC=0。
- 5.1（交 5.6 / shared 侧，**勿在 5.1 追改**）：`fallbackCellCss` 已无任何生产消费者——5.1 删本包 2 处、5.2 删 open-in-editor 1 处，只剩 `dsh-plugin-shared` 自身测试在用，**已成跨包死代码**。5.6 收口时须处置（删除或写明保留理由）。
- 5.1（既有债，本次未恶化）：`legacy-menu.spec.tsx` 21 处、`fork-entry-menu.spec.tsx` 2 处仍以 `ROW_CLASS = .${css.row}` 作主定位，与两文件头自述「禁按 CSS class 定位、行类名仅作数量辅助」不一致。本次只是把硬编码类名换成哈希映射，判据未变差。
- 5.4：`panels/styles.ts`（399 行）删除，拆成三个与消费组件**同名同目录**的 `.module.css`：`balance-footer-card`(12 类) / `balance-row`(20) / `hover-group`(3)，类名=原驼峰键名。原 `styles` 顶层键 33 个，三份并集 33（重叠键 `primary` / `secondary` 各写一份——CSS Modules 哈希含文件路径，是两套独立规则不是重复定义）。四个常量（`STATE_COLORS` / `TIER_OFFPEAK_COLOR` / `TIER_PEAK_BORDER` / `CARD_HEIGHT`）迁入新建 `panels/tokens.ts`，导出名/类型/值/JSDoc 逐字保真——它们必须留在 JS：`CARD_HEIGHT` 参与内联 `height`、`STATE_COLORS[texts.state]` 是运行期分支、`TIER_PEAK_BORDER` 进不了 CSS。静态 `style={{` 8→7。
- 5.4：**`cardHover` 的等价形态**——保留原 JS 状态触发边界，改为「`css.card` 常驻 + 条件追加 `css.cardHover`」（`` className={cardHovered ? `${css.card} ${css.cardHover}` : css.card}``），**没有**改成纯 CSS `:hover`：那会改变触发域（子元素 hover、触摸设备）且无法与既有 `cardHovered` 状态机断言对齐；另加一条断言禁止三份 `.module.css` 出现 `:hover`。`styles.ts:74-114` 那段「必须 longhand 三键、两态键集完全对齐」的长注释，其理由（React 内联样式 diff 在键消失那帧跳过未变化的简写 → `border-color` 回退 `currentColor`）随类名化而失效，已**就地改写**为「静态 CSS 下该类约束消解：两态是两条独立规则、由 class 增删表达」，未保留已不成立的理由。
- 5.4（**跨任务教训一：typecheck 对 CSS 键集完全失明**）：本仓 `src/client/contracts/css-modules.d.ts` 把 CSS module 声明为 `Record<string, string>`（索引签名），**任意 `css.任意键` 都合法**。第一轮实现漏搬了原 33 键中的 `name`（并集 32），而 `typecheck` RC=0、`test` 830 全绿双双通过——生产下 `css.name === undefined`，Provider 显示名静默丢失 `font-size:10px / opacity:.55 / nowrap / ellipsis`。**结论：给本仓任何「样式对象搬进 .module.css」的任务，`typecheck` RC=0 不构成键集完整性的任何证据，必须另立守卫。**
- 5.4（跨任务教训二：断言形态）：「组件源码 `css.<key>` 引用」↔「CSS 顶层规则 `.<key> {`」的**双向差集守卫**是这类改造的正确守护形态：两侧合法增键时同步变长、不误红，缺口零容忍。实测判别力——删 `.name` 块 → `refsMissingDef=[name]`；`.tierPeak` 改名 → 双向都报；加 `.ghost {}` → `defsUnused=[ghost]`。**优于硬编码键清单**（后者在合法增键时会误红）。已知失效边界（已写进 `cssClassesOf` 的 JSDoc）：组合选择器 `.a, .b{` / `.a.b{`、后代与子选择器 `.a > .b` / `.a .b`、`:global()` 与伪类后缀、`css['kebab-key']`、`css[k]` 动态取值——五类均漏抽。当前三份 CSS 与三组件都未使用，守卫成立；将来引入必须同步扩展守卫，否则两侧同时漏抽会假绿。
- 5.4（跨任务教训三：恒真断言的来源）：第二轮整改**自己引入**了一个恒真断言——`expect(declOf(hover,'border-color')).not.toBe(declOf(card,'border'))` 恒成立，因为两侧是**不同属性**（`var(--dsw-alias-border-l1, …)` vs `1px solid transparent`），永不相等；它替换掉了 HEAD 里有判别力的 `not.toBe(styles.card.borderColor)`，导致把 `.cardHover` 描边改成 `transparent`（悬停描边消失＝视觉回归）测试仍绿。**教训：写「A ≠ B」式契约断言时，必须确认 A/B 是同一属性的两个候选值；不同属性的值互不相等是恒真的，不承担任何判别力。** 最终改为三条：`toBe('var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.35))')` 精确钉值 + `not.toBe('transparent')` + `toContain('--dsw-alias-border-l1')`，复审用 `red` 变异确认判别力由 `toBe` 精确值承担（`red` 下 `not.toBe('transparent')` 仍 PASS），并逐字节比对期望字面量与实际 CSS 文本（53 字符全等，三处空格一致）。
- 5.4（条款命中）：`R-1-CL-I18N-5`「静态样式不得借动态数值名义写进行内」——`balance-row.tsx` 卡根的 `boxSizing: 'border-box'` 与动态 `height` 相邻，第一轮被一起留在行内属条款违规；已移入 `.row` 规则块，测试改为「行内 `style.boxSizing === ''`」+「`.row` 块 `box-sizing: border-box`」双向断言。**后续批量核对行内样式时，逐项区分「真动态」与「静态但紧邻动态」两类，后者必须搬进 CSS。**
- 5.4（5.6 前置已核）：三份 `.module.css` 与消费组件同名同目录；`!important` 新增 0；无 `styles/` 目录；`tokens.ts:9` 注释声称的「两处一致性由源码契约断言守住」经评审核实原先**并未真守**（`.progressFill` 的 `background: #4d6bfe` 与 `TIER_PEAK_BORDER` 无比对），已补 `toBe(TIER_PEAK_BORDER)` 断言（变异 `#ff0000` 会红）；`README.md:64,69` 的 `styles.cardHover` 与「longhand 三键逐键对齐」两处失实描述已就地改写。
- 5.4（可留档观察，不阻塞）：`panels.spec.tsx` 的 `expect(cssFooter.cardHover).not.toBeUndefined()` 对 CSS Modules Proxy 近乎恒真（任意键取值都返回字符串），判别力主要来自别处的块级值断言。
- 5.5（**跨任务教训四：`:global()` 的必要性必须逐条证伪，不能继承结论**）：5.2 阶段 `rows.module.css` 头注释写的是「类名不做哈希改写，否则宿主菜单 DOM 里的注入行匹配不到样式」——这条理由**并不成立**：CSS Modules 同时改写选择器与导出映射，两侧同值，注入到宿主菜单 DOM 的行只要用 `css.xxx` 写 class 就能命中（独立 React root 挂进哪个 DOM 树与类名匹配无关）。产物实证 `._1cCp6q_row[data-dsh-open-in-editor-row]{…}` 与导出 `{"row":"_1cCp6q_row"}` 同值。**教训：凡是「因为 X 所以必须 `:global()`」的注释，都要用构建产物验一遍 X 是否真的成立；跨 DOM 树注入不是逃逸哈希的理由。**
- 5.5（选择器形态范例）：行基类用复合选择器 `.row[data-dsh-open-in-editor-row]`、子元素用平铺局部类名，这套形态来自同仓 `dsh-git-worktree/src/client/components/legacy/workspace-menu-adapter.module.css`（已是完成态）。复合选择器把「门控」与「借用官方 cell 类名时互斥」两件事**静态**表达，不另造运行期判断——`props.cell.item ?? css.row` 是回退，门控属性恒挂，借用成功时行为不带 `css.row`，本表规则自然不命中。
- 5.5（**跨任务教训五：前缀型断言在局部类名化后必然退化**）：原 `workspace-dom.spec.ts` 有一条「每条规则都以 `:global(.dsh-open-in-editor-` 开头」的循环断言。去 `:global()` 后该断言必红，而改成 `startsWith('.row')` 之类又会退化成恒真（`.rowIcon` / `.rowLabel` / `.rowError` 同前缀）。正确替代是**封闭形态白名单** `expect(selectors).toEqual([...7 条全形态])`——评审实测：旧断言在「改名 / 加第八条合规前缀规则 / 删行基类并补占位保持条数」三种破坏下**全绿**，新断言 5 组证伪全部变红。**教训：从「前缀约束」迁到「局部类名」时，断言要从前缀匹配换成集合相等。**
- 5.5（**跨任务教训六：去 `:global()` 会连带打红测试里的正向锁定**）：`isolation.spec.tsx` 的 ISG-2 / ISG-3 原本 `expect(rule).toContain(':global(')` 正向锁定，D 项一改必红。这不是「测试要迁就实现」，而是**正向锁定写反了**：`:global()` 是实现细节，真契约是「两条规则都挂 `:has([data-subsession-usage-view])` 锚点 + composer 规则保留审批/提问/计划评审守卫」。删掉 `:global(` 锁定、保留锚点与守卫断言，另加 `globalEscapedRules(...).toEqual([])` 反向锁（包回即红）+ 锚点规则数下界 ≥2（防只剩一条漏到 Chat 页）。评审 4 组证伪全红。**教训：删除实现细节型正向锁定时，必须同时补一条等强度的反向锁，否则防线净减。**
- 5.5（`ROW_CLASS` 退役）：`dom.ts` 的 `ROW_CLASS = 'dsh-open-in-editor-row'` 已删除，外部 / 测试定位唯一契约是 `ROW_MARK_ATTR = 'data-dsh-open-in-editor-row'`（它同时是样式门控属性，改它连带断样式，双重锁）。跨包共存不受影响：`dsh-git-worktree/tests/client/legacy-menu-fakes.ts:51` 的共存夹具只用 `data-dsh-open-in-editor-ws` 造对方假行，从不依赖行类名。
- 5.5（`isolation` 的 lightningcss 实测）：去掉 `:global()` 包裹后不需要任何替代写法——两条规则全是属性选择器（`[data-conversation-scroll]:has(...) > [data-composer-seat]:not(:has(...))` 与 `~ [data-width-handle]`），CSS Modules 不哈希属性选择器。评审用 lightningcss 1.32 对 HEAD 与新源各跑 `cssModules`+`minify`，按「选择器 + 声明体」拆原子集合比对，新旧互为子集且基数相同（2=2）。**该文件保留副作用导入**（CSS Modules 对它导出 `{}`，无类名可绑定），并在 `register.ts:39` 注明理由。
- 5.6（批 4 收口读数）：`styles` 段三类形态全部 0——非 `.module.css` 的样式表 0、`styles/` 目录 0、运行期样式注入 0（`createElement('style')` / `insertRule` / `adoptedStyleSheets` / `textContent =` 宽口径全 0）；`node scripts/check-repo.mjs styles` RC=0。29 个 `.module.css` 中 25 个与消费组件同目录同名，3 个例外均已有理由（`panels/worktree-manager-modal` 消费方在 `components/`、`ui-plus/behaviors/ui-plus` 服务行为模块、`usage/isolation` 服务 DOM 之外的布局约束）。`!important` 全仓仍 1 处且在 `rows.module.css` 注释内（HEAD 基线，非新增）。
- 5.6（`fallbackCellCss` 删除）：`dsh-plugin-shared` 的 `fallbackCellCss` 已删（`private: true`，无发布契约），同时清 `src/client/index.ts` 导出、`menu-cell.spec.ts` 的 6 个 `it`（**不是 7 个**）、以及 `README.md:44` / `docs/limits/git-worktree.md:27` / `docs/limits/plugin-shared.md:19` 三处文档。全仓活代码零命中。`borrowCellClasses` / `classToken` / `OfficialCellClasses` 仍有生产消费，非死代码。
- 5.6（**跨任务教训七：删掉生成器时，「契约由消费方静态表承接」必须逐值验证，不能只看「有断言」**）：第一轮实现者判定「失去守护的契约：无」，依据是「三张兜底表都有源文本断言」。事实是那三张表的断言只覆盖了部分族——评审用内存变异实测：把行基类 `color: var(--dsw-alias-label-primary)` 改成 `red`、`line-height` / `border-radius` / `cursor` 改值、删 hover 填充、删 focus `outline:none`、`.label` 五连整块换掉、`.icon` 盒改 99px，**四个 spec 共 38 条断言全部仍绿**。**教训：「某文件有断言」不等于「某契约被守护」；删除一个自带数值契约的生成器时，必须逐条列出被删断言的每一项声明，再对每一项找一个「会因它改变而变红」的活断言，找不到就是降级。**
- 5.6（整改：封闭声明块逐值逐序等值）：三张兜底表各补一条 `EXPECTED: selectorPattern → prop:value[]` 的 `toEqual` 断言，覆盖 19 条规则、59 条声明。**真值来自被删的 `fallbackCellCss` 本身**（它是官方 `.item` 的镜像真源），而不是照抄现状 CSS——实测三方（镜像真值 / 实际 CSS / spec `EXPECTED`）逐值逐序全等，无漂移，唯一差异是 `border-radius` 逗号后空格（语义相同，由规范化压成紧凑形态 `var(--dsw-radius-md,8px)`）。夹具侧 `declsOf` **不排序**（顺序也是镜像契约，评审用「重排前两条声明」证伪打红），规范化只压 `:` 与 `,` 周边空白。
- 5.6（**跨任务教训八：证伪脚本自己也可能错，必须做 NOOP 检查**）：复评者第一版变异脚本多加了一层转义反斜杠，`EXPECTED` 查不到键导致 `undefined`，于是「变红」全是假象；另一组变异还误命中了文件头注释里的同名字样。修正为「key 从 `EXPECTED` 自身取」+「只在块注释结束偏移之后找替换点」后才得到可信结果。**教训：任何基于字符串替换的证伪实验，必须先断言「替换点确实命中且不在注释里」，否则「变红」可能来自替换失败而非断言生效。**
- 6.1（镜像与留根读数）：10 包 `tests/` 一级目录全部 `⊆` 各自 `src/` ∪ `{stubs}`；`tests/host/` 已随批消失；无空目录。`tests/` 根用例实为 **22** 个：**2 个两面**（`open-in-editor/smoke`、`ui-plus/smoke`，均 `{入口, client}`）、**20 个 0 面**（`version.spec.ts` ×10、`figma-mcp/bundle-entry-id` 等）、0 个一面。`node scripts/check-repo.mjs tests` RC=0。
- 6.1（`'host' → 'entry'` 概念名改造）：`checkTests` 把面标签 `'host'` 改为 `'entry'`（入口组合面）、正则 `src/(client|host)/` 收窄为 `src/client/`、`halves` 改名 `faces`、`add()` 文案改「单一面」。**判定行为零变更**——评审自建新旧双判定函数跑 16 组矩阵 + 78 组可达输入 + 24 个真实根用例：可达输入差异 0 组，真实根用例 HIT/pass 完全一致，仅 3 个 smoke 的标签由 `{client,host}` 变 `{client,entry}`；唯一非平凡差异是 `src/host/*` 路径（旧命中、新不命中），而该目录全仓已不存在。三条实机负例均打红（单面 client / 自造只 import 入口 / 摘掉 ui-plus 的入口导入 / 自造 `tests/ghost-face/` 验 `R-1-CM-TEST-1`）。
- 6.1（**跨任务教训九：import 路径 ≠ 主题模块，「测试主题属于哪个面」只能读 `it` 断言的内容**）：首轮我把某包判为「无需 `tests/shared/`」，方法是看 import——`tests/behaviors/index.spec.ts` 只 `import { Config } from '../../src/index.ts'`，看起来是入口主题。评审去读 `it` 正文才发现其中 8 条的主题就是 `src/shared/config.ts` 的 Config schema（volatile 标记、schema default、per-field independent default、unknown-key 容忍、`.get()` 读值、cache 治理默认值与拒绝负值/小数值）。**入口再导出的符号，其主题仍可能属于被再导出的那个面**；用依赖图的边反推测试主题会系统性漏判。正确做法是逐个 `it` 读断言对象。
- 6.1（整改：按主题面拆分）：新建 `tests/shared/config.spec.ts`（直导 `../../src/shared/config.ts`，8 条）与 `tests/shared/settings.spec.ts`（直导 `../../src/shared/settings.ts`，`SETTINGS_NS` 1 条）；`behaviors/index.spec.ts` 保留 5 条入口/路由主题。原第 111 条「constants locked — `name`/`inject`/`SETTINGS_NS`」按主题**拆二**：入口常量留 behaviors、`SETTINGS_NS` 归 shared。断言守恒：`it` 13 → 14、`expect(` **40 → 40**，评审逐条给出对齐表并核实跨文件零重复。
- 6.1（由此确立的置放约定，后续任务照用）：**入口 / 装配主题的用例放 `tests/behaviors/`**（`cost-panel/credential-chain`、`figma-mcp/behaviors/index` 即此形态），**shared 主题的用例放 `tests/shared/`**。全仓按此复扫后无第三处错放；`tests/` 根只留 0 面与两面用例。另：`src/shared/config.ts:42` 的 JSDoc 原本指向 `tests/behaviors/index.spec.ts`，随搬迁就地改为 `tests/shared/config.spec.ts`（搬迁的直接后果，不属越界）。
- 6.2（审计读数）：`packages/*/src` 下 `.ts` / `.tsx` 共 **282** 个。改前缺 `@module` 9 个（全是 `src/client/contracts/css-modules.d.ts`）、标签总数 273、重复 0 组、标签与路径不符 8 条（全是 `slot-contract.ts`）；改后 **282 个标签 / 重复 0 组 / 不符 0 条**。`@module [^ ]+/host/` 与 `/client/locales` 两形态改前改后均为 0。
- 6.2（`contracts/` 目录的真实形态，**先取证再写结论**）：`css-modules.d.ts` 共 **9** 个（9 个插件包），但 `slot-contract.ts` 只有 **8** 个——**`dsh-ui-plus` 的 `contracts/` 只有 `.d.ts` 一个文件**，没有 `slot-contract.ts`。我最初在任务卡里写成「9 个包各有 2 个文件」，取证后订正。`dsh-plugin-shared` 的同名目录是 `settings-slot.ts` / `slot-names.ts`（逐文件标签的先例）。
- 6.2（标签重复的根因）：8 个 `slot-contract.ts` 原标签是**目录级**的 `<包名>/client/contracts`，与「模块段 = 路径」不符；若 `.d.ts` 也标同一值就会产生重复。处置为这 8 个改 `<包名>/client/contracts/slot-contract`、9 个 `.d.ts` 新增 `<包名>/client/contracts/css-modules`，`dsh-ui-plus` 不创建 `slot-contract.ts`。
- 6.2（**跨任务教训十：标签「约定」必须从 30+ 既有文件反推，不能按标准字面硬读**）：`R-1-CM-DOC-3` 原写「模块为相对 `src/` 去掉扩展名的路径」，字面执行会在全仓产出 **49 个假阳性**——10 个 `src/index.ts` 写的是 `@module <包名>`（无面段无模块段）、31 个 `<目录>/index.ts` 省略了尾段 `index`。这两种形态在 30+ 文件上高度一致，是既成约定而非散乱偏差。故本任务的正确动作是**把约定写进标准**（落条款段，因为该段定义标签形态本身，且 `check-repo` 并无 `R-1-CM-DOC-3` 的机械判定器），而不是翻改 30+ 个文件去迎合字面。同时补了 `.d.ts` 的双扩展名读法（`.d.ts` 整体视为扩展名），否则字面「去扩展名」会得到 `css-modules.d`。
- 6.3（读数）：改前 `docs/limits/` 下 `src/host` **6** 处、`tests/host` **3** 处（共 9 处，与任务卡基数吻合）、`<style id=` 1 处、`as never` 1 处；改后四者全 0。9 条映射目标路径全部实测存在，反向确认 `packages/*/src/host`、`packages/*/tests/host`、`src/host/tools.ts` 均不存在。`check-repo limits` RC=0、全量 18 段 RC=0。
- 6.3（**`cost-panel.md:37` 是双重失实，不是路径漂移**）：原文「未覆盖面① `src/host/tools.ts` 注册处的 `as never` 仍在」。实测两件事同时变了——① `src/host/tools.ts` 已在 3.2（`7c2c799`）一动作一文件拆分中消失，工具面落到 `src/tools/{session-usage,opencode-go-quota,index}.ts`；② `git grep -n 'as never' HEAD -- packages/dsh-cost-panel/src` **零命中**，该 cast 已被移除且未搬到新落点。故这条「未覆盖面」是**已闭合**，处置为改写而非换路径，同时把 ②③（`register()` disposer、`R-14` 人工验收）**逐字保留**，标题从「仍**未**覆盖：①②③」改为「已闭合：①②。仍有两条未覆盖面：…」，不夸大成全闭合。**教训：文档里的「已知缺陷」条目也会随重构失效，只换路径会把「已修好」写成「还在」。**
- 6.3（`open-in-editor.md` 两处失实一并收口）：① 第 24 行的兜底叙述（`<style id="dsh-open-in-editor-menu-styles">` 幂等注入 / disposer 不摘除 / HMR 残留）在 5.2 静态化、5.5 局部类名化后全部不成立，改为「同目录 `rows.module.css` 静态承载 + `.row[data-dsh-open-in-editor-row]` 复合选择器门控」，「副作用」改为两类名均不可作外部契约、定位一律用 marker 属性，保留「几何退回近似官方，不报错」这句后果。② 第 42 行「两者各自 marker、各自样式标签」对 open-in-editor 侧已不成立（git-worktree 侧确走独立 `.module.css`，open-in-editor 侧已无运行期样式标签），改为「各自 `.module.css`（互不共享样式表）」。第 42 行属既有文本、不在任务点位内，但与本任务修的是同一类失实，一并就地收口。
- 6.3（**判据自查：我写的第 5 条 grep 口径过宽**）：我要求 `dsh-open-in-editor-menu-styles` 在 `docs/` + `packages/` 全域为 0，实测得 **6**——6 处全在 `历史计划归档`（v0.2.0 / v0.6.0 / v0.9.0 等历史规划归档）。`历史计划归档` 是冻结的计划期历史，不承担现状判据，故正确口径是只看 `docs/limits/`（为 0）。**教训：写「全仓为 0」这类判据前，先确认哪些目录是冻结历史、不进判据面。**
- 6.4（读数）：改前改后 `node scripts/check-repo.mjs locales` 均 RC=0 / 0 命中，但**含义完全不同**——改前是「瞎判」（figma 的 `NS = ENTRY_ID` 对 `/export const NS\s*=\s*'([^']+)'/` 恒 `match === null`，该包从未被判定过），改后是「真判 0 命中」：9 个非共享包的 NS 解析值与各自 patch 条目 id **逐个相等**，共享库无 locale 面合法跳过。全量 18 段 RC=0。
- 6.4（**跨任务教训十一：「0 命中」必须拆成「判定有效且无违规」与「判定根本没跑」两种，靠负例区分**）：本任务的验收不能只看「`locales` 段 RC=0」，因为**改前也 RC=0**。区分手段只有一条：对同一变异做改前/改后对照——把 figma 的 `ENTRY_ID` 改成 `…-WRONG` 后，旧实现命中 **0** 条（瞎判），新实现命中 **恰好 1** 条且路径指向 `packages/dsh-figma-mcp/src/client/i18n/index.ts`。评审另用内存方式独立复证了旧正则对该行返回 `null`。**教训：任何「原本就该报错却没报」的段，其「通过」不构成任何证据；必须先用一个已知违规样本证明它会红。**
- 6.4（落地的四处收紧）：① 删掉 `LOCALES_CANDIDATES` 的旧路径 `src/client/locales.ts`（前提已核：全仓无此文件），locale 面改为单条常量；② 新增 `resolveNsValue()` —— 右值是引号/模板字面量直取，是裸标识符就在**同包** `srcFiles(pkg)` 里反查 `export const <标识符> = '…'`（跳过 `.d.ts`），其余形态与查不到**一律报** `R-1-CL-I18N-1`「NS 右值无法静态解析（…），判定失效」；③ `checkFacadeWhitelist` 的 `if (!listTrackableFiles(...).includes(target)) continue` 改为报 `R-1-CM-NAME-5`「非共享包缺 src/index.ts 包入口」（零读数：10 包全有 `src/index.ts`）；④ 同函数内 `if (entryId === undefined) continue` 一并收紧为报「缺 cordis.patch.yml 的条目 id，NS 无从比对」（零读数：9 个非共享包全有 id，共享库走不到该分支）。
- 6.4（评审三条 Minor 均已就地修掉，属同一类「判定可以瞎」的残留）：① `identifierLiteralValue` 原来同包多处定义时**静默取 `srcFiles` 升序首个**——改成收集去重后多值即交回 `ambiguous`，由调用方报「同包多处定义，值分别为 …」（实测注入第二个 `ENTRY_ID` 后打出 1 条歧义，删掉即恢复）；② NS 与标识符声明的正则都改为**行首锚定** `^[ \t]*export const`——否则被行注释掉的旧声明（`// export const NS = '…-OLD'`）会被当成有效值，判定读到的是已废弃的值（实测在该行前面插入注释掉的旧 NS 后仍判 0 命中，证明不再被劫持）；③ `checkFacadeWhitelist` 的 JSDoc 补了「入口缺失不再静默跳过」的新语义。
- 6.4（负例纪律教训）：跑负例时用 `set -e` + 中途命令失败会让**清理步骤被跳过**，探针文件 `packages/dsh-figma-mcp/src/shared/__probe-dup.ts` 一度残留（已删、已复扫 `find packages -name '__probe*'` 为空、`git status` 回到只剩 `tasks.md` + `scripts/check-repo.mjs`）。**教训：负例脚本要把清理放进 `trap` 或用 `;` 串起来而不依赖 `set -e` 的短路。**
- 6.5（**前提被实测推翻，任务原型作废**）：原设想是「消费包 import shared 的 `.module.css`、再用局部类名追加覆盖」。实测不成立——消费者**无法**对着另一个 CSS Module **哈希后**的类名写选择器，跨包 CSS import / `composes` 没有合法用例；且那 9 份「副本」根本不是「覆盖」而是**整份 chrome 的逐字副本**（`worktree-settings-card.module.css` 271 行、零个局部类选择器）。故任务改为「共享组件样式自持」，并**取消**原计划的 `resolveCssSource` 包名解析（无合法用例 → 不加死代码），本任务未碰 `scripts/lib/`。
- 6.5（派生等值）：三份共享 `.module.css` 由 `dsh-git-worktree` 那一份副本机械派生（`:global(.dsh-plugin-shared-<kebab>` → `.<camel>` + 去掉配对 `)`）。键名必须 **camelCase** 且与 `classes.ts` 导出名逐字对齐——`dual(key)` 靠同一个 key 同时索引 `css` 与 `classes`。实测核对（把派生源 kebab 转 camel 后做「选择器 + 声明体」集合比对）：**源 34 条 / 新 34 条 / 缺失 0 / 多出 0**；规则数 25（卡壳）+ 7（行）+ 2（Tab）= 34，键集并集 26。三条多选择器规则（`.discard, .save` 及 `:focus-visible` / `:disabled` 变体）逐项替换。
- 6.5（**过渡期双类是硬约束，不是保险**）：其余 8 包的 `:global(.dsh-plugin-shared-*)` 副本要等 6.6 才删；若本轮把共享组件的类名直接换成哈希名而不保留旧字面量，这 8 包的设置卡会在本提交后**瞬间失去全部样式**。故三个组件各加一个本文件内 `dual(key)` 助手返回 `` `${css[key]} ${classes[key]}` ``，26 个应用点全走它。评审做了产物级验证：git-worktree 的 `lib/client.js` 三条 `data-plugin-css="@heavenzhen999/dsh-git-worktree/{settings-card-shell,setting-row,plugins-settings-tab}.module.css"`，同时含哈希类与旧字面量；**另 build 一个未迁移包（open-in-editor）**，产物里 `dsh-plugin-shared-` 仍出现 69 次、class 字符串仍含旧字面量 → 8 包不会塌样式。**教训：这类「一半迁移」的提交，验收必须覆盖「已迁移侧」与「未迁移侧」两侧的产物，只测已迁移侧等于没测。**
- 6.5（`dual` 的类型参数用 `keyof typeof classes` 而非 `keyof typeof css`）：本仓 `css-modules.d.ts` 把 module 声明为 `Record<string, string>`（索引签名），`keyof typeof css` 退化为 `string` 并触发 TS7053。用 `keyof typeof classes` 反而更强——键必须来自 `classes.ts` 的 26 个真实常量，`css[key]` 仍可索引。
- 6.5（**`export * as classes` 不可删**）：`open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx:43` 有 `classes as sharedClasses`，第 615/616 行用 `sharedClasses.title` / `sharedClasses.desc`。故本轮只删零消费的 `TOKEN_SWITCH_*` 三个常量，保留 `classes.ts` 与 `export * as classes`。6.6 的处置是**把 `classes.ts` 的 26 个导出重新实现为三份 module 的哈希类名合并映射**（导出名与键名都不变），这样 `sharedClasses.title` 反而无需改动。
- 6.5（试点包一次性清零）：`worktree-settings-card.module.css` 8170 字节、34 条规则全为 `:global(.dsh-plugin-shared-*)`、**无任何本卡独有形态**，故整份删除（连文件与 `.tsx` 的副作用导入一起删），试点包 `:global(.dsh-plugin-shared-` 残留归 0。注意其余 **8 包全都有独有规则**（自有 58 / 14 / 37 / 14 / 5 / 4 / 1 / 4 条），**一个文件都不能删**，只删共享区段——别照搬试点的「删文件」做法。
- 6.5（连带要改的两个守卫，任务原型只想到一个）：① `shell-css-consistency.spec.ts` 的消费者清单去掉试点包（9→8、8→7）；② `divider-rules.spec.ts` 的 `CARD_FILES` 硬编码 9 份消费包 CSS 并在每份里找 `:global(.dsh-plugin-shared-row[data-first='true'])`，试点包删文件后会**直接读文件失败**——处置为断言主体改为 shared 的 `setting-row.module.css`（真源）并保留 8 包过渡段。
- 6.5（新增门禁 `R-1-CL-I18N-6`）：`checkStyles` 增第四类形态，逐文件数 `:global(.dsh-plugin-shared-` 出现次数、`>0` 即报（按文件、不带行号）。加完后 `styles` 段**预期红恰好 8 条**（8 个未迁移包各 1 条），正是实测值。评审用负例核过：往已迁移包的 CSS 注入一条 → 8 变 9 且新增该文件；还原回 8。并确认该判据**不依赖任何消费包清单**（`grep -c CONSUMERS scripts/check-repo.mjs` = 0），扫描面由 `checkStyles()` 遍历全部 `packages` 决定——所以「新增消费包无需登记进任何清单，只要不复制即合规」这个说法成立。
- 6.5（**跨任务教训十二：不要把「过渡态清单」写进已发布文档**）：整改时一度把「哪 8 个包还没迁移」逐包列进 `docs/limits/plugin-shared.md:14`，结果同一行括注又写「试点已清」——**行内自相矛盾**，且漏掉了实际报 1 条的 `figma-mcp`；`:32` 同样把守卫清单的包数写成 9/8（实为 8/7）。根本问题不是数字写错，而是**过渡态清单本身不该出现在 `docs/limits`**：6.6 一提交它就过期。正确写法是只陈述**规则与判据**（「消费包不得复制 chrome，`R-1-CL-I18N-6` 副本存在即报告，清空后读数自然归零」），这样在迁移前后两次提交下都成立。同类清理一并做了：`:23`、`README.md:60` 去掉包数与 spec 任务号；代码注释里 10 处 `6.6 移除` 改为「存量副本清完后移除」（`grep '\b6\.[56]\b' packages/*/src packages/*/tests` 复扫为 0）。
- 6.6（读数）：6 包按上表精确删除共享区段，合计 **203** 条；删后自有规则数与预期逐一相等（58 / 14 / 37 / 14 / 1 / 4），评审另用独立规则解析器逐条比对，确认**自有规则零连带删除、顺序不变**。`check-repo styles` 的 `R-1-CL-I18N-6` 由 6 归 **0**；`check-repo` 全段 RC=0；十包 test **3615** 全绿；typecheck RC=0。
- 6.6（`open-in-editor` 的第 35 条「共享」规则其实是局部覆盖）：它写的是 `.wsToggleBlock > :global(.dsh-plugin-shared-row)`，只压末行 `padding` 与 `border-bottom`，不是整块副本。处置为 `.wsToggleBlock > [data-last='true']`——命中集合完全相同（`wsToggleBlock` 内恰有 1 个 `<ToggleRow last>`，`SettingRow` 由 `last` prop 输出 `data-last="true"`），声明体逐字不动。**这处同时暴露了条款与门禁的口径差**：条款原写「不得复制整段 chrome」，门禁判的却是「选择器里出现 `:global(.dsh-plugin-shared-` 字面量」。已把条款改成与门禁一致（整段复制与单节点局部覆盖都算违规），并写清合规替代路径是**用共享组件显式输出的数据属性作锚点**（`data-first` / `data-last`），配本包局部类名限域；同时登记已知边界——共享组件目前无 `className` 透传，故「传自身局部类名」暂不可用，将来加上后应改为首选。
- 6.6（**过渡期的第二波连带**：消费包测试用旧类名定位）：双类退场后 DOM 上不再有 `dsh-plugin-shared-*`，8 个包共 **12 条**用例因用该类名当选择器而红。这些用例原本用类名定位本身就偏离本仓「测试禁按类名定位」的纪律，处置按优先级：语义定位 → `data-*` 属性 → 最后才是共享包 `classes` 公开出口；实际落地 14 处，**没有一处把旧字面量写回**（评审用 `grep '^+' | grep -c "'dsh-plugin-shared-"` = 0 复核）。另把 cost-panel 一条用例标题里的死类名改为「共享 SettingRow」。
- 6.6（`classes.ts` 的最终形态）：26 个 `'dsh-plugin-shared-*'` 字面量改为从三份 module 取**哈希类名**、按同名导出（26 导出名与旧集合零差集），`export * as classes` 保留。这样 `open-in-editor` 的 `sharedClasses.title` / `sharedClasses.desc` 无需改动即自动跟随（产物实测取到 `jGhBAq_title` 且在 `.jGhBAq_title{…}` 规则内）。**教训：过渡期设计「旧字面量 → 哈希名」时，同时保留同一组导出名，就能让唯一的外部消费点零改动迁移。**
- 6.6（**跨任务教训十三：`typecheck` 看不见 bundle 纯度**）：实现者把三包 build 红定为「预存在」，依据是 `git stash` 后在 HEAD 上复现同样红——但 **HEAD 已含本 spec 全部提交**，在 HEAD 上红恰恰是回归的证据。评审用归因实验推翻它：`git archive d07d63c^` 导出基线树实测三包 build **RC=0**；在基线树里**只**把那一个 `shared/config.ts` 换成当前版即 **RC=1**；引入提交锁定 `6929e68`（任务 3.1）。根因是 3.1 把 host 侧 `z.object(...)` schema 并入 `src/shared/config.ts`，而这三包 `src/client/**` 以**值**形式 import 该文件（`CONFIG_DEFAULTS` / `resolveBool` / `ENTRY_ID` / `PLUGIN_SHORT` / `BRIDGE_PLUGIN_RELEASE_URL`）→ client bundle 出现运行期边 → 纯度门禁红。反证：`dsh-session-notification` 的 client 全是 `import type`（类型擦除、无运行期边）→ 绿。**3.1 的可观察完成只验了 `pnpm -r typecheck` RC=0，回归正是从这里漏过。** 已登记 6.8 处置（值面下沉到各包 `src/shared/defaults.ts`，`z.object(` 仍留 `shared/config.ts`，不放宽 `PLATFORM_MODULES`——那是冻结的平台模块表）。
- 6.6（**教训：证明「不是我引入的」必须用基线，不能用 HEAD**）：`git stash` 只能回到 HEAD，而 HEAD 含本分支已合入的全部提交。正确做法是从 spec 首提交的父提交（`d07d63c^`）导出基线树实测，再做**单文件替换**归因，最后用 `git log` 锁定引入提交——三步缺一不可。
- 6.8（修法与读数）：三包各新建 `src/shared/defaults.ts`（client-safe：`ConfigValues` / `CONFIG_DEFAULTS` / `resolveBool` / `ENTRY_ID` / `PLUGIN_SHORT` / `BRIDGE_*`），`config.ts` 只留 `Config` schema + `defaultConfig` 并加 `export * from './defaults.ts'` 使既有导入路径一律不变；client 的值导入改指 `defaults.ts`。读数：三包 build 全 RC=0、`pnpm -r build` RC=0、十包 test **3615** 全绿、三包 `src/client` 的 `schemastery` **0**、产物 `lib/client.js` 的 `schemastery` 也 **0**、`z.object(` 仍只在 `config.ts`、`check-repo` 18 段与 `locales` 段 RC=0、`check-standards` / oxlint RC=0。
- 6.8（**评审的两条反向证伪是这轮真正的放行依据**）：① 重建运行期边——在 client 里塞一行 `import { defaultConfig } from '../../shared/config.ts'` 并导出防摇树，`build` **立刻复现**同一条 `client bundle purity` 报错（RC=1），还原后干净。② 门禁未被放宽——`git diff scripts/` 为空，`PLATFORM_MODULES` / `CLIENT_EXTERNALS` 逐字未变。**没有这两条，「build 绿」只能说明引用被挪走了，不能说明门禁还在咬人。**
- 6.8（6.4 解析器的泛化性顺带被检验）：`ENTRY_ID` 从 `config.ts` 移到 `defaults.ts` 后，`checkLocales` 的「裸标识符在同包 `srcFiles` 里反查」仍能解开 figma 的 `NS = ENTRY_ID`（负例改错取值 → 恰好 1 条 `R-1-CL-I18N-1`，还原 RC=0）。当初把它写成「扫全包」而不是「扫同文件」是对的。
- 6.8（**教训：证伪要隔离，否则「红了」可能红在别处**）：第一次证伪我是往 `config.ts` 追加一行真的 `export const CONFIG_DEFAULTS`，结果 `10 failed | 8 passed`——红是红了，但起因是重复导出把 10 个 client 测试文件的导入打断了，跟被测断言无关，属**假阳性证据**。改成不破坏编译的注释注入后，才是 `1 failed | 17 passed` 的干净命中。**判断一条守卫有没有判别力，必须让「红」精确落在被测的那一条上。**
- 6.7（读数）：`npx oxfmt --check packages scripts` 改前 **28** 个文件不合规 → 写入模式跑一次后 **RC=0**；diff 规模 28 文件 / 82 增 / 85 删，逐条看全是**引号风格**（CSS 属性选择器 `[class*="x"]` → `[class*='x']`）与 **import 折行**（多行折成单行），语义不变。改后 `pnpm -r typecheck` / `pnpm -r test` / `pnpm -r build` / `check-repo` 18 段 / `check-standards` / `oxlint` / `fmt:check` 全 RC=0。
- 6.7（**格式化把一条「直读源码文本」的契约断言弄红了，这是本轮唯一的实质连带**）：`dsh-ui-plus/tests/client/behaviors/styles.spec.ts` 的 `SHEET_SOURCE` 直读 `ui-plus.module.css` 源码，期望常量写死双引号选择器（`[class*="logoRow"]`）；oxfmt 把 CSS 引号统一成单引号后，3 条文本契约用例红。处置不是「把期望值也改成单引号」——那样下次换格式器又会红——而是加 `normalizeQuotes()` 把读到的源文本里的双引号统一成单引号再比，期望常量也写成归一形态。**判别力实测仍在**：把 CSS 里 `logoRow` 改成 `logoRowX` → **恰好 1 条**红（1 failed / 51 passed），还原后 52 全绿。**教训：凡「直读源码文本做契约断言」的用例，比较前必须对格式噪声（引号风格、空白、折行）归一，否则它守护的是格式器的口味而不是契约本身。**
- 7.1（一次全量验收，读数）：`pnpm check:all` **9 项全 ok**（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），全文 800 行落盘 `logs/spec-src-faces-check-all.log`；五项无门禁断言逐项 RC=0，落盘 `logs/spec-src-faces-assert.log`。末行：`验证证据：logs/spec-src-faces-check-all.log ｜ RC=0 ｜ 失败清单=无`。两份证据均 `*.log`，被 `.git/info/exclude` 的 `logs/` 排除，不入库（与笔记 1.3 口径一致）。stdout 17 行，≤40。
- 7.1（五项断言的实测值，供后续评审直接引用）：① `Config` 落点唯一——9 包 `src/**` 里 `z.object(` 落在 `src/shared/config.ts` 之外的文件 **0** 个；② 包根原样再导出——9 包 `src/index.ts` 均含 `export { Config } from './shared/config.ts'`，缺失 **0**；③ `@module` 无 `host` 残留——`grep -rE '@module [^ ]+/host/' packages/*/src` **0** 行；④ `docs/limits` 无 `src/host`——**0** 行；⑤ 内联样式对象归零——`cost-panel/src/client/components/panels/styles.ts` **不存在**，且 `style={{` 计数基线 8 = 现在 8（无新增）。
- 7.2（**「红面单调递减」的正确读法，实测纠正了任务原型的隐含假设**）：在基线树（`git archive d07d63c^` + 软链 `node_modules`）里实跑 `check-repo`，结果是 **15 段且直接通过**——基线并非「红着开工」。所谓迁移期红面，指的是本 spec **边加严判据、边把新判据的读数从 N 清到 0**：`R-2-CM-PKG-3` 根文件 63→0、`R-1-CM-NAME-6` 一级目录 68→0、门面白名单 5→0、`R-1-CL-I18N-4` 运行期注入 3→1→0、`R-1-CL-I18N-1` 9→0、`R-1-CL-I18N-6` 8→0。全程笔记里无任何「升为 / 增至 / 重新变红 / 回升」记录（`grep` 仅命中 7.2 自身的任务措辞），终态 `check:repo` **18 段全过**、每个子项读数均为 0。
- 7.2（三条核对实测）：① `git diff d07d63c^ -- scripts/lib/gates.mjs` **0 行**（门禁清单逐字未变）、`check:gate` RC=0、`check-repo` 全段 RC=0、未知段名 `nosuchsegment` RC=**1**（仍拒绝）；② 抽样搬迁文件的 `git log --follow` 均可跨过迁移提交：`cost-panel/src/tools/session-usage.ts` 7 个提交、`figma-mcp/src/behaviors/bridge-client.ts` 9 个、`git-worktree/src/behaviors/manager.ts` 14 个、`git-worktree/src/commands/worktree.ts` 11 个，最早提交都远早于本 spec；③ `git status --short` 无未追踪残留。
- 7.2（`--follow` 的已知边界，与笔记 3.1 呼应）：`git log --follow` 不跨「删一文件 + 改另一文件」的折叠合并，故 `3.1` 里 `git mv -f` 折叠进既有 `shared/config.ts` 的三个包（`figma-mcp` / `ui-plus`）里，schema 行要追溯得用 `git log -S`。抽样的四个文件都是纯路径搬迁，不受此限。
