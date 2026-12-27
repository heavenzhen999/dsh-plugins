---
STATUS: DONE
TASK: 12.6
RC: 0
EVIDENCE: task-back/impl-12.6.md
---

## 变更摘要

- `docs/limits/open-in-editor.md`：首段改为「图标由 host 运行期从已装应用 bundle 现读、随包只带线稿」；「已知功能缺口」把原「35 项图形随包内联」一条就地改写为三条——不打包品牌图标（图形从应用现读、与官方不逐项一致）／提取只在 macOS 实现（Windows、Linux 404 回落线稿，本期不实现）／取不到图像即回落线稿且失败结果按 id 缓存（重启 dsh web 才重试）。
- 同文件按三条路由口径收口：末节开关条目改「三条 host 路由」（`/editors`、`/icon/<id>` 与 `/open-editor`）常驻注册；菜单取数据一句明确为「探测与启动两条数据面路由（图标由 `<img>` 由浏览器直取）」；Qoder 已装判据改为「macOS 看 `/Applications/Qoder IDE.app`，其余平台按命令名解析」。
- `packages/dsh-open-in-editor/README.md`：开头块改为「名册与启动自持、图标运行期从应用 bundle 现读、随包只带线稿」；「自持编辑器名册」补安装源真源（`macApp` / `macDeveloper` / `macExecutable`）；新增「已装判定按应用、不按命令」（含 `finder` / `terminal` 的 `open -a` 包装例外）与「图标：图像优先、线稿兜底」两条；Qoder 行首句改为同一已装判定口径；`/host` 段 两条→三条路由并补 `GET /api/dsh-open-in-editor/icon/<id>` 行（`image/png` + `cache-control` 头、不可得裸 404），错误信封补图标端点例外。
- 旧口径（「图形随包内联」「旧版失败隐藏」对照句、命令解析判 Qoder）已就地删除，未新增补丁段；版本号与测试矩阵沿革未动。

## 证据明细

- 评审整改：必修 1（`limits:24` 与 `:45` 的路由条数新旧并存）、必修 2（README Qoder 行首句命令解析旧口径）、必修 3（README 漏 `finder` / `terminal` 的 `open -a` 包装例外）三处已就地改正，未重写整段；本次只清这三处。
- 命令：`pnpm check:repo > /tmp/t-12.6.log 2>&1; echo RC=$?; tail -n 20 /tmp/t-12.6.log`
- 结果：RC=0，失败 0 条（`check:repo通过（扫描 18 段 / 9 包）`），`limits` 与 `docs` 段零违规。
- 附带：`pnpm fmt:check` RC=0（563 文件格式一致；README 经 `oxfmt` 单文件格式化后复检通过）。
- 日志：`/tmp/t-12.6.log`、`/tmp/fmtcheck-12.6.log`。
