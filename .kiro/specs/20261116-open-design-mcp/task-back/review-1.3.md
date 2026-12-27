---
VERDICT: APPROVED
TASK: 1.3
RC: 0
EVIDENCE: task-back/review-1.3.md
---

## 发现明细

1. **FYI（断言范围）** `tests/version.spec.ts` 共 3 组断言：共享 helper `assertVersionMatchesPackageJson` +
   显式 `PLUGIN_VERSION.version === pkg.version`（`pkg` 由 `new URL('../package.json', import.meta.url)` 直读包根，
   不依赖 cwd）+ 短名去 scope + 字面量回归 `toBe('0.1.0')`。票面写的是「只断言 `package.json` 与 `version.ts`
   的版本号一致」；后两组严格讲是「同文件内的相邻元数据断言」。判定不越界，依据：与仓内 8 个兄弟包
   `tests/version.spec.ts`（对照 `packages/dsh-figma-mcp/tests/version.spec.ts:19-32`）逐行同形，且只读
   `package.json` + `src/version.ts` 两个来源，**没有**触碰 README 行号或 `docs/limits/**`（那属 1.8）。

2. **FYI（能否真失败：已用变异实测）** 静态读 `packages/dsh-plugin-shared/src/version.ts:52-61`（比较
   `pkg.version` 与 `constant.version`，不等即 throw）+ `:64-68`（缺 `pkgJson` 时读 `process.cwd()/package.json`）。
   实测：把 `src/version.ts:20` 的字面量临时改成 `'9.9.9'` → `vitest run` RC=1，
   `FAIL … 常量与 package.json.version 一致（共享 helper）` 报
   `assertVersionMatchesPackageJson: 版本不匹配（期望 9.9.9，实得 0.1.0）`，
   字面量回归同时红（`expected '9.9.9' to be '0.1.0'`）= 2 条失败。随后 `cp` 还原，`md5 -q` 与备份一致
   （95e3ff2c88e7097f069a4e5e1f22c00e），`git status --porcelain -uall` 文件面无变化。

3. **Suggestion（非阻塞）** `src/version.ts:19` 注释把版本写死为「与 `package.json` 的 0.1.0 锁步」；
   升版时这行注释会滞留（无门禁覆盖）。建议改为不带字面量的「与 package.json 版本锁步」。
   与 1.8 的 README/limits 断言不冲突——三者同向（都是必须随手改的 lockstep 点位），无方向相反的硬编码。

4. **FYI（`check:repo` 现状）** 实测 `pnpm check:repo` RC=1，3 处全部是承接项：
   `packages/dsh-open-design-mcp/README.md: 缺少必备文件`（R-2-CM-PKG-2，1.8）、
   `packages/dsh-open-design-mcp/src/index.ts:1: 模块根缺少 Config 的值再导出`（R-1-HS-CFG-1，1.5）、
   `docs/limits/open-design-mcp.md: 缺少已知限制文档`（R-2-CM-PKG-6，1.8）。
   `grep -cE "RT-2|RT-8|RT-9|RT-10"` 计数 0 —— 票面要求的四条零命中成立。

5. **FYI（1.2 面未被动）** `git status --porcelain -uall` 与本轮开始时逐行相同：仍只有
   `M pnpm-lock.yaml`、`M pnpm-workspace.yaml`、1.2 的骨架十文件 + `version.spec.ts`。
   mtime 佐证 1.3 未回写 1.2 面：`pnpm-lock.yaml` 11:19:57、`pnpm-workspace.yaml` 11:21:35、骨架文件
   11:19:44–11:22:35，而 `tests/version.spec.ts` 为 11:37:34（唯一落在 1.3 窗口内的文件）。
   `pnpm install --frozen-lockfile` RC=0（`Already up to date`）证明锁与 `package.json` 自洽，无被回退。

6. **FYI（跨票，不阻断本票）** `pnpm-workspace.yaml` 相对 HEAD 的差异里，既有行
   `'@deepseek-ai/dsh-client-ui-primitives@0.1.1-rc.2||0.1.5-rc.1||0.1.7-rc.1'` 变成 `||` 两侧带空格。
   该改动落在 1.2 窗口（11:21），非本票所为；semver 层等价，但属对既有行的无理由格式化。
   建议 1.2 合并前确认一次非 frozen 安装仍能正常豁免，避免 `minimumReleaseAgeExclude` 静默失配。

## 逐条核实

### 票面六条「可观察完成」

| # | 票面判据 | 实测 | 结论 |
|---|---|---|---|
| 1 | `pnpm install --frozen-lockfile` RC=0 | RC=0（238ms，`Already up to date`，pnpm 11.28.5） | 达成 |
| 2 | 本包 `typecheck` RC=0 | RC=0（`tsc --noEmit` 无输出） | 达成 |
| 3 | 本包 `test` RC=0 且 version.spec 通过 | RC=0，`Test Files 1 passed (1)` / `Tests 3 passed (3)`；`--maxWorkers=1` 生效（并发压 1） | 达成 |
| 4 | `pnpm -r build` RC=0 且 `lib/index.js`、`lib/client.js` 均在 | RC=0；两文件均存在，本次重建时间 11:43 | 达成 |
| 5 | `check:repo` 中 `R-1-CM-RT-2`/`RT-8`/`RT-9`/`RT-10` 零命中 | 四条 grep 计数 0（全量 RC 1 的 3 处均为 1.5/1.8 承接项，票面明文豁免） | 达成 |
| 6 | 锁内三包 `resolved` 落在 1.2 区间内、`package.json.version` 为 `0.1.0` | 锁内 open-design-mcp importer：`dsh-mcp-client` / `dsh-mcp-manager` / `dsh-host-webserver` 三行 `specifier: '>=0.2.2-rc.4 <0.3.0'` → `version: 0.2.2-rc.4(...)`；`package.json:3` = `0.1.0` | 达成 |

### 五项重点核实

1. **只断言两处？** 是。来源仅 `package.json` 与 `src/version.ts`；无 README / `docs/limits` 行号断言。
   断言可失败已由变异测试证实（发现 2），非「只会永远绿」的空壳断言。
2. **「短名去 scope」「字面量回归」是否越界？** 不越界：同一票指定文件内、只读同一对来源、
   与兄弟包同形；`0.1.0` 的 pin 属仓内既定形态（`dsh-figma-mcp` 为 `0.4.3`），1.8 补 README/limits
   断言时是同向追加，不产生冲突。仅发现 3 的注释硬编码值得后续清理。
3. **自跑 `test` 与 `frozen-install`？** 均已自跑：install RC=0；test 共跑 3 次（基线、变异、还原后复验），
   基线/复验 RC=0 且 3 passed，变异 RC=1 且 2 条红。
4. **工作区面**：`git status --porcelain -uall` + mtime 证明 1.3 只新增 `tests/version.spec.ts`；
   1.2 骨架、`pnpm-lock.yaml`、`pnpm-workspace.yaml` 未被回退或改写（发现 5、6）。
5. **越界**：`tasks.md`、`design/**`、根 `README.md`、`docs/limits/**` 在 `git status` 中零出现；
   HEAD 仍停在 1.1 的 `32d3f66`，本票未提交（按控制器决定与 1.2 合并成一次提交）。

### 需求与设计一致性

- `_Requirements: 5.1_`：5.1 的可观察行为（设置区入口呈现注册与连接状态）不属本票实现面；本票承担的是
  它的机械前置——版本 lockstep 点位与可冻结锁、可构建状态。无 5.1 行为被本票削弱或替换。
- 无 design 章节对本票提出结构约束（非行为类），未发现对 design 强制选项的静默替换。
- RED 阶段：本票为非行为类，协议 §5 判 N/A；实现者仍留了「加文件前 `test` RC=1 `No test files found`」
  的失败输出，与本复核实测的基线状态一致。
- 测试质量：断言针对真实 lockstep 契约（读盘 + helper + 字面量 pin），破坏实现即红（已实测），非搭架子。
