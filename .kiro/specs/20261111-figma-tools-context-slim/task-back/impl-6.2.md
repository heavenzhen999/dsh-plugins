# impl · 6.2 工具面文档同步

- 任务：`.kiro/specs/20261111-figma-tools-context-slim/tasks.md` 6.2
- 需求：requirements.md 3.3；设计：design.md › Components and Interfaces › 文档 › DocsAndVersion
- Task Brief：[brief-6.2.md](./brief-6.2.md)
- 状态：READY_FOR_REVIEW

## 改动落点

| 文件 | 改动 |
|---|---|
| `packages/dsh-figma-mcp/README.md` | 8 处「6 个」→「5 个」（行 6 / 64 / 108 / 129 / 133 / 141 / 152 / 162）；删工具表 `figma_approval_reset` 整行（原 73）；删「保留为兼容入口，调用无副作用」一句（原 85） |
| `docs/limits/figma-mcp.md` | 4 处「6 个」→「5 个」（行 13 / 19 / 24 / 50），其中行 24「6 个 facade 入口」→「5 个」 |
| `README.md`（根） | 行 16「+ 6 个 figma_* 原生工具」→「+ 5 个」 |
| `packages/dsh-figma-mcp/src/behaviors/session-port.ts` | 行 16 旧名举例 →「可经内部 `forget` 清除」；行 57 旧名举例 →「父会话清空放行记录（`forget`）后子会话立即失效」 |
| `packages/dsh-figma-mcp/src/index.ts` | 行 220 注释补工具面：「同时驱动**工具面注册/注销**、桥重挂与技能注册/注销（三者都以 `enabled` 为唯一开关）」 |

## 验证证据

| 命令 | 结果 |
|---|---|
| `grep -rn 'figma_approval_reset' packages/dsh-figma-mcp docs/limits/figma-mcp.md README.md --include='*.md' --include='*.ts' --include='*.mjs' --include='*.json' \| grep -v '/lib/' \| grep -v node_modules \| grep -v '/tests/' \| wc -l` | **0** |
| `pnpm -C packages/dsh-figma-mcp test` | **RC=0**，18 files / 455 tests passed（含 `[2.3] 5 个工具声明合计 6958 字符`） |
| `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=0**（`tsc --noEmit`） |
| `npx oxlint src/behaviors/session-port.ts src/index.ts` | **RC=0**，0 warnings / 0 errors |

RED 阶段：文档/注释类任务无可先用例 → N/A。改动前基线 grep 命中 2 处文档旧名 + 3 处注释旧名（session-port ×2、index 无旧名但缺工具面），改动后归零。

## 刻意不改的点位

- 上游计数口径：117 / 107 / 24 读 / 82 写 / 33 覆写 / 8 删除 / 10 不放行，一字未动；只改「入口个数」。
- `docs/limits/figma-mcp.md` 的档位表：本就没有旧入口行，与 5 个实际入口已经一致。
- `packages/dsh-figma-mcp/tests/**` 的旧名断言（`tool-map.spec.ts` / `tool-registry.spec.ts` / `behaviors/index.spec.ts`）：任务 3.1 留下的**负面回归证据**，保留。
- `历史计划归档`（v0.2.0 / v0.3.0 / v0.3.3 归档）：历史记录，不改写。
- `packages/dsh-figma-mcp/lib/**`：`tsc` 构建产物，gitignore 内。
- 工具实现、参数 schema、版本号 0.4.3、`tasks.md`：均未触碰。

## 评审遗留整改（同任务内第二波）

评审首轮 APPROVED 但指出 `src/` 下同类口径仍有 5 处「6 个」未收口，其中 i18n 一条是用户可见文案：

| # | 位置 | 性质 | 改动 |
|---|---|---|---|
| 1 | `src/client/i18n/index.ts:82` | **用户可见**设置卡 `enabledDesc`（zh） | 「把 6 个 Figma 工具注册给模型」→ **5 个**（措辞保持；对应 `en` 表行 107 早已是 5 个，本次补齐 zh/en 一致） |
| 2 | `src/index.ts:47` | 注释 | 「注册 6 个原生工具」→ 5 |
| 3 | `src/index.ts:49` | 注释 | 「6 个工具全不出现」→ 5 |
| 4 | `src/index.ts:135` | 注释 | 「6 个 figma 工具照常注册」→ 5 |
| 5 | `src/behaviors/skill.ts:109` | 注释 | 「不影响 6 个 figma 工具」→ 5 |

无 i18n 字面断言需同步：`tests/client/components/settings/*` 不比对 `enabledDesc` 文案原文，全量 455 条仍全绿。

### 复核证据（整改后重跑）

| 命令 | 结果 |
|---|---|
| `grep -rnE '(^|[^0-9])6 个' packages/dsh-figma-mcp/src --include='*.ts' --include='*.tsx' \| grep -v '/lib/'` | 仅剩 `src/version.ts:4`「与 **6 个兄弟包** 一致」——兄弟包数量，与工具面无关，不改；`tool-map.ts:88` 的「26 个上游 read」是子串误命中，已由 `[^0-9]` 前置排除 |
| `grep -rn 'figma_approval_reset' packages/dsh-figma-mcp/src packages/dsh-figma-mcp/README.md docs/limits/figma-mcp.md README.md` | **0** |
| `pnpm -C packages/dsh-figma-mcp test` | **RC=0**，18 files / 455 tests passed |
| `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=0** |
| `npx oxlint i18n/index.ts index.ts skill.ts` | **RC=0**，0 warnings / 0 errors |

## CONCERNS

- 根 `README.md:16` 的工具数不在票面列举的两个文件内，但同属「对外文档工具数」口径，一并改 5（doc-only，无风险）；若要严格限定范围可回退该一处。
- `src/version.ts:4` 仍是「6 个兄弟包」：指 monorepo 内兄弟包个数，不是 figma 工具数，故未动；若要求 `src` 下 `6 个` 字面量绝对清零，需先确认兄弟包实际个数再单独改。
- zh/en 两表原先不一致（en 已是「5 个」、zh 仍是「6 个」），说明此前某轮只改了 en；本次已对齐，无遗留。
