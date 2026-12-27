/**
 * vitest 配置共享工厂：插件包的 `vitest.config.ts` 只声明自己的差异项。
 *
 * 工厂持有测试预设的唯一一份实现——`tsconfigPaths()` 插件、node 环境与两条 include glob
 * （`.tsx` 必须在，否则设置卡 spec 会被静默跳过）——以及替身映射表与
 * `tests/stubs/<stub>.ts` 的路径约定。替身路径由调用方传入的包根 URL 派生：工厂位于
 * 共享包 `packages/dsh-plugin-shared/`，既无法反推调用方包根，也不能依赖
 * `process.cwd()`（仓库根执行时会错位）。
 *
 * 差异项为空时对应键整体不产出（而不是留 `undefined` 占位），使配置对象与「不需要该能力」
 * 的形态一致：`stubs` 为空时没有 `resolve`，`inlineSchemaChain` 为假且 `inline` 为空时没有
 * `test.server.deps.inline`。替身名越界时立即抛错并列出允许的名字，避免拼写漂移静默变成
 * 一条永不生效的 alias。
 *
 * @module dsh-plugin-shared/vitest-base
 */

import { fileURLToPath } from 'node:url'
// vitest 4 把 vite 的 `UserConfig` 以 `ViteUserConfig` 重导出（`UserConfig` 名另作插件注入用），
// 本地沿用既有名字以保持配置对象的类型意图。
import type { ViteUserConfig as UserConfig } from 'vitest/config'
import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'

/** 替身名 = 调用方包 `tests/stubs/` 下的文件名（不含扩展名）。 */
export type PluginTestStub = 'ui-primitives' | 'dsh-host-webserver' | 'dsh-scope' | 'dsh-timeout'

/** 替身映射表：替身名 → 被替换的 import specifier 与替身文件名。 */
const STUB_TABLE: Readonly<Record<PluginTestStub, { readonly specifier: string; readonly file: string }>> = {
  'ui-primitives': { specifier: '@deepseek-ai/dsh-client-ui-primitives', file: 'ui-primitives' },
  'dsh-host-webserver': { specifier: '@deepseek-ai/dsh-host-webserver', file: 'dsh-host-webserver' },
  'dsh-scope': { specifier: '@deepseek-ai/dsh-scope', file: 'dsh-scope' },
  'dsh-timeout': { specifier: '@deepseek-ai/dsh-timeout', file: 'dsh-timeout' },
}

/** 允许的替身名，用于越界错误消息。 */
const STUB_NAMES = Object.keys(STUB_TABLE).join('、')

/** 强制走 Vite 管线的 schema 编译链（否则被 externalize 原生加载，alias 不生效）。 */
const SCHEMA_CHAIN_INLINE = /@deepseek-ai\/(dsh-tools|dsh-llm|dsh-session)/

/**
 * 单用例默认超时。
 *
 * 不用 vitest 的 5 秒默认值：`pnpm -r test` 会并行拉起全部插件包，大包（如 cost-panel 的
 * 两千余条用例）在忙机器上偶发单条越过 5 秒而红、单包复跑又全绿——红的是负载不是实现。
 * 20 秒对真挂死的用例仍是可接受的止损，对慢用例足以给出稳定读数；显式声明 timeouts 的
 * 用例（如 git-worktree 的 500ms / 10s）仍按各自值生效，不受此默认值影响。
 */
const TEST_TIMEOUT_MS = 20_000

/** 一个插件包的测试差异项。 */
export interface PluginVitestOptions {
  /** 调用方配置文件的 `import.meta.url`；工厂据此定位该包的 `tests/stubs/`。 */
  readonly packageUrl: string
  /** 需要替换为替身的平台包；空数组表示不产出 `resolve`。 */
  readonly stubs: readonly PluginTestStub[]
  /** 是否强制 `@deepseek-ai/(dsh-tools|dsh-llm|dsh-session)` 走 Vite 管线。 */
  readonly inlineSchemaChain?: boolean
  /** 追加进 `test.server.deps.inline` 的条目（字符串或正则）。 */
  readonly inline?: readonly (string | RegExp)[]
}

/** 替身文件相对调用方包根的绝对路径。 */
function stubPath(packageUrl: string, stub: PluginTestStub): string {
  return fileURLToPath(new URL(`./tests/stubs/${STUB_TABLE[stub].file}.ts`, packageUrl))
}

/**
 * 产出一个插件包的 vitest 配置对象。
 *
 * 入参只有本包的差异项；共同不变量（插件、环境、include）由工厂固定。
 */
export function createPluginVitestConfig(options: PluginVitestOptions): UserConfig {
  const alias: Record<string, string> = {}
  for (const stub of options.stubs) {
    // 用 hasOwn 而非 `in`：`in` 会走原型链，`'toString'` / `'constructor'` 这类名字会被当成
    // 合法替身，静默产出一条永不生效的 alias。类型面已收窄，这里防的是运行期按字符串传入。
    if (!Object.hasOwn(STUB_TABLE, stub)) {
      throw new Error(`未知的 vitest 替身「${stub}」；允许的替身名为：${STUB_NAMES}`)
    }
    alias[STUB_TABLE[stub].specifier] = stubPath(options.packageUrl, stub)
  }

  const inline = [...(options.inlineSchemaChain === true ? [SCHEMA_CHAIN_INLINE] : []), ...(options.inline ?? [])]

  return defineConfig({
    plugins: [tsconfigPaths()],
    ...(options.stubs.length === 0 ? {} : { resolve: { alias } }),
    test: {
      environment: 'node',
      include: ['tests/**/*.spec.ts', 'tests/**/*.spec.tsx'],
      testTimeout: TEST_TIMEOUT_MS,
      ...(inline.length === 0 ? {} : { server: { deps: { inline } } }),
    },
  })
}
