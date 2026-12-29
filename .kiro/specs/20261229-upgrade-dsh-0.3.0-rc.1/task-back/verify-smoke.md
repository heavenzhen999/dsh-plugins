RC=0 ｜ 失败清单：无 ｜ 真实 0.3.0-rc.1 宿主 CLI 下 `pnpm smoke` 6/6 步通过
# 任务 6.2 真实 0.3.0-rc.1 宿主启动冒烟

边界：VerificationHarness；需求：1.5、5.4；依赖：6.1（`lib/` 已构建，未清理）。

## 宿主 CLI
- CLI 绝对路径：`/tmp/dsh-cli-rc1/node_modules/.bin/dsh`
- 安装：`npm install --prefix /tmp/dsh-cli-rc1 --no-audit --no-fund --registry=https://registry.npmjs.org/ @deepseek-ai/dsh@0.3.0-rc.1` → RC=0；仓内 `package.json` 与 `pnpm-lock.yaml` 未被改动（`git status --porcelain` 为空）
- 版本：`dsh --version` → `0.3.0-rc.1`；`node_modules/@deepseek-ai/dsh/package.json` 的 `version` = `0.3.0-rc.1`；语义等于要求值（无前导 `v` 包装，无需归一）
- 运行环境：Node `v24.22.3`（`source ~/.nvm/nvm.sh && nvm use 24.22.3`）、pnpm `12.18.0`

## 启动与检查（脚本口径，逐项）
| 检查项 | 结果 |
|---|---|
| 1/6 产物齐全 | 8 个 bundle 包 × `lib/index.js`；声明 `dsh.client` 的双半区包另含 `lib/client.js` |
| 2/6 临时 profile | 脚本自建临时 `DSH_HOME`（`mkdtemp`，`<TMPDIR>/dsh-smoke-2fTC3n`），`--from-default-profile web --dump-config` 退出码 0 |
| 3/6 bundle 挂载 | 8 个包链入 profile 的 `node_modules`，写入 `dsh.profile.bundles` |
| 4/6 组合校验 | 宿主 `--dump-config` 退出码 0；8 个条目全部在 roster（8/8） |
| 5/6 服务启动 | `http://127.0.0.1:54203/?token=***`，**零未激活条目**（无 `did not activate` / `failed to import`） |
| 6/6 HTTP 可达 | 根路径 `303`（带 token 经信任栅栏重定向 UI），判据 2xx/3xx 成立 |

## 兼容性校验（需求 1.5）
- 宿主侧：`dsh --profile smoke --dump-config`（真实 0.3.0-rc.1 CLI）退出码 0，8 个条目全部入 roster，组合输出无 `did not activate` / `failed to import` / engines 拒绝文案
- 插件侧：8/8 包 `engines.dsh` = `>=0.3.0-rc.1 <0.4.0`，对 CLI 版本 `0.3.0-rc.1` 满足；8/8 包 `engines.node` 对 `v24.22.3` 满足（`semver.satisfies`，探针见下）
- 失败清单：无

## 已激活条目（8/8，零未激活）
`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`

## 清理与复用
- 冒烟脚本自建临时 `DSH_HOME` 后自行 `rmSync` 删除；boot 进程组按 SIGTERM→SIGKILL 结束，检查无残留 `dsh` 进程
- 兼容性探针临时 home（`<TMPDIR>/dsh-compat-probe-*`）亦删除；探针脚本在仓外 `/tmp/probe-compose.mjs`，不入库
- 临时 CLI（`/tmp/dsh-cli-rc1`）保留，供 6.3 直接用同一 0.3.0-rc.1 CLI 建临时 profile；未保留可复用 profile（冒烟 profile 仅软链，已随 home 删除）
- 全程未执行会改写锁文件的 `pnpm install` / `check:pkg`

## 证据
- 全量日志：`task-back/verify-smoke.log`（冒烟 9 行 + 探针 22 行，原样落盘）
- 探针输出中的 `SUMMARY plugins=8 allAccept=8/8`

退出码 0
