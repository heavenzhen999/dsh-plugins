# 决策记录（用户裁决）

## 2026-11-13 · 4.3 LLM 类型的来源

- **问题**：4.3 要接宿主 LLM 调用面，本包无 `@deepseek-ai/dsh-llm` 依赖，spike 结论是只需其类型（`GenerateOptions`、`finish`、`LLM_FAILURE_CODES`）。
- **裁决**：加 `@deepseek-ai/dsh-llm` 为 **devDependency，仅 `import type`**。理由：宿主 API 改名/签名变化时编译期即红；不进运行时产物。
- **先例**：`packages/dsh-git-worktree/package.json` 同族依赖（该包是真值依赖 `createUserMessage`，本包只用类型，故不声明 peerDependency）。
- **落点**：4.3 开工时改 `packages/dsh-prompt-hub/package.json` + `pnpm-lock.yaml`；`ctx.llm` 的窄接口仍在本包声明，值不 import。

## 2026-11-14 · 润色超时上限

- **问题**：`behaviors/polish.ts` 的 30s 超时是硬编码常量，design 未给数值（4.4 评审记为「未登记魔数」）。
- **裁决**：保持 30s，在 design 补一句定值说明。**不**提到配置项——配置只保留三项是已定边界。
- **待办**：`design.md` §Host / Model 的 `PolishService` 段补「超时上限 30s（常量，不做配置项）」，与已成文的取消不变量相邻；下次提交时一并落。

## 2026-11-14 · 7.1 关闭浮层后的回焦手段

- **问题**：design 指定 `SessionInput.focus()`（经 `ctx.conversation.input.for(actx)`），但本仓安装的 `@deepseek-ai/dsh-client-ui-conversation@0.1.1-rc.2` 契约里没有 `focus()`（主干 `0.2.2-rc.2` 才有）；原实现写成 `input?.focus()`，在真实宿主里每次关闭面板都抛 `TypeError`，不是静默降级。
- **裁决（用户 2026-11-14，选项 A）**：走 DOM 回焦——「宿主面 `focus` 是可调函数则用之，否则对 composer 内输入元素做 DOM `focus()`」，真源标记 `[data-composer-card]`（与面板定位同一真源）；删除自造的回焦接口类型，不得直接调用未经证明的宿主方法。可观察行为「关闭后焦点回输入框」不变。design 第 45 行已补这段降级说明。
- **未采纳**：① 升级 `@deepseek-ai/dsh-client-ui-conversation` 到 `0.2.2-rc.x`（改 lock 并波及其余 9 个包）；② 收窄需求 3.1 去掉回焦（用户感知退化）。
- **落点**：7.1 整改 + 后续 7.4 接线同口径；测试须断言焦点调用真实发生，删掉调用后用例必须变红。
- **边界登记**：DOM 回落必须与面板定位共用同一真源，故 7.1 的改动面在 `_Boundary: client/panels/prompt-hub-launcher_` 之外追加 `client/behaviors/panel-anchor.ts`（导出 `COMPOSER_CARD_SELECTOR`，无行为变化）与 `prompt-hub-panel.tsx` 的回焦调用点注释。

## 2026-11-14 · 未采纳的两条

- `design.md` 里 `commitPath(['polish','provider'])` 的举例与扁平键不一致：用户裁决**先不动**。
- `EMPTY_RESPONSE` 的 `retryable: false` 与宿主 `retryChoice` 语义相反：用户裁决**先不动**。
- 两条都保留现状，后续票若撞到再单独提请。
