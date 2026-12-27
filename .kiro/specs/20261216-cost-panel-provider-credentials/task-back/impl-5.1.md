---
STATUS: DONE
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.md
---

# impl-5.1 · 残留清理与全包回归验证

## 变更摘要

工作区实测 9 个文件（`git status --porcelain` 全为 `M`，无新增/删除；未触碰 `docs/**`、README、版本号与 `tasks.md`，未创建提交）：7 个 `src` 文件只改注释行，2 个测试文件一改例名、一删一例。

- **R-1-CM-DOC-4（`apply` 上方缺 TSDoc）**：`packages/dsh-cost-panel/src/index.ts` 把 `CredentialsUpdatedEventSeam` 接口块（含注释）整体上移到 `apply` 之前，`apply` 恢复一句 TSDoc；原先贴着 `apply` 的那行已被隔断成半句（「…引用）；未给时交空对象给 schema…」），随接口上移一并清掉。
- **R-1-CM-DOC-6（注释内仓内路径）**：`packages/dsh-cost-panel/src/behaviors/harness-providers.ts` 的 `REF_PATTERN` 说明改为仓根全路径 `packages/dsh-cost-panel/src/behaviors/credentials.ts`。
- **本地掩码函数名退场（需求 2.2：掩码真源只在宿主）**：`src/routes/shared/route-face.ts`、`src/routes/state.ts`、`src/shared/protocol.ts` 三处原写「`masked` 由 host 侧 `maskSecret(...)` 生成」，改为「只取自宿主凭据描述（本包不生成掩码）」；`maskSecret` 在 `src`+`tests` 现已零出现。
- **旧配置文件读点提法退场**：`src/shared/types.ts` 两处、`src/behaviors/quota.ts` 一处改写为「旧配置文件」/「手改配置文件」；provider 行 `apiKey` 的注释不再声称「手改 key 仍生效」（凭据已迁宿主凭据服务），但保留「字段与 `role('secret')` 声明必须保留——否则旧行残留明文会随设置快照进浏览器」这一仍成立的约束。
- **测试面**：`tests/behaviors/quota.spec.ts` 例名「手改 settings.yaml 的兜底」→「手改配置文件的兜底」，断言未动；`tests/behaviors/credentials-by-channel.spec.ts` 删除引用已删除符号 `channelTargets` 的类型缺失断言及其空置的 `CredentialResolverDeps` 导入——该性质由既有「只按注入映射解析」用例与 `src` 侧零命中覆盖，且 3.3 已立「不再出现缺失断言」口径。
- **保留项（判定留痕）**：`tests/behaviors/harness-providers.spec.ts` 的「旧配置文件存在时结果不受影响」用例保留其临时 `settings.yaml` 落盘——它是需求 1.4 的唯一机器证据（design:567 指定该用例形态），断言的是「不读该文件、内容不进任何出口」，不是读点夹具；残留扫描因此在该文件有 1 处命中，属预期例外（review-2.2、review-3.3 同口径放行）。
- 实例/路由/客户端测试经复查无需再迁移：`apply` / `channel-members-e2e` / `state-*` 已由 4.2 收到服务桩，其余路由与实例套件本就按依赖注入构造、不装配发现夹具。

## 证据明细

1. **全包测试**（`pnpm -C packages/dsh-cost-panel test`）：`RC=0`，`Test Files 85 passed (85)`、`Tests 1903 passed (1903)`；相对 4.2 的 1904 少 1 例，正是本次删除的那条缺失断言，其余用例与断言未动。
2. **类型检查**：`pnpm -C packages/dsh-cost-panel typecheck` → `RC=0`。
3. **构建**：`pnpm -C packages/dsh-cost-panel build` → `RC=0`。
4. **全仓格式**：`pnpm fmt:check` → `RC=0`，`764 files` 全部符合格式（含 4.2 已就地的四个测试文件）。
5. **残留扫描**（任务给定 11 个模式，`src` + `tests`）：命中 1 处——`tests/behaviors/harness-providers.spec.ts:309` 的临时旧配置文件路径（见「保留项」）；`settings.yaml`（源码面）、`redactSecrets: false`、`maskSecret`、`readExplicitKey`、`channelTargets`、`settingsRouteNodeOf`、`readDiscoveredCredentialRef`、`parseHarnessSettings`、`HARNESS_SECTION_NAMESPACES`、`HARNESS_DIRECT_CHANNEL_PROBES`、`SettingsReader` 均零命中。
6. **明文面**：`rg "sk-[A-Za-z0-9]{12,}" packages/dsh-cost-panel/src packages/dsh-cost-panel/tests` → 0 命中（RC=1）；包内「出口不含凭据/明文」断言（`apply`、`instances`、`route` 等）随全包套件全绿，无未处理异常。
7. **仓库门禁**（`node scripts/check-repo.mjs`）：`RC=1`，只剩 2 处——`src/index.ts:141` 的 `ctx.get('llm')` 未登记 `cost-panel-llm`、`tests/behaviors/credentials.spec.ts` 缺 `// degrade: cost-panel-credentials` 标记，均按 `tasks.md:99` 归 5.2、本任务未改；R-1-CM-DOC-4 / R-1-CM-DOC-6 两条已随本次改动消失。
8. **冒烟**（`pnpm smoke`）：`RC=1`，**环境阻断**——`[dsh-plugins] 未找到 dsh CLI（ENOENT）`；本机 PATH 无 `dsh`（`which dsh` 空，`/usr/local/bin`、`/opt/homebrew/bin`、`~/.local/bin` 均无），而 `scripts/smoke.mjs` 需仓外 `dsh >=0.1.5-rc.1`（脚本自述「不进 `check:all`」即因该依赖）。未伪造通过；复跑条件与命令已写进 `.log` 末尾。
9. **原始输出**：`task-back/impl-5.1.log`（8 段：全包测试 / 类型检查 / 构建 / 全仓格式 / 冒烟 / 残留扫描 / 明文扫描 / check-repo，各段带 RC）。
10. **规格-现状核对**：无冲突需上报；唯一口径张力是 design:567（要求该负向用例存在）与 design:596（扫描清零）之间，按「该用例断言的是不读文件」取 567 优先，并在「保留项」留痕。
