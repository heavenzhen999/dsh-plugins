---
STATUS: DONE
TASK: 5.3
RC: 0
EVIDENCE: task-back/impl-5.3.log
---

## 变更摘要

- 新增独立集成测试 `tests/client/menu/menu-service-integration.spec.tsx`，覆盖会话头菜单、工作区菜单贡献与经 `openInEditorMenu` 服务复用的菜单三处共享同一最终列表、顺序、默认项与图标。
- 场景含多编辑器族（vscode/cursor/qoder）与终端族（ghostty/iterm/terminal）同时出现且故意按非名册顺序排列，断言三处行序原样保留、不做分组/去重。
- 断言三处默认项一致（会话头/复用菜单选中态与主按钮、工作区默认图标变体及对勾），内联 data URI 图标与缺省图标线稿回落逐项一致；无独立图标地址请求，三次菜单共用一次列表请求。
- 打开成功后的默认项同步：会话头成功后工作区下一次 resolve 与复用菜单更新；工作区成功后下一次 resolve 与两处新挂载更新；不读写浏览器本地存储。
- 打开失败的三处语义与共享默认不变：会话头保持菜单/行内错误与 onError，工作区走 notify 既有错误文案，复用菜单仍指向原默认项。
- 配置门控集成：工作区开关关闭时整块贡献（含复制目录）消失且会话头保留；覆盖会话开关关闭时工作区保留；两开关均关时设置卡仍注册/可渲染两开关并可恢复两菜单。
- 仅新增测试文件，未改产品源码、配置、文档、旧 `visible-editors` 模块/测试与旧路由实现；未改 `tasks.md`，未提交。

## 证据明细

- 测试文件：`packages/dsh-open-in-editor/tests/client/menu/menu-service-integration.spec.tsx`（4 用例）。
- 覆盖清单：三处列表/顺序/默认项/图标一致性（含多编辑器族与 terminal 同现、非名册序保留、内联图标与线稿回落、默认变体对勾、图标槽注册命中、无 `/icon/` 请求、共享列表缓存）；打开成功默认项跨菜单更新（会话头→工作区 resolve/复用菜单，工作区→下一次 resolve/两处新挂载）；不读写 `localStorage`；打开失败跨菜单不改默认且保留错误语义；两开关独立与设置卡门控（工作区关闭整块含复制目录消失、会话头关闭工作区保留、双关设置卡仍注册/可渲染/可恢复）。
- 无 RED 说明：新增集成测试在既有实现上首跑即通过（`TARGETED_RC=0`，1 文件 / 4 用例）；对应行为已由 4.x、5.1、5.2 实现，无失败日志。
- 格式化：`pnpm exec oxfmt <新增测试文件>` → RC=0；`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0。
- 包测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，`Test Files 37 passed (37)`、`Tests 671 passed (671)`、0 失败。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- 仓库门禁：`node scripts/check-repo.mjs` → RC=0（22 段 / 9 包）。
- 完整验证日志：`task-back/impl-5.3.log`（含 `TARGETED_RC=0`、`FMT_RC=0`、`FMT_CHECK_RC=0`、`TEST_RC=0`、`TYPECHECK_RC=0`、`CHECK_REPO_RC=0`）。
