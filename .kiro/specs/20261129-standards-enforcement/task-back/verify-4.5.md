# 4.5 注入验证记录

> 判定方式：在真实仓库写入最小改动（新建探针文件、或改一行既有文件、或给 spec 追加一行）→ 跑 `node scripts/check-repo.mjs tests` → 抄原始报告行 → 恢复 → 复跑零命中。
> 恢复一律用改前副本 `cp` 回写（工作区有 4.4 的未提交改动，`git checkout --` 会连带撤掉，故不用它），回写后用 `cmp` 校逐字节一致；新建的探针文件用 `rm` 删除。
> 每条注入的恢复后复跑均为 `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））`、RC=0。

## 1 逐条注入表

| # | 条款 | 注入对象（真实路径） | 注入形态 | 观察到的报告行（逐字，文件位置列保留） | RC | 恢复后复跑 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `R-1-CM-TEST-1` | `packages/dsh-cost-panel/tests/probe-dir/x.spec.ts`（新建） | `src/` 下不存在的一级目录 | `packages/dsh-cost-panel/tests/probe-dir/x.spec.ts: R-1-CM-TEST-1: tests 下的一级目录必须是 src/ 实际存在的目录或 stubs，出现 probe-dir` | 1 | RC=0 |
| 2 | `R-1-CM-TEST-2`（`*.test.*` 面） | `packages/dsh-cost-panel/tests/tools/probe.test.ts`（新建） | `describe` + `it` 的 `.test.ts` 文件 | `packages/dsh-cost-panel/tests/tools/probe.test.ts: R-1-CM-TEST-2: 用例文件不得使用 *.test.* 命名，改为 *.spec.ts / *.spec.tsx`；`packages/dsh-cost-panel/tests/tools/probe.test.ts: R-1-CM-TEST-2: 用例文件必须是 *.spec.ts / *.spec.tsx，出现非 .spec 后缀的用例文件` | 1 | 删除后 RC=0 |
| 3 | `R-1-CM-TEST-2`（后缀面） | `packages/dsh-cost-panel/tests/tools/probe-case.ts`（新建） | 含 `it(` 但后缀非 `.spec` | `packages/dsh-cost-panel/tests/tools/probe-case.ts: R-1-CM-TEST-2: 用例文件必须是 *.spec.ts / *.spec.tsx，出现非 .spec 后缀的用例文件` | 1 | 删除后 RC=0 |
| 4 | `R-1-CM-TEST-2`（`__tests__/` 面） | `packages/dsh-cost-panel/tests/__tests__/deep/x.spec.ts`（新建） | 目录段为 `__tests__` | `packages/dsh-cost-panel/tests/__tests__/deep/x.spec.ts: R-1-CM-TEST-2: 禁止 __tests__/ 目录，用例放 tests/ 下镜像 src/ 的目录`（同文件另报一条 `R-1-CM-TEST-1`，一级目录不在 `src/` 面内） | 1 | 删除后 RC=0 |
| 5 | `R-1-CM-TEST-3`（命名面） | `scripts/lib/vitest.base.ts` | 替身表 `file: 'dsh-timeout'` 改 `file: 'timeout'` | `scripts/lib/vitest.base.ts: R-1-CM-TEST-3: 替身文件名 timeout.ts 不与被替身包名 @deepseek-ai/dsh-timeout 同源`（另有 3 条同条款的落点缺失条目：`packages/dsh-cost-panel/tests/stubs/timeout.ts` / `dsh-figma-mcp` / `dsh-git-worktree`） | 1 | 副本回写后 RC=0（`cmp` 一致） |
| 6 | `R-1-CM-TEST-3`（落点面） | `packages/dsh-open-in-editor/vitest.config.ts` | `stubs: ['ui-primitives']` 增 `'dsh-scope'`（该包无此替身文件） | `packages/dsh-open-in-editor/tests/stubs/dsh-scope.ts: R-1-CM-TEST-3: tests/stubs/ 下缺该替身文件（替身统一放 tests/stubs/，命名跟随替身表）` | 1 | 副本回写后 RC=0（`cmp` 一致） |
| 7 | `R-1-CM-TEST-3`（跨包面） | `packages/dsh-cost-panel/tests/tools/cost-route-pick.spec.ts` | 首行加 `import '../../../dsh-ui-plus/tests/stubs/ui-primitives'` | `packages/dsh-cost-panel/tests/tools/cost-route-pick.spec.ts:1: R-1-CM-TEST-3: 测试 import 了别包的 tests/stubs/（../../../dsh-ui-plus/tests/stubs/ui-primitives），替身只供本包测试使用` | 1 | 副本回写后 RC=0（`cmp` 一致） |
| 8 | `R-1-CM-TEST-4` | 同上 spec | 末尾追加 `it.skip('probe 跳过标记', () => {})` | `packages/dsh-cost-panel/tests/tools/cost-route-pick.spec.ts:400: R-1-CM-TEST-4: 用例携带禁用 / 聚焦 / 待补标记（.skip / .only / .todo），提交前改为真用例或删除` | 1 | 副本回写后 RC=0（`cmp` 一致） |
| 9 | `R-1-CM-TEST-5`（占位词面） | 同上 spec | 末尾追加 `it('should work', () => {})` | `packages/dsh-cost-panel/tests/tools/cost-route-pick.spec.ts:400: R-1-CM-TEST-5: 用例标题含占位词「should work」，写清什么场景下应当产生什么期望` | 1 | 副本回写后 RC=0（`cmp` 一致） |
| 10 | `R-1-CM-TEST-5`（空标题面） | 同上 spec | 末尾追加 `it('', () => {})` | `packages/dsh-cost-panel/tests/tools/cost-route-pick.spec.ts:400: R-1-CM-TEST-5: 用例标题为空，写清什么场景下应当产生什么期望` | 1 | 副本回写后 RC=0（`cmp` 一致） |
| 11 | `R-1-CM-TEST-6`（网络面） | 同上 spec | 末尾追加 `export const probeNetwork = (): Promise<void> => fetch('https://example.com')` | `packages/dsh-cost-panel/tests/tools/cost-route-pick.spec.ts:400: R-1-CM-TEST-6: 测试实连网络（fetch / axios / 裸 socket），改用注入替身，不发起真实请求` | 1 | 副本回写后 RC=0（`cmp` 一致） |
| 12 | `R-1-CM-TEST-6`（用户目录面） | 同上 spec | 末尾追加 `export const probeHome = (): void => writeFileSync(join(homedir(), 'probe.txt'), '')` | `packages/dsh-cost-panel/tests/tools/cost-route-pick.spec.ts:400: R-1-CM-TEST-6: 测试写真实用户目录（homedir / ~），文件系统操作只允许 os.tmpdir() 下的临时目录` | 1 | 副本回写后 RC=0（`cmp` 一致） |
| 13 | `R-1-CM-TEST-8` | `packages/dsh-cost-panel/tests/probe-root.spec.ts`（新建） | 留 `tests/` 根且只 import `../src/client/index.ts` | `packages/dsh-cost-panel/tests/probe-root.spec.ts: R-1-CM-TEST-8: 留在 tests/ 根但只 import 单一面，应下沉到该面目录` | 1 | 删除后 RC=0 |

13 次注入全部「注入即红、恢复即零命中」。`R-1-CM-TEST-7` 无注入记录：`tests` 段没有它的判据（四条重算规则未实现），见 §3。

## 2 落判据前的存量读数（口径与命中）

| 条款 | 判定口径（落判据前实测） | 存量命中 | 结论 |
| --- | --- | --- | --- |
| `R-1-CM-TEST-1` | `tests/` 一级目录 ⊄ `src/` 实际一级目录 ∪ `{stubs}` | 0 | 判据落地即零命中 |
| `R-1-CM-TEST-2` | 含用例调用锚的非 `.spec` 文件 / `*.test.*` / `__tests__/` | 0（299 个 `tests/**` 文件、5576 处用例调用锚全在 `.spec` 文件内） | 同上 |
| `R-1-CM-TEST-3` | 严格口径 `dsh-<被替身包名>.ts` | 10（全为 `tests/stubs/ui-primitives.ts`，10 个包各一份） | 收窄为「同源」口径后 0；差额见 `impl-4.5.md` CONCERNS 2 |
| `R-1-CM-TEST-3` | 替身表 ⇄ 声明 / `tests/stubs/` 落点 / 跨包 import | 0（10 个包共 19 条替身声明，全部命中 `tests/stubs/` 下的文件；跨包 import 0 处） | 判据落地即零命中 |
| `R-1-CM-TEST-4` | 标记成员位（原文行，含注释形态） | 0 | 同上 |
| `R-1-CM-TEST-5` | 5508 条标题：空标题 0、整词占位词 0 | 0 | 同上 |
| `R-1-CM-TEST-6` | 网络面（`fetch(` / `axios` / socket 出站 / WebSocket）+ 同行 `homedir()` / `~` 写调用 | 0 | 12 处 `homedir()` 全在 `expect(…).toBe(join(homedir(), …))` 一类期望值比对；17 处 `net.Socket()` 全在 `new IncomingMessage(new net.Socket())` 构造里，不出站 |
| `R-1-CM-TEST-7` | 按 import 重算应落目录（四条规则） | **9**（128 条单一面 spec 中） | 判据未落地，见 §3 |
| `R-1-CM-TEST-8` | 留根且只 import 单一面 | 0（22 个根 spec 全部零面或两面） | 判据落地即零命中 |

## 3 未能落地 / 残余不可判的判定面（实测与理由）

| 条款 | 原句 | 为什么没落地 | 实测存量面 |
| --- | --- | --- | --- |
| `R-1-CM-TEST-7` | 「一个 spec 落在哪个测试目录，由它 import 的源文件决定…报出与实际路径不符的集合为空」 | 判据本身可写（口径已试算），但落地后立刻红 9 处，消除方式是移动 9 个 spec 文件；测试文件不在本任务的文件边界内，故只回填缺口、不落判据 | 128 条单一面 spec 中 9 条不符：`dsh-cost-panel/tests/shared/route.spec.ts`、`dsh-cost-panel/tests/shared/channel-identity.spec.ts`（应落 `tests/behaviors/`）、`dsh-figma-mcp/tests/behaviors/index.spec.ts`（`tests/tools/`）、`dsh-git-worktree/tests/client/error-message.spec.ts`、`dsh-open-in-editor/tests/client/error-message.spec.ts`、`dsh-open-in-editor/tests/client/components/menu/workspace-dom.spec.ts`（`tests/client/components/workspace-menu/`）、`dsh-session-notification/tests/behaviors/host-entry.spec.ts` |
| `R-1-CM-TEST-3` | 「命名 `dsh-<被替身包名>.ts`」 | 严格口径存量红 10 处，消除方式是改 `scripts/lib/vitest.base.ts` 的替身表 `file` 与 10 个替身文件名，两者都在文件边界外；判据按「同源」判（同包名或包名 kebab 尾段 ≥2 段），前缀半边未判 | 10 处 `ui-primitives.ts`（10 个包） |
| `R-1-CM-TEST-5` | 「标题写清『什么场景下应当产生什么期望』」 | 「是否写清」无静态判据；占位词与空标题可判，语义面判不到。另：`.each` 表驱动的参数化标题、含 `${}` 插值或跨行拼接的标题不在判定面内（不是字面量，判不了） | 5508 条标题里语义模糊但不含占位词的 0 处（当前无对象）；仓内 `it.each` / `describe.each` 声明 52 处，标题在「表参之后的字面量」或 `%s` 模板里，不在判定面内 |
| `R-1-CM-TEST-6` | 「文件系统操作只允许 `os.tmpdir()` 下的临时目录」 | 完整面要追实参来源（先 `const dir = homedir()` 再写、任意绝对路径写盘），本轮只判点名的 `homedir()` / `~` 同行形态与网络面 | 现行 0 处；`os.tmpdir()` 之外的写入当前无对象（测试写盘均经 `mkdtemp` / `mkdtempSync`） |
| `R-1-CM-TEST-8` | 「import 横跨两个及以上面」 | 面集合只认 `src/client/` 与 `src/index.ts`（既有实现），`tools` / `commands` / `routes` / `behaviors` 不计；放宽属既有判据改造，不在本任务要求的 5 条之内 | 22 个根 spec 中 1 处漏判：`dsh-figma-mcp/tests/skill-bundle.spec.ts` 只 import `../src/tools/shared/tool-map.ts`（应下沉 `tests/tools/`，判成 0 面放过）；反方向的误报形态仓内 0 处 |

## 4 恢复方式核对

- #5 / #6 / #7～#12 改的是既有文件：注入前 `cp` 到 `/tmp/probe45/backup/`，注入后 `cp` 回写并 `cmp` 与改前逐字节一致（输出 `-- cmp OK`），再复跑零命中。
- #1 / #2 / #3 / #4 / #13 是新建探针：删除后复跑零命中；`tests/probe-dir`、`tests/__tests__` 目录一并删除。
- 全程未用 `git checkout --`（工作区有 4.4 的未提交改动）。
