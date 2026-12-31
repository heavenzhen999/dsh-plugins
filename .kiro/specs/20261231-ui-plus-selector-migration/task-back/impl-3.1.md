---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.md
---

## 变更摘要

- 只改 `docs/limits/ui-plus.md`（`40 insertions(+), 17 deletions(-)`）与本回执，未动 CSS、测试、`docs/projects/internal-contracts/ui-plus.md`、`tasks.md`，未提交。
- 「依赖的非公开契约」节按一项一条重写为 11 条，分「样式定位」「配置与表单面」两组；原「四个局部类名」合并条拆为脚部槽锚点 / New Session / logo 行三条，原「类名撞车」条不再作为现行依赖登记。
- 票面六项各成一条且都标注了定位依据：脚部槽锚点 `data-slot="sidebar.footer.action"`（选择器逐字抄自样式表）、New Session `newSession`（显式「未迁移」）、logo 行 `logoRow`（显式「未迁移」）、折叠态类名 `collapsed`、标签限定（`div` / `button`）、折叠态基线（36px / 12px）。
- 每条三要素齐备：依赖的非公开契约 / 失效后果（静默失效、页面回到上游值、无任何报错或提示）/ 人工识别方式（DevTools 具体观察点：选中哪个元素、看哪个属性或类名）。既有「首选 `:not()`」「配置槽」「表单组件面」「共享字段行」「client 注入边」保留原意，仅补上原先缺失的人工识别方式；原合并条「宿主整包配置槽与表单面」（槽 / 表单组件面 / 字段行样式三项独立契约）按原文事实拆为三条。
- intro 段就地改为同时涵盖两类非公开面（核心 CSS 模块的局部类名 + 宿主槽标记）；同句中的过时说法「`<style>` 标签仍在」改为「`.armed` 激活类名仍在」（现行为静态 CSS Module，无运行期 style 标签，见 `docs/projects/internal-contracts/ui-plus.md` §1 与 `styles.spec.ts` 的 `querySelectorAll('style').length === 0` 断言）。
- 「已知功能缺口」节把「取值硬编码在 `src/client/behaviors/styles.ts`」就地改为 `src/client/behaviors/ui-plus.module.css`，旧文件名全文已不存在。
- 「共存与冲突结论」删去把 `footerActions` 当作本包现行依赖的写法（其余插件不改写项只剩 `logoRow` / `newSession`；occupant 表述改挂 `sidebar.footer.action` 槽），并补一句「本包不再依赖 `footArea` / `footerActions`」作为旧类名的唯一出现语境；未新增宿主落位类子句（既有「卡序与落位由宿主决定」原样保留）。

## 证据明细

| 项 | 值 |
| --- | --- |
| 改动文件 | `docs/limits/ui-plus.md`（工作区仅此一个文件变更）、`.kiro/specs/20261231-ui-plus-selector-migration/task-back/impl-3.1.md` |
| 登记面条目数 | `^  - 失效后果：` = 11、`^  - 人工识别方式：` = 11，与 11 条依赖条目一一对应（样式定位 7 + 配置与表单面 4） |
| 合并写法核查 | 全文无「四个局部类名」式合并；`footArea` / `footerActions` 全文计数 = 1，唯一出现行是「本包不再依赖 `footArea` / `footerActions` 两个局部类名」（已替换语境） |
| 未迁移标注 | `未迁移` 计数 = 2：New Session 条、logo 行条 |
| 旧文件名核查 | `styles.ts` 计数 = 0；`ui-plus.module.css` 计数 = 1（已知功能缺口节） |
| 落位子句核查 | `落位` 全文 1 处，为既有「卡序与落位由宿主决定」；`git diff -U0 ... \| grep 落位` 无命中（不在变更行内），未新增 |
| 文档门禁 | `pnpm check:docs` → `DOCS_RC=0`，回显 `check:docs通过（扫描 12 项）`（含 `R-DOCS-TEXT-CURRENT-DOCS` 的变更史/计划期坐标判定） |
| 格式门禁 | `pnpm fmt:check` → `FMTALL_RC=0`，`All matched files use the correct format.`（1111 文件）；另注：单文件 `pnpm exec oxfmt --check docs/limits/ui-plus.md` 退出 2，回显 `Expected at least one target file`——`.oxfmtrc.json` 的 `ignorePatterns` 含 `docs/**`，Markdown 不属 oxfmt 目标集，故该命令不构成本文件的格式门禁，实际判据是 `check:docs` 与 `fmt:check` |
| 绝对路径核查 | `/Users/` 计数 = 0 |
| 日志 | `/tmp/i31-docs.log`、`/tmp/i31-docs2.log`、`/tmp/i31-fmt.log`、`/tmp/i31-fmtall.log`（系统临时目录，不入仓） |
| 测试 | 未跑包级测试：本任务零代码改动，`tasks.md` 把包级回归归 4.1，dev 依赖安装归 1.1 |

逐条三要素自检（节内顺序）：

| # | 依赖的非公开契约 | 失效后果含静默/上游值/无提示 | 人工识别方式 |
| --- | --- | --- | --- |
| 1 | 脚部槽锚点 `data-slot="sidebar.footer.action"` | 是（匹配为空 → 静默失效，回到上游横向排布） | Elements 直系子元素 + Computed `flex-direction` |
| 2 | New Session 局部类名 `newSession`（未迁移） | 是 | class 后缀 + Computed `height` / `margin` |
| 3 | logo 行局部类名 `logoRow`（未迁移） | 是 | class 后缀 + Computed `height` / `margin-bottom` |
| 4 | 折叠态类名 `collapsed` | 是（排除段失配 → rail 不再保持上游值） | 折叠后查 rail 元素类名与是否被本包声明命中 |
| 5 | 标签限定 `div` / `button` | 是 | 两处元素 tagName |
| 6 | 折叠态基线 36px / 12px | 是（数值回退，无提示） | 折叠 rail 实测与登记数字比对 |
| 7 | 首选 `:not()` 选择器失效 | 是（不切次选则静默失效） | 控制台 `querySelectorAll` 空集或 `SyntaxError` |
| 8 | 宿主整包配置槽 `plugins.bundle.config` | 是（设置卡静默不出现） | 包详情页看卡是否出现 |
| 9 | 表单组件面 `SettingsForm*` | 是（映射失效，tsc 未必报错） | 改值看保存行与落库 |
| 10 | 共享字段行 `SettingsFieldRow` / `setting-row.module.css` | 是（视觉分叉，无报错） | 并列比对字段行行高/间距/字号 |
| 11 | client 侧包名依赖边 `dsh.client.inject` | 是（不报错不降级、无门能发现） | `package.json` 两处集合 + 两条 `import type` |

## 边界与偏差

- 文件面：仅 `docs/limits/ui-plus.md` + 本回执；未改 `docs/projects/internal-contracts/ui-plus.md`（其 §1 仍列旧脚部选择器，由 3.2 承接），未改 `tasks.md`，未 commit。
- 两处主动改写超出票面字面、需评审确认：
  1. intro 的「`<style>` 标签仍在」→「`.armed` 激活类名仍在」：该说法与现行静态 CSS Module 实现矛盾，属任务标题所指「同文件过时表述」；若不改，同一段落里断言的现象与实现相反。
  2. 原「宿主整包配置槽与表单面」一条含三项独立契约，按票面「不得把多项压成一条概括」拆为三条，内容逐句取自原文，未加新事实。
- 折叠态类名一条的失效后果按事实写作「几何不再回到上游值」（该条失效方向是排除段失配、本包反而覆盖 rail），未套用其余条目的「回到上游值」措辞。
- 旧脚部类名保留唯一一处「不再依赖」出现行：既满足「旧类名只出现在已替换语境」的检索判据，也保留原「同名按钮排撞车面」的结论信息；若评审要求零出现，可直接删该行而不影响其他条目。
