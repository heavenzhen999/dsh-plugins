```yaml
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: .kiro/specs/20261219-remove-ui-plus-model-badge/task-back/impl-3.1.log
```

## 变更摘要

- 版本 `0.16.0` → `0.17.0`，六处点位同值：`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、包 `README.en.md`、`docs/limits/ui-plus.md`。
- `locale/zh.json` / `locale/en.json` 的 `meta.description` 与 `package.json` 的 `description` 改为只描述侧栏样式修正；`package.json` 与 `locale/en.json` 逐字同值（`locale-meta.spec.ts` 咬住），中文侧为等价中文表述。
- 包 README 中英就地删「会话头徽章 / Session header badge」整节（含展示·复制·反馈表、显示方式三值、session id 徽章句）、两行卡说明、`modelBadge` 配置行与 YAML 示例行；保留 安装 / 功能 / 配置 / 已知限制 / 开发 骨架。
- README 配置表只留 `enabled` 一行，说明改为「是否启用侧栏展开态样式修正；关闭时回退上游样式」，正文改「卡内只有一行」。
- `docs/limits/ui-plus.md`：删三条仅徽章可用的限制行（会话头槽 props 形状、模型投影形状、`modelDirectories` 依赖）；「已知功能缺口」首条去掉 `modelBadge` 三值语义，改为仅 `enabled` 口径；三节骨架保留。
- 先改测试到新期望跑 RED（3 例失败），再落产品与文档改动转 GREEN。
- 两处最小事实修正（因徽章下线而失去指称、非新增内容）：limits 第 16 行「卡内两行」→「卡内字段行」；README 中英「总开关的联动语义 / overall-switch coupling semantics」去掉联动/coupling 限定。
- 未越界：共享包 README 与源码、`docs/projects/**`、根 README、历史 spec / roadmap / `docs/todo/**`、规则面均未改（3.2 / 3.4 承接）。

## 证据明细

验证命令（全文落 `task-back/impl-3.1.log`）：

- `pnpm -C packages/dsh-ui-plus exec vitest run tests/locale-meta.spec.ts tests/version.spec.ts --maxWorkers=1` → `RC=0`（Test Files 2 passed / Tests 8 passed）。
- `node scripts/check-repo.mjs docs limits deps locales coordinates packages package-json` → `RC=0`（`check:repo通过`，扫描 7 段 / 9 包；含 `R-PKG-20` 版本 lockstep、`R-DOCS-5` 骨架、`R-DOCS-14` 双语标题层级与围栏块、`R-DOCS-19` limits 三节）。
- `./node_modules/.bin/oxfmt --check` 覆盖本次改动的 README 中英、`locale/`、`package.json`、`src/version.ts` → `RC=0`。

RED 证据：`task-back/red-3.1.log`，`RC=1`，3 例失败（zh 描述、en 描述、`expected '0.16.0' to be '0.17.0'`），证明测试先于实现改动。

六处版本点位（log「=== six version points ===」段）：`package.json:3`、`src/version.ts:11`、`tests/version.spec.ts:22`、`README.md:5`、`README.en.md:5`、`docs/limits/ui-plus.md:3` 同为 `0.17.0`。

残留检索：`packages/dsh-ui-plus/README.md`、`README.en.md`、`docs/limits/ui-plus.md`、`packages/dsh-ui-plus/locale/`、`packages/dsh-ui-plus/package.json` 对 `modelBadge|模型徽章|model badge|badgeCopy` 零命中（log「=== residual grep in scope ===」段）。

## 范围外发现（不属 3.1 文件面，未改动）

- `node scripts/check-repo.mjs shared` 现为红（3 处；基线 `task-back/baseline.log` 末行是 `check:all 通过（9 项）`，属 2.x 改动引入）：
  - `packages/dsh-plugin-shared/README.md: R-PKG-33`：`trimmedText` 使用方清单仍列 `dsh-ui-plus` —— 任务卡明示由 3.2 承接。
  - `R-PKG-31` ×2：`packages/dsh-figma-mcp/src/host/behaviors/config.ts` 与 `packages/dsh-ui-plus/src/host/behaviors/config.ts` 成为逐字镜像但未登记。登记清单写在 `docs/standards/02-包与发布.md` 条款正文（规则面），按 AGENTS.md 规则面改动须单独立项，不在 3.1 / 3.2 边界内，留 3.4 与 lead 裁决。
- `./node_modules/.bin/oxfmt --check packages/dsh-ui-plus` 现为红（2 文件，工作区相对 HEAD 未改动，属 2.1 / 2.2 遗留）：`tests/client/i18n/locales.spec.ts`、`tests/host/behaviors/config.spec.ts`。不在 3.1 文件面，未动，留 3.4 的全仓门禁收口。
