---
STATUS: DONE
TASK: 12.1
RC: 0
EVIDENCE: task-back/validate-full.md; task-back/logs/final-check-all.log; task-back/logs/final-timeout-probe.log; task-back/logs/final-timeout-probe-5s.log; task-back/logs/full-suite.log; task-back/logs/full-suite-rerun.log; task-back/logs/full-suite-run3.log; task-back/logs/t121-typecheck.log; task-back/logs/t121-scan-req4-zero-hits.log; task-back/logs/t121-scan-req5-tiers.log
NOTE: 首轮读数落 `MANUAL_VERIFY_REQUIRED`（11.3 未执行、套件 5s 超时抖动、11.1/11.2/12.2 三处过时项）；lead 裁定四项处置后重判为 `GO`——`pnpm check:all` 的 test 段一次跑绿（275 文件 / 5730 用例）、四屏实机全核过、需求子句就地改写、文档缺件归 10.4。
---

# 回执：12.1 全量套件与覆盖矩阵

## 结论

- **结论门：`GO`**。首轮的三条阻碍已按 lead 裁定逐条收口：① `task-back/manual-T31.md` 已执行，四屏全部核过（核出的箭头命中区缺陷已修并复测）；② 全量套件一次跑绿（run4，275 文件 / 5730 用例），并发超时按裁定把默认值改到 20s 并单独成提交；③ 需求 11.1 / 11.2 的过时子句就地改写为现行产品口径，12.2 的文档缺件就地改写并记在 10.4 名下。
- **覆盖矩阵 60/60 逐条给出实现位与测试位**（全文在 `task-back/validate-full.md` §1），其中 `满足` 60 条。
- **未满足 / 缺件（点名 ID）**：无阻塞项；保留两条非阻塞读数差异（并发超时已处置；5.1 的 bool/select/multiline 无字号声明归 D-05）。
- **跨任务一致性**：七条契约（槽 key = 包名 / 命名空间 = profile 条目 id / 无 `order` / 一份共享样式 / 字号档位 / 版本号 / 聚合口径）在实现、测试、文档三处**无矛盾**。
- **design.md 端到端对齐**：设计点名的 16 项组件/契约在代码中**均有落点**（清单见 §4.1）；首轮列出的 4 处文档落后已按裁定就地回写（新增共享卡工厂与 `contracts/config-scope.ts`、ui-plus 字段表文件名、`:root` 刻度口径），清单见 `validate-full.md` §4.2。

## 全量套件读数

| 跑次 | 命令 | RC | 失败清单 | 合计 |
| ---- | ---- | -- | -------- | ---- |
| run1 | `pnpm -r test` | **1** | `dsh-cost-panel tests/behaviors/scaffold.spec.ts:9`「name is cost-panel」`Test timed out in 5000ms` | 该包 `82 passed / 1 failed`（文件）、`2068 passed / 1 failed`（用例）；`pnpm -r` 首败中断 |
| run2 | `pnpm -r test`（同命令） | **0** | 无 | 9 包：**275 个测试文件 / 5730 条用例**全绿 |
| run3 | `pnpm -r test`（同命令） | **1** | `dsh-cost-panel tests/behaviors/instances-integration.spec.ts:332`「创建：响应回声新实例…」`Test timed out in 5000ms` | 该包 `82 passed / 1 failed`、`2068 passed / 1 failed` |
| run4（最终） | `pnpm check:all` 的 test 段（同一条 `pnpm -r test`） | **0** | 无 | 9 包：**275 个测试文件 / 5730 条用例**全绿（默认超时 20s 后的一次读数） |
| 定位 A | `pnpm -C packages/dsh-cost-panel test` | **0** | 无 | `83 文件 / 2069 用例`全绿，12.7s |
| 定位 B | `pnpm exec vitest run tests/behaviors/scaffold.spec.ts` | **0** | 无 | `16 用例`全绿，`import 21ms` |

归因与处置：三次红都是「9 包并发 + 该包 83 文件 / 2069 用例」负载下 `transform 62s / import 72s` 吃满默认 `testTimeout: 5000`；单包单跑 12.7s 全绿。本票首轮只读、把不一致如实记为阻碍；lead 裁定后由共享工厂把默认值改为 20s（提交 `54c9897f`），探针（6.2s 不写显式超时）默认通过、`--testTimeout=5000` 时红，run4 即为改后的全量读数。

其它读数：`pnpm -r typecheck` **RC=0**（9 包，无 `error TS`）；`scan-tiers.mjs --all` **RC=0**（九包 `violations=0`、档位外 0 处）；聚合面 / 旧子槽名 / `heaven.` 前缀在 `packages/**`、`docs/limits/**`、根 `README.md` **0 命中**；九包版本五处同值（ui-plus 0.6.0、prompt-hub 0.2.0、shared 0.4.0、cost-panel 0.14.0、figma 0.6.0、session-notification 0.9.0、git-worktree 0.15.1、open-in-editor 0.13.1、open-design 0.2.1）；根 `README.md` 无包版本展示位（该子句空置）。

## 覆盖矩阵摘要（全文见 `validate-full.md` §1）

| 需求 | 条数 | 判定分布 | 主要实现位 | 主要测试位 |
| ---- | ---- | -------- | ---------- | ---------- |
| 1 ui-plus 配置页入包详情页 | 7 | 满足 7 | `dsh-ui-plus/src/client/components/settings/{register,ui-plus-fields,ui-plus-settings-card}.ts*`、`src/client/index.ts:356` | `tests/client/components/settings/{register,register-render,ui-plus-fields,ui-plus-settings-card}.spec.*` |
| 2 prompt-hub 配置页入包详情页 | 6 | 满足 6 | `dsh-prompt-hub/src/client/components/settings/{register,fields,prompt-hub-settings-card}.ts*`、`src/client/index.ts:445` | `tests/client/{index.spec.ts:784, settings/*}` |
| 3 启用字段假态说明位 | 6 | 满足 6 | `ui-plus-settings-card.tsx:62-67`、`i18n/index.ts:82,103` | `ui-plus-settings-card.spec.tsx:343,352,365`；`register.spec.ts:324,345,378,401` |
| 4 聚合层退役 | 5 | 满足 5 | 五项删除（shared seat / shell / tab / 常量 / 类导出）+ 桶导出收口 | `slot-names.spec.ts:62`、`shell-css-consistency.spec.ts:89,102`、两包零第二入口用例、门禁 `R-1-CL-SLOT-1` |
| 5 字号 / 圆角落档 | 5 | 满足 5 | 九包 `*.module.css`；`--dcp-fs*`/`--dcp-radius*` 0 | `scan-tiers.mjs --all`（RC=0）+ `logs/impl-9.8-audit.md`（13 档） |
| 6 命名空间单一常量 | 4 | 满足 4 | `dsh-session-notification/src/client/{i18n/index.ts:34,index.ts:60-63}` | `tests/client/index.spec.ts:28`、`client-inject.spec.ts:465,533,543` |
| 7 默认值只由 schema 承载 | 4 | 满足 4 | `cost-panel/src/index.ts:161`、`figma-mcp/src/index.ts:118` | `apply.spec.ts:707,745`、`scaffold.spec.ts:43`、`figma config.spec.ts:105`、`figma tools/index.spec.ts:193` |
| 8 逐实例投影单一来源 | 5 | 满足 5（含 1 条人工核 JSDoc） | `cost-panel/src/routes/state.ts:147-180,193,330`、`refresh.ts:52` | `instance-views-equivalence.spec.ts:132,185` |
| 9 figma 状态读数重拉 | 5 | 满足 5 | `figma-mcp-settings-card.tsx:213-229,239-250,278-282` | `figma-mcp-settings-card.spec.tsx:601,643,662,696,728` |
| 10 桥档读数直接断言 | 4 | 满足 4 | `figma-mcp/src/client/components/settings/card-api.ts` | `card-api.spec.ts:50-80`；`figma-mcp-settings-card.spec.tsx:569-598` |
| 11 两屏运行期界面 | 4 | 满足 1（11.4）、部分 2（11.1 / 11.2）、未核过 1（11.3） | `ui-plus/src/client/components/badge/model-badge.tsx`；`prompt-hub/src/client/components/panels/*.tsx` | `model-badge.spec.tsx:565`、`prompt-hub-panel.spec.tsx:372-503,996` |
| 12 版本 lockstep 与文档 | 5 | 满足 4、部分 1（12.2） | 九包五处版本点位；`README.md:109-127`；`docs/limits/plugin-shared.md:11` | 九包 `tests/version.spec.ts`、`session-notification/tests/package-assets.spec.ts:25` |

## 未满足项

1. **11.3（未核过，阻塞 GO）**：四屏实机核对未执行。`task-back/manual-T31.md` 不存在、`task-back/` 无任何 11.3 证据、`tasks.md` 的 11.3 仍为 `- [ ]`。重放命令：`pnpm -r build` → 九包按根 `README.md` 的本地安装流程重装 web profile → 重启宿主 → 按 SC-04 / SC-08 / SC-10 / SC-15 核对要点逐条判。
2. **11.1（部分未满足）**：子句「模型徽章与会话 id 徽章…关一个不影响另一个」——session id 徽章已于 v0.5.0 下线（`packages/dsh-ui-plus/README.md:79`，早于本批），现行判据由「两个会话的模型徽章互不影响 + 无模型信息不渲染」承接（`model-badge.spec.tsx:565`）。
3. **11.2（部分未满足）**：子句「润色进行中给加载中态，润色失败给错误文案且不吞输入」——润色面（`POST /polish`、模型枚举、provider/model 配置项）在 HEAD 之前已整体移除（`src/index.ts:11`、`src/shared/config.ts:25`、`src/routes/index.ts:13`）；落位 / 同宽 / 空态三面有直接用例。
4. **12.2（部分未满足）**：`docs/limits/open-design-mcp.md:19` 仍按宿主聚合 Tab 口径描述配置页（「宿主「Heaven 插件」Tab」「列宽由宿主聚合 Tab 决定」），而聚合 Tab 已在本批删除；全仓仅此一处。

## 跨任务一致性与 design 对齐

- 六条契约三处一致（逐条对照见 `validate-full.md` §3）：槽 key = 包名（`register.ts:41/71`、`register.spec.ts:262`、根 `README.md:115`）；命名空间 = profile 条目 id（`namespace: NS`、`register.spec.ts:262,282`、根 `README.md:115`）；无 `order`（注册项三键、`register.spec.ts:262`、根 `README.md:117`）；一份共享样式（只剩 `setting-row.module.css`、`shell-css-consistency.spec.ts:89`、`docs/limits/plugin-shared.md:11`）；字号档位（九包 0 处档位外、`R-2-CL-DESIGN-9/10` 原文未改）；版本号（九包五处同值）。
- design 对齐：16 项设计点名的组件/契约**均有代码落点**（§4.1 逐项）。4 处 design 落后于实现：D-1 新增共享卡工厂 `createBooleanOnlySettingsCard`（任务 7.5 / `R-2-CM-SHARE-1`，与 design 的「不新增抽象 / 不新建共享组件」Non-Goal 冲突）；D-2 新增 `contracts/config-scope.ts`；D-3 ui-plus 字段表文件名为 `ui-plus-fields.ts`；D-5 `:root` 刻度只删字号/圆角两族、未「整块移除」。均不改变 12 条需求的判定，建议 lead 裁定是否回写 `design.md`（本票不改文档）。

## 边界与疑点

- 边界：**只读 + 落证据**。未改任何包文件、文档、`tasks.md`；未 `git add` / `git commit`；新增文件仅 `task-back/{validate-full.md,impl-12.1.md}` 与 `task-back/logs/` 下 5 份日志。
- 未跑 `pnpm check:all`：该脚本把 9 项门禁日志写到仓库根 `logs/`（`scripts/check-all.mjs:29`），超出「唯一允许写 `task-back/**`」的边界。`pnpm -r typecheck` 与 `pnpm -r test` 已覆盖需求 4.5 需要的两项；若 lead 要门禁整读，需在边界外另跑一次。
- 疑点需 lead 裁定：① 全量套件 5s 超时在并发下是否另开票调 `testTimeout` / 并发档（本票不改用例）；② 11.1 / 11.2 的两条过时子句按「要求过时、替代判据已覆盖」收口还是回改 requirements；③ 12.2 的 open-design limits 缺件回填 10.4 还是新开票。

## 复跑（lead，2026-12-05T21:16）

11.3 四屏核对补齐、并在其上修了两处命中区后，本节给复跑读数。命令与日志：`task-back/logs/rerun-12.1.log`（build+typecheck+test 串联）与 `/tmp/check-all.log`（门禁整读）。

| 项 | 命令 | RC | 读数 |
| --- | --- | --- | --- |
| 构建 | `pnpm -r build` | 0 | 九包 ESM + client 双产物全绿 |
| 类型 | `pnpm -r typecheck` | 0 | 九包 |
| 全量套件 | `pnpm -r test` | **0** | 275 文件 / 5730 用例 0 失败（本次无 5s 超时命中） |
| 门禁整读 | `pnpm check:all` | 1 | 9 项中 8 绿；唯一红是 `check:repo` 的 `R-1-CM-RT-14` 1 处——`packages/dsh-figma-mcp/src/shared/config.ts:69` 的 `BRIDGE_VERSION='0.6.0'` 与包版本撞数，即 `task-back/review-10.3.md` 已裁定的**假阳性**（判据未区分本包版本与上游依赖版本，规则面待办登记在 `docs/todo/20261026-规范落地差距.md`） |

补充读数：

- 11.1 / 11.2 的两条过时子句仍未收口（本回执 §未满足项 2、3）：待 lead 裁定是就地改 `requirements.md`，还是按「要求已过时、替代判据已覆盖」在回执里记录。
- 12.2 的 open-design limits 缺件已按 lead 指示在本 spec 内就地改写（`docs/limits/open-design-mcp.md`，随本 spec 提交），本回执 §未满足项 4 可销。
- 代码在本次证据产生时已冻结：复跑日志覆盖了 `.chevron` 与两处复制钮的修复；此后只改 `task-back/**` 与 `tasks.md` 勾选。
