# 待决策：Figma 设计稿与实现差异

> 状态：**待决策**（2026-10-18：Figma 侧按标准画，实现侧待排期修补）
> 类型：清单 ｜ 落点：无（实现侧待排期）

记录绘制 Figma 设计稿（标准见 `docs/standards/2-client-Figma09-设计稿.md`）时发现的「标准要求」与「仓内实现」不一致项。规则：

- Figma 侧一律按标准画，不为迁就实现而改稿。
- 实现侧不在本任务内修改，只在此登记，后续单独排期修补。
- 每条记录：位置（包 / 文件 / 行）、设计标准值、实现现状、影响、建议动作。
- 修补完成后在本文件的条目后追加 `已修` 与提交号，不删条目。

## 1 待修补

### D-01 颜色体系没有走设计语义色

- 位置：全部插件。如 `packages/dsh-plugin-shared/src/client/select.tsx:62,66`。
- 标准：语义色取 `bg/surface/surface-raised/border/text/text-muted/text-dim/accent/positive/success/warning/danger`（`2-client-Figma09-设计稿.md` §2.2）。
- 现状：直接消费宿主 token `--dsw-alias-bg-*` / `--dsw-alias-label-*` / `--dsw-alias-border-*`，深浅两套由宿主决定，插件不掌握具体色值。
- 影响：设计稿的深/浅观感与线上不一定一致；宿主换主题时插件观感被动漂移。
- 建议：产出「宿主 alias → 设计语义色」映射表；无法对齐的色（如 `surface-raised` 无对应）单列并给替代。

### D-02 字体不是 Space Mono / DM Sans

- 位置：`packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.module.css:16`（`--dsw-font-family`）、
  `packages/dsh-cost-panel/src/client/components/settings/settings-card.module.css:290,398,445`（`ui-monospace`）、
  `packages/dsh-git-worktree/src/client/worktree-manager-modal.module.css:67,268`（`ui-monospace`）。
- 标准：标题与等宽标签用 Space Mono，正文用 DM Sans（`2-client-Figma09-设计稿.md` §2.3）。
- 现状：正文走宿主字体族，代码面走系统等宽栈（`ui-monospace, SFMono-Regular, Menlo…`）。
- 影响：设计稿的等宽标题气质在实现中缺失；不同平台字形不一致。
- 建议：确认是否引入 Space Mono / DM Sans 资源；不引入则把标准降级为「宿主字体族 + 系统等宽」，并同步改 `§2.3`。

### D-03 圆角取值超出标准档位

- 位置：`packages/dsh-cost-panel/src/client/components/settings/settings-card.module.css:397,453`（6px）
  `packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.module.css:14`（split button 14px）。
- 标准：只允许 `4 / 8 / 12 / 16 / full`（§2.4）。
- 现状：出现 6px 与 14px，另有 16px 用于设置卡外框。
- 影响：控件圆角不成体系，跨插件观感不齐。
- 建议：6px 并到 8px；14px 按胶囊处理（28 高按钮取 full，视觉等同）；16px 外框确认是否保留（标准只给弹窗用 16）。

### D-04 边框宽度有 0.5px

- 位置：`packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.module.css:13,58`（split button 外框与内部分隔）。
- 标准：分隔用 1px（§7 第 2 条）。
- 现状：0.5px，非整数像素在部分缩放下发虚或消失。
- 建议：统一 1px。

### D-05 插件界面无移动端适配

- 位置：全部插件 `*.module.css` 与内联样式，均无 media query 断点。
- 标准：手机断点 ≤767 单列、触控目标 ≥44、设置改全屏 sheet（§3.3）。
- 现状：只按桌面布局写死，窄屏靠宿主容器挤压。
- 影响：设计稿交付了 390 宽版本，实现侧无法呈现。
- 建议：先确认宿主设置弹窗在窄屏的容器行为，再决定是插件层适配还是宿主层兜底。

### D-06 字号出现 11px 等标准外取值

- 位置：`packages/dsh-git-worktree/src/client/worktree-manager-modal.module.css:361`（11px）；`packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.module.css:27`（split button 11px）。
- 标准：`12 / 14 / 16 / 18 / 24 / 32`（§2.3）。
- 现状：11px 用于表格辅助信息。
- 影响：小字号不在梯度内，与 `Body/Small` 混用会显突兀。
- 建议：并到 12px，或把 11 纳入标准梯度。

### D-08 标准把工作区菜单注入行描述成二级菜单

- 位置：标准 `docs/standards/2-client-Figma09-设计稿.md` §6 第 8 条（原写「菜单末尾的『打开方式』行 + 二级菜单」）；实现 `packages/dsh-open-in-editor/src/client/components/workspace-menu/rows.tsx:80-95`。
- 标准：原描述假定「打开方式」行再展开二级菜单。
- 现状：宿主「…」菜单末尾按条目逐行注入「在 {名称} 中打开」，官方应用与自定义命令各一行，扁平排列；当时的计划把「二级子菜单」列为非目标。
- 影响：按原描述画稿会凭空多出一层菜单，与实际交互不符。
- 建议：修正标准描述，不改实现。
- 已修（标准侧，2026-10-18）：§6 第 8 条改为扁平注入行口径，并新增 §7.12 注入行配方；画稿见 `05 · 插件 open-in-editor` 的 `05.2 · 显示组件`。

### D-07 共享卡壳的卡头与按钮字号落在标准梯度之外

- 位置：共享卡壳真源 `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.module.css`（卡头标题 15px、卡头描述 13px、卡头元信息 / 加载态 / 页脚按钮
  13px）及消费包逐字复制的同名区段（`grep -rl "font-size: 15px" packages/*/src/client`
  命中 `dsh-git-worktree` 与 `dsh-plugin-shared`）。
- 标准：`12 / 14 / 16 / 18 / 24 / 32`（§2.3）。
- 现状：卡头标题 15px、描述与页脚按钮 13px，均为梯度之间的半档。
- 影响：Figma 按 14 / 12 交付，实现侧回放略大且不成梯度。
- 建议：卡头标题并到 14（折叠态卡高会略降），描述与按钮并到 12；若坚持半档，则把 13 / 15 写入 §2.3 梯度。
- 已修（文档侧，2026-11-10）：卡壳区段已由共享库自持，上文的具体文件命中与消费包计数随之失效；现行 `grep -rl "font-size: 15px" packages/*/src/client` 只命中 `dsh-git-worktree` 与 `dsh-plugin-shared`（卡壳真源）。字号半档问题本身仍待上文建议处置。

## 2 已确认一致

- 设置卡内控件高度：共享 `Select` 36px、胶囊 18px 圆角、`control/md = 36`、`radius/full` 对齐。
- 设置卡外框 16px / 卡体 12px / 按钮 8px 与标准的 `xl / lg / md` 对齐（除 D-03 的 6px）。

### D-10 按钮 / 菜单 / 弹窗外观由宿主组件库决定

- 位置：`packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.tsx`（`Menu` 取自 `@deepseek-ai/dsh-client-ui-primitives`）、
  `packages/dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx:9`（宿主 headless `Modal`）、各设置卡与页脚按钮（共享 `Button`）。
- 标准：`01.3 · 组件规范` 给出三者的统一外观，见 §7.16。
- 现状：三者都由宿主 `ui-primitives` 渲染，插件只传变体与尺寸；外观随宿主版本漂移。
- 影响：设计稿与线上在按钮、菜单、弹窗上的一致性取决于宿主版本，本仓无法单独锁定。
- 建议：接受现状（宿主组件库是唯一实现来源），§7.16 已注明「画的是宿主当前版本的样子」；若要与宿主解耦需自绘，成本高于收益，不排期。
- 已修（文档侧，2026-11-10）：两处指向按删章改号改为 `§7.16`；设计标准恢复后又删除「中文思考块配方」一节、编号顺延回原状，`§7.16` 现为「组件规范板配方（01.3）」，两处指向与现行文件一致，无需再动。条目正文与「不排期」结论保留。
