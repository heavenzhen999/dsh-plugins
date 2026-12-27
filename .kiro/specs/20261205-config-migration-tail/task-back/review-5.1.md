---
STATUS: APPROVED
TASK: 5.1
REVIEWER: lead
---

# 评审：5.1 删除聚合层源码与导出面

## 结论

APPROVED。删除面完整、迁移面等价、消费方 src 未被弄坏；三条口径裁决（D1 / D2 / D4）已就地落进 `tasks.md`，无阻塞项。

## 独立取证（不采信回执自述）

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 改动面 | `git status --porcelain` + `git diff --stat -- packages/dsh-plugin-shared` | 5 删 6 改，11 文件 `+45 / −963`；新增 `contracts/config-scope.ts` 未跟踪 |
| shared src-only typecheck | 自建 `/tmp/tsc-shared-src.json`（extends 包内 `tsconfig.json`，`include` 为绝对 `src/**` glob）→ `tsc -p … --noEmit` | **RC=0**；`--listFiles` 计 24 个 `src` 文件、`tests` 0 个 |
| 迁移冒烟 | cost-panel / open-design-mcp `tsc -p tsconfig.build.json --noEmit` | 两包 **RC=0** |
| 桶面 | `grep` 8 组禁词 on `src/client/index.ts` | 0 行；`registerBundleConfigPage`(:54) / `ConfigCardProps`(:58) / `PluginConfigPage`(:69) / `ConfigPageKey`(:75) / `SettingsFieldRow`(:20) 存活，行号与回执一致 |
| 共享测试 | `pnpm -C packages/dsh-plugin-shared test` | **RC=1**，`6 failed | 17 passed (23)`、`Tests 3 failed | 235 passed (238)`，与回执逐条吻合 |
| 类导出消费面 | `grep -rn 'classes\.\(shell\|tab\)' packages/*/src packages/*/tests` | 仅 `tests/client/components/plugins-settings-tab.spec.tsx:194`（该文件 5.2 删） |
| 迁移等价 | `diff` 抽块 + 逐行阅读 `config-scope.ts` / `setting-row.tsx` diff | 四类型成员与注释逐字一致；`FieldStatus = SettingRowStatus`（无第二份字面量）；`rowStatusTextOf` 键改取 `SHELL_KEY` |

## 裁决

**D1 · 5.1「`packages/**/src` 零引用」与 5.3 边界冲突（就地收窄）**

我逐包实测禁词：shared 0、git-worktree 0、open-design-mcp 0、cost-panel 0、prompt-hub 0；残留 4 行全是注释：
`figma-mcp/src/shared/config.ts:45`、`session-notification/src/client/index.ts:10`、`session-notification/src/client/i18n/index.ts:121`、`ui-plus/src/client/components/badge/badge.module.css:16`。
前三行已在 5.3 的显式文件面内；第四行不在任何票面。故 5.1 的可观察完成就地收窄为「`packages/dsh-plugin-shared/src` 零引用 + 桶不导出」，ui-plus 注释归 9.3（已补条款）。字面宽于边界的判据不得保留，否则 11.2 会拿它反判 5.1。

**D2 · JSDoc 悬空引用（接受执行选择，交 5.2 收尾）**

「逐字含注释搬移」是保消费方零改动的正确做法，但搬完的四类型 JSDoc 仍引 `normalizeTarget` / `pathKey` / `statusOf` / `PathWriterFace`，`rowStatusTextOf` 仍写「壳 chrome」——源码里已无这些符号。按「不留悬空引用」的口径，由 5.2 就地改写（已补条款），不回退 5.1。

**D3 · 正则口径（接受）**

`PLUGINS_SETTINGS_TAB_` 前缀确实不覆盖 `SETTINGS_PLUGINS_TAB_SLOT`，但正文「聚合 Tab 槽常量」已授权删除，删对了；`SETTINGS_PLUGIN_ITEM_SLOT` 保留正确（官方槽名，上游 9 条之一）。

**D4 · `tsconfig.build.json` 不存在（接受等价取证）**

该包 private、无 `build` 脚本，票面命令源自发布包模板。等价取证（24 个 src 文件、0 诊断）有效；不为此新建构建配置。

## 遗留（非本票作业面）

- 共享包 4 个旧 spec 待删、样式守卫三份改一份、`slot-names.spec` 快照 `12 → 11`（去重后实数）→ 5.2。
- 五包 6 个 tests 文件 + 3 处 src 注释、末两包 tests（ui-plus 24 行 / prompt-hub 16 行）→ 5.3 / 6.1 / 6.2。
- 共享包 `test` 此刻必红属中间态，由 5.2 收口。
