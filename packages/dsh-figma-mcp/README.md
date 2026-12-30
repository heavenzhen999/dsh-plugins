# dsh-figma-mcp

简体中文 | [English](README.en.md)

Figma 读写插件（**host + client**）：把本机 Figwright 桥（`@figwright/mcp`）作为子进程接入 DSH 会话，模型用 5 个 `figma_*` 原生工具读写 Figma 画布。唯一配置项是 `enabled`（工具是否注册给模型，默认真）：装不装看插件列表的行开关，桥在首次需要它的调用（或配置卡上的「测试」）时才启动。

本插件为非官方社区项目，与 DeepSeek、Figma、Open Design 及文内提及的产品/编辑器无关联；相关名称与商标归各自权利人所有。第三方声明与素材来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)，完整合规提醒见仓库根同名文件。

## 安装

### 基于本地

前置：Node `^24.22.3 || >=26.13.1`（`package.json` `engines`）、pnpm 11.x、dsh CLI `>=0.4.0-rc.1 <0.5.0`（`engines.dsh`）。`<dir>` = 仓库 `packages` 目录下的包目录名（本包 = `dsh-figma-mcp`）。

**使用前置**（缺一项则所有 Figma 工具不可用）：

1. Figma **桌面版**——网页版连不上本机桥。
2. 已下载并导入 [Figwright 插件 v0.6.0](https://github.com/awdr74100/figwright/releases/tag/v0.6.0)（Figma → Plugins → Development → Import plugin from manifest…）；
   Figma 保存的是导入时的副本，**升级后必须重新导入**。
3. 在目标文件中运行该插件——插件只对运行它的文件可见。

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-figma-mcp build

# 装进 dsh web profile（需 dsh CLI `>=0.4.0-rc.1 <0.5.0`）
dsh plugin --profile web add ./packages/dsh-figma-mcp
```

- **生效方式**：首次装入（或之后改了 host 半区）必须**重启 dsh web**，再打开 `http://127.0.0.1:3080`；此后只改 client 半区并重新 build，由官方 `dsh-client-hmr` 热重载，无需重启。
- **配置入口的位置**：设置 → 插件 → 本包——一级包详情页里、描述与行列表之间的那张卡。
- **回滚**：

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-figma-mcp
```

整仓一键安装 / 卸载（`install:local` / `uninstall:local`）见 [根 README](../../README.md)。

### 基于 npm

插件包发布到 npm 后，在任意目录执行（无需本地克隆与构建）：

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-figma-mcp
```

卸载：

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-figma-mcp
```

## 功能

### 模型工具：读写 Figma 画布

5 个工具由本包原生注册，工具名**不带** `mcp__` 前缀：`figma_status`（桥与插件状态、可达文件数、当前绑定文件、桥入口路径）、`figma_files`（列出可达文件 / 绑定写目标，写操作前必须先绑定目标文件）、`figma_read`（读设计数据）、`figma_edit`（改设计）、`figma_delete`（删除与批量改写）。

- **写操作一律放行**：`figma_edit` / `figma_delete` 的全部 kind 直接执行，不弹审批；撤销手段只有 Figma 自身的 undo 栈。连接了多个文件且本会话未绑定目标时，写操作直接报 `multi-file-unbound` 并列出候选，不猜一个。
- 读 / 写结果直接透传上游文案；单次返回超过 120,000 字节即截断，并提示用 `figma_read kind=node` + `nodeId` 继续深入。`figma_read` 单次返回超过 24,000 字节时另追加一条引导：探索改用 `kind=context` + `detail=compact`（`depth` / `dedupeComponents` 也可传），
  `kind=node` 留给定点核对——`kind=node` 是整棵子树的全保真读，不截断（截断会让定点核对失效）。
- **`batch.ops` 上限 20 条**：超限会被拒绝并提示拆批。
- **截图（`kind=screenshot`）返回图片附件引用**（不内联 base64）：`scale` 透传给上游栅格倍率（省略时上游按长边 512–2576px 自适应）；返回文本会附实际尺寸与原图尺寸说明——宿主归一化与模型视觉投影都会降采样，小字 / 色值不可辨属常态，精确值改用 `kind=node` / `kind=variables` 读取。
- 未连接时先调 `figma_status`；Figma 桌面版打开目标文件并运行 Figwright 插件。

### 随包技能：figma-draw

包根带一份 `SKILL.md`（Figma 绘图作业规程：标准解析、clone + batch 出变体、绑定漂移、实测硬约束与排障对照）。技能**跨项目复用**，只写工具调用与流程，不含任何项目的规格与预设；项目规格由各仓的设计标准文件提供（路径以项目 `AGENTS.md` 声明为准）。插件在宿主装配了 `skills` 服务时把它注册成技能 **`figma-draw`**，**启用即出现、
升级即更新**，不向 `~/.dsh/skills` 落副本。

- **跟随行开关**：行关掉时整包不加载，技能随之消失，不往模型技能目录里留一个调不动的 Figma 技能。

### 配置卡：启用开关与连接测试

- **配置节自上而下**：`enabled` 字段 → 「连接测试」操作行（左侧标题「连接测试」与描述行：状态点 + 状态句；右侧唯一「测试」按钮；测试中按钮文案「测试中…」且禁用）；两段之间一条分隔线；不另设状态段或状态徽章，也不加段落标题。
- **启用字段只有 `enabled` 一项**：真 = 5 个 `figma_*` 注册给模型，假 = 0 个；拨开只改草稿，点宿主底部「保存」才写入，写盘后按新取值重挂工具。
- **描述行**显示最近测试结果或状态读数档位句（`unmounted` 灰「状态未知」/ `dependency-missing` 找不到 `@figwright/mcp` 入口 / `plugin-disconnected` 桥已启动但 Figma 插件未连接 / `ready` 已连接，Figma 插件在线）；不再有「未启用」档（行关即整包不加载）。
- **「测试」复用常驻桥**：点一次先确保桥已挂载（首次即启动），再在其上跑 `ping` + `list_files`，一次覆盖桥进程、MCP 握手与插件连接；超时预算 15 秒，不另起第二个桥实例；成功时显示连接读数，失败时显示原因与下一步；测试不写配置，保存、草稿与恢复默认仍由宿主表单与共享字段行承担。
- 行关掉时不启动任何子进程，5 个工具与随包技能一起从宿主消失。

### 命令面

本包不注册任何斜杠命令（人类命令面零占用），除上述 5 个 `figma_*` 工具外也不注册任何模型工具。

## 配置

唯一配置项是 `enabled`（布尔、默认真）：包加载后是否向模型注册 5 个 `figma_*`。上一层是插件列表的行开关——行关 = 整包不加载（工具、技能与配置卡一起消失），行开 = 加载，再由本字段决定工具面；桥在两个取值下都懒挂载。

| 字段      | 类型    | 默认值 | 说明                                  |
| --------- | ------- | ------ | ------------------------------------- |
| `enabled` | boolean | `true` | 总开关；真 = 注册 5 个工具，假 = 0 个 |

```yaml
# settings.yaml
heavenzhen999-dsh-figma-mcp:
  enabled: true
```

- 关掉只撤工具（两条状态路由照常应答）。

## 其他

- 只经本机回环桥：不外发画布数据、不代管 Figma 端插件、不轮询连接状态，也不需要 Personal Access Token，本包已无密钥面。
