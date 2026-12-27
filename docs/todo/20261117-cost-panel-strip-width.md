# 待决策：cost-panel 额度条宽度 250 与槽位实宽 248 不自洽

> 状态：**待决策**（2026-11-17：等设计侧把 `--card-w` 改成 248 或把侧栏内边距改成 7，并同步用例）
> 类型：议题 ｜ 落点：无（等设计侧改 token 与用例 R3）

## 1 前因

任务 7.2 把单行额度条挂进 `sidebar.footer.action` 时实测发现——设计台给的卡宽 250px，右侧栏槽位留出的可用宽度是 248px。读数是一次性实测快照（无头 Chrome，复刻真实槽位链），设计/标准侧修正后回填并追加结论，不删条目。稿址：下文表格里的 `tokens.css` 属旧批稿子，2026-12-07 移出仓（见 `20261206-补漏清单.md`
D-01），行号指移出前版本。

## 2 现状

真实槽位链按上游声明复刻：`.root{width:264px;padding:6px 8px;box-sizing:border-box}` → `.footerActions{display:flex;width:100%;min-width:0}`（`@deepseek-ai/dsh-client-ui-sidebar` 的 `SidebarRoot.module.css`；
`SIDEBAR_MIN` 264 / inline padding 8 取自 `ui-layout/columns.ts`），条本体用生产声明 `width:var(--dcp-card-w)`(250) + `box-sizing:border-box`。

| 被测链 | 座位宽 | 条实测宽 | 计算宽 | 右侧溢出 |
| --- | --- | --- | --- | --- |
| 真实槽位（flex 座位），无护栏 | 248 | **248** | 248px | **0** |
| 真实槽位（flex 座位），`max-width:100%` | 248 | 248 | 248px | 0 |
| 设计台链（`.rail{width:264;padding:8}` + 块级 `.rail-foot`），无护栏 | 248 | **250** | 250px | **+2px** |
| 设计台链（块级座位），`max-width:100%` | 248 | 248 | 248px | **0** |
| 真实槽位 + 若条被写成 `flex:none`（不收缩） | 248 | 250 | 250px | **+2px** |

结论：**当前生产链不溢出**（flex 项默认 `flex-shrink:1` 把 250 隐式压到 248，实测右侧溢出 0，长实例名 + 最长读数组合下 `scrollWidth` 亦不外扩）；但这份收敛**依赖父容器的 `display` 类型**——换成块级座位或给条加 `flex:none` 就会实打实溢出 2px。顺带实测：设计台自身的链（`.rail` 内边距 8 + 块级
`.rail-foot`）在 250 宽下就已溢出 4px，即**设计稿的 250 与它自己的 248 内容框并不自洽**。

- **位置**：旧批稿子 `tokens.css:51` 的 `--card-w` 与 `src/client/components/settings/settings-card.module.css:616` 的 `--dcp-card-w`（取值承自该 token 集）
- **标准值**：侧栏 264 − 左右各 8 内边距 = 248（设计台注释即写「内容 250」，与实测差 2）
- **现状**：两处均为 **250**；额度条已加 `max-width: 100%` 自家护栏（`instance-strip-card.module.css` 的 `.quota`），故**当前不溢出**且与父容器类型无关

## 3 需要考虑的点

双层冗余：宽度变量多 2px，靠护栏收边。若将来有人删护栏或给条加 `flex:none`，就会出 2px 溢出（已由 `sidebar-strip-panel.spec.tsx` 的 W1 钉住护栏存在）。

## 4 候选选项

设计侧把 `--card-w` 改成 248（或把侧栏内边距改成 7）以自洽；改完同步 token 镜像与 7.1 用例 `instance-strip-card.spec.tsx` 的 R3（现钉 `tokenValueOf('--dcp-card-w') === '250px'`），属独立提交面，本票不动。

## 5 待确认的问题

取「改 token 到 248」还是「改侧栏内边距到 7」由设计侧定；定后本档回填结论。
