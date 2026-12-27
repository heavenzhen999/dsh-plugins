# impl-3.1 · 标准索引登记与阅读路径入口

## 改动范围

只改 `docs/standards/README.md`：§1 新增一行族登记、§2 新增一条阅读路径。未触碰标准正文、`docs/门禁规范.md`、`docs/todo/**`；未 `git add` / `commit` / `push`。

## 新增的 §1 行全文

```markdown
| `R-2-CL-CFG-` | `2-client-配置项形态.md` | 业务层 | client | `R-2-CL-CFG-1` – `R-2-CL-CFG-25` | 配置页落点与注册、复位与状态、字段形态与写入口、组件与样式、文案与 MCP 三段、凭据与运行期开关界面、稿子工艺 |
```

插在 `R-2-CL-SURFACE-` 行之后、`R-2-CL-FIGMA-` 行之前。说明列按七组（A 落点与注册 / B 复位与状态 / C 形态与写入 / D 组件与样式 / E 文案、MCP 三段与状态 / F 凭据、开关与运行期界面 / G 稿子工艺）概括，措辞与文件内 `###` 分组标题对应。

## 新增的 §2 条目全文

```markdown
**我要给插件做配置页**

1. `2-client-配置项形态.md` —— 全量（落点槽与 key、复位与状态、字段形态、层级与分组、文案与凭据、稿子工艺）
2. `2-client-设置卡与面板形态.md` —— 注册入口与注入面
```

插在「我要加或改一个设置项」之后、「我要往界面上挂一块东西」之前。

## 区间首末的实测来源

自验命令：

```
$ grep -nE '^## R-2-CL-CFG-[0-9]+' "docs/standards/2-client-配置项形态.md" | sed -n '1p;$p'
14:## R-2-CL-CFG-1 · 配置页一律落宿主按包配置槽
338:## R-2-CL-CFG-25 · 稿子工艺：底座不覆写共享类、施工表只写取值、页编号由简到繁
```

辅助计数：

```
$ grep -cE '^## R-2-CL-CFG-[0-9]+' "docs/standards/2-client-配置项形态.md"
25
```

即实际首条 `R-2-CL-CFG-1`、末条 `R-2-CL-CFG-25`，与索引行首末逐字一致。索引行首列为 `R-2-CL-CFG-`，与文件头部 `条款前缀：\`R-2-CL-CFG-\`` 一致，可被 `scripts/check-standards.mjs:27` 的解析式命中。

## 自验原文

### 自验 1：区间首末

```
$ grep -nE '^## R-2-CL-CFG-[0-9]+' docs/standards/2-client-配置项形态.md | sed -n '1p;$p'
14:## R-2-CL-CFG-1 · 配置页一律落宿主按包配置槽
338:## R-2-CL-CFG-25 · 稿子工艺：底座不覆写共享类、施工表只写取值、页编号由简到繁
```

### 自验 2：diff 只有两处新增

```
$ git diff -- docs/standards/README.md
diff --git a/docs/standards/README.md b/docs/standards/README.md
index cfb735f1..b9590ce6 100644
--- a/docs/standards/README.md
+++ b/docs/standards/README.md
@@ -37,6 +37,7 @@
 | `R-2-CM-SHARE-` | `2-common-跨包共享与复制.md` | 业务层 | common | `R-2-CM-SHARE-1` – `R-2-CM-SHARE-4` | 什么必须收进共享包、允许逐字镜像的例外、共享包出口面、新增共享能力的使用方清单 |
 | `R-2-CM-DEGRADE-` | `2-common-能力降级.md` | 业务层 | common | `R-2-CM-DEGRADE-1` – `R-2-CM-DEGRADE-3` | 可选能力缺失时的降级口径、降级的测试覆盖、不得伪造数据 |
 | `R-2-CL-SURFACE-` | `2-client-设置卡与面板形态.md` | 业务层 | client | `R-2-CL-SURFACE-1` – `R-2-CL-SURFACE-4` | 设置卡注册入口、注入面键名映射位置、卡序常量、面板与卡的边界 |
+| `R-2-CL-CFG-` | `2-client-配置项形态.md` | 业务层 | client | `R-2-CL-CFG-1` – `R-2-CL-CFG-25` | 配置页落点与注册、复位与状态、字段形态与写入口、组件与样式、文案与 MCP 三段、凭据与运行期开关界面、稿子工艺 |
 | `R-2-CL-FIGMA-` | `2-client-Figma设计稿.md` | 业务层 | client | `R-2-CL-FIGMA-1` – `R-2-CL-FIGMA-9` | 视觉基调、设计 Token、响应式标准、交付结构与命名、页面与组件清单、落稿配方、验收清单、与母文件的对应关系（人工核验族，无门禁） |
 | `R-2-CM-DEP-` | `2-common-包间依赖矩阵.md` | 业务层 | common | `R-2-CM-DEP-1` – `R-2-CM-DEP-3` | 包间依赖方向矩阵、版本 lockstep 点位、跨包联合改动 |
 
@@ -67,6 +68,11 @@
 2. `2-client-设置卡与面板形态.md` —— 卡的注册入口与注入面
 3. `1-client-locales与样式.md` —— 文案 key 与命名空间
 
+**我要给插件做配置页**
+
+1. `2-client-配置项形态.md` —— 全量（落点槽与 key、复位与状态、字段形态、层级与分组、文案与凭据、稿子工艺）
+2. `2-client-设置卡与面板形态.md` —— 注册入口与注入面
+
 **我要往界面上挂一块东西**
 
 1. `1-client-注册与槽位.md` —— 槽名常量、注册次数、注册汇合点、降级
```

只有一处 `+` 行（§1）与一组 `+` 行（§2 空行 + 标题 + 两条 + 空行），其余行内容未变。

### 自验 3：check:standards

```
$ pnpm check:standards > logs/standards-3-1.log 2>&1; echo RC=$?; tail -n 20 logs/standards-3-1.log
RC=0
$ node scripts/check-standards.mjs
check:standards通过（20 个族登记）
```

RC=0，摘要行族登记总数 20（登记前 19 族 + CFG 一族）。首次运行即通过，未出现任何失败项，故无「重跑一次」的第二份读数。

## 并发编辑说明

开工时 `git status --short` 显示 `docs/standards/2-client-配置项形态.md` 与 `docs/standards/2-client-设置卡与面板形态.md` 均处于 `M`（他人未提交改动）。本次 `check:standards` 在该状态下一次通过，未出现「未在标准索引登记」或其它失败项。由于并发代理只改条款句子、不改条数与编号，本次登记行所用首末值与实测一致；未修改这两份文件。

## 偏差清单

无。

model=deepseek-v4.1-flash
reasoning_effort=high
