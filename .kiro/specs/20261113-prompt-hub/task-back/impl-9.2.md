---
STATUS: DONE
TASK: 9.2
RC: 0
EVIDENCE: task-back/impl-9.2.log
---

# 9.2 与上游并存的行为核对

## ① 取证环境与方法

**未做真机并存截图，原因**：本 worktree 的包没有装载进运行中的 DSH profile——`~/.dsh/profiles/web/package.json`
的 `dsh.profile.bundles` 里没有 `@heavenzhen999/dsh-prompt-hub`，`packages/dsh-prompt-hub` 也未出现在该
profile 的任何依赖项中。因此起不来「本包 + 上游同屏」的真实界面。**注意本节两个 profile 不是同一个**：判定「本包缺位」读的是 `~/.dsh/profiles/web`，而上游 `order` 字面量读的是 `~/.dsh-plugins-workspace/profiles/web`（见下文上游产物路径），两个结论互不依赖。`impl-9.2-probe.log` 里含 `<upstream>` 占位路径，复跑前需替换为真实路径。按票面允许的第二条路取证：
**DOM/注册条目断言记录 + 静态核对**，执行五件事。

1. **上游 order 真值**：上游插件在本机是已安装的产物（非源码仓），取证对象是
   `~/.dsh-plugins-workspace/profiles/web/node_modules/@sunjuntao/dsh-prompt-library@0.17.3`。
   对其 `lib/client.js` 直接 `rg`，并从 `lib/client.js.map` 的 `sourcesContent` 还原出原始
   `src/client/utils/index.ts`，两处读数一致。
2. **宿主真实排序**：调宿主自己的注册表 `SlotCore`（`@deepseek-ai/dsh-client-ui-slots@0.1.1-rc.2`，
   已装在 worktree 的 `.pnpm` 下），乱序注册四项替身，读 `entries()` 的排序结果——**不是自己重写排序**。
3. **本包 order**：读 `packages/dsh-prompt-hub/src/client` 的两处注册元数据与常量。
4. **DOM 断言**：在既有 `packages/dsh-prompt-hub/tests/client/index.spec.ts` 里补一条并存用例
   （`UPSTREAM_INPUT_LEFT` 替身 = 上游 10/11，本包 12/13 走真实 `apply`）。
5. **静态核对**：`rg` 清点 `#` 类键盘拦截与侧边栏菜单入口。

原始读数全部落盘在 `task-back/impl-9.2-probe.log`，测试与类型检查读数在 `task-back/impl-9.2.log` /
`task-back/impl-9.2.log.typecheck.log`（`.log` 是命令原始输出，按仓内约定不入版本库；本文件已把结论所需的
数字与命令逐条抄录，重跑命令即可复现）。

## ② order 取值表

| 侧 | 按钮 | 插槽 `id` | `order` | 出处（文件:行） |
| --- | --- | --- | --- | --- |
| 上游 | 词库按钮 | `prompt-library` | **10** | 原始源 `../src/client/utils/index.ts:153`（`id` 在同文件 `:152`）；安装产物 `lib/client.js:14685` |
| 上游 | AI 润色按钮 | `prompt-library-ai-polish` | **11** | 原始源 `../src/client/utils/index.ts:167`（`id` 在同文件 `:166`）；安装产物 `lib/client.js:14697` |
| 本包 | 词库按钮 | `prompt-hub` | **12** | `src/client/components/panels/prompt-hub-launcher.tsx:48`（id）、`:51`（order）、注册元数据 `:331-332` |
| 本包 | 润色按钮 | `prompt-hub-polish` | **13** | `src/client/components/panels/polish-action.tsx:64`（id）、`:67`（order）、注册元数据 `:632-633` |

两包的注册调用点：`src/client/components/panels/prompt-hub-launcher.tsx:348` 与
`src/client/components/panels/polish-action.tsx:649`，两处都经共享常量 `CONVERSATION_INPUT_LEFT_SLOT` 注入同一 list 槽。

宿主排序真值（`impl-9.2-probe.log` 第 2 节）：把四项替身按 **13、10、12、11** 的乱序注册进宿主的
`SlotCore`，`entries('conversation.input.left')` 返回
`prompt-library(10) → prompt-library-ai-polish(11) → prompt-hub(12) → prompt-hub-polish(13)`。
即宿主对 list 槽按 `order` 升序投影，**与注册先后无关**；上游 10/11 与本包 12/13 落在四个互不相同的序位上。

## ③ 逐条结论

### 需求 9.1：两个按钮与上游不重叠、不互相遮挡 —— 成立（DOM 断言记录）

新增用例：`tests/client/index.spec.ts:718` 起（`UPSTREAM_INPUT_LEFT`）与 `:728` 起的 describe
「与上游并存：conversation.input.left 上的两个 order 不重叠」。断言四条：

1. 本包两项的 `order` 常量就是 `12` / `13`（同一用例里钉住取值，防后续漂移）；
2. 本包最小 `order` **严格大于**上游最大 `order`——取值集合无交集（`Math.min(ours) > Math.max(upstream)`）；
3. 同一排序规则下四项最终顺序为 `10、11、12、13`；
4. 四项 `id` 互不相同（`new Set(ids).size === 4`），且每项**恰注册一次**（无重复注册、无同 id 占两格）。

**不遮挡的判据（静态）**：两个按钮都是 `display: inline-flex` 的行内控件，各自的类上没有 `position`
声明——`src/client/components/panels/prompt-hub-launcher.module.css:8`（`.launcher`，`display` 在 `:9`）、
`src/client/components/panels/polish-action.module.css:10`（`.button`，`display` 在 `:11`）。同一 CSS 文件里唯一的
`position: fixed` 在 `polish-action.module.css:66` 的 `.panel` 上，那是**润色结果面板**（portal 到 body、
按需打开），不是按钮。因此两个按钮由宿主工具行按 `order` 顺序排列，不存在脱离文档流的浮层压在上游
按钮上。

注入变异核对（`src/client/components/panels/prompt-hub-launcher.tsx` 的 `PROMPT_HUB_BUTTON_ORDER` 临时改为 `10`）：
该用例失败并报 `expected [ 10, 13 ] to deeply equal [ 12, 13 ]`，RC=1；随后原样还原。
说明断言是会咬人的，不是空跑。

### 需求 9.2：不拦截输入框键盘输入（不做 `#` 触发）—— 成立（`rg` 0 命中 + 监听逐条归类）

- `rg -n "'#'|\"#\"" src` → **0 命中**（rc=1）。包内没有任何以 `#` 为判据的分支。
- `rg -n "beforeinput|keypress|compositionstart" src` → **0 命中**（rc=1）。没有输入法 / 输入事件拦截。
- `rg -n "keydown|onKeyDown" src` → 4 行，逐条归类如下，**没有一条作用在输入框内**：
  - `src/client/components/panels/polish-action.tsx:390-397`：`document` 级 `keydown`，函数体 `:391` 第一行即
    `if (event.key !== 'Escape') return`，且仅在 `state.phase !== 'idle'`（润色结果面板打开期间）挂载——
    只处理 Esc 关闭，不消费任何字符键。
  - `src/client/components/panels/prompt-hub-panel.tsx:510`：React 的 `onKeyDown` 挂在**面板 dialog 自身**上，
    处理器 `:463` 判 `Escape`、`:468` 判 `Tab`（焦点循环）；面板是 portal 出去的元素，不在 composer 内。
- 其余 `document` 级监听与本条无关：`prompt-hub-panel.tsx:401`（click，点外关闭）、
  `clip-action.ts:314-315`（selectionchange / scroll，剪藏浮标重算）。
- 每个按钮的插入路径走宿主的 `inputActions.insertText(...)`（`prompt-hub-panel.tsx:433,437`），
  是**面板 Actions** 通道，不模拟按键、不 `preventDefault` 输入框事件。

### 需求 9.3：不创建侧边栏菜单入口 —— 成立（`rg` 0 命中 + 注册面清点）

- `rg -n "sidebar|side-bar|Sidebar" src` → **0 命中**（rc=1）。
- `rg -n "menu|Menu" src` → **0 命中**（rc=1）。
- `rg -n "sidebar|side-bar|Sidebar|菜单" src` 的 3 条命中全是**注释**里的层级说明，不是注册：
  `prompt-hub-panel.module.css:7`（z-index 层级表）、`polish-action.tsx:39`、`polish-action.tsx:72`
  （层叠关系注释）。
- 注册面清点：`src/client` 内 `ctx.slots.register/inject` 只有两处，都是 `conversation.input.left`
  （`prompt-hub-launcher.tsx:348`、`polish-action.tsx:649`）；设置卡走
  `src/client/components/settings/register.ts:127` 的 `registerPluginsSettingsCard`（`plugins.settings.item` 面，经共享包）；剪藏浮标是 DOM 级徽章
  （`clip-action.ts`，`selectionchange` 驱动），不占菜单槽。无 `sidebar.*` / 菜单类槽位注册，无菜单项注入。

## ④ 未取证项与原因

1. **真机并存截图（未取证）**：本 worktree 的包未装载进运行中的 profile（见 ①），起不了同屏界面。
   改用「宿主真实 `SlotCore` 的排序读数 + 同一排序规则下的注册条目断言」。若需真机证据，须先把本包
   装进一个 profile 再与上游同开——那会改运行环境，不在本票授权范围。
2. **`bsk_*` 打开 `http://127.0.0.1:3080` 的宿主工具栏现状（未使用）**：该环境装的是别的包集合，
   本包不在其中；即便截图也只能证明「上游侧顺序与容器结构」，不能充当本包并存的证据。为避免
   误读为并存证据，本次不采用该路径。
3. **本包测试内直接 import 宿主 `SlotCore`（未做）**：`@deepseek-ai/dsh-client-ui-slots` 不是
   `packages/dsh-prompt-hub` 的依赖（`package.json` 里无该条），pnpm 严格布局下从包内解析不到；
   加依赖要跑 `pnpm install`（本票禁止）。因此单测沿用既有 harness 的同一条排序规则
   （list 槽按 `order` 升序，见 `tests/client/index.spec.ts:209-214` 的注释与实现），
   而宿主真实实现的有效性由 `impl-9.2-probe.log` 第 2 节的一次性读数单独确认。
4. **遮挡的像素级核验（未取证）**：无同屏环境，只能静态论证「两个按钮都在文档流内、无绝对定位」，
   未做 `getBoundingClientRect()` 级别的重叠检测。
5. **上游按钮的持久 id 稳定性**：10/11 取自上游 `0.17.3` 的安装产物。上游若升级后改 `order`，
   本记录即过期——并存不重叠的结论只对 `0.17.3` 成立。上游源码仓内的 `order: 61` 陈旧注释
   （安装产物原始源 `:160`）已确认为注释与代码不一致，以代码 `order: 11` 为准。
