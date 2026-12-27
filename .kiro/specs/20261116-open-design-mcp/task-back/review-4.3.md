---
VERDICT: APPROVED
TASK: 4.3 端到端冒烟：真实连一次 Open Design（整改第 2 轮后的复评，本票第 3 次评审）
RC: 0（本轮自跑：`pnpm check:standards` RC=0（19 族）、`pnpm check:repo` RC=0（18 段 / 10 包）；`git status` 仅 `M docs/limits/open-design-mcp.md` + 三个 untracked md，源码零改动；探针未重跑——本轮只改 md，不影响上轮已复现的 `RC=0 / toolCount=22`）
EVIDENCE: 本文件；`task-back/e2e-smoke.md`（180 行，本轮改动为 `:6`、`:141`、`:154`）；`docs/limits/open-design-mcp.md:14-15`；上游出处逐个打开核对：`packages/boot/app-boot/src/plugin-compatibility.ts:69,71,76-81,99-100`、`packages/boot/plugin-manager/src/operations.ts:524-526`、`packages/boot/plugin-manager/src/index.ts:570,1087`、`apps/cli/tests/plugin-compatibility.expected.e2e.ts:39`
---

## 发现明细

### 上轮 I4 → 闭合

`e2e-smoke.md:154` 已就地改写为双重原因、同强度：「**本票未覆盖运行期观察**，原因是双重的：本票硬约束禁止写 profile（越界），且当前宿主 `0.2.2-rc.2` 下 `dsh plugin add` 本就会被兼容性校验拒绝（第四节 (b)），故运行期观察在本机不可达——不是本票选择不做。」原分句（前缀静态来源 `tools.ts:92` + `SERVER_NAME='open-design'`、注册链路单测归 4.1）完整保留，未因改写丢信息。

三处现已同强度、不再有两种读法：
- `:21`（首节）「未经 DSH 注册（注册即写 profile，越界）」+ 「「装不进本机 profile」的确切原因，见第四节」；
- `:124`（第四节 (b)）「不是没做，是做不成」；
- `:154`（第五节）双重原因 + 「不可达」。
全文再扫「越界 / 本票不做 / 没做 / 不可达」四处命中，无「越界即唯一原因」的旧句残留；`:158` 的「本票不做」是第六节步骤清单的引导句，且 `:167` 已给 `dsh plugin add` 标注「当前会被兼容性校验拒绝（第四节 (b)）」。

### 上轮 S2、S3 → 闭合

- `:141` 已补全三段证据链并**加标注**：`operations.ts:524–526`（`incompatiblePlugin`）→ `index.ts:570,1087`（抛 `ManagementFailure('incompatible-version')`）→ `apps/cli/tests/plugin-compatibility.expected.e2e.ts:39`（`expect(refused.exitCode).toBe(1)`）；末句「**本票未实跑 `dsh plugin add`**（跑即写 profile，越界）……退出码非本票亲测」把证据级别写死，与第四节 (a)「没有证据」同一纪律。
- `:6` 日志清单已补 `impl-4.3-compat.log`，与 `:125` 的引用对齐。

### FYI（非阻塞，且是我上轮的一处误判更正）

`:141` 里 `app-boot/src/plugin-compatibility.ts:69` 与 `:78` 两处指位偏：`:69` 是筛选行（`if (name !== '@deepseek-ai/dsh' && !name.startsWith('@deepseek-ai/dsh-')) continue`），真正的 `satisfies` 比对在 `:71`；`:78` 落在 `evaluatePluginCompatibility` 的 docblock 注释内（「every @deepseek-ai/dsh or @deepseek-ai/dsh-* peer must match」），`exempted` 的精确版本匹配实际在 `:99-100`（`Object.hasOwn(exemptions, key)` + `exemptedVersions?.includes(runtimeVersion)`）。两处都在同一文件、语义方向正确、三行内可定位，不影响「装不上」的判定；我上轮把这两处一并判为「语义相符」属核对不细，此处更正。顺手可改为 `:71` 与 `:99-100`，不改也成立。

## 逐条核实

1. **上轮 Important 是否闭合，三处是否同强度** —— 闭合。`:154` 已改为双重原因并明确「不可达」；`:21` 的指针与 `:124` 的「不是没做，是做不成」三者方向一致；两轮前「第五节只写越界」的读法已不存在。
2. **`:141` 新补三处出处是否真实、语义相符（逐个打开核对）** —— **全部成立**。`plugin-manager/src/operations.ts:524` = `if (issue !== undefined && !issue.exempted)`、`:526` = `issues.push(incompatiblePlugin(issue))`（区间 524–526 精确）；`plugin-manager/src/index.ts:570` 与 `:1087` 均为 `throw new ManagementFailure('incompatible-version', [incompatiblePlugin(compatibility)])`（另有 `:1045` 走 `run.incompatible` 分支，未列属可接受）；`apps/cli/tests/plugin-compatibility.expected.e2e.ts:39` = `expect(refused.exitCode).toBe(1)`，正是 `dsh plugin add` 被拒的退出码断言。三处与文档措辞一一对应。
3. **有没有引入新问题** —— 无。本轮改动是 `:6` 补一个文件名、`:141` 补证据链与「未实跑」标注、`:154` 一句改写，均未新增段落、未删既有事实、未新增旧说法；「未实跑 `dsh plugin add`」的标注**保留且比上轮更明确**（另有「退出码非本票亲测」）；`check:standards` / `check:repo` 双 RC=0；用户环境仍未被触碰（`~/.dsh` mtime 未变、profile 无 `open-design` 条目、git 仅两份 md 与台账）。
