RC: 未执行（本票无命令型验收） ｜ 失败清单：N/A ｜ 实机目视：通过 5/5（隔离 DSH 实例）

# Verify — 任务 4.2 实机目视核对三条修正与提问框排布

- 规格：`.kiro/specs/20261231-ui-plus-selector-migration`
- 日期：2026-12-31
- worktree：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/auto-5c358267`
- 被测包：`packages/dsh-ui-plus`
- 结论口径：逐项只用「通过 / 不通过 / 未做」，不使用收尾票那组三值结论词。
- 原始读数：全部实测读数由控制器采集并落在 `/tmp/ui-plus-verify-measurements.md`；本文件逐条转写该文件的读数，不新造读数。

## 一、执行环境与隔离说明

### 1.1 被测实例（新，装本 worktree 构建产物）

| 项 | 取值 |
| --- | --- |
| `DSH_HOME` | `/tmp/dsh-uiplus-verify-home`（独立，非桌面端 / web 的共享 `~/.dsh`） |
| profile | `verify`，由宿主自带 web 模板初始化 |
| 构建 | `pnpm -C packages/dsh-ui-plus build` → `RC=0`；`lib/client.js` 含新选择器 `data-slot="sidebar.footer.action"`，且不含迁移前 `footArea` 规则（构建于 12-31 22:12） |
| 安装 | `PATH=…/runtime/cli/bin:$PATH pnpm install:local --profile verify` → 安装本仓 8 个插件 |
| 启动 | `dsh --profile verify --host 127.0.0.1 --port 3080 --no-open` |
| 浏览器 | `127.0.0.1:3080`（启动时打印的带 token 地址不记入本文件）；预览说明弹窗与「开始使用」弹窗均已关闭；**未登录、未使用任何凭据** |
| 视口 | 1440×900 |
| 激活类 | `<html>` 带 `_9pT6Tq_armed` |
| 装载确认 | 加载的合并插件请求包含 `@heavenzhen999/dsh-ui-plus/client.js`；侧边栏与输入框均正常渲染 |

### 1.2 旧基线实例（对照，迁移前）

| 项 | 取值 |
| --- | --- |
| `DSH_HOME` | `/tmp/dsh-uiplus-verify-old-home`（上面实例的副本，profile 模板相同） |
| 本包指向 | `@heavenzhen999/dsh-ui-plus` 链接到主工作区包 `~/Workspaces/heaven_workspace/dsh-plugins/packages/dsh-ui-plus`，其 `lib/client.js`（构建于 12-31 00:04）仍是迁移前选择器 `[class*='footArea']… > [class*='footerActions']` |
| 启动 | `dsh --profile verify --host 127.0.0.1 --port 3081 --no-open` |
| 视口 / 弹窗 | 同 1440×900；两个弹窗同样关闭 |

### 1.3 为什么这样能目视（原「为何未做」的消解）

原记录的三个阻断点——产物不在运行中宿主的装载路径、共享构建产物与 profile 目录争用、无登录态导致侧边栏 DOM 不可读——由隔离实例逐条消除：

1. 本 worktree 的构建产物装进**独立 `DSH_HOME` + 独立 profile + 独立端口**，不覆盖桌面端 / web 两个共享 profile 的 `link:` 目标，也不触碰共享构建产物；
2. 新旧两个实例共用同一 profile 模板，只把本包分别指向「本 worktree 构建」与「迁移前构建」，因此两组读数在**同视口、同弹窗状态**下可直接逐项比对；
3. 独立实例的本地页面不需要账号登录（未登录、未用凭据），侧边栏 DOM 与 Computed 值可直接读取。

## 二、逐项目视项（3.1–3.5）

### 3.1 展开态三条修正生效 — 状态：通过

- 需求：1.1（S1 逐排生效）；「三条修正」含 logo 行与 New Session 两条既有规则，该项的实机面随本项一并目视
- 判据（展开态侧边栏，DevTools Computed）：脚部容器 `flex-direction: column`；`[class*='logoRow']` 为 `height: auto`、`margin-bottom: 0px`；`button[class*='newSession']` 为 `height: 30px`、`padding: 4px 16px`、`margin: 0px 2px`；三条取值的规则来源是 `dsh-ui-plus` 的 `ui-plus.module.css`，且 `<html>` 带激活类；页面无本包相关报错。
- 实测（新实例展开态，Computed / `getBoundingClientRect` 记为 x,y,w,h）：

| 对象 | 计算值 | rect |
| --- | --- | --- |
| `[class*="logoRow"]` | height 44px（`height:auto` 解析值）、margin-bottom 0px、margin 0px | 8,6,264,44 |
| `button[class*="newSession"]` | height 30px、margin 0px 2px、padding 4px 16px | 14,50,252,30 |
| 脚部容器（`[data-slot="sidebar.footer.action"]` 的父元素，类 `kB3qhq_footerActions`） | display flex、flex-direction column、gap 4px | 8,806,264,48 |

- 编译后 armed 选择器三条规则的 `matches()` 均为 `true`，命中计数 1 / 1 / 1。
- 判定：**通过**。三条规则均生效、取值与迁移前一致（design · C1 契约）。
- 备注：规则条数 3 ✓、声明条数实物为 7（logo 2 + New Session 3 + 脚部 2），与 `design.md:216`「声明条数恒为 5」不符——属已登记的规格侧勘误（`validate-full.md` §八 第 1 条），本票不改 spec 面。

### 3.2 脚部 occupant 逐排且行距与迁移前一致 — 状态：通过

- 需求：1.1（逐排纵向排列、排间行距与迁移前一致）
- 判据：容器内每个 occupant 各占一排；相邻两项垂直间距 = 4px（S1 的 `gap`）；与迁移前同宿主同状态读数逐项比对。
- 实测（新实例）：
  - 槽 `[data-slot="sidebar.footer.action"]` 是脚部容器的**直接子元素**，其 style 属性为 `display: contents;`；槽内 2 个 wrapper（均 `display: contents`）：`@deepseek-ai/dsh-client-ui-cordis`（0 个子节点，渲染为空）、`@heavenzhen999/dsh-cost-panel`（1 个可视按钮 `kyr_Yq_quota kyr_Yq_quotaEmpty`，文本「尚无实例/前往设置」，rect 8,806,264,48）。
  - 临时注入第二 occupant（wrapper `display:contents` + 高 24px 按钮，随后移除）：首个 occupant（cost 按钮）rect y=778、h=48、w=264；第二 occupant y=830、h=24、w=264；垂直 gap = 4px；容器高 76px；槽子节点 3 个。移除后容器回 48px、子节点回 2 个。容器是**向上长高**，`settingsArea` 仍 y=854 不动。
- 迁移前对照（旧基线同视口）：首 occupant y=778 h=48、第二 y=830 h=24、gap 4px、容器 76px，移除后 48 —— **与新实例逐项相同**。
- 判定：**通过**。occupant 逐排，行距 4px，与迁移前读数逐项一致（design · C1「声明不变」、需求 1.1）。

### 3.3 脚部设置区位置与间距未变 — 状态：通过

- 需求：1.6（不改变脚部设置区相对该槽的位置与间距）
- 实测（新实例）：`[class*="settingsArea"]` display block、height 40px、width 264px，rect **8,854,264,40**；脚部容器底边 854 → 两者相邻、无新增间隙。
- 迁移前对照（旧基线同视口）：rect **8,854,264,40**，完全相同（差值 0）。
- 判定：**通过**。rect 的四个分量与迁移前完全一致，设置区仍紧邻该槽（design · C1「`settingsArea` 是兄弟节点」）。

### 3.4 提问框按钮排仍横向 — 状态：通过（真实宿主类反例 + 全页命中集合）

- 需求：1.5（同名按钮排容器不受影响，提问框保持横向）
- 实测（新实例）：
  - `[class*="footerActions"]` 全页计数 = **1**（仅侧栏脚部容器）；S1 选择器 `div:has(> [data-slot='sidebar.footer.action'])` 全页命中数 = **1**，注入反例前后均为 1。
  - 当前实例**未自然渲染 QuestionComposer**（无 Agent 提问，全页无待答问题），故取宿主打包产物内另一个真实的 `footerActions` 类 `ggehTG_footerActions`（来自 `QuestionReplyView.module.css`：`flex-shrink:0;align-items:center;gap:12px;display:flex`，**无** `flex-direction`）作为同形反例注入页面：computed `display: flex`、`flex-direction: row`、`gap: 12px`，S1 `matches()` = `false`；注入后 S1 全页命中数仍为 1，侧栏脚部容器仍为 `column`；移除后仍为 1。
  - 实际聊天输入工具栏 `JZLxKW_tools`（含「添加文件或调用指令」按钮）：`flex-direction: row`，rect 477.3,518,261,32 —— 新实例与旧基线一致。
- 判定：**通过**。口径如实：这是「真实宿主类反例 + S1 全页命中集合 = 1」的对照验证，**不是**真实 Agent 提问流程触发（见 §五 残余）。结论仍成立：S1 只命中脚部容器，同名的提问答复按钮排容器不被命中、保持横向。

### 3.5 折叠 rail 与上游形态一致 — 状态：通过

- 需求：1.4（折叠态保持上游形态、修正不生效）、3.4（logo 行折叠态不生效）
- 实测（新实例，点「收起侧边栏」后等 800ms）：
  - collapsed root：`kB3qhq_root kB3qhq_collapsed kB3qhq_railIn`，rect 0,0,55,900。
  - 三条 armed 规则 `matches()` 均为 `false`，命中计数 **0 / 0 / 0**。
  - `logoRow`：height 36px、margin 0px 0px 12px、padding 0px、width 35px，rect 10,18,35,36。
  - `newSession`：height 36px、margin 0px、padding 0px、width 36px，rect 10,66,36,36。
  - footer：display flex、flex-direction row、gap normal、0×0，rect 27.5,840,0,0。
  - 点「打开侧边栏」后等 800ms：collapsed 计数 0；rect 恢复 footer 8,806,264,48 / logo 8,6,264,44 / newSession 14,50,252,30。
- 迁移前对照（旧基线）：collapsed root 同为 55×900、同三个 class；logo 36px / margin 0 0 12px；newSession 36px；footer 0×0、row；展开后恢复 —— **与新实例完全相同**。
- 判定：**通过**。折叠期三条修正均不生效，rail 几何与迁移前一致，且展开态已完整恢复。

## 三、运行时冒烟（隔离实例）

| 冒烟项 | 读数 |
| --- | --- |
| 启动 | `dsh --profile verify --host 127.0.0.1 --port 3080 --no-open` 启动成功；`127.0.0.1:3080` 正常出页面（标题 DeepSeek Harness） |
| UI 渲染 | 侧边栏（logo 行 / New Session / cost-panel 余额条 / 设置区）与聊天输入框均正常渲染 |
| 插件装载 | 加载的合并插件请求包含 `@heavenzhen999/dsh-ui-plus/client.js`；`<html>` 带 `_9pT6Tq_armed` |
| armed 生效 | 展开态三条规则 `matches()` 均 true；折叠态均 false（见 §二 3.1 / 3.5） |
| console（error / warn） | 仅 2 条 `Failed to load resource: 400`；网络面板定位为 `POST /api/dsh-git-worktree/worktrees [400]`（属 `dsh-git-worktree`，与 `dsh-ui-plus` 无关）；无未捕获异常、无其它错误请求 |
| 其它请求 | 其余全部 200（含各插件 bundle） |

## 四、目视项与需求对照

| # | 目视项 | 需求 | 状态 |
| --- | --- | --- | --- |
| 3.1 | 展开态三条修正生效 | 1.1 | 通过 |
| 3.2 | 脚部 occupant 逐排、行距与迁移前一致 | 1.1 | 通过 |
| 3.3 | 脚部设置区位置与间距未变 | 1.6 | 通过 |
| 3.4 | 提问框按钮排仍横向 | 1.5 | 通过（真实宿主类反例 + S1 全页命中集合 = 1） |
| 3.5 | 折叠 rail 与上游形态一致 | 1.4、3.4 | 通过 |

覆盖：**5 / 5 通过**，映射需求 `1.1`、`1.4`、`1.5`、`1.6`、`3.4`（与 `validate-full.md` §四 同名行状态一致）。

## 五、补做记录与残余

- 补做方式：隔离 DSH 实例（新，本 worktree 构建）+ 迁移前旧基线实例（对照），由控制器实际执行构建、安装、启动与浏览器实测；原始读数 `/tmp/ui-plus-verify-measurements.md`。本文件只转写该读数，未新造读数、未改源码 / 测试 / 正式文档。
- 五项**全部「通过」，无「不通过」项**，故不触发 design · Migration Strategy 的回滚口径（把选择器换回迁移前形态）。
- **唯一残余**：当前实例未自然触发真实 `QuestionComposer` 的 Agent 提问流程（实例内无 Agent 提问），3.4 以「真实宿主类反例 `ggehTG_footerActions` + S1 全页命中集合 = 1」的对照验证成立。该项**不阻塞 `GO`**；若后续出现真实 Agent 提问流程，可按 3.4 判据复核一次。
- 历史说明：本文件先前版本把这五项记为「未做 / 待人工」，原因为「产物不在共享 profile 的装载路径、共享环境争用、无登录态」；这三条已由独立 `DSH_HOME` + 独立 profile + 独立端口消除（§1.3）。**原未做，现已补做并全部通过。**

## 六、边界声明

- 本票只改写 `task-back/verify-manual.md`；未改源码 / 测试 / 配置 / 正式文档 / `tasks.md` / `spec.json`；未 `git commit`。
- 未重启或停止任何实例；未向桌面端 / web 共享 profile 安装或卸载插件（新实例的安装发生在隔离的 `/tmp/dsh-uiplus-verify-home` 内）。
- 全文不含登录 token 或凭据，不含本机绝对路径（临时目录按 `/tmp/**` 记，worktree 用 `~/…` 与仓内相对路径）。

总退出码：N/A（本票无命令型验收）
