---
STATUS: APPROVED
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.md
---

## 变更摘要

- 独立复核 `git diff`：工作区 9 个文件（7 src 仅注释行 + 2 测试），未越界到 `docs/**`、README、版本号与 `tasks.md`；`task-back/impl-5.1.md` 为新增未跟踪文件，符合交付形态。
- 注释改动逐条核到真实代码：`src/index.ts:108` 的 `apply` TSDoc 事实正确（`ctx.effect` 210/291 内建事件订阅、`ctx.webServer.register` 403、`scheduler.start/stop` 405/412 与 disposer 返回均在同一 effect）；`harness-providers.ts:25` 的全路径存在；`route-face.ts:22`、`state.ts:128`、`protocol.ts:59` 的「掩码只取自宿主描述」与 design:604 一致；`quota.ts:65`、`types.ts:241` 旧配置文件提法已退场。
- 门禁证据新鲜（`impl-5.1.log` 22:34:07 晚于最后改动 22:30:58）：test 85 files/1903 passed、typecheck、build、fmt:check 均 RC=0；冒烟 RC=1 为真环境阻断（`which dsh` 空、三处候选路径均无），已落盘复跑条件，未伪造。
- 独立复核 `node scripts/check-repo.mjs` RC=1，恰为 2 处且均为 5.2 归属（`cost-panel-llm` 登记行、`cost-panel-credentials` 的 `// degrade:` 标记）。
- 独立复核残留扫描：11 个模式中仅 `tests/behaviors/harness-providers.spec.ts:309` 1 处临时旧配置文件路径，属 design:567 指定的负向用例；`maskSecret`/`readExplicitKey`/`channelTargets`/`SettingsReader` 等其余模式零命中；无 TBD/TODO/FIXME、无硬编码密钥。
- 结论：5.1 边界内的注释清理与回归验证成立，APPROVED；3 条非阻塞项（见证据明细）交 5.2 / 控制器裁决。

## 证据明细

### 机械检查

| 项 | 结果 | 依据 |
|---|---|---|
| Tests | PASS | 落盘证据 `impl-5.1.log:106-107`（RC=0，85/1903）；未重复跑全量（`kiro-heaven-custom`「验证合并」） |
| typecheck / build / fmt:check | PASS | 同上 RC=0（`impl-5.1.log` 各段） |
| TBD/TODO grep | CLEAN | 9 个改动文件零命中 |
| Secrets grep | CLEAN | 新增行无 `sk-` 形态字面量；夹具仅 `placeholder-*` |
| Static checks | PASS | 独立跑 `check-repo` RC=1，2 处均归 5.2（design:595、tasks.md:99） |
| Boundary | WITHIN | `git status --porcelain` 仅 7 src + 2 tests + 未跟踪 `impl-5.1.md` |
| Boundary audit | CLEAN | 无新增跨边界依赖；改动不改任何运行时行为 |
| RED phase | N/A | 注释清理与用例计数调整，无行为变更 |

### 需求对应

- 1.4 / 5.2：源码与测试无旧配置文件读点（`settings.yaml`、`parseHarnessSettings`、`readDiscoveredCredentialRef`、`HARNESS_*`、`SettingsReader` 零命中）；桩驱动面（`tests/stubs/host-services.ts`）覆盖 10 个测试文件。
- 2.6：`maskSecret` 在 `src`+`tests` 零出现，三处注释改为宿主描述来源；无明文出口（`sk-` 扫描 0、包内既有「出口不含明文」断言随全包绿）。
- 4.1–4.6：本次未改行为，输出字段集/候选/损坏态断言未动（quota 例名文案改动、断言未变），全包 1903 通过。
- 5.2：docs/README/版本号/降级登记与 `// degrade:` 均未触碰，交接项明确。

### 发现（非阻塞）

1. `Suggestion` — `tests/behaviors/credentials-by-channel.spec.ts` 删除「依赖面里没有 channelTargets 硬编码表」类型缺失断言（1904→1903），该性质失去编译期守卫；`credentials.spec.ts:445-446` 仍保留同类缺失断言，口径不一致。等价恢复法：不改文本命中扫描即可断言依赖键白名单（如 `Object.keys(stubDeps)` 精确相等），无需出现 `channelTargets` 字面量。
2. `FYI`（需裁决） — 残留扫描的 1 处命中是 design:567 明文要求的负向用例（存在旧文件也不影响发现），与 design:596 及 tasks.md:92「残留扫描清零」的措辞直接冲突；实现者按 567 优先并留痕，review-2.2 有同口径先例。建议由控制器在 5.2 收口时就该措辞给出裁决（或把用例的临时文件改名为非命中形态并保留「不读任何文件」断言）。
3. `FYI`（交接） — `src/shared/types.ts:243` 新文案「本包也不再读取该字段取凭据」与遗留默认解析器 `src/behaviors/balance-scheduler.ts:103-117`（`:213` 缺省回落）不完全相符：生产组合根已注入宿主服务解析链（`index.ts:325`），但该模块仍可读旧行 `apiKey` 取凭据，且 `src/shared/config.ts:151` 以 `apiKey` 非空白判定旧行迁移。属 5.1 四个残留类别之外、且被 requirements「旧 providers 行只读兼容」覆盖的张力，建议在 5.2 限制文档或后续 spec 中显式收口；本次不作为驳回理由。

### 冒烟与门禁口径

- `pnpm smoke` RC=1：`scripts/smoke.mjs:14` 自述前置为 PATH 上有 `dsh` CLI；`which dsh` 空、`/usr/local/bin`、`/opt/homebrew/bin`、`~/.local/bin` 均无该文件，环境阻断成立，任务允许「记录无法运行的环境阻断」已满足。
- `check-repo` RC=1 的 2 处均属 5.2 显式交接（`cost-panel-llm` 登记、`cost-panel-credentials` 标记），不计入 5.1 失败。
