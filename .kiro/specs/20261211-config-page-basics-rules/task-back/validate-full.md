# 规则面收口验证证据

RC=1；失败清单=1 项（`check:repo` → spec 段：`.kiro/specs/20261211-config-page-basics/spec.json: 缺少 spec.json`）

## 一、套件读数

`pnpm check:all`：**9 项中 8 通过、1 失败**

- ok：`lint` / `fmt:check` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build`
- FAIL：`check:repo` —— 唯一 1 处，来自功能面 spec 目录（只落 `brief.md`、尚未 `spec-init`），属本 spec 的 Out of Boundary

单项读数：

| 检查 | RC | 读数 |
| --- | --- | --- |
| `node scripts/check-standards.mjs` | 0 | 19 族 / 145 条（改前 144）/ 31 条规则登记 |
| `node scripts/check-gate.mjs` | 0 | 9 步骤 |
| `node scripts/check-repo.mjs spec` | 1 | 1 处：功能面目录缺 `spec.json` |

## 二、需求覆盖矩阵（21/21）

| 需求 | 条款位 | 状态 |
| --- | --- | --- |
| 1.1 | `CFG-1` 条款：两处按包配置槽、同项不并存 | 满足 |
| 1.2 | `CFG-1` 条款：只在包详情页内、二级页禁；违规形态 | 满足 |
| 1.3 | `CFG-1` 二级入口禁 + `CFG-3`「注册入口只有一级」 | 满足 |
| 1.4 | `CFG-1` 条款：字段 / 验证段 / 状态段 / 说明块同一页面级容器 | 满足 |
| 2.1 | `CFG-14` 条款：控件在头行之后、不与标签同行 | 满足 |
| 2.2 | `CFG-14` 头行只两节点 + 三盒右缘；`DESIGN-7` ③ | 满足 |
| 2.3 | `DESIGN-7`：头行高 = 宿主 `Button` `sm` 声明（28） | 满足 |
| 2.4 | `CFG-14` 条款段 + 违规形态两条 | 满足 |
| 2.5 | `DESIGN-10`：轨道与滑块两处例外 | 满足 |
| 3.1 | `CFG-24` 条款：拆两处、只写动作词 | 满足 |
| 3.2 | `CFG-24` 违规形态：含对象名 / 状态词即违规 | 满足 |
| 3.3 | `CFG-24`：一行一个动作按钮、按钮内不承载状态 | 满足 |
| 3.4 | `CFG-24` 条款末：与 `-19` 的页类分工；`-19` 零 diff | 满足 |
| 4.1 | `docs/standards/README.md` §1：区间 `-1`–`-24`、主题补「操作行」 | 满足 |
| 4.2 | `20261207-figma-two-level/design.md` 第 2 行注记（取代 + 保留两处指认） | 满足 |
| 4.3 | 六条条款块小节结构齐（S3 首句「人工判定。」、S4 机械条款零） | 满足 |
| 4.4 | 条款数 23→24、编号落族尾、索引区间一致（S2 RC=0） | 满足 |
| 5.1 | `R-2-CL-CFG-13` 块与 HEAD 逐字相同 | 满足 |
| 5.2 | `R-2-CL-CFG-19` 块与 HEAD 逐字相同 | 满足 |
| 5.3 | `R-2-CL-CFG-15` / `-9` / `-11` 三块与 HEAD 逐字相同 | 满足 |
| 5.4 | `git diff -- scripts/ packages/` 零行 | 满足 |

## 三、文本回归

- 改动面：4 个文件（`2-client-配置页形态.md` / `2-client-设计稿.md` / `README.md` / `20261207/design.md`）
- 条款面变更：恰好 `R-2-CL-CFG-1` / `-3` / `-14` / 新增 `-24`
- 保护面：`-9` / `-11` / `-13` / `-15` / `-19` 五块零命中
- `git diff -- scripts/ packages/`：0 行
- 条款总数：23 → 24

## 四、跨任务一致性与设计对齐

- design.md 的 C1–C8 均在产物中有落点：C1→`CFG-1`、C2→`CFG-3`、C3→`CFG-14`、C4→`CFG-24`、C5→`DESIGN-7`、C6→`DESIGN-10`、C7→README 行、C8→20261207 注记
- 判据分工无矛盾：`CFG-14` 判归属、`DESIGN-7` 判几何读数；`CFG-24` 判行内、`-19` 判页内三段
- 索引区间与 `-24` 同批落库，S2 零命中

## 五、结论

**MANUAL_VERIFY_REQUIRED**——本 spec 面的三项门禁与文本回归全绿；唯一红点在边界之外：功能面 spec 尚未 `spec-init`，`spec` 段因此缺 `spec.json`。解除条件：功能面 spec 完成 `/kiro-spec-init` 后重跑 `pnpm check:all`。不把这一处算作规则面的缺陷，也不以「其余 8 项通过」替代说明。

RC=1
