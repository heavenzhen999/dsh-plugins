---
STATUS: DONE
TASK: 13.1
RC: 0
EVIDENCE: task-back/validate-full.md
---

## 评审摘要

- 第 2 轮复评：上轮唯一阻断点（design.md 矛盾断言 + 行号错位）已按要求就地整改，独立复核通过。
- 行号：把 `validate-full.md` 里**全部** `design.md:N` 引用（11 个单点 + 3 个区间）逐条对到 `design.md` 现状（775 行），零错位；12 个组件节号（388/434/466/482/498/535/554/575/607/628/643/658）逐个命中对应 `#### <组件名>`。
- 已闭环记录：如实保留初版时点（18:10:19）、彼时行号（`60-68` / `774`）与控制器补齐时点（18:10:52）及补入内容，原状未删；顶部另有修订记录块声明改写范围与「未重跑」。
- 新补测试位：1.4 `icons.spec.ts:111/140/222` 与 `icon.spec.tsx:97`、2.2 `open-in-app-menu.spec.tsx:482/679`、2.3 `:516/:540`，行号逐条命中用例名且语义对得上需求。
- 旧锚点无残留：`719-728` / `770-774` / `design.md:772` / 「需由控制器补 design.md」全零命中。
- 结论自洽：`MANUAL_VERIFY_REQUIRED` 维持，两个原因（冒烟 `ENOENT` 缺件、`design.md:771-775` 人工核验）+ 3.6 跨会话未闭环均有点名承接；已闭环项移出阻断；「未满足需求 ID = 无」成立。
- 边界：`packages/` `scripts/` `docs/` 零改动；代码自 18:08:24 未变，两份日志仍新鲜，未重跑成立。

## 证据明细

### 1. 行号核对（自核，不采信自报）

| 引用 | design.md 现状 | 判定 |
| --- | --- | --- |
| `:60` / `:60-68` | `### Revalidation Triggers` 标题 → 新增条目收在 `:68` | 对上 |
| `:68` | 「图标提取的平台覆盖变化（日后补 Windows / Linux 实装）→ limits 的已知功能缺口与 client 兜底口径需同步改写」 | 对上 |
| `:78` | Overrides 行，新口径「名册 35 项图标在运行时从已装应用的 `.icns` 读出，取不到回落随包线稿」 | 对上 |
| `:81` | Overrides 行，新口径「不打包品牌图标，改为运行时读已装应用的图标」 | 对上 |
| `:164` | `### Directory Structure` | 对上 |
| `:185` | `├── commands/ # 整目录删…` | 对上 |
| `:215` | `shared/config.ts — 键集收敛为 showMenuItems / showWorkspaceMenu / showWorkspaceEditorRows` | 对上 |
| `:720-729` | `:720` 表头「场景 / 码 / 表现」，`:729` 图标不可得 → 404 无信封 | 对上 |
| `:771-775` | `:771` `### 未覆盖与人工核验`，`:773` 真机点击、`:774` 真图标、`:775` Windows/Linux 不许实现 | 对上 |

组件节号（12 个）逐个实测：388 EditorCatalog / 434 EditorRuntime / 466 EditorsRoute / 482 OpenEditorRoute / 498 IconStore / 535 IconRoute / 554 AppRoster / 575 EditorIcon / 607 EditorsApi / 628 OpenInAppMenu / 643 WorkspaceMenuRows+Mount / 658 SettingsCard，**全部命中**。

### 2. 已闭环记录如实性

- 保留原状：文中写明「初版报告落盘于 18:10:19，彼时 `design.md:60-68` 的 Revalidation Triggers 缺…，与彼时 `design.md:774` 自相矛盾」，未删除或改写历史描述；时点引用属追溯刻度。
- 闭环去向明确：控制器于 18:10:52 补入 `design.md:68` 并改 Overrides `:78` / `:81`，与 `git diff` 实测一致（4 插 3 删，两次 hunk 均在 60 行区，净增 1 行 → 774→775 行）。
- 阻断项移出：`## 未满足项` 节把该项单列为「已闭环（不再计入）」，「未满足需求 ID」仍为「无」，无新旧并存。

### 3. 新补测试位核对

| 需求 | 引用 | 实测用例名 | 判定 |
| --- | --- | --- | --- |
| 1.4 | `icons.spec.ts:111` | 「声明存在时读 cfBundleIconFile、补 .icns 后缀并转 128px PNG」 | 真 |
| 1.4 | `icons.spec.ts:140` | 「声明缺失时扫资源目录，取排序后第一个 .icns」 | 真 |
| 1.4 | `icons.spec.ts:222` | 「Finder.app 经真实 plutil + sips 得到 128×128 PNG 字节」 | 真 |
| 1.4 | `icon.spec.tsx:97` | 「名册每项先渲染 img，地址是本包图标路由 `<prefix><id>`」 | 真 |
| 2.2 | `open-in-app-menu.spec.tsx:482` | 「点击任一编辑器行 → POST 本包打开路由，不经任何第二通道」 | 真 |
| 2.2 | `open-in-app-menu.spec.tsx:679` | 「主按钮默认编辑器就是 qoder 时同样走本包打开路由」 | 真 |
| 2.3 | `open-in-app-menu.spec.tsx:516` | 「打开失败（502）→ 不关菜单、不写记忆、行内当前语言提示」 | 真 |
| 2.3 | `open-in-app-menu.spec.tsx:540` | 「未提供 onError → 失败仅体现在组件内错误态」 | 真 |

### 4. 结论与缺件项自洽性

- 结论 `MANUAL_VERIFY_REQUIRED`；不判 `GO` 的两个原因：① `pnpm smoke` ENOENT（RC=1，`/tmp/verify-13.1-smoke.log` 191 B 在）未进入启动阶段；② `design.md:771-775` 人工核验。
- 承接交叉核对：1.4 / 1.5 真图标外观（人工项 1）、2.1 / 2.2 真机点击（人工项 2）、3.6 跨会话持久化（人工项 3），三条均有测试位以外的明确承接 → 无悬空需求 ID。
- 已闭环的 design 矛盾不再计入阻断，与「未满足 = 无」不冲突。

### 5. 边界与新鲜度

- `git status --porcelain -uall`：`M design.md`（控制器）、`M task-back/validate-full.md`、`?? task-back/impl-13.1.md`、`?? task-back/review-13.1.md`（评审回执）；`packages/` `scripts/` `docs/` 改动数 0 → **WITHIN**。
- 代码最后改动 `953fd207` 18:08:24；`/tmp/verify-13.1-test.log`（27 文件 / 488 用例）与 `/tmp/verify-13.1-gate.log`（9 段 `ok`，`not ok` 计 0）分别为 18:08 / 18:09 → 仍晚于代码，整改未触碰代码，**不重跑成立**。
- 占位标记与密钥：本票产物零命中。
