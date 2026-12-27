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
