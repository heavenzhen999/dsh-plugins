# impl-2.1 回执 · 配置页包装补「配置」节标题

- 任务：2.1（行为类：UI 结构新增；RED → GREEN）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只改共享层配置页包装、其框架文案键、样式表与单测；未改其它包、未改 `tasks.md`、未建提交。

## 改动

- `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx`
  - `PluginConfigPage` 在 `view === 'page'` 时先渲染 `<h4 class={css.sectionTitle} data-config-section-title>配置</h4>`，再渲染整页分支（`FormConfigPage` 或 `DefaultValuesPage`）；返回 Fragment 让标题成为宿主配置节首节点。
  - `fields` 没有任何非 `group` 规格（即无可显示配置项）时不渲染标题；只读展示项按配置项计入可显示项。
  - 标题文案走 `configPageText(t, CONFIG_PAGE_KEY.sectionTitle)`，缺键时回落中文「配置」。
- `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.module.css`（新增，最小共享样式）
  - `.sectionTitle`：`margin: 0; font-size: 14px; line-height: 20px; font-weight: 500;`，与宿主同页「包含的组件」「来源信息」`<h4 class=sectionTitle>` 同档。
  - 共享层原没有 14px/500 的小节标题类（现有 `setting-row.module.css` 的 `.title` 是 14px/400/22 且是对宿主卡片行的镜像，不能改），故新增包装组件自己的最小 CSS module 类，不新建组件抽象。
- `packages/dsh-plugin-shared/src/client/i18n/plugin-config-page-text.ts`
  - 新增框架键 `CONFIG_PAGE_KEY.sectionTitle = 'settings.configSection'` 与中文默认值「配置」。
- `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx`
  - 新增配置节标题用例：就绪分支首节点与顺序、回退分支首节点、字段为空/仅分组标题不渲染、只读展示项仍渲染、标题走宿主 `t`、14px/20/500 档位与类名存在。

## TDD 过程

### RED

写入用例后执行：

```bash
pnpm -C packages/dsh-plugin-shared test
```

结果：`RC=1`，`Test Files 1 failed | 22 passed (23)`，`Tests 5 failed | 294 passed (299)`。

失败均为功能缺失：
- 就绪 / 回退 / 只读 / 取词用例：`titleTagOf(html)` 为 `undefined`，配置区首节点不是 `<h4>配置</h4>`。
- 档位用例：`缺少配置页包装的共享样式表: expected false to be true`。

RED 全文：`task-back/red-2.1.log`。

### GREEN

实现后执行：

```bash
pnpm -C packages/dsh-plugin-shared test
```

结果：`RC=0`，`Test Files 23 passed (23)`，`Tests 299 passed (299)`（含新增 6 条配置节标题用例；`plugin-config-page.spec.tsx` 34 tests passed）。全文：`task-back/green-2.1.log`。

## 验证命令

| 命令 | RC | 摘要 |
| --- | --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | 0 | 23 test files / 299 tests passed（见 `task-back/green-2.1.log`） |
| `pnpm --filter @heavenzhen999/dsh-plugin-shared typecheck` | 0 | `tsc --noEmit` 通过（见 `task-back/typecheck-2.1.log`） |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））`（见 `task-back/gate-2.1.log`） |

## 需求与设计核对

- 需求 1.1：page 视图有可显示配置项时，标题为配置区首节点且在字段区/表单之前（用例 1、2）。
- 需求 1.2：字段为空或只有分组标题时不渲染标题（用例 3）。
- 需求 1.3：标题档位 14px / line-height 20 / 500，与宿主同页小节标题一致（用例 6 与 CSS 读取断言）。
- design.md「Components and Interfaces → 共享层 → 配置页包装」（:201–:203）：`view === 'page'` 先渲染节标题再渲染字段区；无可显示配置项不渲染。
- design.md「File Structure Plan → Modified Files → 共享层」（:120–:122）：`plugin-config-page.tsx` 补标题。
- design.md「Testing Strategy → 共享层单测」（:241）：有可显示配置项渲染标题、没有时不渲染。

## 评审整改轮（格式整改）

评审反馈：`pnpm exec oxfmt --check packages scripts` RC=1，两个改动文件格式不符——`plugin-config-page.tsx:7`（新增 `Fragment` 后 import 行超行长）与 `plugin-config-page.spec.tsx:853`（`CSS_PATH` 行超行长）。

整改动作：

- 对上述两个文件运行 `pnpm exec oxfmt`，仅调整格式（import 换行与 `CSS_PATH` 行折行），逻辑、边界与测试覆盖未改动。

重跑结果（本轮全部 RC=0）：

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm exec oxfmt --check packages scripts` | 0 | `All matched files use the correct format.`（729 文件） | `task-back/oxfmt-check-2.1-r2.log` |
| `pnpm -C packages/dsh-plugin-shared test` | 0 | `Test Files 23 passed (23)` / `Tests 299 passed (299)` | `task-back/test-2.1-r2.log` |
| `pnpm --filter @heavenzhen999/dsh-plugin-shared typecheck` | 0 | `tsc --noEmit` 通过 | `task-back/typecheck-2.1-r2.log` |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` | `task-back/gate-2.1-r2.log` |

TDD 说明：上一轮已完成 RED → GREEN；本轮为纯格式整改，无新增行为、未改测试断言。

## 备注

- 无阻塞项；未动 `tasks.md`、未建提交。
