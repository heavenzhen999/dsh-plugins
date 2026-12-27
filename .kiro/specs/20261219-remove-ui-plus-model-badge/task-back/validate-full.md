# 任务 4.1 全量套件与覆盖矩阵 — 特性级校验报告

- **结论：GO**
- **RC：0**（复用 3.4 证据，未重跑；证据产生后产品代码 / 测试 / 文档零改动）
- **失败清单：无**
- **未满足需求 ID：无**
- 校验对象：HEAD `52ea507a`（工作区仅一个既定未跟踪产物 `task-back/baseline.sha`，无已跟踪改动）
- 需求范围：1.1–1.4、2.1–2.5、3.1–3.4、4.1–4.4、5.1–5.5（共 22 条）

## 1 证据有效性

| 项 | 实测 |
| --- | --- |
| `task-back/validate-full.log`（规范路径，4.3 落盘） | 1145 行：首行 `RC=0 失败清单=无`、第 2–5 行为 `# command: pnpm check:all` 与来源说明、第 6–1144 行为 `impl-3.4.log` 全文逐字复制（`diff` 零差异）、末行 `0`（退出码） |
| `task-back/impl-3.4.log` | 1139 行；末段九项逐条 `ok`，末行 `check:all 通过（9 项）`；对应 `pnpm check:all` RC=0 |
| `logs/` 九条 step 日志 | `lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build` 齐全，逐条末行 `# exit: 0` |
| `check:repo` 覆盖 | `check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `dsh-ui-plus` 单包 | `logs/test.log`：`Test Files 10 passed (10)`、`Tests 105 passed (105)` |
| 失败清单 | 空 |

## 2 证据复用纪律（是否重跑）

- 3.4 证据生成时间 21:32（`impl-3.4.log` mtime）；HEAD 提交 `52ea507a` 21:38，其树含 3.4 当次改动的 3 个文件（`src/host/behaviors/config.ts`、两个测试文件）。`logs/` 九条为后续同内容复跑时被覆盖的本地工作日志（最新一次运行见 `task-back/followup-leftovers.log`），退出码同为 0。
- 新鲜度实测：`find packages docs README*.md scripts -newer task-back/impl-3.4.log -type f`（排除 `node_modules`、`lib`）**零命中**；`git status --porcelain` 仅 `?? task-back/baseline.sha`。证据产生后无代码改动，故**未重跑**全量套件（遵守「不得无改动重复跑全量」）。

## 3 覆盖矩阵（22 条需求 ID）

路径前缀 `packages/dsh-ui-plus/`；测试位给文件:行 + 用例名（简写）。

| ID | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 1.1 | `src/client/index.ts:39-61`（`apply` 只做字典 / 样式 / 设置卡；徽章模块整删） | `smoke.spec.ts:188`「默认配置下不碰会话头槽，注册项恰为设置卡一条」 | 满足 |
| 1.2 | 同上；`apply` 不触碰 `conversation.session.header.actions` 槽 | `smoke.spec.ts:188`（`headerSlotHits===0`、`injected` 仅配置槽）、`:216` 卸载后零残留 | 满足 |
| 1.3 | 同上；`src/client/index.ts:18` `inject` 与生命周期不含徽章 | `smoke.spec.ts:199`（总闸关闭零注入）、`:208`（不再走 `ctx.inject` 门控）、`:216`（卸载无残影） | 满足 |
| 1.4 | `src/client/index.ts:53-60`（只读 `configForms` 快照，无 `modelDirectories`/`remote` 读取） | `smoke.spec.ts:245`（缺两服务不抛错）、`:259`（快照未就绪回落默认值） | 满足 |
| 2.1 | `src/client/settings/ui-plus-fields.ts:11-19`（恰一项 `enabled`）；`ui-plus-settings-card.tsx:23-79` | `register.spec.ts:258`「配置页只渲染 enabled 一行，且没有选择控件」；`register-render.spec.ts:156`「恰一行开关…无选择控件」 | 满足 |
| 2.2 | `src/client/i18n/index.ts:12-54`（7 个徽章 / 复制播报键已删，zh/en 各 7 键） | `locales.spec.ts:37/43/57`（KEY 与 zh/en 双侧无徽章键、文案无徽章口径）、`:64`（zh/en 键集互等）；`ui-plus-settings-card.spec.tsx:177`（卡内无徽章行与文案） | 满足 |
| 2.3 | `src/client/settings/ui-plus-settings-card.tsx:48-50`（`useEffect`→`setUiPlusStylesEnabled`）；`src/client/behaviors/styles.ts:20,33` | `ui-plus-settings-card.spec.tsx:289/298`（样式只跟已保存值）；`styles.spec.ts:74-139`（开 / 关 / 幂等） | 满足 |
| 2.4 | `src/shared/config.ts:15`（`CONFIG_DEFAULTS={enabled:true}` 唯一真源）；卡片 `:36-40` 缺键回落 | `config.spec.ts:46`（默认 true）、`:58`（显式 false round-trip 保留）；`ui-plus-settings-card.spec.tsx:161`（恢复默认态）；`smoke.spec.ts:259` | 满足 |
| 2.5 | 单字段布局由共享配置页承接；`ui-plus-settings-card.tsx:55-79` 只遍历一行 | `register-render.spec.ts:156`（恰一行、无破损）、`:172`（页脚恰一枚保存行）；`ui-plus-settings-card.spec.tsx:145` | 满足 |
| 3.1 | `src/shared/config.ts:9-20`（`ConfigValues`/`Config` 仅 `enabled`）；`src/host/behaviors/config.ts:9-14` | `config.spec.ts:26`（值面键集恰 `enabled`）、`:34`（schema 根 dict 键集一致）；`ui-plus-fields.spec.ts:32/74` | 满足 |
| 3.2 | 同 3.1；schemastery 非 strict 解析不声明 `modelBadge` | `config.spec.ts:67/74`（三个历史取值与任意非法值均解析成功且 `enabled` 不变） | 满足 |
| 3.3 | 无迁移路径；`src/client/index.ts` 不写配置、不提示 | `config.spec.ts:81`（解析不改写入参）、`:87`（输出保留残留键原值、不进入值面）；`smoke.spec.ts:147`（正常挂载无错） | 满足 |
| 3.4 | `src/client/index.ts:53`（`configForms.get(NS)` 快照）；`ui-plus-settings-card.tsx:36-48` | `register.spec.ts:272`（未编辑不写）、`:286`（保存写入 `enabled` 双向）；`ui-plus-settings-card.spec.tsx:289` | 满足 |
| 4.1 | `locale/zh.json`、`locale/en.json`（`meta.description`）；`package.json:5` description | `locale-meta.spec.ts:26/34`（中英描述逐字）、`:42`（`package.json` 与 en 逐字相等）；`locales.spec.ts:57` | 满足 |
| 4.2 | `README.md`、`README.en.md`（79 行对 79 行，标题层级一一对应；配置段只列 `enabled`） | `check:repo` docs 段（双语 README 骨架 / 围栏门禁）随 `check:all` 全绿 | 满足 |
| 4.3 | `README.md:53` 配置表仅 `enabled` 一行；`docs/limits/ui-plus.md`（版本行 + 仅样式修正口径、三条徽章限制行已删） | `check:repo` docs / limits 段随 `check:all` 全绿（R-DOCS-19 三节骨架） | 满足 |
| 4.4 | `docs/projects/内部契约-ui-plus.md`（仅样式修正 + 旧键不参与读取）、`docs/projects/配置页整包配置槽契约.md:32`、`README.md:15`/`README.en.md:15`、`packages/dsh-plugin-shared/README.md:81` / `README.en.md:81`（消费文件列改指 `tests/smoke.spec.ts`、处数 4→3） | `check:repo` shared 段 `R-PKG-33` 等集判据随 `check:all` 全绿 | 满足（口径按门禁实况，见 §7-1） |
| 5.1 | `packages/dsh-ui-plus/assets/screenshots/overview.png`（1280x800 / 139246 B，sha256 `2dacee71…`） | 本回合直接读图复核：画面为真实宿主插件详情页，配置区只有「启用侧栏样式修正」一行，无模型徽章、无「显示模型徽章」行 | 满足 |
| 5.2 | `screenshots.json`（`{ "screenshots": ["assets/screenshots/overview.png"] }`，条数 1、路径有效） | `check:repo` packages 段 `R-PKG-17` 截图清单判据随 `check:all` 全绿 | 满足 |
| 5.3 | 六处同为 `0.17.0`：`package.json:3`、`src/version.ts:11`、`tests/version.spec.ts:22`、`README.md:5`、`README.en.md:5`、`docs/limits/ui-plus.md:3` | `version.spec.ts:12/17/21`（helper + 双保险 + 防误升降） | 满足 |
| 5.4 | 全包类型检查 / 测试 / 构建 | `logs/typecheck.log`、`logs/test.log`、`logs/build.log` 均 `# exit: 0`；`pnpm check:all` 9/9 `ok` | 满足 |
| 5.5 | 全仓清扫（见 §6） | `ui-plus-fields.spec.ts:74`（源码面禁词）、`locales.spec.ts:37-59`（字典面禁词）、`smoke.spec.ts:196`（退役注册项守卫） | 满足 |

## 4 跨任务一致性核对

| 契约 | 实现 | 测试 | 文档 | 结论 |
| --- | --- | --- | --- | --- |
| 配置键集 = `enabled` | `src/shared/config.ts:15`；`src/host/behaviors/config.ts:12-14` | `config.spec.ts:26` | `内部契约-ui-plus.md` §2「Host schema 单键 `enabled`」；包 README 配置表 1 行；`配置页整包配置槽契约.md:32` | 一致 |
| 设置卡单字段 | `ui-plus-fields.ts:11-19`；`register.ts:34` 传 `fields: UIPLUS_FIELDS` | `ui-plus-fields.spec.ts:32`；`register.spec.ts:258` | `内部契约-ui-plus.md` §2「字段表恰一项」 | 一致 |
| 版本 `0.17.0` 六处 | 见 5.3 行 | `version.spec.ts:21` | 两份 README 版本行 + limits 第 3 行 | 一致 |
| 共享使用方清单 | `shared/README{,.en}.md:81` 消费包列为 `dsh-git-worktree`，消费文件列为 `packages/dsh-git-worktree/src/client/index.ts`、`packages/dsh-git-worktree/tests/client/client-index.spec.ts` 等 2 处 | `R-PKG-33` 按「src+tests 值导入集合 == 清单消费包列」等集判定（`scripts/check-repo.mjs:3015-3053`） | 同左 README | 一致（遗留收口 `d98533f7` 消除旧偏差，见 §7-1） |
| 文档口径（只描述样式修正） | 包 README 中英、limits、内部契约、配置槽契约、根 README 包表、locale meta、`package.json` description | `locale-meta.spec.ts:26-45` | 同左 | 一致 |

另：`src/client/behaviors/styles.ts` 的选择器、几何与 `enabled` 语义零改动（`git diff 043d9d5b..HEAD` 未触及该文件）；共享包 `src/**` 与 `scripts/**` 零改动，符合 design 的 Out of Boundary。

## 5 设计端到端对齐（组件与契约的代码落点）

| design.md 组件 | 代码落点 | 结论 |
| --- | --- | --- |
| 配置值面与 host schema | `src/shared/config.ts:9-20`、`src/host/behaviors/config.ts:9-14` | 有落点 |
| Client 入口 | `src/client/index.ts:15/18/39-61` | 有落点（`inject` 三服务不变、无徽章链） |
| 设置字段表与设置卡 | `ui-plus-fields.ts:11-19`、`ui-plus-settings-card.tsx:23-79`、`register.ts:31-36` | 有落点 |
| Locale 字典 | `src/client/i18n/index.ts:12-54`（7 键，zh/en 严格同集） | 有落点 |
| 文档与显示元数据 | 包 README 中英、`docs/limits/ui-plus.md`、`docs/projects/内部契约-ui-plus.md`、`配置页整包配置槽契约.md`、根 README 中英:15、共享 README 中英:81、`locale/*.json`、`package.json:5` | 有落点 |
| 截图资产 | `assets/screenshots/overview.png` + `screenshots.json` | 有落点 |
| 测试套件 | 10 个测试文件 / 105 用例（`logs/test.log`） | 有落点 |

Removed Files 核对（`find` 实测文件树）：`src/client/badge/{model-badge.tsx,contracts.ts,provider-display.ts,badge.module.css}`、`tests/client/badge/{contracts.spec.ts,model-badge.spec.tsx,provider-display.spec.ts}`、`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx` **均不存在**；`tests/stubs/ui-primitives.ts` 中 `SegmentedControl` 命中 0 次。

## 6 全仓残留检索（需求 5.5）

关键词 `modelBadge|model-badge|模型徽章|ModelBadge|显示模型徽章|badgeCopy|model badge`，范围 `packages/ docs/ README*.md scripts/`（排除 `node_modules`、`lib`、`.kiro/specs/**`、`docs/todo/**`、`docs/standards/07-客户端运行时与界面.md`）：

- `packages/dsh-ui-plus/src/**`、`locale/**`、`package.json`、两份 README、`docs/limits/ui-plus.md`、`docs/projects/**`、根 README、共享 README：**零命中**。
- 命中集中在 `packages/dsh-ui-plus/tests/**`（`smoke.spec.ts` 退役注册项守卫、`config.spec.ts` 残留键兼容、`locales.spec.ts` / `ui-plus-fields.spec.ts` 禁词与键集守卫），属 Implementation Notes 明许的字面量。
- 另有 `packages/dsh-git-worktree/**` 的 `badgeCopy*`：该 badge 是 git-worktree 自有的 worktree 徽章复制键，非本特性引入（该文件最后一次改动为 `87f7370f`，不在本 spec 的 9 个提交内），不属 ui-plus 能力残留。

## 7 记为偏差 / 限制（不改变 GO）

1. **共享使用方清单口径（需求 4.4 / design.md:159,332）——已由遗留收口消除**：原 3.2 因 `tests/smoke.spec.ts` 值导入共享槽名常量做零注入反断言而保留两包；遗留收口 `d98533f7` 将 smoke 改为只断言注入槽白名单（唯一引用共享常量 `PLUGINS_BUNDLE_CONFIG_SLOT`），共享 README 行改为仅 `dsh-git-worktree`（消费文件 2 处），`R-PKG-33` 通过，需求 4.4 与 design 字面口径已成立。详见 `task-back/followup-leftovers.md`。
2. **1.1 的「有模型选择信息」实机复核未做**：3.3 的隔离宿主无模型配置（`impl-3.3.md` §4 限制）。结构证据替代：徽章模块与测试整删（构建产物零徽章引用）、入口不注册会话头槽（`injected` 仅配置槽）、不读 `modelDirectories`/`ctx.remote` —— 徽章在任何模型信息下都无渲染路径，故判满足；实机直证可作为 4.2 运行时冒烟的可选补强。
3. **截图形态变更**：旧图为设计营销稿，本次替换为真实宿主 1280x800 截图（3.3 §87 已如实记录）。画面满足需求 5.1 的两项「不含」，但不再保留营销稿版式；若日后要求恢复营销稿形态需另立出稿流程。

## 8 结论

**GO**。22 条需求 ID 均有实现位与测试位（或门禁 / 人工复核位）且判定为满足；未满足需求 ID：**无**。跨任务契约在实现 / 测试 / 文档三处无实质矛盾；design.md 的七个组件与全部 Removed Files 在代码中均有落点或已按计划消失；全量门禁 9/9 绿、证据在代码零改动前提下有效。§7 所列限制中 §7-1 已由遗留收口消除，其余两项不构成需求未满足。
