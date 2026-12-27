# T08 · 装进真实宿主实测：两级页落位

结论：**GO（两条硬读数达标）**，含一处宿主环境偏离（见「偏离与等价性」），偏离不影响两条硬读数的效力。

## 前置（逐项读数）

| 前置                 | 命令 / 读数                                                                                                                                                                                                                                                                                                                  | 结论           |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| 全仓构建             | `pnpm -r build` → `RC=0`（日志 `/tmp/t08-r-build.log`，末段各包 `Build complete`、`Done`）                                                                                                                                                                                                                                   | 通过           |
| `figma-mcp` 单独构建 | `pnpm -C packages/dsh-figma-mcp build` → `RC=0`，`[verify-skill-bundle] 通过`，产物 `lib/index.js` 78.57 kB / `lib/client.js` 57.88 kB（2026-12-08 01:46）                                                                                                                                                                   | 通过           |
| 宿主实例             | 见「偏离与等价性」：以隔离 `DSH_HOME=/tmp/dsh-t08` + 端口 3082 起真实 web 实例，非用户常驻的 3081                                                                                                                                                                                                                            | 已偏离（等价） |
| profile 重链         | 复制 `~/.dsh-plugins-workspace/profiles/web` 到 `/tmp/dsh-t08/profiles/web`，`node_modules/@heavenzhen999/` 下 `ln -sfn` 指向本 worktree 的 `packages/dsh-figma-mcp` 与 `packages/dsh-plugin-shared`；`require.resolve` 命中 worktree 的 `package.json`                                                                      | 通过           |
| 条目声明             | 同 profile 的 `package.json` 增两条 `file:` 依赖（宿主 `listBundles` 只遍历 `profile.bundles` / `dependencies` / 安装清单 / 官方目录，纯 symlink 不进列表）；`cordis.patch.yml` 追加 `insert: [{ id: heavenzhen999-dsh-figma-mcp, name: '@heavenzhen999/dsh-figma-mcp' }]`；`dsh --profile web --dump-config` 末两行即该条目 | 通过           |
| 重启生效             | 首次起实例后插件列表无该包（缺依赖声明）→ 补声明 → 杀进程重启 → 插件列表出现该包                                                                                                                                                                                                                                             | 通过           |

启动命令（可重放）：

```
cd ~/Workspaces/deepseek-harness
DSH_HOME=/tmp/dsh-t08 node --import tsx/esm apps/cli/src/bin.ts web --no-open --port 3082 --host 127.0.0.1
# 末行给出带 token 的 URL；无 token 访问 / 会 401
```

## 读逐条

| #   | 位置                                          | 读数                                                                                                                                                                                                                                                                                                                                        | 判定                                                              |
| --- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | 包详情页（一级）`[data-plugin-config]`        | **0**                                                                                                                                                                                                                                                                                                                                       | 达标（硬读数）                                                    |
| 2   | 包详情页（一级）`[data-settings-field-row]`   | 0                                                                                                                                                                                                                                                                                                                                           | 达标                                                              |
| 3   | 包详情页「包含的组件」                        | `共 1 个 · 1 运行中`，行内含组件名 `@heavenzhen999/dsh-figma-mcp` 与条目 id `heavenzhen999-dsh-figma-mcp`、状态 `运行中`                                                                                                                                                                                                                    | 达标                                                              |
| 4   | 组件详情页（二级）`[data-plugin-config]`      | **1**                                                                                                                                                                                                                                                                                                                                       | 达标（硬读数）                                                    |
| 5   | 组件详情页（二级）`[data-settings-field-row]` | 0                                                                                                                                                                                                                                                                                                                                           | 达标                                                              |
| 6   | 组件详情页段序                                | `[data-config-section]` = `["verify","status"]`，其后为说明块（使用前置三条 + 端口 3055 提示 + 「查看仓库↗」）                                                                                                                                                                                                                              | 达标（无参数段、无第四段）                                        |
| 7   | 组件详情页「保存」/「恢复默认」节点           | `document.querySelectorAll` 全文档按叶子文本匹配 `/^(保存                                                                                                                                                                                                                                                                                   | 恢复默认)$/` = 0 命中                                             | 达标 |
| 8   | 「测试连接」进行中禁用                        | 点击前 `disabled=false`；点击后 120ms `disabled=true`；探测结束回 `false`                                                                                                                                                                                                                                                                   | 达标                                                              |
| 9   | 「测试连接」结果条数                          | 首次点击结束 `[data-test-result]` = 1；第二次点击后仍 = 1（不累加）                                                                                                                                                                                                                                                                         | 达标                                                              |
| 10  | 「测试连接」结果文案                          | `连接失败（bridge-down）：探测超时（15000ms）；按下方「使用前置」检查后再点一次「测试连接」。`；耗时 `elapsedMs=15037`                                                                                                                                                                                                                      | 达标（本机无 Figma 端插件，见 12）                                |
| 11  | 状态段读数形态                                | 探测后状态段仍为灰档「状态未知」+ 说明句，未回填探测结果                                                                                                                                                                                                                                                                                    | 达标                                                              |
| 12  | 状态路由字段数                                | 页内 `fetch('/figma-mcp/status')` → `200`，键集 `["state","pluginVersion","fileCount","boundFile","entryPath","lastError"]`（6，无 `enabled`）；`state="unmounted"`、`entryPath` 指向 `@figwright/mcp@0.6.0/dist/index.mjs`、`lastError="bridge call timeout after 30000ms (stderr: … became FOLLOWER (leader @ http://127.0.0.1:3055) …)"` | 达标（6 字段；桥入口解析成功，连接失败是本机无 Figma 会话的常态） |
| 13  | 取数次数（resource timing）                   | `/figma-mcp/status` × 3 = 挂载 1 + 测试后重拉 1 + 本次手工核对 1；`/figma-mcp/test` × 1；`@heavenzhen999/dsh-figma-mcp/client.js` × 1                                                                                                                                                                                                       | 达标（挂载 1 + 测试后 1）                                         |
| 14  | profile 条目残留                              | 该条目在 `cordis.patch.yml` 里只有 `id` / `name`，无 `config:` 子树；`config.enabled` 命中 0                                                                                                                                                                                                                                                | 达标                                                              |

## 复跑（定稿代码上的实测，2026-12-08）

复跑两次：第一次在「注释路径 + shared `README.md`」两处非行为改动之后（第 4、5 步与交互读数取自这一次）；第二次在 10 号票把配置面恢复为空面（`Config` 由模块根原样再导出）之后，只重取受它影响的读数——空 schema 是否会让宿主在一级包详情页派生出一张空表单，是本次裁定唯一新增的风险点。

1. `pnpm -C packages/dsh-figma-mcp build` → `RC=0`（`verify-skill-bundle` 通过），重启 3082 实例；
2. 包详情页（一级）`[data-plugin-config]` = **0**、`[data-settings-field-row]` = 0（两次复跑同值：宿主不按模块根 schema 派生表单，空 schema 不落任何节点）；
3. 组件详情页（二级）`[data-plugin-config]` = **1**、`[data-settings-field-row]` = 0、`[data-config-section]` = `["verify","status"]`、无「保存」/「恢复默认」（两次复跑同值）；
4. `GET /figma-mcp/status` → `200`，键集仍恰 6（`state`/`pluginVersion`/`fileCount`/`boundFile`/`entryPath`/`lastError`），`state="unmounted"`；
5. 点「测试连接」：进行中按钮文案变「测试中…」且 `disabled=true`、上一次结果清空（`[data-test-result]`=0）；结束后回「测试连接」+ 结果恰 1 条；状态段仍灰档「状态未知」，未回填；`/figma-mcp/status` 计数 2 → 3（挂载 1 + 测试后 1 + 本次手工核对 1），`/figma-mcp/test` = 1。

复跑细节（写入本案以免重放时卡住）：组件行整条 `<li>` 上派发 `click()` **不**触发导航，可点面是行内的 `<button>`（`li.querySelector('button, [role="button"], a')`）；插件列表渲染晚于插件页挂载，须轮询到 `运行中` 行出现再点。

## 偏离与等价性

- **偏离**：票面要求「3081 实例在跑（`DSH_HOME=~/.dsh-plugins-workspace`，profile `web`）并按当前 worktree 重链该 profile」。实测时该 profile 于 2026-12-07 被整体卸载过（留 `cordis.patch.yml.bak-unplug-all-20261207-164632`），`@heavenzhen999/` 链接目录与 figma 条目均不存在、3081 无监听。为不污染用户常驻环境，改为复制该 profile 到 `/tmp/dsh-t08` 起真实实例（端口 3082）。
- **等价性**：宿主代码、profile 内容、插件产物、渲染路径与 3081 完全同源；差异只有 `DSH_HOME` 位置与端口号。两条硬读数（包页 0 / 组件页 1）与其余 12 条读数都落在真实宿主的真实渲染树上，不是替身。
- **收尾**：核对结束后停掉 3082 进程（`pkill -f "bin.ts web --no-open --port 3082"`）；`/tmp/dsh-t08` 保留，供重放。
- 截图未落盘：chrome-devtools MCP 的文件写入被限制在其工作区根内，本 worktree 与仓库根都不在允许范围内；因此证据以 DOM 读数与 resource timing 记录为准（上表逐条可复算）。

## 交付备注（本 spec 范围外，不阻塞）

- 组件页与包详情页里展示的包 `README.md` 的旧口径**已回填**（2026-12-08，10 号票）：包 README 的简介、「配置入口的位置」、技能段、组件页段、`/host` 两张端点表与「配置」节，根 README 的包清单 / 两个开关的分工 / 跨包契约，以及 `docs/limits/figma-mcp.md` 的槽位与状态段口径，都改为行槽（`plugins.row.config`）、无字段、桥懒挂载的现状；`cordis.patch.yml` 注释里的 `insert.config` 说法同批改正。
