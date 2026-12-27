---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要
在 `settings.spec.tsx` 新增端到端用例：真实注册 → 渲染卡 → 卡 Switch 写入 `commitPath(['completed','enabled'], true)` → 二次 apply 断言零迁移写且 `getConfig()` 读到 `enabled: true`；`makeScope` 补 `unset` 镜像。

## 证据明细
typecheck RC=0；test 13 文件 / 213 用例 RC=0；oxfmt RC=0。生产码零改动。日志 `/tmp/kiro-v-3.2-*.log`。
