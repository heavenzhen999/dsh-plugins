/** packages/dsh-git-worktree/tests/stubs/dsh-scope.ts —— vitest-only 替身，替代 peerDependency @deepseek-ai/dsh-scope。 */
export class AnonymousEntries<T = unknown> {
  get(_key: string): T | undefined {
    return undefined
  }
  set(_key: string, _value: T): void {}
  has(_key: string): boolean {
    return false
  }
}

export class NamedEntries<T = unknown> extends AnonymousEntries<T> {
  constructor(_makeError?: (name: string) => Error) {
    super()
  }
}

export class ScopedLayers {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(..._args: unknown[]) {}
}

export function scopeOf(_ctx: unknown): unknown {
  return undefined
}

export function scopeTarget(_ctx: unknown, _target: unknown): unknown {
  return undefined
}
