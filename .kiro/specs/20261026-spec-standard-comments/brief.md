# Brief: 20261026-spec-standard-comments

## Problem

注释在替读者承担「现在是什么」以外的三件事：记录变更史（哪版删了什么）、指认已冻结的计划产物（`00 §3.1`、`模块 06 §3.1`、`任务 04`、`P-03`、波次号）。后果是读代码的人必须先读那些一次性计划文档才能理解注释，而不读就只能猜；计划文档冻结后，注释里的指针再也无法核对。

## Current State

- `pnpm lint` 的 `dsh(no-plan-coordinate)`：279 个文件命中（集中在 `dsh-cost-panel`、`dsh-git-worktree`）。
- `dsh(no-change-history)`：6 处（`v0.x.x 已摘除`、`（终审 L3 就地更正）`、`返工后` 这类叙述）。
- 部分模块缺头部 JSDoc 或 `@module` 标注（`R-1-CM-DOC-3` 的判定器待落地，本 spec 顺带以人工核对补）。

## Desired Outcome

- 注释只描述当前形态：说清这段代码现在做什么、为什么这样写、边界在哪。
- 所有指向计划产物的坐标消失；原先靠那些坐标表达的信息，改写成能自洽理解的句子。
- 每条注释在脱离 `历史计划归档` 的前提下可读。

## Approach

不批量删除坐标：逐处读原句，判断这条注释实际想说明的规则是什么，改写成「当前形态 + 判据」的表述。同一段注释里若信息已被代码本身表达（例如函数名已说明用途），整段删除；若说明了非显然的取舍，保留并改写。按包分批推进，每批跑一次 `pnpm lint` 核对 `no-plan-coordinate` 与 `no-change-history` 的计数下降。

## Scope

- **In**：`packages/*/src/**` 与 `packages/*/tests/**` 的注释文本；缺失的模块头 JSDoc。
- **Out**：不改代码逻辑、不改类型、不改文件路径；不动 README 与 `docs/limits/**` 的说明文字（它们已按 `R-1-CM-DOC-5` 收敛）。

## Boundary Candidates

- 「这条注释该删除还是改写」的逐处判断。
- 「信息已由代码表达」与「信息属非显然取舍」的分界。
- 模块头 JSDoc 的补写范围（只补缺失的，不重写已有的）。

## Out of Boundary

- 不重写注释风格（不追求统一句式），只清掉违规内容。
- 不新增解释性长文——`R-1-CM-DOC-4` 要求的是「一句话说清它是什么」，不是设计文档。

## Upstream / Downstream

- **Upstream**：`R-1-CM-DOC-1`、`R-1-CM-DOC-2`、`R-1-CM-DOC-3`、`R-1-CM-DOC-4`。
- **Downstream**：`spec-standard-types` 随后改同一批文件的类型写法，必须在本 spec 之后（否则注释与代码两次改动会交织）。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`spec-standard-structure` 会移动文件，必须先完成。

## Constraints

- 改写后的注释里不得出现新的 `§` 引用指向本仓已删除的文档；跨文件引用只能引用 `docs/standards/` 的条款编号或本仓现行文件。
- 每批改动后 `pnpm lint` 的相关计数必须单调下降；出现新增命中说明改法引入了新坐标，就地修掉。
- 279 个文件的工作量按包分批交付，每包一次提交，提交说明写明该包的计数变化。
