---
STATUS: READY_FOR_REVIEW
TASK: 4.1 全量套件与覆盖矩阵
RC: 0（复用 3.4 证据，未重跑；`impl-3.4.log` 末行「check:all 通过（9 项）」，`logs/` 九条 step 日志末行均 `# exit: 0`，失败清单为空）
EVIDENCE: task-back/validate-full.md（结论 GO、22 条覆盖矩阵、跨任务一致性与设计对齐核对）；task-back/impl-3.4.log 与 logs/{lint,fmt-check,check-repo,check-standards,check-gate,check-git,typecheck,test,build}.log
---

## 变更摘要

- 未改产品代码、测试、文档、tasks.md，未创建提交；本票只产出校验报告与回执。
- 证据复用纪律：`impl-3.4.log`（21:32）后 `find packages docs README*.md scripts -newer impl-3.4.log` 零命中，`git status` 仅 `?? baseline.sha`；HEAD `52ea507a`（21:38）即含 3.4 当次改动的 3 个文件，`logs/` 九条为同内容 pre-commit 重跑（同 RC=0）→ 判定无代码改动，未重跑全量。
- 证据有效性：`check:repo 通过（22 段 / 9 包）`；`dsh-ui-plus` 10 个测试文件 / 105 用例全过；九项 step 日志退出码全 0。
- 覆盖矩阵：22 条需求 ID 逐条给实现位（文件:行 / 符号）与测试位（文件:行 + 用例名），未满足项 **无**。
- 跨任务一致性：配置键集 `enabled`、单字段设置卡、`0.17.0` 六处、文档口径四处无矛盾；共享使用方清单按 `R-PKG-33` 门禁实况（源码层已不消费，`tests/smoke.spec.ts` 保留反断言导入）如实登记。
- 设计对齐：design 七个组件全部有代码落点；Removed Files 九个文件实测均不存在；`ui-primitives.ts` 中 `SegmentedControl` 零命中。
- 残留检索：ui-plus `src/**`、`locale/**`、`package.json`、双 README、limits、`docs/projects/**`、根 README、共享 README 零命中；命中仅在 tests 守卫与 git-worktree 自有 `badgeCopy*`。
- 人工复核 5.1：本回合直接读取 `assets/screenshots/overview.png`（1280x800），配置区仅「启用侧栏样式修正」一行，无模型徽章与「显示模型徽章」行。
- 结论：`GO`。三项记为偏差 / 限制（共享清单口径、1.1 无模型实机复核、截图形态变更），均不构成需求未满足。

## 证据明细

### 1 证据有效性与新鲜度

- `task-back/impl-3.4.log`：1139 行，末段九项逐条 `ok`，末行 `check:all 通过（9 项）`。
- `logs/` 九条：`lint` / `fmt-check` / `check-repo` / `check-standards` / `check-gate` / `check-git` / `typecheck` / `test` / `build`，逐条末行 `# exit: 0`；`check:repo` 段内文 `check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- `logs/test.log`：`packages/dsh-ui-plus` 10 文件 / 105 用例全过（locale-meta 5、config 13、version 3、styles 19、locales 13、ui-plus-fields 15、smoke 12、register-render 4、register 8、settings-card 13）。
- 新鲜度：`find packages docs README.md README.en.md scripts -newer task-back/impl-3.4.log -type f`（排除 `node_modules`、`lib`）零命中；`git status --porcelain` 仅 `?? task-back/baseline.sha`；`git log -3` 显示 3.4 提交后无新提交。

### 2 覆盖矩阵与判定

- 全文见 `task-back/validate-full.md` §3（22 行表格）与 §4（契约三处一致）、§5（组件落点）、§6（残留检索）。
- 关键实现位：`src/shared/config.ts:9-20`、`src/host/behaviors/config.ts:9-14`、`src/client/index.ts:18,39-61`、`src/client/settings/ui-plus-fields.ts:11-19`、`src/client/settings/ui-plus-settings-card.tsx:23-79`、`src/client/settings/register.ts:31-36`、`src/client/i18n/index.ts:12-54`、`src/client/behaviors/styles.ts:20,33`。
- 关键测试位：`tests/smoke.spec.ts:188/199/208/216/245/259`、`tests/host/behaviors/config.spec.ts:26/34/46/58/67/74/81/87`、`tests/client/settings/register.spec.ts:258/272/286`、`register-render.spec.ts:156/172`、`ui-plus-fields.spec.ts:32/74`、`ui-plus-settings-card.spec.tsx:145/161/177/289`、`locales.spec.ts:37/43/57/64`、`locale-meta.spec.ts:26/34/42`、`version.spec.ts:12/17/21`、`styles.spec.ts:74-139`。

### 3 版本 lockstep 六处（5.3）

- `packages/dsh-ui-plus/package.json:3`、`src/version.ts:11`、`tests/version.spec.ts:22`、`README.md:5`、`README.en.md:5`、`docs/limits/ui-plus.md:3` 均为 `0.17.0` / `v0.17.0`；无 `0.16.0` 残留。

### 4 人工复核（5.1）

- 直接读取 `packages/dsh-ui-plus/assets/screenshots/overview.png`（1280x800，139246 B，sha256 `2dacee71…`）：画面为真实宿主插件详情页，配置区只有「启用侧栏样式修正」一行（含「恢复默认」与开关），无「显示模型徽章」行、无模型徽章元素。
- `screenshots.json` 未改：`{ "screenshots": ["assets/screenshots/overview.png"] }`（条数 1、路径有效）。

### 5 偏差 / 限制（不影响 GO）

- 共享使用方清单：`packages/dsh-plugin-shared/README.md:81` / `README.en.md:81` 保留 `dsh-ui-plus` 于消费包列、消费文件列改指 `tests/smoke.spec.ts`、处数 4→3；`R-PKG-33` 消费面含 `tests/`，design.md:159/332 与需求 4.4 的「仅 `dsh-git-worktree`」字面写法必红。3.2 按控制器裁决执行，review-3.2 §2 有完整依据。
- 1.1「有模型选择信息」实机复核未做（3.3 隔离宿主无模型配置，见 `impl-3.3.md` §4 限制），以「构建产物零徽章引用 + 会话头槽零注册 + 不读模型目录」结构证据判定满足。
- 截图由设计营销稿改为真实宿主截图（3.3 §87 已记录），满足 5.1 的两项「不含」，但不再保留营销稿版式。
