RC=0 失败清单=无

---
RC_CHECK_ALL: 0
RC_BUILD: 0
RC_SMOKE: 0
RC_FMT: 0
SMOKE: PASS
---

# 特性级机械检查（20261123-cost-panel-channel-members）

HEAD = `d5815b13`；基线 = `53a59ab3`；工作目录 = worktree `auto-981b89de`。

## 失败清单

### RC_CHECK_ALL=1 — `lint`（1/9 项失败，其余 8 项 ok）
日志：[gate-all.log](task-back/gate-all.log)（lint 段 L3–L10，末尾汇总 L821–L837）。`5 problems`，均为静态告警，非运行期失败。

| # | 位置 | 规则 | 归属 |
|---|---|---|---|
| 1 | `packages/dsh-cost-panel/tests/behaviors/channel-members-e2e.spec.ts:56:7` | `no-unused-vars`：`CH_ADDED` 声明未使用 | 本特性引入（6.1 `8a4bbe86`） |
| 2 | `packages/dsh-cost-panel/tests/client/channel-label-display.spec.tsx:129:11` | `no-unused-vars`：`peers` 未使用 | 本特性引入（5.3 `72300a38`） |
| 3 | `packages/dsh-cost-panel/tests/routes/index.spec.ts:527:42` | `no-unused-vars`：参数 `providerId` 未使用 | 本特性引入（6.3 `d5815b13`） |
| 4 | `packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx:66:8` | `no-unused-vars`：`type PanelProviderId` 导入未使用 | 本特性引入（5.3 `72300a38` 删掉了基线 L205 唯一使用点；导入行本身来自 v0.10.0 `da745381`） |
| 5 | `packages/dsh-cost-panel/tests/routes/state-provider-unavailable.spec.ts:1:1` | `dsh(no-plan-coordinate)`：文本引用计划期坐标 | 本特性改写触发（4.1 `b64f5dc0` 改写 L2 文档注释）。基线同位置亦含「任务 14.2，需求 1.5」，是否基线即红未能证伪，归属存疑 |

注意：`check:all` 内的 `fmt:check` 是 ok，本轮独立跑的 `pnpm fmt:check` 同样 RC=0（两处不矛盾）。

### RC_SMOKE=1 — `MANUAL_REQUIRED`（环境不具备，不计为 PASS/FAIL 之外的成功）
日志：[smoke.log](task-back/smoke.log)。`scripts/smoke.mjs` 首行即退出：`[dsh-plugins] 未找到 dsh CLI（ENOENT）。本仓插件要求 dsh >=0.1.5-rc.1`。缺项 = PATH 上的 `dsh` 可执行（`which dsh` 为空）。构建已成功（RC_BUILD=0），故阻点只在 CLI 安装，不在代码。

### RC_BUILD=0、RC_FMT=0
日志：[build.log](task-back/build.log)（8 包 build 全绿）、[fmt.log](task-back/fmt.log)（`652 files` 全部格式正确，29–37ms）。

## 残留标记
扫描边界：`packages/dsh-cost-panel/src` + `packages/dsh-cost-panel/tests`，pattern `TBD|TODO|FIXME|HACK|XXX`。
**命中 0 条**（`rg` 退出码 1 = 无匹配，非报错）；本特性引入 **0 处**。日志：[residual-markers.log](task-back/residual-markers.log)。

## 密钥扫描
扫描边界同上，pattern `password\s*=|api_key\s*=|secret\s*=|token\s*=`（忽略大小写）。
**命中 12 条，真值 0 处**，全部为测试替身 / 标识符。日志：[secret-scan.log](task-back/secret-scan.log)。

- 测试替身（伪造 `sk-` 前缀假钥匙，7 条）：`state-instances.spec.ts:271`、`channel-members-e2e.spec.ts:47,48,49`、`index.spec.ts:409`（断言明文钥匙不得外泄的红线用例）、`amr-config.spec.ts:29`（注释明写「不应用例外泄的密钥明文」）、`credential-chain.spec.ts:36`。
- 方法调用 / 形参命名，无值（2 条）：`credentials.spec.ts:73`、`provider-credential-source.spec.ts:42`（`resolver.withSecret(channelId, ...)`）。
- 变量 / 函数标识符，值为缓存键或 CSS 变量名（3 条）：`src/behaviors/harness-providers.ts:414`（`token` = 路径+序号拼的缓存键）、`src/behaviors/credentials.ts:323`（`useSecret` 函数名）、`strip-cover.spec.tsx:167`（`heightToken = tokenOf('--dcp-card-h')`，CSS token）。
- `src` 侧无任何 `password=|api_key=|secret=` 字面赋值；密钥读取走配置/凭据链，非硬编码。

RC=1

## 整改后复跑（控制器执行，2026-11-23 16:0x）

首轮机械检查的 5 条 lint 与随后引入的 1 处格式问题已就地修掉，改动如下：

| # | 文件 | 改法 |
|---|---|---|
| 1 | `tests/behaviors/channel-members-e2e.spec.ts` | 删未使用的 `CH_ADDED` 常量 |
| 2 | `tests/client/channel-label-display.spec.tsx` | 删未使用的 `peers` 局部变量 |
| 3 | `tests/routes/index.spec.ts` | 未使用形参 `providerId` → 标 `_` 前缀 |
| 4 | `src/client/components/settings/config-provider-card.tsx` | 删未使用的 `type PanelProviderId` 导入（并 `pnpm fmt` 复原格式） |
| 5 | `tests/routes/state-provider-unavailable.spec.ts` | 注释里的计划期条目编号 `（U1 / U3）`、`（U4 / U5 / U6）`、`（U7 / U8）` 与标题前缀 `T1` 就地改写为该处当前规则（`R-1-CM-DOC-2`）；未削弱任何断言 |

复跑结果：`pnpm check:all` **RC=0，9/9 项全过**（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）。
冒烟从 `MANUAL_REQUIRED` 升为 **PASS**：PATH 上无 `dsh` 时用 `deepseek-harness` checkout 的 dev CLI 做临时 shim（`/tmp/dsh-shim/dsh`）跑 `pnpm smoke`，
结果 `RC=0`：8 个插件真 boot、roster 8 条目、零未激活条目、根路径 HTTP 303（`smoke.log`）。
