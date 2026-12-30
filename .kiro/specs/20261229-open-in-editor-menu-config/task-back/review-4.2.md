---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/review-4.2.md
---

## 变更摘要

- 评审对象：任务 4.2「文档与 locale 元数据同步」，7 个文件的就地改写（+110 / −77），边界内无溢出。
- 机械门禁全部自跑复现：`check:docs` RC=0（12 项）、`check:repo` RC=0（6 项）；`oxfmt --check` RC=0；`locale-meta.spec.ts` RC=1（4/6，两条期望字面量由 4.3 承接，与回执一致）。
- 过时描述（平铺 / 复制行绑定打开入口 / 两键）已清除；schema、i18n 显示名、分隔线常量、`openWith` / `copy-path` 动作 id 与文档逐条对得上。
- 结论 REJECTED：内部契约的模块图与测试目录漏掉本特性核心新模块 `editor-preferences-table.tsx` / `.module.css`（§6 已描述该表行为，§7 未列该模块，全文四处文档均未出现该模块名），与 design.md「New Files」不符。

## 证据明细

### 机械检查（自跑）

| 检查 | 命令 | RC |
| --- | --- | --- |
| 文档门禁 | `pnpm check:docs` | 0（扫描 12 项） |
| 仓库门禁 | `pnpm check:repo` | 0（扫描 6 项） |
| 格式 | `pnpm exec oxfmt --check <本次 7 文件>` | 0 |
| locale 元数据定向测试 | `pnpm -C packages/dsh-open-in-editor exec vitest run tests/locale-meta.spec.ts --maxWorkers=1` | 1（4 passed / 2 failed） |
| 占位标记（新增行） | `git diff -U0 \| grep -E '^\+.*(TBD\|TODO\|FIXME\|HACK\|XXX)'` | 无命中 |
| 密钥（新增行） | `git diff -U0 \| grep -niE '^\+.*(api[_-]?key\|secret\|token\|password\|bearer )'` | 无命中 |
| 本机绝对路径（新增行） | `git diff -U0 \| grep -E '^\+.*(/Users/\|/home/)'` | 无命中 |
| 过时描述残留 | 在 4 个文档 + 2 个 locale 中检索「打开方式 / Open with / 平铺 / 末尾 / 打开行 / open row / 两键 / two switches」 | 仅 2 处正当用法（README.md:79 使用步骤指「工作区菜单打开入口」与「复制目录行」两个开关；契约 :100 指会话贡献的两个挂载门开关），不构成旧形态残留 |

### 文档与代码的逐条核对（抽查项均命中）

- 菜单形态与 id：`editor-actions.ts:114` `id: 'openWith'`、`:130` `id: 'copy-path'`、`:112` 无可见编辑器时不产出父项 —— 与 README「无可见编辑器时不显示父项」、契约「父项只在打开入口开启且存在可见编辑器时产出」一致。
- 分隔线：`session-menu-contribution.ts:78-79` `session {parent:false,copy:true}` / `sessionHeader {parent:true,copy:true}`；`workspace-menu-contribution.ts:54` `{parent:true,copy:true}`；`editor-actions.ts:160-161` 父项缺席时由首项复制行承接首行分隔 —— 与三处文档表述一致。
- 配置 schema：`host/behaviors/config.ts:22-26` 四键全 `.volatile()`、`editorPreferences` 元素 `{id,visible}` 各带默认值；`shared/config.ts:19-20` 默认 `true` / `[]` —— 与 README 配置表、契约 §4 一致。
- 读取面：`menu/register.ts` 的 `readShowMenuItems`(:49) / `readWorkspaceMenuConfig`(:63) / `readShowCopyDirectory`(:82) / `readEditorPreferences`(:91) / `settingsObservableSource`(:111) 全部存在，与契约 §4 列举一致。
- host 路由常驻：`host/index.ts:44-56` 在 `ctx.effect` 内注册一次、卸载释放，无 `loader/volatile-update` 监听 —— 与契约 §1、README 表述一致。
- 设置显示名：`i18n/index.ts:144/147/150/153`（zh）与 `:197/200/203/206`（en）与 README 配置表「会话菜单打开入口 / 工作区菜单打开入口 / 复制目录行 / 编辑器显示与顺序」及英文 `Session menu open entry` 等逐字一致。
- 边界与 6.8：`package.json` 仅 `description` 变化，`version` 仍 `0.2.0`，`name` 未变；`locale/*.json` 仅 `meta.description` 变化、`meta.title` 未变；无 CHANGELOG、无官方插件或宿主源码改动。`package.json` 描述属 locale meta 的等值镜像（`tests/locale-meta.spec.ts:9` 该例通过），未越出「locale meta」边界。

### 发现

1. **Important — 内部契约模块图漏掉本特性核心新模块**（`docs/projects/internal-contracts/open-in-editor.md:146`、`:152`；对照 `design.md:154-155`）
   - 现象：§6（`:128`）已写「设置卡…下方渲染已安装软件表格：只列探测到的已安装软件，逐行「显示」开关与上移/下移…」，但 §7「源码与测试布局」的 `src/client/components/settings/` 清单只有 `fields.ts`、`register.ts`、`settings-card.tsx`、`editor-preferences-draft.ts`；测试目录（`:152`）同样只有 `editor-preferences-draft` / `open-in-editor-fields` / `settings-card`。
   - 核查：`grep -n 'editor-preferences-table\|EditorPreferencesTable'` 在全部 4 个文档中零命中——本特性 SC-1 的主视觉件在整份文档集里没有模块名。
   - 为什么不属「未落地所以不写」：同一文档在同一版本里已经描述了该表的行为与状态（§6），§7 却把该模块从「逐个模块点名」的清单里略去，而其余文件（连 `icon-paths.ts`、`editor-menu-icon.module.css` 这类小件）都在列。文档自相矛盾，且 `design.md` 的 File Structure Plan 把 `editor-preferences-table.tsx` 与 `editor-preferences-table.module.css` 列为 New Files，5.1 的「design 端到端对齐核对」会以缺件处理。
   - 影响：维护者按 §7 找不到表格模块；契约文档对该特性的模块面不完整。

2. **Important（承接、非本票范围）— `tests/locale-meta.spec.ts` 两条期望字面量仍锁旧描述**（`tests/locale-meta.spec.ts:13-22`）
   - 实测 RC=1，「中文/英文标题与描述与设计值逐字一致」两例失败，其余 4 例通过；字面量内容是**旧** description，不是 design 规定的文本（`design.md:174` 只要求「更新插件描述」，未给字面量），故 4.3 同步测试是正当承接，不存在「文档偏离设计」。
   - 后果：本任务提交后包级测试为红。按本仓中间任务惯例用 `--no-verify` 提交时须在提交说明写明原因与承接任务（4.3），不得以「文档任务不跑测试」为由省略说明。

3. **FYI — 文档已断言尚未落地的实现**（契约 `:125`「`FIELDS` 为三个布尔」、`:128` 设置卡渲染表格、`:100-101` 贡献 OR 挂载门与 `settingsSource`）
   - 实测 `settings/fields.ts:13-28` 的 `FIELDS` 仍是两项布尔（无 `showCopyDirectory`），`settings-card.tsx` 未引用任何表格组件，`client/index.ts` 无 `showCopyDirectory` / `settingsSource` 接入点——分别由 3.3、3.1/3.3、4.1 承接。
   - 不因此驳回：需求 6.6 的触发是「当本特性完成时」，文档描述已批准设计的最终形态属合规；但 3.1/3.3/4.1 落地后这些句子必须为真，否则 5.1 应判文档与实现矛盾。

4. **Suggestion — 回执对格式门禁的描述略宽**：`oxfmt --check` 对本次 7 个文件实际只匹配 3 个（3 个 JSON），Markdown 未被该命令覆盖（输出「Finished in 0ms on 3 files」）。文档格式另有 `check:docs` 的 12 项把关，结论不变，但回执「oxfmt 7 文件 RC=0」会让读者以为 Markdown 也被格式门禁覆盖。

5. **FYI — 已核销项**：需求 6.6 的负向子句（删除「旧平铺形态」与「复制目录绑定打开入口」的描述）已满足；4 个文档的中英/双语文档结构门禁通过；doc 中未出现旧「打开方式 / Open with」父项名。

## 复核（第 2 轮）

- 整改核对：`docs/projects/internal-contracts/open-in-editor.md:128` 已点名 `editor-preferences-table.tsx` 与同目录 `editor-preferences-table.module.css`；`:146-147` 的 `src/client/components/settings/` 清单已补入两个模块；`:153` 测试目录已补 `editor-preferences-table`。三处与 `design.md:154-155`（New Files）及同文档 §6 的表格行为描述自洽，上一轮发现 1 关闭。
- 门禁复跑（自跑，非引用回执）：`pnpm check:docs` RC=0（12 项）、`pnpm check:repo` RC=0（6 项）、`pnpm exec oxfmt --check` 相关文件 RC=0。
- 变更面复核：`git diff --numstat` 相对上一轮仅内部契约 +1/-0（其余 6 文件行数不变），无新增文件、无越界、无占位标记与新密钥；回执 `task-back/impl-4.2.md` 第 12、32 行已记录本次补齐。
- 遗留不变：`tests/locale-meta.spec.ts` 两条期望字面量仍为旧 description（属测试面，4.3 承接）；文档中 3.1/3.3/4.1 尚未落地的行文仍属「特性完成时」口径，落地后须复查为真（5.1）。

## 裁决

- VERDICT: APPROVED（TASK 4.2，第 2 轮）
- MECHANICAL_RESULTS：Tests PASS（本票范围内：`check:docs` RC=0 / `check:repo` RC=0 / `oxfmt` RC=0）｜`locale-meta.spec.ts` RC=1（4/6，旧字面量由 4.3 承接，非本票边界）｜TBD grep CLEAN｜Secrets grep CLEAN｜Static checks PASS｜Boundary WITHIN（7 文件全在 README / limits / internal contract / locale meta 内）｜Boundary audit CLEAN｜RED phase N/A（文档任务）
- REMEDIATION：无（上一轮 REMEDIATION 已执行并复核通过）。
- SUMMARY：内部契约已补齐核心表格模块与测试项，文档集与 locale 元数据在边界内、门禁全绿、旧形态清除干净，可接受。
