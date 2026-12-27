---
STATUS: DONE
TASK: 9.2
RC: 0（check:repo / lint / fmt:check 全 0；version 与 settings-card 版本渲染用例全绿）
EVIDENCE: task-back/impl-9.2.md
---

## 变更摘要

- **包 README 全量重写**（164 → 132 行）：能力描述改为「名册 35 项 + 图标 + 启动全自持，运行期不依赖官方客户端部件」；两处菜单段落按三开关与「复制目录」改写；设置卡段落改为三开关 + 第三行从属；配置表删 `customCommands` / `workspaceMenuItems`，改为三键；**斜杠命令整节删除**（`/open` / `/open-list` 已随自定义命令面下线）；`/host` 说明从「唯一 `/run` 路由」改为「两条路由（`/editors` + `/open-editor`）」。
- **limits 三节按新边界改写**：删掉官方三路由字面量与 34 项文案镜像两行依赖；「图标缺失走兜底、不再失败隐藏」替代旧口径；删掉 Qoder 无品牌图标、工作区行不继承位置替代两条已失效缺口；新增「终端族不在菜单出现」；共存结论按三开关与本包路由常驻重写，官方 host 行保留但本包不再调用。
- **根 README 包表行**按包名锚点改写为「自持 35 项编辑器名册与图标的打开菜单：会话头菜单 + 工作区行注入行 + 复制目录」。
- **版本 lockstep 6 文件 8 值**：`0.10.0` → `0.11.0`（`package.json` / `src/version.ts` / `tests/version.spec.ts` / 包 README 当前版本行 + 配置片段首行注释 / `settings-card.spec.tsx` 两行渲染断言 / `docs/limits/open-in-editor.md` 版本头）。

## 证据明细

- 版本点位 `grep -rn '0\.11\.0'` 实测：6 文件 8 值全部同值。`tests/shared/protocol.spec.ts:55,59` 的 `v0.10.0` 是测试标题里的历史描述，按需求 8.3 明文不计入，保持原样。
- `pnpm check:repo` RC=0（`docs` / `limits` 段零违规）。
- `pnpm -C packages/dsh-open-in-editor test` RC=1，但 `tests/version.spec.ts` 3/3 绿、`tests/client/components/settings/settings-card.spec.tsx` 12/12 绿（版本渲染断言随 0.11.0 更新后仍通过，lockstep 的「改版本必红」机制有效）。
- `pnpm lint` RC=0、`pnpm fmt:check` RC=0。

## 遗留与承接

- 包级测试仅剩 `tests/smoke.spec.ts`、`tests/behaviors/index.spec.ts` 整文件 0 test（旧四键引用）→ 10.1。
