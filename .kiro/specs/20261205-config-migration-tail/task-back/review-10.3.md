---
STATUS: APPROVED
TASK: 10.3
REVIEWER: lead
---

# 评审：10.3 dsh-cost-panel 与 dsh-figma-mcp 版本 lockstep

## 结论

APPROVED（附 1 处已知假阳性裁决）。两包五处版本对齐、`CLIENT_INFO.version` 同步、文档归零；`check:repo` 唯一红点是 `R-1-CM-RT-14` 的**误报**，不是本票缺陷。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 版本 | `node -e require('./packages/<pkg>/package.json').version` | cost-panel **0.14.0**、figma-mcp **0.6.0** |
| 五处一致 | 回执日志 + 抽查 | 五处逐字相同 |
| 运行期版本 | `grep CLIENT_INFO` | `0.6.0`，与包版本一致 |
| 根 README 展示位 | 回执 | 卡头举例 v0.14.0 已同步；沿革位未动 |
| 文档归零 | 四份文档禁词 | 各 0 |
| 两包测试 | `pnpm -C … test` | cost-panel 2069、figma-mcp 487（与基线一致） |

## 裁决：`R-1-CM-RT-14` 的 1 处红是假阳性

**事实**：`packages/dsh-figma-mcp/src/shared/config.ts:69` 的 `BRIDGE_VERSION = '0.6.0'` 是**上游 `@figwright/mcp` 的版本**，与 figma-mcp 自己的版本号撞了数（升级前 0.5.0 不撞）。

**为什么是假阳性**：条款 `R-1-CM-RT-14` 说的是「凡对外暴露**版本常量**的包，`src/version.ts` 是该常量的唯一出口」——语义上指本包插件版本；`check-repo.mjs:1979-1984` 的实现只判「`export const X = '<package.json.version>'`」这一形态，没有区分「本包版本」与「上游依赖版本」。判据自己的注释里都写了「数据格式版本号（缓存格式、manifest 版本）不是插件版本常量」，说明豁免意图存在、实现没有落地。

**为什么不就地修**：
- 改成从 `BRIDGE_PLUGIN_RELEASE_URL` 派生是「为过判据而改实现」，会把一个事实常量变成拼接产物——10.3 否决得对，我也否决；
- 移文件无效（判据扫包内全部 `src`）；
- 改 `scripts/check-repo.mjs` 属规则面，按仓规「规则面改动单独立项」，不得与功能票混做。

**处理**：接受本票 `check:repo` 记 1 处红，并把它作为**规则面待办**登记（判据收窄为「本包插件版本常量」，排除上游/依赖版本）。11.2 票面的「`check:repo` 全绿」一句按此就地改写为「除该 1 处假阳性外全绿，且带票号」。

## 遗留

- 规则面待办：`R-1-CM-RT-14` 判据与条款语义对齐（排除上游依赖版本常量）。这条不修，任何包的「上游版本 == 包版本」都会误红。
- 10.4 已完成；11.1 并行进行中。
