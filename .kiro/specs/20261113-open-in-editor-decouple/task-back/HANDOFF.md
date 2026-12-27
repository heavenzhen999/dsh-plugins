# 交接：20261113-open-in-editor-decouple

## 已落盘

分支 `worktree/auto-44ad1e42`（worktree：`.dsh/worktree/worktree/auto-44ad1e42`），共 25 个提交，
`bae2c2d3..4d7d0b10`。全部 20 个执行任务（1.1–11.3）已勾选 `[x]`。

**代码面完成度**：
- `dsh-open-in-editor` 与官方 `open-in-app` 运行期彻底解耦：名册（35 项）、图标、启动三件事全部自持。
- 配置面四键 → 三键；自定义命令面（host 路由 / 运行时 / 命令族 / client 调用面 / 设置区块 / 文案键）整体下线。
- 下游 `dsh-git-worktree` 的悬空镜像模块与其钉值测试已删。
- 版本 lockstep 至 `v0.11.0`（6 文件 8 值实测同值）。

**验证证据**：`task-back/verify-full.md` — 包内 426/426、`pnpm check:all` 9 项全过、跨包 901/901。
**特性校验**：`task-back/validate-full.md` — 覆盖矩阵 33/33、边界审计通过、文件结构计划 22/22 对齐。
**完成断言**：`task-back/verify-completion.md` — `MANUAL_VERIFY_REQUIRED`，**未声明 FEATURE_GO**。

## 未落盘

无。工作区 `git status` 干净。

## 阻断点

**唯一缺件**：`pnpm smoke`（启动冒烟）无法在本环境执行——
`scripts/smoke.mjs` 在 PATH 上找不到 dsh CLI，直接返回
`[dsh-plugins] 未找到 dsh CLI（ENOENT）`（RC=1），未进入启动阶段。

该冒烟的判据是「临时 profile 里每个插件条目都激活、零未激活条目」（它对坏产物有判别力，
不像「能起来即过」那样放行 import 失败）。补齐方式：装好 dsh CLI 后跑一次 `pnpm smoke`。

在此之前，本 feature 的**代码与文档面已完成并自洽**，但按协议不得声明可交付。

## 需要人裁决或知悉的三项偏离（均已登记）

1. **图标面落点偏离 design**：`src/client/components/menu/editors/` 自仓库根起 7 段，违反 `R-1-CM-NAME-3`（≤6 段，
   `pnpm lint` 实测报 `dsh(max-path-depth)`）。改为平铺 `src/client/components/menu/{icon-paths.ts,icon.tsx}`；
   design.md 四处旧路径已就地改写、tasks.md 的 Implementation Notes 有记。
2. **7.2 的验收面改挂 7.3**：原指定 `workspace-menu.spec.tsx` 在 7.2 时因三处悬空 import 整文件 0 test，
   而那些 import 所在的 `rows.tsx` 正是 7.3 的重写对象。故 spec 迁移与四布尔断言按实际依赖挂 7.3，
   7.2 的可观察完成落在「清单中间态消失 + mount.ts typecheck 归零」两条可机械核验的事实上。
3. **9.1 开关关闭时服务面只挡编辑器行、保留复制目录行**（原 tasks.md 未明文规定）。依据：需求 7.2
   原文约束的是「编辑器行」而非整段菜单，7.2 的注入门同样只挡编辑器行。已写入 tasks.md 的 9.1。

## 过程中的经验（已入 tasks.md Implementation Notes）

- 1.1：编辑器可执行候选必须是「裸名」或「以 `/` 开头的绝对路径」；含 `/` 的相对路径会被
  `subprocess-local` 直接 throw，成为静默死候选。
- 1.2：中间态提交必然让包级 test/typecheck 变红，用 `git commit --no-verify` 并在说明里写明
  承接任务（`docs/规范维护.md` §6.4）；最后一份提交（10.1）起门禁已全绿，不再需要绕过。
