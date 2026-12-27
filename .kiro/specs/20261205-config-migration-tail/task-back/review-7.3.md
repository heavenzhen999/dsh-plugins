---
STATUS: APPROVED
TASK: 7.3
REVIEWER: lead
---

# 评审：7.3 dsh-figma-mcp 组合入口去掉默认值兜底

## 结论

APPROVED。票面写的 `ConfigSchema.parse(...)` 在本包不成立（schemastery 的 schema 是可调用对象、无 `.parse`），实现改用 `ConfigSchema({})`，与 `dsh-open-design-mcp` 的既有先例同形，已由回执标注并被我采纳。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 本包测试 | `pnpm -C packages/dsh-figma-mcp test` | **RC=0**，`Test Files 19 passed (19)`、`Tests 476 passed (476)`（基线 475，净 +1：删 1 加 2） |
| 本包 typecheck | `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=0** |
| `defaultConfig` 归零 | `grep -rn defaultConfig packages/dsh-figma-mcp/src` | **0 行** |
| 先例核对 | 读 `dsh-open-design-mcp/src/behaviors/assembly.ts:85` | `config ?? ConfigSchema({})`，同形 |
| 改动面 | `git diff` on `src/index.ts` / `src/behaviors/config.ts` | `defaultConfig` 导出删除、入口改 `ConfigSchema({})`、JSDoc 与 `apply` 注释同步 |

## 审查要点

1. **票面的 `.parse` 是 zod 惯性，schemastery 没有**。该包 `import z from '@deepseek-ai/schemastery'`，schema 本身可调用（`ConfigSchema({})` 即校验+补默认值）。强行凑 `.parse` 只会绕路。判定依据不是「票面怎么写」而是「这个 schema 怎么用」，且仓内已有同形先例——这条口径我接受，并在 review 里留档，避免下一位实现者再按票面字面写法踩一次。
2. **默认值现在只有一个落点**：`behaviors/config.ts` 的 `.default(CONFIG_DEFAULTS.enabled)`。删掉 `defaultConfig` 后，「未传 config」的取值路径变成 `{}` → schema 补默认 → `enabled: false`，与显式传默认值同形，行为不变（有专测钉住「未传 config 时不造桥、不注册工具、2 条路由照常」）。
3. **新增源码级用例是防回潮的关键**：一条断言入口写的是 `ConfigSchema({})`、两文件零 `defaultConfig`。没有这条，下次有人「顺手」把兜底加回来不会有任何用例变红——默认值双真源正是这类悄悄长回来的债。
4. **规则面残余已识别，不越界**：`docs/standards/1-host-配置与设置.md` 的 `R-1-HS-CFG-1` / `-5` 文本仍把 `defaultConfig` 当合法落点。这属规则面，按仓规「规则面改动单独立项」，本 spec 不动它，记入收尾待办。
5. **`lib/index.js` 旧产物里仍有 `defaultConfig`**：构建产物 gitignored，11.2 的 `pnpm -r build` 之后自然消失；本票只判 `src` 是对的。

## 遗留

- 规则面：`R-1-HS-CFG-1` / `-5` 的 `defaultConfig` 措辞待独立规则面 spec 修订（本 spec 范围外，已在收尾清单标记）。
- 7.2（cost-panel）仍在进行；若该包 schema 是 zod 系（有 `.parse`），两包写法会不同——那是各自的 schema 库差异，不是口径分裂，验收按「默认值单一落点 + 行为不变」判。
