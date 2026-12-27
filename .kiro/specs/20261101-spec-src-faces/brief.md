# Brief: 20261101-spec-src-faces

## Problem

十个包的 `src/` 仍然停在「三半区」形态：Node 侧的一切都堆在 `host/` 下，`routes.ts` / `tools.ts` / `commands.ts` 是聚合文件而非一动作一文件，`locales.ts` 与 `slot-contract.ts` 平铺在 `client/` 根，组件与引擎逻辑混在根目录，样式有四种互不相同的加载方式。结果是「按名字找文件」失效：一个文件里能塞 7 条路由，一个目录里分不清哪些是组件、哪些是引擎。

## Current State

- `src/host/**` 在 10 个包中全部存在（`tools/` 2 + 6 + 3 = 11 个工具、`commands` 1 + 2 = 3 条命令、`routes` 7 + 3 + 2 + 2 + 2 + 1 + 1 = 18 条路由）。
- `routes.ts` 聚合 18 条路由于 7 个包；`tools.ts` / `tool-registry.ts` 聚合 11 个工具于 3 个包；`commands.ts` 聚合 3 条命令于 2 个包。按一动作一文件拆开后是 32 个文件，替代现在的 14 个。
- `src/client/locales.ts` 在 9 个包（第 10 个未定义 `NS`）；`src/client/slot-contract.ts` 在 8 个包、`css-modules.d.ts` 在 9 个包，均平铺于根。
- `src/client/` 根还散着 5 个 `.tsx`（`worktree-panel`、`worktree-badge`、`manager-modal-holder`、`notifications-section`、`overlay`）与 `engine` / `store` / `api` / `sounds` / `polling` / `session-cache` 等逻辑；`dsh-git-worktree/src/client/index.ts` 603 行、`dsh-session-notification/src/client/index.ts` 364 行、`dsh-open-in-editor/src/client/index.ts` 306 行。
- 样式四种形态并存：`import css from './x.module.css'`（15+ 处）、副作用导入（2 处）、React 内联样式对象（`dsh-cost-panel/src/client/components/panels/styles.ts` 399 行）、运行期 `createElement('style')` 注入（5 处：`dsh-ui-plus/src/client/styles.ts`、`dsh-git-worktree/src/client/components/legacy/` ×2 与 `fork-entry-menu.ts`、`dsh-open-in-editor/src/client/components/workspace-menu/dom.ts`）。
- `Config` schema 落点逐包不同：6 个在 `src/host/config.ts`、`dsh-git-worktree` 在 `src/host/settings.ts`、`dsh-session-notification` 已在 `src/shared/config.ts`（唯一合规者）。
- 共享库 `dsh-plugin-shared` 的 `src/host/` 有 4 个 utils 文件（`error-message`、`http`、`loopback`、`text`），根下另有 `version.ts`；`src/client/` 根下堆着 9 个控件/类型/常量文件（`index.ts` 之外）。

## Desired Outcome

- 每个包 `src/` 下只剩六目录与两个根文件，`host/` 零残留。
- 动作面一动作一文件：11 个工具、3 条命令、18 条路由各自独立成文件，文件名取动作 id 的 kebab 形态；`tools/shared/` 放无 `index.ts` 的共用助手。
- `locales.ts` 进 `i18n/`，`slot-contract.ts` 与 `css-modules.d.ts` 进 `contracts/`，组件平铺于面目录（不进每组件子目录），引擎与行为逻辑进对应的面或 client 二级目录。
- 样式只剩 `.module.css` 一种机制，运行期注入与静态内联样式对象全部归零。
- `Config` schema 统一落 `src/shared/config.ts`。
- 共享库改为 `src/host/` + `src/client/`。
- `pnpm check:all` 九项全绿，`check:repo` 的 `faces` 与 `styles` 段零命中。

## Approach

按面分批推进，每批以 `check:repo` 的对应子段归零为验收，批内按包并行：先 Node 侧面目录搬迁与动作拆分（`host/` → `tools|commands|routes|behaviors`，同批把 `host/config.ts` 与 `host/settings.ts` 提到 `shared/`），再 client 侧收口（`i18n/`、`contracts/`、根组件与引擎归位），最后样式归零与共享库改名。每批结束跑一次全量 `check:all` 与受影响包的 `typecheck` + `test`。

## Scope

- **In**：上述全部迁移，含 `tests/` 目录镜像同步（`TEST-1` / `TEST-7` / `TEST-8` 要求 `tests/<面>/`）、模块头 `@module` 标签改为 `<包名>/<面>/<模块>`、`docs/limits/*.md` 里 6 处 `src/host/` 现状路径同步。

## Out of Boundary

- 不改业务语义与运行期行为（拆分与搬迁只动文件边界，不动逻辑）。
- 不改条款与判定器（分别收口于 `1c166db` 与 `spec-gate-faces`）。
- 不做 `client/` 之外的 UI 重排、不新增组件、不改文案。

## Upstream / Downstream

- **Upstream**：`spec-gate-faces`（判定器先对，否则验收无依据）；已收口条款。
- **Downstream**：无。本 spec 完成后 `src/` 布局进入稳定态，后续功能开发按新布局增量落文件。

## Existing Spec Touchpoints

- **Extends**：`spec-standard-structure`（已完成）——它当时按三半区稳态处理深层 barrel 与 `src/` 根文件，本次布局变更后那些结论的路径前提失效，搬迁由本 spec 承接。
- **Adjacent**：`spec-standard-shared-surface` 与 `spec-standard-structure` 的文档性结论不受影响，但它们的需求正文里写死的落点（`src/client/locales.ts`、`src/host/**` 的 barrel 判定面）在本次后与实际不符，属历史档案，不回改。

## Boundary Candidates

- **动作拆分粒度**：一个工具一个文件，还是按注册批次成组？`PKG-7` 已定一动作一文件，边界在其「共用助手」的归属判定——哪些助手进 `tools/shared/`、哪些跟着动作文件走。
- **`client/` 根组件的落点**：`worktree-panel.tsx` 这类进 `badge/` 还是留在 `components/`，取决于它与哪个槽位/面板绑定。
- **client 引擎逻辑的落点**：`engine` / `store` / `api` / `sounds` / `polling` / `session-cache` 归 `behaviors/` 还是各自二级目录。
- **样式四条改造路径**：15+ 处已是 `.module.css` 不用动；2 处副作用导入改具名导入；4 处静态文本注入转静态 `.module.css`（`fallbackCellCss` 是纯静态文本，前缀与 dense 都是包常量）；399 行内联样式对象转 `.module.css`。

## Constraints

- 搬移一律 `git mv` 保留历史；每批结束 `pnpm -r typecheck` 必须全绿（断链的权威判据）。
- `pnpm -C packages/<pkg> test -- <name>` 过滤不生效，恒跑全包；批次切分要让每批的测试成本可控。
- 版本常量 lockstep 点位不受搬迁影响，但 `dsh-open-in-editor` 的 `plugin-meta.ts` 若随 client 归位移动，需同步 `docs/limits/open-in-editor.md` 的登记。
- 与 `spec-gate-faces` 交替执行期间 `check:repo` 会红，提交切分按「一个判定子段一个提交」，不混放。
