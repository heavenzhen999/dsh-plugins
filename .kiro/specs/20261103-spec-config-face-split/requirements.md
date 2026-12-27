# 需求文档

## 引言

本 feature 把 `Config` schema 从 `src/shared/config.ts` 移到进程侧面 `src/behaviors/config.ts`，使 `src/shared/` 只承载浏览器可以安全值引用的值面与默认值。方向已由用户拍板：schema 落进程侧面、值面留 `shared/`；不放宽 `CLIENT_EXTERNALS` 冻结平台模块表；不在 client 侧复写常量。

它同时修正 `20261101-spec-src-faces` 任务 3.1 / 6.8 的方向（把 schema 并入 `shared/` 导致浏览器 bundle 纯度门禁红，6.8 以「值面下沉 `defaults.ts`」应急），属方向变更，不是缺陷修复。

## 边界上下文（可选）

- **范围内**：9 个插件包（`dsh-plugin-shared` 不是插件包、无 `Config`）的配置面拆分；3 包 `src/shared/defaults.ts` 收拢并删除；9 包 `src/index.ts` 的 `Config` 再导出改指；`R-1-HS-CFG-1` 与 `R-2-CM-PKG-1` 就地改写；`scripts/check-repo.mjs` 的 `config` 段新增 schema 落点判定与两条负例；`20261101-spec-src-faces` 需求 12 / 任务 3.1 / 任务 6.8 就地改写；`docs/门禁规范.md` 与 `docs/todo/` 的登记同步。
- **范围外**：不改 `scripts/lib/tsdown.base.ts` 的 `CLIENT_EXTERNALS` / `PLATFORM_MODULES` / `purityPlugin`；不在 client 侧复写常量或默认值；不改配置键集、默认值取值与业务行为；不补 `ROUTE` / `VIEW` / `DEGRADE` / `SURFACE` 等其余待落地门禁段；不动 `历史计划归档`。
- **相邻期望**：`20261101-spec-src-faces` 的其余需求与任务结论继续有效；本 feature 只反转其配置面落点与相应修法，不重开该 spec 的目录迁移结论。

## 需求

### 需求 1：`Config` schema 与 `defaultConfig` 落进程侧面（R-1-HS-CFG-1）

**目标：** 作为规范维护者，我希望每个插件包的 `Config` schema 落在进程侧面，以便浏览器 bundle 无法经值引用把它带进运行期。

#### 验收标准

1. 当迁移某插件包的配置面时，该包的 `Config` schema（`z.object(...)` 值）应当落在 `src/behaviors/config.ts`。
2. 当迁移某插件包的配置面时，该包的 `defaultConfig` 与只供进程侧使用的常量、助手应当与该包 schema 同处 `src/behaviors/config.ts`。
3. 当迁移处理含嵌套 schema 的包时，嵌套 schema 定义应当随 `Config` 同迁 `src/behaviors/config.ts`——`dsh-cost-panel` 的 `progressSchema` / `quotaSchema`、`dsh-open-in-editor` 的 `customCommandSchema` 均在列。
4. 当迁移完成时，每个插件包 `src/**` 下 `z.object(` 应当只在 `src/behaviors/config.ts` 出现。
5. 当迁移完成时，各包 `src/shared/config.ts` 应当不含 `@deepseek-ai/schemastery` 的任何导入（值导入与类型导入皆不得出现）。

### 需求 2：`src/shared/config.ts` 只留浏览器可安全引用的值面

**目标：** 作为插件维护者，我希望 `shared/config.ts` 只承载两侧都能安全值引用的内容，以便浏览器侧引用它时不产生到校验库的运行期边。

#### 验收标准

1. 当迁移某插件包时，配置值面接口（`Config` 或 `ConfigValues`，纯类型）、默认值 `CONFIG_DEFAULTS`、值解析助手 `resolveBool`、标识常量（`ENTRY_ID` / `PLUGIN_SHORT` / `PACKAGE_NAME` / `BRIDGE_*`）与其它无 IO 的值常量应当留在 `src/shared/config.ts`。
2. 当迁移完成时，每个插件包 `src/shared/config.ts` 应当零 `schemastery` 依赖，且其导出面只含类型、常量与无 IO 的纯函数。
3. 当迁移完成时，浏览器侧（`src/client/**`）对配置面的值引用应当只指向 `src/shared/config.ts`，不得指向 `src/behaviors/config.ts`。
4. 当迁移完成时，`packages/*/src/client/**` 下不应当有任何 import 语句指向 `@deepseek-ai/schemastery`（值导入与类型导入皆不得出现；注释里提及该词不计——警示性注释是守卫，不得为让 grep 归零而删除）。
5. 当迁移完成时，`packages/*/src/client/**` 下不应当有任何 import 语句（含 `import type`）指向 `behaviors/config.ts`；注释里提及该路径不计。

### 需求 3：包根原样再导出与 `src/` 下单一定义点

**目标：** 作为宿主 loader 的维护者，我希望模块根的 `Config` 仍是原样再导出，以便 `resolveConfig(fiber.runtime, …)` 读到的配置契约形态不变。

#### 验收标准

1. 当迁移完成时，每个插件包 `src/index.ts` 应当以 `export { Config } from './behaviors/config.ts'` 原样再导出 `Config`，不得改为别名或包装。
2. 当迁移完成时，每个插件包 `src/` 下应当只存在一处 `Config` schema 定义点，不存在第二份同名 schema。
3. 如果某包 `src/index.ts` 内联 `z.object(...)`，那么该形态应当被判定为违规。
4. 当迁移完成时，各包 `Config` 的键集、键顺序、`default` 取值与 `.volatile()` 标记应当与迁移前逐项一致。
5. 当迁移完成时，各包 `src/index.ts` 的 `apply` 与消费面读取配置的行为、以及对外 `package.json` 的 `exports` 面应当与迁移前一致。

### 需求 4：`defaults.ts` 值面收拢回 `config.ts`

**目标：** 作为规范维护者，我希望值面只有一份真源，以便 `20261101-spec-src-faces` 任务 6.8 的应急拆分不再留存。

#### 验收标准

1. 当迁移处理 `dsh-figma-mcp` 时，其 `src/shared/defaults.ts` 的全部导出应当并入该包 `src/shared/config.ts`，随后删除原文件。
2. 当值面并入后，`src/shared/config.ts` 应当不再出现 `export * from './defaults.ts'` 这类转出语句。
3. 当值面并入后，原先引用 `shared/defaults.ts` 的 client 与测试文件应当改指 `src/shared/config.ts`，所引符号与语义不变。
4. 当迁移完成时，`packages/*/src` 下应当不存在 `shared/defaults.ts`。

### 需求 5：`config` 段判定 schema 落点与两条负例

**目标：** 作为门禁维护者，我希望 schema 落点由静态扫描判出，以便「schema 落回 shared」与「index 内联 schema」都在提交前被拦。

#### 验收标准

1. 当 `config` 段运行时，`Config` schema 落在 `src/shared/config.ts` 的包应当报 `R-1-HS-CFG-1` 落点违规。
2. 当 `config` 段运行时，`src/index.ts` 内联 `z.object(...)` 的包应当报 `R-1-HS-CFG-1` 内联违规。
3. 当 `config` 段运行时，schema 落 `src/behaviors/config.ts` 且模块根原样再导出的包应当零命中。
4. 当 `config` 段运行时，`Config` schema 以值导出别名或包装形式（`export { Config as DshConfig }`、`export const DshConfig = Config`）再导出的包应当报导出形态违规；`export type { X as Y }` 这类纯类型别名不在判定面内。
5. 当迁移完成时，`pnpm check:repo` 的 `config` 段对 `R-1-HS-CFG-1` 应当零命中，且 `RT-3` / `RT-4` / `RT-5` 读数不因本 feature 变化。
6. 当 `config` 段运行时，`src/shared/config.ts` 出现指向 `./defaults.ts` 的转出语句（`export * from './defaults.ts'`）应当报 `R-1-HS-CFG-1` 违规。

### 需求 6：标准条款与门禁登记就地改写

**目标：** 作为规范维护者，我希望条款本身被改写而不是叠加补丁，以便判据只有一套。

#### 验收标准

1. 当改写 `docs/standards/1-host-配置与设置.md` 的 `R-1-HS-CFG-1` 时，标题、条款正文、违规示例、判定方式与实测依据应当同批改为「schema 落 `src/behaviors/config.ts`、值面留 `src/shared/config.ts`」，违规示例应当改为「schema 落 `src/shared/config.ts`」。
2. 当改写 `docs/standards/2-common-插件包骨架.md` 时，`shared/` 的配置面应当从三类内容中移出（`Config` schema 与 `@deepseek-ai/schemastery` 值导入不再属于 `shared/`），`R-2-CM-PKG-1` 的判定方式应当把 `schemastery` 值导入列为 `shared/` 违规。
3. 当条款判定方式指向脚本时，应当指向 `scripts/check-repo.mjs` 的 `config` 段，不得保留不存在的 `scripts/check-config.mjs`。
4. 当 `docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行更新时，状态应当从「待落地」改为已落地并写明判定段名。
5. 当回填实测依据时，需求 5 的两条负例应当被实际执行并写出命中文案与撤销后零命中。
6. 当 `docs/todo/20261026-规范落地差距.md` 的既有裁决条目被反转动摇时，应当在该条目后追加反转结论，不删除原条目。

### 需求 7：既有 spec 的需求与任务随方向反转

**目标：** 作为后续实现者，我希望 `20261101-spec-src-faces` 的记录与现状一致，以便不会照着旧口径把 schema 搬回 `shared/`。

#### 验收标准

1. 当改写 `20261101-spec-src-faces/requirements.md` 的需求 12 时，落点应当改为 `src/behaviors/config.ts`，不变量「`src/` 下只有一处 `Config` schema 定义点」与「包根原样再导出 `Config`」应当保留。
2. 当改写 `20261101-spec-src-faces/tasks.md` 的任务 3.1 时，可观察完成条件应当改为「`z.object(` 只在 `src/behaviors/config.ts`」，并写明该任务当时的落点由本 feature 反转。
3. 当改写同一文件的任务 6.8 时，应当写明本项由「缺陷修复」改判为「方向变更」，修法指向本 feature 的形态，且不保留「值面下沉 `defaults.ts`」的旧口径。
4. 当改写完成时，上述三处文档中不得同时存在「schema 落 `shared/config.ts`」与「schema 落 `behaviors/config.ts`」两种判定口径。

### 需求 8：验收全绿与证据形态

**目标：** 作为规范维护者，我希望收口判据是九项门禁全绿而不是逐批全绿，以便方向反转能在可度量的终态上结案。

#### 验收标准

1. 当迁移完成时，十包（含 `dsh-plugin-shared`）的 `test` 与 `typecheck` 应当退出码 0。
2. 当迁移完成时，9 个插件包的 `build` 应当退出码 0（`dsh-plugin-shared` 无 `build` 脚本）。
3. 当迁移完成时，`pnpm check:all` 的九项（`lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build`）应当全部退出码 0。
4. 当执行收口验收时，同一验证命令在本 feature 生命周期内应当只跑一次全量，结果应当落盘为 `验证证据：<路径> ｜ RC=<n> ｜ 失败清单=<...>`，后续环节读同一份证据而不重跑。
5. 当执行任一验收命令时，输出应当不超过 40 行且必须带退出码；门禁类输出应当全文落盘、命令本身只回退出码与尾部。
