---
STATUS: DONE
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.md
---

## 变更摘要
- 只改 `docs/projects/配置页整包配置槽契约.md` 第 10 行的落位子句：`渲染在**包详情页描述与行列表之间**` → `由宿主渲染在包详情页 Settings 页签、Components 之前`（落位措辞改为 C1）。
- 同一行保留：槽 key `plugins.bundle.config`、适用对象清单（第 12 行）、「配置页只有一级，没有第二种入口」结论；第 13 行「其余文档不得复述本文，只链接本文」原样未动。
- 判据读数：旧句（`描述与行列表之间`/`简介与行列表之间`）改前 1 / 改后 0；新句 `Settings 页签、Components 之前` 改前 0 / 改后 1。
- `git diff` 仅 1 处 `-`/`+` 行、无其它行变化。

## 证据明细
RED（改前，`grep -nE '描述与行列表之间|简介与行列表之间|Settings 页签、Components 之前' docs/projects/配置页整包配置槽契约.md`）：
```
10:宿主按包提供一个配置页槽 `plugins.bundle.config`，渲染在**包详情页描述与行列表之间**；本仓 8 个插件包一律用这一个槽，配置页只有一级，没有第二种入口。
```
读数：旧句计数 1、新句计数 0。

GREEN（改后，同命令）：
```
10:宿主按包提供一个配置页槽 `plugins.bundle.config`，由宿主渲染在包详情页 Settings 页签、Components 之前；本仓 8 个插件包一律用这一个槽，配置页只有一级，没有第二种入口。
```
读数：`grep -cE '描述与行列表之间|简介与行列表之间'` = 0；`grep -c 'Settings 页签、Components 之前'` = 1；命中行号 = 10。

`git diff -- docs/projects/配置页整包配置槽契约.md`：RC=0，13 行（含文件头与 hunk 头），实质改动仅第 10 行一对 `-`/`+`。

未改：`.kiro/specs/**`（除本回执）、`tasks.md`、其它 docs 文件；未提交 git。
