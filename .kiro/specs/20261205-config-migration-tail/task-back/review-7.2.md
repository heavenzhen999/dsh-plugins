---
STATUS: APPROVED
TASK: 7.2
REVIEWER: lead
---

# 评审：7.2 dsh-cost-panel 组合入口去掉默认值兜底

## 结论

APPROVED。默认值收敛到 schema 一处，`defaultConfig` 与同族的 `defaultRow()` 一并消失；与 7.3 同口径（schemastery 无 `.parse`，改 `ConfigSchema({})`）。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 本包测试 | `pnpm -C packages/dsh-cost-panel test` | **RC=0**，`Test Files 82 passed (82)`、`Tests 2067 passed (2067)`（基线 2065，净 +2） |
| 本包 typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | **RC=0** |
| `defaultConfig` 归零 | `grep -rn defaultConfig packages/dsh-cost-panel/src` | **0 行** |
| 受影响用例 | 回执逐条 | `apply.spec.ts` +2（未传 config 的行为 + 源码扫描）；`scaffold.spec.ts` 导出断言反转为「不再导出」；`config.spec.ts` 改看 schema 缺省 |

## 审查要点

1. **`defaultRow()` 一并删除是对的，票面没点名但同属一类**。它和 `defaultConfig` 都是「schema 之外的默认值常量」，只删后者会留下另一半真源。删除后 `behaviors/config.ts` 只剩 `providerRow()` 与 `Config`，职责变干净。
2. **票面 `.parse` 不成立已在上一票定性，本票复现同一结论**：schemastery 3.18.4 的 schema 是可调用对象，`.parse` 实测抛 `TypeError`。两个包因此写法一致（`ConfigSchema({})`），不存在口径分裂。
3. **`config.spec.ts` 的改法保住了判定力**：默认值断言不再读 `defaultConfig`，而是读 schema 自己的原始输出（`schemaDefaults()`），「未声明键」这种边界仍能被判出来——不是把断言改成「读什么算什么」。
4. **新增的源码扫描用例是防回潮装置**：断言 `apply` 用 `ConfigSchema(config ?? {})`、`src` 内 `defaultConfig` 零命中。默认值双真源是那种「半年后被人顺手加回来、没有任何用例变红」的债，只有源码级断言挡得住。
5. **边界守得住**：`src/routes/state.ts` 未动（7.4 的作业面），`lib/index.js` 旧产物未重建（11.2 的 `pnpm -r build` 之后消失）。

## 遗留

- 规则面：`R-1-HS-CFG-1` / `-5` 条款与 `scripts/check-repo.mjs` 的示范名仍含 `defaultConfig`，待独立规则面 spec 修订（与本 spec 的 7.3 同一条）。
- 7.4 已在派发中；8.1 并行进行。
