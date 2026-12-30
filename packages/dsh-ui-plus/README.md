# dsh-ui-plus

简体中文 | [English](README.en.md)

纯 client 插件：修正 DSH Web GUI 侧边栏展开态的垂直占用与脚部动作槽排布（logo 行、New Session 按钮、脚部动作槽「一插件一排」），设置卡只提供样式修正总开关。依赖共享包
`@heavenzhen999/dsh-plugin-shared` 的卡面与字段行，不改 DSH 核心。

本插件为非官方社区项目，与 DeepSeek、Figma、Open Design 及文内提及的产品/编辑器无关联；相关名称与商标归各自权利人所有。第三方声明与素材来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)，完整合规提醒见仓库根同名文件。

## 安装

### 基于本地

首次把本包装进 profile 时必须重启一次 `dsh web`（bundles 在启动期合成 cordis 图）；之后只改样式不需要重启。

前置：Node `^24.22.3 || >=26.13.1`（`package.json` `engines`）、pnpm 11.x、dsh CLI `>=0.4.0-rc.1 <0.5.0`（`engines.dsh`）。

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-ui-plus build
# 装入 dsh web profile（需 dsh CLI `>=0.4.0-rc.1 <0.5.0`）
dsh plugin --profile web add ./packages/dsh-ui-plus
dsh web          # 首次新增插件必须重启一次，然后刷新 http://127.0.0.1:3080
```

`http://127.0.0.1:3080` 为 `dsh web` 的默认监听地址。

**生效方式**：改样式 → `pnpm -C packages/dsh-ui-plus build` → client-hmr 以 500ms 轮询 `lib/client.js` 并推 SSE 触发浏览器热重载，**无需**重建 `apps/web/dist`、**无需**重启 `dsh web`。

**回滚**：

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-ui-plus
dsh web          # 重启后样式修正消失，几何回到上游值
```

全量安装与卸载（`install:local` / `uninstall:local`）见[仓库根 README](../../README.md)。

### 基于 npm

插件包发布到 npm 后，在任意目录执行（无需本地克隆与构建）：

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-ui-plus
```

卸载：

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-ui-plus
```

## 功能

### 侧边栏展开态样式修正

- 收紧侧边栏展开态的垂直占用：logo 行高度自适应、下边距清零，New Session 按钮更紧凑并收紧外边距。
- 脚部动作槽改为纵向排列：每个插件占一排、排间留 4px 行距，避免多个插件挤成半宽。
- 只作用于展开态；折叠态 rail 的几何保持核心原样（本包不覆盖折叠态）。
- 由设置卡的启用总开关控制（默认开启）：关闭时全部样式修正回退上游值。


## 配置

设置 → 插件 → `dsh-ui-plus` 包详情页 → 配置卡。

卡内只有一行：「启用侧栏样式修正」开关。

| 字段      | 类型      | 默认值 | 说明                                             |
| --------- | --------- | ------ | ------------------------------------------------ |
| `enabled` | `boolean` | `true` | 是否启用侧栏展开态样式修正；关闭时回退上游样式。 |

直接编辑 `$DSH_HOME/settings.yaml` 的等价写法（`$DSH_HOME` 默认 `~/.dsh`）：

```yaml
dsh-ui-plus:
  enabled: true
```
