---
STATUS: DONE
TASK: 7.6
RC: 0
EVIDENCE:
  - task-back/logs/impl-7.6-test-20261205-180543.log
  - task-back/logs/impl-7.6-test-20261205-180653.log
  - task-back/logs/impl-7.6-typecheck-20261205-180653.log
  - task-back/logs/impl-7.6-lint-20261205-180653.log
---

# 7.6 共享包按包槽注册器的幂等注销语义

## 改法：去重表存外层包装

`registerBundleConfigPage` 的首调返回值一直是外层包装（清去重键 + `model.dispose()` + `inject` 的 disposer），但旧实现 `registry.set(packageName, dispose)` 存的是 `inject` 返回的**内层** disposer。于是：

- 首调拿到的外层包装能用，但表里没有它；
- 同包再次调用命中表项，返回内层 disposer——调用它只摘注入项，不释放模型、不清去重键；
- 之后再注册继续命中陈旧表项，直接返回，页面不再注入。

修法只有一处语义调整：把去重表与返回值收敛到**同一个** `const unregister`（外层函数），先建后存、返回同一引用，不再存在「表里存 A、返回 B」的两套对象：

```ts
  // 去重表与返回值共用这**一个**外层函数：重复调用拿回同一引用，调用它才同时清去重键、
  // 释放模型、摘掉注入项。只把 `inject` 的内层 disposer 存表会让重复调用漏掉前两步。
  const unregister = (): void => {
    registry.delete(options.packageName)
    model?.dispose()
    disposeInjection()
  }
  registry.set(options.packageName, unregister)
  return unregister
```

配套的两处名称与文档：

- `dispose` → `disposeInjection`（它是 `inject` 的 disposer，与外层注销函数区分开，避免再次混淆）；
- 表项 JSDoc 与 `@returns` 对齐实现口径：表里存外层注销函数；返回的函数「调用它即摘掉注入项、释放表单模型并清掉去重键，之后再注册会重新构造模型并重新注入」。「同一包重复调用返回同一个注销函数」这句在本次改后才成立，原样保留并补全行为描述。

表初始化的 `let` + `if` 改为 `const registry = registrations.get(ctx) ?? new Map()` + `set`（闭包捕获 `const` 避免类型收窄失效），行为不变。没有引入第三套去重语义：仍然只有一张 `WeakMap<ctx, Map<pkg, unregister>>`，槽 key 仍走 `PLUGINS_BUNDLE_CONFIG_SLOT` 常量，无槽名字面量新增。

改动文件（仅此两个，无 `git add` / `git commit`）：

- `packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`
- `packages/dsh-plugin-shared/tests/client/behaviors/plugins-config-slot.spec.ts`

## 两条新用例（describe `registerBundleConfigPage · 幂等注销语义`）

用例 1「同包重复注册返回同一个注销函数」——断言原文：

```ts
    const first = registerBundleConfigPage(ctx, options)
    const second = registerBundleConfigPage(ctx, options)

    // 去重表存的就是返回给调用方的外层函数，因此两次调用是同一引用（不是内层 disposer）。
    expect(second).toBe(first)
    expect(entries).toHaveLength(1)
```

用例 2「调用注销函数之后再注册：注入面重新出现且返回新的外层包装」——断言原文：

```ts
    const first = registerBundleConfigPage(ctx, options)
    const firstModel = settingsFormModelLog.at(-1)!.model
    expect(entries).toHaveLength(1)
    // 注册期绑了一次投影，监听非空。
    expect(firstModel.listenerCount).toBeGreaterThan(0)

    // 取重复注册的返回值来注销：这是缺陷所在的那条路径（旧实现返回内层 disposer，
    // 调用它既不释放模型也不清去重键）。
    const repeated = registerBundleConfigPage(ctx, options)
    repeated()

    // 外层函数三件事都做：摘注入项、释放模型（监听清空）、清去重键。
    expect(entries).toHaveLength(0)
    expect(firstModel.listenerCount).toBe(0)

    const second = registerBundleConfigPage(ctx, options)

    expect(entries).toHaveLength(1)
    // 去重键已清，注册器走完整注册期：返回新的外层包装，模型重新构造。
    expect(second).not.toBe(first)
    expect(settingsFormModelLog).toHaveLength(2)
    // 新注入项是重新造的页组件，可渲染。
    const page = entries[0]!.component as ComponentType<{ view?: 'summary' | 'page'; t?: (key: string) => string }>
    const html = renderToStaticMarkup(createElement(page, { view: 'page', t: (key: string) => key }))
    expect(html).toContain('ready')
```

用例 2 特意用**重复注册的返回值**来注销：缺陷只在这条路径显形（首调返回的外层包装在旧实现里本来就能完整注销，用它做断言会得到假绿）。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-plugin-shared test`（改动前基线） | `19 passed / 240 passed`，RC=0 | `logs/impl-7.6-test-20261205-180543.log` |
| `pnpm -C packages/dsh-plugin-shared test`（改动后） | `Test Files 19 passed (19)` / `Tests 242 passed (242)`，RC=0（+2 条） | `logs/impl-7.6-test-20261205-180653.log` |
| `pnpm -C packages/dsh-plugin-shared typecheck` | `tsc --noEmit`，RC=0 | `logs/impl-7.6-typecheck-20261205-180653.log` |
| `oxfmt --check`（两个改动文件） | `All matched files use the correct format.`，RC=0 | `logs/impl-7.6-lint-20261205-180653.log` |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings`（两个改动文件） | 无输出，RC=0 | 同上 |

### 反证（新用例确实守护缺陷）

把 `plugins-config-slot.ts` 临时回退成 `git show HEAD:` 的旧实现、跑同一套用例后再恢复（工作区已恢复为修复版，`git diff --stat` 复核为 19 insertions / 13 deletions 的单文件改动），两条新用例均失败：

```
     × 同包重复注册返回同一个注销函数 3ms
     × 调用注销函数之后再注册：注入面重新出现且返回新的外层包装 1ms
AssertionError: expected [Function] to be [Function] // Object.is equality
AssertionError: expected 1 to be +0 // Object.is equality
```

第二条的失败点是 `expect(firstModel.listenerCount).toBe(0)`（旧实现的内层 disposer 不释放模型，监听仍为 1），即票面所述「不清去重表、不 dispose 模型」的直接证据。

## 边界与疑点

- 边界（票据要求，未做）：未改卡组件、未改各消费包、未改 `tasks.md`、未 `git add` / `git commit`。
- 消费方兼容性：grep 全仓 `registerBundleConfigPage` 调用点（cost-panel / figma-mcp / git-worktree / open-design-mcp / open-in-editor / prompt-hub / session-notification / ui-plus / shared 自身用例）均只调用一次并忽略或透传返回值，不依赖「重复注册返回内层 disposer」的旧行为；本次只改重复调用路径，首调返回值语义不变。
- 疑点（未扩测）：同一注销函数被调用两次不在票面范围。当前实现是幂等的（`delete` 空操作、`model.dispose()` 在替身里清空监听、`inject` disposer 对已摘除项为 no-op），但未加断言；若后续需要在「重复调用 disposer」上加契约，应另开票。
- `registrations.set(ctx, registry)` 现在每次调用都会写一次（命中既有 Map 时为同值写入），是为让闭包捕获 `const` 而做的形状调整，无语义变化。
