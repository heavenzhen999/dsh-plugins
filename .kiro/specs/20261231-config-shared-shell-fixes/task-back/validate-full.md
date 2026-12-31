RC=0 ｜ 失败清单=无

# 特性级校验（任务 7.1 · 20261231-config-shared-shell-fixes）

> HEAD：`79daebe`（特性内最后一次代码改动为 `4f73ca4` 任务 5，此后仅证据/文档提交）
> 证据时间：2026-12-31 22:00–22:05 +08:00 ／ 工作区：独立任务 worktree `worktree/auto-84ccc78b`（base `6df4c53`）
> 全量日志：`task-back/validate-full.log`（与 `tmp/20261231-config-shared-shell-fixes/validate-full.log` 同内容；本文件即 V1/V2 与逐任务评审共用的唯一全量证据）

## 1 机械检查

| 项 | 命令 | 结果 |
| --- | --- | --- |
| 全量门禁（含全量测试套件、typecheck、build、lint、fmt、各仓规则） | `pnpm check:all` | **RC=0，15/15 项通过**；9 个包共 307 个测试文件 / 6270 例全过（shared 22/329、figma-mcp 21/489、cost-panel 90/2142、open-design-mcp 24/295、open-in-editor 40/777、prompt-hub 33/759、session-notification 24/457、ui-plus 9/105、git-worktree 44/917） |
| 运行时启动冒烟（8 插件真 boot，临时 DSH_HOME 隔离） | `pnpm smoke`（PATH 带 dsh CLI） | **RC=0**：8 个 bundle 包产物齐全、8 条目均在 roster、服务已启动且**零未激活条目**、HTTP 根路径 303；日志见 `tmp/20261231-config-shared-shell-fixes/smoke.log` |
| 隔离实例页面实测（改动后） | 见 `task-back/verify-geometry.md`、`task-back/verify-geometry-7pages.md` | 8 页在 127.0.0.1:3083 隔离实例上实测：SC-3 分隔线两侧 U=L=12.00（基线 18.00/12.00），其余七页 ΔA=0.00；含 B 的三页 ΔB=0.00（其余四页 B=n/a） |
| TBD/TODO/FIXME/HACK/XXX | 对改动面源码/测试/文档 grep | CLEAN（0 命中） |
| 硬编码密钥 | 对改动面 grep `password=/api_key=/secret=/token=` | CLEAN（仅既有变量名 `token`/`secret`，非硬编码凭据） |

## 2 需求覆盖矩阵（17 条验收标准）

| 需求 | 实现位 | 测试位 / 证据位 |
| --- | --- | --- |
| 1.1 无文案不渲染提示位、不占纵向间距 | `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:302-328`（`hintText === ''` 不建 `hintNode`） | `settings-field-row.spec.tsx:938`「无提示文案的自绘形态不建提示位节点」；`session-notification/tests/.../settings.spec.tsx:401,532`（九字段零提示位节点）；`task-back/verify-geometry.md`（音量行 18.00→12.00） |
| 1.2 有文案仍渲染、类为宿主 hint | 同文件 `:303-327`（类仍 `host.hint`） | `settings-field-row.spec.tsx:957`「有提示文案…仍渲染、类为宿主 hint 角色」 |
| 1.3 非法/不可用态照旧 | 同文件 `:302`（`invalid ? labels.invalid : hint`）、`reasonTextOf`（不可用原因键） | `settings-field-row.spec.tsx:976`「非法态必带文案…类切到宿主非法态角色」、`:1031`、既有不可用态用例 |
| 1.4 分隔线两侧留白相等 | 共享字段行提示位判据（同上；未改 CSS/其它几何） | `task-back/verify-geometry-baseline.md`（18.00 / 12.00）与 `task-back/verify-geometry.md`（U=L=12.00）；`docs/todo/20261228-配置页面板收口遗留项.md` 2.1 收口条 |
| 1.5 有文案字段行几何不变 | 判据只影响空文案壳 | `task-back/verify-geometry-7pages.md`（七页 A 逐项 Δ=0.00；其中三页含 B 的 17.25→17.25，其余四页 B 为 n/a）；`settings-field-row.spec.tsx` 全量 329 例 |
| 2.1 测试过程写入口 0 次 | `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx:374-381` helper | `integration-save.spec.tsx` 成功 `:556/:574`、失败 `:588/:594` 两分支各调一次；`impl-5.log` 注入复核 |
| 2.2 已保存配置逐字段不变 | 同 helper `:380`（`scope.saved` 与点「测试」前快照 `toEqual`） | 同上两分支 |
| 2.3 失败信息给出写入次数 | 同 helper `:377-379`（集合长度断言带实际条数） | `impl-5.log` 注入后 `配置写入次数: expected 1 to be +0` |
| 2.4 成功/失败两分支各一次 | 两既有用例各调用同一 helper | `integration-save.spec.tsx:574`、`:594` |
| 2.5 既有断言不回退、客户端源码不改 | `integration-save.spec.tsx` diff 纯新增 17 行；客户端源码零改动 | `pnpm -C packages/dsh-figma-mcp test` 489 例全过；`review-5.md` |
| 3.1 可编辑形态六种（含滑块） | `config-field-specs.spec.ts` `EDITABLE_FIELDS` 六项（`:42`） | `config-field-specs.spec.ts:64`、`:250` 标题改为「六种（含滑块）」，断言与规格对象未动 |
| 3.2 遗留字段与不实注释移除 | `action-row.tsx:24-40`（inline 分支无 `title`，split 分支必填 `title` 保留）；`:80-102` 渲染分支 | `action-row.spec.tsx:78` 编译期负例（`@ts-expect-error`）+ split 分支标题渲染断言；`pnpm -C packages/dsh-plugin-shared test` 329 例 |
| 3.3 三形态对齐有直接证据 | switch 控件无宿主字段类（`settings-field-row.tsx` 既有 `css.switchEnd`）；`docs/limits/plugin-shared.md:57` 补分句 | `settings-field-row.spec.tsx:1049`「开关形态：控件只挂共享定位类，不挂宿主字段类」；`:1037` 滑块宿主字段类；select/textarea 既有 `host.input` 断言；几何读数见 verify 两档 |
| 3.4 不符实现表述零残留 | `verify-text.md` 两组检索声明根下 0 命中；两豁免档按基线逐字不变 | `task-back/verify-text.md`（命令原文、排除清单、前后读数） |
| 4.1 旧口径处置留痕（保留现状+依据） | `docs/todo/20261228-配置页面板收口遗留项.md:28`（旧口径留痕条） | 同档 2.1 收口条 + `review-6.3.md` |
| 4.2 他 spec 已批准产物不变 | 未触达：`git diff 6df4c53..HEAD -- .kiro/specs/20261215-config-page-form-revision .kiro/specs/20261219-config-page-panel-refine` 为空 | 同左；`git status --porcelain` 干净 |
| 4.3 若修订则回原 spec 流程 | 裁决为保留现状，未产生修订 | `docs/todo/20261228-配置页面板收口遗留项.md` 2.1、`design.md` Decisions |

未满足项：**无**。

## 3 跨任务一致性核对

- **同一契约三处表述一致**：提示位存在 ⇔ 最终文案非空（实现 `settings-field-row.tsx:302-304`；测试 `:938/:957/:976` 与消费包 `:401/:532`；文档 `docs/limits/plugin-shared.md:57` 开关控件来源分句与 `docs/todo/20261228-配置页面板收口遗留项.md:26` 收口结论）。
- **形态数量**：实现六项 `EDITABLE_FIELDS`、用例标题两处「六种（含滑块）」、`verify-text.md` 零残留读数一致。
- **动作行字段面**：`action-row.tsx` inline 分支无 `title`，类型负例（编译期）与 3 处调用点（cost-panel inline 不传 title；figma/open-design split）一致。
- **几何**：基线（改动前 18.00/12.00）→ 6.1（12.00/12.00）→ 6.2（七页 Δ=0.00）→ 登记档 2.1 以同一判读口径 U=A、L=B−实测线宽−4.25 引用，读数互相闭合。
- **任务依赖**：3.3/4.1/4.2 完成后 4.3 检索；2 基线在 3.1 之前落盘；6.1/6.2 在 3.1 落地并重建产物后实测；6.3 引用 6.1/6.2 证据。

## 4 设计端到端对齐核对

- `design.md` Architecture：提示位判据落在自绘字段壳 `nativeFieldOf`，宿主值字段（text/number）路径未动；依赖方向仍为 卡片 → 字段行 → 自绘字段壳 → 宿主字段类借用/宿主样式表，无反向依赖。
- System Flows：文案为空 → 不建节点（壳内只剩标签与控件）；非空 → 建节点；非法态类切 `host.invalid`、不可用态文案取原因键；布尔 `title` 仍按非空条件（`:240` 未动）——逐条与代码对应。
- Components：动作行 inline 分支删除 `title`、split 仍必填；Figma 测试 helper 复用既有 `ScopeHarness`（未新建 spy、未改客户端源码）；`docs/limits/plugin-shared.md` 分句补齐。
- File Structure Plan：实际修改文件与 Modified Files 表逐项一致（见 §5）；仅 task-back 证据与 `docs/todo/20261228` 收口条为设计声明的证据/登记面。
- Decisions：4.1 保留现状在登记档 2.1 留痕；3.3 三层证据（switch 类归属断言 + 限制档分句 + 人工实测读数）齐备。
- Risks 中的回退/负向有效性：Figma 注入写入复核已做并撤销（`impl-5.log`）；共享包变异复核由 `review-3.2.md` 记录。

## 5 边界审计

- 基线 `6df4c53..HEAD` 改动面（代码/文档，共 9 个）：
  1. `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`
  2. `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx`
  3. `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx`
  4. `packages/dsh-plugin-shared/tests/client/components/settings/action-row.spec.tsx`
  5. `packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts`
  6. `packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx`
  7. `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx`
  8. `docs/limits/plugin-shared.md`
  9. `docs/todo/20261228-配置页面板收口遗留项.md`
  另加本 spec 的 `tasks.md` 与 `task-back/**/*.md` 证据文件（`.log` 与 `tmp/**` 截图不入库）。
- Out of Boundary 零触碰：宿主字段组件/样式表、八包配置页版式与 CSS、`20261215-config-page-form-revision`、`20261219-config-page-panel-refine`、`docs/todo/20261231-todo项状态汇总.md`（N-01/N-14/N-16 留给主控回填）均未改。
- Allowed Dependencies 未新增：无新依赖、无新模块、无新字段形态/配置项。
- Revalidation Triggers：未触发（宿主字段类借用面未改、字段行未新增形态、Figma 写入模型未变、inline 无真实 `title` 调用方）。
- 阻塞任务：无 `_Blocked:_`；tasks.md 无 Implementation Notes 待处理项。

## 6 结论

- DECISION: **GO**
- OWNERSHIP: LOCAL ｜ UPSTREAM_SPEC: N/A ｜ BLOCKED_TASKS: 无
- 说明：全部 17 条验收标准有实现位与机械/实测证据；全量门禁 15/15、启动冒烟、隔离实例 8 页实测均通过；无未满足需求 ID；无边界溢漏。

退出码：0
