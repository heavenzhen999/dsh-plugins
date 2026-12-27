---
STATUS: APPROVED
TASK: 10.2
REVIEWER: lead
---

# 评审：10.2 dsh-plugin-shared 版本 lockstep

## 结论

APPROVED。`check:repo` 从 18 处 SHARE-4 走到**全绿 RC=0**（23 段 / 9 包），版本三处 0.4.0 逐字相同，文档内已删符号归零。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 全仓门禁 | `pnpm check:repo` | **RC=0**，「扫描 23 段 / 9 包」 |
| 共享包测试 | `pnpm -C packages/dsh-plugin-shared test` | **RC=0**，`Tests 249 passed (249)` |
| 版本三处 | `grep -c '0.4.0'` | `package.json` / `README.md` / `docs/limits/plugin-shared.md` 各 **1** |
| 已删符号 | `grep -c` on 两份文档 | **各 0** |
| 清单重算 | 回执 + `logs/impl-10.2-table-body.md` | 55 个值导出，消费包列由 `scripts/lib/share-scan.mjs` 与判据同源算出，非手写 |

## 审查要点

1. **清单重算用判据同源的脚本，不用手写**。`R-2-CM-SHARE-4` 判的就是「清单声明 vs 实际 import」，手写表格等于拿人眼当判据；回执用 `valueExportNames` + `sharedImportMap` 生成表体，这一步把「改完可能又对不上」的概率压到最低——最终 18 → 0 也印证了。
2. **`SettingRow` / `classes` 保留行登记「无 / —」是对的**。SHARE-4 要求每个值导出都在清单里有登记，直接删行会变成「导出未登记」的新违规。零消费的正确表达是「登记为 `—`」，不是删掉这一行。
3. **`docs/limits` 的守卫引用没有编造**。原文引用的 `settings-card-shell.spec.tsx` 已随 5.x 删除，现在没有等价守卫；回执如实写成「须人工复核」，而不是指一个不存在的用例文件。文档里的死引用是这仓最容易累积的垃圾。
4. **聚合期的三条限制被替换而不是删除**：list 槽席位时序、dispose 级联、Tab 文案归属——这三条随聚合层消失而失效，但 keyed 槽 `plugins.bundle.config` 的重复注册语义顶上来了。这是「就地改写」而非「删掉了事」。
5. **10.5 票面的一处错数已就地修正**：票面写「共享样式份数表述与实际两份一致」，实际 `src` 下只有一份 `.module.css`，且 `shell-css-consistency.spec.ts` 钉死这一份。改为「一份」——这份 spec 里同一处数已经被改过两次（三份 → 两份 → 一份），说明「删聚合层会不会少一份样式」这类推理很容易错一位，必须以实测为准。

## 遗留

- 共享包的 `SettingRow` 与 `classes` 命名空间零消费但仍挂在导出面上（见 9.8 遗留）。它们现在在 README 清单里登记为 `—`，属于「公开但没人用」的面——是否整体删除属另一轮清理。
- 10.3 / 10.4 随后派发。
