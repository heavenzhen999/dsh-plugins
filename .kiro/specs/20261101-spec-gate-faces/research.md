# 调研与设计决策

## 概要

- **功能**：`20261101-spec-gate-faces`
- **调研范围**：扩展（既有 `scripts/check-repo.mjs` 判定器的布局判据重写 + 三个新段 + 测试基座接缝），按 `.kiro/settings/rules/design-discovery-light.md` 执行以集成为中心的轻量发现。
- **关键发现**：
  1. **假绿已实测**：十个包 `src/` 下仍留着 `src/host/`（72 个文件），而 `node scripts/check-repo.mjs halves imports` 返回退出码 0 —— 旧 `HALVES = { client, host, shared }` 把 `host` 当合法一级目录，五条条款的判定面因此全部错位到旧布局。
  2. **说明符抽取有跨行盲区**：`scripts/lib/repo.mjs` 的 `parseImports` 是逐行正则，`import {` … `} from 'x'` 形态完全抽不出。实测 481 个 TS 文件中有 123 个含跨行语句；`packages/dsh-cost-panel/src/client/api.ts` 有 13 条语句起始行，只抽出 1 条说明符。跨行安全实现后说明符总数 1863 → 2018（多 155 条），但 `TYPE-4` / `TYPE-5` / `TYPE-7` 的新增命中为 **0**——修这个盲区不扩大红面，只恢复判定力。
  3. **`HALVES` 是跨段共享常量**：`checkTests`（`check-repo.mjs:505`）也用它判 `tests/` 一级目录。直接把 `HALVES` 换成六个面目录会让十个包的 `tests/host/` 立刻被 `R-1-CM-TEST-1` 误报，而 `tests/host/` 在 `src/` 迁移完成前是对的。`R-1-CM-TEST-1` 条款原文判的是「`tests/` 下不得出现 `src/` 不存在的目录」——把允许集合改成由该包 `src/` 实际一级目录推导，既消掉硬编码耦合，又让迁移期读数保持正确。
  4. **仓内无路径别名**：`tsconfig.base.json` 没有 `paths`，`@heavenzhen999/<pkg>/src/*` 形式被 `R-1-CM-TYPE-5` 禁止，因此「把相对说明符解析成绝对路径再判归属」在包内是完备的，不需要 alias 表。
  5. **条款与 brief 的三处段名偏差**（详见「设计决策」）：`R-1-CM-NAME-5` 的判定方式点名 `barrel` 段与 `faces` 段两处；`R-2-CM-PKG-3` 的判定方式点名 `halves` 段而 brief 把它列入 `faces` 段；brief 说新段「注册进 `scripts/lib/gates.mjs` 的 `STEPS`」而 `STEPS` 是门禁**步骤**真源（段是 `check:repo` 的内部切面，进 `STEPS` 会破 `check:gate` 的脚本等集断言）。
  6. **`R-2-CM-SHARE-2` 与 `R-2-CM-PKG-3` 在 `client/` 根上互斥**：`SHARE-2` 把 `src/client/slot-contract.ts` 与 `src/client/css-modules.d.ts` 登记为「必须存在」的逐字镜像文件（含伴随断言），`PKG-3` 要求 `client/` 根只剩 `index.ts`、两文件进 `contracts/`。两者不能同时成立。
  7. **`locales` 段硬编码路径**：`checkLocales` 读 `src/client/locales.ts`；下游把文案挪到 `src/client/i18n/` 后该段会静默跳过（继续假绿），与本次修的病灶同类。

## 调研日志

### 现状判定器的结构与耦合

- **背景**：brief 给的现状描述涉及行号与实际段名，需要逐条核到代码。
- **参考来源**：`scripts/check-repo.mjs`（573 行）、`scripts/lib/repo.mjs`、`scripts/lib/gates.mjs`、`scripts/lib/report.mjs`、`scripts/check-git.mjs`、`docs/门禁规范.md`。
- **发现**：
  - `checkHalves`（188-245）一次 `walk` 里挤了 `NAME-6`（根文件/一级目录）、`PKG-3`（`client` 二级目录）、`NAME-5`（深层 `index.ts`）、`PKG-1`（`checkHalfOwnership`）、`RT-14`（`checkVersionConstantHome`）五件事。
  - `checkImports`（294-329）的面隔离写死 `half === 'client' && /(^|\/)\.\.\/host\//` 与 `half === 'host' && /(^|\/)\.\.\/client\//`，正反向都依赖目录名。
  - 没有 `barrel` / `faces` / `styles` 段：`SEGMENTS` 里 15 个键，`docs/门禁规范.md` §1 却已把 `barrel` / `faces` / `styles` 登记为承载段——归属表与实现不同步。
  - `report()` 的条目形态是 `{ file, line, clause, message }`，输出行 `<文件>[:<行>]: <条款编号>: <消息>`，一行一处违规；`add()` 是唯一入口。
  - `check-git.mjs` 实际只判提交首行与钩子装载，没有「未追踪文件」断言（brief 的这条说法与实际不符，但负例仍必须自清，否则会污染工作区）。
- **影响**：新段可以直接复用 `walk` / `srcFiles` / `parseImports` / `report` 这套既有面，不需要引入统一框架；`R-1-CM-TEST-1` 的连带改动从 `HALVES` 的共享性推出。

### 说明符抽取的跨行盲区（实测）

- **背景**：面隔离与面互引都要按「解析后的目标目录」判，抽取漏判会让新判据同样静默失效。
- **参考来源**：`scripts/lib/repo.mjs` 的 `parseImports`（行级正则 `/^\s*(import|export)\s+(type\s+)?(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/g`）。
- **发现**：
  - 481 个 TS 文件中 123 个含跨行语句（`^}` + `from '<spec>'` 形态）；典型：`packages/dsh-plugin-shared/src/index.ts` 的多行 `export { … } from './host/error-message.ts'`。
  - 原型验证：跨行安全实现（语句起始行 + 向前折行直到抽出 `from '<spec>'`，上限 40 行）后说明符 1863 → 2018。
  - 用同一套 `TYPE-4` / `TYPE-5` / `TYPE-7` 判据对差值集重跑：新增命中 0/0/0/0（无扩展名 0、`.js` 后缀 0、插件包互依 0、平台包值导入 0）。
- **影响**：把抽取修成跨行安全是**低风险的判定力修复**，可以放在本 feature 内作为共用底座，而不是留给下游；且必须是一份实现（`imports` 段与三个新段共用），不并存两套口径。

### 新判据在现状仓上的预期读数（实测）

- **背景**：验收不看零命中，看「读数与预期集合一致」，所以必须先量出预期集合。
- **参考来源**：本地原型脚本对十个包 `src/**` 的实测（判据按本设计的最终形态编写）。
- **发现**：

  | 判据 | 现状读数 | 说明 |
  | --- | --- | --- |
  | `R-1-CM-NAME-6` | 72 | 全部是 `src/host/**` 下的文件（十个包合计 72 个）；`src/` 根无越界文件 |
  | `R-2-CM-PKG-1` | 0 | 越界目录（`host/`）不叠加归属判定，见需求 2.5 |
  | `R-1-CM-TYPE-6` | 0 | 新的四目录双向规则下无命中（旧的 `host` 规则已由 shared-surface spec 清零） |
  | `R-1-CM-NAME-5`（三层放行） | 0 | 现存 `index.ts` 只有 `src/index.ts` 与 `src/client/index.ts` |
  | `R-1-CM-NAME-5`（面 barrel 互引） | 0 | 四个 Node 面目录尚不存在 |
  | `R-2-CM-PKG-3`（二级目录） | 0 | 现存二级目录集合 = {assistant, badge, components, legacy, menu, panels, settings, usage, workspace-menu} ⊆ 落点表 |
  | `R-2-CM-PKG-3`（根文件） | 72 | `client/` 根下 `index.ts` 之外的文件合计 72 个（`locales.ts` 9、`css-modules.d.ts` 9、`slot-contract.ts` 8，其余为各包一次性文件） |
  | `R-2-CM-PKG-7` | 0 | `tools/` / `commands/` / `routes/` 三个面目录尚不存在 |
  | `R-1-CM-NAME-5`（门面白名单） | 4 | `figma-mcp: CONFIG_DEFAULTS`、`git-worktree: buildWorktreeInstruction` |
  | `R-1-CL-I18N-4`（非 module css） | 0 | 现存 `.css` 全部是 `.module.css` |
  | `R-1-CL-I18N-4`（`styles/` 目录） | 0 | 无名为 `styles` 的目录（`dsh-ui-plus/src/client/styles.ts` 是文件，不是目录） |
  | `R-1-CL-I18N-4`（运行期注入） | 5 | `git-worktree`: `fork-entry-menu.ts` / `legacy/hero-arming-injection.ts` / `legacy/workspace-menu-adapter.ts`；`open-in-editor`: `workspace-menu/dom.ts`；`ui-plus`: `styles.ts` —— 五处的 `createElement('style')` 与 `textContent` 都在同一函数体内 |

- **影响**：`R-1-CM-NAME-6` 72 条 + `R-2-CM-PKG-3` 72 条 + `R-1-CM-NAME-5` 5 条 + `R-1-CL-I18N-4` 5 条 = **154** 条，即迁移期新增判据的红面（`check:repo` 其余段在现状仓上实测为 0，故 154 就是落地后的总红面）。这就是「迁移期必然红」的量化形态，也是断言目标。

### `docs/standards/**` 与实现的三处段名/归属偏差

- **背景**：brief 与条款「判定方式」在段名上不完全一致，实现必须选一个口径，且不能改条款正文。
- **参考来源**：`docs/standards/1-common-命名与目录.md` 的 `R-1-CM-NAME-5` / `R-1-CM-NAME-6`、`docs/standards/2-common-插件包骨架.md` 的 `R-2-CM-PKG-3`、`docs/门禁规范.md` §1、§3。
- **发现**：
  - `R-1-CM-NAME-5` 判定方式原文提到 `barrel` 段与 `faces` 段**两处**（「`barrel` 段报出的越层路径集合为空，`faces` 段报出的门面越界集合为空」）→ 条款本身要求存在独立的 `barrel` 段。
  - `R-2-CM-PKG-3` 判定方式原文是「`halves` 段」，brief 的 Desired Outcome 把它列入 `faces` 段。
  - `docs/门禁规范.md` §1 已把 `R-1-CM-NAME-` 的承载写成 `halves` / `barrel` / `faces` 三段，`R-2-CM-PKG-` 写成 `packages` / `halves` / `faces` / `limits` 四段——两族都同时允许 `halves` 与 `faces`，所以段名选择不产生归属缺口。
- **影响**：`barrel` 段独立实现（条款点名）；`R-2-CM-PKG-3` 的子项落在 `faces` 段（brief 点名），偏差登记在 `design.md` 的「待裁决遗留点」，改动条款段名属规范变更，不在本 spec。

### 条款之间的真实冲突：`SHARE-2` vs `PKG-3`

- **背景**：实现 `PKG-3` 的根文件白名单必须确认它会不会与既有登记打架。
- **参考来源**：`docs/standards/2-common-跨包共享与复制.md` 的 `R-2-CM-SHARE-2`、`docs/standards/2-common-插件包骨架.md` 的 `R-2-CM-PKG-3`。
- **发现**：`SHARE-2` 登记的 `src/client/slot-contract.ts`（8 个包）与 `src/client/css-modules.d.ts`（9 个包）都带「登记包内存在该文件」的伴随断言；`PKG-3` 要求这两类文件进 `contracts/`。迁移后 `SHARE-2` 的登记路径失效，其伴随断言随之失效。
- **影响**：判定器不需要为它开口子（`SHARE-2` 是人工核验族、无门禁），但下游迁移必须同批更新 `SHARE-2` 的登记路径，否则「登记中的每条须持续满足其理由」不成立。登记为遗留点。

### 测试基座接缝

- **背景**：下游 `20261101-spec-src-faces` 要做 CSS 归零，`.module.css` 在 jsdom 用例里跑不起来，取决于 `server.deps.inline` 能否追加。
- **参考来源**：`scripts/lib/vitest.base.ts`（81 行）、各包 `vitest.config.ts`。
- **发现**：`SCHEMA_CHAIN_INLINE` 是模块内常量，`test.server.deps.inline` 只在 `inlineSchemaChain === true` 时产出 `[SCHEMA_CHAIN_INLINE]`，调用方没有任何追加口。当前 3 个包声明 `inlineSchemaChain: true`（`dsh-cost-panel` / `dsh-figma-mcp` / `dsh-git-worktree`，按 `grep -l` 枚举）。
- **影响**：工厂新增可选 `inline` 数组入口，产出 `[...(inlineSchemaChain ? [SCHEMA_CHAIN_INLINE] : []), ...inline]`，为空时不产出 `test.server` 键；既有调用方零改动。这是跨规格接缝，必须在本 spec 先落地。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 就地扩写 `check-repo.mjs` | 新段函数与子项全写进单文件 | 与既有 15 个段完全同构，零新抽象 | 573 行 → 约 950 行；跨行抽取、面归属这类纯函数与报告逻辑混在一起，难复用难测 | 采纳前者的「段函数留在原地」部分，纯函数外移 |
| 抽 `scripts/lib/` 共享扫描层 + 段函数留在原地 | 纯函数（抽取、解析、归属、导出名、动作计数）进 `scripts/lib/src-scan.mjs`；三个新段与两个改写段仍是 `check-repo.mjs` 里的平级函数 | 单一职责；`imports` 段与三个新段共用一份口径；段清单与 `SEGMENTS` 结构不变 | 多一个文件，需要守住「不把报告逻辑塞进 lib」的边界 | **选定** |
| 新建统一判定框架（规则注册表 + 调度器） | 每条判据声明成规则对象，框架统一遍历 | 长期扩展性好 | 与 brief 的「不新增统一框架」直接冲突；一次性重写 15 个既有段，风险远超收益 | 否决 |
| 引入 JS 解析器（acorn / ts-morph） | 用真 AST 判导入与导出 | 准确度最高 | 新增依赖、改 lockfile；本仓当前零解析器依赖；判定器只需说明符与导出名两类信息 | 否决（记录理由） |

## 设计决策

### 决策：面 barrel 互引的判定粒度 — 解析相对 import 的真实归属（brief 裁决点 1）

- **背景**：brief 问的是「真图分析」还是「只看同层级面目录之间的相对路径」。
- **考虑过的备选**：
  1. 字面路径匹配（`/(^|\/)\.\.\/(tools|commands|routes|behaviors|client)\//`）——实现最省，但漏 `../../` 跨层、漏经中间文件转调、漏 `./index.ts` 重导出。
  2. 解析成绝对路径后按一级段比归属——需要处理 `..` 规范化，但仓内无路径别名，解析完备。
- **选定的做法**：对每个相对说明符做 `posix.normalize(join(dirname(importer), specifier))`，若结果以 `packages/<pkg>/src/` 开头则取第 4 段作为目标面归属，与导入方所在面比较；不同面即报。
- **理由**：条款主语是「面 barrel 之间不得互相 import」，判的是**导入边的两端**，不是路径字符串；说明符解析能力已由 `R-1-CM-TYPE-4`/`R-1-CM-TYPE-6` 的既有逻辑承担，复用无额外成本。`tsconfig.base.json` 无 `paths`、包间 `src` 直连被 `R-1-CM-TYPE-5` 禁止，因此「相对说明符 + 本包内解析」覆盖全部合法形态。
- **取舍**：多一层路径规范化与「越出本包则不管」的分支；收益是漏判面从「所有跨层写法」缩到「无法解析到本包 `src/` 的说明符」，而后者本来就不是本条的判定面。
- **后续事项**：负例必须同时覆盖 `../routes/index.ts`（同级）与 `../../client/index.ts`（跨层）两种写法。

### 决策：一动作一文件的判定面 — 每文件至多一个动作定义 + 面清单集合相等（brief 裁决点 2）

- **背景**：brief 问的是「每文件至多一个注册调用」还是「文件名与动作 id 的 kebab 形态对应」。
- **考虑过的备选**：
  1. 判注册调用次数（工具 `name` 取值 / `commands.register(` / 带 `path` 的路由元素各计一）。
  2. 判文件名与动作 id 的 kebab 对应（`session_usage` → `session-usage.ts`）。
- **选定的做法**：判 ①每个动作文件至多一个动作定义；②面 `index.ts` 相对导入指向的动作文件集合 = 该面实际动作文件集合（集合相等 ⇒ 计数相等，且能点名差集）。
- **理由**：`R-2-CM-PKG-7` 的「判定方式」已把判据收敛为这两项；kebab 对应需要从运行期注册参数反推动作 id，而三个面的 id 形态各不相同（工具名 `snake_case`、斜杠命令名带命名空间前缀、路由取 `path` 末段），静态映射规则不统一，误判会打到合规文件。文件名的 kebab 形态已由 `R-1-CM-NAME-1` 覆盖。
- **取舍**：`tools/one.ts` 里塞两个工具这种明显违例会报；「文件名写错但只有一个动作」不会报——后者留给 `R-1-CM-NAME-1` 与人工评审。收益是不产生假阳。
- **后续事项**：清单一致性用「导入文件集合」而非「数组元素个数」，因为静态数数组元素在 `export const tools = [a, b]` / `push` / 展开写法下不可靠。

### 决策：`client/` 根白名单判两件事、报两种条目（brief 裁决点 3）

- **背景**：brief 问的是「只判根下直接子文件」还是「连『根下不得有子目录』一并判」。
- **选定的做法**：两个集合分别判——根下**直接文件** ⊆ `{index.ts}`；根下**直接目录** ⊆ 落点表十二项。两者各自出条目，编号同为 `R-2-CM-PKG-3`。
- **理由**：`R-2-CM-PKG-3` 的「判定方式」原文就是这两个集合；「根下不得有子目录（除二级语义目录）」不是独立约束，而是「二级目录 ⊆ 落点表」的推论——单列会对同一路径重复报同一编号。
- **取舍**：`misc/` 这类越界目录的报点在「目录集合」条目上，消息里点名目录名而不是文件路径；与 `R-1-CM-NAME-6` 对越界一级目录的处理保持同一风格。

### 决策：静态内联样式对象不进 `styles` 段（brief 裁决点 4）

- **背景**：brief 问 `style={{ color: 'red' }}` 与 `style={styles.row}` 要不要区分。
- **选定的做法**：两者都**不判**，`styles` 段只判条款枚举的三项（非 `.module.css` 的 `.css` 文件、`styles/` 目录、同块内 `createElement('style')` + `textContent`）。
- **理由**：`R-1-CL-I18N-4` 的「判定方式」逐字把静态行内样式指派给 `pnpm lint` 的 `dsh(no-inline-style)`（`R-1-CL-I18N-5` 承载）；该规则当前未落地（`scripts/oxlint-plugin-dsh/index.mjs` 的规则表只有 `file-name-case` / `max-path-depth` / `no-repeated-path-segment` / `no-any` / `no-as-never` / `no-default-export` / `no-change-history` / `no-plan-coordinate` / `no-underscore-identifier` / `no-snake-case-identifier`），属 `I18N-5` 的判定器缺口，不在本 feature 的范围。
- **区分口径（若日后进 `I18N-5`）**：`style={{ … }}` 是对象字面量，静态可判；`style={styles.row}` 是标识符引用，其目标对象可能来自 `.module.css` 的类名映射或模块级常量，静态判需要跨文件常量追踪，且 `styles.row` 这类命名本身就暗示「样式集中在模块里」，与条款意图不冲突。因此**不能同判**，若要判只能判前者。
- **取舍**：本 feature 后仍有一类「静态行内样式」无人守——登记为遗留点，不假装覆盖。

### 决策：`barrel` 段独立，`R-2-CM-PKG-3` 落 `faces` 段（段名偏差处理）

- **选定的做法**：新建三个段 `barrel` / `faces` / `styles`；`R-1-CM-NAME-5` 的三层放行落 `barrel` 段，面 barrel 互引与门面白名单落 `faces` 段，`R-2-CM-PKG-3` 的两个集合落 `faces` 段；`halves` 段保留 `R-1-CM-NAME-6` / `R-2-CM-PKG-1` / `R-1-CM-RT-14`。
- **理由**：`R-1-CM-NAME-5` 判定方式点名 `barrel` 段，否则条款留下悬空指针；`R-2-CM-PKG-3` brief 与用户指令点名 `faces` 段，且 `docs/门禁规范.md` §1 对这两族都同时列了 `halves` 与 `faces`，不产生归属缺口。
- **取舍**：`R-2-CM-PKG-3` 的条款原文段名（`halves`）与实现（`faces`）不一致，需在规范变更流程里把该段名改齐——登记为遗留点，本 spec 不改条款正文。
- **段不进 `STEPS`**：`scripts/lib/gates.mjs` 的 `STEPS` 是门禁**步骤**真源（`check:gate` 断言它与根 `package.json` 脚本等集），段是 `check:repo` 内部切面，只注册进 `check-repo.mjs` 的 `SEGMENTS`。brief 的「注册进 `STEPS`」按此修正。

### 决策：说明符抽取修成跨行安全，单份实现

- **选定的做法**：把 `scripts/lib/repo.mjs` 的 `parseImports` 换成跨行安全实现（语句起始行 + 向前折行至多 40 行直到抽出 `from '<spec>'`；侧效应导入取裸说明符；动态导入另扫），`imports` 段与三个新段全部经它取说明符。
- **理由**：实测修完后 `TYPE-4/5/7` 新增命中为 0，是纯判定力修复；若只为新段写第二份解析器，同一仓就有两套口径，`imports` 段的盲区照旧——正是本 spec 要消灭的「静默失效」形态。
- **取舍**：折行扫描是启发式（不是 AST），对「`export const x = foo('a')` 后紧跟 `from` 字样」这类畸形代码可能误抽；实际面窄，且误抽只会多报一条可复核的条目，不会漏判。
- **后续事项**：负例要有一条「跨行书写的越界导入」，确保抽取修复被验收覆盖（而不是只靠读数比对）。

### 决策：`tests` 段一级目录集合跟随 `src/` 实际目录

- **选定的做法**：`tests` 段的允许一级目录 = 该包 `src/` 的实际一级目录集合 ∪ `{stubs}`，不再读共享的 `HALVES`。
- **理由**：`R-1-CM-TEST-1` 条款原文就是「`tests/` 下不得出现 `src/` 不存在的目录」；现状实现用 `HALVES` 是同一事实的第二份拷贝，`halves` 一改就会把 `tests/host/` 误报成违规。
- **取舍**：`tests` 段从此依赖 `src/` 的实际布局而非条款枚举——若 `src/` 本身违规（`host/` 存在），`tests/host/` 仍被放行，这是正确的（先修 `src/`，镜像随之而动）。

## 风险与缓解

- **风险 1：新判据的假阳污染下游验收**。缓解：逐条给负例，并在设计里写死现状预期读数（见上表）；读数不匹配即视为判据写错，而不是「仓库有债」。
- **风险 2：`R-2-CM-PKG-3` 的 72 条根文件命中掩盖真正的迁移工作量**。缓解：消息按文件点名、按包可 grep；下游按包分批清零。
- **风险 3：负例留脏文件**。缓解：每条负例用 `trap 'rm -f …' EXIT` 在同一 shell 里创建与清理；证据文件只落 `logs/`（`.gitignore` 已含 `*.log`），不进工作区。
- **风险 4：`SHARE-2` 登记路径与 `PKG-3` 冲突被误当成判据 bug**。缓解：在 `design.md` 的遗留点里点名，并在回填 `PKG-3` 实测依据时写明「迁移后须同批更新 `SHARE-2` 登记路径」。
- **风险 5：`locales` 段在 `i18n/` 迁移后静默失效**。缓解：登记为遗留点，由下游迁移批次补路径探测（本 spec 不改 `locales` 段）。

## 参考资料

- `docs/standards/1-common-命名与目录.md` — `R-1-CM-NAME-5` / `R-1-CM-NAME-6` 的条款与判定方式
- `docs/standards/1-common-类型与依赖.md` — `R-1-CM-TYPE-6` 面隔离
- `docs/standards/1-common-工程基线.md` — `R-1-CM-RT-13`（脚本落点）、`R-1-CM-RT-14`（版本常量出口）
- `docs/standards/1-client-locales与样式.md` — `R-1-CL-I18N-4` 的判定方式与实测依据示例
- `docs/standards/2-common-插件包骨架.md` — `R-2-CM-PKG-1` / `R-2-CM-PKG-3` / `R-2-CM-PKG-7`
- `docs/standards/2-common-跨包共享与复制.md` — `R-2-CM-SHARE-2` 登记项、`R-2-CM-SHARE-3` 出口面
- `docs/门禁规范.md` §1–§4 — 归属表、断言形态、日志落盘
- `docs/规范维护.md` — 条款增改流程与豁免纪律
- `scripts/check-repo.mjs` / `scripts/lib/repo.mjs` / `scripts/lib/report.mjs` / `scripts/lib/gates.mjs` / `scripts/lib/vitest.base.ts` — 现状实现
