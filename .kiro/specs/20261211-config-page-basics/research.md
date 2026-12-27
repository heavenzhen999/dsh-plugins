# 调研记录：20261211-config-page-basics

## 调研范围

- 稿面：Open Design 项目 `dsh-plugins` 的 9 屏（`00`–`09`，`05` 空洞不复用）与共用层四个 CSS。
- 条款：`docs/standards/2-client-配置页形态.md`（`-1` / `-3` / `-14` / `-24`）、`docs/standards/2-client-设计稿.md`（`-7` / `-10`）。
- 宿主：`@deepseek-ai/dsh-client-ui-primitives` 的 `SettingsForm`、`Button`、`settings-form/fields.module.css`（实测 `.sm` 高 28、`Switch` 轨道 36×20 / 999px、滑块 16×16 / 50%）。
- 仓库：八包 `src/client/components/settings/**` 的实际文件面。

## 关键发现

1. **按钮文案三值并存**：底座样张按钮「测试」，`01`/`02` 仍是「测试连接」，`02` 另有「自动填充」。查官方实验插件 `client-ui-cot-translation` 的中文字典，动作按钮用单动词（`retry: '重试'`）、复位键用「恢复默认」、保存键由宿主渲染——与条款 `-24` 同向。统一口径：动作词元 `测试 / 同步 / 刷新 / 保存 / 恢复默认`。
2. **共用层缺三类组件**：胶囊按钮、浮层提示、行内告警提示在共用层没有等价类。已在稿中补为 `pill` / `toast` / `toast-hint`，`pwh-*` 自建类清零。
3. **行内样式 34 处**：`04` 4 / `06` 7 / `07` 8 / `08` 3 / `09` 12，已收进 `assets/app.css` 的 17 个取值类，矩形指纹与截图前后一致。
4. **`09` 状态样张缺口**：五枚举里缺载入中、空、错误、无权限共十余处，已由 4 个部件扩到 11 个。
5. **字典滞后**：三包 zh 字典仍持旧词（figma `testButton`、open-design `buttonAutofill` / `buttonTestConnect`、cost-panel `settingsRefreshNow`），稿改了字典没改，`R-2-CL-DESIGN-5` 因此判不过——属本 spec 的实现范围。
6. **间距越档**：`08` 有一处 `0 0 6px`，`6px` 不在 `--sp` 档位内。作者裁定改为 8px，条款 `-2` 不动（8px 本身在档位内）。

## 设计决策

- **形态归共享包**：字段行与动作行只在 `packages/dsh-plugin-shared/src/client/components/settings/` 实现一次，各包只写字段表与文案。
- **注册面迁移**：从共享包的聚合卡（`heaven.plugins.settings.item`）迁到宿主 `plugins.bundle.config`，与 2026-11-25 的方向一致。
- **figma 删二级页**：`figma-mcp-component-page.tsx` 与其样式文件删除，四部分上提到一级页卡。
- **写模型**：草稿留在组件状态，点保存才走宿主通道；不新增「放弃修改」。
- **不改条款**：本 spec 只消费条款；`6px → 8px` 这类越档修正通过改稿解决，不动档位表。

## 风险与缓解

| 风险 | 缓解 |
| --- | --- |
| 注册面迁移后宿主读不到配置 | 迁移与验证同任务，失败即回聚合卡并停下报人 |
| 字段行 `stacked` 改动影响其它包 | 共享组件先改、随即在各包回归，任务按包分批 |
| 字典与稿不同步被 `-5` 判 | 字典同步写在 figma / open-design / cost-panel 各自任务里，验收含 `check:standards` |
