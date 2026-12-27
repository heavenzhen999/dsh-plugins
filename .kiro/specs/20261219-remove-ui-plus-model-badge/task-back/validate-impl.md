# 特性级独立校验（kiro-validate-impl）— 20261219-remove-ui-plus-model-badge

- 校验对象：`.kiro/specs/20261219-remove-ui-plus-model-badge/`（任务 1、2.1–2.4、3.1–3.4、4.1–4.3 全部 `[x]`）
- 校验角色：特性级独立校验子代理（非实现者、非任务级评审者），只做跨任务集成层校验
- 证据纪律：复用 3.4 落盘证据，**未重跑** `pnpm check:all` 与全量测试；仅做 git / read / grep / 读图类轻量检查
- 结论：**GO**（附两处非阻断残余与一处已裁决偏差，见 §6–§7）

## Validation Report

- DECISION: **GO**
- MECHANICAL_RESULTS:
  - Tests: **PASS** — 复用 `task-back/validate-full.log`（1145 行，首行 `RC=0 失败清单=无`，末行 `0`）与其正文 `task-back/impl-3.4.log`（1139 行，逐项 `ok lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build`，末行「check:all 通过（9 项）」）。独立复核「同一份证据」：`sed -n '6,1144p' validate-full.log | diff -q - impl-3.4.log` → 正文逐字相同（`BODY_IDENTICAL=yes`）。包级：`logs/test.log` 中 `dsh-ui-plus` 为 `Test Files 10 passed (10)` / `Tests 105 passed (105)`。`impl-3.4.log` 内 7 处 `FAIL/失败` 命中全为负例用例标题（如 `GIT_FAILED`、`W9 失败态`），非失败项。
  - 新鲜度: **PASS** — `git diff --name-only 52ea507a..HEAD` 非 `.kiro/` 文件 **0 个**（9 个全为 `.kiro/` spec 产物）；`git status --porcelain` 仅 `?? task-back/baseline.sha`（既定本地材料）。证据后无产品代码 / 测试 / 文档改动，故未重跑成立。
  - TBD/TODO grep: **CLEAN** — `grep -rniE 'TBD|TODO|FIXME|HACK|XXX'` 覆盖 `packages/dsh-ui-plus/{src,tests,locale}`、包 README 中英、`docs/limits/ui-plus.md`、`docs/projects/{内部契约-ui-plus,配置页整包配置槽契约}.md`、根 README 中英、共享 README 中英：0 命中。
  - Secrets grep: **CLEAN** — `grep -rniE 'password\s*=|api_key\s*=|secret\s*=|token\s*='` 覆盖同一实现面：0 命中。
  - Smoke boot: **PASS（复用运行时实测，非本次重跑）** — 4.2 记录 HEAD 重建 `BUILD_RC=0`、`lib` 徽章文件 0 / 徽章词 0 / 会话头槽名 token 0；隔离 `DSH_HOME=/tmp/dsh-iso-uiplus33`（实测该目录仍在，`profiles/web/node_modules/@heavenzhen999/dsh-ui-plus` 符号链接指向本 worktree）起宿主 + chrome 实测：会话视图徽章节点 0、配置卡恰一行「启用侧栏样式修正」（switch 1 / select 0 / 徽章文案 0）。**限制**：该隔离 home 无模型凭据，需求 1.1「有模型选择信息时」未在有模型宿主直证，以结构证据闭合（见 §7-2）。
- INTEGRATION:
  - Cross-task contracts: **PASS** — 同一契约在实现 / 测试 / 文档三处同口径，逐项实测：① 配置键集 = `enabled`（`src/shared/config.ts` 值面、`src/host/behaviors/config.ts` schema `dict` 键集、`ui-plus-fields.ts` 字段表恰一项、字典 7 键、包 README 配置表 1 行、`内部契约-ui-plus.md` §2）；② 版本 `0.17.0` 六处同值（`package.json:3`、`src/version.ts:11`、`tests/version.spec.ts:22`、包 README/README.en:5、`docs/limits/ui-plus.md:3`）；③ 入口 `inject` 仍为 `['slots','locale','configForms']`，`register.ts` 仅注释由「两字段」改「单字段」，契约面未变；④ 双语 README 各 11 个标题、各 8 个围栏标记，结构成对。
  - Shared state consistency: **PASS** — `CONFIG_DEFAULTS.enabled` 为唯一真源，schema `.default()`、字段表 `defaultValue`、卡内 缺失回落均引用该对象，无第二份字面量；残留 `modelBadge` 键由 schemastery 非 strict 解析保留但不进入 `ConfigValues`（`config.spec.ts` 四条用例：三历史取值 / 任意非法值 / 入参不被改写 / 输出保留原值且非 Volatile），与设计 `State` 契约一致。
  - Boundary audit: **PASS** — `git diff 043d9d5b..HEAD` 对 `packages/dsh-plugin-shared/{src,tests}`、`docs/standards`、`scripts`、`.kiro/steering`、`docs/todo`、`.kiro/roadmap.md` **零改动**；其他包 `src/**` 零改动；`package.json` 仅 version + description（依赖集合无增减）；`src/client/behaviors/styles.ts` 未触及（选择器 / 几何 / `enabled` 语义零漂移）。Revalidation Triggers 四项均未触发（共享 `ConfigFieldSpec` 形态、宿主 schema 解析语义、槽名常量、截图资产规范全未变）。
- COVERAGE:
  - Requirements mapped: **22/22 章均有实现位与测试位 / 门禁位 / 人工复核位**（1.1–1.4、2.1–2.5、3.1–3.4、4.1–4.4、5.1–5.5）；未满足项：**无完全未覆盖章节**。
  - Coverage gaps: **需求 4.4 以严格字面口径未完全达成** —— 其分句「共享包 README 的使用方清单应当同步反映 ui-plus …不再消费共享会话头槽名常量」在共享 README 第 81 行仍列 `dsh-ui-plus`（消费文件列指 `packages/dsh-ui-plus/tests/smoke.spec.ts`、处数 3）。原因：`tests/smoke.spec.ts:10` 仍值导入 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 做「零注入」反断言，而 `R-PKG-33` 按「src+tests 值导入集合 == 清单消费包列」等集判定，写成「仅 `dsh-git-worktree`」必红。该项已由控制器 / 用户裁决（`review-3.2` §2）并在 `validate-full.md` §7-1 如实披露；**源码层零消费**（`src/**` 无该常量导入）。判为已裁决偏差，不阻断。
- DESIGN:
  - Architecture drift: **无结构性漂移** — design.md 七个组件（配置值面与 host schema / Client 入口 / 设置字段表与设置卡 / Locale 字典 / 文档与显示元数据 / 截图资产 / 测试套件）均有代码落点；9 项 Removed Files 实测全部不存在；`tests/stubs/ui-primitives.ts` 中 `SegmentedControl` 命中 0；`tests` 全树 `SegmentedControl` / `model-catalog` 参考零命中。**两处残余（非需求违背，见 §8）**：① `tests/stubs/ui-primitives.ts` 仍保留 `Menu`（含 `menuRenderLog` / `resetMenuRenderLog`）、`writeClipboard`（含 calls / reset / set 辅助）、`IconCopyOutlineRegular`、`IconCheckOutlineRegular`，共约 85 行；`git grep 043d9d5b` 显示其唯一外部消费者是已删的 `tests/client/badge/model-badge.spec.tsx`，现存测试与文件内部均零引用 —— 属本特性删除后遗留的孤儿测试脚手架（design「Test Suite」把替身改动限定为「只删 `SegmentedControl` 相关部分」，故实现按设计执行，属设计自身口径不完整）。② `package.json` 的 `dsh.client.inject` 仍声明 `@deepseek-ai/dsh-client-ui-primitives`，而 `src/**` 已无任何导入（旧唯一消费者同样是已删的 `src/client/badge/model-badge.tsx`，现存仅两个测试文件做 type-only 引用）；该字段按 limits 记载属信息性依赖边，无运行期影响，但已成陈旧声明。
  - Dependency direction: **无违规** — client 半区只对共享包与本地模块值导入，`@deepseek-ai/*` 仅 type-only（`dsh-client-runtime`）；无向上导入、无新增依赖、无跨包反向依赖。
  - File Structure Plan vs actual: **一致** — `find packages/dsh-ui-plus/{src,tests} -type f` 与设计「Directory Structure」逐项对应（多出的 `src/client/contracts/css-modules.d.ts` 为本特性前既有类型声明，非新增模块）。
- OWNERSHIP: **LOCAL**
- UPSTREAM_SPEC: **N/A**
- BLOCKED_TASKS: **无** —— tasks.md 无 `_Blocked:_` 标记；子任务 12 条全部 `[x]`；余下 3 行 `[ ]`（第 14 / 53 / 93 行）是分组标题（`2.` / `3.` / `4.`），不计任务，对特性完整度无影响。
- REMEDIATION: 非 NO-GO，以下为可选收口建议（按收益排序，均不阻断交付）：
  1. **孤儿替身清理**：删除 `tests/stubs/ui-primitives.ts` 的 `Menu*`、`writeClipboard*`、`IconCopyOutlineRegular`、`IconCheckOutlineRegular` 及其辅助（`menuRenderLog` / `resetMenuRenderLog` / `writeClipboardCalls` / `__setWriteClipboardResult` / `__setWriteClipboardImpl`），删后跑 `pnpm -C packages/dsh-ui-plus test`（预期仍 10 文件 / 105 用例，若用例数下降说明仍有隐藏消费方，回退该项）。
  2. **陈旧依赖边**：从 `packages/dsh-ui-plus/package.json` 的 `dsh.client.inject` 移除 `@deepseek-ai/dsh-client-ui-primitives`（`devDependencies` 保留，因两个测试文件仍 type-only 引用），跑 `pnpm check:all`。
  3. **规格 / 文档并存事实收口**（二选一）：(a) 把 `tests/smoke.spec.ts` 的常量值导入改为字面量 `'conversation.session.header.actions'`，再把共享 README 两处改「仅 `dsh-git-worktree`」并同步处数 —— 可让需求 4.4 字面达成；(b) 把已裁决口径就地写回 `design.md:159/332` 与 `tasks.md:68`，消除「规格说仅 git-worktree、文档写双包」的并存事实。当前四处文本（requirements 4.4 原文、design 两处、tasks 3.2 判据、共享 README 实况）不满足「同一事实只有一处」。
  4. **簿记陈旧描述**（就地改写，无判据变化）：`tasks.md` §验证证据称 `logs/` mtime 为 `21:59:59–22:00:26`，实测为 **22:10**（末次提交 `b6822201` 的 pre-commit 重跑，9 条仍全 `# exit: 0`，结论方向不变、只是更晚）；同节称「11 份任务评审」，实为 **12 份**（`review-4.3.md` 存在且 `APPROVED`，随 `b6822201` 入库）。
  5. **规则面遗留（不属本 spec 可改）**：`docs/standards/07-客户端运行时与界面.md:148` 仍以已删除的 `badge/model-badge.tsx` 作为「同名」举例；规则面改动须另立 spec（AGENTS.md 约束），本特性按其 Out of Boundary 正确未动。

## 1 机械检查实测

| 检查 | 命令（要点） | 结果 |
| --- | --- | --- |
| 全量套件 | 读 `task-back/validate-full.log` / `impl-3.4.log`（未重跑） | 9/9 `ok`，`RC=0`，失败项 0 |
| 证据同一性 | `sed -n '6,1144p' validate-full.log \| diff -q - impl-3.4.log` | 逐字相同 |
| 九条 step 日志 | `for f in logs/*.log; do tail -1` | 9 条全 `# exit: 0` |
| 包级用例 | `logs/test.log`（`dsh-ui-plus` 段） | 10 文件 / 105 用例全通过 |
| 构建 | `logs/build.log` 尾部 + `impl-4.2.md` §3 | `# exit: 0`，client 产物无徽章 |
| 仓库门禁 | `logs/check-repo.log` | `扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1）` |
| TODO 类 | 8 个实现面路径 | CLEAN |
| 密钥类 | 8 个实现面路径 | CLEAN |
| 残留关键词 | `modelBadge\|model-badge\|模型徽章\|ModelBadge\|显示模型徽章\|badgeCopy\|model badge`，全仓排除 `node_modules`/`lib`/`.git`/`.kiro/specs`/`.kiro/steering`/`docs/todo`/`docs/standards` | 命中仅在 `packages/dsh-ui-plus/tests/**`（Implementation Notes 明许的守卫 / 兼容字面量）与 `packages/dsh-git-worktree/**`（其自有 worktree 徽章，`043d9d5b..HEAD` 未改动该包，非本特性引入） |
| 文件树 | `find src tests` / 目录列表 | `src/client/badge/`、`tests/client/badge/`、`tests/stubs/{model-catalog.ts,segmented-control.spec.tsx}` 均不存在 |
| 凭证 | `docs/projects/内部契约-ui-plus.md` §2–§3、`docs/limits/ui-plus.md` 全文、包 README 配置节 | 单键 `enabled` 口径，无徽章契约与徽章限制行 |

## 2 已裁决偏差的独立判断与披露核对

| # | 偏差 | 我的判断 | 披露位置 | 判定 |
| --- | --- | --- | --- | --- |
| ① | 共享 README `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 消费包列保留 `dsh-ui-plus` | **合理**：门禁按 `src+tests` 值导入等集判定，smoke 的反断言需值导入该常量；源码层已零消费，文档写双包是门禁绿前提下的唯一如实写法。**但**规格三处文本（requirements 4.4、design 159/332、tasks 3.2）仍留「仅 `dsh-git-worktree`」口径，未被就地改写 → 形成并存事实 | `review-3.2` §2、`validate-full.md` §7-1 | 已如实披露；文本待收口（§REMEDIATION 3） |
| ② | 需求 1.1「有模型选择信息时无徽章」未在有模型凭据宿主直证 | **合理**：徽章组件与测试整删、构建产物零徽章引用、入口不注册会话头槽且不读 `modelDirectories`/`ctx.remote`，任何模型信息下均无渲染路径；主会话与子代理会话共用同一 `apply`，结构闭合成立 | `impl-3.3.md` §4 限制 / §7-2、`validate-full.md` §7-2、`complete-assertion.md` §7 | 已如实披露 |
| ③ | 概览截图为真实宿主界面截图，非旧设计营销稿 | **可接受**：需求 5.1 只要求「不含模型徽章与『显示模型徽章』设置行、呈现当前界面」。本次独立读图：`overview.png` 1280×800 / 139246 B / sha256 `2dacee71…`，画面为真实宿主插件详情页，配置区仅「启用侧栏样式修正 + 恢复默认 + 开关 + 保存」，无徽章、无设置行 | `impl-3.3.md` §5 / §7-1（明确「不宣称满足营销稿形态」） | 已如实披露 |
| ④ | R-PKG-31 镜像按方案 2：ui-plus `config.ts` 用具名局部常量 `enabledSchema` | **合理**：语义与内联形态等价（`z.boolean().default(...).volatile()`），仅书写形态不同即解除与 figma-mcp 的逐字镜像；不改规则面 / 共享包 / figma-mcp，符合裁决边界 | `tasks.md` `## Implementation Notes` 第 2 条 | 已如实披露 |

## 3 设计文档端到端核对（design.md 原始章节口径）

- `Boundary Commitments → This Spec Owns` / `Out of Boundary` / `Allowed Dependencies`：实测未越界（见 §Validation Report INTEGRATION 的 Boundary audit 与依赖集合无增减）。
- `Architecture → Existing Architecture Analysis`：入口现为「字典 → 样式开关 → 设置卡」三步（`src/client/index.ts:39-61`），与设计改后描述一致；徽章链无残留。
- `File Structure Plan → Removed Files`：9 个路径全部不存在（实测）。
- `File Structure Plan → Modified Files`：逐项有对应改动；其中 `register.ts` 设计标注「不变」，实现仅动一行注释（「两字段卡」→「单字段卡」），属注释口径同步，不构成契约漂移。
- `Components and Interfaces`：7 组件全部有落点（详见 §Validation Report COVERAGE / DESIGN）；`State` 契约（`ConfigValues` / `CONFIG_DEFAULTS` / `Config`）与代码逐字对应。
- `Testing Strategy`：单元（`config.spec` 四条残留键用例、`ui-plus-fields.spec` 键集与禁词、`locales.spec` 键集）、渲染（`register.spec:258` 一行无 select、`register-render.spec:161-178` rows=1 / switch=1 / reset=1 / save=1）、smoke（零注入 + 卸载无残影 + 缺服务不抛错）、文档门禁（`locale-meta.spec`、`version.spec:21`、`check:all` 9 项）四层均有对应实测产物。
- `Revalidation Triggers`：四项均未触发，无需回看相邻 spec。

## 4 需求覆盖抽查（独立核对，非抄录）

- 1.1–1.4：`smoke.spec.ts` 实测断言 `headerSlotHits(injected)===0`（188/204/232/233 行）、`injected` 仅配置槽、缺 `modelDirectories`/`remote` 不抛错（245–253）、快照缺失回落默认值（259）。
- 2.1 / 2.5：`register-render.spec.ts:161-178`（rows=UIPLUS_FIELDS.length=1、select 0、switch 1、reset 1、save 1）；截图交叉印证单行卡。
- 2.2：`src/client/i18n/index.ts` 7 键 zh/en 严格同集；`ui-plus-fields.spec.ts:75` 源码禁词 `modelBadge|MODEL_BADGE`；`locales.spec.ts` 键集与文案守卫。
- 2.3 / 2.4：`styles.ts` 零 diff；`CONFIG_DEFAULTS` 单键单源；`config.spec.ts` 默认 `true` 与显式 `false` 往返。
- 3.1–3.4：schema `dict` 键集恰 `['enabled']`；残留键四条用例覆盖历史三值与任意非法值、入参不改写、输出保留原值；`register.spec.ts:258-286` 保存双向。
- 4.1：`locale/zh.json`、`locale/en.json`、`package.json:5` 三者文案一致（`locale-meta.spec.ts:26/34/42`）。
- 4.2 / 4.3：包 README 与 README.en 各 79 行、11 标题、8 围栏；配置节仅 `enabled` 一行；`docs/limits/ui-plus.md` 三节骨架在、三条徽章限制行已删。
- 4.4：见 COVERAGE 缺口（已裁决）。
- 5.1 / 5.2：读图核验 + `screenshots.json` 单条路径有效。
- 5.3：六处 `0.17.0` 实测同值。
- 5.4：`check:all` 9/9 + 包级 typecheck / test / build 全 `# exit: 0`。
- 5.5：全仓残留检索零命中（排除历史与规则面），命中仅限允许的测试字面量与 git-worktree 自有徽章。

## 5 证据与复跑口径

- 全量证据只跑一次（`impl-3.4.log`，mtime 21:32），对应提交 `52ea507a`；此后 `logs/` 由末次提交 `b6822201` 的 pre-commit 钩子重跑生成（mtime 22:10，9 条 `# exit: 0`），可视为「代码最后一次改动之后」的等价新鲜证据。
- 复跑口径：仓根 `pnpm check:all`，预期退出码 `0`、末行「check:all 通过（9 项）」；`pnpm -C packages/dsh-ui-plus test` 预期 10 文件 / 105 用例通过。
- 本次未执行任何写操作（除本报告），未提交。
