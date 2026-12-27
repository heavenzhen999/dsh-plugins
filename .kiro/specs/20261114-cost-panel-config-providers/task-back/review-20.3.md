---
STATUS: APPROVED
TASK: 20.3
RC: 0
EVIDENCE: /tmp/review-20.3-test.log, /tmp/review-20.3-tc.log, /tmp/review-20.3-fmt.log, /tmp/review-20.3-lint.log
---

## 评审结论

- **VERDICT: APPROVED**
- **TASK: 20.3 已知限制与版本 lockstep 收口**（复审轮，第 1 轮整改后）
- **一句话总结**：首轮两条 Important 均已按 REMEDIATION 就地改写并与实作逐字对齐，门禁全 0，其余 12 条「凭据弹层」命中经逐条判定全部是否定式守卫或已删实体的追溯刻度、无一条把已删文件当现存引用；无新增问题。

### 首轮发现 → 整改后状态

| 编号 | 首轮发现 | 整改后核验 | 状态 |
| --- | --- | --- | --- |
| F1 Important | `docs/limits/cost-panel.md:58` 句末仍写「等于凭据弹层」，与同句前半段及 D4 实作矛盾 | 现为「用例 D4 只钉「`< 1000` 且等于 `add-provider-dialog` 的 `.overlay`」，不钉真实层级顺序」；与 `sidebar-strip-panel.spec.tsx:635-643` 的 `expect(dialogZ).toBe(peerZ)`（peer = `settings/add-provider-dialog.module.css` 的 `.overlay`）逐字对齐，且全句前半段「与同包另一处弹层（`src/client/components/settings/add-provider-dialog.module.css`）同值」已自洽 | **已消除** |
| F2 Important | `sidebar-strip-panel.tsx:33` 把本组件自己 portal 的 `instance-dialog` 遮罩列为「另两处弹层」之一 | 现为「才与同包另一处弹层（`add-provider-dialog`）同一层级口径：`z-index: 40`、低于官方模态层 1000」；本组件确经 `createPortal` 渲染 `<InstanceDialog />`（`:54` 导入、`:156-157` 使用），被描述的遮罩即 `panels/instance-dialog.module.css:54` 的 `z-index: 40`，自指已去掉 | **已消除** |
| S1 Suggestion | README `/state` 语义列删掉「凭据状态」后只靠「兼容面 provider 快照」隐含 | 未改，仍为非阻塞项 | 保留（不阻塞） |

### 12 条「凭据弹层」残留逐条判定（本轮重点）

`grep -rn '凭据弹层' packages/dsh-cost-panel/src packages/dsh-cost-panel/tests design docs/limits/cost-panel.md` 实测 **12 条**（src 2 / tests 9 / limits 1 / design 0），与实现者自报条数一致。逐条读后判定：

| # | 位置 | 措辞性质 | 是否把已删实体当现存指代 |
| --- | --- | --- | --- |
| 1 | `src/client/components/settings/config-provider-card.tsx:12` | 否定式守卫（「没有凭据入口、没有凭据弹层触发点」） | 否 |
| 2 | `src/client/components/settings/cost-panel-settings-card.tsx:19` | 否定式守卫（「不持有凭据弹层开关」） | 否 |
| 3 | `tests/client/components/settings/config-provider-card.spec.tsx:8` | 同上守卫注释 | 否 |
| 4 | `tests/client/components/settings/config-provider-card.spec.tsx:611` | 探测手段沿革（「凭据弹层唯一的旧触发形态」，指旧形态而非现存文件） | 否 |
| 5 | `tests/client/components/settings/add-provider-dialog.spec.tsx:290` | 探测手段沿革（「与 5.3 凭据弹层同一套探测手段」） | 否（无路径式现行引用） |
| 6 | `tests/client/components/settings/settings.spec.tsx:317` | 追溯刻度（「19.3 自已删的凭据弹层用例迁入」） | 否 |
| 7 | `tests/client/components/settings/settings.spec.tsx:1512` | 追溯刻度（「19.3 自已删…迁入」） | 否 |
| 8 | `tests/client/components/settings/settings.spec.tsx:1521` | 探测手段沿革（同 #4 句式） | 否 |
| 9 | `tests/client/components/settings/settings.spec.tsx:1525` | 追溯刻度（「19.3 删掉凭据弹层用例后…」） | 否 |
| 10 | `tests/client/components/settings/settings.spec.tsx:1569` | 否定式用例标题（「E2 设置卡不再持有凭据弹层开关」，需求 2.6 守卫） | 否 |
| 11 | `tests/client/components/panels/sidebar-strip-panel.spec.tsx:637` | 明写「凭据弹层的样式表随 19.3 删除，原对照物不复存在」 | 否 |
| 12 | `docs/limits/cost-panel.md:30` | 明写「凭据弹层与相关文案键已随 19.3 删除」 | 否 |

结论：无一条断言某现存文件是凭据弹层，也无一条以路径形式引用 `credential-dialog`；`grep -rnI 'credential-dialog'` 的命中全在 `.kiro/specs/**`、`历史计划归档`、`task-back/*.log|md`（历史记录），不在交付面。

### `lib/` 产物未跟踪 —— 证实

- `git check-ignore -v packages/dsh-cost-panel/lib` → `packages/dsh-cost-panel/.gitignore:2:lib/`，即自包 `.gitignore` 命中。
- `git status --porcelain -uall` 全量输出中**无任何 `lib/` 条目**（11 改 + 4 新，见下）。
- 该目录内 `lib/client.js` 有 4 条「凭据弹层」命中，属构建产物、未跟踪、不影响交付面——实现者的归类成立。

### 门禁复跑（本轮）

| 项 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | **RC=0**，61 文件 / 1383 用例全过 |
| `pnpm -r typecheck` | **RC=0**，`error TS` 计数 0 |
| `pnpm fmt:check` | **RC=0** |
| `pnpm lint` | **RC=0**（`--deny-warnings`） |

### 边界与新问题扫描

- `git diff --stat` 与首轮逐字相同：**11 files changed, 31 insertions(+), 29 deletions(-)**——本轮整改只改文字，未新增/减少文件面，未捎带无关改动。
- 工作区清单：11 个已修改文件 + `docs/todo/20261119-cost-panel-config.md`、`task-back/{handoff-pause,impl-20.3,review-20.3}.md` 四个新建（后者为流程产物）。
- 新增改动仅两处**注释/文档文字**（`sidebar-strip-panel.tsx:33-34`、`docs/limits/cost-panel.md:58`），无行为代码、无测试断言变动。
- 未发现新问题：`limits:58` 全句无残留自相矛盾；`strip:33` 前后文（`.overlay` 的 `z-index: 40` → 「同包另一处弹层」→「低于官方模态层 1000」）语义连贯。

### 首轮已核实且本轮未变的事实（复述一句以备查）

五处版本 lockstep 全 `0.9.0`（`package.json:3` / `src/version.ts:13` / `tests/version.spec.ts:27` / 包 `README.md:3` / `docs/limits/cost-panel.md:3`），沿革类 `v0.8.0/v0.8.1` 原样保留；`docs/limits:30`（凭据唯一来源、实例不再持有凭据、面板无凭据面）与 `:63`②（凭据可解析的自定义通道同等进候选）已按退场后口径就地改写；README 配置单位为「provider + 额度类型 + 阈值」；四项遗留（todo 登记、两份设计台 html、三处来源引用、i18n `KEY.description` zh/en）均收口；`docs/todo` 条目字段齐全、行号（`state.ts:181-193` / `:341-343` / `:169-174`）经比对准确、引入提交 `346cc3b` 属实。
