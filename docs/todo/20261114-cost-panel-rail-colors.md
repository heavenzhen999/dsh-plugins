# 待决策：cost-panel rail 圆标缺色

> 状态：**待决策**（2026-11-14：等设计标准补 `Command Code` 与 `Open Design` 两家品牌色后回填）
> 类型：议题 ｜ 落点：无（待设计补色值，回填 `PROVIDER_COLORS` 与键类型）

## 1 前因

`dsh-cost-panel` 通道扩到五键后，`PROVIDER_COLORS` 仍只有前三家的品牌色，rail 窄态入口圆标对新通道无底色。这些读数是一次性快照，设计补色值后回填并在此追加结论，不删条目。

## 2 现状

- **位置**：`packages/dsh-cost-panel/src/client/components/panels/view.ts` 的 `PROVIDER_COLORS` / rail 窄态入口圆标
- **标准值**：待设计补 `Command Code` 与 `Open Design` 的品牌色；色值唯一来源是 `docs/standards/2-client-Figma09-设计稿.md`，实现侧不自编
- **现状**：表内仅 `deepseek` / `opencode-go` / `openrouter` 三键有色值，两个新通道缺色；键类型已放宽为 `Readonly<Partial<Record<PanelProviderId, string>>>`，缺色时使用点拿到 `undefined`

## 3 需要考虑的点

若 rail 首家显示的是新通道，其入口圆标无底色（透明），与有底色通道视觉不一致；功能不受影响。

## 4 候选选项

设计标准补齐两家色值后回填 `PROVIDER_COLORS`，并把键类型收回 `Record<PanelProviderId, string>`。

## 5 待确认的问题

- 两家色值何时进 `docs/standards/2-client-Figma09-设计稿.md`；色值落地后本条改判「已完成」，落点记该标准里对应的取值条款。
