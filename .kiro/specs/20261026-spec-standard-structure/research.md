# 调研日志：spec-standard-structure

> 本文件是本 feature 的 discovery 记录。所有结论都来自对本 worktree 的实测（`node scripts/check-repo.mjs` 的分段运行、逐文件读取、逐 spec 的 import 抽取），不含推断。设计决策与契约以 `design.md` 为准，此处只留「查了什么、看到什么、对设计的影响」。

## 1 范围与做法

**Discovery 类型**：轻量（扩展既有系统）。本 feature 不新增运行时能力，只改文件路径、目录形态与版本常量落点，所以按 `design-discovery-light.md` 做「扩展点分析 + 依赖检查 + 集成风险评估」，不做外部调研（无新增依赖、无版本变更）。

**调研对象**：四类偏差的每一处落点与其全部调用点。

| # | 落点 | 调查内容 |
| --- | --- | --- |
| F1 | `packages/dsh-cost-panel/src/host/balance/index.ts` | 文件形态（是否为纯 barrel）、全部调用点与所需符号 |
| F2 | `packages/dsh-cost-panel/src/host/usage/index.ts` | 同上；重点判定是否含实现 |
| F3 | `packages/dsh-figma-mcp/src/skill.ts`、`src/skill-contract.ts` | 半区归属（用到的内置模块、宿主服务、client 侧是否引用） |
| F4 | 同上 | 技能正文路径的解析方式与其对文件深度的依赖 |
| F5 | `packages/dsh-open-in-editor` 的版本常量 | 现状位置、消费点、五处 lockstep 点位的实际落点与取值 |
| F6 | `node scripts/check-repo.mjs tests` | `R-1-CM-TEST-8` 的实际读数与判据实现 |
| F7 | 十个包 `tests/**` | 逐 spec 的 import 归属（按 `R-1-CM-TEST-7` 四条规则重算） |
| F8 | `check-repo.mjs` 的 `halves` / `deps` / `imports` 段 | 判据实现与本次改动会触碰的读数量 |

## 2 发现

### F1 · `balance/index.ts` 是纯 barrel，三个调用点全部只需 `registry.ts`

文件内容只有三组 `export { ... } from './<file>.ts'`，零实现。调用点实测三处：

| 调用点 | 所需符号 | 符号实际来源 |
| --- | --- | --- |
| `src/host/balance-scheduler.ts:28-33` | `fetchBalance`、`listChannels`、`ChannelSpec`、`FetchBalanceOptions`、`KeyResolver` | 全部在 `registry.ts` |
| `src/index.ts:35` | `createCredentialKeyResolver` | `registry.ts` |
| `tests/host/scheduler.spec.ts:12` | `type ChannelSpec` | `registry.ts` |

**影响**：删除该文件即可，无需下沉——三处改写的目标文件是同一个，不存在「跨文件分摊」的复杂度。

### F2 · `usage/index.ts` 不是纯 barrel：90 行里含装配实现

文件共 90 行，由三段组成：① 从 `usage-index.ts` 的 `import`（供本文件实现用）；② 两组 `export { ... } from`（转向 `usage-index.ts` 与 `event-source.ts`）；③ `InstalledUsageIndex` / `UsageHostContext` 两个接口与 `installUsageIndex` 实现（订阅 `session/event`、`liveSessions` 拿不到时 try/catch 降级为空数组）。

调用点实测三处，且所需符号分属三个不同文件：

| 调用点 | 所需符号 | 符号实际来源 |
| --- | --- | --- |
| `src/index.ts:40-43` | `installUsageIndex`、`UsageHostContext` | 本文件的实现段 |
| `src/index.ts:43` | `SessionEventLike`、`SessionHandle` | `usage-index.ts` |
| `tests/host/apply.spec.ts:32` | `SessionEventHandler`、`SessionEventLike`、`SessionLike` | `event-source.ts` + `usage-index.ts` |
| `tests/host/usage/usage.spec.ts:15` | `installUsageIndex` | 本文件的实现段 |

**影响**：「删 barrel」不足以处置——实现段必须落到一个以具体文件名命名的新文件，且三个调用点要按符号所属文件分别 import（这正是需求 1.6 的由来）。

### F3 · `figma-mcp` 两个根文件都属 host 半区

| 文件 | 规模 | 用到的模块/服务 | client 侧引用 |
| --- | --- | --- | --- |
| `src/skill.ts` | 220 行 | `node:fs/promises`、`node:path`、`node:url`；向 `ctx.skills.registerProvider` 注册；读包内 `SKILL.md` | 无 |
| `src/skill-contract.ts` | 131 行 | **零 import**：只有类型镜像 + `SKILL_NAME_PATTERN`、`CONTRACT_REFERENCE` 两个常量 + `assertSkillCandidate` / `assertSkillDefinition` 两个运行期断言 | 无（只被 `src/index.ts` 与 `skill.ts` 引用） |

**判定**：`skill.ts` 用 `node:` 内置模块并装配宿主服务 → host 侧无疑。`skill-contract.ts` 虽然零 import，但含两个运行期断言函数，不是「两侧共用的类型与常量」形态（`R-2-CM-PKG-1`），且 client 侧零引用 → 同落 host 半区。若放进 `src/shared/` 会同时撞「shared 不放服务/运行期逻辑」与「无两侧共用事实」两条。

### F4 · 技能正文路径依赖「文件位于包根下一级」，迁移会打断它

`src/skill.ts:41` 是 `const SKILL_BODY_URL = new URL('../SKILL.md', import.meta.url)`，注释写明「编译产物是 `lib/index.js`，故上一级即包根」。

| 布局 | `import.meta.url` 所在 | `../SKILL.md` 解析到 | 结果 |
| --- | --- | --- | --- |
| 现状源码 | `<pkg>/src/skill.ts` | `<pkg>/SKILL.md` | ✅ |
| 现状产物 | `<pkg>/lib/index.js` | `<pkg>/SKILL.md` | ✅ |
| 迁移后源码 | `<pkg>/src/host/skill.ts` | `<pkg>/src/SKILL.md` | ❌ 不存在（测试宿主直接 ENOENT） |
| 迁移后产物 | `<pkg>/lib/index.js` | `<pkg>/SKILL.md` | ✅ |

`src/index.ts`（host 入口）与产物 `lib/index.js` 都在「包根下一级」，两者用同一相对深度。**影响**：正文位置必须由入口模块注入，技能模块不得自己固定该深度。这是从代码实测推出的一条需求缺口，已回补为需求 2.5 / 2.6。

### F5 · `open-in-editor` 的版本点位：缺的是 `src/version.ts`，不缺测试

| 点位 | 实际落点 | 取值 |
| --- | --- | --- |
| 1 `package.json` | `packages/dsh-open-in-editor/package.json:4` | `0.9.1` |
| 2 `src/version.ts` | **不存在**（常量在 `src/client/plugin-meta.ts:11`：`PLUGIN_VERSION = definePluginVersion(PLUGIN_NAME, '0.9.1')`） | — |
| 3 版本测试 | `tests/client/version.spec.ts`（**存在**，三条断言 V1/V2/V3） | 断言 `0.9.1` |
| 4 包 README blockquote | `packages/dsh-open-in-editor/README.md:3`（`> 当前版本：**v0.9.1**`） | `0.9.1` |
| 5 `docs/limits/` blockquote | `docs/limits/open-in-editor.md:3`（`> 对应当前版本：**v0.9.1**`） | `0.9.1` |

补充事实：

- `plugin-meta.ts` 的唯一值消费点是 `src/client/components/settings/open-in-editor-settings-card.tsx:48`（`import { PLUGIN_NAME, PLUGIN_VERSION } from '../plugin-meta.ts'`）。
- 其余九个包都把版本测试放 `tests/` 根（`packages/*/tests/version.spec.ts` 九处），`open-in-editor` 是唯一放在 `tests/client/` 的例外。
- 「client 文件 import `src/version.ts`」有既有先例：`packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx:35` 就是 `from '../../version.ts'`，且该包构建产物正常。
- `check-repo.mjs` 的 `deps` 段只断言三件事：`src/version.ts` 存在、文件内含 `'<version>'`、README 与 `docs/limits/<短名>.md` 含 `v<version>`。故本 feature 的 `deps` 归零只需要「点位 2 存在 + 取值一致」。
- 版本号本次**不变**（仍 `0.9.1`），故点位 4/5 的正文不需要改动；同时避免与「不动 `docs/limits/**` 正文」的边界冲突。

**标准文本与实况的偏差**：`docs/standards/2-common-包间依赖矩阵.md` 的 `R-2-CM-DEP-2` 实测依据写「`dsh-open-in-editor` 缺 `src/version.ts` 与 `tests/version.spec.ts`」——后半句不成立（测试存在，只是位置在 `tests/client/`）。本 feature 按实况处置：点位 2 迁移，点位 3 搬到 `tests/` 根并与其余九包同形；不改条款文本（条款变更属 `docs/规范维护.md` §2 流程）。

### F6 · `tests` 段的 `R-1-CM-TEST-8` 判据存在哑区，当前读数为 0

`checkTests()` 只处理「留在 `tests/` 根」的 spec，取 `import` 里能匹配 `\.\.\/(client|host|shared)\/` 的半区名，`halves.size === 1` 才报违规。实测 spec 的相对 import 形态是 `../src/host/config.ts`、`../../src/client/locales.ts`——`../` 之后紧跟 `src/`，**正则永不命中**，`halves` 恒为空集，于是「零半区导入」与「单半区导入」被判成同一类。

实测：`node scripts/check-repo.mjs tests` → `check:repo通过（扫描 1 段 / 10 包）`，退出码 0。

**影响**（本 feature 最重要的一条验收口径）：

1. brief 的「`check-repo` 的 `tests` 段可逐个点名」不成立——段本身点不出名。
2. 本 feature 的测试搬迁**不能**用「`tests` 段归零」作为通过判据（改造前后都是 0，毫无判别力）。
3. 验收改为「按 `R-1-CM-TEST-7` 四条规则逐 spec 重算应落目录」的枚举表（需求 4.7），`tests` 段读数只作为「不新增 TEST-1 违规」的辅助证据。
4. 修补该正则属「改判据 / 补判定器」，roadmap 已划给另一批工作，本 feature 不做。

### F7 · 逐 spec 归属重算（按 `R-1-CM-TEST-7` 四条规则）

规则口径：`src/shared/` 与 `src/version.ts` 不计入归属；`src/index.ts` 计为 host 半区入口（与「只 import `src/client/index.ts` 的入口注入类落 `tests/client/` 根」对称）。

改造前 `tests/` 根共 **36** 个 spec。逐包结论：

| 包 | 留根 spec | import 归属 | 应落 |
| --- | --- | --- | --- |
| cost-panel | `credential-chain.spec.ts` | host（`host/config.ts` + `src/index.ts`）+ shared + stubs | `tests/host/` |
| cost-panel | `scaffold.spec.ts` | host（动态 import `src/index.ts` / `host/config.ts`）+ shared | `tests/host/` |
| cost-panel | `version.spec.ts` | 仅 `src/version.ts` | 留根 |
| figma-mcp | `index.spec.ts` | host（`src/index.ts` + `host/config.ts` + mock `host/bridge-client.ts`）+ shared | `tests/host/` |
| figma-mcp | `skill.spec.ts` | 现状 `src/skill.ts`（根）→ 迁移后为 host | `tests/host/`（随 F3 同批） |
| figma-mcp | `skill-contract.spec.ts` | 同上 | `tests/host/`（随 F3 同批） |
| figma-mcp | `bundle-entry-id.spec.ts` | 仅 `shared/config.ts` | 留根 |
| figma-mcp | `skill-bundle.spec.ts` | `../scripts/verify-skill-bundle.mjs`（非 `src/`） | 留根 |
| figma-mcp | `version.spec.ts` | 仅 `src/version.ts` | 留根 |
| git-worktree | `index.spec.ts` | host（`src/index.ts` + 4 个 `host/*` + 6 条 `vi.mock` 指向 host）+ shared | `tests/host/` |
| git-worktree | `select-css.spec.ts` | 零相对 import | 留根 |
| git-worktree | `version.spec.ts` | 仅 `src/version.ts` | 留根 |
| open-in-editor | `index.spec.ts` | host（`src/index.ts` + `host/commands.ts` + mock `host/core/command.ts`）+ shared | `tests/host/` |
| open-in-editor | `smoke.spec.ts` | client + host + `src/index.ts` → 跨两半区 | 留根 |
| open-in-editor | `tests/client/version.spec.ts` | 现状 `src/client/plugin-meta.ts`（单 client 半区）→ 迁移后仅 `src/version.ts` | 迁 `tests/version.spec.ts`（`DEP-2` 点位 3 形态） |
| plugin-shared | `divider-rules.spec.ts` | 零相对 import | 留根 |
| plugin-shared | `version.spec.ts` | 仅 `src/version.ts` | 留根 |
| session-notification | `scaffold.spec.ts` | host（动态 import `src/index.ts`）+ shared | `tests/host/` |
| session-notification | `package-assets.spec.ts` | 零相对 import | 留根 |
| session-notification | `version.spec.ts` | 仅 `src/version.ts` | 留根 |
| ui-plus | `smoke.spec.ts` | client + host + `src/index.ts` → 跨两半区 | 留根 |
| ui-plus | `version.spec.ts` | 仅 `src/version.ts` | 留根 |

**汇总**：13 个 spec 需下沉（11 → `tests/host/`、2 → `tests/client/`），另有 1 个（`open-in-editor` 的版本测试）按 `DEP-2` 点位 3 迁到 `tests/` 根。改造后 `tests/` 根为 **24** 个 spec：全部属「跨两半区」或「零半区归属」两类。

搬移冲突核查：13 个目标路径均不与既有文件同名（逐包 `find` 核对），`tests/host/` 与 `tests/client/` 在十个包里都已存在，不需要新建顶层目录。

### F8 · 分段读数基线与本次改动会触碰的段

实测（本 worktree，`config-base` 尚未实施时的基线）：

```text
packages=0  package-json=0  config=30  root=0  scripts=0  halves=4
imports=40  shared=0  deps=1  locales=2  slots=3  docs=0  limits=0  tests=0   合计 80
```

- `halves=4` = `R-1-CM-NAME-5` 2 处 + `R-1-CM-RT-14` 2 处 → 本 feature 目标 0。
- `deps=1` = `dsh-open-in-editor` 缺 `src/version.ts` → 本 feature 目标 0。
- `tests=0`（见 F6，无判别力）。
- `imports=40` 中 `R-1-CM-TYPE-4` 有 37 处。被本 feature 触碰的只有 `packages/dsh-cost-panel/tests/host/usage/usage.spec.ts:15` 一行（`'../../../src/host/usage/index.js'`）。注意 `src/host/usage/index.ts` 自身的 `.js` 导入**没有**被 `imports` 段命中：`parseImports` 是按行匹配，多行 `export { ... } from` 块的 `from` 行不含 `import|export` 关键字（实测该段对 `usage/index.ts` 零命中）。故删/拆该文件不改变 `imports` 读数。
- 预期终态：`halves` 4→0、`deps` 1→0、`imports` 40→39（仅因那一行被改写为合规扩展名）、其余 11 段不变 → 合计 **74**（若 `config-base` 已落地，则其 `config` 段的 30 处先归零，本 feature 的增量结论不变，只是基数不同）。

## 3 综合

### 3.1 两类处置形态是必须的，不能统一

F1 与 F2 的差别是「文件里有没有实现」：纯 barrel 直接删（处置 A），含实现的下沉到具体文件名（处置 B）。若统一按 B 处置 `balance/index.ts`，会多造一个只做转发的文件，等于把 barrel 换个名字继续存在；若统一按 A 处置 `usage/index.ts`，实现无处安放。

同理 `figma-mcp` 的两条判据不重叠：`skill.ts` 用 host 侧能力（判据是「用了 `node:` 与宿主服务」），`skill-contract.ts` 不含共享事实（判据是「两侧共用」）。两者都落 host，但落位理由不同，设计里分别记录，避免以后有人把 `skill-contract.ts` 挪回 `shared/`。

### 3.2 锚点归属是被搬文件的隐式契约

F4 说明「搬文件」不只是改 import 路径，还会打断文件与包根的相对位置约定。这类隐式契约必须显式化：把正文位置从「模块自持」改成「入口注入」，注入点的深度在两种布局中相同（`src/index.ts` 与 `lib/index.js` 都是包根下一级）。

### 3.3 验收面要落在「可判别」的信号上

F6 说明门禁条数不等于判据成立。本 feature 的测试搬迁没有可用的自动判据，只能靠「四条规则重算 + 逐 spec 枚举表 + 每包测试用例数不变」三重证据。设计里把这张表定成权威清单（`design.md` 附 D），任务卡引用它。

### 3.4 引入 vs 自建：无新增依赖

四类处置都不需要新库、新工具或新脚本：搬移用 `git mv`，归属重算用一次性命令（不落库、不进门禁），验证用既有的 `node scripts/check-repo.mjs`、`pnpm -r typecheck`、`pnpm -C packages/<pkg> test`。

## 4 风险

| # | 风险 | 依据 | 处置 |
| --- | --- | --- | --- |
| 1 | `tests` 段判据哑区导致「读数为 0 被误读成完成」 | F6 | 验收改枚举表（需求 4.7）；任务卡显式写明该段无判别力 |
| 2 | 技能正文路径搬迁后测试宿主读不到文件 | F4 | 锚点注入 + 双布局校验（需求 2.5） |
| 3 | `usage/index.ts` 的三段符号面被误当成一个 barrel 一并删除 | F2 | 处置 B + 三个调用点按符号所属文件分别 import |
| 4 | 搬移后相对 import（含 `vi.mock` 与动态 import）漏改 | F7（`git-worktree` 一个 spec 有 6 条 `vi.mock`） | 每包 `pnpm -C packages/<pkg> test` 作为断链判据 |
| 5 | 十包 `pnpm -r typecheck` 的红绿受 `config-base` 是否先落地影响 | F8 | 任务 1.1 采集 `typecheck` 基线报错集合；终态判据是「退出码 0 且报错集合不新增」 |
| 6 | 版本点位 3 迁到 `tests/` 根后被误判成「引入新留根 spec」 | F5 + F7 | 该 spec 只 import `src/version.ts` → 属「零半区归属」，规则允许留根（需求 4.4） |
