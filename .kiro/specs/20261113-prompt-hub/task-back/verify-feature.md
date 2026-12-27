---
CONCLUSION: MANUAL_VERIFY_REQUIRED
RC: 0
SCOPE: feature
COMMAND: pnpm check:all；PATH=<dsh bin>:$PATH pnpm smoke；node --input-type=module -e "await import('./packages/dsh-prompt-hub/lib/index.js')"
---

# 特性完成断言：20261113-prompt-hub（任务 10.2）

断言对象：`FEATURE_GO`（本 feature 可交付）。**该断言不成立，结论判 `MANUAL_VERIFY_REQUIRED`**：五要件中三件已满足并各附一线证据，两件「必需校验无法完成」，成因是环境前置缺失（与 10.1 同源、不矛盾）。

## 判定

| 要件 | 结论 | 缺在哪里 |
| --- | --- | --- |
| 全量套件结果 | **满足** | — |
| 运行时冒烟 | **缺（浏览器侧）** | 运行 profile 未装本包，真机浏览器交互无法取证 |
| 需求覆盖 | **满足**（52/52 有实现位，未满足 ID 无；带 3 项打折） | — |
| 跨任务集成 | **缺（真机并存）** | 未与上游 `@sunjuntao/dsh-prompt-library@0.17.3` 同装，并存截图无法取证；6 组契约本身 6/6 一致 |
| 设计对齐 | **满足** | — |
| 阻塞任务 | 0 | — |

- 与 10.1 的关系：同结论、同两个缺项，不矛盾。10.1 留下的第三条收口项「全量证据过期」**已由本次重跑关闭**（4147 → 4148 passed）。
- 不以「测试通过」代替其余要件：全量套件绿只覆盖 host 侧机械与单测（jsdom），浏览器布局、真实焦点序列、指针时序、宿主槽真实排序都在其外。

## 1. 全量套件结果

**结论：满足。**

一线证据（本次重跑，`task-back/verify-full.log` 883 行、末行 `RC=0`）：

- 命令：`B=.kiro/specs/20261113-prompt-hub/task-back; pnpm check:all > "$B/verify-full.log" 2>&1; echo "RC=$?" | tee -a "$B/verify-full.log"`
- **RC=0**，9/9 步骤 `ok`（`verify-full.log:872-880`：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）。
- **4148 passed / 0 failed / 206 个测试文件 / 10 包**；**本包 710 passed / 0 failed / 23 文件**（`verify-full.log:525-526`）。log 无聚合行，4148 与 206 由逐包 `Tests N passed` / `Test Files N passed` 相加得出。
- 失败 0 的判据：`grep -cE 'failed \(' verify-full.log` → `0`；`grep -E 'Tests\s+[0-9]+ passed' verify-full.log` 命中 10 行、全为 `N passed (N)`（行首带包名前缀，故不能用 `^\s*Tests`）。
- 与过期证据的差：4148 = 4147 + 1、本包 710 = 709 + 1，增量恰是 10.1 新增的 keydown 用例，说明「过期 → 新鲜」的差集已被完全解释。

## 2. 运行时冒烟

**结论：缺（浏览器侧未取证）—— 这是两个缺要件之一。**

一线证据（本次实跑，`task-back/verify-smoke.log` 末行 `RC=0`，19:04:10 落盘）：

- `PATH=<dsh shim>:$PATH pnpm smoke` → **RC=0**，6/6 步：9 bundle 产物齐全 → 临时 `DSH_HOME` profile 就绪 → 9 包链入 → 9 条目均在 roster → 服务已启动且**零未激活条目**（无 `did not activate` / `failed to import`）→ 根路径 **303**。环境 dsh `0.2.2-rc.2`。
- host 产物可加载：`node --input-type=module -e "await import('./packages/dsh-prompt-hub/lib/index.js')"` → **RC=0**，导出 `Config, apply, inject, name`；`lib/index.js` / `lib/client.js` 时间戳 19:00，来自同一次 `check:all` 的 build 步。
- **它证明到哪一步**：产物到达第一个可用状态——真实 dsh 进程里 9 个 bundle 被组合、全部激活、服务起得来且 HTTP 可达；本包 host 半区无顶层导入异常。
- **它没证明什么**：浏览器侧。`grep -n 'prompt-hub' ~/.dsh/profiles/web/package.json ~/.dsh/profiles/web/cordis.yml` → **无输出**，即运行 profile 的 bundle 清单里没有 `@heavenzhen999/dsh-prompt-hub`，真机 GUI 里没有本插件。因此：浮标/浮层与输入框同宽贴合（误差 ≤2px）、真实 Tab/Shift+Tab 焦点循环、真实 `mousedown` 先折叠选区的行为，一类都未取证；client 半区只证明产物存在且被组合，不证明渲染、定位与焦点。

## 3. 需求覆盖

**结论：满足（52/52 有实现位，未满足需求 ID：无）；带三项打折，随结论声明。**

一线证据（`task-back/validate-full.md`）：

- 矩阵行数：`grep -cE '^\| [0-9]+\.[0-9]+ \|' validate-full.md` → **52**（§9 全量矩阵，52 行逐条给实现位与测试位）。
- `validate-full.md:207-209`：52/52 有实现位；**51/52 有自动化测试位**（50 条完整 + 9.2 部分自动化 + 9.3 纯静态）；**未满足需求 ID：无**。
- `validate-full.md:324-328`（§10 自检）：总数 52 / 有实现位 52 / 自动化位 51 / 无实现位或无验证位 0 / 需真机复核 19 条 ID。
- 打折项（不当满足报）：① 9.3 注册面纯静态（无断言，仅 `rg` 证据，可自动化缺口见 `validate-full.md:37`）；② 9.2「无 `#` 触发处理器」仅静态证据；③ 19 条 ID（1.1–1.5 / 5.1 / 5.2 / 5.5 / 6.1–6.3 / 6.5 / 7.2–7.4 / 7.7 / 8.1 / 9.1 / 9.2）最终判据需真机复核（`validate-full.md:210`），与 §2 的缺项同源——这正是它们打折的原因。

## 4. 跨任务集成

**结论：6/6 契约一致（满足）；「与上游真机并存」这一支缺取证 → 第二个缺要件。**

一线证据（四组点名，实现位行号本次用 `sed -n` 抽读复核，内容与行号一致）：

1. **错误码 13 ↔ 状态码满键**：`src/shared/protocol.ts:64`（`PromptHubErrorCode` 联合类型）、`:103`（`PROMPT_HUB_STATUS_BY_CODE: Readonly<Record<PromptHubErrorCode, number>>`，块在 `:117` 前闭合）= 13 键满键的类型级保证；用例 `tests/routes/prompts.spec.ts:336`（满键 + 逐码比对）、`:352`。
2. **取消 `{ ok: false }` 无 `error`**：`src/behaviors/polish.ts:208` 注释原文「取消结论：不带 `error`，形状只能是 `{ ok: false }`」，实现 `:257-259`；用例 `tests/behaviors/polish.spec.ts:272/295/314/325/353`、`tests/routes/polish.spec.ts:265/313`。路由层把取消编入 `internal` 500 信封是「客户端已断开、无接收方」的处置（`src/routes/polish.ts:23-27`），不新增错误码。
3. **码点口径 12000 / 8000 / 40**：`src/behaviors/polish.ts:241-242`（`POLISH_INPUT_MAX_CHARS = 12000`）、`src/client/components/panels/clip-action-capture.ts:49`（`CLIP_BODY_MAX_LENGTH = 8000`）、`src/shared/prompt-entry.ts:32`（`PROMPT_DISPLAY_TITLE_LENGTH = 40`）；三者同 `Array.from` 码点计数、同「≤ 上限即不截」闭区间、同 `slice().join('')` 拼回（口径表与依据见 `manual-verify.md:19-37`）。
4. **`PanelAnchorRect.source` 降级标记**：`src/client/behaviors/panel-anchor.ts:58`（`PanelAnchorSource = 'measured' | 'css-var'`）、`:61`（`PanelAnchorRect` 接口）、`:112/:120`（赋值点）；design 接口块 `design:455-460`（`:459`）；用例 `tests/client/behaviors/panel-anchor.spec.ts:225`、`tests/client/components/panels/prompt-hub-panel.spec.tsx:1017/1026`。
- 其余两组（槽名常量、默认值单一真源）与状态一致性：`validate-full.md:150-157` 契约表 6/6 一致，本次未重跑，按 10.1 复核结论引用；我本次只对上面 4 组的实现位做了抽读复核。
- **缺的一支（真机并存）**：上游 `@sunjuntao/dsh-prompt-library@0.17.3` 未与本包同 profile，order（本包 12/13、上游 10/11）只在 DOM 替身排序 + 静态 order 读数里验过；「四按钮矩形两两不相交」「两者界面互不干扰」没有真机截图 → 9.1 / 9.2 的并存结论在真机上是**待证**状态。

## 5. 设计对齐

**结论：满足 —— 树 37 / 实际 37 / 遗漏 0 / 幽灵 0；组件表 15/15；边界无溢漏。**

一线证据：

- **目录树机械比对**（`review-10.1.md:13`，评审者自跑脚本：按 `│ ├ └` 前缀宽度 ÷4 算层级、复合路径拆开、剥注释）：`树 src = 37 | 实际 src = 37 | 遗漏 0 | 幽灵 0`。本次独立复读实际文件数：`find packages/dsh-prompt-hub/src -type f | wc -l` → **37**，与树的 37 一致。
- **组件映射**：`validate-full.md:161` 组件表 **15/15** 命中；`ClipAction` 三文件口径（`clip-action.ts` / `clip-action-capture.ts` / `clip-action-toast.tsx` → `design:169-172`、`:310`），全仓无 `clip-action.tsx` 残留（D3 关闭）。
- **边界审计**：`validate-full.md:174` —— 非包改动 9 个文件全部落在 design 的 Modified Files 内（B1 `docs/todo/20261113-路由面门禁落差.md` 已由 `design:216` 登记；旧文写 `design:212` 系 4 行笔误，内容成立）；禁止项逐条 0 违反：未改上游包/未写其数据/未读其 SQLite、未改 `docs/standards/` 与 `历史计划归档`、client 侧无 FS、无 `submit()`、无 `#` 键拦截与侧边栏注册。
- **依赖方向**：`src/client/**` 只引 `src/shared/**` 与 `@heavenzhen999/dsh-plugin-shared/client`，零 `node:`、零 `../behaviors`、零 `../routes`；机械守在 `tests/faces-layout.spec.ts:116`（客户端侧无 `node:` 断言）。

## 6. 缺的要件与补齐前置

**缺件 A：运行时冒烟 · 浏览器侧（真机浏览器交互）**

- 为什么缺：`~/.dsh/profiles/web` 的 bundle 清单无本包（本次实测 `grep` 无输出）→ 真机 GUI 里没有本插件，三类交互无取证通道。jsdom 也不能替代：`getBoundingClientRect()` 恒返回 0（同宽贴合）、无 tab 序列（焦点循环）、无真实指针与 `Selection` 时序（`mousedown` 折叠选区）。
- 复核步骤登记在：`task-back/manual-verify.md` —— 同宽贴合（第 10 行）、焦点循环（第 11 行）、剪藏（第 12 行）、按钮挂摘（第 14 行）、`mousedown` 折叠选区（第 16 行），每行都给「为什么单测测不了 + 可执行步骤 + 需求 ID」。
- 补齐前置：把本 worktree 的包装进 `~/.dsh/profiles/web` 的 `dsh.profile.bundles`（9 包链入的形态见 `scripts/smoke.mjs` 的临时 profile 做法），重启 DSH Web GUI（`http://127.0.0.1:3080`），按上述 5 行逐项取证并落盘截图/矩形读数。

**缺件 B：跨任务集成 · 真机并存**

- 为什么缺：上游 `@sunjuntao/dsh-prompt-library@0.17.3` 未与本包同 profile → 产生不了真机并存截图；并存不重叠目前只有替身排序与静态 order 读数（`validate-full.md:142` 的「没证明什么」已如实登记）。
- 复核步骤登记在：`manual-verify.md` 的「并存不重叠」（第 15 行：四按钮 order 10/11/12/13、矩形不相交）与「真机并存截图」（第 17 行：全屏图 + 两个面同时打开的图）。
- 补齐前置：同一 profile 同时启用上游与本包 → 重启 → 取四个按钮 `getBoundingClientRect()` 确认两两不相交 → 截图存 `task-back/` 之外的路径并在 9.2 证据里登记。

**补齐后的判据**：A、B 两件取证落盘（截图/矩形读数 + 交互记录）后，本断言可由 `MANUAL_VERIFY_REQUIRED` 改判为可交付；在此之前 `pnpm check:all` 全绿不能替代它们（见 §1 末句）。

**不构成缺要件、但必须随结论声明的打折项**：

1. 任务级评审覆盖度 **28/34 ≈ 82%**：缺 1.1 / 1.2 / 1.3 / 2.1 / 2.2 / 2.3 六票（其中 1.1 / 1.2 在 `task-back/` 下无任何文件），2.2 / 2.3 已由 10.1 补核（`validate-full.md:53-89`）。即使 A、B 补齐，这条打折仍应留在交付声明里。
2. 9.2 四条 Suggestion 与 9.3 一处尾部清理未消化（`validate-full.md:198-199`）：影响证据可复核性，不影响行为。
3. `docs/todo` B1 登记行号笔误（`design:212` → 实际 `design:216`）建议顺手改，不影响对齐结论（`review-10.1.md:54-56`，Suggestion）。

## 7. 新鲜度声明

- **本次全量证据**：起于 2026-11-14 18:59，`verify-full.log` 末行 `RC=0` 落盘于 **19:00:47**（`stat` 读数）。
- **本次冒烟证据**：`verify-smoke.log` 末行 `RC=0`，19:04:10 落盘；host 产物探针在同一时段跑（`lib/*.js` 时间戳 19:00，来自同一次 `check:all` 的 build 步）。
- **「此后代码无改动」的依据**：上述两件证据产生时 `git status --porcelain` 为 **0 行**、`git log -1` = `9c59987a25d1c94a85907d085ae167d64ebc2b22`（2026-11-14 18:58:31，`feat(prompt-hub): 10.1 全量套件与覆盖矩阵`）。
- **本报告落盘之后的形态**：工作区会出现**仅文档**条目（`M verify-full.md`、`?? verify-feature.md`、`?? impl-10.2.md`），不含 `src/**`、`tests/**`、`tasks.md`、`design.md`、`requirements.md`；`lib/` 与 `.log` 是 gitignore 产物。因此「证据晚于最后一次代码改动」这一判据不受影响。
- **关掉的过期项**：10.1 判过的 `verify-full.md` 过期已由本次重跑关闭——4147 → 4148 passed，本包 709 → 710，增量正好是 10.1 新增的 keydown 用例。

RC=0
