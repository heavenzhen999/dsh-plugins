# Brief: 20261026-spec-standard-shared-surface

## Problem

三处「跨包共用面」的标准与实作不符：槽名常量表只覆盖本仓自有槽，官方上游槽名（`conversation.session.header.utilities`）由各包自持字面量；`NS` 常量在部分包不等于 profile 条目 id，导致 `ctx.configForms.get(NS)` 与 `ctx.locale.register(NS)` 依赖作者手工对齐；`client` 半区有三处直接 import `host` 的实现文件（跨半区越界），构建期纯度门没拦住，运行时靠「恰好同进程」侥幸成立。

## Current State

- `R-1-CL-SLOT-1` 3 处：`packages/dsh-open-in-editor/src/client/components/menu/register.ts`、`open-in-app-menu.tsx`（官方槽）、`packages/dsh-git-worktree/src/client/index.ts`。
- `R-1-CL-I18N-1` 2 处：`dsh-git-worktree` 的 `NS = 'dsh-git-worktree'`、`dsh-open-in-editor` 的 `NS = 'open-in-editor'`，而两者的 `cordis.patch.yml` 条目 id 分别是 `heavenzhen999-dsh-git-worktree` / `heavenzhen999-dsh-open-in-editor`。
- `R-1-CM-TYPE-6` 2 处：`packages/dsh-plugin-shared/src/client/settings-card-shell.tsx`（从 `../host/error-message.ts` 与 `../host/text.ts` 取值）。

## Desired Outcome

- 共享包导出**一张槽名常量表**，本仓自有槽与上游官方槽同等登记；包内不再出现槽名字面量（`slot-contract.ts` 的模块合并键由 `R-1-CL-SLOT-6` 单独管）。
- 每个包的 `NS` 与其 `cordis.patch.yml` 条目 id 一致，且形态统一为 `heavenzhen999-dsh-<短名>`。
- `client` 半区不再值 import `host`：共用的纯函数与常量下沉到 `shared` 或 shared 包的对应出口。

## Approach

先在 `dsh-plugin-shared` 建立槽名常量表（把现有自有槽常量与官方槽名统一登记，官方槽名作为新条目加入），再逐包替换字面量引用；`NS` 直接改常量值并核对 `cordis.patch.yml`（设置表单命名空间、`configForms.get`、`locale.register` 三处必须同值）；三处越界按「纯函数下沉 shared」处理——`error-message` 与 `text`（`fmt`）本就是纯函数，已在 shared 的 host 出口，只需让 client 侧从 `@heavenzhen999/dsh-plugin-shared` 取值；`MAX_CACHE_IDS` 常量迁到 `src/shared/`。

## Scope

- **In**：槽名常量表（新增官方槽条目）、`NS` 统一、三处跨半区越界的消除。
- **Out**：不改槽的语义与注册时机；不改共享包已有的出口划分（仍是 `/` 与 `/client` 两个出口）；不改 `slot-contract.ts` 的镜像形态（只保证它引用的常量来自共享包）。

## Boundary Candidates

- 「官方槽名进共享表」与「slot-contract 的模块合并键必须字面量」之间的分界。
- 纯函数下沉（`error-message` / `fmt`）与常量下沉（`MAX_CACHE_IDS`）的落点差异。
- `NS` 改动波及的配置面（`cordis.patch.yml` 的 id、设置表单命名空间、已存在用户配置的兼容性）。

## Out of Boundary

- 不改共享包的出口面（不新增第三个出口）。
- 不合并重复的 `slot-contract.ts` 镜像（`R-2-CM-SHARE-2` 已登记为例外，样式统一不在本 spec）。
- 不处理 `css-modules.d.ts` 的三份形态差异（同属已登记例外）。

## Upstream / Downstream

- **Upstream**：`R-1-CL-SLOT-1/6`、`R-1-CL-I18N-1`、`R-1-CM-TYPE-6/7`、`R-2-CM-SHARE-3`。
- **Downstream**：无（末位 spec）。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`spec-standard-types` 先完成（越界修复会产生新的导入，类型写法需已统一）。

## Constraints

- `NS` 改动会改变设置表单的命名空间。若某包已有用户配置落在旧命名空间下，必须在 `docs/limits/<pkg>.md` 记录「旧命名空间不再读取」这条后果（取值收敛为「静默失效」），并在提交说明里写明。
- 槽名常量表新增官方槽名后，`R-1-CL-SLOT-1` 的判定器会把包内字面量判红——替换必须同批完成。
- 共享包是源码直出（无产物），改动后所有消费包都要重跑 `typecheck` 与 `build`。
