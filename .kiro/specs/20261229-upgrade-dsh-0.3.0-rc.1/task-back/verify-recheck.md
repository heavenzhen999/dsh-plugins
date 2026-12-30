RC=0 ｜ 失败清单：无
# 任务 7.3 证据落盘与复核（最终）

## 1. 证据文件清单与首末行核对

| 证据/产物 | 首行 | 末行 | 备注 |
|---|---|---|---|
| `task-back/verify-full.md` | `RC=0 ｜ 失败清单：无（15/15 项通过）` | `退出码 0` | 最终全量门禁；`verify-full.log` 807 行、末行 `check:all 通过（15 项）`；9 包 289 文件 / 5683 用例 |
| `task-back/validate-full.md` | `RC=0 ｜ 失败清单：无（31 条需求无未满足项；真机观测边界见 §2）` | `退出码 0` | 结论 `GO`；31 条矩阵全满足；4.2/4.4 的单测边界见 §2 |
| `task-back/verify-smoke-final.md` | `RC=0 ｜ 失败清单：无` | `退出码 0` | 最终 HEAD 重跑；`verify-smoke-final.log` 6/6 步、8 条目、零未激活、HTTP 303 |
| `task-back/verify-gui-r5.md` | `RC=1 ｜ 失败清单：...` | `退出码 1` | 第 5 轮：通知完成事件未发声（保留为缺陷取证） |
| `task-back/verify-gui-r6.md` | `RC=0 ｜ 失败清单：无` | `退出码 0` | 第 6 轮：修复后通知完成事件 PASS；4.1/4.3/5.5/5.6 回归通过；4.2/4.4 单测覆盖 |
| `task-back/verify-gui.md` | `RC=0 ｜ 失败清单：无（...）` | `退出码 0` | 真实 0.3.0-rc.1 GUI 第 4 轮（配置卡/控制台/会话菜单） |
| `task-back/verify-build.md` | `RC=0 ｜ 失败清单：无` | `退出码 0` | 6.1 构建/外置证据；最终 build 已含在 `verify-full.md` |
| `task-back/verify-boundary.md` | `RC=0 ｜ 失败清单：无（0 项）` | `EXIT_CODE=0` | 6.4 交付边界；§6 记录用户 2026-12-29 批准的规则面例外 |
| `task-back/verify-completion.md` | `STATUS=GO ｜ RC=0 ｜ 失败清单：无` | `退出码 0` | 7.2 FEATURE_GO 断言结论 = GO |
| `task-back/verify-recheck.md` | 本文件 | `退出码 0` | 7.3 证据复核 |
| `task-back/review-7.1.md` | YAML | SUMMARY 行 | 读同一份 7.1 证据；仅轻量跑 `check:r-test`，未重跑全量 |
| `task-back/review-6.3.md` | YAML | SUMMARY 行 | 6.3 证据评审 |

## 2. 同为一份证据、无各跑一次

- 最终全量门禁由控制器在最终代码（通知修复后）上跑一次 `pnpm check:all` 并落盘 `verify-full.log`；`verify-full.md` / `validate-full.md` / `verify-completion.md` 与复核都引用这一份证据，不再重复全量。第 5 轮失败后重跑属「代码有改动」的必要刷新；此前 7.1 原跑与两次失败尝试保留为历史日志（`.attempt*.log`）。
- 最终 HEAD 冒烟在通知修复后重跑一次（`verify-smoke-final.log`），未重复执行；本复核引用该证据。
- 6.3 第 5 轮真机在用户加好 provider / 启动 Open Design 后跑出 RC=1（通知失败）；修复后重启宿主跑第 6 轮 RC=0，并保留 `r5` 失败证据与 `r6` 通过证据（两个不同代码状态，属必要重跑）。
- 各任务评审与 `verify-*` 文件读取同一批落盘证据，没有各自另起第二轮全量。

## 3. 可复跑命令与预期退出码

- `source ~/.nvm/nvm.sh && nvm use 24.22.3 && pnpm check:all` → 预期 `RC=0`（15/15；9 包 289 文件 / 5683 用例；日志格式见 `verify-full.log`）。
- `PATH=/tmp/dsh-cli-rc1/node_modules/.bin:$PATH pnpm smoke`（Node 24.22.3、CLI `0.3.0-rc.1`）→ 预期 `RC=0`（6/6 步、8 条目、零未激活、HTTP 303）。
- `node scripts/check/r-test/index.mjs` → 预期 `RC=0`（5 项，含 3 条新增降级点登记）。
- `node scripts/check/r-docs/index.mjs` → 预期 `RC=0`（12 项）。
- 真机 GUI 复跑需 Playwright/Chrome、临时 `DSH_HOME` 与 provider 凭据；步骤与截图见 `/tmp/gui-6-3/` 与 `verify-gui-r6.md`（临时环境，不入库）。
- 依赖环境：临时 CLI 在 `/tmp/dsh-cli-rc1`；临时宿主 `DSH_HOME=/tmp/dsh-gui-provider-home`、profile `gui`；如已清理，按 6.2 方式在临时目录 `npm install @deepseek-ai/dsh@0.3.0-rc.1` 并重建临时 profile 复跑。

## 4. 落盘路径回写

证据路径已写入 `tasks.md` 末尾「Verification Evidence」节；可据此定位并复跑。最终结论见 `verify-completion.md` §1（GO）。

退出码 0
