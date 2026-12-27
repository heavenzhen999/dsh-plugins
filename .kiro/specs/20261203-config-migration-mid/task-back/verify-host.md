# T7.2 装进宿主：落位、并存、读写与停用面 —— 实机核对

票面要求逐项一行结论。读数全部取自**运行中的宿主实例**（合成液 2026-12-05），不是源码推断。

## 环境读数

| 项 | 读数 |
| --- | --- |
| 宿主进程 | `node --import tsx/esm apps/cli/src/bin.ts web --no-open --port 3081`（pid 83999），`DSH_HOME=~/.dsh-plugins-workspace` |
| 页面 | `http://127.0.0.1:3081/`（插件 → 已安装 → 包详情页；设置 → 内置插件 → Heaven 插件） |
| 已装版本 | `dsh-figma-mcp` 0.5.0 / `dsh-open-in-editor` 0.13.0 / `dsh-git-worktree` 0.15.0（`profiles/web/package.json` 依赖与 `node_modules/@heavenzhen999/*/package.json` 逐字相同） |
| 已装产物槽面 | 三包 `lib/client.js` 里 `plugins.bundle.config` 命中 5 / 4 / 3 处，旧子槽字面量 `heaven.plugins.settings.item` **0** 命中（ui-plus 6 处、prompt-hub 5 处属未迁移包，符合预期） |
| 配置文件 | `profiles/web/cordis.patch.yml`（插件配置落各挂载块 `config:` 段），核对前 md5 `67d75575d88f85d5bd06c6659285d330` |
| 组件级快照 | 定向跑四份 spec：`dsh-plugin-shared` 28/28、`dsh-figma-mcp` 22/22、`dsh-open-in-editor` 8/8、`dsh-git-worktree` 11/11，全绿（日志 `task-back/logs/T7.2-settings-tests.log`、`task-back/logs/T7.2-shared-page-spec.log`） |

## 逐项结论

| 票面项 | 结论 | 证据（实机 / 快照） |
| --- | --- | --- |
| 1.1 落位：配置卡在包描述之后、条目列表之前 | **通过** | 三页几何与 DOM 序同判。figma：描述区 `263–849` → 卡 `881–1257` → 「包含的组件」`1289`；open-in-editor：`285–871` → `903–1288` → `1320`；git-worktree：`285–871` → `903–1371` → `1403`（单位 = 含滚动的页面流坐标；`compareDocumentPosition` 三页均为 描述→卡→条目列表） |
| 1.2 各包配置项只在自己页出现一次 | **通过** | 三卡字段集互不相交：figma =（启用）+ 使用前置 + 测试连接 + 状态四档；open-in-editor =（覆盖会话打开菜单 / 工作区菜单打开行 / 注入编辑器行）；git-worktree =（worktree 徽章 / 「⋯」菜单分叉入口 / 新建会话页武装入口 / 侧栏「Worktree 管理」行）。聚合 Tab 的弹层正文里 `dsh-figma-mcp` / `dsh-open-in-editor` / `dsh-git-worktree` 三个包名与三组字段标签**零命中** |
| 1.3 聚合 Tab 仍可打开且只列 ui-plus / prompt-hub | **通过** | 设置 → 内置插件 → `Heaven 插件`（`aria-selected=true`）正文只有两张卡：`界面增强（UiPlus）v0.5.0`、`提示词库（PromptHub）v0.1.0`；三包条目已不在此 |
| 1.4 改动进草稿、点保存才写盘、重开同值 | **通过** | git-worktree 页把「worktree 徽章」由 `true→false`：文件 mtime 仍 `Nov 24 18:33:54`、md5 仍 `67d755…`、无 `git-worktree` 挂载块（草稿未落盘）。点「保存」后 mtime `Dec 5 11:53:56`，diff 只多四行 `config: showSessionBadge: false`（无其它键）。返回列表重进该页，开关读 `false`、保存键置灰。跨包读同一份盘：open-in-editor 三开关 = `true / false / false(联动禁用)`，figma 启用字段 = `true`，与 `cordis.patch.yml` 的 `enabled: true`、`showWorkspaceMenu: false`、`showWorkspaceEditorRows: false` 逐键相同 |
| 4.3 底部只有「保存」一个按钮 | **通过** | 三卡底部行（`DIV._footer_ft7vz_16`）DOM 子节点只有 `<button>保存</button>`；卡内其余按钮（每字段一枚「恢复默认」、figma 的「测试连接」）全在字段行 / 段容器里，不进底部行 |
| 4.4 保存失败文案在底部左侧且已保存取值不变 | **通过** | 注入写失败（`chmod 0555 profiles/web`，阻塞写与原子替换）后点保存：底部行首个子节点为 `P._failed_ft7vz_23`「本部署没有接受这些值，已保留供你修改。」，`left=328`，保存键 `left=1096` —— 同一 flex 行内文案在左、键在右。文件 md5 与失败前逐位相同（`e29bf26688541ba005a28887fa3c0c44`），已保存取值未变；chmod 还原后保存成功 |
| 1.5 前半「其余字段仍可编辑」 | **通过（组件级）** | `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx:300`「启用字段为假时仍按已保存取值成页（插件停用不改配置页的可读性）」显式断言 `state.writable === true`，即停用位为假不把整页锁成只读。实机不可判：行开关关闭后该包 browser half 不加载、配置节整节消失（D-01），故本行只到组件级 |
| 1.5 后半「页仍可打开并读到已保存取值」 | **未核过** | 行停用场景在真宿主上不可达：`plugins.bundle.config` 条目随 browser half 一起消失，宿主按已注册 key 集合决定是否渲染配置节。按 D-01 记未核过，不记通过；承接见下方「未核过与承接」 |
| 10.2 启用字段不可用 + 就地提示 | **承接（不核过）** | 缺行状态信号（`ConfigFormSnapshot` 无行启用态），本批不造第二套注入面。旁证：open-in-editor 卡里「注入编辑器行」在前置开关关闭时确为 `disabled` 且就地给提示「该选项不可用；先打开『工作区菜单打开行』」——说明**卡内联动**的提示面存在，但不由插件行状态驱动，不能当作 10.2 已实现 |
| 10.3 行停用时启用字段按已保存取值展示 | **通过（组件级）** | 同一处快照（`plugin-config-page.spec.tsx:300-317`）断言停用位为假时 `state.value` 仍是已保存的 `{ enabled: false, threshold: 42 }`，不清空、不改写。实机侧同一整节不可达（同 D-01） |

## 未核过与承接

1. **1.5 后半（页仍可打开并读到已保存取值）** —— 未核过。承接出处 `docs/todo/20261203-配置页迁移差异.md` 第 1 节 `D-01`（含宿主 `PluginManagerPage.tsx:1817` 的 `configured=…` 与 `config-ledger.ts:40-52` 的 key 集合判据），并进 8.1 未满足清单。要收口须宿主把按包配置槽的生命周期改成「行关闭后条目保留」，属上游，单独立项。
2. **10.2（启用字段不可用 + 就地提示）** —— 承接，出处同一 `D-01`，并进 8.1 未满足清单。
3. 两者均不得以「组件级已绿」代替实机通过。

**重放命令（实机半区）**

```sh
export PATH="$HOME/.nvm/versions/host/v22.20.0/bin:$PATH"
DSH_HOME=$HOME/.dsh-plugins-workspace dsh web --no-open --port 3081
# 浏览器打开 http://127.0.0.1:3081 → 插件 → 分别进三包详情页
# 1.1/1.2/4.3：卡位于描述与「包含的组件」之间；卡底只有一个「保存」
# 1.3：设置 → 内置插件 → Heaven 插件，应只剩 UiPlus / PromptHub 两张卡
# 1.4：改一个开关 → profiles/web/cordis.patch.yml 的 mtime 不变；点保存 → 只多出该字段一行
# 4.4：chmod 0555 ~/.dsh-plugins-workspace/profiles/web 后点保存 → 底部左侧出现失败文案、md5 不变；
#      随后 chmod 0755 ~/.dsh-plugins-workspace/profiles/web
```

**组件级快照重放**

```sh
pnpm -C packages/dsh-plugin-shared exec vitest run tests/client/components/settings/plugin-config-page.spec.tsx
pnpm -C packages/dsh-figma-mcp exec vitest run tests/client/components/settings/figma-mcp-settings-card.spec.tsx
pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/settings/settings-card.spec.tsx
pnpm -C packages/dsh-git-worktree exec vitest run tests/client/components/settings/settings-register.spec.tsx
```

## 环境还原记录

- `cordis.patch.yml`：核对前已备份到 `/tmp/cordis.patch.before-7.2.yml`；本轮保存测试写出过 `showSessionBadge: false` / `true` 两版，收尾用备份还原，md5 回到 `67d75575d88f85d5bd06c6659285d330`（与开工前逐位相同，`git-worktree` 挂载块 0 存在）。还原后重进三包页面读数仍为默认值，说明宿主读到的是还原后的盘面。
- 目录权限：`chmod 0555` 注入失败后已还原为 `0755`，无遗留临时文件。
- 装宿主时的前置修复（`~/.dsh-plugins-workspace/profiles/web` 里悬空的 `dsh-whale-on-desk` 束条目导致 `dsh plugin add` 解析失败）已在 7.1 收口，不在本票重复。
