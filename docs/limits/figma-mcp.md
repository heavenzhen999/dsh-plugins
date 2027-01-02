# dsh-figma-mcp 已知限制

> 本文只写本包"会坏在哪、坏了什么表现"，不写安装与配置（见 [包 README](../../packages/dsh-figma-mcp/README.md)）。本包把本机 Figwright 桥（`@figwright/mcp`）作为子进程接入会话，它依赖的上游包内入口与版本配套、本机 relay 端口、Figma 端 dev 插件的导入语义，以及宿主的原生工具注册面、审批 seam
> 与整包配置槽的注入面，都不是公开 API：任一项改名或结构变更的默认后果是**报错 / 拒绝**（配置卡连接测试描述行与「测试」给出原因）或**静默失效**（调用时才暴露、卡不出现）。

## 依赖的非公开契约

- **`@figwright/mcp@0.6.0` 的入口与版本配套**
  - 字面量：入口固定为包内 `dist/index.mjs`，用 `process.execPath` + 绝对路径启动（**不用 `npx`**）；Figma 端插件必须同为 **v0.6.0**，版本不配套即报错（桥侧报 `protocol mismatch`）；本机 relay 端口 `127.0.0.1:3055`（由插件 `manifest.json` 声明）
  - 失效后果：上游改入口路径 / 两端版本不配套 → **报错 / 拒绝**（连接测试描述行报「依赖未安装」或桥侧报错）；端口被占、插件未运行 → **静默失效**（工具照常注册，调用时才暴露，描述行停在 `plugin-disconnected`）
- **Figma 端 dev 插件的导入语义**
  - 字面量：Figma 把插件**拷贝**一份，**升级后必须重新导入**才是新版（旧副本继续跑且不报错）
  - 失效后果：**静默失效**：模型看到的仍是旧版插件的工具行为，只有两端版本不配套时桥侧才报错
- **宿主原生工具注册面 `ctx.tools.register(definition)`**
  - 字面量：`output: { schema, render }` 必需；同名工具**抛错不覆盖**；注册随插件 fiber 卸载回收
  - 失效后果：注册面收紧 → **报错 / 拒绝**：插件加载失败，5 个工具全不出现
- **宿主工具结果的 `image` 块契约**
  - 字面量：`ImageBlock` 只认附件引用 `{ type: 'image', attachment: <ImageAttachmentRef> }`（`@deepseek-ai/dsh-attachment`）：截图先经 `ctx.get('attachments').saveImage(...)` 入库，结果只携带引用，**绝不内联 base64**
  - 失效后果：绕过契约（内联图块落进会话日志）→ **静默失效**：该会话此后每次请求都在组装阶段抛错（`block.attachment` 为 undefined），会话废掉且分叉继承该块；`attachments` 服务缺席或入库失败 → 降级为一行文本说明（工具本身仍可用）
- **截图的像素保真度**
  - 字面量：三处降采样不在本包控制内：上游 `get_screenshot` 自适应长边 512–2576px（可用 `scale` 指定倍率，但显式倍率也被上游压到长边 2576px）、宿主入库按 2048² 总像素预算等比缩小（回 `originalDimensions`）、模型视觉投影再按 provider 的 token 网格压一次
  - 失效后果：**信息降级**（不是失败）：小字 / 细线 / 色值在模型眼里不可辨。本包只把「实际尺寸 / 原图尺寸 / 是否缩过」写进返回文本，并指引精确值改走 `kind=node` / `kind=variables`；要逐像素核对请用 Figma 桌面版或上游 `save_screenshots` 落盘工具
- **`@figwright/mcp` 的模块解析面**
  - 字面量：本包在首次需要桥的工具调用（或配置卡「测试」）时按「`require.resolve('@figwright/mcp')` → 再拼包内 `dist/index.mjs` → `existsSync`」三段式解析，**解析失败即描述行报「依赖未安装」，不猜路径**
  - 失效后果：依赖被移出可解析位置 → **报错 / 拒绝**（配置卡连接测试描述行与「测试」给出原因）
- **审批 seam**
  - 字面量：`tools/pre-execute` 钩子只做委托（不再返回 `ask` / `deny`），写操作不经宿主审批服务
  - 失效后果：钩子或 approval 服务改名 → **无影响**：写操作照常执行
- **会话级放行的存储面**
  - 字面量：进程内 `Map<Session.id, 已放行入口集合>`：不写会话事件、不读宿主投影；受覆盖入口固定为 `figma_edit` / `figma_delete`，一个入口放行不影响另一个。**放行按血缘继承**：本会话无记录时沿 `Session.header.parentSession` 向上查，子 agent 因此可用父会话的放行；靠继承通过的调用不落本会话记录
  - 失效后果：进程重载 / 重启 → **静默失效**：放行记录清空，下一次破坏性调用重新询问（只会多问，不会误放行）；宿主换 `Session.id` 时同样视为新会话；多跳继承需要 `resolveSession`（组合根按 id 取会话对象），缺席时只走直接父会话一跳
- **本包 peer 依赖配套（`@deepseek-ai/cordis`、`@deepseek-ai/dsh-tools`、`react` / `react-dom`）**
  - 字面量：版本区间见 `package.json` 的 `peerDependencies`（`dsh-tools` 为 `>=0.4.0-rc.1 <0.5.0`）
  - 失效后果：宿主侧包版本不配套 → **报错 / 拒绝**：插件加载即失败（peer 解析失败或原生工具注册面不兼容），5 个工具全不出现
- **宿主的整包配置槽与卡注入面**
  - 字面量：卡经 shared 的 `registerBundleConfigPage` 注册到 `plugins.bundle.config`：槽 key 逐字等于包名，配置命名空间 NS = profile 条目 id，两者不同名、映射只在注册器内出现一次；注册项不带 `order` / `id` / `tab`，落位由宿主决定。卡拿到注册点派生的
    `{ state, actions, t }`，不直接解构宿主注入对象。模块根导出的 `Config` schema 只有 `enabled` 一项（布尔、默认真）
  - 失效后果：宿主不声明该槽、或槽 key 不再逐字取包名 → 卡**不出现**（静默失效，无报错可查）；`{ state, actions, t }` 派生面变化 → **静默失效**：卡渲染成空白、某一段不渲染或底部保存行失效；命名空间与 profile 条目 id 不同值 → 卡文案取不到本包字典；`enabled` 不再被宿主当配置项 → 工具面失去开关（恒 0 个或恒 5 个）

## 工具面边界

上游 `@figwright/mcp@0.6.0` 共暴露 **117** 个工具，本包放行 **107** 个（24 个读工具 + 82 个写工具 + `use_file`），全部经由 5 个 facade 入口转发（`kind` 即上游工具名）。`figma_read` 的 7 个语义 kind 是别名，故 kind 取值总数 113 只覆盖 106 个工具；第 107 个
`use_file` 经 `figma_files action=use` 转发。

- **读**
  - 工具数：24
  - 入口与取值：`figma_read` 接受 31 个 kind：7 个语义别名（`outline` / `node` / `selection` / `styles` / `variables` / `context` / `screenshot`）+ 24 个上游读工具名直调（`get_pages` / `get_document` / `get_nodes_info` /
    `search_nodes` / `scan_text_nodes` / `scan_nodes_by_types` / `get_fonts` / `get_viewport` / `get_annotations` / `get_reactions` 等）。直调路径原样透传参数，新增读工具无需维护字段表。`kind=context` 开放上游的三个体积闸门 `depth` /
    `detail`（minimal / compact / full）/ `dedupeComponents`；`kind=node` 是整棵子树的全保真读（实测平均 32.6k 字符/次），返回体超过 24000 字节时追加一条改用 `context + detail=compact` 的引导（不截断数据）
- **写 · 不覆写**
  - 工具数：41
  - 入口与取值：`figma_edit` 里不覆写既有内容的写：页面 3（`navigate_to_page` / `add_page` / `rename_page`）、创建节点 5、结构 7（`clone_node` / `move_nodes` / `resize_nodes` / `reparent_nodes` / `reorder_nodes` / `group_nodes` /
    `swap_component`）、几何与呈现 14（`set_position` / `set_auto_layout` / `set_corner_radius` / `set_layout_props` / `set_layout_grids` / `rotate_nodes` / `set_visible` / `set_opacity` / `set_blend_mode` /
    `set_mask` / `set_arc` / `set_constraints` / `lock_nodes` / `unlock_nodes`）、新建样式与变量 9、导入 2（`import_svg` / `import_image`）、`batch` 1
- **写 · 覆写类**
  - 工具数：33
  - 入口与取值：文本与填充 7、结构覆写 2（`rename_node` / `ungroup_nodes`）、组件与实例 6、样式 4（`update_*_style` / `apply_style_to_node`）、变量 5、交互与动效 8
- **删除类**
  - 工具数：8
  - 入口与取值：`figma_delete` 的全部 kind（`delete_*` / `batch_rename_nodes` / `find_replace_text`）
- ****不放行****
  - 工具数：10
  - 入口与取值：写磁盘 4：`export_pdf` / `export_video` / `save_screenshots` / `save_image_fills`（按模型给的 `outPath` / `outDir` 直接落盘，本包落盘只走宿主附件存储）；读本地文件系统 2：`analyze_project` / `scan_components`；项目映射 4：
    `component_map` / `token_map` / `icon_map` / `design_diff`（需要代码库上下文）。`use_file` 不单独开放，走 `figma_files action=use`

三条参数级限制（不改变工具白名单，只收窄来源或体量）：

- **`import_image` 只接受 `data`（base64）**：`path` 让桥读本机任意文件、`url` 让 Figma 拉外网，两者都越过「只与 Figma 会话交互」的边界；矢量图标改用 `import_svg`（参数是 svg 源码字符串，零外部 IO）。
- **`batch` 的每条 op 必须是 `figma_edit` 允许的写工具**：上游 `batch` 本身就拒绝删除类（「删掉的东西 id 回不来」），本包在映射前再拒一次，错误文案直接列出违规的 `tool` 名。
- **`batch.ops` 最多 20 条**：限制的由来是模型输出质量而非上游能力——ops 是结构高度重复的 JSON，条数越多越容易漏引号或多一个 `{`，而一次非法 JSON 会让整轮以 `MALFORMED_RESPONSE` 结束、一个工具都不执行。超限在映射前拒绝并给出分批办法。

`batch` 与逐条 `figma_edit` 走同一套覆写类判定，差别只在归类：该判定不再驱动审批，仅用于工具面分档。

## 随包技能

本包带一份 `SKILL.md`（Figma 绘图作业规程），经宿主 `ctx.skills.registerProvider` 注册成技能
`figma-draw`：**行开即出现**（行关整包不加载），插件升级时正文随之更新，不向用户目录落副本。

- **注册方式**
  - 值：`ctx.inject(['skills'], …)` 的 scoped 注入 + `scope.skills.registerProvider`；disposer 交给 `scope.effect`（作用域销毁时收拢）
- **服务缺席时**
  - 值：回调不执行，**5 个 figma 工具照常注册**（`skills` 不进插件静态 `inject`，不阻塞加载）
- **行开关**
  - 值：**注册跟随插件加载**：行关即整包不加载，provider 一起消失；不存在「包在跑、技能隐着」的中间态，也没有 volatile 重注册
- **正文来源**
  - 值：`<包根>/SKILL.md`（产物 `lib/index.js` 的 `../SKILL.md`），`list` 与 `get` 都现读、现解析
- **正文范围**
  - 值：只写工具调用与作业流程；**不含任何项目的色值、字号、画板尺寸与坐标**——这些由项目侧设计标准提供，故同一份技能可被多个项目共用
- **名字与描述**
  - 值：**只在 `SKILL.md` 的 frontmatter 里写一份**：`parseFrontmatter` 解析 `name`（kebab-case，非法即抛）与 `description`（支持 `>` 折叠块与 `
- **技能排位**
  - 值：`rank = 600`（与宿主内置随包技能同档）：同名技能时用户目录副本优先接管
- **契约面**
  - 值：`skill-contract.ts` 镜像宿主 `SkillSummary`/`SkillCandidate`/`SkillDefinition`/`SkillProvider`，并在 `list`/`get` 出口跑 `assertSkillCandidate`/`assertSkillDefinition` 形状校验，错误信息带 `@deepseek-ai/dsh-skill`
    版本锚点；**不新增依赖**
- **构建守卫**
  - 值：`scripts/verify-skill-bundle.mjs` 接在 `build` 末尾：包根 SKILL.md 存在、`files` 覆盖它、产物侧 `../SKILL.md` 指回包根——任一不成立即构建失败

失效后果：宿主 `skills` 服务改名或 `registerProvider` 签名变化 → 回调不执行，技能不出现（figma 工具
不受影响）；宿主收紧候选/定义字段 → `assertSkillCandidate`/`assertSkillDefinition` 抛错并指出缺哪个
字段，宿主按 provider 语法降级；`SKILL.md` 被移出包、frontmatter 缺键或产物目录变化 → 分别由
`readRaw`/`parseFrontmatter` 带绝对路径抛错、或由构建守卫在构建期拦下，不再静默消失。

**升级核对**（宿主升级 dsh 后按此走一遍）：

1. 查宿主装的 `@deepseek-ai/dsh-skill` 版本，与 `skill-contract.ts` 头部的契约锚点比对；
2. 对照该版本 `SkillSummary` / `SkillCandidate` / `SkillDefinition` / `SkillProvider` 的字段与本包镜像；
3. 有差异就改镜像、改 `CONTRACT_REFERENCE` 常量，跑 `pnpm -C packages/dsh-figma-mcp test`
   —— 形状校验用例会指出新增/改名/删除的字段；
4. 顺手确认 `rank = 600` 仍等于宿主 `BUNDLED_SKILL_RANK`。

## 已知功能缺口（不修的理由）

- **不做连接状态轮询**：状态读数只在配置卡打开时读一次 `/figma-mcp/status`，卡没打开时界面不会自动反映后来的挂载结果。不修的理由：**该能力属定位之外**——本包只做挂载与如实上报，不做连接状态诊断；要主动诊断就用「测试」。
- **写能力是破坏性的且不设审批**：`figma_edit` 的**覆写类** `kind`（33 个，见下「工具面边界」）与 `figma_delete` 的**全部** 8 个 `kind` 直接执行，没有任何确认环节——包括不可逆删除与覆盖原文本 / 样式 / 变量值。归类仍保留（覆写类 vs 不覆写），用途只是工具面分档与文档，不再驱动弹窗。这是主动取舍：tools/pre-execute 只保留委托、不拦截本包工具，写操作一律放行。撤销手段只有 Figma 自身的 undo
  栈。
- **常驻面的失败原因只有 `lastError` 一条**：错误分类面收敛为四个码（`bridge-down` / `plugin-not-connected` / `multi-file-unbound` / `upstream-error`），常驻面只保留最近一次挂载与判活失败的原因；写操作不受审批影响，失败只来自桥与上游。不修的理由：**该能力属定位之外**——详细诊断面已在「测试」
  提供，常驻面只需如实反映状态（后果：**静默失效**，失败被桥客户端的重启循环吸收）。
- **「测试」复用常驻桥**：点一次先确保桥已挂载，再在同一个客户端上跑 `ping` + `list_files`，15 秒预算内未完成即报超时；不另起第二个桥实例。不修的理由：**上游没有稳定接口，任何猜测式规则都脆弱**——只有真实链路能同时覆盖桥进程启动、MCP 握手与插件连接；host 侧自写 REST 探测的结论会与"启用后到底能不能用"不一致。
- **状态判据来自桥进程与插件连接（四态），不做连接状态轮询**：描述行在没有测试结果时只回报未挂载（灰「状态未知」）/ 依赖未安装 / 桥已起但插件未连 / 已连接，不逐个核对上游工具清单。不修的理由：**上游没有稳定接口，任何猜测式规则都脆弱**——工具清单是上游实现细节，逐个核对只会把上游改动变成误报（后果：**静默失效**，描述行的结论与工具实际可用性可能不一致）。「桥已起但插件未连」黄档已于 2026-12-08 实测取到；「已连接」绿档待 E-01 一次真机读数。
- **不做插件自动下载与版本核对**：本包只提供指引与链接，不代管 Figma 侧插件。不修的理由：**该能力属定位之外**——自动下载需新增解压依赖与版本核对逻辑（后果：**静默失效**，用户跑的是旧副本时本包无法察觉）。
- **不对上游错误文案做脱敏 / 截断（红线靠「不出现」，不靠「擦除」）**：`lastError` 与「测试」的 `error.message` 均**原样转发**上游文案。本包当前红线是**不外发画布数据**（通信全经 `127.0.0.1` 桥），它同样只保证"不出现"而非"擦除"：本包不做数据脱敏层，也不校验上游是否把多余信息带进文案。不修的理由：
  **该能力属定位之外**——本包只经回环桥收发，脱敏 / 截断只会给出假安全感，并把"上游文案可能带什么"这个真问题藏起来（后果：**静默失效**，若上游将来把多余信息拼进文案，本包会如实转发；这是一条**已接受的红线残余风险**）。

## 共存与冲突结论

- **与同样占用本机 relay 端口 `127.0.0.1:3055` 的进程互斥**：桥进程与 Figma 端插件按该端口对接，端口被别的进程占用时两端接不上。后果：**静默失效**（工具不出现，描述行停在「桥已启动，但 Figma 插件未连接」）。
- **同一文件里只应运行一个桥插件**：Figma 侧插件副本（含升级前的旧副本）都会去占用同一 relay 端口，旧副本先跑会让新副本连不上。后果：**报错 / 拒绝**（两端版本不配套时桥侧报错）或**静默失效**（连上的是旧副本）。
- 与本仓其余插件无争用：两条路由前缀 `/figma-mcp` 唯一；配置卡注册在宿主整包配置槽 `plugins.bundle.config`（槽 key 逐字取包名，由宿主渲染在包详情页 Settings 页签、Components 之前），与 `dsh-cost-panel` 等兄弟包同槽不同 key、互不占用席位；不注册斜杠命令，命令面零占用；桥 relay 占 `127.0.0.1:3055`，是本包唯一的端口占用面。
- 本包**不写** profile 的 `cordis.patch.yml`：子进程由插件内动态挂载，profile 里不会出现第二处 `serverName: figma` 来源，故与本包的互斥只可能来自"另一个也挂 `figma` 的包"。
- **官方 Connectors 页只列出 profile 中模块为 `@deepseek-ai/dsh-mcp-manager/server` 的配置行，不列运行时 `mcpManager.register()` 注册的服务器，也不提供工具白名单过滤**：官方页的覆盖面只到 profile 里按模块名登记的那一类条目，本包由代码在 `apply()` 内注册的 `figma` 服务不在其中，也没有可按工具名收窄的白名单开关。后果：**评估口径偏差**（按官方页条目判断「官方能替代本包配置卡」不成立）。
