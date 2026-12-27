---
STATUS: APPROVED
TASK: 5.2
REVIEWER: lead
---

# 评审：5.2 删除聚合面测试并收敛共享样式守卫

## 结论

APPROVED。共享包从「6 个文件必红」回到全绿（19 文件 / 240 用例），样式真源与守卫同形收敛到一份，裁决 D2 的悬空 JSDoc 已就地改写。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 共享包测试 | `pnpm -C packages/dsh-plugin-shared test` | **RC=0**，`Test Files 19 passed (19)`、`Tests 240 passed (240)` |
| 共享包 typecheck | `pnpm -C packages/dsh-plugin-shared typecheck` | **RC=0** |
| 4 个旧 spec 已删 | `test -e` 逐条 | 4 条全部 `gone` |
| 悬空引用清零 | `grep -n 'normalizeTarget\|pathKey\|statusOf\|PathWriterFace\|壳 chrome\|SettingsCardShell'` on `config-scope.ts` + `setting-row.tsx` | **0 行**（RC=1） |
| 槽名表实数 | `grep -c '^export const .*_SLOT'` 与取值 `sort -u` 计数 | 常量 **10** 条、互异值 **10** 个 → 断言 `toEqual(10)` 正确 |
| 边界 | `git status --porcelain` | 仅 shared 的 `tests/**` 4 删 2 改 + 5.1 遗留的 src 注释改动；无越界文件 |

## 审查要点

1. **去重计数 12 → 10 的推导成立**。5.1 时那条红读是 `11 ≠ 12`：旧 spec 仍列 12 项，两个已删常量解析为 `undefined`，`Set` 把两个 `undefined` 折成 1 个 → 11。删掉两项后 10 条常量两两不同，期望 10。这是改口径而非凑绿，且回执附了推导日志。
2. **样式守卫的收敛不是简单删断言**。原「shared 三份 CSS」的两条读文件 describe 随文件消失，但真源只剩一份这件事本身被补成了正向守卫（`src` 下 `.css` 清单必须恰好是 `client/components/setting-row.module.css`，`readdirSync` 递归实测），键集双向差集仍从两侧实测取集、不硬编码键名——防的是「多出第二份真源」和「导出了不存在的类名」两种腐化，不是把断言删空。
3. **`REQUIRED`（官方 `PluginCard` 几何基准）随卡壳删除是正确的**：它断言的 `border-radius: 16px` / `padding: 14px 16px` 属于已删的 `settings-card-shell.module.css`，保留会变成对不存在文件的断言。卡壳几何已由宿主 `plugins.bundle.config` 承担，本包不再需要几何基准。
4. **JSDoc 改写保住了语义**：`config-scope.ts` 删掉了「先经 `normalizeTarget` 展开再走 `pathKey`」的引用，但保留了「单段字段名与路径数组等价」「只有 `true` 是成功」「三级回落」这些判定语义；`rowStatusTextOf` 的 `@param t` 从「壳 chrome 的键」改为「须覆盖『已更新』『更新失败』两键」，与 `SHELL_KEY` 的实际用法一致。
5. **用例数对得上**：`238 − 13 + 11 + 4 = 240`（删 `slot-names` 13 条、加回 11 条；`shell-css` 由 3 变 4 条 per-module 断言）。这不是装饰性数字——它证明没有悄悄少跑用例。

## 遗留

- 五包 tests 与 3 处 src 注释 → 5.3（进行中）。
- ui-plus `badge.module.css` 注释 → 9.3。
- 共享包此刻全绿，但五包测试仍会因 5.3 未收口而红；全量绿要等到 6.x 与 7.x 之后。
