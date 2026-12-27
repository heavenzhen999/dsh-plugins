---
STATUS: APPROVED
TASK: 6.1
REVIEWER: lead
---

# 评审：6.1 dsh-ui-plus 测试改写

## 结论

APPROVED。14 文件 / 213 用例全绿（改前 24 红），禁词 0 命中。这一票最实质的变化是把「保存载荷」从读状态改成读**写入计划**，需求 3.5 / 3.6 因此变成可观测事实。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 本包测试 | `pnpm -C packages/dsh-ui-plus test` | **RC=0**，`Test Files 14 passed (14)`、`Tests 213 passed (213)` |
| 本包 typecheck | `pnpm -C packages/dsh-ui-plus typecheck` | **RC=0** |
| 禁词零命中 | 8 组禁词 grep `packages/dsh-ui-plus/tests` | **0 行** |
| 依赖面 | `package.json` devDependencies | 无 `@testing-library/*`（改用 `react-dom/client` + `act` 手写驱动），与既有形态一致 |
| 改动面 | `git diff --stat -- packages/dsh-ui-plus/tests` | 6 文件；`register.spec.ts` / `smoke.spec.ts` / `locales.spec.ts` / `stubs/*` 为本票，`ui-plus-settings-card.spec.tsx` 的改动静止于 3.1 |

## 审查要点

1. **「写入计划」断言是本票最关键的设计**。需求 3.5 要求「未编辑启用字段时保存载荷里 `enabled` 出现 0 次」，旧测试只能看到「保存后取值相等」，看不到载荷形态。新用例让替身 scope 记录每次 `mutate(ops)` 的原样入参，再断言 `paths` 不含 `enabled`、`ops[0]` 逐字等于 `[{ op:'set', path:['modelBadge'], value:'never' }]`；编辑过的分支两向各跑一遍（true→false / false→true），证明写入的是草稿而不是写死常量。这正是「可观测的正确性」而不是「看起来对」。
2. **注册用例从「假 ctx 断言 meta」升级为「真注册 + 真渲染」**。旧用例断言的是 `registerUiPlusSettingsCard` 往哪写 meta，新用例走真实 `registerSettingsCard`，把注册出来的整页真渲染到 jsdom —— 于是「两行齐出 / 下拉三选项 / 开关形态 / 复位按草稿判禁用 / 无徽章节点」这些界面断言与注册面断言在同一棵树里成立，不必两边各写一套替身。
3. **「缺 `configForms` 仍注册」与 4.2 的实现口径对齐**。旧口径「取不到 scope 即 fail-open 不注册」是聚合时代的写法；4.2 改成恒注册、页面走默认值回退。smoke 与 register 两处都翻了面，且仍保留「不抛错」的保底断言。
4. **替身补 `SettingsFormModel` / `SettingsForm` 而非绕过**。用例要真渲染整页就绕不开表单模型；替身按官方草稿语义实现（编辑只入草稿、save 才 mutate、非法草稿阻塞保存），另有 `ui-primitives.spec.ts` 自检替身本身——替身有自检，才能证明它的行为不是为测试编出来的。
5. **字面量锚点**：包名与命名空间在断言里写字面量（`'@heavenzhen999/dsh-ui-plus'` / `'heavenzhen999-dsh-ui-plus'`），另有常量一致性断言钉住。理由与 6.2 相同：拿常量断言常量，需求 1.4 的「逐字相同」就无人守。

## 遗留与派生

- **派生票 7.6**：本票疑点 1 属实且是本次迁移新增代码的缺陷——`registerBundleConfigPage` 首调返回外层包装、同包重复调用却返回内层 `inject` 的 disposer；二次注销不清 map、不 dispose 模型，之后重新注册会命中陈旧条目而不再注入。已开票 7.6 收口（补「两次调用返回同一函数引用」与「dispose 后可重新注入」两条用例）。
- `smoke.spec.ts` 的注入白名单等式对注册顺序敏感（`[会话头槽, 按包配置槽]`），顺序变化会红而失败原因与「零注入旧槽」无关；与 6.2 同类的轻微脆弱测试，不阻塞。
- `pnpm check:repo` 此刻 22 处红：20 处是共享包 `README.md` 使用方清单未随迁移重算（`R-2-CM-SHARE-4`，归 10.2 并已补票面），2 处是 prompt-hub 与 git-worktree 两张卡函数体逐字相同（`R-2-CM-SHARE-1`，已开票 7.5）。两条都不是本票遗留。
