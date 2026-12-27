---
VERDICT: APPROVED
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## Review Verdict

- VERDICT: APPROVED（第 3 轮；第 2 轮 REMEDIATION 逐字落地，判据 = 是否等于目标文本）
- TASK: 4.2
- MECHANICAL_RESULTS:
  - Tests: PASS（本票零代码面，无测试可跑；评审自跑 `node scripts/check-repo.mjs` / `check-standards.mjs` / `check-gate.mjs` → RC=0 / 0 / 0）
  - TBD/TODO grep: CLEAN（`docs/limits/cost-panel.md` 0 命中）
  - Secrets grep: CLEAN（diff 0 命中，仅公开计费地址常量）
  - Static checks: PASS（`check:repo` 含 limits 段「三节存在 + 后果词 + 无计划坐标」零命中；`check:standards` / `check:gate` RC=0）
  - Boundary: WITHIN（`git diff 511f93b3` = `1 file changed, 2 insertions(+), 2 deletions(-)`，仅两 hunk `@@ -12,7 +12,7 @@` / `@@ -60,7 +60,7 @@`，实改第 15、63 行；第 3 行仍 `v0.11.0`；`:62` 未动；`packages/**`、`tasks.md`、其它 `docs/**` 零改动；`git status --porcelain` 仅该文件 + 未跟踪两份 task-back 回执）
  - Boundary audit: CLEAN（只动登记文本，未跨实现面、未新增接线）
  - RED phase: N/A（文档票）
- FINDINGS:
  1. **第 2 轮 REMEDIATION 逐字落地（机器比对，非目视）**：以 `python3` 取 `docs/limits/cost-panel.md` 第 63 行原文与目标文本做子串断言——标题 `组合错了只表现为读不出该通道的数` → `True`；完整目标分句（含「同域三套（`deepseek` / `opencode-go` / `openrouter`）」「`error` / `unauthorized` 态、无数值」「要么读到厂商自己那份账、要么该根拒绝这枚中转凭据而失败」三处）→ `True`；旧写法 `读不到数（`error` 态、无数值）` → `False`（已消失）。
  2. **句内相抵已消除**：主句收窄为「同域三套指到不实现该接口的通道上会失败」，「固定源两家不随通道走，绑到自建中转上要么读到厂商自己那份账、要么…失败」作为例外与 `:15` ② 逐字同向，末句「两种情况都不会读到别的通道的数」为两条分支的共同结论——不再出现「无数值」与「读到账」互相否定；失败态按 `error` / `unauthorized` 分写，与 `http.ts:71-72`、需求 2.5 一致。
  3. **无新增问题**：`:63` 仍是 `## 实例化的已知限制` 下的同级 bullet，未加列、未加标题层级、未加「原先…现改为」段落；上轮已闭合项（端点/相对路径改由方案决定、凭据由通道决定、Open Design 例外、缓存键「端点」分量为 `binding.baseUrl`）原样保留；`:15` 与第 2 轮逐字相同（含 `:15` ① 的 `timeout` / `network-error` 分支）。
  4. **FYI**：`:15` ① 的 reason 枚举未补 `invalid-json`，该缺项由上轮已认可的「等既有 reason」兜住，属非阻塞、不影响本票验收。
- REMEDIATION: 不适用
- SUMMARY: `:63` 与目标文本逐字一致、句内相抵与失败态口径已消除，第 1 轮旧口径与缓存键口径两项整改保持闭合，边界与第 3 行未动、门禁 RC=0，本票通过。

### 验收对照（任务原文三事 + requirement 5.1）

| 任务要求 | 落点 | 判定 |
| --- | --- | --- |
| 限制文档改写端点表：固定计费根 | `:15` 字面量列 `command-code` 固定根 + 推理地址 `/provider/v1` + `GET {该根}/credits`（`billing-base.ts:24,61-63`） | 成立 |
| 自建中转不兼容 | `:15` 失效后果列 ②；`:63` 例外分句「固定源两家不随通道走…要么读到厂商自己那份账、要么…失败」 | 成立（需求 5.1 后半） |
| 本地档案缺失呈现为读取失败 | `:15` ③：`error` + `no-endpoint`、零请求、不跨厂商回落（`design.md:291`、`registry.ts:115-116`），后果档「报错 / 拒绝（…界面读取失败）」 | 成立 |
| 「上游变更时安全降级」由 4.1 的 404 用例承接 | `:15` ① 末句点名 `packages/dsh-cost-panel/tests/behaviors/balance/balance.spec.ts` 与用例名；`balance.spec.ts:344-355` 实测 `status==='error'` + `reason==='http-404'`、401 → `unauthorized` 且 `fetchedAt===0` | 成立 |
| 五套方案的端点来源（就地改写而非注记） | `:15` 字面量列五条与 `billing-base.ts:56-69` 逐条对应；原「两条第三方计费端点」行被整体替换，仍是原三列表 | 成立 |
