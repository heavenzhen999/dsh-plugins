# 内部契约：dsh-figma-mcp

> 定位：Figma 读写插件 `dsh-figma-mcp` 的内部实现与契约细节——模型工具职责与参数表、`/host` 端点与拒绝表、配置实现内部契约、整包配置卡与随包技能的内部注册面、源码与测试布局。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 模型工具职责与参数表

5 个工具由本包用 `ctx.tools.register` 原生注册，工具名**不带** `mcp__` 前缀。

- **`figma_status`**
  - 职责：桥与插件状态（四态）、可达文件数、当前绑定文件、桥入口路径
  - 审批：放行
- **`figma_files`**
  - 职责：列出可达文件 / 绑定写目标（写操作前必须先绑定目标文件）
  - 审批：放行
- **`figma_read`**
  - 职责：读设计数据：7 个语义 kind（outline / node / selection / styles / variables / context / screenshot）+ 24 个上游读工具名直调（get_pages / get_document / search_nodes / scan_text_nodes / get_fonts …）
  - 审批：放行
- **`figma_edit`**
  - 职责：改设计：74 个上游写工具，含切页（navigate_to_page）、建页（add_page）、组件与变体（create_component / create_instance / combine_as_variants）、矢量图标（import_svg）、批处理（batch）
  - 审批：无需审批，全部 `kind` 直接执行
- **`figma_delete`**
  - 职责：删除与批量改写（`delete_*` / `batch_rename_nodes` / `find_replace_text`，共 8 个）
  - 审批：无需审批，直接执行

- **工具面边界**：上游 117 个工具里放行 107 个；不放行的 10 个是写磁盘（`export_pdf` / `export_video` / `save_screenshots` / `save_image_fills`）、读本地文件系统（`analyze_project` / `scan_components`）与项目映射（`component_map` / `token_map`
  / `icon_map` / `design_diff`）。`import_image` 只接受 `data`（base64），`path` / `url` 一律拒收。完整分档见 [docs/limits/figma-mcp.md](../../limits/figma-mcp.md) 的「工具面边界」。
- **绑定漂移自愈**：上游区分 `bound`（本 agent 用 `use_file` 认领的文件）与 `routed`（Figma 当前聚焦的文件），焦点切走会让 `routed` 指向别的文件，按同 id 命中另一文件的节点会误改。写操作前若两者指向不同会话，先重新 `use_file` 认领 `bound`；认领失败则报 `[binding-drifted]` 并停下，
  绝不在漂移状态下继续写。
- **写操作一律放行**：`figma_edit` / `figma_delete` 的全部 kind 直接交上游执行，不再弹审批。原因有二：绘图是逐节点多次调用，每次确认会把流程卡成一次一停；宿主派发子 agent 时会把它的 approval policy 钉成 `never`（`subagent/src/child-agent.ts:254`），子会话根本没有审批通道。审批 seam
  只做委托（`tools/pre-execute` 钩子不再返回 `ask` / `deny`），写操作不经宿主审批服务。
- 工具描述里写明前置：Figma 桌面版打开目标文件并运行 Figwright 插件；未连接时先调 `figma_status`。
- **`batch.ops` 上限 20 条的由来**：限制来自模型输出质量而非上游能力——ops 是结构高度重复的 JSON，条数越多越容易漏引号或多一个 `{`，而一次非法 JSON 会让整轮以 `MALFORMED_RESPONSE` 结束、一个工具都不执行；超限在映射前拒绝并给出分批办法。
- **截图走宿主附件存储**：图片经 `saveImage` 入库，结果只携带附件引用（不内联 base64）；宿主入库按 2048² 总像素预算等比缩小（回 `originalDimensions`），模型视觉投影再按 provider 的 token 网格压一次；附件服务缺席、类型不被接受或入库失败时，降级为一行 `[image-not-admitted]` 文本说明，工具本身不失败。

## 2 `/host` 端点与拒绝表

`/host` = **宿主侧调用机制**（host realm），**不是**斜杠命令；命令面专指宿主 `ctx.commands.register` / 客户端 `ctx.commandUi.register`。本包两条都未使用（无斜杠命令）。

host 半区 `inject = ['webServer', 'tools']`：`webServer` 注册两条端点，`tools` 是宿主的原生工具注册表（本包用它注册 5 个工具）；就绪判据不再依赖它。两条端点均为 `kind:'exact'`：

- **`/figma-mcp/status`**
  - 方法：`GET`
  - 语义：桥状态快照（6 字段）：`state` / `pluginVersion` / `fileCount` / `boundFile` / `entryPath` / `lastError`
  - 拒绝：Host 非本部署权威 → `403 loopback-denied`
- **`/figma-mcp/test`**
  - 方法：`POST`
  - 语义：无请求体，确保常驻桥已挂载后在它上面探测一次，返回 `{ ok, elapsedMs, state, pluginVersion, fileCount, currentPage, error }`
  - 拒绝：Host 非本部署权威 → `403 loopback-denied`；非 POST → `405 bad-request`；请求体超限 → `413 bad-request`

- 安全栅栏：`isLoopbackRequest`（共享包唯一真源，测试缝 `deps.isLoopback`）；错误信封 `{ error: { code, message } }`，`code` 为**闭集**：`bridge-down` / `plugin-not-connected` / `multi-file-unbound` / `upstream-error`；HTTP
  层另有信封码 `loopback-denied` / `bad-request` / `unknown`。
- 红线：两条端点的响应体都不含任何密钥（本包已无密钥面）；与 Figma 的通信全部经本机回环桥。
- 暴露为模型工具的只有本包注册的 5 个 `figma_*` 原生工具；两条 REST 端点是配置卡用的 GUI 面，不注册为工具。

## 3 配置实现内部契约

- 模块根导出 `Config` schema（`src/host/behaviors/config.ts` 的 `z.object({ enabled: z.boolean().default(true).volatile() })`），只有 `enabled` 一项；值面 `ConfigValues` = `{ enabled: boolean }`、`CONFIG_DEFAULTS` =
  `{ enabled: true }`，默认值只在 `src/shared/config.ts` 写一份，schema 侧逐键引用它。
- **关掉只撤工具**：两条 REST 端点不门控，工具不在时仍能查到桥为什么没起来。
- 因此 `settings.yaml` 只有 `enabled` 一项；`cordis.patch.yml` 的插入行只有 `id` / `name`。
- 桥进程由本包在首次需要它的工具调用或「测试」时启动，子进程环境不继承父进程的凭证类变量（名字含 `KEY` / `TOKEN` / `SECRET` / `PASSWORD` / `PROXY` 的变量一律剔除）。
- **本插件不写 profile 的 `cordis.patch.yml`**：不往 profile 追加任何 MCP server 行。
- 配置命名空间取 profile 条目 id（`heavenzhen999-dsh-figma-mcp`）；包名与命名空间的映射只在 shared 的 `registerBundleConfigPage` 内出现一次。
- 整包配置槽注册：经 shared 的整包槽注册器挂到宿主 `plugins.bundle.config`：槽 key 逐字等于包名（`@heavenzhen999/dsh-figma-mcp`）、locale = 配置命名空间 `heavenzhen999-dsh-figma-mcp`，注册项不带 `order`，落位由宿主决定；卡序、卡头、字段草稿与底部保存行由宿主承担，卡只渲染自有段面。
- 描述行取句在 `src/client/components/settings/connection-view.ts`：优先级为测试进行中 > 最近测试结果 > 状态读数档位句；测试结果保留到下一次测试或重新进入页面，状态读数刷新不覆盖已有结果；未测试说明仅在首读在飞时显示，读数落定后即使未测试也按桥档显示四档档位句。
- 「测试」复用常驻桥的探测预算为 `src/host/behaviors/timeouts.ts` 的 `PROBE_TIMEOUT_MS`（15 秒），不另起第二个桥实例。

## 4 随包技能内部注册面

- 注册走 `ctx.inject(['skills'], …)` 的 scoped 注入，`skills` **不进**插件静态 `inject` —— 宿主没这个服务时只是技能不出现，5 个 figma 工具照常注册。
- 技能的 `name` 与 `description` **只在 `SKILL.md` 的 frontmatter 里写一份**，`list`/`get` 都现读现解析；正文每次加载现读包内文件；`rank = 600`，与用户目录的同名技能冲突时以用户副本为准。
- 契约面是 `src/host/behaviors/skill-contract.ts` 里的宿主镜像，`list`/`get` 出口做形状校验（错误带 `@deepseek-ai/dsh-skill` 版本锚点），不为它新增依赖；`build` 末尾的 `scripts/verify-skill-bundle.mjs` 检查 SKILL.md 是否随包、产物侧路径是否指回包根。

## 5 源码与测试布局

- 入口与装配：`packages/dsh-figma-mcp/src/host/index.ts`（桥挂载、随包技能、工具面与两条路由的组合根；根代理 `src/index.ts` 只做 `export * from './host/index.ts'`）。
- 配置值面与默认值：`packages/dsh-figma-mcp/src/shared/config.ts`；配置 schema：`packages/dsh-figma-mcp/src/host/behaviors/config.ts`。
- 桥挂载与探测：`packages/dsh-figma-mcp/src/host/behaviors/mount.ts`、`src/host/behaviors/bridge-client.ts`、探测预算 `src/host/behaviors/timeouts.ts`。
- 工具面：`packages/dsh-figma-mcp/src/host/tools/figma-*.ts` 与 `src/host/tools/`；两条 REST 端点：`src/host/routes/status.ts`、`src/host/routes/test.ts`（装配 `src/host/routes/index.ts`）。
- 配置卡：`src/client/components/settings/settings-card.tsx`、`src/client/components/settings/connection-view.ts`、`src/client/components/settings/register.ts`。
- 随包技能：`src/host/behaviors/skill.ts`、`src/host/behaviors/skill-contract.ts`、包根 `SKILL.md`、构建守卫 `scripts/verify-skill-bundle.mjs`。
- 测试环境：`packages/dsh-figma-mcp/vitest.config.ts` 默认 `node`，浏览器半区 spec 用文件头 `@vitest-environment jsdom` 切换；官方客户端的值 import（`@deepseek-ai/dsh-client-ui-primitives`）经 alias 指向本包自持替身
  `tests/stubs/ui-primitives.ts`（`dsh-scope` / `dsh-timeout` 同为 `tests/stubs/` 下替身）。桥挂载与探测的依赖全部注入（`spawn` / `resolveEntry` / `createClient`），故单测零真实子进程、零真实宿主。
- 测试目录：`packages/dsh-figma-mcp/tests/` 下按 `behaviors/`、`routes/`、`client/`、`tools/`、`shared/` 分域。
