STATUS: READY_FOR_REVIEW
TASK: 5.1
RC: 0（残留检索 `rg -n '三家|3 家' packages/dsh-cost-panel/README.md docs/limits/cost-panel.md` → rc=1 即零命中；`git status --porcelain` = 仅两文件）
EVIDENCE: /tmp/impl-5.1-residual.log · /tmp/impl-5.1-evidence.log · /tmp/impl-5.1-gitstatus.log · /tmp/impl-5.1-rg.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 5.1
- TASK_BRIEF: 已知限制文档按既有栏目就地登记三项事实（①两条端点均为私有、改名即断、不承诺稳定 ②Command Code 侧尚未真机验证 ③Open Design 计费检查为预览语义、有效期约一分钟）；包 README 的通道数量、能力说明与设置卡说明改为五家口径并说明两家新通道是订阅窗口类（只显示 5 小时窗与周窗的已用百分比与重置时间、不显月窗与钱包余额、不新增只读工具）；全文零「三家」残留；不动版本号、源码、测试
- FILES_CHANGED: docs/limits/cost-panel.md、packages/dsh-cost-panel/README.md
- REQUIREMENTS_CHECKED: 7.1
- DESIGN_CHECKED: Components and Interfaces → Command Code 适配器、Open Design 适配器、通道类别常量、设置卡类别判定
- RED_PHASE_OUTPUT: 不适用（纯文档口径任务，无行为变更、无测试可先红）。改动前基线证据：`rg -n '三家|3 家' packages/dsh-cost-panel/README.md docs/limits/cost-panel.md` 命中 6 处（README 行 6/55/57/82/173 与 docs 行 30）
- TESTS_RUN: 文档类改动不触代码门，不跑 check:all。执行校验：①残留检索 rc=1（零命中，见 /tmp/impl-5.1-residual.log）②四项登记各命中 1 处（私有端点 / 尚未真机验证 / 预览语义，见 /tmp/impl-5.1-evidence.log）③`git status --porcelain` 在回执写入前仅两文件
- CONCERNS: ①README 设置小节原文「看起来像互不相干的三块」已改为「小块」——该「三块」指旧 UI 的配置项卡片数量、与通道数量无关，改后彻底消除数字歧义；回执文件本身属 task-back 产物，`git status` 会多出一项未跟踪文件（源码/文档改动仍只有上述两个）。②docs 行 30 的「三家一律抓取」随同步改为「五家」，与 README 同一口径，无新旧并存。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 无
- MISSING: 无
- EVIDENCE: docs/limits/cost-panel.md:15（表格新增「两条第三方计费端点」行，登记两个 URL 字面量、改名即断、不承诺稳定性、baseUrl 可覆盖）；docs/limits/cost-panel.md:33（「新增两条订阅窗口通道的验证边界」条目，登记未真机验证与 funding-check 预览语义 validUntil 约一分钟）；docs/limits/cost-panel.md:31（三家→五家）；packages/dsh-cost-panel/README.md:5-7（引言五家）、54-62（轮播五家 + 两种卡面 + 两家订阅窗口类说明与不新增只读工具）、87-94（Provider 行五家与按通道类别判定）、99-100（低额阈值为订阅窗口类通道）、183（配置表五个 provider id 与五家行）

## 变更摘要

1. docs/limits/cost-panel.md「依赖的非公开契约」表格新增一行：两条第三方计费端点（Command Code `/credits`、Open Design 两跳 funding-check）均为私有端点，改名/改路径/下线即断、不承诺稳定性，仅 baseUrl 可覆盖。
2. docs/limits/cost-panel.md「已知功能缺口（不修的理由）」新增一条：Command Code 侧尚未真机验证（本机无可用 key，响应形状按上游文档推定）；Open Design 的 funding-check 为预览语义（validUntil 约一分钟），并说明解析「不认识就省略该窗」的降级口径。
3. docs/limits/cost-panel.md「连续失败不再有自动禁用兜底」条目内「三家」改为「五家」。
4. README 引言、轮播、设置卡、配置表四处通道数量改为五家（DeepSeek / Open Code Go / OpenRouter / Command Code / Open Design）。
5. README 轮播小节按通道类别拆分卡面语义（金额类给绝对余额、订阅窗口类只给百分比），并单独说明两家新增通道只显示 5 小时窗与周窗的已用百分比与重置时间、不写月窗、不显示钱包余额、不新增只读工具。
6. README 设置卡小节补「卡内项目按通道类别决定」判据（`PROVIDER_KINDS[id] === 'percent'`，不按 provider 名特判），Provider 行标题补两家显示名，低额阈值适用范围改为订阅窗口类通道。
7. README 配置表 provider 键列表补齐 `.command-code` / `.open-design`，行说明改五家；版本号、源码、测试、tasks.md 均未改动。
