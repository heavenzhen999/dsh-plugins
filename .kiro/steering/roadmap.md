# Roadmap

## Overview

本仓刚落地三层规范体系（`docs/standards/` 19 份主题、117 条条款）与门禁（`pnpm check:all` 8 步）。存量代码与新标准之间存在可度量的差距，本阶段的目标是把这些差距清零，让门禁从「新代码的护栏」变成「全仓绿的基线」。

差距全部来自实测读数，不来自推断：

- `pnpm lint` 599 处：`no-plan-coordinate` 279、`no-as-never` 179、`no-any` 101、未使用变量 16、`no-console` 8、`no-default-export` 8、`no-change-history` 6、`eqeqeq` 2。
- `pnpm check:repo` 91 处，分段读数：`config` 30（`RT-3` 11 / `RT-4` 9 / `RT-5` 10）、`imports` 40（`TYPE-4` 37 / `TYPE-6` 3）、`tests` 11（`TEST-8`）、`halves` 4（`NAME-5` 2 / `RT-14` 2）、`deps` 1（`DEP-2`）、`locales` 2（`I18N-1`）、`slots` 3（`SLOT-1`），七段合计即 91。
- `pnpm fmt:check` 418 个不一致 / 567 个检查——「不一致文件数」与「受检文件数」是两个数，分开写、分开引。

## Approach Decision

- **Chosen**：混合分解——一个全局基础 spec（配置单一真源 + 全仓格式化）先行，其余按「判定面」切成 4 个主题 spec，串行推进。
- **Why**：配置类改动（`tsconfig` / `tsdown` / `vitest` 工厂）与格式化是**全局一次性**动作，按包切无处安放、按族切又会与后续 spec 反复冲突；而注释、类型、结构与共享面四类债互相改同一批文件，必须串行，否则并行子代理会撞文件。混合方案让基础动作只做一次，主题动作各管一类形态，单个 spec 的验收就是「该族门禁归零」，可度量。
- **Rejected alternatives**：
  - **按判定族切（A）**：同一包的代码被 6 个 spec 反复触碰，每个 spec 都要重跑全包测试。
  - **按包切（B）**：10 个 spec，且 `tsconfig` 工厂与格式化这类全局项无法归入任何单包。

## Scope

- **In**：把当前 8 类存量债清零（配置重复、格式化差异、导入形态、注释计划坐标与变更史、类型逃逸、目录结构、文案命名空间与槽名常量、测试归属），并使 `pnpm check:all` 全绿。**唯一登记例外**：`dsh-figma-mcp/tests/skill-bundle.spec.ts` 导入 `.mjs` 构建脚本的那一处 `R-CODE-10`——`R-REPO-4` 要求 `scripts/**` 保持 `.mjs`，与 `TYPE-4` 的「相对导入带 `.ts`/`.tsx`」在该处不可同时满足，属条款边界冲突，由 `20261026-spec-standard-types` 登记（需求 8.4）；`slots` 3 与 `locales` 2 由 `20261026-spec-standard-shared-surface` 清零、`TYPE-6` 3 同批归零，故 `check:repo` 的全量终态是 **1 处**（只剩该例外）；`check:all` 的「全绿」因此要等条款侧结论，本阶段的验收口径是「除该例外外全段归零」。
- **Out**：
  - 不新增条款、不改判据。发现条款本身不合适时，走 `docs/规范维护.md` §2 的流程，不夹带在执行期改。
  - 不做功能变更、不动业务语义、不改上游平台包版本。
  - 不补「待落地」的门禁段（`ROUTE` / `CFG` / `VIEW` / `DEGRADE` / `SURFACE` 等），那是另一批工作；本阶段只用已落地的判定器验收。

## Constraints

- **提交切分**：格式化（418 个不一致文件 / 567 个受检文件）单独一次提交，不与语义改动混在一起；其余每个 spec 内按「一个判定族一个提交」推进。
- **PR 一律 merge commit**，不 squash / rebase（`AGENTS.md`）。
- **测试成本**：`pnpm -C packages/<pkg> test -- <name>` 的过滤不生效，恒跑全包；需要收尾跑全量 `pnpm test` 的 spec，其成本要计入时间预算。
- **全量 `pnpm test` 的豁免（本阶段登记，不留两说）**：`20261026-spec-standard-comments`、`20261026-spec-standard-types`、`20261026-spec-standard-shared-surface` 三份**不在收尾跑全量 `pnpm test`**，理由是它们的改动面按设计被限定在「注释文本 / 类型写法与日志出口 / 常量取值与引用形态」，运行期行为不在其裁决范围内，全量跑只是同一批断言的重放。三份的替代门禁是：**逐包** `pnpm -C packages/<pkg> typecheck` 与 `pnpm -C packages/<pkg> test`（十个包全覆盖，等价于全量跑的包级并集），加各自的门禁读数。上游 `20261026-spec-standard-config-base` 与 `20261026-spec-standard-structure` 仍按需求跑全量（前者验产物与测试等价、后者验路径搬移不断链），不在此豁免内。
- **门禁时序**：`.githooks` 已落库但 `core.hooksPath` 要等下一次 `pnpm install` 的 `prepare` 才装载。存量未清完前如遇 `pre-commit` 拦截，用 `--no-verify` 并在提交说明里写明原因（`docs/规范维护.md` §6.4）。
- **验收命令形态**：输出 ≤40 行、必须带退出码；门禁类全文落盘只回退出码与尾部。

## Boundary Strategy

- **Why this split**：切分依据是「判定器归属」而不是「目录归属」——每个 spec 对应一组互不重叠的门禁段/规则，验收不依赖人读。基础 spec 先把全局形态固定下来（配置单一真源 + 格式化基线），后续四个 spec 的文件改动都建立在已格式化的基线上，diff 可读。
- **Shared seams to watch**：
  - `20261026-spec-standard-structure` 会移动文件路径，与后续所有 spec 的文件定位冲突 → 必须排在注释/类型之前。
  - `20261026-spec-standard-comments` 与 `20261026-spec-standard-types` 改同一批 `src/**` → 串行，不并行。
  - `20261026-spec-standard-shared-surface` 改 `dsh-plugin-shared` 的导出面 → 任何时点执行都会波及全部包，放在最后。

## Specs (dependency order)

- [x] 20261026-spec-standard-config-base -- 配置单一真源（根 `tsconfig.base.json` + tsdown/vitest 共享工厂）与全仓格式化基线。Dependencies: none
- [x] 20261026-spec-standard-structure -- 目录结构收敛（深层 barrel、`src/` 根多余文件、`open-in-editor` 补 `version.ts`、测试归属下沉，含 `tests` 段 `TEST-8` 11 → 0）。Dependencies: 20261026-spec-standard-config-base
- [x] 20261026-spec-standard-comments -- 注释治理（计划期坐标 279 处、变更史 6 处、缺失的模块头 JSDoc）。Dependencies: 20261026-spec-standard-structure
- [x] 20261026-spec-standard-types -- 类型逃逸收敛（`as never` 179、`any` 101、默认导出 8、未使用变量 16、`console` 8、`eqeqeq` 2、相对导入扩展名 `TYPE-4` 37）。Dependencies: 20261026-spec-standard-comments
- [x] 20261026-spec-standard-shared-surface -- 跨包共享面与文案（shared 槽名常量表、`NS` 统一、三处 client→host 越界即 `imports` 段的 `TYPE-6`）。Dependencies: 20261026-spec-standard-types
- [x] 20261101-spec-gate-faces -- 判定器追上六面布局（`halves` 重写、新增 `faces` 与 `styles` 段、`vitest` 基座追加入口、共享库 `src/host/` 分支），每子项以负例验收并回填条款「实测依据」。Dependencies: none
- [x] 20261101-spec-src-faces -- 10 包 `src/` 迁移（`host/` 退役、32 个动作文件拆分、`i18n/` 与 `contracts/` 落点、client 根归位、CSS 归零、config 落 `shared/`、共享库改 `src/host/`），以 `check:all` 九项全绿收口。Dependencies: 20261101-spec-gate-faces
- [x] 20261113-cost-panel-usage-channels -- dsh-cost-panel 新增 Command Code 与 Open Design 两条 percent 额度通道（含 AMR 本地凭据来源、月窗省略、私有端点限制登记）。Dependencies: none
- [x] 20261113-open-in-editor-decouple -- dsh-open-in-editor 与官方 open-in-app 完全解耦（自持名册/图标/启动）、工作区菜单勾选组收敛为单 Switch、移除自定义命令区块、修图标兜底与默认态、文案改「复制目录」。Dependencies: none
- [x] 20261113-git-worktree-remove-all -- dsh-git-worktree 管理弹窗「一键删除全部」（host 新增 remove-all 端点，逐条汇总，跳过当前会话）。Dependencies: none
- [x] 20261113-ui-plus-session-info -- dsh-ui-plus 会话头模型徽章与 session id 徽章，两个独立开关默认开。Dependencies: none
- [x] 20261113-prompt-hub -- 新建 dsh-prompt-hub：输入框同宽词库浮层、标签/搜索/插入/覆盖/选中剪藏、AI 润色与三个配置项；JSON 存储，不迁移旧 SQLite。Dependencies: none
- [x] 20261114-cost-panel-config-providers -- dsh-cost-panel 引入 Config Provider 多实例（新增弹窗、实例卡、损坏态、Sidebar 两列卡片与详情弹窗），Design 阶段原型落 Figma。Dependencies: none
- [x] 20261114-cost-panel-quota-router -- dsh-cost-panel 删 opencode_go_quota，改为优先级路由列表（Config Provider + Model + 思考等级、闲时/忙时、两档限制模式）与新 Tool。Dependencies: 20261114-cost-panel-config-providers

## 阶段 2：六面布局（2026-11-01 起）

阶段 1 的五个 spec 按「三半区（`client` / `host` / `shared`）」的稳态把存量债清零。此后布局改为五个交付面（`client/` / `tools/` / `commands/` / `routes/` / `behaviors/`）加共用目录 `shared/`，`host/` 退役，条款已于 commit `1c166db` 全量收口（含「半区」术语统一为「面」、`TYPE-6` 与 `TEST-1/7/8` 改写、共享库改 `src/host/` + `src/client/`）。

阶段 2 只做「让代码与判定器追上条款」，不新增条款。

- **Chosen**：两份 spec 串行——判定器先行，再用判定器驱动全仓迁移。
- **Why**：两件事的验收判据是同一个（`check:repo` 的 `faces` / `styles` 段零命中）。若把迁移写进 requirements 用 EARS 描述「`src/host/x.ts` 应当迁到 `src/behaviors/x.ts`」，等于把同一事实写两遍，且没有任何判定力——真正的判定力在脚本里。拆两份的依据是**风险形态不同**：判定器阶段串行、每步需人裁决判据粒度，判错则后续 40 余处迁移建在错判据上；迁移阶段是机械执行，判定器绿即完成，适合按包并行。
- **Rejected alternatives**：
  - **合并为一份 spec**：`kiro-spec-batch` 无法按波次隔离「判据裁决」与「机械执行」两种风险。
  - **按面拆四份**（Node 侧 / client 侧 / 共享库 / config 各一份）：四份 requirements 会各自重复声明「`check:repo` 应当零命中」，四份 design 各自重复描述 barrel 三层，维护成本远超收益。

- **Scope In**：判定器六个段的落地与回填、10 包的 `src/` 迁移、`tests/` 镜像同步、`@module` 标签改写、`docs/limits/*.md` 6 处现状路径同步。
- **Out**：不改条款正文；不补 `ROUTE` / `CFG` / `VIEW` / `DEGRADE` / `SURFACE` 等其余待落地段；不做业务语义与运行期行为变更。
- **Boundary Strategy**：切分依据是「判据可跑」而非「目录归属」——`20261101-spec-gate-faces` 的每个子项都能用负例单独验收，`20261101-spec-src-faces` 的每批都以某个子段归零为完成标志。
- **Shared seams to watch**：`20261101-spec-gate-faces` 改 `scripts/lib/vitest.base.ts`，`20261101-spec-src-faces` 的 CSS 归零依赖该改动先落地（否则 `.module.css` 在 jsdom 用例里跑不起来）；`20261101-spec-src-faces` 内 Node 侧搬迁与 config 落点迁移会碰同一批 `host/` 文件，必须同批而非分两批。
- **Constraints**：迁移期 `check:repo` 必然红（代码在 `src/host/` 下），属预期中间态；提交按「一个判定子段一个提交」切分；每批结束 `pnpm -r typecheck` 全绿为断链判据；搬移一律 `git mv`。

## 阶段 3：额度通道与插件功能补全（2026-11-13 起）

阶段 1/2 把存量债与六面布局收口。本节清单里的 `[x]` 表示**规格生成完成**（requirements / design / tasks 三阶段已批准），实现状态以各 spec 的 `spec.json` 的 `phase` 为准。阶段 3 转向功能面：一份已经完成真机验证的额度通道调研，加四份来自日常使用反馈的插件功能补全。五份互不依赖，可并行。

- **Chosen**：五份独立 spec 并行推进，一份一个包。
- **Why**：五件事的落点分别在 `dsh-cost-panel` / `dsh-open-in-editor` / `dsh-git-worktree` / `dsh-ui-plus` / 新建的 `dsh-prompt-hub`，互不共享源码文件；合并成一份会让一个包的门禁红连带拖住另外三个包。cost-panel 两家 provider 走同一条 `AdapterContext + getJson` 通路，合成一份，凭据来源差异在 adapter 层各自落地。
- **Rejected alternatives**：
  - **按 provider 拆 cost-panel**：两家共用 registry、凭据解析与类型面，拆两份要重复声明同一批共享文件，且要改同一份 `tests/behaviors/balance/balance.spec.ts`。
  - **把 open-in-editor 拆成「解耦」与「设置面重排」两份**：图标、名册、默认态与设置面是同一批常量与同一组渲染链，拆开会让第二份重复第一份的文件面。
- **Scope In**：cost-panel 两条 percent 通道（Command Code / Open Design）与 AMR 本地凭据来源；open-in-editor 与官方 `open-in-app` 完全解耦（自持名册、图标资源、启动实现）、工作区菜单勾选组收敛为单 Switch、移除自定义命令区块、图标兜底与默认态修正、文案改「复制目录」；git-worktree 管理弹窗「一键删除全部」（host 新增 `remove-all` 端点）；ui-plus 会话头模型徽章与 session id 徽章（两个独立开关，默认开）；新建 `dsh-prompt-hub`，输入框同宽的词库浮层 + AI 润色 + 三个配置项（JSON 存储，不迁移上游 SQLite 旧数据）。
- **Out**：不改条款正文；不新增第三方依赖（两家通道沿用原生 `fetch` 与 `node:fs`）；不做与这五件事无关的插件重构。
- **Boundary Strategy**：一份 spec 一个包，文件面互斥，可并行派发；唯一允许改 `@deepseek-ai/dsh-plugin-shared` 的是 prompt-hub（在 `slot-names.ts` 新增两个槽名常量），其余四份不改共享包。
- **Shared seams to watch**：
  - open-in-editor 新增图标资源目录后要先跑一次 `pnpm check:repo`，确认 `faces` / `types` 段接受新目录，再铺开写。
  - git-worktree 的 `remove-all` 端点会改 `tests/routes/index.spec.ts` 里钉死的端点数，单独提交，不与 ui-plus 同批。
  - 根 `README.md` 的包表会被 prompt-hub（插入新包行）与 open-in-editor、ui-plus（改各自那一行描述）同时触及：三份一律用包名锚点定位、不写行号；prompt-hub 的插行单独一次提交，早于另两份的 README 改动。
  - `packages/dsh-git-worktree/src/client/components/menu/open-in-editor-entries.ts` 镜像 open-in-editor 的 `run` 路由与自定义命令归一：open-in-editor 删掉该路由后此文件悬空，由 open-in-editor 本批承接清理（含其钉值测试），git-worktree 的 remove-all 不认领。
- **Constraints**：spec 目录名 `<YYYYMMDD>-<feature-name>`；版本 lockstep 以仓内实测点位为准：其余四份五处，open-in-editor 为 6 文件 8 值（`package.json` / `src/version.ts` / `tests/version.spec.ts` / 包 `README.md` 两处 / `docs/limits/open-in-editor.md` / `tests/client/components/settings/settings-card.spec.tsx` 两行断言）；根 `README.md` 只有包表描述、不入 lockstep；prompt-hub 新建包会改 `pnpm-lock.yaml`，属预期变更点，不与其它四份的提交混批；验收命令输出 ≤40 行 + 退出码；worktree 内首次开工先 `pnpm install --frozen-lockfile`；PR 一律 merge commit。

## 阶段 4：成本面板 Config Provider 多实例与额度路由（2026-11-14 起）

阶段 3 补齐取数通道；阶段 4 改的是形态与消费：把「一个 provider 一张固定卡」换成「可增删的 Config Provider 实例」，再把这些实例的额度结论做成按优先级选模型的入口。清单里的 `[ ]` 表示尚未生成规格。

- **Chosen**：拆两份 spec 串行——`20261114-cost-panel-config-providers` 先定 Config Provider 实例契约与三块界面（实例设置卡、新增弹窗、Sidebar 显示面），并在 Design 阶段把原型落进 Figma；`20261114-cost-panel-quota-router` 再在同一契约上做优先级列表与工具替换。
- **Why**：两份共享 `ConfigProvider` 数据模型与凭据解析装配，但风险形态不同：前者是配置迁移与界面定形，后者是判定逻辑与破坏性工具下线。合成一份时 Design 阶段要同时敲定三块界面与一套判定语义，任务数超过 20，评审无法按面收敛。
- **Rejected alternatives**：
  - **合成一份**：`ConfigProvider` 契约只需写一次，但界面原型与路由判定属两个审类，合并后同一道 Design 评审门同时承载形态裁决与口径裁决。
  - **按 provider 拆**：Config Provider 是跨 provider 的通用实例，按 provider 拆会重复声明同一套 schema 与设置卡。
- **Scope In**：Config Provider 多实例（新增/删除/损坏/修复）、设置卡新增弹窗、Sidebar 两列小卡片与详情弹窗、优先级列表（Config Provider + Model + 思考等级，含闲时/忙时/兼用）、两档限制模式、替换 `opencode_go_quota` 的新 Tool、Figma `02 · 插件 cost-panel` 页联动落稿。
- **Out**：不改 `20261113-cost-panel-usage-channels` 的 adapter 取数与错误分级；不做自动切换模型；不做历史曲线与告警。
- **Boundary Strategy**：第一份交付「实例契约 + 三块界面的原型与落码」，第二份交付「判定纯函数 + 新 Tool + 旧工具下线」。第二份开工时第一份的 schema 已定，不反向改契约。
- **Shared seams to watch**：
  - `src/shared/config.ts` 的值面与 `src/behaviors/config.ts` 的 schema 由第一份独占；第二份只读加字段，不改旧字段语义。
  - `src/client/components/settings/provider-panel.tsx` 与 `src/client/components/panels/*` 由第一份独占；第二份的优先级列表落在第一份预留的区内，不另起卡片。
  - `opencode_go_quota` 的阈值三行在 `tests/client/components/settings/settings.spec.tsx` 已钉死仅 opencode-go，第二份删除时一并改钉值，不与第一份同批。
  - Figma `02.1` 由第一份先画实例卡与新增弹窗，第二份只补优先级列表区，避免两轮全板重排。
- **Constraints**：spec 目录名 `<YYYYMMDD>-<feature-name>`；两份同属 `dsh-cost-panel`，版本 lockstep 五处（`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 README、`docs/limits/cost-panel.md`），跨两份同包发版用单分支单 PR；原型硬约束（Design 阶段原型定稿并落 Figma）见两份 brief 的 Constraints；验收命令输出 ≤40 行 + 退出码；PR 一律 merge commit。

## 阶段 5：跨平台定位同构（2026-11-21 起）

阶段 3 / 4 的 spec 已收口或推进中。本节起因一次真机抽验暴露的缺陷（`vscode` 行点开必败：名册把包内可执行写成 `Contents/MacOS/Electron`，真实名 `Code`）而起：名册只覆盖「macOS 应用 bundle 存在」与「命令名候选」，Windows / Linux 的定位方式与官方 `open-in-app` 从未同构。

- **Chosen**：一份 spec `20261121-open-in-app-cross-platform`，只拥有「名册分平台定位器模型 + 定位 / 解析层 + 图标三源」，不拥有菜单 / 设置卡 / 服务面。
- **Why**：`20261113-open-in-editor-decouple` 已按「解耦」收口（v0.11.0）；定位能力扩张是同一包的架构级改造（名册结构、新解析层、图标三源），塞进已收口的 spec 会让其 design 与收尾证据反复失效。改动集中在同一批文件与测试，拆多份只会重复声明共享文件，也破了「一份 spec 一个包、文件面互斥」的并行前提。
- **Rejected alternatives**：① 塞进 `20261113`（收尾证据已失效两轮，再动一次等于重开）；② 拆成「定位器地基 / Windows / Linux + 图标」三份（同一批 `editor-catalog.ts`、同一组测试，无法并行且重复声明）。
- **Scope In**：定位器模型与解析层、macOS 应用根扩到 `~/Applications`、Windows App Paths + 安装记录 + 目录扫描 + exe 候选、Linux `.desktop` 解析 + CLI 兜底、图标三源（含 Windows / Linux 提取）、**同组去重**（编辑器组与命令行组各只留名册最靠前一行；推翻 `20261113` 需求 4.5 的位置替代与需求 1.8/1.9 的「具体终端各自成行」）、limits 缺口条目改写与新增、README 与版本 lockstep。详见该 spec 的 `brief.md`。
- **Out**：35 项之外新增识别、编辑器管理界面、图标自定义、重写菜单 / 设置 / 服务面、扩张 9 码错误集合。
- **Constraints**：无新增第三方依赖（子进程 + 文件 IO）；Windows / Linux 本机不可真机验证——验收取「单测夹具 + `docs/limits` 登记未真实机验证」，macOS 走真机抽验；`check:all` 九段全绿；路径段数 ≤6。
- **Shared seams to watch**：推翻 `20261113` 需求 4.5 与需求 1.8/1.9 须在 design 的 Overrides 里显式声明，不留双口径；`docs/limits/open-in-editor.md` 里「`vscode` / `vscodeinsiders` 行点开必败」条目由本 spec 收口删除。

### Specs (dependency order)

- [x] 20261121-open-in-app-cross-platform -- 名册分平台定位器、定位 / 解析层、图标三源，修 `vscode` 启动缺陷。Dependencies: 20261113-open-in-editor-decouple（已收口）

## 阶段 6：成本面板「通道即成员」（2026-11-23 起）

阶段 4 把成本面板做成「可增删的 Config Provider 实例」，但实例只能挂在固定五家成员上：通道名不在 `HARNESS_TO_PANEL` 里就被判「本面板不支持读数」，连候选都不让进。用户自建的 `opencode-go-2`（自己的 key、自己的 baseURL）因此永远读不出数，理由还是误报的。本节把成员从常量改为发现结果，读法从「按通道名取 adapter」改为「按端点协议适配」。

- **Chosen**：一份 spec `20261123-cost-panel-channel-members`。成员 = DSH 发现的每个通道（账号类除外，`deepseek-account` 是唯一被排除的条目）；读数按端点协议（host / 路径前缀 + 相对路径 + 解析器 + 认证头）绑定，通道的 baseURL 落在某协议下就用它读，不看通道名；无协议通道仍可建卡、读数区标「该通道无可用读法」。design 的 Overrides 显式推翻 `20261114-cost-panel-config-providers` 需求 1.3 / 1.4 / 4.6 与 `PANEL_PROVIDERS` 固定五家的顺序承诺，不留双口径。
- **Why**：用户明确否掉了逐通道登记与名字归族两条路；其余两条替代（不改、塞进旧 spec）都会让已批准契约与收尾证据反复失效。端点协议是这张表里唯一还站得住的抽象——`opencode-go-2` 与 `opencode-go` 的 baseURL 同属 `*/go/v1`，协议命中即自动适配，且端点与凭据各取通道自己的，不会把两条通道的用量搅成一格。
- **Rejected alternatives**：① 在别名表逐通道补行——每加一个通道改一次代码，用户已否；② 名字规则归族（去 `-数字` 后缀）——用户已否，且它让一个成员只有一把 key、一个 baseURL；③ 塞进 `20261114-cost-panel-config-providers`——三阶段均已批准且已实现，改核心前提等于重开。
- **Scope In**：通道发现与账号类排除、成员/类型面动态化、端点协议表与通道绑定、候选与三档原因口径、实例 `sourceProviderId` 与损坏态判据、弹窗与实例卡展示、无读法态、i18n 双语、limits 与版本 lockstep。
- **Out**：不做名字规则 / 族表 / 前缀归一；不做逐通道登记；不改五家读法的字段映射；不做模型自动切换、历史曲线、告警。
- **Boundary Strategy**：一份 spec 内按六个边界候选推进（发现与排除 / 成员与类型面 / 端点协议与绑定 / 候选与原因 / 实例与损坏态 / 界面与文案）。不拆多份：文件面高度重叠（`shared/types.ts`、`routes/state.ts`、`behaviors/registry.ts`、client 设置卡），拆开无法并行且要重复声明同一批共享文件。
- **Shared seams to watch**：
  - `ConfigProviderInstance.sourceProviderId` 的类型放宽会波及已 `impl-completed` 的 `20261114-cost-panel-quota-router`：其工具入参校验与 fail-open 理由必须同一口径，不许出现「工具认通道、实例不认」。
  - `PROVIDER_KINDS` / `PROVIDER_WINDOWS` / `PROVIDER_LABELS` 从「键集恒等于五家」改为「已知查表 + 未知默认」，host 与 client 两侧都引用这三张表，改一处必须同时收口。
  - 无读法态与「凭据不可解析」「读取失败」三者在界面上的区分度：三档原因必须各自可见，不得合并成一个感叹号。
- **Constraints**：无新增第三方依赖；端点协议表属代码常量（不可消除的登记面，登记的是端点形状而非通道名）；`https://opencode.ai/inference/go/v1/usage` 的返回形状**未验证**（未授权 401 说明端点存在），design 阶段第一件事是实测并据此裁决协议是否分叉；账号类判据只留一套；版本 lockstep 五处（`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、`docs/limits/cost-panel.md`）；验收命令输出 ≤40 行 + 退出码；PR 一律 merge commit。详见 `.kiro/specs/20261123-cost-panel-channel-members/brief.md`。

### Specs (dependency order)

- [x] 20261123-cost-panel-channel-members -- 成员改为 DSH 发现通道、读数改按端点协议适配、推翻固定五家成员与三条件候选。Dependencies: 20261114-cost-panel-config-providers（契约基础，不按依赖阻塞）

## 阶段 7：规则面收口（2026-11-29 起）

阶段 1 与阶段 2 都把「补待落地的门禁段」写成 Out：「不补 `ROUTE` / `CFG` / `VIEW` / `DEGRADE` / `SURFACE` 等，那是另一批工作」。本节就是那批工作：把条款从「写下来的规则」推到「跑得起来的判据」，并把 142 条复核状态从全 `未复核` 翻成有实效的回执。

现状（`6ee0085c` 实测）：19 份主题 / 142 条；排除 `08-配置页.md` 与 `09-设计稿.md` 共 35 条后，在范围 107 条 / 17 族——已落地 17、部分落地 76、待落地 14（`ROUTE` 7 / `VIEW` 4 / `DEGRADE` 3）；`判定方式` 首句标记 0 条；`负例复验` 142 段全 `未复核`；`立据核查` 28 段。`SURFACE` 与 `CFG` 两族已随 `20bd7901` 并入被排除的 `08-配置页.md`，不在本节范围。

- **Chosen**：一份 spec `20261129-standards-enforcement` 装全套，按「元规则 → 已落地族 → 部分落地族 → 待落地族 → 收口」五波次推进。
- **Why**：三件改动（条款文案、判定器代码、规范口径）是同一事实的三面。拆开就会出现「条款已改、判定器没跟」的中间态，直接违反 `门禁规范.md` §1 约束 3「新增条款必须同批落到某一行」。不拆第二份的依据不是省评审，而是没有第二条能独立成立的责任接缝：判据类型标记、负例复验状态词、立据核查增删三者互相引用，任一先落都会让另一变成不可判形态。
- **Rejected alternatives**：① 拆「元规则」与「判定器补齐」两份串行——107 条的形态改造必须一次改完，拆开要改两遍，且第二份的每条任务都依赖第一份的最终措辞；② 拆「判定器」与「复核回填」两份——复核必须紧跟判定器落地，拆开后每族要跨两份 spec 来回切；③ 沿用 `20261101-spec-gate-faces`——它已收口，收尾证据会反复失效。
- **Scope In**：18 个既有段的缺口补齐、`routes` / `views` 两新段与三条新 `dsh` 规则、107 条的判据类型标记与负例复验复核回填、13 处机械判据立据核查删除、`check-standards` 两条新断言与 `R-GOV-3` 元断言收紧、`规范维护.md` §1.4 与 `门禁规范.md` §1/§2 口径收口、`规则集承载.md` 三表与 `.oxlintrc.json` 对齐。
- **Out**：`08-配置页.md` 23 条与 `09-设计稿.md` 12 条一条不碰；不建判定器常驻测试（判定根死绑 `process.cwd()`、清单靠 `git ls-files`，假树会静默报零违规）；不新增 `check:all` 步骤；不改判定器架构；不做功能与运行期行为变更。
- **Boundary Strategy**：一份 spec 内按四层推进——元规则层（尺子）、判定器层（尺子本身）、条款文案层（用尺子量）、登记层（尺子的账）。元规则层是其余三层的前置。
- **Shared seams to watch**：
  - `check-repo.mjs` 新增的 `routes` / `views` 段必须与既有 18 段的行形态一致（`<文件>[:<行>]: <条款编号>: <消息>`），否则 `门禁规范.md` §2 的断言形态出现两套。
  - 判定方式首句标记与「机械判据不得有立据核查」是**两条**断言：前者是合法性（可立即落），后者是跨栏位约束；全覆盖性（每条必带首句）本次不落——范围外 35 条不加标记，落了必报错。
  - 107 条的复核是 107 次「临时改坏 → 跑门禁 → 改回」，临时改动不得残留工作区、不得进提交。
  - 阶段 1 登记的唯一豁免（`dsh-figma-mcp/tests/skill-bundle.spec.ts` 的 `TYPE-4`）与本节范围不相交，不借机改判。
- **Constraints**：基线 `worktree/auto-cc3168e4` @ `6ee0085c`，改动在 worktree 内进行；一条 spec 一次提交只装规则修改，判定器按「条款的判定方式」计入规则面（若评审认定算功能，族内拆两次提交：先判定器、后条款）；一次提交一个族；`check:all` 保持 9 项；不推远端（非部署不推）；验收命令输出 ≤40 行 + 退出码。详见 `.kiro/specs/20261129-standards-enforcement/brief.md`。

### Specs (dependency order)

- [x] 20261129-standards-enforcement -- 107 条在范围条款的判定器补齐与从零建、判据类型标记、负例复验复核回填、机械判据立据核查删除、`check-standards` 两条新断言与口径收口。Dependencies: none（承接阶段 1 / 2 列为 Out 的待落地段）

## 阶段 8：桌宠插件下线（2026-12-02 起）

鲸鱼桌宠整体下线。删除本身不是新边界，但该包在仓内一直兼「示范源」：`dsh-plugin-shared` 的座位顺序表是可执行引用，条款拿它做负例复验，limits 与根 README 拿它凑计数。

- **Chosen**：一份 spec 装全套（目录见本节 Specs 登记），提交按面切三次（删包 + 可执行引用 + 文档面与注释 → 历史清零 → 规则面 + 计数重校 + 本 spec 面），规则面单独一次提交。
- **Why**：删除是单一动作，包与引用必须同批落地，否则中间态门禁红、计数与包数不一致；规则面随包一起做，避免负例复验长期指向已删路径。`AGENTS.md` 第 12 条的规则面单独立项约束指向「功能新增 / 缺陷修复 / 版本发布」，本次删除不属三者，故 spec 级可合并；提交级仍守住「一次提交只装规则修改」。
- **Rejected alternatives**：① 拆两份 spec——用户明确要求合并为一份；② 规则面留到后续整批处理——负例复验会长期指向已删路径，判据不可复验。
- **Scope In**：删包与 4 个资产脚本、该包专属限制档、shared 座位表与断言、根 README 包表与计数、6 处注释指向、lockfile 重生成、`.kiro/specs/**` 历史零残留；standards 四处举例重写与实测复验、两份 limits 计数、规范维护一行去标识化。
- **Out**：本机 web profile 已安装副本、Figma 设计稿、桌宠能力替代。
- **Boundary Strategy**：一份 spec 内三次提交切面（删包与可执行引用 + 文档面与注释 / 历史清零 / 规则面 + 计数重校 + 本 spec 面）；历史清零单独一次提交，不与文档面同批。
- **Constraints**：规则面（含计数重校与本 spec 面）单独一次提交；standards 举例必须实测复核（临时改坏 → 命中 → 还原 → 零命中）；`check:all` 每次提交全绿；不推远端；验收命令输出 ≤40 行 + 退出码；残留口径：已删包名零命中（本 spec 目录名自身除外，判据见需求 6.3）。

### Specs (dependency order)

- [x] 20261202-remove-whale-on-desk -- 删包与资产脚本、shared 座位表、README 与注释、lockfile、历史清零；规则面举例 / 计数 / 变更记录收口。Dependencies: none

## 阶段 9：配置页基础项重整（2026-12-11 起）

起点是一次整理：`feat/config-page-basics-v0.15.0` 上已攒了 9 个提交（条款改写、两份手写 spec、v0.15.0 实现、B5 撤回与 figma 草稿模型修复）。两份 spec 不是 kiro 链路产物，创建日又正好落在规格门禁（PR #74）的生效日上——把它们投影到 master 跑 `check-repo spec`，实测 9 处红（功能面 5、规则面 4）。本阶段把同一批内容重新装进两条由 kiro 链路生成的 spec。

- **Chosen**：两份 spec 串行——规则面先（条款与索引收口），功能面后（共享字段行 / 动作行 → 各包 → 版本收口）。基线从 master 起，`feat/config-page-basics-v0.15.0` 只作 kiro-impl 的参照物，不合并进本阶段分支。
- **Why**：规格门禁只判自洽，判不出「谁生成」；只补 `approvals` 能让红点消掉，却把手写产物留在库里，正是这次要清的东西。代码与条款先于规格落库，若在旧分支上就地重整，impl 只能倒推。从 master 起、按 kiro 链路重生成，才能让「规格 → 批准 → 实现」的顺序成立，且每个门收口就是门禁绿点。
- **Rejected alternatives**：
  - **就地补 approvals**：门禁变绿，但要清的东西没清。
  - **合并 feat 后原地重整**：规格仍建在已落代码上，倒推无法避免。
  - **合并成一条 spec**：`AGENTS.md` 要求规则面单独立项，一次提交只装规则修改，不能与功能新增共一条 spec。
- **Scope In**：五条条款改写 + `R-CONFIG-34` 新增与索引同步、`20261207-figma-two-level` 结构面被取代的状态注记；五项功能（B1 / B2 / B3 / O1 / O2）的规格与实现；五包 v0.15.0 lockstep 与 limits / README 收口。
- **Out**：B4 删「保存」按钮（宿主 `SettingsForm` 写死 footer，插件侧无入口）、B5 分组起止线（已撤回）、`next-feature` 其余包、逐像素对比与视觉回归。
- **Boundary Strategy**：规则面与功能面按「改动对象」切——前者只动 `docs/standards/**` 与索引，后者只动 `packages/**`；功能面内部按「共享组件 → 各包 → 版本收口」串行，因为八个包的布尔字段与动作行都落在 shared 的同一对组件上。
- **Shared seams to watch**：
  - 功能面的 design / tasks 引用规则面的最终条款号（`-24` 新增，`-1′` / `-3′` / `-14′` 改写）→ 规则面必须先收口。
  - `20261207-figma-two-level` 的屏级结构决定被功能面推翻 → 功能面 design 的 Overrides 必须显式声明，不留双口径。
  - 五包同批发版、单分支单 PR；`docs/limits/*.md` 的版本行不与条款改动混在同一次提交。
- **Constraints**：规格产物只由 `/kiro-spec-*` 生成；`/kiro-spec-init` 与 `/kiro-spec-requirements` 之间不提交（门禁登记表无 `initialized` 阶段，且 init 写下的 `requirements.md` 与 `generated: false` 不自洽）；提交点只落在门禁绿的门收口；一条 spec 一次提交只装规则修改；验收命令输出 ≤40 行 + 退出码；PR 一律 merge commit。

### Specs (dependency order)

- [ ] 20261211-config-page-basics-rules -- 五条配置页条款改写与 `-24` 新增、索引区间与旧 spec 状态注记。Dependencies: none
- [ ] 20261211-config-page-basics -- 布尔字段与操作行的共享形态、figma 一级页、open-design 页显示重设计、五包 v0.15.0 收口。Dependencies: 20261211-config-page-basics-rules

## 阶段 10：插件展示名元数据（2026-12-15 起）

上一轮配置页对齐实现了需求 1–11，需求 12（插件展示名）因门禁阻塞被延后：宿主从包导出的 `locale/*.json` 读取 `meta.title` / `meta.description` 并要求 `files` 保留 locale 文件，而 `R-PKG-5` 的 `exports` 键集与 `R-PKG-14` 的 `files` 白名单都禁止这两处。用户已选方案 B：规则面与功能面各开一份新 spec，规则面先落地，旧 spec `20261214-config-page-design-alignment` 保持延后记录、由新功能 spec 承接需求 12。

- **Chosen**：两份 spec 串行——`20261215-locale-meta-gates` 修订两条框架层条款与 `scripts/check-repo.mjs` 判据；`20261215-plugin-display-meta` 再落地八包 locale 元数据、清单、断言与宿主实测。
- **Why**：规则面按 `AGENTS.md` 必须单独立项、单独提交，不能与功能新增混在同一 spec 或同一提交；`R-PKG-5` / `R-PKG-14` 属框架层不变量档不得豁免，只能修订条款与判据。
- **Rejected alternatives**：
  - **选项 A（回旧 spec 解阻任务 3.5）**：会让已收口/延后记录的旧 spec 规格产物反复改写，用户已选 B。
  - **选项 C（不动规则面）**：宿主只认导出的 locale JSON，不改规则无法得到展示名。
- **Scope In**：`R-PKG-5` 允许 `./locale/*.json` 资源导出键且包内有 `locale/` 时要求声明；`R-PKG-14` 的 `files` 允许 `locale`；八包双语 locale 元数据、`exports` / `files` 补齐、sentence case 英文标题、open-design 描述改写、断言、打包清单与宿主观测；12.2 / 12.3 宿主行为记录。
- **Out**：所有包强制展示名条款、locale 内容校验门禁、宿主代码修改、图标与详情文档、设计稿、版本发布、旧 spec 规格产物改写。
- **Boundary Strategy**：规则面与功能面按改动对象切——前者只动 `docs/standards/**` 与 `scripts/**`，后者只动 `packages/**` 与验收证据；规则面必须先合并，功能面才能通过门禁。
- **Shared seams to watch**：`scripts/check-repo.mjs` 的 `package-json` 段同时承载两条条款的判据，修订须同批更新并做负例复验；八包 `package.json` 的 `exports` / `files` 改动与 locale 文件同属功能提交，不得夹带规则文本改动。
- **Constraints**：规格产物只由 `/kiro-spec-*` 生成；规则面一次提交只装规则修改；一条 spec 一份说明；`pnpm check:all` 保持 9/9；验收命令输出 ≤40 行 + 退出码；不推远端（非部署不推）。

### Specs (dependency order)

- [ ] 20261215-locale-meta-gates -- 放行 `./locale/*.json` 导出与 `files` 的 `locale` 目录项（含条件判据与负例复验）。Dependencies: none
- [ ] 20261215-plugin-display-meta -- 八包 locale 展示名与描述落地、清单补齐、断言与宿主 3081 实测。Dependencies: 20261215-locale-meta-gates

## 阶段 11：DSH 0.2.2-rc.2 宿主接入迁移（2026-12-16 起）

上一轮 limits 审计对照 DSH 0.2.2-rc.2 源码后，确认了一批已经可以由宿主义务/槽位/服务替代的非公开实现：DOM 菜单注入、hero 注入、浮层锚点 CSS 变量降级、明读配置/凭据、以插件配置充当业务数据库，以及两处仍自绘遮罩的弹窗。本阶段把这些确认项拆成 5 个新 spec 与 3 个直接实现项。

### Overview

本阶段按「一个包/一个责任面一份 spec」推进：菜单注入迁移、git-worktree 槽迁移、prompt-hub 槽迁移、cost-panel 发现与凭据、cost-panel 存储迁移。session-notification 只清理不可达旧世代说明；figma-mcp 只同步技能契约镜像；cost-panel 剩余的 `AddRouteDialog` 迁宿主 `Modal`。不新增用户功能、不改变现有读取/候选/损坏/计费语义，也不改旧 spec 产物。

### Approach Decision

- **Chosen**：5 个新 spec + 3 个直接实现候选，按依赖顺序推进；具体拆分见下方清单。
- **Why**：范围跨 5 个包，且 UI 宿主接入、持久化、发现/凭据是三组风险形态；5 份 spec 可分别批准，按依赖与共享写面推进（1、4 可并行，3 等 1，2 等 1、3，5 等 4），任一返工不牵连无关包。为便于引用，文中 spec 编号沿用本批生成顺序：spec 1 = ui-context-menus，spec 2 = git-worktree-hero-slot，spec 3 = prompt-hub-overlay，spec 4 = cost-panel-provider-credentials，spec 5 = cost-panel-storage-domain；执行依赖以 `Specs (dependency order)` 为准。
- **Rejected alternatives**：
  - **合 1 个 spec**：同时装菜单、hero、浮层、发现/凭据、持久化迁移，设计文档过大、任务数很可能超过 20，评审和批准只能整包通过。
  - **cost-panel 用 volatile + `settings.mutate` 替代 `storageDomain`**：改动更小且宿主测试证明 volatile 写不重挂 fiber，但用户选择把实例/路由作为独立领域数据放到 `storageDomain`，接受 zod 与一次性迁移成本。
  - **session-notification 引入 host `turn/end` 精确判定**：会推翻既有「只从 sessionStatus 判定、不区分结束原因」口径，且需新增 host→client 推送；本次只清旧世代说明。
  - **git-worktree 弹窗保持自建 body root**：rc.2 已有 `shell.overlay`，用户选择使用宿主槽位。

### Scope

- **In**：`dsh-open-in-editor`、`dsh-git-worktree`、`dsh-plugin-shared` 的 DOM 菜单注入迁 `ctx.contextMenus`；`dsh-git-worktree` hero 迁 `conversation.hero.options`、管理弹窗+Toast holder 迁 `shell.overlay`、旧世代分支清理；`dsh-prompt-hub` 浮层锚点迁 `conversation.input.overlay`、删除确认弹窗迁宿主 `Modal`；`dsh-cost-panel` 发现/凭据改走 `ctx.llm`/`ctx.settings`/`ctx.credentials`，实例/路由迁 `ctx.storageDomain` 并首次导入清旧键；`dsh-session-notification` 旧世代说明与兼容用例清理；`dsh-figma-mcp` 技能契约同步；`dsh-cost-panel` `AddRouteDialog` 改宿主 `Modal`；各包相关 `docs/limits/*.md` 收口。
- **Out**：不新增凭据输入 UI；不做 `session-notification` 的 `turn/end` 精确判定/新音效；不做 figma 写操作审批弹窗；不改变 cost-panel 候选、损坏、计费端点、实例卡/REST 契约；不迁移/退役旧 `providers` 行（保持现状只读兼容）；不做提示词或 worktree 新功能；不改规则面条款正文（仅按 `R-TEST-10` 维护 `docs/standards/05-测试与能力降级.md` 的登记表数据行）；不动旧 spec 的 requirements/design/tasks 产物；不改官方 open-in-app；不做像素级视觉回归。

### Constraints

- 规格产物只由 `/kiro-spec-*` 生成；spec 目录名 `<YYYYMMDD>-<feature-name>`，`brief.md` 标题与目录名逐字相同。
- 本项目启用了 UI 设计门：每个 spec 在 requirements 阶段按 `.kiro/settings/rules/ui-design-gate.md` 判定 `ui_design.required`，不得预设 false；判 true 时按仓内规则经 Open Design 出稿，不手写 HTML。
- `dsh-cost-panel` 的 4 → 5 为同包顺序：发现/凭据先收口再迁存储，避免同一批 `index.ts`/`config.ts`/`routes/state.ts` 重复改动；两个 spec 与直接项共享版本 lockstep、limits 与测试面，发版时合并收口。
- `dsh-plugin-shared` 的菜单类名借用与伪槽清理必须与两个消费包同批，不先删共享导出。
- 阶段 11 收口版本统一目标为 `0.17.0`：本阶段改动的 `dsh-plugin-shared`、`dsh-open-in-editor`、`dsh-git-worktree`、`dsh-prompt-hub`、`dsh-cost-panel` 均以 `0.17.0` 为终点，上游已升到该值则保持，不再出现 `0.18.0` 第二目标；`dsh-plugin-shared` 版本 lockstep 点位为 `package.json`、`tests/version.spec.ts`、`README.md`、`docs/limits/plugin-shared.md` 四处（`src/version.ts` 仅版本工厂，无字面量）。
- 降级登记表数据维护（非条款修改）：`docs/standards/05-测试与能力降级.md` 仅允许按 `R-TEST-10` 增删/校正降级点登记行与对应 `// degrade:` 测试标记，不修改条款正文；不视为规则面条款改动，由涉及读取口的 spec 随实现同批更新，最后由收口方复核行号并运行 `node scripts/check-repo.mjs degrade`。
- `dsh-cost-panel` 存储迁移会新增 `zod` 与 `@deepseek-ai/dsh-storage-domain` 依赖；标准 Web/桌面组合由 `dsh-base` 挂载 `storageDomain`，服务缺席的语义须在 design 明确（可观测降级或显式拒绝，不得静默丢数据）。
- 各 spec 收口时同步 `docs/limits/<pkg>.md` 中与自身直接相关的条目；其余过期条目由对应直接实现项清理，不出现两条相反口径。
- 首次在 worktree 开工先跑 `pnpm install --frozen-lockfile`；验收/门禁输出 ≤40 行且带退出码；单包测试不能用 `-- <name>` 过滤，恒跑全包；提交前 `pnpm check:all`；PR 一律 merge commit；非部署不推远端。

### Boundary Strategy

- **Why this split**：拆分的依据是包/责任面与风险形态，不是目录。spec 1 把共享清理与两个消费包绑在一起；spec 2 承接 git-worktree 的 UI 挂载与旧分支；spec 3 是 prompt-hub 单包；spec 4/5 按 cost-panel 的「发现/凭据」与「持久化」两条风险链顺序拆开。
- **Shared seams to watch**：
  - `dsh-plugin-shared` 的 `menu-cell.ts`、`slot-names.ts`（伪槽）与 open-in-editor/git-worktree 消费方必须同批改，不能留断链中间态。
  - `dsh-plugin-shared` 的槽名表/导出/测试/README/limits 是 spec 1、spec 3、spec 2 的共享写面，严格顺序：spec 1 清理后 10 条（删伪槽、加 `CONTEXT_MENU_ICON_SLOT`）→ spec 3 追加 `CONVERSATION_INPUT_OVERLAY_SLOT` 后 11 条 → spec 2 追加 hero/shell 两常量后 13 条；每次均同步共享 tests、README 导出使用方清单与 limits，不并行改该文件；共享版本三次都按 `0.17.0` 目标（spec 1 从 0.16.0 升至 0.17.0，后两份保持并核对点位）。
  - `docs/standards/05-测试与能力降级.md` 登记表由 spec 1/2/4/5 共享写入：只改各自登记数据行，不碰条款正文；实现按顺序合并，最后由最后收口者校正所有引用行号并运行 `node scripts/check-repo.mjs degrade`，避免并发覆盖。
  - git-worktree 的 `client/index.ts`、`docs/limits/git-worktree.md` 由 spec 1 与 spec 2 先后触碰，spec 2 依赖 spec 1。
  - cost-panel 的 `src/index.ts`、`behaviors/config.ts`、`routes/state.ts`、`harness-providers.ts`、`credentials.ts`、`docs/limits/cost-panel.md` 由 spec 4 与 spec 5 先后触碰，顺序为 4 → 5；直接项 `cost-panel-official-modals` 触碰 `route-panel.tsx` 与 stale limits，需与这两份 spec 锁定文件面或在它们之后做。
  - 所有功能 spec 都必须显式保留旧 spec 的既有行为不变量（见各自 brief 的 Existing Spec Touchpoints），但不得改写旧 spec 产物。

### Existing Spec Updates

- 无。相关既有 spec 均为 `implementation-complete`，本阶段按新边界新开 spec，不改写旧 spec 的 requirements/design/tasks。

### Direct Implementation Candidates

- [ ] `session-notification-legacy-cleanup` -- 清理 `dsh-session-notification` 中不可达的旧世代（≤0.1.6-alpha.1）说明、注释、`alpha2-compat` 用例与 limits 条目；保留现有 `sessionStatus` 整树空闲 + 稳定窗口判定，不做 turn/end。Dependencies: none
- [ ] `figma-skill-contract-sync` -- 将 `dsh-figma-mcp` 的 skill 契约镜像与 `CONTRACT_REFERENCE` 同步到 `@deepseek-ai/dsh-skill 0.2.2-rc.2`（补 `SkillProviderObservation`、`get` 可 undefined、`metadata?`、`SkillProviderControl` 参数），更新断言、limits 引用；不动 RT-14 与配置页。Dependencies: none
- [ ] `cost-panel-official-modals` -- 将仍自绘遮罩的 `AddRouteDialog`（`client/settings/route-panel.tsx`）迁到宿主 `Modal`，保持字段、版式与关闭语义；清理 cost-panel limits 中过期的弹窗层级/焦点条目；`InstanceDialog` 与 `AddProviderDialog` 已是宿主 Modal，不改。Dependencies: none（与 cost-panel specs 同包时锁定 `route-panel` 文件面）

### Specs (dependency order)

- [x] 20261216-ui-context-menus -- open-in-editor + git-worktree + shared：工作区菜单与会话头分叉行迁 `ctx.contextMenus`，删除 `menu-cell` 与伪槽，保留 open-in-editor 会话头自建按钮。Dependencies: none
- [x] 20261216-prompt-hub-overlay -- prompt-hub：浮层锚点迁 `conversation.input.overlay`，删除 `[data-composer-card]` 锚点/降级链，删除确认弹窗迁宿主 `Modal`；共享槽名/版本收口依赖 spec 1。Dependencies: 20261216-ui-context-menus
- [x] 20261216-git-worktree-hero-slot -- git-worktree：hero 迁 `conversation.hero.options`，管理弹窗+Toast holder 迁 `shell.overlay`，清理旧世代双分支；共享槽名/版本收口依赖 spec 1、spec 3。Dependencies: 20261216-ui-context-menus, 20261216-prompt-hub-overlay
- [x] 20261216-cost-panel-provider-credentials -- cost-panel：发现/凭据改走 `llm`/`settings`/`credentials`，删除 `settings.yaml` 与 `redactSecrets:false` 明文读取；不新增凭据 UI。Dependencies: none
- [x] 20261216-cost-panel-storage-domain -- cost-panel：`configProviders`/`route` 迁 `ctx.storageDomain`，首次启动自动导入并清旧 config 键；旧 `providers` 行只读兼容。Dependencies: 20261216-cost-panel-provider-credentials

## 阶段 12：开源发布包清单与 package.json 扫描（2026-12-16 起）

插件准备公开开源并后续上 npm / dshmarket，但当前用户决定**暂不实际发布**、保留 `private: true` 防误发，只把配置与资产准备好。规则面先调整 exports / files / engines / 根目录白名单并新增 package.json 结构扫描，功能面再落 8 个包的清单、MIT LICENSE、图标与 screenshots.json；README 本体与单图详情页分别登记 `docs/todo` 后续收口。

- **Chosen**：两份 spec 串行——规则面 `20261216-package-manifest-gates` 先，功能面 `20261216-plugin-publish-metadata` 后。
- **Why**：`AGENTS.md` 要求规则面单独立项、单独提交，不能与功能/资产新增共用 spec 或提交；新扫描规则同时是功能面 package.json 验收的判据。
- **Rejected alternatives**：合并为一条 spec（规则与包清单混提交，违反规则面隔离约定）；只做功能面不改规则（现有 `R-PKG-5/8/10/11` 会拦截新字段与文件项）。
- **Scope In**：规则面修订 `R-PKG-5/8/10/11`、新增 package.json 发布结构扫描规则及 `scripts/check-repo.mjs` 判据；功能面 8 个插件包清单与描述、根与包内 MIT LICENSE、8 图标、8 份 screenshots.json、两条 `docs/todo` 登记（单图详情页、README 合并）。
- **Out**：实际 npm publish / GitHub Release / 市场收录；README 本体改写与合并；`meta.detail` / `docs/DETAIL*.md` 单图详情页；版本 bump（保持 `0.16.0`）；默认分支调整（保持 `master`）；`dsh-plugin-shared` 发布化；宿主代码改动。
- **Boundary Strategy**：按改动对象切——规则面只动 `docs/standards/**`、`docs/门禁规范.md`、`scripts/**`；功能面只动 `packages/**`、`docs/todo/**` 与许可证/资产；两类不混在同一次提交。
- **Shared seams to watch**：新扫描规则会校验功能面补上的字段，规则提交单看可能因旧包尚未迁移而红，按 `规范维护.md` §6.4 在提交说明写明承接提交或拆分为可绿提交；旧门禁 `R-PKG-5/8/10/11` 与功能面清单形态必须同批对齐；`engines.dsh` 以顶层为唯一口径。
- **Constraints**：规格产物只由 `/kiro-spec-*` 生成；保留 `private: true` 防误发；不发布源码（无 `./src/*` 导出、`files` 不含 `src`）；MIT 版权人 `Chen Zhen`（2026）；最终 `pnpm check:all` 9/9 绿；验收输出 ≤40 行 + 退出码；不推远端（非部署不推）。

### Specs (dependency order)

- [ ] 20261216-package-manifest-gates -- 修订 `R-PKG-5/8/10/11`，新增 package.json 发布结构扫描条款与 `check-repo` 判据（含负例复验）。Dependencies: none
- [ ] 20261216-plugin-publish-metadata -- 8 包发布清单、MIT LICENSE、图标、screenshots.json、描述与两条 docs/todo 登记。Dependencies: 20261216-package-manifest-gates

## 阶段 13：README 双语迁移（2026-12-17 起）

规则面 `20261216-readme-bilingual-rules` 已收口（`phase: implementation-complete`）：中文 `README.md` 为默认与唯一机器解析源、`README.en.md` 为英文镜像、成对文件须顶部互链且标题层级/围栏代码块/版本一致、插件包与共享库各用目标骨架、根 README 不套包骨架、无英文镜像的存量单语走旧四节兼容分支、根目录与包 `files` 白名单允许 `README.en.md`。本轮把规则落到实际文档：10 份中文 README 重写、10 份英文镜像补齐、内部实现与契约细节下沉 `docs/projects/`。

- **Chosen**：单 spec `20261217-readme-bilingual-refactor` 串行推进——先根 README 与共享库（两份机器解析表所在文件），再逐包成对，每个包一次可验收切片；细节按主题下沉 `docs/projects/`；`README.en.md` 同批纳入 8 个插件包的 `files`。
- **Why**：解析表（`R-DOCS-18` / `R-PKG-33`）集中在根与共享库，先动它们再验证解析不破，可把最贵的回归风险前置；逐包成对让「成对即进目标骨架、不成对仍走旧四节」的兼容分支在迁移期内始终可用，任何一步的失败范围都止于单个包。
- **Rejected alternatives**：
  - **全量重写中文后统一补英文**：中间态全部无英文，门禁长时间走旧四节分支，目标骨架无法逐包验收。
  - **把导出使用方表下移到共享库文档**：会迫使 `R-1-CM-SHARE-4` 的解析落点与判据同改，越出本 spec 边界。
  - **只删不下沉**：配置页契约等仍有作业价值的事实会丢失，共享库导出表还受条款约束不得删。
- **Scope In**：根 README 重写（保留包清单表与既有安装/开发/环境信息，细节降至 `docs/projects/`）；9 份包 README 重写为目标骨架并把 limits 链接收进 `## 已知限制`；10 份 `README.en.md`（根 + 9 个包）；`docs/projects/` 主题文档；8 个插件包 `package.json` 的 `files` 追加 `README.en.md`；全套成对与目标骨架验收。
- **Out**：业务源码、版本号与 `docs/limits/**` 收口、规则面条款与 `scripts/check-repo.mjs` 判据、`docs/plans/**`、设计稿与界面。
- **Boundary Strategy**：按「文档对象」切——根 README 与共享库先收口（解析表承载），再到 8 个插件包逐包成对；细节下沉与 README 重写同批，避免同一事实新旧并存。
- **Shared seams to watch**：根 README 包清单表与共享库导出使用方表的行首形态是 `check-repo.mjs` 的解析契约，重写时不得改形；`dsh-open-design-mcp/tests/version.spec.ts` 单断中文 README 第 3 行为版本 blockquote，插入切换行会改变行位，须同批调整测试或在测试可接受位置保留该行；`R-PKG-20` 依赖中文版本 blockquote 原文格式。
- **Constraints**：中文 README 是唯一机器解析源，英文镜像的表不参与判定但需与中文结构一致；`sh` 代码块首行须为 `# 仓库根` 或 `# 包目录（packages/<dir>）`；不推远端；一条 spec 一次提交只装文档迁移。

### Specs (dependency order)

- [ ] 20261217-readme-bilingual-refactor -- 根 README 与 9 份包 README 重写为目标骨架或根形态、补齐 10 份 README.en.md（根 + 9 个包）、细节下沉 docs/projects/、8 包 files 追加 README.en.md、全量成对验收。Dependencies: none
