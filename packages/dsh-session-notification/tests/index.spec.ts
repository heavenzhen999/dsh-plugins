/** 类型面命名空间键的单一来源：`LocaleNamespaceMap[typeof NS]` 与本包字典键联合严格相等，由 `tsc` 在编译期钉死；环境 node。 */
import { describe, expect, it } from 'vitest'
import type { LocaleNamespaceMap } from '@deepseek-ai/dsh-client-ui-slots/client'
// type-only：确保 `packages/dsh-session-notification/src/client/index.ts` 的 LocaleNamespaceMap 声明合并进入本编译单元。
import type {} from '../src/client/index.ts'
import { NS, type NotificationsKey } from '../src/client/i18n/index.ts'

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false

/** 编译期断言：条件为 `true` 才满足约束，否则 `tsc` 在别名处报错。 */
type Expect<T extends true> = T

/** 编译期断言：`NS` 不是该映射的键即类型错误，且键位上的值类型须与字典键联合严格相等。 */
export type NamespaceKeyIsSingleConstant = Expect<Equals<LocaleNamespaceMap[typeof NS], NotificationsKey>>

describe('命名空间类型面 · 键由 NS 单一常量承载', () => {
  it('NS 落在 LocaleNamespaceMap 的键集合内', () => {
    const namespaceKey: keyof LocaleNamespaceMap = NS
    expect(namespaceKey).toBe(NS)
  })
})
