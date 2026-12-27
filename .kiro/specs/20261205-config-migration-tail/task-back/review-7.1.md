---
STATUS: APPROVED
TASK: 7.1
REVIEWER: lead
---

# 评审：7.1 dsh-session-notification 命名空间单一常量

## 结论

APPROVED。首选方案（接口计算属性键 `[NS]`）在本仓 TS 5.7 下可用，且做了负向验证；命名空间字面量在 `src` 内只剩 `NS` 本体一处。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 本包测试 | `pnpm -C packages/dsh-session-notification test` | **RC=0**，`Test Files 18 passed (18)`、`Tests 261 passed (261)`（基线 260，+1 文件） |
| 本包 typecheck | `pnpm -C packages/dsh-session-notification typecheck` | **RC=0** |
| 字面量归零 | `grep -rn 'heavenzhen999-dsh-session-notification' packages/dsh-session-notification/src` | **1 命中**，仅 `i18n/index.ts:34` 的 `export const NS = ...` |
| 声明增强 | 读 `src/client/index.ts` diff | `[NS]: NotificationsKey`；三处注释的字面量已就地删去，保留「命名空间 = profile 条目 id」语义 |
| 反证 | 回执记录：把键临时改成 `'wrong-namespace'` | `RC=2`（TS2339 键缺失 + TS2322 值类型漂移），随后逐字还原 |

## 审查要点

1. **计算属性键在声明增强里成立，且有产物级验证**。不只是 `tsc --noEmit` 过——回执还验了 `tsconfig.build.json` 的产出仍保留 `import { NS }` 与 `[NS]: NotificationsKey`，说明消费方拿到的 `.d.ts` 能解析。少了这一步，「本地编过、发出去编不过」的风险不会被发现。
2. **负向验证说明这条断言有鉴别力**。把键改成错值后同时报 TS2339（键不存在）与 TS2322（值类型不匹配），两种漂移都被抓住；正例通过本身不能证明断言有效。
3. **注释是「就地改写」而不是删光**。「NS 恒等于 profile 条目 id（见 cordis.patch.yml）」这类仍有信息量的事实保留下来，被删的只是重复的字面量抄写。这与仓内「同一事实不得新旧并存」的口径一致。
4. **维护约束值得记住**：`NS` 必须保持无类型注解的 `const`，否则 `[NS]` 会退化成 `string` 而编不过——这条约束本身就是「命名空间不被放宽」的守卫，回执已写明。

## 遗留

- `tests/client/client-inject.spec.ts` 保留字面量是**有意的**：它断言的是「常量与字面量一致」，否则常量漂移测不出来。不在本票判据（`src`）内，不动。
- 7.2 / 7.3 仍在进行；8.1 / 8.2 未开始。
