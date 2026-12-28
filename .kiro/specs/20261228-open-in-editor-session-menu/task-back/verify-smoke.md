---
STATUS: DONE
TASK: 4.3
RC: 0
EVIDENCE: task-back/verify-smoke.md
---

## 冒烟结论

结论：`MANUAL_VERIFY_REQUIRED`。

启动、共存、手动停用与官方文件树/文档预览/快捷键均已取得真实宿主运行时证据；未验证项为官方 `ui-open-in-app` 的**交付物文件动作按钮**（`deliverables.file.actions` 槽渲染出的打开按钮）未在真实 UI 中目视核对：隔离 profile 没有真实交付回合（缺少 `deliverables/presented`），也未登录或配置模型凭据以产生真实交付物，故不伪造通过。其余未单点项与限制见失败清单。

## 启动与共存核对

- 环境与隔离：宿主 CLI 为 `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`（`0.2.2-rc.5`）；本包 `@heavenzhen999/dsh-open-in-editor@0.1.1`。全部命令使用临时 `DSH_HOME=/tmp/dsh-oe-43-home`、临时 `HOME=/tmp/dsh-oe-43-userhome`，并通过临时 profile 的 `workspace-controller.documentsDirectory` 把默认工作区固定到 `/tmp/dsh-oe-43-docs`；未读写真实 `~/.dsh` 配置或凭据文件。
- 构建：`pnpm -C packages/dsh-open-in-editor build` → RC=0，生成 `lib/index.js` 与 `lib/client.js`。
- 隔离 profile：`dsh --profile smoke --from-default-profile web` 初始化；`dsh plugin --profile smoke add ./packages/dsh-open-in-editor` → RC=0，profile `package.json` 的 `dsh.profile.bundles` 同时包含 `web` 模板与 `@heavenzhen999/dsh-open-in-editor`。
- 启动：真实宿主 Web 服务启动日志仅有 `dsh web: http://127.0.0.1:<port>/?token=…`，无 `did not activate` / `failed to import` 降级告警；boot HTML 的客户端插件清单同时包含 `@heavenzhen999/dsh-open-in-editor/client.js` 与 `@deepseek-ai/dsh-client-ui-open-in-app/client.js`。
- 共存 HTTP 探测（两插件均启用）：本包 `GET /api/dsh-open-in-editor/editors` → 200；官方 `GET /open-in-app/apps` → 200（`["finder","vscode","github","ghostty","terminal"]`）；官方 `GET /open-in-app/icon/finder` → 200（`image/png`）。
- 会话行菜单（真实浏览器，chrome-devtools MCP）：在隔离 profile 的临时非空白会话上打开会话行菜单，同时出现本包「打开方式」与官方「在应用中打开」；两者均可展开——本包子菜单为「访达 / VS Code / GitHub Desktop / Ghostty / 终端 / 复制目录」，官方子菜单为「访达 / VS Code / GitHub Desktop / Ghostty / 终端」。
- 会话头「更多操作」菜单：同一会话头菜单同时出现本包「打开方式」与官方「在应用中打开」；本包项可展开出上述子菜单。
- 动作：本包「复制目录」点击后菜单关闭、无控制台错误；本包「访达」点击后观测到 `POST /api/dsh-open-in-editor/open-editor → 200`；官方快捷键 `Meta+Shift+O` 触发 `POST /open-in-app/open → 200`。
- 官方文件树与文档预览：右侧栏文件树显示临时工作区文件（`sample.md`、`hello.txt`），顶部出现官方按钮「用 访达 打开」与「更多打开方式」；点击 `sample.md` 后文档预览正常渲染 Markdown，并显示官方动作按钮「打开方式」「用 Xcode 打开」「更多打开方式」「显示文件树」。

## 手动停用官方核对

- 未改写官方状态：安装插件前 profile `cordis.patch.yml` 为 `[]`；执行 `dsh plugin add` 后仍为 `[]`，`--dump-config` 中 `open-in-app` 与 `ui-open-in-app` 条目在安装前后逐字相同且无 `disabled`；共存运行期间 profile 仅出现隔离用 `documentsDirectory` 配置与宿主自行写入的 `welcomeNoticeVersion`，未出现本包写入的官方停用配置。
- 手动停用模拟（仅改临时 profile）：在临时 profile `cordis.patch.yml` 中为 `open-in-app` 与 `ui-open-in-app` 增加 `disabled: true`；`--dump-config` 显示两个官方条目均为 `disabled: true`，本包 `heavenzhen999-dsh-open-in-editor` 条目保持启用。
- 停用后启动：启动日志无降级告警；boot HTML 的客户端插件清单仅包含本包，不再包含 `@deepseek-ai/dsh-client-ui-open-in-app`；本包 `GET /api/dsh-open-in-editor/editors` → 200，官方 `GET /open-in-app/apps` → 404。
- 停用后菜单：会话行菜单与会话头「更多操作」菜单均只出现本包「打开方式」，不再出现官方「在应用中打开」；本包项可展开，子菜单仍为已装编辑器与「复制目录」。
- 说明：停用通过临时 profile 的 patch 条目模拟手动停用（未点击插件列表 UI 按钮），未修改仓库内受版本控制的 `cordis.patch.yml`，也未触碰真实用户配置目录。

## 失败清单

- 产品失败项：无。
- 未验证项：
  - 官方交付物按钮（`deliverables.file.actions`）未在真实 UI 目视核对：隔离 profile 无真实交付回合且无模型凭据生成交付物（`MANUAL_VERIFY_REQUIRED` 的原因）。
  - 官方会话菜单项未单独点击（官方启动控制器链路已由官方快捷键 `Meta+Shift+O` 的 `POST /open-in-app/open → 200` 核对）。
  - 复制目录的剪贴板内容未回读（浏览器剪贴板读取权限被拒）；点击后无控制台错误、无失败提示。
- 冒烟设置调整（非产品缺陷）：空白会话不挂会话行菜单，故在临时 profile 合成了一个非空白会话用于 UI 核对；首次合成使用 `turn: 0` 被宿主格式校验拒绝（`turn/start does not open the expected turn`），改为 `turn: 1` 后会话正常打开。

## 证据路径

- 完整命令输出与观测记录：`task-back/impl-4.3.log`
- 本报告：`.kiro/specs/20261228-open-in-editor-session-menu/task-back/verify-smoke.md`
- 实现回执：`task-back/impl-4.3.md`
- 清理：隔离宿主进程已停止，浏览器隔离页已关闭；`/tmp/dsh-oe-43-*` 临时目录与敏感临时文件已删除。
