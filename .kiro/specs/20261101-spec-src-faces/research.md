# 调研与设计决策

## 概要

- **功能**：`20261101-spec-src-faces`
- **调研范围**：扩展（十个包既有 `src/` 的搬迁 + 共享库布局变更 + 两处随迁移失效的判定路径），按 `.kiro/settings/rules/design-discovery-light.md` 执行以集成为中心的轻量发现。
- **关键发现**：
  1. **上游判定器尚未落地**：`20261101-spec-gate-faces` 的 `spec.json` 处于 `tasks-generated` 阶段（`approvals.tasks.approved: false` / `ready_for_implementation: false`，tasks 尚未批准），代码侧零实施——`scripts/check-repo.mjs` 的 `SEGMENTS` 仍是 15 个键（无 `barrel` / `faces` / `styles`），`scripts/lib/src-scan.mjs` 不存在，`scripts/lib/vitest.base.ts` 的 `test.server.deps.inline` 仍硬编码为 `[SCHEMA_CHAIN_INLINE]`。当前 `node scripts/check-repo.mjs` 退出码 0（旧布局判据下的假绿）。**结论**：本 feature 的第一件事是探测判定段与测试基座 `inline` 追加口是否已存在；任一缺失即停工上报（该接缝的唯一实现者是上游任务 1.3），不自行实施。
  2. **上游读数复核通过**：独立原型脚本复测，`R-1-CM-NAME-6` 一级目录 72、`R-2-CM-PKG-3` 根文件 72、门面白名单 5、`R-1-CL-I18N-4` 运行期注入 5，与上游 `design.md` §3.3 逐项相等；`R-2-CM-PKG-3` 二级目录 0、非 module CSS 0、`styles/` 目录 0、`R-1-CM-TYPE-6` 0。预期红面 154（72 + 72 + 5 + 5）成立。
  3. **两处计数与外部措辞不符**：① 声明 `inlineSchemaChain: true` 的包是 **3 个**（`dsh-cost-panel` / `dsh-figma-mcp` / `dsh-git-worktree`）；② brief 与 `docs/todo` 写「5 个 utils」，实测共享库 `src/host/` 是 **4 个** utils 文件（`error-message` / `http` / `loopback` / `text`），第 5 个 util 是留在 `src/version.ts` 的版本常量工厂。
  4. **三处「无门禁」的落差面**：`R-1-HS-CFG-1`（`Config` 落 `src/shared/config.ts`）在条款里写了判定方式，但 `check-repo.mjs` 的 `config` 段实际只判 `tsconfig` / `tsdown` / `vitest` 三个继承关系，**不判 schema 落点**；`R-1-CM-DOC-3`（`@module <包名>/<面>/<模块>`）无任何脚本判定；`docs/limits/*.md` 的现状路径同步无判定。三者都必须在本 feature 内以显式断言取证，否则「九项全绿」无法证明它们做完了。
  5. **两处判定路径随迁移静默失效**：`checkLocales` 硬编码 `src/client/locales.ts`（迁到 `i18n/index.ts` 后恒不命中）；`R-2-CM-SHARE-2` 登记的 `src/client/slot-contract.ts`（8 包）与 `src/client/css-modules.d.ts`（9 包）带「登记包内存在该文件」的伴随断言，迁到 `contracts/` 后登记路径与断言同时失效。
  6. **`tests` 段有一处上游未覆盖的同族盲区**：`checkTests` 的 `TEST-8` 判据用 `/(?:\.\.\/)+src\/(client|host)\//` 硬编码两个半区名，`host/` 退役后对四个 Node 面的导入失去判别力。实测该盲区**不会产生红条目**（`src/index.ts` 的兜底分支仍归 `host`，留根的四个跨面用例仍计 2 档），因此不阻塞本 feature 的九项全绿，但属同族静默弱化，登记为遗留点。
  7. **门面五处越界导出都有就地可用落点，无跨包消费者**：`CONFIG_DEFAULTS`（figma-mcp）与 `Config` 同源在 `src/shared/config.ts`；`SETTINGS_NS` 是两侧共用常量，落 `src/shared/`；`buildWorktreeInstruction` 是纯文本工厂，落 `src/behaviors/`。四者的消费者全部在本包内（含本包用例），无跨包引用，移出不影响任何外部导入面。
  8. **`tsconfig` 同时包含 `src` 与 `tests`**：`packages/*/tsconfig.json` 的 `include` 是 `src/**` + `tests/**`，因此「搬迁 src 但不搬 tests」会让 `pnpm -r typecheck` 当场断链。测试镜像必须与每一批同批落地，不能留到最后单独一批。

## 调研日志

### 上游判定器与测试基座的实际状态

- **背景**：本 feature 的全部验收判据来自上游，必须确认它们是「可跑的」还是「只有文档的」。
- **参考来源**：`scripts/check-repo.mjs`（573 行）、`scripts/lib/repo.mjs`、`scripts/lib/vitest.base.ts`、`scripts/lib/gates.mjs`、`package.json`、上游 `.kiro/specs/20261101-spec-gate-faces/{design,requirements,tasks,research}.md`、上游 `spec.json`。
- **发现**：
  - `SEGMENTS` 15 键：`packages` / `package-json` / `config` / `root` / `scripts` / `halves` / `imports` / `shared` / `deps` / `locales` / `slots` / `docs` / `limits` / `tests` / `coordinates`。`barrel` / `faces` / `styles` 三键缺失，`scripts/lib/src-scan.mjs` 不存在。
  - `HALVES = new Set(['client', 'host', 'shared'])`、`CLIENT_DIRS` 只有 9 项（缺 `behaviors` / `i18n` / `contracts`）、`checkImports` 的面隔离以 `half === 'client' && /\.\.\/host\//` 判——全部是旧布局判据。
  - `createPluginVitestConfig` 的 `test.server` 仅在 `inlineSchemaChain === true` 时产出 `[SCHEMA_CHAIN_INLINE]`，无追加入口。
  - `gates.mjs` 的 `STEPS` 是九个门禁步骤，与根 `package.json` 脚本一一对应；段是 `check:repo` 的内部切面，不进 `STEPS`。
- **影响**：本 feature 无法在当前仓上直接读到「迁移后各段读数」，只能引用上游已实测的预期读数 + 本轮的独立复核。批 0 必须先确认测试基座接缝已存在（缺失即停工上报）。

### 基线读数复核（独立实测，非照抄上游）

- **背景**：用户提供的读数需复核后引用；读数不符即判据写错，不得解释为「仓库有债」。
- **参考来源**：本地原型脚本对十个包 `src/**` 的实测（判据按上游 `design.md` §3.3 的最终形态实现）。
- **发现**：

| 段 | 判据 | 条款 | 上游读数 | 本轮复核 | 备注 |
| --- | --- | --- | --- | --- | --- |
| `halves` | 根文件白名单 | `NAME-6` | 0 | **0** | 十个包 `src/` 根只有 `index.ts` / `version.ts` |
| `halves` | 一级目录白名单 | `NAME-6` | 65 | **65** | 全部是 `src/host/**`；按包：cost-panel 21 / git-worktree 14 / figma-mcp 10 / open-in-editor 5 / plugin-shared 4 / session-notification 2 / ui-plus 1 |
| `halves` | 面归属三档 | `PKG-1` | 0 | **0** | 越界目录不叠加归属判定 |
| `barrel` | 三层放行 | `NAME-5` | 0 | 段不存在 | 现存 barrel 只有 `src/index.ts` 与 `src/client/index.ts` |
| `faces` | `client/` 二级目录 | `PKG-3` | 0 | **0** | 现存 9 个二级目录 ⊆ 落点表 |
| `faces` | `client/` 根文件 | `PKG-3` | 72 | **72** | `css-modules.d.ts` 9 / `locales.ts` 9 / `slot-contract.ts` 8 / 其余一次性文件 46 |
| `faces` | 面 barrel 互引 | `NAME-5` | 0 | 0 | 四面目录未建 |
| `faces` | 一动作一文件 | `PKG-7` | 0 | 0 | 三面目录未建 |
| `faces` | 门面白名单 | `NAME-5` | 4 | **4** | figma-mcp `CONFIG_DEFAULTS` / git-worktree `buildWorktreeInstruction` |
| `styles` | 非 `.module.css` | `I18N-4` | 0 | **0** | 现存 21 个 `.module.css` |
| `styles` | `styles/` 目录 | `I18N-4` | 0 | **0** | `ui-plus/src/client/styles.ts` 是文件 |
| `styles` | 运行期注入 | `I18N-4` | 5 | **5** | `git-worktree/src/client/fork-entry-menu.ts:116`、`legacy/hero-arming-injection.ts:116`、`legacy/workspace-menu-adapter.ts:103`、`open-in-editor/src/client/components/workspace-menu/dom.ts:113`、`ui-plus/src/client/styles.ts:84` |
| `imports` | 面隔离双向 | `TYPE-6` | 0 | **0** | 实测 `client → host` 的 1 处命中是注释里的路径字样，非导入语句 |
| `tests` | 一级目录镜像 | `TEST-1` | 0 | **0** | 现状 `tests/` 一级目录 = `client` / `host` / `shared` / `stubs` |

- **另测的辅助读数**（用于文件结构规划）：`.module.css` 具名导入 23 处、副作用导入 1 处（`git-worktree/src/client/components/settings/worktree-settings-card.tsx`）；`@module` 标签 232 个，其中含 `/host/` 段 **70** 个、含 `/client/locales` 9 个；`docs/limits/*.md` 的 `src/host` 引用 **6** 处。
- **影响**：预期红面 154 = 72 + 72 + 5 + 5，与上游逐项相等，可作本 feature 的迁移工作量清单。

### 动作面现状与拆分规模

- **背景**：需求 7 要求 32 个动作文件替代聚合文件，需核准确切数量与聚合文件的真实分布。
- **参考来源**：`packages/*/src/host/{tools.ts,tool-registry.ts,tool-map.ts,commands.ts,routes.ts,voice-endpoint.ts,host-events.ts}`。
- **发现**：
  - 工具 11 个：cost-panel `tools.ts` 2（`name:` 属性 ×2）、figma-mcp `tool-registry.ts` 6（`build(...)` ×6，工具名真源在 `tool-map.ts` 的 `FACADE_TOOL_NAMES`）、git-worktree `tools.ts` 3。
  - 命令 3 条：git-worktree `commands.ts` 1 处 `commands.register(`、open-in-editor `commands.ts` 2 处。
  - 路由 17 条：git-worktree `routes.ts` 7（注释自述「七条 exact」）、figma-mcp `routes.ts` 2、cost-panel `routes.ts` 2、session-notification 2（`host-events.ts` 的 `KIND_ENDPOINT_PATH` + `voice-endpoint.ts` 的 `VOICE_ENDPOINT_PATH`）、open-in-editor `routes.ts` 1。
  - 承载这 32 个动作的聚合文件是 **14 个**：工具 4（三个 `tools.ts` / `tool-registry.ts` + figma-mcp 的 `tool-map.ts`）、命令 2、路由 8（6 个 `routes.ts` + `voice-endpoint.ts` + `host-events.ts`）。
- **影响**：`session-notification` 的 `host-events.ts` 是一文件两职（事件订阅 + 一条路由），拆分时必须把路由与订阅分到 `routes/` 与 `behaviors/`，不能整体搬迁。

### `src/host/**` 的完整清单与落点规模

- **背景**：需求 2 要求 `host/` 零残留，需逐包确认全部文件与总量。
- **参考来源**：`find packages/*/src/host -type f`。
- **发现**：`src/host/**` 共 72 个文件，分布如上表；其中 cost-panel 的 `host/` 带 `balance/`、`usage/` 两个二级目录，git-worktree 带 `core/`，open-in-editor 带 `core/`，其余为平铺文件。最大单文件 `git-worktree/src/host/manager.ts` 1477 行，figma-mcp `tool-registry.ts` 702 行。
- **影响**：`host/` 的二级目录（`balance/`、`usage/`、`core/`）随文件整体下沉到 `behaviors/` 之下，保持相对结构，避免把 500 行级文件压平到 `behaviors/` 单层。

### 三处「条款有判定方式、脚本无实现」的落差

- **背景**：承诺「九项全绿」必须能证明每一项完工，因此要先分清哪些有门禁、哪些只靠人眼。
- **参考来源**：`scripts/check-repo.mjs` 的 `checkConfig` / `checkDocs` / `checkLimits`；`docs/standards/1-host-配置与设置.md` 的 `R-1-HS-CFG-1`；`docs/standards/1-common-注释与文档.md` 的 `R-1-CM-DOC-3`；`docs/limits/*.md`。
- **发现**：
  - `checkConfig` 只判 `tsconfig` 继承根级共享文件、`tsdown.config.ts` 用共享工厂、`vitest.config.ts` 用共享工厂三项；`R-1-HS-CFG-1` 的「schema 落 `src/shared/config.ts`」与「包根原样再导出」**没有判定器**。
  - `@module` 标签在 `scripts/**` 里只作为脚本自身的注释出现，没有任何段校验 `packages/**` 的 `@module` 形态。
  - `docs/limits/*.md` 只被 `limits` 段判三节结构与后果词，不判路径是否指向现存文件。
- **影响**：需求 12 / 14 必须配显式断言（`grep` / `test -f` 级），并入收口验收命令；否则「九项全绿」通过也不代表它们做完了。

### 两处随迁移失效的判定路径（上游遗留点，落在本 feature 内）

- **背景**：用户点名要求在本设计里处置这两项。
- **参考来源**：上游 `design.md` §10 遗留点 2/3、`scripts/check-repo.mjs` 的 `checkLocales`、`docs/standards/2-common-跨包共享与复制.md` 的 `R-2-CM-SHARE-2`。
- **发现**：
  - `checkLocales` 读死路径 `packages/<pkg>/src/client/locales.ts`，`fileExists` 为假即 `continue`，迁移后整段静默跳过（继续假绿）。
  - `SHARE-2` 的两条登记项写死了 `src/client/slot-contract.ts` 与 `src/client/css-modules.d.ts`，各带伴随断言；迁到 `contracts/` 后登记路径失效，而「登记中的每条须持续满足其理由」要求登记与现状一致。
  - `SHARE-2` 是人工核验族（无门禁），因此它的失效不会被任何门禁发现，只能靠批 3.5 的更新保证。
  - `checkSlots` 对 `slot-contract.ts` 的豁免用 `path.endsWith('/slot-contract.ts')`，迁到 `contracts/slot-contract.ts` 后仍然成立，无需改。
- **影响**：两条都必须在对应批次的同一提交内更新，不能留到收口。

### 路径深度与相邻重复段的约束（搬迁前必核）

- **背景**：新增 `i18n/`、`contracts/`、`tools/shared/`、`behaviors/core/` 等层级会把部分文件推到第 7 段，触发 `R-1-CM-NAME-3`。
- **参考来源**：`docs/standards/1-common-命名与目录.md` 的 `R-1-CM-NAME-3` / `R-1-CM-NAME-4`；`scripts/oxlint-plugin-dsh` 的 `max-path-depth` 与 `no-repeated-path-segment`。
- **发现**：路径段数含文件名，上限 6。目标布局的最深落点是 `packages/<pkg>/src/client/<落点表目录>/<文件>` = 6 段，`packages/<pkg>/src/behaviors/<二级目录>/<文件>` = 6 段，`packages/<pkg>/src/tools/shared/<文件>` = 6 段，均在限内；但 `packages/<pkg>/tests/client/<落点表目录>/<文件>` 已是 6 段，其下不得再建子目录。`R-1-CM-NAME-4` 禁止相邻重复段，因此 `src/routes/routes-*.ts`、`src/client/behaviors/behaviors-*.ts` 这类命名不可用。
- **影响**：文件结构规划必须按「最多再深一层」排布，且 `tools/shared/` 只放平铺文件，不再建子目录。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 一次性搬迁 | 十个包一起改，最后一个提交让全部门禁转绿 | 中间态少 | 单次改动面 250+ 文件，`git bisect` 失效，任何一步断链都难定位；与「一个判定子段一个提交」直接冲突 | 否决 |
| 按包搬迁 | 一包一批，每包内部把所有面改完 | 批内自洽 | 判定子段（`NAME-6` / `PKG-3` / `styles`）的归零是**跨包聚合**读数，按包推进时任一子段直到最后一包才归零，无法用「子段归零」作批次判据；且共享库被 10 包依赖，按包切会反复触碰同一批导入点 | 否决 |
| 按判定子段分批 | 每批让一个判定子段归零，批内按包并行 | 批次判据与门禁读数一一对应；迁移期红面单调递减；断链范围限定在单批 | 需要先确认子段之间的先后依赖（样式归零依赖 client 归位） | **选定** |
| 先建目标目录再由工具批量移动 | 写一次性 codemod 脚本完成搬迁 | 机械劳动自动化 | 搬迁是 `git mv` 语义（保留历史），codemod 生成的是「删 + 建」；且导入路径改写量虽大但形态集中，用编辑器级批量替换 + typecheck 兜底更稳 | 否决（历史保留优先） |

## 设计决策

### 决策：批次按「判定子段归零」切，而非按包或按面切

- **选定的做法**：批 0 探测 + 六个归零批（批 1 / 1.5 / 2 / 3 / 4 / 5）+ 一个登记批（批 3.5）+ 收口——批 0 探测/复核接缝与判定段（不加代码）、批 1 共享库 `host/` 两侧（`NAME-6` 共享库分支归零）、批 1.5 共享库 `client/` 根文件归位（`PKG-3` 的共享库 9 条归零）、批 2 Node 侧面（`NAME-6` 一级目录 / `PKG-7` / `PKG-1` 归零）、批 3 client 侧面（九包 `PKG-3` 63 条 / 门面白名单 / 面互引归零）、批 3.5 判定路径与登记项（`locales` 取路径 + `SHARE-2` 登记；**不参与任何读数归零**）、批 4 样式（`styles` 三子项归零）、批 5 tests 镜像收尾与文档路径（无门禁断言 + `TEST-1`/`TEST-8` 不回退）。
- **理由**：本 feature 的验收判据天然是**跨包聚合读数**（72 条 `NAME-6` 分散在 10 包），按包切时任何子段都不会在中途归零，批次就没有可判定的完成标志；按子段切则每批结束都能读出「本批判据 → 0」。
- **取舍**：批 2 同时归零三个子段（`NAME-6` 一级目录 / `PKG-7` / `PKG-1`），因为 `host/` 退役、动作拆分与面归属三者碰的是同一批文件，拆成两批会让 `host/` 文件被搬两次（违反 `git mv` 的一次性语义）。
- **后续事项**：批 2 内部仍按 `config` → `behaviors` → `tools` → `commands` → `routes` 五个提交切分，使 `NAME-6` 只在最后一个提交归零，前面的提交各自对应一个可复核的动作面。

### 决策：`Config` 与共享库 `version.ts` 的落点

- **选定的做法**：九个包的配置面统一落 `src/shared/config.ts`（`session-notification` 现状即合规，直接沿用）；共享库的 4 个 utils 迁入 `src/host/`，`src/version.ts` **留在 `src/` 根**。
- **理由**：`R-1-CM-NAME-6` 的共享库例外逐字写明「`src/host/` + `src/client/` + 根文件 `index.ts` 与 `version.ts`」，把 `version.ts` 留在根与条款一致且免去一族 `@module` 改写；`Config` 落 `shared/` 是 `R-1-HS-CFG-1` 的强制落点，且十个包中已有一包（`session-notification`）是合规形态，可直接作为样板。
- **取舍**：brief 与 `docs/todo/20261026-规范落地差距.md` §10.2 都写「`src/host/`（5 个 utils）」，实测 `src/host/` 只有 4 个文件——第 5 个 util 是版本常量工厂 `src/version.ts`，按条款留在根。本设计取「4 个迁 + 1 个留根」，登记为遗留点供人拍板（备选是把 `version.ts` 也移入 `src/host/`，条款同样允许，因为根文件白名单是上界而非必填）。
- **后续事项**：`Config` 落点无门禁（见调研发现 4），收口断言必须显式覆盖「每包只在 `src/shared/config.ts` 有一处 schema 定义点」与「包根以原样再导出形态暴露 `Config`」。

### 决策：`@module` 的伴随改写与 `locales` 段、`SHARE-2` 登记的批 3.5 修正

- **选定的做法**：`@module` 标签随每次 `git mv` 同批改写（`<包名>/<面>/<模块>`）；在批 3.5（独立批：只改取文件路径的常量与条款登记项，不改任何判据逻辑）：`checkLocales` 的取文件路径改为 `i18n/index.ts` 并同时保留旧路径探测；`R-2-CM-SHARE-2` 的两条登记路径与伴随断言改为 `src/client/contracts/...`。
- **理由**：这三项都是「迁移让判定面或登记面静默失效」的同类病灶，必须在让它们失效的那一次提交里改掉，否则中间态是假绿——正是本阶段两份 spec 要消灭的形态。
- **取舍**：`SHARE-2` 属条款正文（登记项），改它构成规范变更；本设计只改登记路径与伴随断言的路径字样，不碰「为什么不能进共享包」与「移除条件」两栏，并在遗留点里点名需作者确认。
- **后续事项**：`checkLocales` 改路径后必须用一次负例（把 `NS` 改成与 patch 条目 id 不同的值）确认该段仍在判，而不是只确认它不报错。

### 决策：门面五处越界导出的落点

- **选定的做法**：`CONFIG_DEFAULTS`（figma-mcp）随 `Config` 留在 `src/shared/config.ts`，包入口不再导出；`SETTINGS_NS` 落 `src/shared/`（两侧共用常量）；`buildWorktreeInstruction` 落 `src/behaviors/`（纯文本工厂）。
- **理由**：四处落点都由条款的落点表直接推出，不需要新增目录；四者的消费者全在本包内（含本包用例），移出不改任何外部导入面。
- **后续事项**：四处移出后，本包用例里对包入口的导入必须改为新落点（`tests/host/index.spec.ts` 四处），属同批改动。

### 决策：client 根文件的落点判定规则

- **选定的做法**：按「与哪个槽位/落点绑定」定落点，规则四条：① 组件文件与其同名 `.module.css` 一起平铺到该组件注册所在的落点表目录（设置卡 → `settings/`、会话面板与挂载 → `panels/`、角标 → `badge/`、思考块 → `assistant/`、自建菜单与条目 → `menu/`、工作区菜单挂载 → `workspace-menu/`、用量视图 → `usage/`）；② 跨特性共用控件 → `components/`；③ 非渲染逻辑（引擎 / store / api / 音频 / 轮询 / 缓存 / DOM 适配）→ `client/behaviors/`；④ 纯文案键表 → `i18n/`。
- **理由**：`R-2-CM-PKG-3` 的落点表把语义写得足够细，四条规则能把九包 63 个 `client/` 根文件一次性分配完而不需要新增目录（共享库 9 个由同一套规则落到 `components/` `settings/` `behaviors/` `contracts/`，合计 72）；规则 ③ 直接对上落点表 `behaviors/` 的「引擎、store、订阅、轮询与音频等非渲染逻辑」。
- **取舍**：`client/` 根散落的 4 个 `.module.css` 跟随组件走（`worktree-panel.module.css` / `worktree-manager-modal.module.css` / `notifications-section.module.css` / `overlay.module.css`），不留在根——`PKG-3` 要求根下只有 `index.ts`，且 `I18N-4` 要求样式与组件同名同目录。
- **后续事项**：`overlay.tsx` 落 `components/` 还是 `panels/` 取决于它是否被两个以上特性引用；判定以「是否通过 `shell.overlay` 槽位由平台渲染、本包内无第二处引用」为准，本设计取 `components/`。

### 决策：样式归零的四条改造路径

- **选定的做法**：① 23 处已是具名 `.module.css` 导入，不动；② 2 处副作用导入改具名导入并改用类名映射；③ 5 处运行期 `createElement('style')` + `textContent` 改写为静态 `.module.css`（其中 `git-worktree` 的 `fallbackCellCss` 是纯静态文本、`ui-plus` 的前缀与 dense 都是包常量，可直接落静态选择器）；④ `cost-panel/src/client/components/panels/styles.ts` 的 399 行静态内联样式对象改写为 `.module.css` 类名，组件改用类名引用。
- **理由**：`R-1-CL-I18N-4` 的「判定方式」把允许形态收敛为「`.module.css` + 同名同目录 + 运行期不注入」，四条路径正好把现状四种形态覆盖完，且 `styles` 段只判其中三类（不判静态行内样式对象，那属 `I18N-5` 的 lint 规则）。
- **取舍**：静态内联样式对象（`styles.ts`）虽然**不在** `styles` 段的判定面内（上游裁决点 4），仍在本批改造——因为 brief 与 `docs/todo` §10.2 都把它列为 CSS 归零项，且它与「样式只剩 `.module.css` 一种机制」的目标直接冲突。这条要求靠本 feature 的显式断言取证（`styles` 段判不到它）。
- **后续事项**：改动运行期注入的包，其断言样式注入的用例要同批改写（`ui-plus` 的 `smoke.spec.ts` 引 `STYLE_TAG_ID`、`git-worktree` 的 `select-css.spec.ts` 读 `.module.css` 文本），并把「一次全量测试」的成本计入批 4。

## 风险与缓解

- **风险 1：批 2 单批改动面过大（9 包 × 72 文件 + 32 个动作拆分）**。缓解：批内按 `config` → `behaviors` → `tools` → `commands` → `routes` 五个提交切，每个提交后跑 `pnpm -r typecheck`；`git mv` 保证 `git log --follow` 可追溯。
- **风险 2：`check:repo` 在新判据下于批 2 中途冲高（`host/` 文件先搬但动作未拆完时 `PKG-7` 会新报）**。缓解：动作拆分与搬迁在同一个提交内完成，`PKG-7` 不出现中间红；迁移期允许已有子段保持红，但不允许把一个已归零的子段重新变红。
- **风险 3：`tests/` 镜像漏搬导致 `pnpm -r typecheck` 断链**。缓解：`tsconfig` 同时 `include` `src` 与 `tests`，每批结束的 `typecheck` 就是断链判据；批内先改 `src` 再改 `tests` 再跑 typecheck，不留跨批残留。
- **风险 4：路径深度越限（新目录把文件推到第 7 段）**。缓解：所有落点按「最多再深一层」排布，`tools/shared/` 只放平铺文件；`pnpm lint` 的 `max-path-depth` 是现成判据，批内即可发现。
- **风险 5：`SHARE-2` 登记路径改动被当成「顺手改条款」**。缓解：只改登记路径与伴随断言的路径字样，不改两栏理由；在遗留点里点名需作者确认，不把 approval 置真来掩盖。
- **风险 6：`checkLocales` 改路径后新旧两条路径都探测，导致一处留双口径**。缓解：改路径的同一提交内加一条负例（写入与 patch 条目 id 不一致的 `NS`）确认该段仍在判；确认后删旧路径分支。
- **风险 7：上游 `spec-gate-faces` 若在本 feature 执行期间落地，会与本 feature 的批 0 冲突**。缓解：批 0 只做「接缝是否已存在」探测与等价性复核，缺失即停工上报——实现者是上游任务 1.3，本 feature 不写 `vitest.base.ts`；两处判定路径（`locales` / `SHARE-2`）同样先探测再改，并按批 3.5 独立推进。

## 参考资料

- `.kiro/specs/20261101-spec-gate-faces/{design,requirements,tasks,research}.md` — 本 feature 的全部验收判据与预期读数来源
- `.kiro/steering/roadmap.md` §`Specs (dependency order)` 与「阶段 2：六面布局」— 依赖真源与跨 spec 接缝
- `docs/standards/1-common-命名与目录.md` — `R-1-CM-NAME-3` / `NAME-4` / `NAME-5` / `NAME-6`
- `docs/standards/2-common-插件包骨架.md` — `R-2-CM-PKG-1` / `PKG-3` / `PKG-5` / `PKG-7`
- `docs/standards/1-host-配置与设置.md` — `R-1-HS-CFG-1`
- `docs/standards/1-common-类型与依赖.md` — `R-1-CM-TYPE-6`
- `docs/standards/1-client-locales与样式.md` — `R-1-CL-I18N-1` / `I18N-4`
- `docs/standards/1-common-注释与文档.md` — `R-1-CM-DOC-3`
- `docs/standards/1-common-测试形态.md` — `R-1-CM-TEST-1` / `TEST-7` / `TEST-8`
- `docs/standards/2-common-跨包共享与复制.md` — `R-2-CM-SHARE-2` / `SHARE-3`
- `docs/todo/20261026-规范落地差距.md` §10 — 迁移四张清单（脚本待改 / 代码待迁移 / 文档路径 / `Config` 落点）
- `scripts/check-repo.mjs` / `scripts/lib/{repo,gates,vitest.base}.mjs|ts` / `tsconfig.base.json` — 现状判据与编译面
