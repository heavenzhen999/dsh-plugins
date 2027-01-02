结论=GO ｜ CLAIM_TYPE=FEATURE_GO ｜ RC=0（自动化套件与冒烟均 0；浏览器层面真实宿主复验通过，用户裁决按浏览器层面验收；原生桌面未单独实测作为限制保留）

# 完成断言（任务 8.2 · FEATURE_GO）

## Verification Result

- STATUS: **GO**
- CLAIM_TYPE: FEATURE_GO
- CLAIM: `20270101-prompt-hub-simplify` 的实现、测试、文档、自动化门禁与浏览器层面真实宿主验证通过；需求 1.3/1.4 曾在真实宿主确认失败，已由提交 `0bb8c09` 修复并在独立真实宿主实例复验通过。用户明确浏览器层面通过即可设定为通过，故判定 `FEATURE_GO`；原生桌面 Electron 4.1–4.4 未单独实测，作为限制保留，不冒充原生桌面结果。
- EVIDENCE:
  - 自动化/冒烟（修复提交 `0bb8c09`）：`task-back/validate-full.log`（pre-commit 钩子运行 `pnpm check:all` RC=0，15/15，9 包 304 文件 6247 例，prompt-hub 30/720）；`task-back/smoke.log`（`pnpm smoke` RC=0，8 bundle 零未激活、HTTP 303）。
  - 真实宿主修复后复验（独立临时 `DSH_HOME`、profile `web`、端口 50920、DSH 0.4.0-rc.2、HeadlessChrome 159、初始视口 1200×813，`0bb8c09` 构建产物）：`task-back/host-verification-result.md`「2027-01-02 修复后复验（独立实例 50920）」节；修复前缺陷记录见同文件「2027-01-02 修复前补验（独立实例 51709，确认高度重算缺陷）」；收口复核 `review-10.md`、按用户裁决改判复核 `review-11.md`（前序 `review-9.md`）。
  - 需求矩阵与限制：`task-back/validate-full.md`、`docs/limits/prompt-hub.md`、`docs/projects/internal-contracts/prompt-hub.md`。
  - 修复提交：`0bb8c09 fix(20270101-prompt-hub-simplify): 随输入快照重算浮层高度上限`。
- DECISION: 用户 2027-01-02 明确：浏览器层面通过即可直接设定为通过，不必因原生桌面未单独实测继续阻塞。据此本特性以浏览器层面验收为准判 `GO`；原生桌面 4.1–4.4 未单独实测的事实继续保留在限制中。
- FIXED: **需求 1.3、1.4** — 根因是 `PromptHubOverlay` 只把打开态布尔值传给宿主 `useAnchoredMaxHeight`，该 hook 的 `useLayoutEffect` 依赖 `[ref,cap,signal,margin]`，不观察输入卡片尺寸，卡片在浮层打开期间展开时不会重算 `maxHeight`（修复前复验 `top=-36`、`maxHeight=378.5px` 越出视口）。修复后浮层订阅完整宿主输入快照并作为 `heightSignal` 交给面板，面板以打开时的输入快照 / 关闭时 `false` 作 `signal`，草稿换行、附件增减、提交态等输入快照变化都会触发宿主 hook 重新收口，未新增探针、`ResizeObserver`、window 监听或 portal。修复后真实宿主：Greeting 卡片打开时 `h=116` 面板 `maxHeight=378.5px, top=12, bottom=390.5, gap=8`；保持打开输入 6 行卡片 `h=212` 面板 `maxHeight=330.5px, top=12, bottom=342.5`；8 行卡片 `h=260` 面板 `maxHeight=306.5px, top=12, bottom=318.5`；收起回 `h=116` 面板回 `378.5px`；展开态关闭重开面板 `maxHeight=306.5px, top=12`；1000×800 / 1200×450 下分别为 `maxHeight=300px`/`125px`、`top=12`、`gap=8` 无横向溢出；消息会话卡片 `h=100→260` 时面板 `maxHeight=663→503px`，会话滚动 `scrollTop 0→38` 时面板 `maxHeight=503→481px`、`top=12`、`gap=8`，全部在视口内。
- RESIDUAL: **原生桌面 Electron 4.1–4.4 未单独实测**（仅在真实 Web 宿主做桌面分支模拟 + jsdom 单测通过，不等同原生桌面）；用户裁决接受浏览器层面验收，不阻塞本次交付。真实宿主本轮未单独操作附件上传；组件测试以完整输入快照换引用覆盖草稿变化与 `attachmentIds` 变化。高度重算依赖宿主 `InputState` 覆盖所有导致卡片高度变化的状态；若宿主新增不经 `InputState` 发布且不触发 resize/scroll 的卡片高度变化，仍可能滞后。
- NOTES: 需求 **3.4** 已补验闭环（满足）：8100 码点长选区经真实手势保存为 40 码点标题 + 8000 码点正文并显示截断提示、清理选区与胶囊；临时测试提供者在真实 `conversation.chat.selection-actions` 槽按 order 150 与本包共存、先点探针再点本包保存成功（测试夹具不等同生产第三方插件）。当前 37 条中 **37 条满足（4.1–4.4 按用户裁决以浏览器层面验收，原生桌面未单独实测）、0 条未通过、0 条部分满足**。

## 要件逐项核对（各附一线证据）

| 要件 | 结论 | 一线证据 / 缺口 |
| --- | --- | --- |
| 全量套件结果 | PASS | `task-back/validate-full.log`：`pnpm check:all` **RC=0，15/15 项通过**；9 包 304 文件 6247 例全过（prompt-hub 30/720，dsh-plugin-shared 22/331），无失败清单；首行 `RC=0 ｜ 失败清单=无`，末行 `退出码：0` |
| 运行时冒烟 | PASS | `task-back/smoke.log`：将宿主自带 CLI 目录加入 PATH 后 `pnpm smoke` **RC=0**；dsh 0.4.0-rc.2；8 bundle 产物齐全、roster 8 条、零未激活、根路径 HTTP 303；末行 `退出码：0` |
| 需求覆盖 | **PASS（37 满足 / 0 未通过 / 0 部分满足）** | `task-back/validate-full.md` §2 逐条列出 37 条验收标准的实现位与测试/证据位。1.3/1.4 修复后复验满足；3.4 已补验闭环；4.1–4.4 的桌面分支模拟与 jsdom 测试通过，原生桌面未单独实测，按用户裁决以浏览器层面验收 |
| 跨任务集成 | PASS | `validate-full.md` §3：配置两项、浮层高度重算信号、网页剪藏入口与共享建档、槽名 13 条、双端互斥等在实现/测试/文档三处一致；host 回执、limits、内部契约与校验报告口径一致；规格/设计文档无矛盾 |
| 设计对齐 | PASS | `validate-full.md` §4：设计组件/契约均有代码落点；修复按宿主 hook 的 `signal` 语义补上输入快照重算信号，未新增自建观察/监听，符合需求 1.6；修复后真实宿主几何验证通过 |

## 为什么是 FEATURE_GO

- **自动化与运行时**：门禁 15/15、9 包 304 文件 6247 例、`pnpm smoke` RC=0，全部通过。
- **真实浏览器宿主**：高度重算缺陷已修复并复验通过；需求 3.4 长选区与次级动作共存已闭环；需求 1.3/1.4 的展开、收起、重开、缩放、滚动、消息会话路径均有真实宿主正面证据。
- **验收裁决**：原生桌面 Electron 4.1–4.4 未单独实测，但已有浏览器层面的桌面分支模拟与 jsdom 单测；用户明确浏览器层面通过即可设定为通过，故不再将其作为交付阻塞。
- **限制仍如实保留**：不冒充原生桌面实测；附件上传未单独真机操作与宿主 `InputState` 依赖边界已写入 limits/回执。

## 后续可选验证

1. 原生桌面 Electron 4.1–4.4 的完整真机回归需在未锁定的桌面会话中按 `host-verification-result.md` 6.2 执行；不阻塞本次已按浏览器层面验收的交付。
2. 若未来做原生桌面正式发布，补测后更新 `host-verification-result.md`、`validate-full.md` 与本断言；有生产代码改动则重跑 `pnpm check:all` 与 `pnpm smoke`。

退出码：0
