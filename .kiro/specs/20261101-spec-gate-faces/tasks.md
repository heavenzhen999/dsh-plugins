# 实现计划

> 交付面：本计划只动 `scripts/**` 与五份条款文件的「实测依据」段（8 个条款）；**不改 `packages/**` 的任何既有文件**。迁移期 `check:repo` 必然红（红面 = 设计 §3.3 的 154 条预期集合），验收口径是「负例报出正确编号 + 读数与预期集合逐行相等」，不是零命中。
>
> **负例的执行口径（全篇共用）**：负例只新增临时路径——① 临时探针包 `packages/probe-gate/`（`{"name":"probe-gate","version":"0.0.0"}` 的 `package.json` + 按用例写入的 `src/**` 或 `tests/**`），② 仅共享库分支的三个用例在 `packages/dsh-plugin-shared/` 下新增探针文件。两者都由 `trap 'rm -rf <临时路径>' EXIT INT TERM` 自清；既有文件一律不改。

- [ ] 1. Foundation：共用判定底座
- [x] 1.1 (P) 把导入说明符抽取改为跨行安全
  - 改写 `scripts/lib/repo.mjs` 的 `parseImports`：以「语句起始行」为锚（`^\s*import\b(?!\s*\()`、`^\s*export\s+(type\s+)?(\{|\*)`），向前折行至多 40 行直到抽出 `from '<spec>'`；侧效应导入回退到 `^import\s*['"]([^'"]+)['"]`；动态导入另扫 `import('…')`
  - 返回形态保持 `{ specifier, typeOnly, line }`（既有 `imports` 段与 `halves` 段零改动）
  - 可观察完成：扫描面 = `walk('packages', /\.(ts|tsx)$/)`（即 `packages/` 下全部 `.ts` / `.tsx`，跳过 `node_modules` / `lib` / `coverage` / 点目录，当前 481 个文件）的说明符总数由 **1863 → 2018**（多 155 条）；同面 `node scripts/check-repo.mjs imports` 的 `R-1-CM-TYPE-4` / `TYPE-5` / `TYPE-7` 命中数仍为 0
  - 负例：在一条 shell 命令里建 `packages/probe-gate/{package.json,src/client/probe.ts}`，其内容为**跨行**书写的 `import {\n  x,\n} from '../host/a.ts'`（`trap` 清理）→ 跑 `node scripts/check-repo.mjs imports` → 命中 `R-1-CM-TYPE-6`；改动前同名夹具抽不到说明符、零命中，这就是本任务的差分证据。该夹具只在本任务时点有效，6.1 改写判据后由 `TYPE-6` 的跨行用例接管
  - _Boundary: SpecifierExtraction_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [x] 1.2 抽出判定助手层 `scripts/lib/src-scan.mjs`
  - 契约以设计 §7.1 的四个契约块为唯一真源：`SpecifierExtraction` / `ImportResolution` / `SrcLayoutPolicy` / `ExportAndActionScan`
  - 常量：`FACE_DIRS`（六项，含 `shared`）、`DELIVERY_FACE_DIRS`（五项，不含 `shared`）、`SHARED_LIB_DIRS`、`SRC_ROOT_FILES`、`CLIENT_TABLE_DIRS`（落点表十二项）、`NODE_FACE_DIRS`
  - 函数：`allowedTopDirs`、`actualTopDirs`、`isAllowedBarrel`、`resolveImporterTarget`、`valueExportNames`、`countActionDefinitions`、`manifestActionFiles`、`actionFiles`、`hasRuntimeStyleInjection`
  - 约束：不 import `check-repo.mjs`、不写 `entries`、不读环境变量；只依赖 `node:fs` / `node:path` 与 `repo.mjs`
  - 可观察完成：`node -e "import('./scripts/lib/src-scan.mjs').then(m => console.log(Object.keys(m).sort().join(',')))"` 列出上述常量与函数全集；`node scripts/check-repo.mjs` 全段读数与 **1.1 完成时**的读数逐行一致（1.1 已落地，基线不与之互斥）
  - _Depends: 1.1_
  - _Boundary: SrcLayoutPolicy, ImportResolution, ExportAndActionScan_
  - _Requirements: 1.2, 1.4, 2.1, 2.3, 4.3, 5.2, 5.5, 6.3, 7.1, 9.4_

- [x] 1.3 (P) 给测试基座开放 `server.deps.inline` 追加口
  - `scripts/lib/vitest.base.ts` 的 `PluginVitestOptions` 新增 `readonly inline?: readonly (string | RegExp)[]`
  - 产出逻辑改为 `[...(inlineSchemaChain ? [SCHEMA_CHAIN_INLINE] : []), ...(inline ?? [])]`，合并为空时不产出 `test.server` 键
  - 其余选项（`plugins` / `environment` / `include` / `resolve`）行为逐字不变
  - 可观察完成：对现有全部调用方（3 个声明 `inlineSchemaChain: true` 的包：`dsh-cost-panel` / `dsh-figma-mcp` / `dsh-git-worktree`，按 `grep -l` 枚举而非写死）用 Node 直接 import 工厂，断言 `test.server.deps.inline` 与改动前同值（长度 1、首元素为 `SCHEMA_CHAIN_INLINE` 正则）；`inline: ['x']` + `inlineSchemaChain: true` 产出长度 2；只传 `inline` 产出长度 1；两者皆空时 `test.server === undefined`
  - _Boundary: VitestBaseInline_
  - _Requirements: 11.1, 11.2, 11.3, 11.4_

- [ ] 2. 新增 `barrel` 段（`R-1-CM-NAME-5` 三层放行）
- [x] 2.1 实现 `checkBarrel` 并注册进 `SEGMENTS`
  - 插件包放行集合：`src/index.ts`、`src/client/index.ts`、`src/<五个交付面>/index.ts`、`src/client/<落点表目录>/index.ts`；共享库放行集合：`src/index.ts`、`src/client/index.ts`
  - `src/shared/**/index.ts` 一律不放行（`shared` 不是交付面，见 `DELIVERY_FACE_DIRS`）；面目录之下的 `index.ts` 一律不放行
  - 越层即 `add('R-1-CM-NAME-5', path, '<形态描述>')`，消息写形态不写改法
  - 从 `checkHalves` 里**只摘掉**旧的「深层不得有 `index.ts`」这一条判据（其余布局判据留给 5.1），避免同一路径双报
  - 可观察完成：`node scripts/check-repo.mjs barrel` 在现状仓上返回退出码 0 并打印 `check:repo通过（扫描 1 段 / 10 包）`
  - _Boundary: BarrelSegment, HalvesSegment_
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 2.2 `barrel` 段的两条负例与三条正例回归
  - 负例一：`packages/probe-gate/src/shared/index.ts` → 期望该路径上 `R-1-CM-NAME-5`
  - 负例二：`packages/probe-gate/src/client/components/settings/deep/index.ts`（面目录之下）→ 期望该路径上 `R-1-CM-NAME-5`
  - 正例：`packages/probe-gate/src/index.ts`、`src/client/index.ts`、`src/client/components/settings/index.ts` 三个位置各放一个空 barrel → 该三条路径上零 `R-1-CM-NAME-5`
  - 断言只数**该夹具路径上**的目标编号行（同一条命令里其它编号不计入）
  - 可观察完成：两条负例都命中 `R-1-CM-NAME-5`、三条正例零命中，且命令结束时 `packages/probe-gate/` 已不存在（`ls` 报 no such file）
  - _Boundary: BarrelSegment_
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 3. 新增 `faces` 段（五个子项：`PKG-3` 二级目录 / `PKG-3` 根文件 / `NAME-5` 互引 / `PKG-7` 一动作 / `NAME-5` 门面）
- [x] 3.1 子项一与子项二：`PKG-3` 二级目录 / `PKG-3` 根文件（`client/` 落点表与根文件白名单，`R-2-CM-PKG-3`）
  - 根下**直接目录**集合 ⊆ 落点表十二项，越界报目录名
  - 根下**直接文件**集合 ⊆ `{index.ts}`，越界报文件路径
  - 只判 `src/client/` 的直接子项，不判更深层级；空目录不产出条目
  - 共享库 `dsh-plugin-shared` 的 `src/client/` 同样适用根文件白名单（其 `src/host/` 与 `src/client/` 两侧目录形态属 `NAME-6` 例外，不放行根文件堆积）
  - 可观察完成：现状仓上「根文件」子项命中 **72** 条（插件包 63 + 共享库 9；其中 `locales.ts` 9 / `css-modules.d.ts` 9 / `slot-contract.ts` 8 / 其余一次性文件）、「二级目录」子项命中 0 条
  - 负例一：`packages/probe-gate/src/client/misc/x.ts` → 命中 `R-2-CM-PKG-3`（目录名 `misc` 被点名）；负例二：`packages/probe-gate/src/client/locales.ts` → 命中 `R-2-CM-PKG-3`（文件路径被点名）；负例三：`packages/dsh-plugin-shared/src/client/probe.ts` → 命中 `R-2-CM-PKG-3`（验证共享库分支在同一判据下生效，非摆设）
  - _Boundary: FacesSegment_
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 3.2 子项三：`NAME-5` 互引（面 barrel 互引，`R-1-CM-NAME-5`）
  - 导入方判定面 = 四个 Node 面目录根的 `index.ts`；组合点 `src/index.ts` 与 `src/client/index.ts` 只作被导入方
  - 用 `resolveImporterTarget` 解析后比一级段归属，不同面即报，消息带说明符
  - 同面内部导入、`src/client/<落点表目录>/index.ts` 导入同面文件、无法解析到本包 `src/` 的说明符一律放行
  - 可观察完成：现状仓上命中 0 条（四面目录尚未存在）
  - 负例：`packages/probe-gate/src/tools/index.ts` 引 `../routes/index.ts`（同级）与 `../../src/client/index.ts`（跨层）各一条 → 两条都命中 `R-1-CM-NAME-5`；正例：同一文件引 `./shared/notes.ts` → 该路径上零 `R-1-CM-NAME-5`（同一条命令里可能出现 `R-2-CM-PKG-7` 的清单差集，不计入本子项断言）
  - _Boundary: FacesSegment_
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 3.3 子项四：`PKG-7` 一动作（一动作一文件与面清单一致，`R-2-CM-PKG-7`）
  - 动作定义计数：`tools` 数 `name:` 属性、`commands` 数 `commands.register(`、`routes` 数带 `path:` 的对象元素；`>1` 即报
  - 清单一致性：面 `index.ts` 的相对导入去重后指向的动作文件集合 = 该面实际动作文件集合；不等即报差集（未进清单 / 清单指向不存在文件）
  - `index.ts` 与面下 `shared/**` 排除在动作文件计数之外；面目录不存在则跳过
  - 可观察完成：现状仓上命中 0 条（三面目录尚未存在）
  - 负例一：`packages/probe-gate/src/tools/one.ts` 写两个工具定义 → 命中 `R-2-CM-PKG-7`（一文件多动作）；负例二：只建 `tools/new-tool.ts` 不进 `tools/index.ts` → 命中 `R-2-CM-PKG-7`（清单差集）
  - _Boundary: FacesSegment_
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [x] 3.4 子项五：`NAME-5` 门面（包入口门面白名单，`R-1-CM-NAME-5`）
  - 值导出集合 ⊆ `{name, inject, apply, Config}` ∪ 「再导出的来源为 `./version.ts`」的符号；`export type …` 与 `export type { … }` 放行；`export * from` 直接报
  - 共享库不判本条
  - 可观察完成：现状仓上命中 **4** 条 —— `figma-mcp: CONFIG_DEFAULTS`、`git-worktree: buildWorktreeInstruction`
  - 负例：临时探针包的 `src/index.ts` 写 `export const name = 'probe-gate'` + `export function apply() {}` + `export const helper = 1` → 命中 `R-1-CM-NAME-5`（点名 `helper`）；把末行换成 `export * from './extra.ts'` → 同样命中（`export *`）。两次都只新建探针文件，**不改任何既有 `src/index.ts`**
  - _Boundary: FacesSegment_
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 3.5 `faces` 段注册与五个子项读数比对
  - `checkFaces` 注册进 `SEGMENTS`，五个子项顺序执行、互不短路
  - 一次性跑 `node scripts/check-repo.mjs faces`，输出现状读数，落盘 `logs/faces-baseline.log`，stdout 只回退出码与五个子项计数
  - 子项计数从全量落盘现算（`report()` 没有子项聚合，本 spec 不改 `scripts/lib/report.mjs`）：形态见 7.1 的 `grep -c` 一行，但**取数必须按下方「取数口径」的消息文案分项执行，不得按条款编号换**——`R-2-CM-PKG-3` 与 `R-1-CM-NAME-5` 各被两个子项共用编号。
  - 可观察完成：五个子项计数逐项等于设计 §3.3 的 `faces` 行（`PKG-3` 二级目录 0 / `PKG-3` 根文件 72 / `NAME-5` 互引 0 / `PKG-7` 一动作 0 / `NAME-5` 门面 5）
  - **取数口径（分项必须按消息文案，不能只按条款编号）**：`R-2-CM-PKG-3`、`R-1-CM-NAME-5`、`R-2-CM-PKG-7` 等编号各有多条文案，按编号 `grep -c` 会得出 72 / 5 这两类「看似对得上」的合计值，从而掩盖「二级目录 0」「互引 0」两项未验。五条子项读数命令 + 一条清单差集备查（对 `logs/faces-baseline.log` 执行）：
    - 二级目录：`grep -cE '^[^:]+(:[0-9]+)?: R-2-CM-PKG-3: src/client 下的二级目录' logs/faces-baseline.log`
    - 根文件：`grep -cE '^[^:]+(:[0-9]+)?: R-2-CM-PKG-3: src/client 根下只允许' logs/faces-baseline.log`
    - 互引：`grep -cE '^[^:]+(:[0-9]+)?: R-1-CM-NAME-5: 面 barrel 不收' logs/faces-baseline.log`
    - 门面（同子项两条文案合并为交替式）：`grep -cE '^[^:]+(:[0-9]+)?: R-1-CM-NAME-5: (包入口出现星号再导出|包入口导出了白名单外的值符号)' logs/faces-baseline.log`
    - 一动作（一文件多动作）：`grep -cE '^[^:]+(:[0-9]+)?: R-2-CM-PKG-7: 单个动作文件出现' logs/faces-baseline.log`
    - 清单差集（另两条文案，非本子项读数，仅备查）：`grep -cE '^[^:]+(:[0-9]+)?: R-2-CM-PKG-7: (动作文件未进清单|面清单指向不存在的动作文件)' logs/faces-baseline.log`
    - 注意 `R-1-CM-NAME-5` 还被 `barrel` 段（`checkBarrel`）产出，但其文案恒为「barrel 落在 …」，与门面的 `包入口` 前缀天然不重叠，故按上表文案取数不受跨段影响；**受 `barrel` 段污染的是「按编号统数」**。
  - _Boundary: FacesSegment_
  - _Requirements: 6.1, 7.1, 8.2, 9.1_

- [ ] 4. 新增 `styles` 段（`R-1-CL-I18N-4`）
- [x] 4.1 实现 `checkStyles` 并注册进 `SEGMENTS`
  - 形态一：`src/**` 下 `.css` 且非 `.module.css` ⇒ 报文件
  - 形态二：路径段中名为 `styles` 的目录 ⇒ 按目录报一次（去重）
  - 形态三：同一花括号块内同时出现 `createElement('style')`（引号可为 `'` / `"` / `` ` ``）与 `textContent` ⇒ 报文件 + 行号（括号配平求最小包络）
  - 不判 `!important`、不判静态行内样式对象
  - 可观察完成：现状仓上命中 **5** 条运行期注入（`git-worktree` 3、`open-in-editor` 1、`ui-plus` 1），非 module css 0 条、`styles/` 目录 0 条
  - _Boundary: StylesSegment_
  - _Requirements: 10.1, 10.2, 10.3, 10.4_
  - _Accepted (2026-12-06 验收回勾，理由见 docs/todo/20261206-spec验收测试.md §4): `hasRuntimeStyleInjection` 的同块判定在无 JS 词法器时无法对斜杠语义（除号 vs 正则起头）做到完备。四轮评审中缺陷从「标识符尾」搬到「括号尾」（`if (p) /}/` 这类语句起始正则被当除号），每修一个边界即暴露下一类；纵深防御 `hasRawEnclosing` 在同一形态被抵平、无兜底。用户裁决接受现状并继续，残留形态登记于 Implementation Notes。_

- [x] 4.2 `styles` 段的三条负例与两条正例回归
  - 负例一：`packages/probe-gate/src/client/probe-styles/common.css` → 命中 `R-1-CL-I18N-4`（非 module 全局样式）
  - 负例二：`packages/probe-gate/src/client/styles/probe.module.css` → 命中 `R-1-CL-I18N-4`（`styles/` 目录），且目录只报一次
  - 负例三：`packages/probe-gate/src/client/probe-inject.ts` 写 `const tag = document.createElement('style'); tag.textContent = 'a{}'` → 命中 `R-1-CL-I18N-4` 并带行号
  - 正例：`probe-card.tsx` + 同名同目录 `probe-card.module.css` 零命中；`src/client/styles.ts`（文件而非目录）零命中
  - 可观察完成：三条负例都命中 `R-1-CL-I18N-4`、两条正例零命中，探针包已被清理
  - _Boundary: StylesSegment_
  - _Requirements: 10.1, 10.2, 10.3, 10.5_

- [ ] 5. 重写 `halves` 段并按现状读数校准
- [x] 5.1 六目录白名单与共享库两侧例外（`R-1-CM-NAME-6`）
  - 插件包一级目录 ⊆ `client` / `tools` / `commands` / `routes` / `behaviors` / `shared`；共享库一级目录 ⊆ `node` / `client`；`src/` 根文件 ⊆ `index.ts` / `version.ts`
  - 越界一级目录（含退役的 `host/`）报 `R-1-CM-NAME-6` 并在消息里点名目录名；该路径**跳过后续归属判定**
  - 空目录不产出条目（判定面只含带文件的路径）
  - 可观察完成：现状仓上命中 **72** 条，全部位于 `src/host/**`；`src/` 根文件命中 0 条
  - 负例：探针包 `src/probe.ts`（根文件）、`src/probe/x.ts`（越界一级目录）、`src/host/x.ts`（退役目录）三条 → 都命中 `R-1-CM-NAME-6`；共享库分支：在 `packages/dsh-plugin-shared/` 下新增 `src/host/x.ts` 探针文件 → 命中 `R-1-CM-NAME-6`（共享库只放行 `node` / `client`）
  - _Boundary: HalvesSegment, SrcLayoutPolicy_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 5.2 面归属三档（`R-2-CM-PKG-1`）与不叠加规则
  - Node 侧面（`src/index.ts` + 四个面目录 + 共享库 `src/host/**`）：禁 `.tsx`、禁 `react` 值导入
  - 浏览器侧面（`src/client/**`）：禁 `node:` 内置导入
  - 共用（`src/shared/**`，仅插件包）：禁 `.tsx`、`.module.css`、`react` 值导入、`node:` 内置导入
  - 已由 `R-1-CM-NAME-6` 报出的越界目录（如 `host/`）不再叠加 `R-2-CM-PKG-1`
  - 可观察完成：现状仓上 `R-2-CM-PKG-1` 命中 **0** 条（越界目录全部被 NAME-6 拦下，其余三档现状合规）
  - 负例四条：探针包 `src/tools/probe.tsx`、`src/client/probe.ts`（`import 'node:fs'`）、`src/shared/probe.tsx` → 各命中 `R-2-CM-PKG-1`；共享库分支在 `packages/dsh-plugin-shared/` 下新增 `src/client/probe.ts`（`import 'node:fs'`）→ 命中 `R-2-CM-PKG-1`
  - _Boundary: HalvesSegment_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 5.3 `tests` 段一级目录集合跟随 `src/` 实际目录（`R-1-CM-TEST-1`）
  - 把 `checkTests` 的允许集合从共享的 `HALVES` 改为 `actualTopDirs(pkg) ∪ {stubs}`
  - 删掉 `check-repo.mjs` 的 `HALVES` 常量（`halves` 段已改用 `allowedTopDirs`），并确认无第二处引用
  - 可观察完成：现状仓上 `R-1-CM-TEST-1` 命中 0 条、`R-1-CM-TEST-8` 命中数与改动前一致（十个包的 `tests/host/` 在 `src/host/` 仍在时继续被放行）
  - 负例：`packages/probe-gate/tests/probe-dir/x.spec.ts`（`src/` 下无 `probe-dir`）→ 命中 `R-1-CM-TEST-1`
  - _Boundary: TestsSegment, SrcLayoutPolicy, HalvesSegment_
  - _Requirements: 12.1, 12.2, 12.3_

- [ ] 6. 改写 `imports` 段的面隔离（`R-1-CM-TYPE-6` 双向）
- [x] 6.1 `TYPE-6` 改为按解析后归属双向判
  - 删掉 `half === 'host'` 与 `/\.\.\/client\//` 两条硬编码判据
  - 对每条相对说明符调 `resolveImporterTarget`：`client` ↔ 四个 Node 面目录 分属两侧即报，消息带说明符与行号
  - `typeOnly` 不区分（条款判「任何文件」）；无法解析到本包 `src/` 的说明符放行；共享库不在判定面
  - 可观察完成：现状仓上 `R-1-CM-TYPE-6` 命中 0 条，且 `R-1-CM-TYPE-4` / `TYPE-5` / `TYPE-7` 命中数与改动前一致
  - 负例三条：探针包 `src/client/x.ts` 以**跨行**写法引 `../behaviors/a.ts`、`src/behaviors/x.ts` 写 `import type {} from '../client/index.ts'`、`src/client/y.ts` 写单行 `import '../tools/a.ts'` → 三条都命中 `R-1-CM-TYPE-6`（第一条同时验证跨行抽取在新判据下可用）
  - _Boundary: ImportsSegment, ImportResolution_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [ ] 7. 全量验收与条款回填
- [x] 7.1 跑一次全量负例与全仓读数，落盘唯一证据
  - 一条 shell 命令依次跑 32 条负例（每条 `trap` 自清）与四段全仓读数；**32 = 任务卡逐条枚举的 26 条 + 6 条增补**（点目录 ×2、点文件 ×1、不叠加 ×1、6.1 守卫 ×2），各增补项均来自对应任务的实测遗留；**基线段与负例段分开落盘**——四段全仓读数落 `logs/spec-gate-faces-baseline.log`，32 条负例命中明细落 `logs/spec-gate-faces-negative.log`
  - stdout 只回每例一行 `case <id>: RC=<n> HIT=<clause|none>` 与末行 `验证证据：logs/spec-gate-faces-negative.log ｜ RC=<n> ｜ 失败清单=<...>`
  - 子项计数从**基线段**现算（负例段含人为注入违规、同编号会被污染；`report()` 也没有子项聚合，本 spec 不改 `scripts/lib/report.mjs`）：`grep -cE '^[^:]+(:[0-9]+)?: R-2-CM-PKG-3: ' logs/spec-gate-faces-baseline.log`。匹配式必须容带行号形态 `(:[0-9]+)?`——`styles` 的运行期注入按 `<文件>:<行>: <条款>: <消息>` 报，用 `[^:]*` 会漏计（实测 `I18N-4` 5 条读成 0）；**取数规则：整编号取数仅当该编号在判定器里只有一条文案；凡一个编号有多条文案，必须按消息文案分项取数**——读数域内多文案编号清单（共 7 个）：`R-1-CM-NAME-6`（2 文案）、`R-2-CM-PKG-1`（6 文案）、`R-1-CM-NAME-5`（4 文案）、`R-2-CM-PKG-3`（2 文案）、`R-2-CM-PKG-7`（3 文案）、`R-1-CM-TYPE-6`（2 文案）、`R-1-CL-I18N-4`（3 文案，待 4.1 实现后确认）。**分项粒度以 design §3.3 的子项行为准**：同一子项内由多条文案产出的读数，可用一条 `grep -cE` 以交替式合并（如门面子项的 `(包入口出现星号再导出|包入口导出了白名单外的值符号)`）；跨子项则必须分开取数。**清单的覆盖边界**：只按本 spec 读数域（design §3.3 基线表所含的全部条款编号）划定，域内多文案编号必须入清单；域外编号（如 `R-2-CM-DEP-2`、`R-1-CM-DOC-5` 等）不在本 spec 取数范围，不列入也不代表可整编号取数。**不举实例佐证该规则**：现状基线段里单文案条款的读数一律为 0（实测 `RT-14` / `TEST-1` / `RT-13` / `SLOT-1` / `SHARE-3` 等全部 0），举任何实例都会误导成「整编号取数得到非零合计值」。**另须排除的伪正例**：`R-1-CL-I18N-5` 在 `check-repo.mjs` 零 `add()` 产出（由 `pnpm lint` 的 `dsh(no-important)` / `dsh(no-inline-style)` 承载，判定器尚未落地），整编号取数恒得 0，不得当作取数样本
  - 可观察完成：输出 ≤40 行（实际约 29 行）、带退出码；`halves` 72 / `faces`（`PKG-3` 二级目录 0 / `PKG-3` 根文件 72 / `NAME-5` 互引 0 / `PKG-7` 一动作 0 / `NAME-5` 门面 5）/ `barrel` 0 / `styles`（非 module css 0、`styles/` 目录 0、运行期注入 5）逐项与设计 §3.3 相等；`git status --short` 除设计 §7.4 白名单（4 个脚本文件 + 5 份条款文件 + `logs/*.log`（已被 `.gitignore` 忽略、不出现在 `git status --short`））外无残留、`packages/probe-gate/` 不存在。验收期不要求逐任务提交，工作树保持未提交状态属预期。
  - _Depends: 1.1, 2.2, 3.5, 4.2, 5.1, 5.2, 5.3, 6.1_
  - _Boundary: NegativeCaseRunner_
  - _Requirements: 13.1, 13.2, 13.3, 13.4_

- [x] 7.2 回填五份条款文件里 8 个条款的「实测依据」（读同一份证据，不重跑全量）
  - `docs/standards/1-common-命名与目录.md`：`R-1-CM-NAME-5`（三层 / 互引 / 门面三条负例）、`R-1-CM-NAME-6`（根文件 + 越界目录 + 共享库三条）
  - `docs/standards/1-common-类型与依赖.md`：`R-1-CM-TYPE-6`（双向 + 跨行三条）
  - `docs/standards/1-client-locales与样式.md`：`R-1-CL-I18N-4`（三类形态）
  - `docs/standards/2-common-插件包骨架.md`：`R-2-CM-PKG-1`（四档）、`R-2-CM-PKG-3`（目录 + 根文件）、`R-2-CM-PKG-7`（两种违例）
  - `docs/standards/1-common-测试形态.md`：`R-1-CM-TEST-1`（`tests/` 一级目录越界一条）
  - 只改「实测依据」正文段：条款标题、编号、「条款」段、「判定方式」段逐字不动；清掉「待门禁落地后复验」这类占位表述
  - 可观察完成：`pnpm check:standards` 退出码 0；8 处「实测依据」都含负例形态与带条款编号的消息段；`git diff --stat docs/standards/` 只涉及这五份文件
  - _Depends: 7.1_
  - _Boundary: ClauseBackfill_
  - _Requirements: 13.5, 13.6_

- [x] 7.3 收口核对
  - `node scripts/check-repo.mjs`（全段）可跑、未知段名仍以退出码 1 拒绝、`scripts/lib/gates.mjs` 的 `STEPS` 逐字未变
  - `pnpm check:gate` 退出码 0（`STEPS` ↔ 根 `package.json` 脚本等集未被段改动破坏）
  - `node scripts/check-repo.mjs` 的分段清单里 `barrel` / `faces` / `styles` 三个新键可用
  - 可观察完成：三条命令的退出码依次为 1（新增判据红面 154 条）/ 0 / 0；`git status --short` 除设计 §7.4 白名单（4 个脚本文件 + 5 份条款文件 + `logs/*.log`（已被 `.gitignore` 忽略、不出现在 `git status --short`））外无残留；工作树保持未提交状态属预期（同 7.1）
  - _Depends: 7.1, 7.2_
  - _Boundary: HalvesSegment, BarrelSegment, FacesSegment, StylesSegment, ImportsSegment, TestsSegment_
  - _Requirements: 13.4, 13.6_

## Implementation Notes

- 1.1 `parseImports`：**不要为行尾 `//` 注释引入全局剥离器**。第 2 轮曾加 `stripLineComment` 统一剥离，被转义引号、块注释内含 `//`、模板／正则里的 `//` 三类击穿，造成相对基线的**静默漏判**（漏判比多报严重），第 3 轮已整体删除。侧效应优先级 + 自闭合 `{}` 不进折行这两条判据单独就够。
- 1.1 既有已知多报（基线同样存在，非回归）：`export { A } // from 'trap.ts'` 会抽出行尾注释里的 `trap.ts`；折行窗内块注释中的 `from` 也会被抽出。仓内暴露面 0，设计 §7.1 接受「多报可复核」，后续任务不要把它当新缺陷上报。
- 1.2 `countActionDefinitions` 的 `tools` 计数判据已收紧为「定义器调用 `define[A-Za-z]+(<T>)?({ … })` 实参对象的**顶层** `name` 键」：`parameters.name` 是参数名不是动作名，计入会全量误报（`git-worktree/tools.ts` 曾计 12，正确值 3）。`routes` 同理只计顶层对象元素的 `path`。ES6 简写属性 `{ name, … }` 必须计入——`figma-mcp/src/host/tool-registry.ts` 就是这种形态。
- 1.2 工厂批量生成的形态本轮不覆盖：`tool-registry.ts` 只有 1 个 `defineTool({…})` 模板，6 个动作名经位置实参传给 `build()`。该文件在 `src/host/`，`src/tools/` 尚不存在（设计 §1.2 Non-Goals 明确不迁移 `packages/**`），故按 1 验收、暴露面 0；若将来动作面出现工厂批量形态，需回补口径。
- 1.2 已知剪枝代价（仓内暴露面 0，7.3 收口登记）：首个键之前的块/行注释（`{ /* c */ name }`）、属性字符串值含 `}` 且出现在 `name` 之前，会使简写键识别返回 0——这是不做字符串/注释剥离的取舍代价。
- 1.3 **交付面白名单是逐项枚举的，新增常驻文件也算越界**：即使是为了验证而新增 `packages/**` 下的测试文件，也会让 7.1/7.3 的「`git status` 除白名单外无残留」验收直接红；`§2.2` 只授权「由 `trap` 自清的临时路径」。等价断言一律用仓外 `/tmp` 脚本取证，不落常驻 spec。
- 1.3 **裸 `oxfmt` 在 PATH 不可用（RC=127）**，必须用 `pnpm exec oxfmt`；否则会被误判成格式检查失败。同一原因下 `oxlint` 也走 `pnpm exec oxlint`。
- 1.3 `scripts/lib/vitest.base.ts` 被全部 10 个包的 `vitest.config.ts` 消费：改它必须做「HEAD 版 vs 现行版」逐包序列化比对，光跑测试通过不足以证明零回归。
- 2.1 ~~`checkHalves` 内仍用本地 `CLIENT_DIRS`~~（**已过时**：3.1 已摘除该判据并删除 `CLIENT_DIRS`，`CLIENT_TABLE_DIRS` 成为唯一落点表）
- 2.1 `barrelShape` 第 3/4 档措辞偏松（`client/<非落点表二级>/index.ts` 报成「主题目录层级」、`host/index.ts` 报成「面目录之下」），硬要求（只写形态不写改法）已满足，留待 7.2 回填时一并审视。
- 2.2 起，负例类任务的**假绿陷阱**已有固定判据：正例「零命中」必须区分「判定器正确放行」与「文件根本没被扫进判定面」——用判别性对照（同探针内追加一个越层路径，看是否转为命中）加 `listPackages()`/`walk` 枚举两条证据。后续 3.x/4.x/5.x/6.x 的负例一律照此。
- 3.1 **判定面必须与「可入库路径面」一致**，不是纯文件系统面：`walk()` 跳点目录会漏判可入库的 `.foo/**`，而自建文件系统遍历又会把 `.DS_Store`（macOS Finder 浏览即生成）、`*.log`、`dist/**` 这类被 gitignore 的本地噪声误报成违规。正确做法是 `git ls-files -co --exclude-standard -z -- <dir>`（已跟踪 + 未跟踪 + 应用 gitignore），且失败时**必须 throw**——静默返回空会让段全绿，正是本 spec 要消除的假绿。
- 3.1 `PKG-3` 判据已从 `checkHalves` 摘除并归 `FacesSegment`（设计职责划分）：摘除后同一越界目录不再双报，`CLIENT_DIRS`（9 项）同步删除、`CLIENT_TABLE_DIRS`（12 项）成为唯一落点表。
- 3.1 `faces` 段在本任务即注册进 `SEGMENTS`（非等到 3.5）：依据是 §5.1 以 SEGMENTS 全集为入口、§7.2 只给签名未限时机、2.1 的 `barrel` 同为先例；全段 RC=1 属 §3.3 预期红面。
- 3.1 `clientRootItems` 每段被调用两次，`faces` 每次起 20 个 git 子进程而非 10 个（无实际影响）。（原登记的「已跟踪但工作树已删的文件仍会报 `PKG-3`」已由 7.3 的 `listTrackableFiles` 修复改变：现在会过滤工作树中不存在的索引条目，被删文件不再进判定面。）
- 3.2 面 barrel 互引的导入方判定面**只**取 `src/<NODE_FACE_DIRS>/index.ts`（`parts.length===5 && parts[4]==='index.ts'`），组合点 `src/index.ts` / `src/client/index.ts` 天然不在面内、只作被导入方（需求 6.2）。目标归属全部交给 `resolveImporterTarget`，不按说明符字面形态判——这样 `../commands`（无扩展名）、`export * from`、`export type from`、动态 `import()` 都能正确解析。
- 3.2 已知放行（需求 6.1 只禁「另一个面目录」，故不属本子项）：面 barrel 引 `src/index.ts`（组合点）或 `src/shared/**` 会被放行，形成面→组合点反向边；该形态归 TYPE-6 / NAME-6 条款范畴。
- 3.3 `actionFiles()` 已改用 `trackableFiles()` 取可入库路径面（特性校验 NO-GO 修复时一并处理），点目录动作文件不再漏判/误报；`listTrackableFiles() ∩ actionFiles()` 的二次筛选已成恒等并移除。
- 3.3 **重要遗留（评审实测，非 3.3 缺陷）**：`halves` 段同样用 `walk()`，故 `src/.hidden/x.ts` 产出 0 条 `NAME-6`，「点目录由 halves 兜底」的说法不成立；点路径盲区还会造成反向多报（真实存在且已进清单的 `.hidden.ts` 被报「清单指向不存在的动作文件」）。**5.1 重写 `halves` 段时必须处理点路径覆盖**，否则 `NAME-6` 留一处可入库豁免。
- 3.4 版本常量的识别**必须按来源**（`./version` 与 `./version.ts` 双形态、`as` 别名、跨行花括号块均识别），不按标识符名——判别性证据是 `export { PLUGIN_VERSION } from './not-version.ts'` 必须被报出（按名字会漏）。`export *` 与 `export * as ns` 走助手层的 `star` 字段，段层不重解析；`export type *` 属纯类型、放行。
- 3.4 **已知漏判面（来自 1.2 的 `valueExportNames`，本任务按契约复用、未越界重写）**：`export const a = 1, b = 2` 只取到 `a`；`export const { x } = …` 与 `export namespace N {}` 的名称不产出。现状仓无该形态（5 条读数逐条对上），但**需求 9.1 的完整性受此影响**——7.2 回填条款实测依据时须写明该边界。
- 3.4 已知多报方向（与任务原文「再导出的来源为 `./version.ts`」字面一致，不阻断）：`export { X }`（无 `from`，X 在文件中由 `./version.ts` 导入）会被判违规。
- 3.5 **取数口径是本 spec 最易反复的文档面**：`R-2-CM-PKG-3`（2 文案）、`R-1-CM-NAME-5`（4 文案）、`R-2-CM-PKG-7`（3 文案）、`R-1-CM-NAME-6`（2）、`R-2-CM-PKG-1`（6）、`R-1-CM-TYPE-6`（2）、`R-1-CL-I18N-4`（3，待 4.1）共 7 个读数域内多文案编号，整编号取数会得到看似正确的合计值而掩盖分项为 0。实测陷阱：`PKG-3` 整编号得 72、`NAME-5` 整编号得 5，恰好等于「根文件」「门面」的期望值。粒度规则：同一子项内多文案可用交替式合并，跨子项必须分开。清单按 design §3.3 读数域划定，域外编号不列入。
- 3.5 教训（连续 4 轮因同一类问题被驳回）：改这类「全称规则」时必须用脚本全量统计实例再定清单，不能凭印象补一处改一处——每补一次都会暴露下一处遗漏。正确做法是先跑跨行安全的 `add()` 全量枚举（本仓 31 编号 59 条文案），再与读数域求交集。

- 4.1 **已交付且读数正确，但同块判定有已知残留漏判**（用户裁决接受；2026-12-06 验收回勾为完成，理由见 `docs/todo/20261206-spec验收测试.md` §4）：`checkStyles` 三形态工作正常，基线 5 条（git-worktree 3 / open-in-editor 1 / ui-plus 1）行号逐字正确，`styles/` 目录按目录去重，三引号识别并带行号。`hasRuntimeStyleInjection` 经四轮迭代已具备：三态返回（`ok`/`top`/`unreliable`，不可靠时保守命中）、结构掩码（`maskNonCode`，`text.split('')` 防码点与码元错位、`terminated` 防未闭合构造吞掉正文）、词法单元判定（`REGEX_HEAD_KEYWORDS` 25 项 + `prevWord` 滚动）。
- 4.1 **残留漏判（已知，可复现）**：`endsValue()` 先判 `/[\)\]"'`]/` 就返回 true，`prevWord` 无机会参与，于是 `if (p) /}/`、`while (a) /}/`、`for (...) /{/ ` 这类**语句起始正则**被当除号，花括号漏进掩码；同一文件内成对反向出现时净抵消为 0，`braceSpans().reliable === true`，绕过 `unreliable` 保守命中，静默漏判。实测：注入体内 `if(p)/}/.test` + `if(q)/{/.test` 返回 `[]`（应命中）；单侧 `if(p)/}/` 返回 `[4]`（正确）。
- 4.1 **结论性判断**：无 JS 词法器时，「同块共现」不存在有限的修补方案——每补一类边界即暴露下一类（四轮实证：ASI→配平失败→标识符尾→括号尾）。若将来要彻底解决，应改判据方向（放宽为「同一包络内即报」的纯多报），不要继续打补丁。
- 5.1 `checkHalves` 的判定面从 `walk()` 换成 `listTrackableFiles()`，同时收口两侧：点目录盲区（`src/.hidden/x.ts` 旧实现 0 条）与噪声误报（`.DS_Store`/`*.log`）都被正确处置。**5.1 之前 `halves` 段的 NAME-6 实际是假绿**：旧 `HALVES = {client, host, shared}` 把 `host` 当合法目录，任务卡期望的 72 条实测为 0 条、RC=0。
- 5.1 **65 条逐包分布**（评审实测）：cost-panel 21 / git-worktree 14 / figma-mcp 10 / open-in-editor 5 / plugin-shared 4 / session-notification 2 / ui-plus 1。
- 5.1 **遗留缺陷（评审发现，父级已复现，留待 7.3 处理）**：`listTrackableFiles()` 用 `git ls-files -co`，会列出「已删除但未 stage」的索引条目；`checkHalfOwnership` 读文件时抛 ENOENT 直接崩栈（实测删除 `packages/dsh-cost-panel/src/shared/protocol.ts` 后 `halves` RC=1 且输出 Node 崩溃栈）。影响所有使用该 helper 的段（faces / styles / halves）。表现为显性失败而非假绿，故不阻断；修复点在 `scripts/lib`，建议 7.3 收口时统一处理（过滤不存在于工作树中的索引条目）。
- 5.1 `HALVES` 常量保留（`checkTests` 仍在用），其删除属 5.3 范围，不要在 5.1 提前删。
- 5.2 三档落地为 `HALF_RULES` + `halfOf()` + `checkHalfOwnership(path, pkg)`：Node 侧面（`src/index.ts` + 四个面目录 + 共享库 `src/host/**`）禁 `.tsx` / `react` 值导入；浏览器侧面（`src/client/**`）禁 `node:` 内置；共用（`src/shared/**`）全禁。**类型导入不报**（`import type { X } from 'react'` / `from 'node:fs'` 均放行），侧效应 `import 'node:fs'` 与默认导入要报。
- 5.2 **发现并修复了 5.1 的遗留缺口**：`checkHalves()` 原对 `src/` 根文件一律 `continue`，使需求 2.1 的「`src/index.ts` 按 Node 侧面判」**从未执行**（HEAD 版对 `src/index.ts` 的 react 值导入产 0 条）。现白名单内根文件继续走归属判定；`src/version.ts` 由 `halfOf()` 返回 undefined 天然不入档。**这类「前置任务声称完成、后置判据实际未生效」的缺口只能靠负例逐条验证才能发现**。
- 5.2 已知非阻塞项：`import { type FC } from 'react'`（行内 type 修饰）仍按值导入报，源自未改动的 `valueImportSpecifiers` 语句级 `typeOnly` 判定，非本任务引入，仓内零影响。
- 5.2 `docs/standards/2-common-插件包骨架.md` 第 24 行「实测依据」的旧文案与新六条文案不符，属 7.2 回填范围。
- 5.3 `checkTests` 的允许集合改为 `new Set([...actualTopDirs(pkg), 'stubs'])`（每包算一次，提到文件循环外）；`HALVES` 常量已删，全仓零可执行引用（仅 `docs/todo/20261026-规范落地差距.md` 有一处历史差距表文字）。
- 5.3 **动态跟随的验证方法**（供后续复用）：现状仓在「真动态」与「写死另一个集合」两种实现下读数**都是 0**，所以必须用三步探针区分——建 `tests/probe-dir/`（无 `src/probe-dir`）→ 报；建 `src/probe-dir/` → 不报；删回 → 报。评审另用「把 `dsh-cost-panel/src/host` 移走 → TEST-1=17、恢复 → 0」做了更强的判别性证明。
- 5.3 **任务卡偏差记录**：任务卡写 `R-1-CM-TEST-8`「命中数与改动前一致（非零）」，实测 HEAD 版与改动后**都是 0**，属任务卡描述有误而非回归（评审已用 HEAD 版对照确认）。注入根级单半区用例时该判据仍能报出，判据本身正常。
- 6.1 `checkFaceIsolation` 复用 `resolveImporterTarget` 做双向判定，删掉 `half === 'host'` 与 `/`\.\.\/client\//` 两条硬编码判据。`client→../host/` 由旧判据命中转为放行，是需求 4.3「不得依赖目录名 `host`」的预期结果。
- 6.1 **判定面外溢是本任务踩过的坑**：首版用 `faceOf(path.split('/')[3])` 字面切片推导入方归属，`packages/x/tests/client/y.spec.ts` 的 `[3]` 恰好是 `client`，致跨包说明符被误报（违反需求 4.5，HEAD 基线 0 命中）。修法是首行守卫 `if (p.length < 4 || p[2] !== 'src') return`，把判定面精确收在 `packages/<pkg>/src/**`。**凡是新增按路径判定的段，都要先问「判定面的下界在哪里」**。
- 6.1 已验证的边界（评审实测）：`.tsx` 归属正确、深层 `src/client/deep/b.ts` 命中、面根 barrel 命中、`src/client/behaviors/y.ts` 这种二级同名目录不被误判为同侧；两个 Node 面之间互引不报（需求只判 client ↔ 四目录）；`src/index.ts` / `src/version.ts` 作为组合点/版本出口放行（`faceOf` 对文件名返回 undefined，同 `resolveImporterTarget` 的 `parts.length < 4` 口径）。
- 6.1 **非阻塞观察（留待后续）**：design §7.2 写「共享库不在判定面」，实现未显式 `isShared` 排除，仅靠「共享库当前无 tools/commands/routes/behaviors 目录」自然放行。实测给 `dsh-plugin-shared/src` 造 `tools/` 后，`src/client/**` 引它会命中——即该放行是目录现状维持的，不是结构性保证。建议后续版本补 `if (pkg.isShared) return`。
- 7.1 **两段必须分开落盘的理由已实证**：负例段会让同编号计数被污染，基线段 `grep probe-gate` 命中 0、负例段命中 87——混在一起取数会让六项读数全部失真。基线 155 行 = 154 违规 + 1 汇总行。
- 7.1 **负例总数以实测为准**：任务卡原写 27（6.1 整改前的旧数），逐条枚举合计实为 26，实跑 32 条（含点目录 ×2 / 点文件 ×1 / 不叠加 ×1 / 6.1 守卫 ×2）。任务卡已就地改为 32 并注明构成。
- 7.1 **取数命令必须落进证据文件**（`logs/spec-gate-faces-negative.log` 内含 16 条完整 `grep -cE` 含正则与期望/实测），不能只留在对话里——7.2 回填要读同一份证据，不重跑。
- 7.1 **脚本退出码陷阱（评审发现）**：`/tmp/sgf71.sh` 末尾只有 `printf` 末行，`printf` 退出码恒 0 会吞掉真实 RC，CI 化时假绿。已补 `exit "$RC"` 并重跑验证（33 行、末行 RC=0、清理干净）。**任何验收脚本都必须显式 `exit` 真实 RC**。
- 7.2 **24 条消息串逐字取自 `logs/spec-gate-faces-negative.log`**（NAME-5 5 / NAME-6 3 / TYPE-6 3 / I18N-4 3 / PKG-1 3 / PKG-3 2 / PKG-7 2 / TEST-1 1），零自编；`git diff -U0` 机检确认 8 删 8 增全部是「实测依据」行，条款标题/编号/条款段/判定方式段零改动。
- 7.2 `R-1-CL-I18N-4` 的实测依据**如实写明边界**：无 JS 词法器、`if (p) /}/` 语句起始正则净抵消、静默漏判、「不宣称完备」+ `_Accepted`。**条款文档不得把已知边界美化成完备判据**。
- 7.2 **同形占位仍有 20 处（非本任务范围）**：精确串「待门禁落地后复验」全仓 0 处，但「待门禁落地后按负例…复验并回填消息段」在五份文件的非承载条款处仍在（测试形态 7 / 类型与依赖 4 / locales与样式 4 / 插件包骨架 4 / 命名与目录 1）。需求 13.5 只约束 8 个承载条款，故本轮未动是对的；**若要整份文件零占位需另派任务**。
- 7.3 **收口五项**：全段 RC=1 / 154 处（分项 = NAME-6 72 + PKG-3 根文件 72 + NAME-5 门面 5 + I18N-4 注入 5）；未知段名 RC=1；`scripts/lib/gates.mjs` 的 `STEPS` 零改动（**段不进 STEPS**，否则破 `check:gate` 的脚本等集断言）；`pnpm check:gate` RC=0；三新键可用（`barrel` RC=0 / `faces` RC=1 77 处 / `styles` RC=1 5 处）。
- 7.3 **ENOENT 遗留已修**：`listTrackableFiles()` 的 filter 增加 `fileExists(join(REPO_ROOT, path))`，滤掉「索引有、工作树无」的幽灵条目。删文件（不 stage）后由崩溃栈变为正常判据读数；全仓 `git ls-files -co` 实测 raw=1541 kept=1541 dropped=0（正常态下 filter 是空操作，零副作用）；恢复后全段与基线逐行一致。
- 7.3 该修复**改变了 3.1 原登记的已知行为**：现在已跟踪但工作树已删的文件不再进判定面（语义更正确），3.1 的 note 已就地修正。
- **特性校验（validate-impl）NO-GO 修复**：首轮判 NO-GO，两条均修复/处置——
  - **P0 判定面口径跨任务不统一（已修）**：`barrel` / `imports` / `tests` 三段仍走 `walk()`（跳点目录），可入库路径能绕过三条判据。修法：`listTrackableFiles()` 迁入 `scripts/lib/repo.mjs` 成共用派生 `trackableFiles(absDir, accept)`，`srcFiles()` / `testFiles()` 与 `checkBarrel` 全部经它派生；顺带把 `actionFiles()`（PKG-7）也统一，避免「统一」只做一半。**四类点目录探针由 0 命中转命中，非点对照与基线一字不差，154 条读数与分项完全不变。**
  - **P1 `valueExportNames` 多声明符边界（仅登记，不修判据）**：`export const a = 1, b = 2` 只取 `a`；**首符在白名单内时整行放行**（`export const Config = 1, secretThing = 2` 中 `secretThing` 零命中）。`oxfmt` 对多声明符 `export const` 恒折为每声明符一行（仍是一条语句、多个声明符），**该折行形态即 `oxfmt` 的固定点、`oxfmt --check` RC=0 通过**——故该漏判**在 `fmt:check` 全绿前提下即可长期存在**（跑一次 `pnpm fmt` 即得此形态），无需接受格式差异或跳过门禁。用户裁决只在条款实测依据如实登记该边界，不修已验收的 1.2 交付物；条款措辞已按实测改正。
- **判定面统一的经验**：`walk()` 与可入库面（`git ls-files -co --exclude-standard`）的差异有两个方向——漏可入库的点路径，以及误报被 ignore 的本地噪声（`.DS_Store` / `*.log` / `dist/**`）。凡新增按路径判定的段，判定面一律用 `trackableFiles()`，不要各段自建。