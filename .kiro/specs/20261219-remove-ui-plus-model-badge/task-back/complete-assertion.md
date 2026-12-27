# 任务 4.2 完成断言 — FEATURE_GO

- **断言**：`20261219-remove-ui-plus-model-badge` 本 feature 可交付（`FEATURE_GO`）
- **结论**：**GO（VERIFIED）** — 五个要件逐项成立
- **RC**：0（全量门禁证据 RC=0；本次自跑的构建实测 `BUILD_RC=0`）
- **证据基准**：HEAD `0baff3f2`，工作区仅一个未跟踪产物 `task-back/baseline.sha`，无已跟踪改动
- **未满足需求 ID**：无（22 条逐条有实现位与测试位 / 门禁位 / 人工复核位）
- **缺件**：无。残余限制一项（有模型凭据的隔离实例未做「有模型时无徽章」实机直证）见 §7，结构证据已闭合，不构成 `MANUAL_VERIFY_REQUIRED`

## 1 判定口径

按 `kiro-verify-completion` 的 `FEATURE_GO` 闸门：需全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计端到端对齐五项，且证据产生后代码无改动。本次复审独立核对（未改产品代码 / 测试 / 文档），仅新增本报告与 `impl-4.2.md`；`lib/` 为 gitignore 构建产物，重建不改变版本面。

## 2 要件一：全量套件结果 — 成立

复用 3.4 落盘证据（`kiro-heaven-custom`「同一验证命令一个 feature 只跑一次全量」）：

| 项 | 实测 |
| --- | --- |
| `task-back/validate-full.log`（规范路径，4.3 落盘） | 1145 行；首行 `RC=0 失败清单=无`，第 6–1144 行为下列 `impl-3.4.log` 全文逐字复制，末行 `0` |
| `task-back/impl-3.4.log` | 1139 行；逐项 `ok lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build`；末行「check:all 通过（9 项）」 |
| `logs/` 九条 step 日志 | `lint`、`fmt-check`、`check-repo`、`check-standards`、`check-gate`、`check-git`、`typecheck`、`test`、`build` 齐全，逐条末行 `# exit: 0` |
| 包级测试 | `logs/test.log`：`Test Files 10 passed (10)`、`Tests 105 passed (105)` |
| 失败清单 | 空；`RC=0` |

**新鲜度（本次独立实测，未重跑）**：`git diff --name-only 52ea507a..HEAD` 共 4 个文件，**非 `.kiro/` 文件 0 个**（`tasks.md` 勾选、`impl-4.1.md`、`review-4.1.md`、`validate-full.md`）；`find packages docs README*.md scripts -type f -newer task-back/impl-3.4.log`（排除 `node_modules`、`lib`）**零命中**；`git status --porcelain` 仅 `?? task-back/baseline.sha`。证据产生后代码零改动 → 按纪律**不重跑**。

## 3 要件二：运行时冒烟 — 成立（本次实跑，新鲜）

**产物面（HEAD 现构建）**：`rm -rf packages/dsh-ui-plus/lib && pnpm -C packages/dsh-ui-plus build` → `BUILD_RC=0`（client 构建 19ms）；随后实测：`find lib -name '*badge*'` = **0**；`grep -rlE 'model-badge|modelBadge|ModelBadge|显示模型徽章' lib` = **0**；`grep -c CONVERSATION_SESSION_HEADER_ACTIONS_SLOT lib/client.js` = **0**；`lib/client.js` 51096 B（与 3.3 清理后一致）；产物内含「启用侧栏样式修正」2 处。

**宿主启动（隔离 `DSH_HOME`，复用 3.3 的 `/tmp/dsh-iso-uiplus33`，profile=`web`）**：
- 链接实测：`profiles/web/node_modules/@heavenzhen999/dsh-ui-plus → <本 worktree>/packages/dsh-ui-plus`，即运行时加载的是本次 HEAD 构建的 `lib`。
- `dsh --profile web --no-open --port 47833` 起实例：`http://127.0.0.1:47833/?token=…`；宿主日志 **0 条 error / 0 条徽章相关**（仅 1 行 URL）；实测结束已关闭实例（`job_kill`），未触碰 `~/.dsh`。

**chrome 真实界面核对（Chrome DevTools MCP，同一实例）**：
- 会话视图：`document.querySelectorAll('[class*="model-badge"],[class*="modelBadge"],[class*="ModelBadge"]')` = **0**；页面文本对「显示模型徽章 / 模型徽章 / 仅主会话 / 复制模型信息」= **0 命中**；会话头为「默认工作区 / 标准模式 / 请选择模型」。
- 插件页 → 界面增强（包详情）：标题 `界面增强 v0.17.0`、`@heavenzhen999/dsh-ui-plus`；描述只讲侧栏样式修正，无徽章口径。
- 配置卡（以「恢复默认」按钮回溯容器实测）：卡内文本 `配置 / 启用侧栏样式修正 / 恢复默认 / 开启后修正侧栏展开态的几何与槽排布… / 保存`；`启用侧栏样式修正` 出现 **1** 行、`switch` **1** 个、`select` **0** 个、卡内徽章文案 **0**。
- 与随包截图交叉：`assets/screenshots/overview.png`（1280×800 / 139246 B / sha256 `2dacee71…`）独立读图，画面为真实宿主详情页，配置区仅「启用侧栏样式修正 + 恢复默认 + 开关 + 保存」，无模型徽章、无「显示模型徽章」行——与本次实跑画面一致。

结论：构建产物到达第一个可用状态（宿主起得来、设置卡与样式可用、会话头无徽章、无错误），要件成立。

## 4 要件三：需求覆盖 — 成立

`task-back/validate-full.md` §3 的 22 条矩阵（1.1–1.4、2.1–2.5、3.1–3.4、4.1–4.4、5.1–5.5）逐条给实现位与测试位（或门禁 / 人工复核位），结论全为「满足」，**未满足项：无**。本次抽查复核：
- 徽章目录 `src/client/badge/**` 已不存在（0 文件）；`src/` 中 `modelBadge` 命中 **0**；`ui-plus-fields.ts` 中 `field: 'enabled'` 恰 **1** 行；i18n 键 **7** 个（zh/en 同集，`locales.spec.ts:64`）。
- 版本六处同为 `0.17.0`（实测 `package.json`、`src/version.ts`、`README.md`、`README.en.md`、`docs/limits/ui-plus.md` 五处命中，第六处 `tests/version.spec.ts:22` 由 `version.spec.ts` 自断言 + review-4.1 行号核对）；双语 README 各 79 行。
- 需求 4.4 与 design.md:159/332 字面口径的张力已由遗留收口 `d98533f7` 消除（smoke 不再导入共享槽名常量、共享 README 行仅 `dsh-git-worktree`；见 `task-back/followup-leftovers.md`），不构成未满足项。

## 5 要件四：跨任务集成 — 成立

- 十二份任务评审结论全为 `APPROVED`：`review-1`、`review-2.1`、`review-2.2`、`review-2.3`、`review-2.4`、`review-3.1`、`review-3.2`、`review-3.3`、`review-3.4`、`review-4.1`、`review-4.2`、`review-4.3`，无驳回未闭环项；特性级集成校验 `validate-impl.md` 结论 `GO`。
- 交接一致：`impl-3.3.md`（宿主实测、产物清理、截图替换）→ `impl-3.4.md`（`check:all` 9/9）→ `validate-full.md`（22 条矩阵 + §7 三项偏差）→ `review-4.1`（独立复核，含对 `validate-full.md:22` 出处表述的 Suggestion，不改变结论）。
- 非阻塞建议均有承接记录：3.1 的 `fmt:check` 两文件红 → 3.4 已 `oxfmt` 收口；3.2 的 `RC:` 字段写法 → 仅表述层；3.3 的截图形态与「有模型未实机」→ `validate-full.md` §7-2/§7-3 披露。
- 边界一致：`git diff --name-only 043d9d5b..HEAD -- packages/dsh-plugin-shared/src scripts docs/standards` = **0**（遗留收口 `ab7648be` 按用户裁决单独更新了 `docs/standards/07-客户端运行时与界面.md` 的一处示例路径）；`src/client/behaviors/styles.ts` 改动 **0**，符合 design.md 的 Out of Boundary。

## 6 要件五：设计对齐 — 成立

design.md「Components and Interfaces」七行组件全部有代码 / 资产落点：配置值面与 host schema（`src/shared/config.ts:9-20`、`src/host/behaviors/config.ts:9-14`）、Client 入口（`src/client/index.ts:15/18/39-61`，无徽章链）、设置字段表与设置卡（`ui-plus-fields.ts:11-19`、`ui-plus-settings-card.tsx`、`register.ts:34`）、Locale 字典（`i18n/index.ts` 7 键）、文档与显示元数据、截图资产、测试套件（10 文件 / 105 用例）。
「Removed Files」九项实测均不存在（`src/client/badge/` 0 文件、`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx`、三份 badge 测试均无）。契约面与 `Data Models`（`enabled` 唯一、`modelBadge` 移出）一致；`Testing Strategy` 的 `pnpm check:all` 9 项由 §2 证据满足，四条 Revalidation Triggers 本次均未触发。

## 7 残余限制与偏差（不构成缺件）

1. **「有模型时无徽章」未做带凭据的实机直证**：隔离 home 无账号 / API Key，会话无模型信息可显。闭合依据为结构证据：徽章模块与测试整删、产物零徽章引用、`lib/client.js` 中会话头槽名 token **0** 次、入口不读 `modelDirectories` / `ctx.remote` —— 任何模型信息下都无渲染路径；另加本次会话视图 DOM 徽章节点 0。若控制器要求实机截图，需一个已配置 provider 的隔离 `DSH_HOME`（属可选补强，非缺件）。
2. **截图形态**：随包截图为真实宿主 1280×800 画面（非设计营销稿），`impl-3.3.md` §5/§7-3、`validate-full.md` §7-3 已如实记录，满足需求 5.1 的两项「不含」。
3. **`validate-full.md:23` 出处表述**：原称「pre-commit 重跑」，已就地改为「后续同内容复跑覆盖的本地工作日志」（review-4.1 §4-1；见 `followup-leftovers.md`）。

## 8 Verification Result

```md
## Verification Result
- STATUS: VERIFIED
- CLAIM_TYPE: FEATURE_GO
- CLAIM: 20261219-remove-ui-plus-model-badge 可交付（GO）
- EVIDENCE: impl-3.4.log + logs/×(RC=0, 105 tests) ｜ 本次 HEAD 重建 BUILD_RC=0 且 lib 徽章 0 ｜ 隔离宿主 47833 启动 + chrome DOM 徽章 0 / 配置卡单行 ｜ validate-full.md 22 条 GO ｜ 12 份任务评审 APPROVED + validate-impl GO ｜ design 7 组件 + 9 项 Removed Files 落点齐
- GAPS: 无缺件；残余限制为「有模型凭据的实机直证」未做（§7-1），结构证据已闭合
- NOTES: 无需整改；可进入 4.3 证据落盘与复核
```
