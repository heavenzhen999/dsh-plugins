---
STATUS: APPROVED
TASK: 6.2
REVIEWER: lead
---

# 评审：6.2 dsh-prompt-hub 测试改写

## 结论

APPROVED。21 文件 / 553 用例全绿，禁词 0 命中，旧口径「缺配置服务则设置卡跳过」已按 4.2 的实现翻面。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 本包测试 | `pnpm -C packages/dsh-prompt-hub test` | **RC=0**，`Test Files 21 passed (21)`、`Tests 553 passed (553)` |
| 本包 typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | **RC=0** |
| 禁词零命中 | 8 组禁词 grep `packages/dsh-prompt-hub/tests` | **0 行** |
| 改动面 | `git diff --stat -- packages/dsh-prompt-hub/tests` | `index.spec.ts` + `stubs/ui-primitives.ts` 为本票改动；`prompt-hub-settings-card.spec.tsx` 的改动静止于 3.2 |

## 审查要点

1. **「缺配置服务」用例翻面是对的**。4.2 已把注册从「取得到 `configForms` 才注册」改成「恒注册到按包配置槽、页面按字段默认值成页」，旧断言「设置卡跳过」守的是已废除的口径。翻面后还留了一条负向保底（不抛错），没有把用例改成「什么都不断言」。
2. **「字面量 + 常量一致性」双断言是这套测试里最值得留的一处设计**。卡断言里的包名 `'@heavenzhen999/dsh-prompt-hub'` 与 `locale` 写成字面量，另外用 `expect(PLUGIN_PACKAGE_NAME).toBe(PACKAGE_NAME)` 钉常量与字面量一致——这样常量漂移时测试才红。反过来若断言直接引用 `PLUGIN_PACKAGE_NAME`，等于拿常量断言常量，需求 1.4 的「逐字相同」就没人守了。
3. **「注册项恰三键」靠替身的可选键实现**。原替身把 `id` / `order` 收成 `String(undefined)` / `undefined`，`toEqual` 会忽略 `undefined` 值键，等式就失去鉴别力；改成「只收真实带上的位」后，多带任何键都会让 `toEqual` 红。这是替身层的正确修法，不是给测试开洞。
4. **`SettingsFormModel` 替身补齐**。13 条红（`SettingsFormModel is not a constructor`）的根因是 stub 缺类，实现按 cost-panel 同名替身逐字搬运；这是 4.2 交接时预告过的第 1 项。替身复制在 tests 面是可接受成本（不同包各自成树），但它是第二份真源——见遗留。
5. **白名单等式取代 `CONFIG_SLOTS` 三槽集合**。原来的「配置类槽合计恰一条」要枚举三个槽名，迁移后少一个；白名单等式直接锁「存活条目只有按包配置槽 + 按钮槽两条」，比枚举更强，也不再需要维护那个集合。

## 遗留

- 并存校验里 `toEqual([PLUGINS_BUNDLE_CONFIG_SLOT, CONVERSATION_INPUT_LEFT_SLOT])` 对注册顺序敏感：将来只要改 `apply` 里两步的先后，用例就会红，而失败原因与「配置项只在一处」无关。建议后续把这条改成顺序无关的比较（排序或集合），**不阻塞本票**——它此刻守的行为是对的。
- `tests/stubs/ui-primitives.ts` 的 `SettingsFormModel` 替身与 cost-panel 那份同形（212 行）。两包各自持有是既有形态；若后续第三包也要，应抽共享测试基建，而不是再复制一份。
- ui-plus 的同一批改写（6.1）仍在进行。
