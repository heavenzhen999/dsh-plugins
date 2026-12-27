# 已裁决：cost-panel 额度条折叠态缺设计稿

> 状态：**已裁决**（2026-12-06：不提供折叠入口，不补稿、不实现）
> 类型：议题 ｜ 落点：`docs/todo/20261206-补漏清单.md`

## 1 前因

任务 7.2 把单行额度条挂到 `sidebar.footer.action` 后，侧栏折叠态（`wide=false`）里没有可用的额度条形态——设计台只画了展开态（264 宽），没有折叠形态。

**范围归属（2026-11-17 裁决）**：折叠形态不在本 spec 的需求面内——`requirements.md` 对「折叠态 / collapsed / wide=false」零命中；`design.md` 只在落地表两处（`:107`、`:171`）把「折叠」列为挂载面 `sidebar-strip-panel.tsx` 的**承接项**，既无形态规定也无验收标准，故不构成需求。
因此它**不列为本 spec 的任务**，本 spec 以「已知限制」口径交付（`docs/limits/cost-panel.md` 的折叠态条目）。本文件是**独立后续票**的输入：补稿后另立一票实现，只改挂载面的折叠分支。

## 2 现状

`SIDEBAR_COLLAPSED = 56`（`@deepseek-ai/dsh-client-ui-layout` 的 `columns.ts`），折叠态 `SidebarRoot.module.css` 的 `.collapsed` 内边距为 `18px 10px 6px`（横向各 10）→ 槽位可用宽度 = 56 − 20 = **36px**；若按展开态的横向 8px 内边距算则是
40px。额度条是 250×48 的两行网格，两种算法下都放不进去。

- **位置**：`sidebar.footer.action` 槽的折叠态（`wide=false`）
- **标准值**：缺——设计台旧批稿子（2026-12-07 移出仓，见 `20261206-补漏清单.md` D-01）只画了一份 `.rail{width:264px}` 展开态，无折叠形态稿（旧版实现自带一个 32×32 首字母圆标 + 成员数角标，属上一代表现形态，不是本 spec 的稿）
- **现状**：挂载面 `sidebar-strip-panel.tsx` 在 `wide=false` 时返回 `null`——不渲染破版，但侧栏折叠时**额度条整条不可见**（相比上一代少了那个圆标入口）

## 3 需要考虑的点

视觉上折叠态失去额度入口（功能不受影响：展开侧栏即恢复；额度条本身无写面）。

## 4 候选选项

**不补稿、不实现**（2026-12-06 裁决不提供折叠入口）：`sidebar-strip-panel.tsx` 的折叠分支继续返回 `null`，`InstanceStripCard` 不动。

## 5 裁决

折叠态缺口按 `20261206-补漏清单.md` 的 A-05 裁决处理：**不提供折叠入口** —— 不补稿、不实现折叠分支，`sidebar-strip-panel.tsx` 在 `wide=false` 时返回 `null` 的行为保留（已在文件自述里注明裁决）。稿面对应的现状注改成排除条款归 C-02，`docs/limits/cost-panel.md` 的能力回退登记归
B-07。
