# 4.2 提交范围与边界核对

- `RC=0`；越界清单：无（零越界、零缺项）。
- 基线：`git merge-base master HEAD`；复核时刻 2026-11-27，HEAD `docs(kiro): 20261125 4.1 元断言与条款自检落盘` 之后。

## 一、三条命令的实测输出

| # | 命令 | 期望 | 实测 | 结论 |
| --- | --- | --- | --- | --- |
| ① | `git diff --name-only $(git merge-base master HEAD)..HEAD`（排除本 spec 目录） | 只出现白名单内的具名路径 | 14 行，逐名比对差异 0 | 相符 |
| ② | `git diff --name-only $(git merge-base master HEAD)..HEAD -- packages scripts` | 输出为空 | 0 行 | 相符 |
| ③ | `grep -cE '\.kiro/\|需求 ?[0-9]' docs/standards/2-client-配置项形态.md` | 为 0 | 0 | 相符 |

① 的逐名比对用 `comm`，两侧均以 `LC_ALL=C` 排序：14 行对 14 行，`comm -3` 输出 0 行。这一条踩过一次坑——默认 locale 下 `sort` / `comm` 对中文路径的排序不一致，`comm` 会把两侧错位成「无差异」，必须显式 `LC_ALL=C` 才可信。

## 二、14 个具名路径与三档归属

条款族与索引 5 份：

- `docs/standards/2-client-配置项形态.md`
- `docs/standards/2-client-设置卡与面板形态.md`
- `docs/standards/README.md`
- `docs/门禁规范.md`
- `docs/todo/20261126-配置聚合待迁移.md`

全族计数清理追加 7 份（2026-11-27 复核判定，派生自 K3，非越界）：

- `docs/standards/1-client-locales与样式.md`
- `docs/standards/1-client-组件形态.md`
- `docs/standards/1-common-命名与目录.md`
- `docs/standards/2-client-Figma设计稿.md`
- `docs/standards/2-common-包间依赖矩阵.md`
- `docs/standards/2-common-插件包骨架.md`
- `docs/standards/2-common-跨包共享与复制.md`

UI 设计门改造 2 份（本 spec 开工前既有提交 `30cfc8b3`）：

- `.kiro/settings/rules/ui-design-gate.md`
- `.kiro/settings/templates/specs/ui-design.md`

## 三、附注

- 任务书 4.2 原文的白名单是「5 个文档路径」，与实况不符：全族计数清理改了 7 份标准，UI 门改了 2 份 `.kiro/settings`。已按实况把白名单改为三档 14 个具名路径，并在任务书内注明两档的来历（用户 2026-11-27 拍板按此口径）。
- 任务书与白名单初稿把 `1-client-locales与样式.md` 误写成 `…与样例.md`，已按仓内实际文件名改正。
