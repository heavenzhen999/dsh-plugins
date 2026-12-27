# 任务图合理性评审（第 1 轮）

VERDICT: NEEDS_FIXES

模式：`inline`。三次独立派发（`opencode-go` / `deepseek-v4.1-flash` / `high` 两次，`opencode-go-2` / 同模型 一次）均以「failed before it finished，无收尾消息、无任何落盘产物」结束，子代理通道在本会话不可用，按 `kiro-spec-tasks` 步骤 3.5 的兜底在当前上下文执行同一份评审。

## 覆盖核对

`requirements.md` 共 25 条需求 ID（1.1–1.3、2.1–2.4、3.1–3.4、4.1–4.5、5.1–5.4、6.1–6.2、7.1–7.3）：全覆盖，无遗漏。收尾三票（9.1 / 9.2 / 9.3）齐备，均未标 `(P)`、未标 `- [ ]*`、未并入其它任务。

## 问题

### P1（依赖与排序错误，必修）· 票 5 的子票顺序与判据互锁

- 位置：草稿票 5.1 与 5.3。
- 问题一：5.1 的可观察完成写「`component-page` 零命中」，但删组件页两文件在 5.3，5.1 自己无法达成。问题二：5.2 的注册点要传 `card` = 新卡，而新卡在 5.3 才产生，形成前向依赖。
- 改法：按「无破坏新增 → 一次性切换 → 验证」重排并重分内容：
  1. 5.1 字典与文案（新增 `enabled` 的 label / hint，10 处「测试连接」词改）——卡与 spec 都依赖它，必须最先；
  2. 5.2 卡本体与卡 spec（新增卡、改 `card-api.ts` 头注释、重写 `figma-mcp-settings-card.spec.tsx`）；
  3. 5.3 注册点与包入口（`register.ts` 改 bundle 槽、`index.ts` 改 `inject` 并停调 `registerComponentPage`、删组件页两文件、七处陈述改写、`register.spec.ts` 断言改写）——零命中判据归本票；
  4. 5.4 集成验收与零命中总核对（草稿保存四项、测试动作三态、保存后重挂、无放弃类按钮、零命中汇总、单包 test 与 typecheck）。
  这样任两张票之间都不出现「本票判据依赖后续票产物」，且切换票内部一致、不留 typecheck 中间态。

### P2（标注过度，必修）· `_Depends: 1_`

- 位置：草稿票 5.2（重排后的 5.3）。
- 问题：依赖票 1 仅靠顺序已成立，`tasks-generation.md` §4 明写「不要过度标注」。
- 改法：删除该行。票 5.4 的 `_Depends: 2, 3, 4_` 保留——跨大任务组的特定前置，属应声明的情形。

### P3（覆盖与溯源，必修）· 票 4 的需求 ID 少一条

- 位置：草稿票 4 的 `_Requirements: 4.5_`。
- 问题：票 4 同时创建 `enabled` 字段与默认值（`ConfigValues` / `CONFIG_DEFAULTS` / `Config` schema），这是需求 3.1「参数段里的启用开关」得以存在的服务端前提，只挂 4.5 会让 3.1 的溯源断在卡片票一侧。
- 改法：改为 `_Requirements: 3.1, 4.5_`。

### N1（非阻塞）· 票 8.1 与 8.2 同改一份 README

`packages/dsh-figma-mcp/README.md` 的版本 blockquote 在 8.1、正文陈述在 8.2。顺序执行不冲突，但应在 8.2 注明「与 8.1 同批改同一文件，先 blockquote 后正文」，免实现者以为可回退 8.1 的改动。

## 未构成问题的两处（复核过，不改）

- 不标 `(P)`：与 `tasks-parallel-analysis.md` 条件 2 一致——各票共用同一 worktree 内 `packages/dsh-plugin-shared/lib` 的构建产物与 index，属共享可变资源。
- 票 6 体量偏大（删一个类型及其全部消费方）：符合 `tasks-generation.md` §5「跨边界做成显式集成任务」，拆开反而会留下删按钮不删通道的红色中间态。
