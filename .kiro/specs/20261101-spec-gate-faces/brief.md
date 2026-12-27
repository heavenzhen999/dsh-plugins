# Brief: 20261101-spec-gate-faces

## Problem

条款侧已把 `src/` 布局从「三半区（`client` / `host` / `shared`）」改成「五个交付面 + 一个共用目录」，但判定器还在按旧布局判。后果不是报错，而是**静默失效**：新布局下的五类约束全部无人守——浏览器侧面可以 import Node 侧面、`client/` 根可以堆任意文件、面目录之下可以再放 barrel、一个文件可以塞多个动作、样式可以运行期内联。条款改了但门禁看不见，`pnpm check:repo` 当前的全绿是假绿。

## Current State

- `scripts/check-repo.mjs:188-245` 的 `checkHalves` 用 `HALVES = { client, host, shared }`，五条不同条款（`NAME-5` / `NAME-6` / `PKG-1` / `PKG-3` / `I18N-4`）挤在同一次 `walk` 与同一个 `local` 数组里，靠文件名后缀与 `react` 值导入区分，判据彼此不可分辨。
- `imports` 段的 `R-1-CM-TYPE-6` 硬编码 `half === 'host'` 与 `/\.\.\/client\//`（`check-repo.mjs:309-313`）。`host` 退役后这条对新目录零覆盖。
- `barrel` 段只判「深层不得有 `index.ts`」，不认三层放行（包入口 / UI 面入口 / 面目录根）。
- 无 `faces` 段：面 barrel 互引、一动作一文件、`client/` 根文件白名单、门面四导出全部无判定。
- 无 `styles` 段：`I18N-4` 的四类违规形态（非 module CSS、静态内联样式对象、运行期 `createElement('style')` + `textContent`）无判定。
- `scripts/lib/vitest.base.ts` 的 `server.deps.inline` 硬编码为 `[SCHEMA_CHAIN_INLINE]`，包内无法追加条目，`.module.css` 在 jsdom 用例里跑不起来。
- 共享库 `dsh-plugin-shared` 与插件包同判，没有 `src/host/` + `src/client/` 两侧的例外分支。

## Desired Outcome

- `halves` 段按六个一级目录与共享库两侧判，`host` 出现即报 `NAME-6`。
- `imports` 段的面隔离覆盖「浏览器侧面 ↔ 四个 Node 侧面目录」双向，不再依赖目录名 `host`。
- 新增 `faces` 段，逐子项报各自编号：barrel 三层（`NAME-5`）、面 barrel 互引（`NAME-5`）、`client/` 根文件白名单（`PKG-3`）、一动作一文件（`PKG-7`）、门面四导出（`NAME-5`）。
- 新增 `styles` 段，报 `I18N-4`。
- `vitest` 基座提供可追加 `inline` 条目的入口。
- 每条新判据都有可跑负例，跑完把读数回填到对应条款的「实测依据」。

## Approach

按「条款 → 段 → 子项 → 负例」逐层落地，不新增统一框架：`halves` 就地改写，`faces` 与 `styles` 各是一个独立函数，与既有 `checkConfig` / `checkImports` / `checkTests` 平级，注册进 `scripts/lib/gates.mjs` 的 `STEPS` 与 `check-repo.mjs` 的段清单。每个子项写完立刻在临时文件上造负例、跑、删除、回填条款读数，确认报错编号与消息都在位，再进下一个子项。

## Scope

- **In**：`halves` 段重写、`imports` 段的面隔离改写、`faces` 段、`styles` 段、`vitest` 基座追加入口、共享库布局分支、对应条款的「实测依据」回填。
- **Out**：不改条款正文（已收口于 `1c166db`）；不迁移任何包内代码；不补 `ROUTE` / `CFG` / `VIEW` / `DEGRADE` / `SURFACE` 等其余待落地段。

## Boundary Candidates

- **面 barrel 互引的判定粒度**：解析相对 import 的目录归属（真图分析），还是只看「同一层级的面目录之间的相对路径」？前者准确但要处理别名与 `../`，后者简单但可能漏判跨层引用。
- **一动作一文件的判定面**：按 `PKG-7` 判「每个文件至多一个注册调用」，还是判「文件名与动作 id 的 kebab 形态对应」？前者可静态判、后者需要知道动作 id。
- **`client/` 根文件白名单的判定粒度**：只判「根下直接子文件」，还是连「根下不得有子目录（除二级语义目录）」一并判。
- **静态内联样式对象的判定**：`style={{ color: 'red' }}` 与 `style={styles.row}` 要不要区分（前者字面量可判，后者指向常量对象）。

## Out of Boundary

- 不实现「一动作一文件」之外的其它文件粒度约束（如单文件行数上限）。
- 不判定 `I18N-4` 之外的其他样式问题（选择器命名、CSS 变量、层叠顺序）。
- 不动 `check-shared.mjs` 的出口面判定（`SHARE-3` 已落地且不随布局变化）。

## Upstream / Downstream

- **Upstream**：`docs/standards/` 已收口条款（commit `1c166db`）；`scripts/lib/gates.mjs` 的 `STEPS` 是步骤单一真源；`scripts/lib/repo-config.mjs` 提供包清单。
- **Downstream**：`spec-src-faces` 拿本 spec 的段做验收判据——本 spec 判错，那 40 余处迁移就建在错的判据上。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`spec-standard-structure`（已完成）已处理过 `barrel` 与 `src/` 根文件的旧形态，本 spec 是同一判定面在新布局下的重写，不复用它的结论。

## Constraints

- 迁移期 `check:repo` 必然红一片（代码还在 `src/host/`），这是预期中间态；本 spec 的验收不看「零命中」，看「负例能正确报出目标编号」。
- 负例必须用临时文件并在同一命令里清理，不得把脏文件留进工作区（`check-git.mjs` 会拦未追踪文件）。
- 单次 `check:repo` 跑全仓，读数分段打印，验收命令输出控制在 40 行内。
