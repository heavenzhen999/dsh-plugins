---
VERDICT: APPROVED
TASK: 1.2
RC: 0
EVIDENCE: task-back/review-1.2.md（本文件，逐条核实见下）；自跑命令原始输出落 /tmp/rev12/{typecheck,checkrepo,frozen,lint}.log（不进版本库）
---

## 发现明细

1. **[FYI] 三包下界领先本机宿主两个 rc**：`@deepseek-ai/dsh-mcp-client` / `dsh-mcp-manager` / `dsh-host-webserver` 在 peer 与 dev 双侧均写 `>=0.2.2-rc.4 <0.3.0`，而本机 DSH checkout 三包均为 `0.2.2-rc.2`（`~/Workspaces/deepseek-harness/packages/mcp/*/package.json`、`packages/host/webserver/package.json`）。该取值是票面明文（「下界取 1.1 第八项记下的 registry 侧最新 rc」）且 `pnpm view @deepseek-ai/dsh-host-webserver dist-tags` 实测 `next = 0.2.2-rc.4`、`latest = 0.0.1-rc.1`，故**实现无偏差**；但运行期宿主不会满足该 peer 下界，后续票（2.x 实调 `probeServer` / `ctx.mcpManager`）如遇 API 差异，归因先在宿主版本，不在本票。留控制器知悉。
2. **[FYI] `pnpm-workspace.yaml` 的连带改写已逐行核实为语义等价**：唯一非新增改动是 `dsh-client-ui-primitives` 行的分隔空白（`0.1.1-rc.2||0.1.5-rc.1||0.1.7-rc.1` → `0.1.1-rc.2 || 0.1.5-rc.1 || 0.1.7-rc.1`）。依据 pnpm 11.28.5 自身实现：序列化端 `mergePackageVersionSpecs` 以 `" || "` 拼接，解析端 `parseExactVersionsUnion` 按 `||` 切分后交给 `semver.valid`（先 trim），两侧一致。原三行说明注释仍逐字在位（`git diff` 中为上下文行）。不构成夹带。
3. **[Suggestion] `vitest.config.ts` 预声明两个替身、文件尚未落地**：`stubs: ['ui-primitives', 'dsh-host-webserver']`，而 `packages/dsh-open-design-mcp/tests/` 目录不存在。`scripts/lib/vitest.base.ts` 只产出 `resolve.alias`，不校验文件是否存在，未被 import 即不解析，故当前无害；但首个 `import '@deepseek-ai/dsh-host-webserver'` 的用例出现时必须同批落 `tests/stubs/*.ts`，否则报 `Failed to resolve`。
4. **[FYI] 门禁覆盖缺口（非本票缺陷）**：`scripts/check-repo.mjs` 的 `R-1-CM-RT-8` 只判「`bundle.patch` 指向的文件存在」与「`inject` 各项以 `@deepseek-ai/dsh-` 开头」，并未实现条款正文的「`client.inject` 集合与 `devDependencies` 平台包集合一致」。本包实际形态为 `inject` 四项 = `devDependencies` 四个 peer/dev 平台包，另加仅 dev 的 `dsh-client-ui-slots`，与绿态包 `dsh-figma-mcp` 同形，按仓内既有口径合规。
5. **[FYI] `pnpm -r test` 当前为红**：本包 `vitest run` 报 `No test files found, exiting with code 1`（票面把 `tests/version.spec.ts` 归 1.3），连同 `check:repo` 的 3 处命中，`pnpm check:all` 现阶段不绿；1.2 的验收面（RT-2/8/9/10 零命中 + 七文件 + 两入口）本身已满足。

## 逐条核实

### 1. `package.json` 逐键 vs `tasks.md:16–25` 与 `docs/standards/1-common-工程基线.md` RT-2/8/9/10

| 键 | 票面要求 | 实测 | 结论 |
|---|---|---|---|
| `type` | `module` | `"module"` | 通过 |
| `main` | `lib/index.js` | 同值 | 通过 |
| `types` | 需声明 | `lib/types/index.d.ts`（文件存在，实测 `lib/types/index.d.ts`） | 通过 |
| `version` | `0.1.0` | `0.1.0` | 通过 |
| `engines.dsh` | `>=0.1.7-rc.1` | 同值 | 通过（八兄弟包逐包比对全为 `>=0.1.7-rc.1`；`dsh-plugin-shared` 无该字段） |
| `files` | `["lib","cordis.patch.yml","README.md"]` | 逐字同值 | 通过（RT-10 允许集内） |
| `dsh.bundle.patch` | 指向存在文件 | `./cordis.patch.yml`，文件存在 | 通过（RT-8） |
| `dsh.client.platform` | `web` | `"web"` | 通过 |
| `dsh.client.inject` | 四项平台包 | locale / runtime / ui-primitives / ui-settings，均 `@deepseek-ai/dsh-` 前缀 | 通过（RT-8） |
| `exports` | `.`/`./client`/`./src/*`/`./package.json` | 四键齐；前两键 `types`+`default`；四个目标文件实测存在（`lib/index.js`、`lib/types/index.d.ts`、`lib/client.js`、`lib/types/client/index.d.ts`） | 通过（RT-2 双侧四键档） |

`scripts` 四条：`build: tsc -p tsconfig.build.json && tsdown`、`prepare: tsdown`、`typecheck: tsc --noEmit`、`test: vitest run`——与票面 `tasks.md:20` 逐字一致（`dsh-figma-mcp` 的 `build` 尾部多一段 `verify-skill-bundle.mjs`，属其随包技能独有，本包无 `SKILL.md`，不照抄为对）。`private` / `license` / `repository` / `engines.node` 与兄弟包同形（RT-1 相容）。

### 2. 依赖分档

- **`dependencies`**：仅 `@deepseek-ai/schemastery@^3.18.4`，与 `pnpm-workspace.yaml:12` 的 overrides 同值（票面 `tasks.md:19`）；无 `@deepseek-ai/dsh-*` 平台包（RT-9 通过）。
- **peer + dev 双侧**：`@deepseek-ai/cordis@^4.0.4`、`react@^18.2.0`(peer)/`^18.3.1`(dev)、`react-dom` 同、三上游包——与票面 `tasks.md:23` 的六个点名逐一对应，无遗漏、无多于清单的 peer。
- **仅 dev**：`dsh-client-{locale,runtime,ui-primitives,ui-settings,ui-slots}`、`@types/{node,react,react-dom}`、`@testing-library/{react,dom}`、`jsdom`、`lightningcss`、`typescript`、`vitest`、`tsdown`、`vite-tsconfig-paths`、`@heavenzhen999/dsh-plugin-shared@workspace:*`——与票面 list 逐项对齐（RT-9 的 `workspace:*` 通过）。
- **三包区间**：peer 与 dev **逐字相同** `>=0.2.2-rc.4 <0.3.0`（六处字符串互比相等）；下界 `0.2.2-rc.4` 取自 `task-back/api-findings.md` 第八项与实测 `dist-tags.next`，**未误用 `latest`**（client/manager `latest`=`0.0.1-rc.1` 与 `0.2.2-rc.2`，host-webserver `latest`=`0.0.1-rc.1`）；不是 `^0.1.x` 形态；上界 `<0.3.0` 与仓内 `dsh-tools: ">=0.1.0-rc.7 <0.3.0"` 同风格。

### 3. `pnpm-lock.yaml` 与 `pnpm-workspace.yaml`

- 新增 `packages/dsh-open-design-mcp` importer（`pnpm-lock.yaml:273` 起），peer/dev 双侧区间以 `specifier: '>=0.2.2-rc.4 <0.3.0'` 原形记录。
- 三包 `resolved` 实测均 `0.2.2-rc.4`：`dsh-host-webserver@0.2.2-rc.4(`、`dsh-mcp-client@0.2.2-rc.4(`、`dsh-mcp-manager@0.2.2-rc.4(`，落在区间内。
- 连带新增：`dsh-timeout@0.2.2-rc.4`、`dsh-util-values@0.2.2-rc.4`、`@modelcontextprotocol/{client,core}@2.2.0`，及 `dsh-llm@0.1.1-rc.2` 快照因可选 peer `dsh-timeout` 被解析而重键、`dsh-client-locale` 的 peer 哈希重算——均为 `mcp-client/manager@0.2.2-rc.4` 的传递后果，非无关改动。
- 需留意（不阻断）：`dsh-llm@0.1.1-rc.2` 的 peer 区间是 `@deepseek-ai/dsh-timeout: ^0.1.1-rc.2`，实际被挂上 `0.2.2-rc.4`（不满足该 caret），属 pnpm 同名解析行为；1.3 收口时若出现 `dsh-llm` 侧运行期异常，先查这一处。
- `pnpm-workspace.yaml` 逐行 diff：新增 4 条豁免（`dsh-mcp-client` / `dsh-mcp-manager` / `dsh-timeout` / `dsh-util-values` @ `0.2.2-rc.4`，全为上游预发布包，无本仓包、无第三方）；`dsh-host-webserver` 行并入 `0.1.1-rc.2 || 0.2.2-rc.4`（同名多版本须 `||` 并集，与原注释口径一致）；其余条目零改动；三行说明注释逐字在位。唯一非新增改动见发现明细第 2 条，语义等价。
- 自跑 `pnpm install --frozen-lockfile` → **RC=0**（锁文件处于冻结可用状态）。

### 4. `cordis.patch.yml`

- `- insert:` 下为列表项，三项并列：`id: heavenzhen999-dsh-open-design-mcp`（逐字，无 `@scope`、无多余后缀）、`name: '@heavenzhen999/dsh-open-design-mcp'`、`config: { enabled: false }`（`enabled` 为布尔 `false`，非字符串）。
- 形态与 `packages/dsh-figma-mcp/cordis.patch.yml` 同构（同段注释骨架 + 同层缩进），仅多一行说明「id 即 i18n `NS`」，属事实陈述，不改变形态。

### 5. 占位入口与 `src/version.ts` 的纯净度

- `src/index.ts`：`export const name` + `export function apply(_ctx: Context): void {}`，空体，无 `ctx.effect`、无路由、无注册、无 schema 导入。
- `src/client/index.ts`：`export const name` + 空 `apply(_ctx: ClientContext): void {}`，无 `registerPluginLocale`、无槽位注册、无 `NS`、无设置卡。
- `src/version.ts`：`PLUGIN_NAME = 'dsh-open-design-mcp'`、`PLUGIN_VERSION = definePluginVersion(PLUGIN_NAME, '0.1.0')`，与 `package.json` 锁步（RT-7 未报错），形态与兄弟包逐字同段注释同构。
- `src/client/contracts/css-modules.d.ts`：两条 `declare module`，落在 `R-2-CM-PKG-3` 落点表的 `contracts/`，与九个兄弟包同名文件位置一致。
- **未越界写后续票**：全包 `src/` 仅上述四文件；无 `behaviors/config.ts`、无 `src/shared/**`、无 `src/routes/**`、无 i18n 字典/`NS`、无 `tests/**`（含 `version.spec.ts`）、无包 `README.md`、无 `docs/limits/open-design-mcp.md`。`grep -E "TBD|TODO|FIXME|HACK|XXX"` 于 `src`/`package.json`/`cordis.patch.yml`/配置文件零命中；无密钥/凭据字面量。

### 6. 越界核查

`git status --porcelain -uall` 与 `git diff --stat HEAD` 实测改动面：

- 修改 2 个：`pnpm-lock.yaml`、`pnpm-workspace.yaml`（安装副作用，实现者 `impl-1.2.md` 已申报，据其记载属父控制器裁决的执行期例外）。
- 新增 10 个：`packages/dsh-open-design-mcp/` 下 `package.json`、`tsconfig.json`、`tsconfig.build.json`、`tsdown.config.ts`、`vitest.config.ts`、`cordis.patch.yml`、`src/version.ts`、`src/index.ts`、`src/client/index.ts`、`src/client/contracts/css-modules.d.ts`。
- 未跟踪交付物：`task-back/impl-1.2.md`（本票回执，属交付物）；`task-back/logs/*.log` 被 `*.log` 规则忽略，未入库。
- **零改动**：`tasks.md`、`design/**`、根 `README.md`、`docs/limits/**`、`packages/dsh-plugin-shared/**` 及其它任何包。

### 7. 自跑门禁（不采信自述）

| 命令 | RC | 说明 |
|---|---|---|
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | `tsc --noEmit` 干净 |
| `pnpm install --frozen-lockfile` | 0 | 锁与清单一致 |
| `./node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-open-design-mcp` | 0 | 5 文件、0 warning |
| `pnpm check:repo` | 1 | 全量仅 3 处，与实现者自述**逐条吻合、无隐瞒** |
| `pnpm -C packages/dsh-open-design-mcp test` | 1 | `No test files found`（票面归 1.3，见发现明细第 5 条） |

`check:repo` 三处命中及归属：`packages/dsh-open-design-mcp/README.md` → `R-2-CM-PKG-2`（1.8）；`docs/limits/open-design-mcp.md` → `R-2-CM-PKG-6`（1.8）；`packages/dsh-open-design-mcp/src/index.ts:1` → `R-1-HS-CFG-1`（1.5 落 `behaviors/config.ts` 后补值再导出）。本票卡面点名的 `R-1-CM-RT-2` / `RT-8` / `RT-9` / `RT-10` **零命中**，与 `tasks.md:25` 的「可观察完成」一致；三处命中均落在票面明确留给后续票的位置，不构成越界或遗漏。

### 8. 判定说明

实现面与 `tasks.md:15–26` 的可观察完成六条逐条对上，依赖分档口径（宿主注入包 peer+dev、纯构建期包只 dev、三包同区间且下界取 `next`）一次写全、无 `^0.1.x` 错形态；改动面未溢出票面边界；`check:repo` 剩余命中全部为票面明示的后续票承接。判定 **APPROVED**，发现明细 1/2/4/5 为信息项、3 为建议项，均不构成接受前必须修复的内容。
