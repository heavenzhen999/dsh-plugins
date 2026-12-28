---
VERDICT: APPROVED
TASK: 2.3
RC: 0
EVIDENCE: task-back/review-2.3.md
---

## 评审摘要

任务 2.3 的改动仅限 `packages/dsh-open-in-editor/cordis.patch.yml`：删除官方 `ui-open-in-app` 停用条目（`- id: ui-open-in-app` / `disabled: true`）与「接管会话头槽位 / 官方 host 半区保留」相关注释，保留且仅保留本包自身 `insert` 条目；文件尾新增的说明注释（只插本包行、不改其它插件启用状态）与 design.md `PatchManifest` 的 Integration 说明一致。独立解析确认顶层为单一 `insert` 操作、仅 1 条本包条目，全文无 `ui-open-in-app`/`disabled`；`R-PKG-CORDIS-PATCH-FILE` 门禁与单包测试（35 files / 645 tests）均 RC=0。本包 `src` 无对官方插件启用状态的读取/写入、无自动隐藏/停用逻辑，改动未越出 `PatchManifest` 边界。无阻塞发现；遗留项（补丁无持久回归测试、README 旧停用描述、旧 Seat 注释）分别属可选加固或后续任务 3.1/3.2/4.1 范围。

## 证据明细

- 改动面（`git status --porcelain` / `git diff`）：
  - 仅 `packages/dsh-open-in-editor/cordis.patch.yml` 修改（2 insertions / 6 deletions），无 staged 改动，无其它源文件/测试/文档变更；`task-back/impl-2.3.md` 为未跟踪交付产物，`.log` 按约定不跟踪。
  - diff 删除：`Retire the shipped browser split button and take over its header cell…` 4 行注释与 `- id: ui-open-in-app`、`disabled: true` 两行；新增末尾 2 行说明「This patch only inserts this package's own plugin row and does not change any other plugin's enabled state.」。
- 补丁文件独立解析（`yaml` 解析 `cordis.patch.yml`）：
  - 结果 `[{"insert":[{"id":"heavenzhen999-dsh-open-in-editor","name":"@heavenzhen999/dsh-open-in-editor"}]}]`，仅 1 个顶层 op、仅 `insert` 键、仅 1 条目且键为 `id`/`name`；正则断言无 `ui-open-in-app`、无 `disabled`（任一大小写）→ `PASS`，RC=0。格式与同仓其它包 `cordis.patch.yml`（`dsh-cost-panel`、`dsh-git-worktree` 等）一致。
  - 注释残留检查：changed file 内 `ui-open-in-app|Retire|disabled|take over|split button|host half|/open-in-app` 无命中（RC=1）。
- 机械门禁与测试：
  - `node scripts/check/r-pkg/index.mjs R-PKG-CORDIS-PATCH-FILE` → RC=0，`check:pkg通过（扫描 1 项）`。
  - `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → RC=0（35 files passed / 645 tests passed）。
  - `TBD|TODO|FIXME|HACK|XXX` 于改动文件无命中；密钥模式无命中。
- 运行时不触碰官方插件状态（`packages/dsh-open-in-editor/src` 全量 grep）：
  - `ui-open-in-app` → 无命中（RC=1）；`ui-open-in-app|pluginEnabled|pluginDisabled|setPluginEnabled|disablePlugin|enablePlugin|autoHide|autoDisable|cordis.patch` → 仅 3 处注释（`src/host/index.ts:21`、`src/shared/config.ts:8`、`src/shared/editor-catalog.ts:50`），无探测/写入调用。
  - `dsh-open-in-app` 仅出现在 `src/shared/editor-catalog.ts:50` 的名册顺序注释（事实性说明，非状态依赖）。
  - `src/host/index.ts:30-32` 的 `menuInjectionEnabled` 只读本包 `showMenuItems`/`showWorkspaceMenu` 配置，不涉及官方插件启用状态；`src/client` 内 `disabled` 均为本包 UI 控件/业务属性（设置卡 `editable`、菜单项 `currentApp`），非插件状态写入。
- 包内其它补丁副本：`packages/dsh-open-in-editor` 下仅 `cordis.patch.yml` 一个 `.yml/.yaml`（排除 node_modules），无第二处官方停用条目。
- RED 证据：`task-back/impl-2.3.log` 记录改前同一解析断言 RC=1，输出 `FAIL: contains ui-open-in-app; contains disabled: true; expected exactly one insert operation (got 2 ops)`，与任务验收（安装补丁不含官方停用条目）直接对应；改后同命令 PASS RC=0，GREEN 段与实测一致。
- 边界与设计一致性：
  - `_Boundary: PatchManifest`：改动仅落在 `cordis.patch.yml`，在 design.md:598-626 的 PatchManifest 责任与文件映射内；未改代码、测试、README 或版本号，无越界。
  - 需求 3.1/3.2/3.3/3.4：patch 不再写官方停用配置（3.1）；官方插件恢复可启用（3.2）；共存由独立贡献 id/order 承担，本任务不引入状态耦合（3.3）；本包不依赖官方状态（3.4）。运行时探测的静态确认由上述 grep 支撑。
- 发现（均非阻塞）：
  1. Suggestion：仓库当前没有持久化的回归测试守护「patch 不含官方停用块」；`R-PKG-CORDIS-PATCH-FILE` 只校验 `insert` 结构与本包名，无法阻止未来重新加入其它插件的 `disabled: true`。实现报告已说明这一点，任务 3.2/4.3 将覆盖共存与运行时验证；可考虑在 3.2 或后续静态检查中补一条断言。
  2. FYI：`packages/dsh-open-in-editor/README.md:27` 与 `README.en.md:31` 仍保留「官方 open-in-app 的停用行……在重启后生效」的旧说明，属任务 4.1（DocsSet）范围，不阻塞本任务。
  3. FYI：`src/client/components/menu/register.ts:13` 注释仍提到「官方 open-in-app 同槽位」、旧 `open-in-app-menu-seat.tsx` 仍在，均为旧会话头入口遗留引用（非插件状态依赖），由任务 3.1 退役旧入口时承接。
