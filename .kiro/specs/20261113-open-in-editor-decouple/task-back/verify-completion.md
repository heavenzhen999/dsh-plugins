# 完成断言（第三轮）· 20261113-open-in-editor-decouple

- 断言对象：`FEATURE_GO`（本 feature 可交付）
- 断言时点：2026-11-21（Asia/Shanghai）
- 证据基准：`task-back/validate-full.md` 与 `task-back/validate-full.log`（TEST / GATE / SMOKE 三段，同一次调用产生）
- 新鲜度：最后一次代码改动为回退提交 `747b3917`（内容等价于 14.5 收口点 `73bd7f32`），三份日志均晚于它；本文件落盘时工作区无未提交改动

## 结论

**NOT_VERIFIED**（承接 `validate-full.md` 的 `NO-GO`）

原因只有一条：需求 2.1 在 `vscode` / `vscodeinsiders` 两行上不成立——名册声明的包内可执行是 `Contents/MacOS/Electron`，VS Code 官方打包的主程序名为 `Code`，点开返回 `command-not-found`（本机实测见 `installed-rows-verify.md`）。该缺口已登记 `docs/limits/open-in-editor.md` 的「已知功能缺口」，修复（macOS 启动改 `open -a` + 跨平台定位器）转交新 spec `20261121-open-in-app-cross-platform`。

按 2026-11-21 的裁决，本 spec **带这一处已登记缺口收口**，不再整改；16 组（`open -a` 实现）已整体回退。

## 要件逐项核对

| 要件 | 结论 | 一线证据 |
| --- | --- | --- |
| 全量测试套件 | 通过 | 28 文件 / 504 用例，RC=0（`validate-full.log` TEST 段） |
| 运行时冒烟 | 通过 | `dsh 0.2.2-rc.2` 真 boot 8 个 bundle、零未激活条目、服务起在随机端口、根路径 303，RC=0（SMOKE 段） |
| 需求覆盖 | 37/38 满足，需求 2.1 未满足 | `validate-full.md` 覆盖矩阵，逐条给实现位与测试位 |
| 跨任务集成 | 通过 | 服务面 / 会话头菜单 / 工作区行三处同形断言全绿（`service-face.spec.tsx` 等） |
| 设计端到端对齐 | 通过 | 12 个组件逐个命中代码落点（`validate-full.md`「设计端到端对齐核对」） |
| 阻塞任务 | 无 | `tasks.md` 无 `_Blocked:_`；第 16 组为「已回退」，不持有可执行票 |
| 人工核验 | 部分闭环 | 已装三项图标字节级核验、`ghostty` / `finder` 真机启动成功；34 项逐项启动本机无法完成（只装 3 项） |

## 不得替代的表述

- 不得以「测试全绿」代替其余要件：测试与门禁全绿，但需求 2.1 有一条实测失败，故断言不是 `VERIFIED`。
- 不得把 `NO-GO` 写成「全部通过」：本 spec 的收口口径是「带一处已登记缺口」，缺口去向已写明。

退出码：0（引用证据的 test / gate / smoke 三段 RC 均为 0；断言结论见上）
