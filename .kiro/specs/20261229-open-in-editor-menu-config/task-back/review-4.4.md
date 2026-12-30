---
STATUS: APPROVED
TASK: 4.4
RC: build=0 smoke=0 check-repo=0（评审侧复跑 smoke=0 / check-repo=0）
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-4.4.md, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-4.4.log
---

## 评审范围

任务 4.4「宿主运行时冒烟与共存核对」（`_Boundary: dsh-open-in-editor runtime smoke_`；
`_Requirements: 6.2, 6.3, 6.7_`；`_Depends: 4.1, 4.3_`），外加经裁决授权的唯一跨边界修复
`scripts/base/install/shared.mjs` 的 `REPO_ROOT` 一行。

`git status --porcelain` 全量：唯一被改的已跟踪文件是 `scripts/base/install/shared.mjs`
（`git diff` = 1 行 `'../..'` → `'../../..'`）；其余为 spec 目录未跟踪文档。`tasks.md` 未被改动。

## 机械检查与复跑

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 运行时冒烟 | `PATH=<dsh CLI 目录>:$PATH pnpm smoke` | **RC=0**，六步全过（见下） |
| 仓门禁 | `node scripts/check/r-repo/index.mjs` | **RC=0**，`check:repo通过（扫描 6 项）` |
| 产物新鲜度 | `packages/*/src/**` 比 `lib/index.js` 新者 | 无（产物与源码同步） |
| 占位标记 | 对 diff 与两份产物 grep `TBD\|TODO\|FIXME\|HACK\|XXX` | 0 命中 |
| 凭据/本机路径 | 对两份产物 grep `/Users/\|token=[0-9a-f]` | 0 命中（token、`$TMPDIR` 均已脱敏） |
| 环境三值 | `node -v` / `pnpm -v` / `dsh --version` | `v24.22.2` / `12.18.0` / `0.2.2-rc.5`，与回执「运行环境」表逐项一致 |

评审侧复跑的冒烟原文（与回执引用的六步逐行对齐，端口每轮随机）：

```text
dsh 0.2.2-rc.5；临时 DSH_HOME 与仓内 profile 隔离
[1/6] 产物齐全：8 个 bundle 包 × lib/index.js（声明 dsh.client 的双半区包另含 lib/client.js）
[2/6] 临时 profile 就绪：$TMPDIR/profiles/smoke
[3/6] bundle 挂载：8 个包已链入 profile
[4/6] 组合校验：8 个条目均在 roster 中
[5/6] 服务已启动：http://127.0.0.1:63150/?token=***，零未激活条目
[6/6] HTTP 可达：根路径 303
验证证据：启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无
```

## 独立运行时复核（评审侧重写取证链路）

回执第 3、4 条的关键断言（客户端半区是否真的随宿主下发、官方是否共存）不能由
`scripts/install/smoke.mjs` 直接得出，评审侧用一份等价链路独立复跑（建临时 profile → 链入
8 包 → `dsh --profile smoke --port 0 --no-open` → 带 token 取 UI HTML → 按 HTML 实际引用的
URL 抓客户端入口），结果：

```text
roster: open-in-app=true open-in-editor=true git-worktree=true
boot url ok=true degraded=0
root(token)=303 set-cookie=Y
root(cookie)=200 bytes=44919
entry-in-html: open-in-editor=true official-open-in-app=true
bundle 200 145564B hits=[editorPreferences,showCopyDirectory,installed-table-zh,parent-zh]
        path=plugins/??@heavenzhen999/dsh-open-in-editor/client.js&rev=…
```

- 零未激活：启动日志 `did not activate|failed to import` 命中 0（与脚本第 5 步判据同源）。
- 6.3 共存：roster 双条目 + UI 模块清单双入口（官方 `dsh-client-ui-open-in-app` 与本插件）同时在；官方侧未被改写（官方以 `app.asar` 分发、仓内无副本，`git diff --name-only master...HEAD` 过滤无命中）。
- 「设置卡/菜单代码随入口下发」：本插件客户端入口 **200 / 145564 B / 四个特性标记全命中**，结论与回执一致。
- 回执中的 `HTML 44919 字节` 在评审侧逐字节复现（`root(cookie)=200 bytes=44919`），说明回执数据取自真实运行而非臆写。

## 授权修复核对

`scripts/base/install/shared.mjs:32`：文件位于 `scripts/base/install/`，
`resolve(dirname(...), '../..')` 落在 `<repo>/scripts`，`'../../..'` 才落在仓库根；`PACKAGES_DIR`
随之从 `<repo>/scripts/packages`（不存在）变为真实的 `<repo>/packages`。消费方只有
`smoke.mjs` / `install-local.mjs` / `uninstall-local.mjs` 三处，全部按「仓库根」语义使用，
修复方向与三者一致；`check:repo` RC=0 未引入新红点；`pnpm smoke` 首轮失败的失败点
（`未找到 packages/ 目录：<repo>/scripts/packages`）与修复后的通过可逐条对上，非事后编造。

## 发现

1. **[Suggestion]** 复跑输出非逐字原文：`impl-4.4.log:250-260` 与 `impl-4.4.md:37-45` 的
   `[5/6] 服务已启动：http://127.0.0.1:60829/?token=***` 缺少脚本必然追加的尾句
   `，零未激活条目`（`scripts/install/smoke.mjs:234` 先 `replace(/token=.*/,'token=***')` 再拼该尾句，
   评审侧复跑可见完整形态）。成因可定位：对整行套用 `token=.*` 形态的脱敏会把行尾一并吃掉。
   影响仅限证据保真，不改变结论（六步与 RC 已复跑一致）。整改：脱敏正则改为 `token=[^?&#\s]*`，
   或直接把原始输出整段贴入、仅替换 token 值。

2. **[Suggestion]** 两项额外核对（双条目共存、客户端入口标记）的驱动脚本是仓外
   `$TMPDIR/dsh-smoke-4.4.mjs`，已随临时目录删除，无法按回执复跑；回执只记录了它的输出。
   现有可复跑的只有仓内 `pnpm smoke`（覆盖 boot 与 HTTP），不含这两项断言。建议在 5.2/5.3
   读同一份证据前把该脚本落到 `task-back/smoke-4.4.mjs`；不要改 `scripts/install/smoke.mjs`
   （越出 `_Boundary: dsh-open-in-editor runtime smoke_`）。本条不构成 4.4 的接受阻断
   （任务可观察完成只要求「记录启动方式/URL/命令与 RC」），但会成为 5.3「按路径复跑得到相同退出码」的缺口。

3. **[Suggestion]** 回执第 3 条把 `200 / 2924196 字节` 归给「该入口」，而日志
   `impl-4.4.log:209,211` 显示 `/plugins/@heavenzhen999/dsh-open-in-editor/client.js` 与官方同形
   路径**均 404**；真实可服务的形态是 `plugins/??<pkg>/client.js&rev=…`（评审侧于该形态取到
   200 / 145564 B / 四标记）。结论成立，但归因含糊，下游易误读成「按 404 的路径拿到了 200」。
   建议在回执里写清实际请求 URL 形态与两次 404 的原因（宿主只按 `??` 合并形态分发客户端入口）。

4. **[FYI]** 回执 front matter 缺首行 `---`（`impl-4.3.md` / `impl-4.1.md` 都是成对的 YAML 围栏），
   控制器按前 8 行取 `STATUS`/`RC` 仍可用，建议补齐成与既有回执一致的形态。

5. **[FYI]** 6.2（`dsh-git-worktree` 复用本包菜单服务）在运行时冒烟里只到「包激活、客户端入口
   200」这一层，行为不变性由单测覆盖（2.2 / 4.1 / 4.3）；与 4.4 的可观察完成一致，但回执
   未点名 `dsh-git-worktree` 已在 roster 中，建议一句话补上以免下游误以为未核对。

6. **[FYI]** 跨边界修复已授权且正确，但属跨切面脚本修复；提交时请在提交说明里标注
   `scripts/base/install/shared.mjs` 的 `REPO_ROOT` 修复、理由（`smoke`/`install:local`/`uninstall:local`
   三条入口共用的取根缺陷）与授权来源，避免它被读成特性改动。

## Review Verdict
- VERDICT: APPROVED
- TASK: 4.4
- MECHANICAL_RESULTS:
  - Tests: PASS — `PATH=<dsh CLI>:$PATH pnpm smoke` RC=0（六步全过，[5/6] 含「零未激活条目」）；评审侧等价链路复跑：`degraded=0`、`root=303→200`、`bytes=44919`、双条目 roster 为 true、本插件客户端入口 200 / 四标记全命中
  - TBD/TODO grep: CLEAN（diff 与两份产物 0 命中）
  - Secrets grep: CLEAN（无 token 明文、无本机绝对路径）
  - Static checks: PASS — `node scripts/check/r-repo/index.mjs` RC=0（扫描 6 项）；产物新鲜度 = 无 stale 包
  - Boundary: WITHIN（受跟踪文件仅 `scripts/base/install/shared.mjs` 一行，属已授权修复；其余为未跟踪 spec 文档；`tasks.md` 未动、无提交）
  - Boundary audit: CLEAN（修复后 `REPO_ROOT` = 仓库根，与另两个消费方 `install-local`/`uninstall-local` 的「仓库根」语义同向；无新增共享所有权或隐藏耦合）
  - RED phase: N/A（运行时核对任务，无行为代码改动）
- FINDINGS:
  1. 复跑输出非逐字原文：缺 `，零未激活条目`（`impl-4.4.log:257`、`impl-4.4.md:40` 对 `scripts/install/smoke.mjs:234`）；大概率由 `token=.*` 形态脱敏吞掉行尾所致，不影响结论。
  2. 额外核对（共存、客户端入口标记）的驱动脚本为仓外临时文件，现已删除，无法按回执复跑；仓内 `pnpm smoke` 不覆盖这两项断言。
  3. 回执第 3 条把 200 归给「该入口」，而日志 `:209,:211` 的直达路径实为 404；真实形态是 `plugins/??<pkg>/client.js&rev=…`（评审侧已验证 200 + 四标记）。
  4. FYI：front matter 缺首个 `---`；6.2 的 `dsh-git-worktree` 复用未在回执点名；跨边界修复需在提交说明里显式标注。
- REMEDIATION: N/A（APPROVED）。建议在 5.2 之前顺手收口 FINDINGS 1–3：脱敏正则改 `token=[^?&#\s]*`；把等价冒烟脚本落盘到 `task-back/smoke-4.4.mjs`；回执写清实际入口 URL 形态与两次 404 的原因。
- SUMMARY: 运行时冒烟与共存核对的关键断言经评审侧独立复跑全部成立（六步 RC=0、零未激活、双条目共存、四个特性标记随客户端入口下发），唯一代码改动是已授权且方向正确的一行取根修复，余下仅为证据保真与可复跑性的建议项。
