---
STATUS: APPROVED
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 4.3
- MECHANICAL_RESULTS:
  - Tests: PASS（`node scripts/check-repo.mjs docs limits` RC=0；`node scripts/check-repo.mjs spec` RC=0；`git diff --check` RC=0）
  - TBD/TODO grep: CLEAN（7 份改动文档零命中）
  - Secrets grep: CLEAN（无新增凭据模式）
  - Static checks: PASS（文档任务按任务卡校验命令）
  - Boundary: WITHIN（仅 7 份目标文档：三包 README 与四份 limits；未改版本号 / 规则文档 / 其它包 / 源码 / 测试 / `tasks.md`）
  - Boundary audit: CLEAN（`git status --porcelain` 仅 7 份 `M` + 未跟踪 `task-back/baseline.sha` / `task-back/impl-4.3.md` / `task-back/review-4.3.md`；未提交）
  - RED phase: N/A（文档口径同步）
- FINDINGS:
  1. [FYI] 上一轮 4 项全部就地修正并核对源码：`docs/limits/plugin-shared.md:24` 已删猜测性后果，改为 `split` 必填字段属类型层约束、无运行期缺省兜底（`action` 缺失时 `actionButton` 访问 `action.disabled` 抛错，`action-row.tsx:66-79`）；`:25` 改为 `borrowFieldClasses` 借不到返回 `{}`（`host-field-classes.ts:48-60`），只影响字段壳 / 标签 / 说明回退，滑块控件 / 读数 / 复位走共享样式与 `SettingsResetButton`（`settings-field-row.tsx:237-261,416-441`），`min` / `max` 为 `SliderFieldSpec` 类型必填（`config-field-specs.ts:25-31`）；`:33` 已改为布尔 / 下拉 / 滑块 / 多行四种形态并写明宿主 `Switch` / 原生 `select` / `input[type="range"]` / `textarea`；`packages/dsh-figma-mcp/README.md:133` 已写明未测试说明仅在首读在飞时显示，读数落定后即使未测试也按桥档显示四档档位句（`connection-view.ts:25-41`、`connection-view.spec.ts:108-165`）。
  2. [FYI] 全 7 份文档扫描旧术语（状态段 / 状态徽章 / 配置原文 / 同步入口 / 结果详情 / 独立试听行 / 三段旧结构）：命中的仅为否定句（如「不另设状态段或状态徽章」「不显示可编辑的配置原文…或『同步』入口」）或新语义，无新旧两套口径、无补丁段；open-design 与声音提醒的测试 / 保存流程、共享件契约描述均与源码核对一致。
- REMEDIATION: N/A
- SUMMARY: 7 份目标文档的配置页现状、测试 / 保存流程与共享件契约描述已与三屏及共享源码一致，上轮 4 项整改全部落实，边界与门禁干净，批准。

## 核对明细

### 1. 范围与边界
- `git diff --name-only`：仅 7 份目标文档；`git diff --numstat` 合计 65 insertions / 47 deletions，无其它 tracked 改动。
- `git status --porcelain`：仅上述 7 份 `M` 与未跟踪 `task-back/baseline.sha`、`task-back/impl-4.3.md`、`task-back/review-4.3.md`；HEAD 仍为 `e734ed56`，未提交。
- 版本号未变（四份 limits 与三包 README 的 `v0.16.0` 保持）；未改 `docs/standards/**`、`scripts/**`、`docs/门禁规范.md`、`docs/规范维护.md`、其它包、源码、测试与 `tasks.md`。

### 2. 上轮问题逐条核验
- `docs/limits/plugin-shared.md:24`：与 `action-row.tsx:21-43,66-79,91-113` 一致；`split` 必填字段属类型层约束，`action` 缺失抛错误已按源码写明。
- `docs/limits/plugin-shared.md:25`：与 `host-field-classes.ts:36-61`、`settings-field-row.tsx:157-167,237-261,416-441`、`config-field-specs.ts:25-31,71-97`、`host-field-classes` 六角色借用面一致；`:33` 的回退范围同步限定为下拉 / 多行控件，不借用宿主输入类的滑块与读数仍走共享样式，两处无矛盾。
- `docs/limits/plugin-shared.md:33`：四形态（`boolean` / `select` / `slider` / `multiline`）与 `settings-field-row.tsx:62,152-154,207-275` 一致；滑块控件与读数说明与 `:237-261` 一致；复位按钮在 `:416-441` 对全部形态走共享 `SettingsResetButton`。
- `packages/dsh-figma-mcp/README.md:132-136`：取句优先级、首读在飞未测试说明、读数落定后四档桥档句、结果保留到下一次测试或重新进入页面，与 `connection-view.ts:25-41,44-85` 及 `figma-mcp-settings-card.tsx:34-83`、`connection-view.spec.ts:108-165` 一致。

### 3. 其余文档复核
- `packages/dsh-open-design-mcp/README.md`、`docs/limits/open-design-mcp.md`：配置页两段结构、取句优先级、测试先 `/detect` 再以最新配置格式化体发 `/test`、保存前 `prepareSave` 读最新 `rawConfig` 成功写入 / 失败跳过并在描述行显示失败句、旧 `probe-result` 与旧句键清理，与 `open-design-mcp-settings-card.tsx`、`connection-view.ts`、`card-model.ts`、`save-gate.ts`、`register.ts`、`routes/test.ts`、`status.ts` 一致。
- `packages/dsh-session-notification/README.md`、`docs/limits/session-notification.md`：音量共享滑块 0–100 / 读数 `%` / 恢复默认 / 拖动只改草稿保存才写入 / 无说明句 / 无独立试听行，三事件行开关 +「试听」「上传」同排、一步式上传、失败行内 `role="status"` 不落库，与 `notifications-section.tsx:27-44,96-283`、`shared/config.ts` 一致；未把未实现的上传中态写成已实现。
- `packages/dsh-figma-mcp/README.md`、`docs/limits/figma-mcp.md`：配置节顺序（启用字段 → 连接测试操作行 → 使用前置提示块最下面且保存前）、无状态段 / 徽章 / 段落标题，与 `figma-mcp-settings-card.tsx:85-134`、`docs/limits/figma-mcp.md` 四态与失效后果一致。

### 4. 门禁复跑
- `node scripts/check-repo.mjs docs limits` → RC=0（扫描 2 段 / 9 包通过）。
- `node scripts/check-repo.mjs spec` → RC=0（扫描 1 段 / 9 包通过）。
- `git diff --check` → RC=0。
