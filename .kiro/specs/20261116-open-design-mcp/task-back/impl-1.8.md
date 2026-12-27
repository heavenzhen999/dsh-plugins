---
STATUS: READY_FOR_REVIEW
TASK: 1.8 落 limits 与 README 登记（仓检不设免的机械登记项）
RC: 0
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-1.8-*.log —— baseline-check-repo / red-test / test / typecheck / check-repo / check-standards / r1-test / r1-check-repo / r1-check-standards
---

## 变更摘要

本票只落登记面，**不写业务代码**（`packages/dsh-open-design-mcp/src/**` 零改动）：

- **新增 `docs/limits/open-design-mcp.md`**：第 3 行为版本 blockquote（`> 对应当前版本：**v0.1.0**`）；三节精确为 `## 依赖的非公开契约` / `## 已知功能缺口（不修的理由）` / `## 共存与冲突结论`。契约表四行**全部照 api-findings 写**，无自编契约——第 1 行 `install.json` 结构与字段实测值（第五项）；第 2 行 stamp 公式（五字段序、逐行 `key=value`、`sha256(<uid> + 换行 + stampKey)` 取前 32 位、`od-sidecar-<uid>/<digest>.sock`、`source=packaged`/`mode=runtime`/`app=daemon`，第五项）；第 3 行 `$TMPDIR` + `/tmp` 候选与 darwin 字节长 >103 回退（第五项）；第 4 行 `/api/mcp/install-info` 的五个模板键（`command` / `args` / `env.OD_DATA_DIR` / `env.OD_SIDECAR_CLIENT_ENDPOINT` / `ELECTRON_RUN_AS_NODE`，第七项），并如实登记「本机无已导出条目 → 实例值属人工核对项（`od mcp install <agent> --print --json` 的 `launchSpec`）」。缺口两条即票面指定（设置页列宽与卡体高度未实测、不做多 server）；共存结论以 api-findings 第二项「同名同步抛错」为据，写明冲突时**不覆盖、不注销既有条目**、把错误转成 `failed` 原因，且本包不写 profile 的 `cordis.patch.yml`。
- **新增 `packages/dsh-open-design-mcp/README.md`**：第 3 行为版本 blockquote；`##` 节按 `R-1-CM-DOC-5` 固定骨架排 `安装` / `开发` / `功能` / `配置` / `其他`（`## 配置` 为**顶层节**，位于「功能」之后、「其他」之前；功能节内不留同名小节）；三个 `sh` 代码块首行均为 `# 仓库根`（`R-1-CM-DOC-8`）；`## 其他` 链仓根 `docs/limits/open-design-mcp.md`。正文只写**当前真实落位面**：`behaviors/config.ts` 的两个配置字段（1.5 已落）；两处 `apply()` 仍是空实现，故解析 / 自动探测 / 注册与五态 / 连接测试 / 设置卡 / 三条路由一律标注为尚未落位，不写成当下可用。
- **根 `README.md`**：插件清单表在 `dsh-figma-mcp` 之后加一行（第 16 行），含 `packages/dsh-open-design-mcp` 且链接指向该包 README。
- **`packages/dsh-open-design-mcp/tests/version.spec.ts`**：新增 2 条断言（`README.md:3` 与仓根 `docs/limits/open-design-mcp.md:3` 的 `v0.1.0`，含 `startsWith('> ')` 的 blockquote 形态），配 `readThirdLine()` 读盘 helper；原有 3 组断言逐字保留（合计 5 条）。头部注释就地改写，不再写「由 1.8 承接」。

未触碰：`tasks.md`、`design/**`、`src/**`（含 1.2/1.3/1.5 既有实现）、1.9 的 i18n 与注册点；未提交；未跑 `pnpm check:all`。

## 证据明细

### 基线（改前，证明确实只剩两处）

`pnpm check:repo` → **RC=1**，`check:repo失败（2 处）`：

```
packages/dsh-open-design-mcp/README.md: R-2-CM-PKG-2: 缺少必备文件
docs/limits/open-design-mcp.md: R-2-CM-PKG-6: 缺少已知限制文档
```

### RED（实现之前）

命令：`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → **RC=1**

```
FAIL tests/version.spec.ts > 包 README 第 3 行的版本 blockquote 为 v0.1.0
Error: ENOENT: ... packages/dsh-open-design-mcp/README.md
FAIL tests/version.spec.ts > 仓根 docs/limits/open-design-mcp.md 第 3 行的版本 blockquote 为 v0.1.0
Error: ENOENT: ... docs/limits/open-design-mcp.md
 Test Files  1 failed | 1 passed (2)
      Tests  2 failed | 15 passed (17)
```

### GREEN

| 命令 | RC | 关键输出 |
|---|---|---|
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0 | `tests/version.spec.ts (5 tests)`、`tests/behaviors/config.spec.ts (12 tests)`，`Test Files 2 passed / Tests 17 passed` |
| `pnpm check:repo` | 0 | `check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））`——全量零命中，含 `R-2-CM-PKG-6` / `R-1-CM-DOC-5` / `R-1-CM-DOC-8` / `R-2-CM-DEP-2` |
| `pnpm check:standards` | 0 | `check:standards通过（19 个族登记）` |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | `tsc --noEmit` 无输出（票外附加：本票改了 `.ts` 测试文件，顺手咬一次类型面） |

### 自审

- 行号断言读盘路径：`tests/` 上一级是包根（`../README.md`），再上两级是仓根（`../../../docs/limits/…`），与 `R-2-CM-DEP-2` 的读取点位一致。
- 三条 `sh` 块首行 `# 仓库根`；两处文件第 3 行均为 `v0.1.0` blockquote；两份新文件无 `TBD` / `TODO` / `FIXME`。
- 计划期坐标规避：两份文档不含 `§N`、`design.md`、计划序号类引用（`R-1-CM-DOC-2` 零命中即为机检证据）。
- 未出现 mock / 桩 / 占位路径：本票产物是文档与登记，断言读的是真实文件。

## 整改轮（第 1 轮评审后）

评审两条 Important 的整改面（其余产物未动：limits 三节、stamp 契约、根 README 表行、两处行号断言）：

1. **`### 配置` 提为顶层 `## 配置`**：位置在「功能」之后、「其他」之前，功能节内不留同名小节（原 `### 配置` 删除，改留 `### 已落位的面` / `### 尚未落位`）。依据 `docs/standards/1-common-注释与文档.md` 的 R-1-CM-DOC-5 固定骨架；`check-repo.mjs` 的 `README_SECTIONS` 只查四节，故该偏离门禁不报，靠人读兜。
2. **收窄到真实落位面**：定位段、安装节的「生效方式 / 卡的位置」、功能节（原 71–91 行的路由表、五态、自动探测、连接测试）全部改写——实测 `src/index.ts` 与 `src/client/index.ts` 的 `apply()` 均为空，`src/` 下只有 `behaviors/config.ts` 与 `version.ts`，无 `routes/` / `settings/` / `shared/paste` / `autodetect` / `registration`。改用「尚未落位」措辞并说明落地后再补；README 内不写票号（避免触 `R-1-CM-DOC-2`）。
3. **复跑**（日志 `impl-1.8-r1-*`）：

| 命令 | RC | 关键输出 |
|---|---|---|
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0 | `Tests 17 passed (17)`（含 `version.spec.ts` 5 条） |
| `pnpm check:repo` | 0 | `check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））` |
| `pnpm check:standards` | 0 | `check:standards通过（19 个族登记）` |

改后 `##` 骨架实测顺序：`安装`(10) / `开发`(35) / `功能`(49) / `配置`(61) / `其他`(78)；第 3 行仍为 `> 当前版本：**v0.1.0**`，三条 `sh` 块首行仍为 `# 仓库根`。
