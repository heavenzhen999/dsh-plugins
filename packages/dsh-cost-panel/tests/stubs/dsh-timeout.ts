/**
 * packages/dsh-cost-panel/tests/stubs/dsh-timeout.ts —— vitest-only 替身，替代 peerDependency @deepseek-ai/dsh-timeout。
 *
 * 背景：dsh-llm 在模块顶层导入 MAX_TIMER_DELAY_MS（定时器上限常量），而
 * @deepseek-ai/dsh-timeout 是 dsh-llm 的 peerDependency，生产环境由 harness
 * 提供，本插件测试工作区不安装。schema 编译路径不触碰定时器逻辑，提供该常量
 * 即可让真实 dsh-llm / dsh-tools 模块可加载（见 vitest.config.ts resolve.alias）。
 */

export const MAX_TIMER_DELAY_MS = 2 ** 31 - 1
