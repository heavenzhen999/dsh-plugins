```yaml
STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: 0
EVIDENCE: packages/dsh-open-design-mcp/**; .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-1.2-*.log
```

## 变更摘要

- 新建 `packages/dsh-open-design-mcp/`：七个必备文件（`package.json`、`tsconfig.json`、`tsconfig.build.json`、`tsdown.config.ts`、`vitest.config.ts`、`cordis.patch.yml`、`src/version.ts`）+ 两个占位入口（`src/index.ts` 空 `apply`、`src/client/index.ts` 空注册）+ `src/client/contracts/css-modules.d.ts`。README 与 limits 按票面留给 1.8。
- 依赖分档按票面「一条口径」一次写全：
  - `dependencies`：`@deepseek-ai/schemastery` `^3.18.4`（与 `pnpm-workspace.yaml` 的 `overrides` 同值）。
  - `peerDependencies` + `devDependencies` 双侧：`@deepseek-ai/cordis` `^4.0.4`；`@deepseek-ai/dsh-mcp-client` / `dsh-mcp-manager` / `dsh-host-webserver` 三包**同一区间** `>=0.2.2-rc.4 <0.3.0`（下界取 1.1 第八项的 registry `dist-tags.next`，非 `latest`；`devDependencies` 同样写区间）；`react` `^18.2.0`（peer）/`^18.3.1`（dev）、`react-dom` 同。
  - 仅 `devDependencies`：`dsh-client-locale` / `-runtime` / `-ui-primitives` / `-ui-settings` / `-ui-slots`、`@types/{node,react,react-dom}`、`@testing-library/{react,dom}`、`jsdom`、`lightningcss`、`typescript`、`vitest`、`tsdown`、`vite-tsconfig-paths`、`@heavenzhen999/dsh-plugin-shared` `workspace:*`。
- `dsh` 元数据：`engines.dsh: ">=0.1.7-rc.1"`（与仓内八个插件包同值，`dsh-plugin-shared` 无该字段不作基准）、`bundle.patch: "./cordis.patch.yml"`、`client.platform: "web"`、`client.inject` 四项平台包（locale / runtime / ui-primitives / ui-settings）。
- 清单其余键与 `dsh-figma-mcp` 同形：`type: module`、`main: lib/index.js`、`types: lib/types/index.d.ts`、`exports` 四键（`.` / `./client` / `./src/*` / `./package.json`，前两者 `types`+`default`）、`files: ["lib","cordis.patch.yml","README.md"]`、`scripts` 四条（build / prepare / typecheck / test）。
- `cordis.patch.yml`：`- insert:` 下为列表项，`id: heavenzhen999-dsh-open-design-mcp`、`name: '@heavenzhen999/dsh-open-design-mcp'`、`config: { enabled: false }` 三项并列（id 即 1.9 的 i18n `NS`，逐字一致）。
- 配置工厂：`tsdown.config.ts` 走 `createPluginTsdownConfig`（保持默认双入口 `src/index.ts` + `src/client/index.ts`），`vitest.config.ts` 走 `createPluginVitestConfig`（`packageUrl` + 替身 `ui-primitives` / `dsh-host-webserver`）。
- 执行期例外（父控制器裁决）：非 frozen `pnpm install` 建本包 `node_modules` 并更新 `pnpm-lock.yaml`。安装副作用已在 `pnpm-workspace.yaml` 体现——pnpm 11 自动追加四条 `minimumReleaseAgeExclude`（`dsh-mcp-client` / `dsh-mcp-manager` / `dsh-timeout` / `dsh-util-values` @ `0.2.2-rc.4`）、把 `dsh-host-webserver` 行合并为 `0.1.1-rc.2 || 0.2.2-rc.4`，并抹掉 `dsh-client-ui-primitives` 上方三行说明注释；**已就地恢复该注释**（语义未变），其余保留。
- 未写（按票面归后续票）：配置 schema 与 `Config` 值再导出（1.5）、`tests/version.spec.ts`（1.3）、包 README / `docs/limits` / 根 README（1.8）。

## 证据明细

| 命令 | RC | 日志 |
|---|---|---|
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | `logs/impl-1.2-typecheck.log` |
| `pnpm -r typecheck` | 0 | `logs/impl-1.2-typecheck-recursive.log` |
| `pnpm -r build` | 0 | `logs/impl-1.2-build-recursive.log` |
| `pnpm -C packages/dsh-open-design-mcp build` | 0 | `logs/impl-1.2-build.log` |
| `pnpm install`（非 frozen） | 0 | `logs/impl-1.2-install.log` |
| `pnpm install --frozen-lockfile` | 0 | `logs/impl-1.2-install-frozen.log` |
| `pnpm -C packages/dsh-open-design-mcp test` | **1** | `logs/impl-1.2-test.log` |
| `pnpm check:repo` | **1** | `logs/impl-1.2-check-repo.log` |
| `pnpm check:standards` | 0 | `logs/impl-1.2-check-standards.log` |
| `pnpm check:gate` | 0 | `logs/impl-1.2-check-gate.log` |
| `oxlint --config .oxlintrc.json packages/dsh-open-design-mcp` | 0 | `logs/impl-1.2-lint.log` |
| `oxfmt --check packages/dsh-open-design-mcp` | 0 | `logs/impl-1.2-fmt-check.log` |

产物与判据

- `pnpm -C … build` 产出 `lib/index.js`、`lib/client.js`、`lib/types/index.d.ts`、`lib/types/version.d.ts`、`lib/types/client/index.d.ts`——`package.json` 的 `main`/`types`/`exports` 指向的文件真实存在（RT-2 零命中）。
- `check:repo` 指定四条**零命中**：`R-1-CM-RT-2` / `RT-8` / `RT-9` / `RT-10`（条款计数取自日志 grep，见上表日志）。全量 3 处命中，均非本票条款：
  1. `R-2-CM-PKG-2 缺少必备文件`（`packages/dsh-open-design-mcp/README.md`）→ 1.8；
  2. `R-2-CM-PKG-6 缺少已知限制文档`（`docs/limits/open-design-mcp.md`）→ 1.8；
  3. `R-1-HS-CFG-1 模块根缺少 Config 的值再导出`（`src/index.ts`）→ 1.5 落 `behaviors/config.ts` 后一并补；本票明文禁止写 schema，不为过门禁提前写。
- 锁文件 `pnpm-lock.yaml:273` 起为本包节点；三包 `resolved` 均 `0.2.2-rc.4`（`@deepseek-ai/dsh-mcp-client@0.2.2-rc.4`、`dsh-mcp-manager@0.2.2-rc.4`、`dsh-host-webserver@0.2.2-rc.4`）。「区间内」断言与 `version.spec` 归 1.3。
- `pnpm -C … test` RC=1 的原文是 `No test files found, exiting with code 1`（本包尚无 `tests/**/*.spec.ts`）；1.3 落 `version.spec.ts` 后消失，故当前 `pnpm -r test` 亦红——这是本票唯一未绿的 `check:all` 步骤。
- 自审：改动面无 `TODO` / `FIXME` / `TBD`；无默认导出（`dsh/no-default-export` 通过）；占位 `apply` 是票面明文要求的占位，不含假路径或 mock 行为。

## CONCERNS

1. `0.2.2-rc.4` 于 2026-11-17T16:39Z 发布，pnpm 11 的 `minimumReleaseAge` 必拦；安装时 pnpm 已自行把四条豁免写进 `pnpm-workspace.yaml`，1.3 无须再加，但需知这是本票安装的副作用（`pnpm-workspace.yaml` 因此进入改动清单）。
2. `pnpm-workspace.yaml` 被 pnpm 改写时抹掉的注释由我恢复；若控制器要求本票文件面严格只含 `packages/dsh-open-design-mcp/**`，可单独裁掉这一行的恢复动作。
3. `vitest.config.ts` 预声明替身 `ui-primitives` / `dsh-host-webserver`，`tests/stubs/` 下尚无对应文件——未被 import 时不参与解析；首个引用的票据需同批落盘。
4. 三包走 `>=0.2.2-rc.4 <0.3.0` 的区间而非 `next` 固定，后续 `0.2.2-rc.5+` 会在不锁新的情况下被拉入；若发版期要求可复现，1.3 收口时可评估是否收窄。
