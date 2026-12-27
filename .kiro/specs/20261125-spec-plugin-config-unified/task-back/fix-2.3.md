# 票 2.3 整改回执（CFG-7 – CFG-10）

**复核输入**：`task-back/review-2.3.md`（verdict NEEDS_WORK，2 条硬伤，均在 CFG-9 同一条正文）
**整改方式**：同一文件同一节**就地改写原文**，不追加新条款、不改动 A / B 组与抬头
**结果**：READY_FOR_REVIEW（第二轮）

## 一、两条硬伤的改法与依据

### 硬伤 1 · CFG-9 写了「字段间距等于 `.field` 的 `padding` 声明」

**改法**（`:106`）：删掉「与字段间距」，改写为「字段容器的纵向内衬等于 `.field` 的 `padding` 声明，相邻字段之间的间隙由两侧字段容器各自的纵向内衬与分隔线共同形成、不另设间距取值」。

**依据**（我自己在宿主包里重跑）：

```text
$ awk '/^\.field \{/,/^\}/' …/lib/settings-form/fields.module.css
.field { display: flex; flex-direction: column; gap: 6px; padding: 12px 0; }
$ awk '/^\.field \+ \.field \{/,/^\}/' …/lib/settings-form/fields.module.css
.field + .field { border-top: 0.5px solid var(--dsw-alias-border-l2); }
```

相邻两字段的纵向间隙 = 上字段的 `padding` 底 + 下字段的 `padding` 顶 + 一条分隔线，**不等于** `padding` 声明这一个值。照批准文判宿主自己的合规结构就是「间距 ≠ padding 声明」，属必误报。原 `:112` 的比对项清单里也确实没有「间距」项——条款写了强制项、判定方式不判，与 2.2 硬伤 3 同类。改后条款只保留两侧内衬与分隔线两项，判定方式无需加项。

### 硬伤 2 · 多行文本「内衬等于 `.input` 的同名声明」

**改法**（`:106` / `:112`）：多行文本的排除面从「不取高度」扩到「不取高度与纵向内衬」，比对项改为横向内衬；排除理由写进条款。

**依据**：

```text
$ awk '/^\.input \{/,/^\}/' …/lib/settings-form/fields.module.css
.input { height: 34px; padding: 0 12px; border: 0.5px solid …; border-radius: var(--dsw-radius-md); font-size: 13px; }
```

`.input` 的纵向内衬是 0，靠固定高度把单行文字居中；多行已不比高度，再要求纵向内衬 0，文字会贴住上边框。任何加了下内衬的合理实现都落进「不等即违规」，属必误报。

## 二、顺带采纳的两条建议

1. **判定方式加「含控件节点上的内联样式」**（`:112`）。条款判的是「包内字段样式与宿主同名声明不等」，而本仓现存的取值恰恰大量写在**内联样式对象**里：共享 `Select` 触发器 `select.tsx:57/66/71` 写 `height: 36`、`padding: '0 14px'`、`fontSize: 14`，与宿主 `.input` 的 34px / 12px / 13px 全部不等。原判定方式只说「控件样式里的同名属性声明」，读成只扫 CSS 文件就会漏掉这一处——判据比条款窄，属判定面缺口，一并补上。
2. **CFG-7 判定方式删掉「且不是只读展示项的」限定**（`:86`）。原句是「字段声明为可写且不是只读展示项的，断言渲染出可编辑控件节点」，这个限定会让**可写字段被渲染成只读展示**正好落出判定面：它仍属八种之内的形态，第一个判据（八种之外零命中）抓不到，第二个判据又被限定词挡住。改为「字段声明为可写的，断言渲染出可编辑控件节点（不是纯文本取值，也不是只读展示）」。

## 三、补进实测依据的三类读数

复核指出 CFG-7 的实测依据漏记了现行「八种之外」的实例，迁移时只读实测依据会漏掉必须换形态的控件。已在 `:88` 补记并逐项复核：

```text
$ grep -rn 'type="range"' packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx
249:            type="range"                 # 音量调节用滑块
$ sed -n '335,341p' 同上
                    type="file" … hidden  # 音频文件选择用隐藏的文件选择
$ grep -n 'SegmentedControl' packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx
22:import { SegmentedControl, Switch } from '@deepseek-ai/dsh-client-ui-primitives'
94:        <SegmentedControl<ModelBadgeMode>  # 三选一，取值域是有限集合，双重违规
```

三类分别触「滑块」「文件选择」「分段控件」三条违规形态；`ModelBadgeMode` 那处还同时触「有限集合必用下拉」。

## 四、复核回执里其余建议的处理

| 建议 | 处理 | 理由 |
|---|---|---|
| 判定方式取项按形态列全 | 未采纳 | 现清单已按「单行/数字/下拉」「多行」「布尔与勾选」三组列项；再细分到每个属性会把判据写成表格，判定面不变 |
| 「配置字段区终点」补锚节点 | 未采纳，转入收口 | 条款已把「配置字段区」定义为「承载配置项节点的区域」，在渲染树里其终点是容器末尾，属可判；若收口时确有歧义再补 |
| `:86`「不是只读展示项」歧义 | **已采纳** | 见第二节第 2 条 |
| CFG-9 提取面漏内联样式 | **已采纳** | 见第二节第 1 条 |
| `:114` 读数口径可漂移 | 未采纳，转入收口 | 与 A / B 组同风格，`docs/规范维护.md` §6.7 收口时统一改 |
| requirements 5.4 字面与 design CFG-9 冲突 | 未采纳，转入收口票 | 属需求与设计的口径对齐，不在本票边界内 |
| 回执措辞不实（「票面提示的三态布尔」） | **已就地改正** | 票面确无此提示，`impl-2.3.md` 第四节第 1 条已改写；结论（不臆造第三态）不变 |

## 五、自验

```text
$ awk '/R-2-CL-CFG-9 /,/R-2-CL-CFG-10 /' docs/standards/2-client-配置项形态.md | grep -cE '[0-9]+(px|rem)'
0
$ git diff --numstat
88	0	"docs/standards/2-client-配置项形态.md"
$ grep -nE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md | wc -l
10
$ grep -nE '\.kiro|tasks\.md|design\.md|需求 ?[0-9]|_Requirements|按设计|按 spec' docs/standards/2-client-配置项形态.md
（无输出，RC=1）
```

六处改动全部是同节内的等量替换，行数不变（整改前后均 `88 0`），无删除行，A / B 组与抬头零改动。`pnpm check:standards` 仍只报 1 条（主题文件未在 `docs/standards/README.md` §1 登记，归 3.1）。
