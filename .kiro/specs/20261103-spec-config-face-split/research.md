# 调研与设计综合：配置面拆分（20261103-spec-config-face-split）

## 调研范围

- **类型**：扩展（既有系统上的方向修正），走轻量发现（`.kiro/settings/rules/design-discovery-light.md`）。
- **面**：9 个插件包的 `src/shared/config.ts` 现状、client 引用点、`scripts/check-repo.mjs` 的既有段结构、`scripts/lib/tsdown.base.ts` 的构建期纯度门、`docs/standards/` 的 `R-1-HS-CFG-1` 与 `R-2-CM-PKG-1`、`20261101-spec-src-faces` 的需求 12 与任务 3.1 / 6.8。
- **方式**：主上下文静态扫描（`grep` / `sed`）与既有 spec 记录比对；无外部依赖引入，未做外部调研。

## 关键发现（实测）

1. 9 包的 `src/shared/config.ts` 全部含 `import z from '@deepseek-ai/schemastery'`，同时承载三类内容：`Config` 值面接口、值面常量（`CONFIG_DEFAULTS` / `resolveBool` / 标识常量 / `BRIDGE_*`）、`Config` schema 与 `defaultConfig`。
2. 2 包已在任务 6.8 中拆出 `src/shared/defaults.ts`（`dsh-figma-mcp`），`shared/config.ts` 用 `export * from './defaults.ts'` 转出；这使 `20261101-spec-src-faces` 的可观察条件（`z.object(` 只在 `shared/config.ts`）与 client 值引用同时成立，代价是同一值面出现「config.ts 转出 + defaults.ts 实体」两层。
3. client 对配置面的值引用只有 2 包（`dsh-figma-mcp` 的 settings-card / slot-contract / i18n），全部指向 `shared/defaults.ts`。`dsh-session-notification` 的 client 三处是 `import type`，类型擦除，不产生 bundle 运行期边。
4. `dsh-session-notification` 的 `Config` 接口是**普通值面**（client 的 `configOf()` 把它当普通对象构造、`engine.shouldPlay()` 读标量），不是 `Volatile` 接口；其余 8 包的 `Config` 接口是 `Volatile` 字段面（host 侧 `.get()` 用）。
5. `scripts/check-repo.mjs` 的 `config` 段（`checkConfig()`）只判 `RT-3` / `RT-4` / `RT-5`；`SEGMENTS` 已注册 `config` 段名，新增判定不需要新段。`docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行仍是「待落地」。
6. `R-1-CM-TYPE-6` 的 `faceOf()` 只把 `client` 与四个 Node 面目录折叠成两档，`shared` 返回 `undefined`（放行）；`typeOnly` 不参与判断，浏览器侧对 `behaviors/**` 的 `import type` 同样会报。
7. `CLIENT_EXTERNALS` = `PLATFORM_MODULES` + `@deepseek-ai/dsh-client-runtime/client` 豁免；`purityPlugin` 对表外 `@deepseek-ai/*` 值导入在构建期 `throw`。往表里加 `schemastery` 等于伪造平台模块表，浏览器运行期会缺模块。
9. `dsh-cost-panel/src/shared/config.ts` 的结构最复杂：4 个值面常量 + 2 个嵌套 schema + `providerRow()`（返回 schemastery 类型）+ `providerRow()` 的伴生类型 + `Config` 接口 + `Config` schema + `defaultRow()` + `defaultConfig` + `readProviderRow()` + `readConfigValues()`。

## 设计决策

### D1 · 「schema」的边界：schema 值迁进程侧，值面接口留共用面

**决策**：`export const Config = z.object(...)`（schema 值）、`defaultConfig`、嵌套 schema、一切 `@deepseek-ai/schemastery` 导入迁 `src/behaviors/config.ts`；`Config` 值面接口（`Volatile` 字段面或普通值面）作为纯类型留 `src/shared/config.ts`。

**理由**：
- 决定「能否进浏览器 bundle」的是 `z.object(...)` 与 `schemastery` 的值导入；接口是纯类型，`import type` 在编译期擦除，不产生运行期边。
- `dsh-session-notification` 的 client 需要 `Config` 值面形状（`configOf()` 的返回类型、`shouldPlay()` 的参数），把它留 `shared/` 免去 client 侧的类型改写，且不违反「client 对配置面的值引用只指向 `shared/`」。
- 「`src/` 下只有一处 `Config` schema 定义点」的不变量仍成立：schema 定义点由 `z.object` 计，值面接口不是 schema。

**否决的替代**：
- 把 `Config` 接口一并迁 `behaviors/`：`dsh-session-notification` 的 client 三处 `import type { Config }` 必须改写成另一份局部类型或新增 `ConfigValues`，要么产生第二份真源，要么扩大改动面到 client 引擎签名；而收益仅是「配置契约单文件」，不值。
- 把 `Config` 接口改名为 `ConfigValues` 全仓统一：9 包里 4 包已有独立的 `ConfigValues`（普通值快照），与 `Config`（Volatile 面）是两个不同形状；改名会造成 `ConfigValues` 重名冲突，需连带改 tests 与消费点，属本 feature 之外的命名收敛。

### D2 · 值面只有一份：删除 `src/shared/defaults.ts`

**决策**：`dsh-figma-mcp` 的 `defaults.ts` 内容并入 `shared/config.ts`，删除原文件；三包 client 的引用改指 `shared/config.ts`。

**理由**：schema 迁走后 `shared/config.ts` 已无 `schemastery` 依赖，client 值引用它是安全的——defaults.ts 赖以存在的前提（同一文件既是值面又是 schema 面）消失。保留两层转出就是「同一事实存两份」。

**否决的替代**：保留 `defaults.ts` 并让 `shared/config.ts` 只做 schema —— 会让「值面在哪里」出现两个答案，且 `shared/config.ts` 变成纯 schema 文件，与「shared 放值面」的定位冲突。

### D3 · 判据前移：`check-repo.mjs` 的 `config` 段承担落点判定

**决策**：在既有 `checkConfig()` 内新增 schema 落点、`shared` 零 `schemastery`、包根原样再导出三条判定，全部挂 `R-1-HS-CFG-1`；不新建 `check-config.mjs`，不新增段名。

**理由**：`SEGMENTS` 已注册 `config` 段且 `docs/门禁规范.md` §1 把 `R-1-HS-CFG-` 归到 `check-repo`；新建独立脚本会让同一族的判定分散在两个入口，且条款正文里现存的 `scripts/check-config.mjs` 引用本身就是错的（该文件不存在）。

**否决的替代**：只在条款里写人工核验——违反 `docs/规范维护.md` §2.2「不得以人工核验作判定方式」。

### D4 · 不新增抽象层

**决策**：不为「配置面」引入新的中间层（如 `config-face.ts`、`ConfigPort` 接口、loader 适配器）；就是两个文件加一个构建期门禁。

**理由**：需求是「把 schema 从 shared 移到 behaviors」，两文件边界已经表达全部约束；再加一层只会让 `z.object(` 的落点判定变复杂。

## 风险与缓解

| 风险 | 缓解 |
| --- | --- |
| `dsh-session-notification` 的 `Config` 是值面普通值、其余包是 `Volatile` 面，判定规则若按名字统一处理会误伤 | 判定只看 `schemastery` 导入与 `z.object(` 落点，不按接口名判 |
| 迁移期 `check-repo` 必然红（schema 还在 shared） | 任务按「判据 → 判定器 → 迁移 → 收口」排序，中间态登记为预期 |
| `tests/shared/config.spec.ts` 的价值导入在 schema 迁走后编译失败 | 用例同批迁 `tests/behaviors/config.spec.ts` 并改导入；值面断言仍从 `shared/config.ts` 取 |
| 3 包 `defaults.ts` 删除后 `export *` 转出遗漏，导致 host 侧导入断链 | 删文件前逐包核对 `grep -rn "defaults.ts"` 的引用点，收口用 `pnpm -r typecheck` 作为断链判据 |

## 综合结论

1. **泛化**：9 包是同一形态的 9 个实例（配置面单文件承载 schema + 值面），按「schemastery 依赖在哪」一条规则拆分，不为个别包（cost-panel 的嵌套 schema、session-notification 的值面接口）另立规则。
2. **自建与采纳**：判定器采纳既有 `check-repo.mjs` 的段结构与 `add()` 报告原语，不引入新脚本、新依赖。构建期纯度门（`purityPlugin`）保持不动。
3. **简化**：删除 `defaults.ts` 这一层；不新增中间文件、不新增门禁段、不改 `CLIENT_EXTERNALS`。
