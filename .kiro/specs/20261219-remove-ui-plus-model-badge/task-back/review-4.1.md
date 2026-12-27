---
STATUS: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/validate-full.md
---

## 变更摘要

独立复核 `task-back/validate-full.md`（HEAD `52ea507a`，工作区仅 3 个未跟踪产物，无已跟踪改动）：结论 **APPROVED**。

- 覆盖矩阵 22 条需求 ID 逐条有实现位与测试位；抽查 40 余处行号与用例名，与真实代码 / 测试逐一吻合（`it(` 行号全中），未见编造。
- 新鲜度独立成立：`packages/dsh-ui-plus` 三个 3.4 改动文件 mtime 21:30:55–21:31:07，早于 `impl-3.4.log`（21:32:20）；`find -newer` 零命中；`git status` 仅 `baseline.sha` + 本票两份产物。未重跑全量，合规。
- 门禁证据实读：`impl-3.4.log` 1139 行、末行「check:all 通过（9 项）」；`logs/` 九条逐条 `# exit: 0`；`dsh-ui-plus` 10 文件 / 105 用例，`check:repo 扫描 22 段 / 9 包`。
- 三项 documented 偏差均已如实披露（§7），且经独立核对为真；不改变 GO。仅一条非阻塞 Suggestion（证据出处表述）。

## 证据明细

### 1 机械检查（独立实测）

- **测试**：未重跑（遵守「无改动不重复跑」）。读证据：`logs/test.log:720` `Test Files 10 passed (10)`、`Tests 105 passed (105)`；`logs/{lint,fmt-check,check-repo,check-standards,check-gate,check-git,typecheck,test,build}.log` 末行均 `# exit: 0`；`impl-3.4.log` 末行「check:all 通过（9 项）」。
- **占位标记**：`packages/dsh-ui-plus/{src,tests}` 中 `TBD|FIXME|HACK|XXX|TODO` 命中 **0**。
- **密钥**：`src` 中密钥类字面量命中 **0**。
- **边界**：本票未改代码——`git status --porcelain` 仅 `baseline.sha`、`validate-full.md`、`impl-4.1.md`；`043d9d5b..HEAD` 对 `scripts/`、`docs/standards/`、`dsh-plugin-shared/src`、`dsh-figma-mcp` **零改动**，符合 spec 的 Out of Boundary。
- **RED**：N/A（校验类任务，无行为变更）。

### 2 覆盖矩阵抽查（与真实代码 / 测试对读）

- 实现位逐一命中：`src/client/index.ts:18`（inject 三服务）、`:39-61`（apply 只做字典 / 样式 / 设置卡）、`:53`（`configForms.get(NS)` 快照）；`src/shared/config.ts:9-20`、`:15`（`CONFIG_DEFAULTS`）；`src/host/behaviors/config.ts:9-14`（`enabledSchema`）；`ui-plus-fields.ts:11-19`（恰一项）；`ui-plus-settings-card.tsx:23/36-48/55-79`；`i18n/index.ts:12-54`（7 键，zh/en 同集）；`register.ts:34`（`fields: UIPLUS_FIELDS`）；`styles.ts:20/33`。
- 测试位逐一命中（`it(` 行号全中，用例名与矩阵描述一致）：`smoke.spec.ts:188/199/208/216/245/259`、`config.spec.ts:26/34/46/58/67/74/81/87`、`register.spec.ts:258/272/286`、`register-render.spec.ts:156/172`、`ui-plus-fields.spec.ts:32/74`、`ui-plus-settings-card.spec.tsx:145/161/177/289/298`、`locales.spec.ts:37/43/57/64`、`locale-meta.spec.ts:26/34/42`、`version.spec.ts:12/17/21`、`styles.spec.ts:74/139`。
- 门禁型测试位真实存在：`R-PKG-33`（`scripts/check-repo.mjs:3014-3056`，消费面含 `tests/`）、`R-PKG-17`（`scripts/check-repo.mjs:624-669`，`screenshots.json` 1–8 条与包内路径）、双语 README 骨架 / 围栏（`check-repo.mjs:4066-4260` 段，`R-DOCS-10/13/14/17/18`）。
- 版本 lockstep 六处实测同为 `0.17.0`（`package.json:3`、`src/version.ts:11`、`tests/version.spec.ts:22`、`README.md:5`、`README.en.md:5`、`docs/limits/ui-plus.md:3`）；`README.md` 与 `README.en.md` 各 79 行；`README.md:53` 配置表仅 `enabled` 一行。
- 截图：`overview.png` 1280x800 / 139246 B / `sha256 2dacee71…`，与报告逐字一致；独立读图确认为真实宿主插件详情页，配置区仅「启用侧栏样式修正」+「恢复默认」+ 开关 + 保存，无「显示模型徽章」行、无模型徽章；`screenshots.json` 为单条有效路径。
- Removed Files 九项实测均不存在；`tests/stubs/ui-primitives.ts` 中 `SegmentedControl` 命中 0。
- 残留检索（`packages/dsh-ui-plus/{src,locale,package.json,README*}`、`docs/limits/ui-plus.md`、`docs/projects`、根 README 中英、共享 README 中英）：零命中。

### 3 跨任务一致性与设计对齐

- design 的 7 个组件与 `validate-full.md` §5 的 7 行一一对应（`design.md:191-197`）；`Removed Files` 9 项一致。
- 共享使用方清单实况：`packages/dsh-plugin-shared/README.md:81` 保留 `dsh-git-worktree`、`dsh-ui-plus`，消费文件列指 `packages/dsh-ui-plus/tests/smoke.spec.ts 等 3 处`；`tests/smoke.spec.ts:10,113` 确以值导入 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 做零注入反断言。与 design.md:159/332、需求 4.4 的「仅 `dsh-git-worktree`」字面口径不一致，§7-1 已如实点名并挂 review-3.2 的控制器裁决。
- `styles.ts` 与共享包 `src/**` 自 `043d9d5b` 起零改动（`git diff --stat` 空），符合 spec 声明。

### 4 发现

1. **Suggestion（非阻塞，证据出处表述）**：`validate-full.md:22` 称 `logs/` 九条为「pre-commit 全量门禁下的重跑记录（21:38 起动）」，但实测 mtime 为 21:38:14–21:38:53，晚于 3.4 提交 `52ea507a` 的提交时间 21:38:13（pre-commit 只能先于提交完成）。实际形态应为「提交后同内容复跑」。**不影响结论**：`impl-3.4.log`（21:32:20）已覆盖同一棵树（改动文件最后写入 21:31:07），且复跑亦在 HEAD 干净树上产生 RC=0；建议后续把该句改成「提交后同内容复跑」，不再新增跑动。
2. **FYI（需求 4.4 的张力，已裁决）**：源码层已不再消费该槽名常量，测试层仍值导入。GO 依赖 review-3.2 的控制器裁决；本票 §7-1 披露完整、未掩盖。可选的彻底解（测试改字面量、README 只列 `dsh-git-worktree`）会削弱断言与真实槽名的耦合，不在本 spec 内做。
3. **FYI（行号粒度）**：个别引用为区段指代（如 `ui-plus-settings-card.tsx:48-50` 实为 48–51、`:23-79` 为卡内区段），不影响判读。
4. **FYI（1.1 结构证据）**：独立核验认可结构判定——徽章目录与三个测试文件整删、入口不注册会话头槽、不读 `modelDirectories`/`ctx.remote`，任何模型信息下都无渲染路径；「无模型配置的隔离宿主未做直证」已在 §7-2 披露。

### 5 结论

`validate-full.md` 的 22 条覆盖矩阵与真实代码 / 测试一致，未满足项「无」有据（唯 4.4 依赖已记录的裁决并在 §7 明列），三项偏差披露完整、均不构成需求未满足；证据在代码零改动前提下有效，`GO` 依据充分。**APPROVED**。
