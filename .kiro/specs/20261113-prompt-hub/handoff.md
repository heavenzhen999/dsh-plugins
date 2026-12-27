# Handoff：20261113-prompt-hub 实现完成（36/36 可执行票）

写入时间：2026-11-14 19:30（Asia/Shanghai）。分支 `worktree/auto-a0091012`。

## 已落盘

本会话从 7.1 续跑至 10.3，12 张票各一次提交，每次过 `pnpm check:all` 9 项：
7.1 `8bbc20f` → 7.2 `4f3f455` → 7.3 `805d943` → 7.4 `7673cf4` → 8.1 `7d5abfc` → 8.2 `869bbc0` → 9.1 `94a54ef` → 9.2 `4e0bfff` → 9.3 `2a39e81` → 10.1 `9c59987` → 10.2 `99cb962` → 10.3 `b288f5e`。
阶段一/阶段二（1.x–6.7）见 git log。tasks.md 的 36 张可执行票与 10 个分组标题全部勾选。

## 未落盘

无。工作区只剩 `task-back/*.log`（被 `.gitignore` 的 `*.log` 覆盖）。

## 阻断点

**无技术阻断，有环境阻断**。10.1（`validate-full.md`）与 10.2（`verify-feature.md`）的结论均为 `MANUAL_VERIFY_REQUIRED`，缺两项必需校验：

1. 真机浏览器交互——浮标与输入框同宽贴合、焦点循环、真浏览器里 `mousedown` 折叠选区的风险；本 worktree 的包未装载进运行 profile。
2. 与上游 `@sunjuntao/dsh-prompt-library` 同装的真机并存截图——未同装。

补齐前置：把 `@heavenzhen999/dsh-prompt-hub` 加进某个 profile 的 `dsh.profile.bundles` 并与上游同装，再按 `task-back/manual-verify.md` 的 8 项逐步复核；两项通过后 10.1/10.2 可从 `MANUAL_VERIFY_REQUIRED` 收敛为 `GO`。

## 续跑

无剩余票。唯一未闭环的是上述两项真机复核。

## 本会话的关键裁决

（均落在 `task-back/decisions.md` 与 tasks.md 的 `## Implementation Notes`，按票号可查）

- **7.1** 宿主 `@deepseek-ai/dsh-client-ui-conversation@0.1.1-rc.2` 契约无 `SessionInput.focus()`（主干 0.2.2 才有），`?.focus()` 在真实宿主每次关闭面板都抛 TypeError。用户裁决走 A 案：能力探测 + composer 输入元素 DOM 回落（真源 `[data-composer-card]`），删自造接口，design 的 Allowed Dependencies 与 PromptButton 节已补回焦降级说明。
- **7.4** 注册设置卡必须往 shared 的 `PLUGINS_SETTINGS_CARD_ORDER` 加键（标准 `2-client-设置卡与面板形态.md` 禁止包内写 `order` 字面量），与 design 原 Out of Boundary 冲突；已按其例外口径就地修订 design 的 Boundary 与 Modified Files。
- **9.1** 草稿读取面改由两个槽位消费 `useInput(s => s.draft)`（装配面的 `readDraft = () => ''` 只在宿主裁剪标准 props 时生效，不伪造草稿）；设置卡只保留「提示词」开关一行，不再接模型枚举。
- **10.1** 评审覆盖度如实记为 28/34（缺 1.1/1.2/1.3/2.1/2.2/2.3 的独立评审，其中 1.1/1.2 连 impl 记录也没有），已在报告声明降级约 82%；2.2（需求 8.5 原子落盘）与 2.3（需求 4.2–4.4）经补核判真实满足。

## 证据

- 全量证据：`task-back/verify-full.md` + `verify-full.log`（`pnpm check:all` RC=0，4148 passed / 0 failed / 206 文件，本包 710 / 23）
- 特性校验（V1）：`task-back/validate-full.md`
- 完成断言（V2）：`task-back/verify-feature.md`
- 人工复核清单：`task-back/manual-verify.md`（8 项，各带需求 ID 与复核步骤）
- 票外待办：`docs/todo/20261113-路由面门禁落差.md`；`tests/client/index.spec.ts` 另有 7 处同类标题带评审编号，建议另开清理票统一
