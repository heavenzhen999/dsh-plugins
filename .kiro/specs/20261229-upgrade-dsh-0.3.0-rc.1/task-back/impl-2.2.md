---
STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要

1. 只改 `pnpm-workspace.yaml` + `pnpm-lock.yaml`（外加本回执）；未动 `tasks.md`、9 个 `package.json`、源码/测试/README/`.nvmrc`，未创建提交。
2. `overrides` 同批精确钉版：`'@deepseek-ai/cordis': '4.2.0'`、`'@deepseek-ai/cordis-plugin-loader': '1.2.0'`、`'@deepseek-ai/schemastery': '3.20.0'`；`cordis-plugin-include` 不在图中，未加。8 条安全 overrides（vite 8.4.6 / ws 8.23.0 / semver 7.8.6 等）与 `allowBuilds` 原样保留。
3. 注释按评审意见重写：说明宿主 0.3.0-rc.1 的 peer 下界为 `~4.2.0` / `~1.2.0` / `~3.20.0`，三者需同批钉版；上一轮「不可满足 / 钉死会把不兼容组合静默写入」的错误结论已删除。
4. `minimumReleaseAgeExclude` 仍为清理后状态（15 条旧条目已删、无新增）：本轮 `pnpm install` 无任何 `minimumReleaseAge` 拦截，日志含 "✓ Lockfile passes supply-chain policies"。
5. 解析核对（锁文件键）：`cordis 4.2.0`、`cordis-plugin-loader 1.2.0`、`schemastery 3.20.0`、`react`/`react-dom 19.3.1`、`@types/react 19.3.4`、`@types/react-dom 19.3.0`。
6. 残留核对：`cordis@4.2.1|schemastery@3.20.1|loader@1.2.1` 命中 0；`0.2.2-rc.5` 命中 0；`dsh-client-runtime` / `dsh-client-ui-settings-plugins` 各 0；宿主包 29 处全为 `0.3.0-rc.1`。
7. 安装：`pnpm install` RC=0；`pnpm install --frozen-lockfile` RC=0 且 "Lockfile is up to date"。
8. `pnpm peers check`：32 项 `✕ missing peer`，与上一轮基线 **逐行相同**（`diff` 的 ✕ 行差异 = 0），未新增；成因仍是 `autoInstallPeers: false`（宿主 peer 不自动安装）。
9. 第三方依赖变动仅 React 18→19 迁移 + 宿主传递新增 `@modelcontextprotocol/core@2.2.0`；vitest / tsdown / typescript 等工具链版本未变。
10. 未引入双版本测试矩阵或 `0.2.2` 兼容路径；未运行 `check:*` 系列，未跑测试（按要求）。

## 证据明细

### 本轮修复要点

上一轮只钉 schemastery / cordis 而未钉 loader，解析留下 `cordis-plugin-loader@1.2.1`（peer `cordis ~4.2.1`、依赖 `schemastery ~3.20.1`），据此得出的「4.2.0/3.20.0 不可满足」结论不成立。本轮同批钉 `loader 1.2.0` 后，其声明的 `peerDependencies['@deepseek-ai/cordis'] = ~4.2.0` 与 `dependencies['@deepseek-ai/schemastery'] = ~3.20.0` 均被 `4.2.0` / `3.20.0` 满足，形成互相满足的一致解（安装后 `node_modules/.../cordis-plugin-loader/package.json` 实测：peer cordis `~4.2.0`、依赖 schemastery `~3.20.0`）。

### 命令与结果

| 步骤 | 命令 | RC | 关键输出 |
| --- | --- | --- | --- |
| 安装 | `pnpm install` | 0 | `Done ... using pnpm v12.18.0`；无 `ERR_PNPM`、无拦截 |
| 锁一致性 | `pnpm install --frozen-lockfile` | 0 | `Lockfile is up to date`；`✓ Lockfile passes supply-chain policies` |
| 残留（评审指定） | `rg -c "cordis@4.2.1" pnpm-lock.yaml`（同法核 schemastery@3.20.1 / loader@1.2.1） | 1（无命中） | 0，符合期望 |
| 残留下限 | `grep -c "0.2.2-rc.5" pnpm-lock.yaml` | — | 0 |
| 删除包 | `grep -c "dsh-client-runtime" pnpm-lock.yaml`（另核 `dsh-client-ui-settings-plugins`） | — | 0 / 0 |
| peer 对比 | `pnpm peers check` | 1（有 missing peer） | ✕ 32 → 32，`✕` 行 `diff` = 0 |

### 锁文件解析（当前）

- `@deepseek-ai/cordis -> 4.2.0`（peer 后缀 `@deepseek-ai/cordis-plugin-loader@1.2.0`）
- `@deepseek-ai/cordis-plugin-loader -> 1.2.0`（peer 后缀 `@deepseek-ai/cordis@4.2.0`）
- `@deepseek-ai/schemastery -> 3.20.0`；`react -> 19.3.1`；`react-dom -> 19.3.1`；`@types/react -> 19.3.4`；`@types/react-dom -> 19.3.0`
- 宿主 `@deepseek-ai/dsh-*` 版本直方图仅 `0.3.0-rc.1`；`stale host versions (<=0.2.2-rc.5): none`
- 实装软链：`@deepseek-ai+schemastery@3.20.0`、`@deepseek-ai+cordis@4.2.0_@deepseek-ai+cordis-plugin-loader@1.2.0`、`@deepseek-ai+dsh-settings@0.3.0-rc.1...`、`react@19.3.1`
- 安全 override 生效：vite 8.4.6、ws 8.23.0、semver 7.8.6、parse5 8.1.1、cross-spawn 7.1.1、undici 8.12.2

### 范围与边界

- `git status --porcelain`：`M pnpm-lock.yaml`、`M pnpm-workspace.yaml`、`?? .kiro/specs/.../task-back/impl-2.2.md`（`.log` 未跟踪、不提交）。
- `tasks.md` 未改；未运行 `pnpm check:pkg` / `check:*`；未跑测试；未建提交。

### CONCERNS（供评审裁决）

1. 锁文件里 `cordis-plugin-loader@1.2.0` 的 `peerDependencies` 记为精确 `4.2.0`（其包内声明为 `~4.2.0`），是 override 生效后 pnpm 的落盘写法；`4.2.0` 满足 `~4.2.0`，不构成不兼容。
2. `pnpm peers check` 的 32 项 `✕` 全部为「宿主 peer 未安装」（`autoInstallPeers: false` 的既有设计），与上一轮集合逐行相同、未新增；属任务 4.x「按实测报错补 devDependencies」的范围。

完整命令输出：`task-back/impl-2.2.log`（[1]–[11] 节：安装、解析核对、loader 一致性、frozen 复核、peer 对比、第三方 diff、config 全文）。
