---
STATUS: DONE
TASK: 8.1 九包版本 lockstep（第 2 轮复评）
VERDICT: APPROVED
EVIDENCE: task-back/impl-8.1.md；/tmp/rev81b-checkrepo.log；/tmp/t81-fix-*.log、/tmp/t81-full-*.log
---

## 变更摘要

- 第 1 轮两处阻断均已整改：`session-notification/tests/package-assets.spec.ts:25-26` → `0.16.0`；`figma-mcp/src/behaviors/bridge-client.ts:72` 的 `CLIENT_INFO.version` → `0.16.0`；上游 `0.6.0`（`@figwright/mcp` 声明、`BRIDGE_VERSION`、release tag、`serverInfo` / `pluginVersion`）全部保持原值。
- 自查追加 ui-plus 两份 `.module.css` 头注 → `v0.16.0`：结果正确、非多余（属「当前版本声明注释」，与 3 处 README 示例注释同类）；只改这 2 行，未碰 git-worktree 的 5 处历史标签，无越改。
- 独立计数：包版本硬断言恰 10 行（9× `tests/version.spec.ts` + `package-assets.spec.ts:26`），取值全 `0.16.0`；另 2 行 `toBe('0.6.0')` 为上游 `pluginVersion`、1 行为 `BRIDGE_VERSION`，不属点位。
- 旧值扫描自跑复现 37 行：上游 Figwright 25 + 宿主 SDK `0.2.1-rc.2` 2 + 历史/协议/数据体标签 10；「本包当前版本残留 0」成立。
- 自跑 `check-repo`：`RC=1`，`SHARE-4`×6、`DEP-2`=0、`RT14`=0；九包全量套件 278 文件 / 5747 项，逐包核对证据日志与自报一致。
- 待裁决项结论：那 10 行是历史沿革/协议/数据体版本标签，不是包当前版本；清零会篡改追溯语义，本票不处理，也不作为 8.2 的动作（8.2 是文档形态面，不碰测试标题与源码注释）。
- 改动面：48 文件、58 insertions / 58 deletions，全部版本面；无行为代码、无新增升级说明、`tasks.md` 未动。

## 证据明细

### 重点四项

1. **ui-plus 头注**：`src/client/components/badge/badge.module.css:1`、`src/client/behaviors/ui-plus.module.css:1` 现为 `v0.16.0`；ui-plus `src`+`tests` 内 `rg 'v0\.\d+\.\d+'` 只剩这 2 行，无其它版本声明、无漏改。归类别贴错：属「当前版本声明注释」，不是「自身上报版本」——后者专指 `CLIENT_INFO` 这类运行期上报；两者在零残留口径下同效，故非阻断。
2. **硬断言计数**：`rg "toBe\('0\.[0-9]+\.[0-9]+'\)" packages/*/tests` = 12 行，扣除上游 `mount.spec.ts:244,292`（`pluginVersion`）与 `bridge-client.spec.ts:210`（`BRIDGE_VERSION`）后 = 10 行，逐行 `0.16.0`，与自报一致。`pkg.version` 形式的断言仅 `package-assets.spec.ts:26`；其余 `.version` 断言是 `MANIFEST_VERSION` / `BALANCE_CACHE_VERSION` 等内部 schema 版本，与包版本无关。
3. **37 行分类**（自跑 `rg -nP` 加数字边界，避免 `10.4.0` 误命中；范围同自报 `packages/*/src` + `packages/*/tests`）：
   - 上游 Figwright 25：`figma-mcp/src/shared/config.ts:41,49,55`、`tools/shared/tool-map.ts:4,127`、`tools/shared/tool-runtime.ts:116`、`client/i18n/index.ts:147,189`；`tests/` 内 `bridge-client.spec.ts:124,210`、`mount.spec.ts:58,236,244,258,273,287,292`、`client/settings/card-api.spec.ts:27`、`figma-mcp-settings-card.spec.tsx:73`、`integration-save.spec.tsx:86`、`routes/index.spec.ts:29,41`、`shared/protocol.spec.ts:77,121`、`tools/tool-registry.spec.ts:59`。
   - 宿主 SDK `0.2.1-rc.2` 2：`figma-mcp/src/behaviors/skill-contract.ts:4,71`。
   - 历史/协议标签 10：`cost-panel/tests/behaviors/scaffold.spec.ts:71`（移除史）、`tests/client/behaviors/store.spec.ts:315,467,541` 与 `tests/client/client-inject.spec.ts:435`（`/state` 数据体版本 v0.2.0）；`session-notification/tests/behaviors/config.spec.ts:56`（C-VAL 模块标签）；`git-worktree/tests/behaviors/manager.spec.ts:1897`、`tests/client/i18n/locales.spec.ts:335`、`src/client/components/panels/worktree-manager-modal.module.css:125`（v0.9.0 修订史）；`open-in-editor/tests/shared/protocol.spec.ts:136`（protocol v0.6.0 类型面）。
   **结论**：均非「本包当前版本」，清零等于把历史/协议标识改成假值；本票不处理，也不建议 8.2 处理。若将来要消除版本串噪音，只能作为注释面清理另行立项（可选，收益低）。
4. **check-repo 与全量套件**：自跑 `node scripts/check-repo.mjs` → `RC=1`，6×`R-2-CM-SHARE-4`（8.2 承接）、`R-2-CM-DEP-2` 0、`R-1-CM-RT-14` 0（`/tmp/rev81b-checkrepo.log`）。九包全量证据逐包核对：cost-panel 83/2045、figma-mcp 20/485、git-worktree 40/913、open-design-mcp 25/333、open-in-editor 32/645、plugin-shared 23/282、prompt-hub 22/561、session-notification 18/261、ui-plus 15/222 = 278 文件 / 5747 项，全 passed。

### 逐包点位复核（9 包 ×3 blockquote/version 复测）

`cost-panel` / `figma-mcp` / `git-worktree` / `open-design-mcp` / `open-in-editor` / `plugin-shared` / `prompt-hub` / `session-notification` / `ui-plus`：`package.json` 全 `0.16.0`，README 第 3 行与 `docs/limits/<短名>.md` 第 3 行全 `v0.16.0`；`src/version.ts` 与 `tests/version.spec.ts` 由 `R-2-CM-DEP-2`=0 与 9 份版本用例 RC=0 覆盖。

### 机械检查

- Tests：PASS（证据复用；逐包 `Test Files` / `Tests` 全 passed）。
- 占位标记 / 凭据：CLEAN（第 2 轮新增 5 行全为版本值）。
- Boundary：WITHIN（48 文件全在版本面；无 `tasks.md`、无行为代码）。Boundary audit：CLEAN。
- RED phase：N/A（版本面，无行为变更）。

### FINDINGS

1. **Suggestion**：ui-plus 两处头注在回执里写成「自身上报版本」不准确，应为「当前版本声明注释」——仓内「自身上报」已专指 `CLIENT_INFO`，混用会让下一票判据边界含糊。结果正确，不阻断。
2. **Suggestion**（沿用）：`tasks.md:104` 8.1「check-repo 退出码 0」在本票内不可达（SHARE-4 ×6 属 8.2），8.2 收口时一并校正该句。
3. **FYI**（沿用）：`packages/dsh-plugin-shared/src/version.ts:9` 的 `0.1.0` 仍是既有过期注释，非本票引入；承接即可，不要改成 `0.16.0`（会在 shared src 造出新的版本字面量，且下次升版再过期）。

### REMEDIATION

无（APPROVED）。可选跟进：FINDINGS 第 3 条在 8.2 收口时决定是否改写为不带数字的表述。
