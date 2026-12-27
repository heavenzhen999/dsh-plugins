# 任务 5.2 完成断言 · 本 feature 是否可交付

- 任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 5.2
- 用例：`FEATURE_GO`（本 feature 可交付）
- 结论：**`MANUAL_VERIFY_REQUIRED`（`FEATURE_GO` 不成立）**
- 缺的要件：**部署后逐屏观感对照**（`ui-design-gate.md` §八，需装进真实宿主）、**运行时冒烟**（本机无 `dsh` CLI，`pnpm smoke` 的 `ensureDshCli` 会直接 fail）、**4 条 AC 的宿主/上游承接**（6.1 / 7.3 / 7.5 / 8.5，逐条归属见 §3）、**D-04（`settings-field-row.module.css` 未落地，规则面/另立 spec）**

## 1 新鲜证据核对

「证据产生之后代码无改动」逐项核（mtime 与顺序）：

| 项 | 读数 |
| --- | --- |
| 最后一次源码改动 | `packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.tsx`，mtime `22:40:42` |
| 最后一次用例改动 | `packages/dsh-cost-panel/tests/client/components/panels/instance-strip-card.spec.tsx`，mtime `22:35:52` |
| 全量套件证据 | `task-back/logs/validate-full.log`，起跑 `22:44:02`、落盘 `22:44:50`（晚于上面两处 mtime） |
| 此后改了什么 | 只有文档与评审：`.kiro/specs/**` 下的 `validate-full.md`、`ui-design.md:31`、`design.md:180`、评审文件，以及 `docs/todo/20261203-配置页迁移差异.md`（差异簿在 `docs/todo/`，不在 spec 目录）——没有 `src/**` / `tests/**` / `scripts/**` |

结论：本文件与 5.1 读的是**同一次**全量运行（`RC=0`、9 包 / 268 文件 / 5698 条），不是各跑一次。

## 2 五要件逐项核对（每项一线证据）

| # | 要件 | 结论 | 一线证据 |
| --- | --- | --- | --- |
| 1 | 全量套件结果 | ✅ | `logs/validate-full.log` 首行 `RC=0 | 失败清单：无`，末行 `EXIT_CODE=0`；268 文件 / 5698 条（cost-panel 82/2065）；`review-5.1c.md` 独立复跑同读数（`review-5.1d.md` 复核时未再跑全量，复用该读数） |
| 2 | 运行时冒烟 | ❌ **缺** | `command -v dsh` 空；`scripts/smoke.mjs` 的 `ensureDshCli`（`scripts/plugin-local-shared.mjs:272-287`）在 CLI 缺席时直接 fail。本机无 dsh CLI，冒烟在本环境**不可执行** |
| 3 | 需求覆盖 | ⚠ 部分 | `validate-full.md` §1：13 组中满足 10 组；**4 条 AC 未满足**（6.1 / 7.3 / 7.5 / 8.5），承接面全在本 spec 之外（§3） |
| 4 | 跨任务集成 | ✅（1 处文档位缺口径） | `validate-full.md` §2 的 7 组契约（C1–C7）里 6 组三处同口径（C1 / C2 / C3 / C4 / C6 / C7）：保存入参不含启用字段、测试入参 = 草稿、字段行传草稿文本、四档映射唯一来源、槽 key = 包名且取数命名空间 = profile 条目 id、标签数=复位按钮数；**C5（空值口径）的文档位缺口径**——实现与用例同口径，条款文本待收口（`R-2-CL-CFG-16`，规则面）。该缺口不改变「本 spec 内无矛盾」的判定：矛盾在条款文本与实现之间，归属规则面 |
| 5 | 设计对齐 | ⚠ 部分 | `validate-full.md` §3：design 组件与契约 14 项，13 项有代码落点、**1 项未落地**（`settings-field-row.module.css`，D-04）；文档漂移 0 项（已收口） |

## 3 缺的要件与承担方（`MANUAL_VERIFY_REQUIRED` 的依据）

| 缺件 | 为什么本 spec 内闭不上 | 承担方 / 落点 |
| --- | --- | --- |
| 部署后逐屏观感对照（SC-02 / SC-03 / SC-07 / SC-13 / SC-14） | `ui-design-gate.md` §八 要求「插件装进宿主后按屏人工看图」，开发 worktree 里没有运行宿主与可截图界面 | 装进宿主后人工做一次；差异簿「逐屏结论」两节即对照清单 |
| 运行时冒烟 | 本机无 `dsh` CLI（`ensureDshCli` 硬前置）；冒烟**不在** `check:all` 里，只装了 node_modules 的环境本来就跑不了 | 在有 `dsh` CLI 的环境跑 `pnpm smoke`（`scripts/smoke.mjs`：临时 `DSH_HOME` + 零未激活条目判据） |
| 6.1 实例子项即时写 | 实例是 `configProviders` 数组元素，宿主 `validatePaths` 不认数组下标 | **D-11**：宿主数组项寻址 / 共享面数组草稿，规则面或上游 |
| 7.3 行关且启用为真 → 禁用 + 就地提示 | 宿主 `plugins.bundle.config` 槽只下发 `{ view, entryKey }`，拿不到行启用态 | **D-10**：宿主在按包配置槽注入行启用态 |
| 7.5 停用态仍可读已保存值 | 行关后该包 browser half 不加载，配置节整节消失（实机只能看到「不可用」） | **D-01**：宿主把配置槽生命周期改成「行关闭后条目保留」 |
| 8.5 几何等于宿主字段声明 | 布尔 / 下拉 / 多行三形态没有宿主字段类可对齐（宿主只导出 5 个字段组件与 type） | **D-02 + D-05**：宿主导出字段类映射，或补三种字段组件 |
| D-04 `settings-field-row.module.css` | 共享包 CSS 份数被守卫钉死三份（`shell-css-consistency.spec.ts`），新增第四份属规则面 | 另立 spec（规则面：条款 + 判据同一次提交） |

## 4 为什么不是 `NO-GO`

- 全量套件 `RC=0`（268 / 5698），`check:repo` 与 `lint` 也 `RC=0`；本 spec 内**没有可修而未修**的实现缺口（5.1 整改轮把唯一的 10.5 收口，变异复核红→还原 md5 一致→复绿）。
- 4 条未满足 AC 都不是「写错了」，而是「宿主注入面 / 宿主导出面 / 上游口径」的缺口，已在差异簿逐条登记、字段齐全、承接明确。

## 5 为什么不是 `FEATURE_GO`

两条独立理由，任一成立都不支持 `FEATURE_GO`：

1. **4 条 AC 未满足**且承接面在宿主/上游——本 spec 交付后仍有一段对宿主暴露面的依赖没闭合。
2. **§八 的部署后观感对照没有做**，而它是「唯一能看到真实渲染的点」；三处对照片只能判结构面。
3. （附带）**运行时冒烟在本环境不可执行**，缺一份「插件装进真实 DSH 后零未激活条目」的证据。

## 6 读数值（与本文件同一次）

- `logs/validate-full.log`：749 行；首行 `RC=0 | 失败清单：无`；末行 `EXIT_CODE=0`；中段 268 文件 / 5698 条。
- `node scripts/check-repo.mjs` → `RC=0`，尾行 `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- `pnpm lint` → `RC=0`，零诊断。
