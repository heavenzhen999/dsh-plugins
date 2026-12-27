STATUS: READY_FOR_REVIEW
TASK: 8.2 文档形态收口
RC: 0（`node scripts/check-repo.mjs` 退出码 0，`R-2-CM-SHARE-4` 零命中；`oxfmt --check packages scripts` RC=0）
EVIDENCE: /tmp/t82-baseline.log（改前：RC=1，全仓红项仅 `R-2-CM-SHARE-4` ×6）、/tmp/t82-check4.log（评审补漏后重跑：RC=0）、/tmp/t82-fmt7.log（fmt RC=0）

## 变更摘要

- `packages/dsh-plugin-shared/README.md`：使用方清单 5 行改事实（`SettingsFieldRow` / `booleanOnlyFieldRowLabels` / `registerBundleConfigPage` 各加 `dsh-figma-mcp`；`registerRowConfigPage` / `PLUGINS_ROW_CONFIG_SLOT` 改「无 / —」）+ 新增 `ActionRow` 一行（cost-panel / figma / open-design）；3 处已删组件页的消费路径换成 `figma-mcp-settings-card.tsx`；`功能` 表两行改口径并补 `ActionRow`；两处「当前两份」→ 三份（加 `action-row.module.css`）；`消费方式` 末段改整包槽口径。
- `packages/dsh-figma-mcp/README.md`：`配置入口的位置`、`一级页配置卡` 节与整节 `配置` 按整包槽 + `enabled` 一项重写；「测试连接」→「测试」、「组件页」→ 一级页配置卡。版本 blockquote 未动。
- `packages/dsh-open-design-mcp/README.md`：设置卡三段改为「原文编辑区 + 同步动作行 + 端点摘要 + 启用字段 / 测试动作行与结果行 / 状态」，删「清除配置」；两处「清除即注销」改「原文清空即注销」。
- `docs/limits/figma-mcp.md`：行配置槽整行改整包槽并写明「`Config` schema 只有 `enabled` 一项」；5 处「组件页 / 测试连接」同步现形态；共存节改「同槽不同 key」。
- `docs/limits/open-design-mcp.md`：折叠态/展开态 → 三段卡；状态「只有一处」补上端点摘要与两枚动作；状态行 → 状态段。
- 根 `README.md`：配置页契约节由两槽改单槽（8 包同一槽），删两枚行槽 bullet；插件表 figma 描述同步。
- `docs/todo/20261126-配置聚合待迁移.md`：三处 figma 现状句改整包槽（票面写「两处」，同一事实在 `:24` / `:83` / `:98` 各出现一次，全部就地改，不留新旧并存）。
- 评审补漏（1）：根 `README.md` 的「视觉真源一组件一份」补上 `settings/action-row.module.css` 由 `ActionRow` 承载，与 shared README 的「三份」口径一致。
- 评审补漏（2）：`docs/todo/20261206-补漏清单.md` 的 `:76`（结论）与 `:532`（Q1 结论）由「已落 row 槽 / 组件页」就地改为整包配置槽一级页卡（含 `enabled` 一项），不另起「现已改为…」段。
- 未改：`tasks.md`、任何代码与测试；其余五包 README 逐包结论见下。全文无 `TBD` / `TODO` / `FIXME`，无本批票号。

## 证据明细

| 可观察完成 | 取证 |
| --- | --- |
| `R-2-CM-SHARE-4` 零命中且退出码 0 | `node scripts/check-repo.mjs > /tmp/t82-check4.log`（评审补漏后重跑）→ `RC=0`；`grep -c R-2-CM-SHARE-4` = 0；尾行「check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））」。补漏前同一命令见 `/tmp/t82-check2.log`，同为 RC=0 |
| 改前基线（本票是「把门禁变绿」的那张） | 同一命令改前 `/tmp/t82-baseline.log` → `RC=1`，6 行全部是 shared README 的 SHARE-4，无其它红项 |
| 三类被禁陈述零命中 | 检索面 = 面向使用者的文档面：根 `README.md` + 8 个 `packages/*/README.md` + `docs/limits/**`。三条命令（`plugins\.row\.config\|行槽\|单行配置`、`组件页\|组件详情页\|二级组件\|组件行`、`无字段\|空 Config\|空 schema\|没有字段`）在该面全部零命中；第 3 条的唯一命中是 `docs/limits/plugin-shared.md:25` 的「宿主没有字段组件」（说宿主无该组件，非本包 schema 为空），非违规 |
| 格式 | `pnpm exec oxfmt --check packages scripts` → `RC=0`（723 文件）；改动 2 份含表格的 README 后由 oxfmt 归位对齐 |
| 变更面 | `git status --porcelain` = 7 文件（根 README、`docs/limits/figma-mcp.md`、`docs/limits/open-design-mcp.md`、`docs/todo/20261126-配置聚合待迁移.md`、figma / open-design / shared 三份 README），无 code / test 改动 |

### 其余六包逐包结论

- `dsh-cost-panel`：**无需改**。README 的设置卡节已按「宿主按包配置槽 `plugins.bundle.config`、槽 key 逐字取包名、包内不写 order」描述（`:77-80`）；三类陈述零命中；票 7 改的按钮词（`settingsRefreshNow` → 「刷新」、新增「额度刷新」）未出现在 README（它描述的「刷新余额」是运行期额度条按钮，值未变）；分组边框撤除不属 README 描述面。
- `dsh-git-worktree`：**无需改**。`:191` 已写整包槽、槽 key = 包名、命名空间 = profile 条目 id；三类陈述零命中；布尔行形态变化来自 shared，README 只写「每项右侧常驻「恢复默认」文字按钮」，改后仍成立。
- `dsh-open-in-editor`：**无需改**。`:135` 配置页形态已是整包槽口径；`:61` 的三行字段描述（标签在控件上方、行内是控件、右侧常驻复位）在布尔行改堆叠形态后仍成立；三类陈述零命中。
- `dsh-prompt-hub`：**无需改**。`:42` 已写 `plugins.bundle.config` + 槽 key = 包名；三类陈述零命中；本包经 `createBooleanOnlySettingsCard` 间接消费共享组件，README 未写该行几何。
- `dsh-session-notification`：**无需改**。`:6` 与 `:141` 已是整包槽口径、命名空间与槽 key 分别写明；三类陈述零命中；布尔行形态变化来自 shared，README 未写行内布局。
- `dsh-ui-plus`：**无需改**。`:5` 已写整包槽、槽 key = 包名、取数用命名空间、渲染在描述与行列表之间；三类陈述零命中；卡体两行（显示方式 + 总开关）与现形态一致。

### 说明两点

- `docs/todo/20261126-配置聚合待迁移.md` 的台账原文（`:18`、`:37`、`:43`、`:44`）仍以条款引文与 11-26 / 12-08 的读数形式出现 `plugins.row.config` 与「行槽」字样，属带日期的历史记录（本文件自述「修复后回填并追加结论，不删条目」），不在本票的现状文档面内，未改。
- 同文件 `:98`（SC-01）的稿锚点仍引 20261125 稿面的「组件详情页」节名并保持「未复核」结论，只把实现事实改成整包槽一级页卡；复核结论与结账计数（5 项未复核）不动。
- `docs/todo/20261206-补漏清单.md` 的 `:70-74`（现状 / 应然 / 判据 / 依赖，12-06 读数）与 `:534`（2026-12-08 作者修订括注，仍写 `Config` 保留为「空面」）属带日期的决策记录，不在评审点名的两处内，按「其余不动」未改；若要求同口径，`:534` 那句需一并改成「`enabled` 一项」。
