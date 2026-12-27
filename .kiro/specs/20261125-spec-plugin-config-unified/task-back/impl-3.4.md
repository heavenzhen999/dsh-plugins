# impl-3.4 · 配置聚合落差登记

结论：新建 `docs/todo/20261126-配置聚合待迁移.md`（83 行，7 节 39 条数据行），七处登记面各 ≥1 行，「19 屏承接」逐屏 19 行各命中一次；禁写词与需求号两项 grep 均 RC=1。既有文件零改动，未提交 git、未推远端。

## 登记面清单

| 处 | 落点 | 行数 | 被指认的现状证据 |
| --- | --- | --- | --- |
| ① 聚合注册点与自有子槽 | 该文件 `:9-16` | 3 | `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:147-206` 注册聚合 Tab，`:201` 把 `PLUGINS_SETTINGS_ITEM_SLOT` 声明为 list 子槽；`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:15` 常量值 `heaven.plugins.settings.item`（`packages/**` 共 47 行）；9 包注册点各 1 处 `registerPluginsSettingsCard(ctx` |
| ② 卡序常量表 | `:17-23` | 2 | `plugins-settings-seat.ts:62-73` 表内 9 条而 `:62` 注释写「10 张卡」；`grep -rln 'PLUGINS_SETTINGS_CARD_ORDER' packages/*/src` → 10 个目录（3 处本地常量派生 + 6 处直接取表） |
| ③ `plugins.bundle.config` 零使用 | `:24-30` | 2 | `grep -rn -e 'plugins\.bundle\.config' -e 'plugins\.row\.config' packages scripts --include=*.ts --include=*.tsx` → RC=1、0 行；`slot-names.ts:12` 的宿主槽名只有 `settings.plugin.item` |
| ④ 宿主字段组件覆盖徽章与复位隐藏分支 | `:31-38` | 3 | 宿主 `settings-form/fields.tsx:79-93` 以 `props.overridden` 为条件整块渲染 `.badges`（Tag + `.reset`），`:86` 的 `disabled` 绑 `props.disabled`；`fields.module.css:88-113`；`SettingsSecretField:125-149`（`:135-137` 常驻 Tag、无复位）；本仓 `SettingsValueField` / `SettingsSecretField` / 宿主字段样式零命中 |
| ⑤ 各包字段样式取值分散 | `:39-48` | 5 | cost-panel `.input:67-77`（`padding: 6px 10px`、`border-radius: 8px`、`font-size: 12px`）；open-design `.field:215-220` 与 `.textarea:238-249`（`border-radius: 6px`）；字号读数 11×6 / 15×1 在六档外、圆角 6×7 / 999×3 / 14×1 在六档外；共享壳 `.headerTitle:67` 为 15px；session-notification `.actionButton:86` 圆角 14px |
| ⑥ MCP 两包保存顺带置启用与测试读已保存 | `:49-58` | 5 | open-design `save` 在 `open-design-mcp-settings-card.tsx:201` 写 `enabled: true`；`card-api.ts:103-110` 的 `postTest` 无入参、`routes/test.ts:80-82` 排空 body 后探测；`:341-376` 把保存、测试、启用放进同一 `.row`；figma 在 `figma-mcp-settings-card.tsx:228` 拨动即写，空请求体在 `:202-203`、路由 `test.ts:41` 只调 `deps.probe()` |
| ⑦ UI 设计稿 19 屏承接 | `:59-83` | 19 | 逐屏一行，每行给 `ui-design.md` 行号、屏号、屏名、稿子节点，以及该屏当前的实现事实（配置页屏给卡注册行与卡组件行，运行期屏给槽注册行与组件行） |

## 19 屏承接

文件 `docs/todo/20261126-配置聚合待迁移.md` 的行号，屏名取自 `ui-design.md:14-36`。

- `:65` SC-01 figma-mcp · 配置页 — 承接 dsh-figma-mcp 迁移
- `:66` SC-02 open-design-mcp · 配置页 — 承接 dsh-open-design-mcp 迁移
- `:67` SC-03 session-notification · 配置页 — 承接 dsh-session-notification 迁移
- `:68` SC-04 ui-plus · 配置页 — 承接 dsh-ui-plus 迁移
- `:70` SC-06 open-in-editor · 配置页 — 承接 dsh-open-in-editor 迁移
- `:71` SC-07 cost-panel · 配置页 — 承接 dsh-cost-panel 迁移
- `:72` SC-08 prompt-hub · 配置页 — 承接 dsh-prompt-hub 迁移
- `:73` SC-09 git-worktree · 配置页 — 承接 dsh-git-worktree 迁移
- `:74` SC-10 ui-plus · 运行期界面 — 承接 dsh-ui-plus 迁移
- `:76` SC-12 open-in-editor · 运行期界面 — 承接 dsh-open-in-editor 迁移
- `:77` SC-13 cost-panel · 运行期界面 — 承接 dsh-cost-panel 迁移
- `:78` SC-14 cost-panel · 实例详情 — 承接 dsh-cost-panel 迁移
- `:79` SC-15 prompt-hub · 运行期界面 — 承接 dsh-prompt-hub 迁移
- `:80` SC-16 git-worktree · 运行期界面 — 承接 dsh-git-worktree 迁移
- `:81` SC-17 git-worktree · Worktree 管理 — 承接 dsh-git-worktree 迁移
- `:82` SC-18 git-worktree · 删除确认 — 承接 dsh-git-worktree 迁移
- `:83` SC-19 git-worktree · 删除全部结果 — 承接 dsh-git-worktree 迁移

## 自验原文

```
$ wc -l docs/todo/20261126-配置聚合待迁移.md
      83 docs/todo/20261126-配置聚合待迁移.md

--- 七处登记面行数（各节数据行，除表头与分隔行）---
## 1 聚合注册点与自有子槽            3
## 2 卡序常量表                           2
## 3 `plugins.bundle.config` 零使用         2
## 4 宿主字段组件的覆盖徽章与复位隐藏分支 3
## 5 各包字段样式的取值分散         5
## 6 MCP 两包的保存顺带置启用与测试读已保存值 5
## 7 UI 设计稿 19 屏的界面实现承接  19

$ grep -c "SC-" docs/todo/20261126-配置聚合待迁移.md
19
$ 逐屏命中（每个应为 1）
SC-01:1 SC-02:1 SC-03:1 SC-04:1 SC-05:1 SC-06:1 SC-07:1 SC-08:1 SC-09:1 SC-10:1 SC-11:1 SC-12:1 SC-13:1 SC-14:1 SC-15:1 SC-16:1 SC-17:1 SC-18:1 SC-19:1 
$ grep -nE "待补|未查" docs/todo/20261126-配置聚合待迁移.md; echo RC=$?
RC=1
$ grep -nE "需求 ?[0-9]" docs/todo/20261126-配置聚合待迁移.md; echo RC=$?
RC=1
```

表格结构核对：`grep -c '^| --- |'` → 7（七节各一张表）；逐行按 `|` 切分的单元格数均为 5（`awk` 检查零条异常行）。

## 偏差与遗留

1. **宿主包未安装在本 worktree**：`node_modules` 只有 6 个 dev 工具（`lightningcss` / `oxfmt` / `oxlint` / `tsdown` / `vite-tsconfig-paths` / `vitest`），没有 `@deepseek-ai/*`。第 ④ 处的宿主行号读的是 DSH checkout 的 `packages/client/ui-primitives/src/settings-form/`，并已核对安装产物同路径 `lib/settings-form/fields.module.css` 的 `.badges` (:88) / `.reset` (:94) / `.reset:disabled` (:111) 与之逐行一致；`fields.tsx` 引用的是源码路径，未给编译产物行号。
2. **条款条数口径**：`docs/standards/2-client-配置项形态.md` 现有一级条款 24 条（`R-2-CL-CFG-1` – `R-2-CL-CFG-24`），本文引用的条款全部落在这 24 条内。`tasks.md` 的 4.1 写「25 条逐条核对」，与该文件实际条数不符，属本票边界外的口径问题，未改任何文件。
3. **`R-2-CL-SURFACE-3` 在本次执行期间被改写**：开工读到的正文仍要求卡序取自 `PLUGINS_SETTINGS_CARD_ORDER`，收尾前该条已被同批的 3.3 改写成 `R-2-CL-SURFACE-3′`（卡序常量表随聚合注册点一并废除），本 worktree 的状态里能见到这处 `M`。第 ② 处据此改成「`R-2-CL-SURFACE-3′` 同向」，不再声称两处并存；我未改该标准文件，其改动来自 3.3。
4. **第 ④ 处的 `SettingsSecretField` 未下违规判定**：该分支的 Tag 文案是「已配置 / 未配置」，不在 `R-2-CL-CFG-6` 的禁用文案清单内，本文只登记其「常驻 Tag、无复位按钮」与 `R-2-CL-CFG-4` / `R-2-CL-CFG-15` 的不相容，是否另判留给承接方。

## 未做

- 未改任何既有文件（含 `docs/standards/**`、`.kiro/**`、`packages/**`）；本次只新增两个文件（落差登记与本草回执）。
- 未跑 `pnpm check:all` / `pnpm check:standards` / `pnpm check:repo`：本票只新增文档，票面未列门禁要求，且 worktree 未装 `@deepseek-ai/*` 宿主包，`check:repo` 一类的宿主扫描无法在本 worktree 反映真实读数。
- 未做 19 屏的任何界面实现（本 spec 边界外，由各插件迁移承接）。
- 未 `git add` / 未提交 / 未推远端。

model=deepseek-v4.1-flash
reasoning_effort=high（lead 经 cost_route_pick 路由，条目 opencode-go-2）
