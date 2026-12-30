STATUS: READY_FOR_REVIEW
TASK: 4.4
RC: build=0 smoke=0 manual-smoke=0 check-repo=0
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-4.4.log

---

## 运行环境

| 项 | 值 |
| --- | --- |
| 宿主 | DSH 桌面版内置 `dsh` CLI，版本 `0.2.2-rc.5`（不在 `PATH` 上，运行时临时补入） |
| Node / pnpm | `v24.22.2` / `12.18.0` |
| 系统 | macOS `27.3.1` |
| DSH_HOME | `pnpm smoke` 每轮自建系统临时目录（`mktemp -d`），与日常 `~/.dsh` 完全隔离，跑完即删 |
| profile | 临时 `smoke` profile，由 `dsh --from-default-profile web` 初始化（含官方默认插件集） |
| 装载方式 | 仓内 8 个 bundle 包软链入 profile 的 `node_modules/<scope>/` 并写入 `dsh.profile.bundles`（等价 `dsh plugin add` 的解析结果，不走网络） |

## 命令与 RC

| 命令 | RC | 结论 |
| --- | --- | --- |
| `pnpm -r build` | 0 | 8 个 bundle 包 `lib/index.js`（双半区包另含 `lib/client.js`）产物齐全 |
| `PATH=<dsh CLI 目录>:$PATH pnpm smoke` | 1（首轮）→ **0** | 首轮在 boot 前因既有脚本取根缺陷失败；授权修一行后重跑六步全过 |
| `PATH=<dsh CLI 目录>:$PATH node $TMPDIR/dsh-smoke-4.4.mjs`（等价冒烟，仓外临时脚本） | 0 | 真 boot、零降级、HTTP 可达、双条目共存、客户端入口 200 |
| `pnpm check:repo` | 0 | 修复后仓门禁扫描 6 项通过，未引入红点 |

`pnpm smoke` 首轮失败输出（已脱敏，原文见日志「缺陷登记」节）：

```text
[dsh-plugins] 未找到 packages/ 目录：<repo>/scripts/packages
[ELIFECYCLE] Command failed with exit code 1.
```

修复后重跑输出（`SMOKE_RC=0`）：

```text
[1/6] 产物齐全：8 个 bundle 包 × lib/index.js（声明 dsh.client 的双半区包另含 lib/client.js）
[2/6] 临时 profile 就绪：$TMPDIR/profiles/smoke
[3/6] bundle 挂载：8 个包已链入 profile
[4/6] 组合校验：8 个条目均在 roster 中
[5/6] 服务已启动：http://127.0.0.1:60829/?token=***
[6/6] HTTP 可达：根路径 303
验证证据：启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无
```

## 启动方式与可访问 URL

- 启动方式（`pnpm smoke` 与等价冒烟同构）：`dsh --profile smoke --port 0 --no-open`，
  `DSH_HOME=<临时目录>`；`--port 0` 由系统分配空闲端口，`--no-open` 不拉浏览器。
- 本次 `pnpm smoke` 打印：`dsh web: http://127.0.0.1:60829/?token=***`（token 已脱敏；端口每轮随机）。
- 访问形态：带 token 的根路径 → `303`（信任栅栏接受 token 后重定向）；带 `Set-Cookie` 再请求 → `200`，UI 页面 44919 字节。
- 等价冒烟脚本：`$TMPDIR/dsh-smoke-4.4.mjs`（仓外，自带进程组清理与临时目录回收），全文见日志。

## 运行时核对结论

1. **冒烟六步全过**：产物校验 → 临时 profile → 8 包挂载 → 组合校验（8/8 在 roster）→ 真 boot → HTTP 303。
2. **零未激活 / 零导入失败**：启动输出全文扫描 `did not activate|failed to import`，命中 0 条（脚本第 5 步判据，任一命中即失败）。
3. **菜单贡献与设置卡可加载**：UI HTML 模块清单含 `@heavenzhen999/dsh-open-in-editor/client.js`，该入口请求 `200`、2924196 字节；响应体内检索到 `editorPreferences`、`showCopyDirectory`、`已安装软件`、`在应用中打开` 四个本特性标记（三开关 + 表格 + 父项文案）→ 客户端半区（菜单贡献与设置卡注册）随宿主组合成功下发。
4. **官方 `open-in-app` 共存未变**：roster 内 `open-in-app` 与 `open-in-editor` 双条目均在；UI 模块清单同时含 `@deepseek-ai/dsh-client-ui-open-in-app/client.js`（官方）与本插件入口，官方入口同样 `200`。未发生自动检测、隐藏或停用。
5. **官方插件与宿主源码未被修改**：官方插件随 DSH 桌面版以 `app.asar` 分发（仓外、只读，mtime 早于本次会话），仓内不存在其源码副本；`git diff --name-only master...HEAD` 过滤 `open-in-app` / `app.asar` / `dsh-client-ui` 无命中。

## 边界外修复（已授权，唯一一处）

| 项 | 内容 |
| --- | --- |
| 文件与行 | `scripts/base/install/shared.mjs:32` |
| 改动 | `REPO_ROOT` 的解析深度 `'../..'` → `'../../..'`（一行，`git diff` 仅此 1 处） |
| 理由 | 该文件位于 `scripts/base/install/`，上一行注释本意即仓库根；原值落在 `scripts/`，导致 `PACKAGES_DIR` 指向不存在的 `<repo>/scripts/packages`，`pnpm smoke` / `pnpm install:local` / `pnpm uninstall:local` 三条入口在启动前即失败 |
| 授权依据 | 裁决原文：「授权修 … 这是启动冒烟的前置缺陷」，并要求回执如实标注 |
| 验证 | 修后 `pnpm smoke` RC=0；`pnpm check:repo` RC=0；未改其他源码 |

该缺陷非本特性引入：文件自成仓首个提交（`04444c3 first commit`）后未被改动，master 同一行内容相同。

## 边界声明

- 除上述经授权的一行修复外，未改任何仓库源码；未改 `tasks.md`；未创建提交。
- 本票产物仅两份：`task-back/impl-4.4.log`、`task-back/impl-4.4.md`；日志/回执中不含本机绝对路径（临时目录与 token 已脱敏）。
