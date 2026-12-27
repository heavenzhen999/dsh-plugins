---
STATUS: READY_FOR_REVIEW
TASK: 14.3 limits 与包 README 的终端口径同步
RC: 0
EVIDENCE: task-back/impl-14.3.log
---

## 变更摘要

- `docs/limits/open-in-editor.md:39`（§已知功能缺口末条）就地改写：标题由「终端族不在菜单里出现」改为「终端行是回退形态」；正文改为终端族 8 项各自按名册顺序成行、不整族剔除，泛化「终端」行在已装集合与终端族有交集时让位、无交集时保留（回退形态），判据单点在 `src/client/components/menu/visible-editors.ts` 的 `visibleEditorIds`，两处菜单因此同口径、不提供开关。
- `packages/dsh-open-in-editor/README.md:54`（功能 · 自持编辑器名册条目）就地改写：真源清单中「终端族剔除」改为「终端族名单」，并补「终端行的条件剔除只在 `src/client/components/menu/visible-editors.ts` 一处实现——有交集即移除泛化「终端」行，否则保留，泛化行是回退形态」；结尾「共用这一份」改为「共用同一份名册」。
- 未新增一级章节、未追加补丁段落、无新旧口径并存；未动版本号、根 README、代码与测试（`git diff --stat` = 2 文件 / +2 −2）。

## 证据明细

- `grep -n '终端族剔除\|不在菜单里出现' docs/limits/open-in-editor.md packages/dsh-open-in-editor/README.md` → RC=1，零命中。
- 旧措辞扩展扫描 `grep -n '终端\|剔除'` 两文件 → 仅剩本次改写后的 2 行新口径（limits:39 / README:54），无旧口径残留。
- `pnpm check:repo` → RC=0，输出「check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））」，limits 与 docs 段零违规。
- `pnpm exec oxfmt --check packages/dsh-open-in-editor/README.md` → RC=0（README 属 fmt 门禁覆盖的 `packages/` 面）。
