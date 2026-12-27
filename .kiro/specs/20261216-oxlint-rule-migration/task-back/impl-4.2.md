---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

- 核对既有 `scripts/check-repo.mjs`：21 条完整迁移条款的旧检查与 4 条部分迁移条款可迁半边均无剩余 `add()` 判定或段；22 个段可执行，段名、输出形态与退出码未变；`tests/docs/slots/styles` 段保留 4 条剩余半边；`scripts` 段已只对 `scripts/oxlint-plugin-dsh/R-*.mjs` 放行 `R-1-CM-RT-13` 命名例外。
- 未改动任何检查逻辑；仅就地把已迁检查遗留的过期注释改为当前承载面描述（配置面 CFG-4～6、slots、docs、tests、styles 段落说明，移除为空壳的 imports 段头），不改变行为、输出或退出码。
- 临时探针核对（用后已清理）：TEST-2 剩余半边 2 处命中；DOC-6 剩余半边 2 处命中；SLOT-7 剩余半边 1 处命中；I18N-4 剩余半边 2 处命中；均以原条款编号报出且 RC=1。
- 例外核对：规则文件命名模式文件 RC=0 放行；同目录非规则脚本与 `scripts/` 下其他坏命名脚本均报 `R-1-CM-RT-13` 且 RC=1。
- 已迁判定不重复报：21 条完整迁移与 4 条可迁半边的旧 `add()`/消息静态检索零命中；TYPE-4 相对导入缺扩展名、DOC-6 `UP src/index.ts`、I18N-4 运行期样式注入、TEST-2 非 `.spec` 后缀负例分别不再由本脚本报出（`tests` 段负例 RC=0，其余对应段 RC=0）。
- 未迁段负例：坏命名脚本仍以 `<文件>: R-1-CM-RT-13: <消息>` 形态输出并将退出码置 1。
- 验证：`node scripts/check-repo.mjs` RC=0（扫描 22 段）；`node scripts/check-standards.mjs` RC=0；`pnpm check:all` 9 项全过 RC=0。未暂存、未提交、未改 `tasks.md`。

## 证据明细

- 临时探针原始输出与各段 RC：`task-back/impl-4.2.log` 的 `=== 临时探针核对（已清理） ===` 段（P1–P12，含 P8 静态检索、P9 二次核对）。
- 验证命令输出：同文件 `=== node scripts/check-repo.mjs (RC=0) ===`、`=== node scripts/check-standards.mjs (RC=0) ===`、`=== pnpm check:all (RC=0) ===`（9 项 `lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build`）。
- 探针清理后 `git status --porcelain` 无临时文件残留。
