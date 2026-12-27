# 打包清单检查 — task 3.1（20261215-plugin-display-meta）

- Date: 2026-12-15
- Requirements: 2.3, 2.4
- 执行目录：worktree 根（`packages/<pkg>/` 下逐包执行）

## 1. 八包发布清单（`npm pack --dry-run --json --ignore-scripts`）

命令（各包目录内）：

```bash
npm pack --dry-run --json --ignore-scripts > /tmp/pack-check/<pkg>.json
```

> 环境说明：宿主 `~/.npm` 对当前沙箱不可写（EPERM），本次以 `npm_config_cache=/tmp/pack-check/npm-cache`、`npm_config_logs_dir=/tmp/pack-check/npm-logs` 重定向 npm 缓存与日志，包命令本身不变；未联网、未生成 tarball、未改仓库文件。完整 JSON 落 `/tmp/pack-check/<pkg>.json`。

| 包 | 命令 RC | JSON `files` 条目数 | 含 `locale/zh.json` | 含 `locale/en.json` | 判定 |
|---|---|---|---|---|---|
| `packages/dsh-cost-panel` | 0 | 83 | 是 | 是 | PASS |
| `packages/dsh-figma-mcp` | 0 | 37 | 是 | 是 | PASS |
| `packages/dsh-git-worktree` | 0 | 64 | 是 | 是 | PASS |
| `packages/dsh-open-design-mcp` | 0 | 33 | 是 | 是 | PASS |
| `packages/dsh-open-in-editor` | 0 | 47 | 是 | 是 | PASS |
| `packages/dsh-prompt-hub` | 0 | 39 | 是 | 是 | PASS |
| `packages/dsh-session-notification` | 0 | 31 | 是 | 是 | PASS |
| `packages/dsh-ui-plus` | 0 | 21 | 是 | 是 | PASS |

结论：八包均 RC=0，`files` 列表同时包含 `locale/zh.json` 与 `locale/en.json`（需求 2.4）。

## 2. 规则面门禁（`node scripts/check-repo.mjs package-json`）

```bash
node scripts/check-repo.mjs package-json
# RC=0
# 输出：check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

输出中无 `R-1-CM-RT-2` / `R-1-CM-RT-10` 违规行，退出码 0（需求 2.3）。完整日志：`/tmp/pack-check/check-repo-package-json.log`。

## 总判定

**PASS** — 需求 2.3、2.4 的打包清单检查全部满足；未修改 `packages/**`、未创建提交、未改 `tasks.md`。
