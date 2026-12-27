/**
 * packages/dsh-cost-panel/tests/stubs/dsh-scope.ts —— vitest-only 替身，替代 peerDependency @deepseek-ai/dsh-scope。
 *
 * 背景：dsh-tools 把 @deepseek-ai/dsh-scope 声明为 peerDependency，生产环境由
 * harness 提供，本插件测试工作区不安装该包（pnpm 严格 node_modules 下不可解析）。
 * schema 编译与工具注册路径不触碰这些符号——它们只在 tools 服务实例化
 * （AnonymousEntries/NamedEntries/ScopedLayers 构造）与作用域查询（scopeOf/
 * scopeTarget）时被使用——因此提供最小替身让真实 dsh-tools 模块可加载即可。
 * vitest 将包根别名指向此替身（见 vitest.config.ts resolve.alias）。
 */

/** Minimal stand-in for AnonymousEntries. */
export class AnonymousEntries<T = unknown> {
  get(_key: string): T | undefined {
    return undefined
  }
  set(_key: string, _value: T): void {}
  has(_key: string): boolean {
    return false
  }
}

/** Minimal stand-in for NamedEntries (constructor accepts a duplicate-error factory). */
export class NamedEntries<T = unknown> extends AnonymousEntries<T> {
  constructor(_makeError?: (name: string) => Error) {
    super()
  }
}

/** Minimal stand-in for ScopedLayers (constructor accepts optional factories). */
export class ScopedLayers {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(..._args: unknown[]) {}
}

/** Minimal stand-in for scopeOf. */
export function scopeOf(_ctx: unknown): unknown {
  return undefined
}

/** Minimal stand-in for scopeTarget. */
export function scopeTarget(_ctx: unknown, _target: unknown): unknown {
  return undefined
}
