READY_FOR_REVIEW

# 实现回执 · 票 3.2 门禁归属表登记（`R-2-CL-CFG-`）

改动文件：`docs/门禁规范.md`（仅此一个文件；`git status` 里其它改动是另一位代理在 `docs/standards/**` 的在途编辑，与本票无关）。文件总行数 101 → 102，新增 1 行、修改 0 行、删除 0 行。

## 新增行全文（第 32 行，逐字抄原文）

```
| `R-2-CL-CFG-` | `check-repo.mjs` 的配置字段扫描段（待补）＋ 各包 `*.spec.ts` ＋ 人工核验 | `pnpm check:repo`、`pnpm test` | **待落地** |
```

列序照 §1 既有表：编号前缀 / 承载载体 / 判定命令 / 状态，四列四格，与既有行同形。

## 插入位置（上下文两行）

新行插在 `R-2-CL-SURFACE-` 行之后、`R-2-CM-DEP-` 行之前（两个客户端层族相邻）：

```
31| `R-2-CL-SURFACE-` | 各包 `*.spec.ts` + 人工核验 | `pnpm test` | **待落地** |
32| `R-2-CL-CFG-` | `check-repo.mjs` 的配置字段扫描段（待补）＋ 各包 `*.spec.ts` ＋ 人工核验 | `pnpm check:repo`、`pnpm test` | **待落地** |
33| `R-2-CM-DEP-` | `check-repo.mjs` 的 `deps` / `shared` 段 | `pnpm check:repo` | 部分落地（DEP-3 为人工核验） |
```

## 写法依据（两处口径取自既有行，不是自创）

- 承载载体里的 `check-repo.mjs` 按票面引文写裸名（不带 `scripts/` 前缀）；§1 既有行 `R-1-HS-ROUTE-`、`R-1-CL-SLOT-`、`R-2-CM-SHARE-`、`R-2-CM-DEP-` 同样是裸名写法，不构成新格式。
- 状态格沿用「整族待落地」行的既有写法 `**待落地**`（`R-1-HS-ROUTE-` / `R-1-CL-VIEW-` / `R-2-CM-DEGRADE-` / `R-2-CL-SURFACE-` 四行同形），去掉 markdown 强调记号即为逐字「待落地」；没有写「暂时没有门禁」一类替代说法。

## 自验原文

### 1) `grep -n 'R-2-CL-CFG-' docs/门禁规范.md` → 恰好 1 行

```
$ grep -n 'R-2-CL-CFG-' docs/门禁规范.md
32:| `R-2-CL-CFG-` | `check-repo.mjs` 的配置字段扫描段（待补）＋ 各包 `*.spec.ts` ＋ 人工核验 | `pnpm check:repo`、`pnpm test` | **待落地** |
```

### 2) 状态列逐字为「待落地」

第 32 行状态格原文：`**待落地**`（去强调记号 = `待落地`，无「暂时」「暂缓」「无门禁」等替代说法）。

```
$ sed -n '31,33p' docs/门禁规范.md
| `R-2-CL-SURFACE-` | 各包 `*.spec.ts` + 人工核验 | `pnpm test` | **待落地** |
| `R-2-CL-CFG-` | `check-repo.mjs` 的配置字段扫描段（待补）＋ 各包 `*.spec.ts` ＋ 人工核验 | `pnpm check:repo`、`pnpm test` | **待落地** |
| `R-2-CM-DEP-` | `check-repo.mjs` 的 `deps` / `shared` 段 | `pnpm check:repo` | 部分落地（DEP-3 为人工核验） |
```

### 3) `git diff -- docs/门禁规范.md` → 1 行新增、0 行修改/删除

```
$ git diff --numstat -- docs/门禁规范.md
1	0	"docs/\351\227\250\347\246\201\350\247\204\350\214\203.md"

$ git diff -- docs/门禁规范.md
diff --git "a/docs/\351\227\250\347\246\201\350\247\204\350\214\203.md" "b/docs/\351\227\250\347\246\201\350\247\204\350\214\203.md"
index 9c667471..0708c914 100644
--- "a/docs/\351\227\250\347\246\201\350\247\204\350\214\203.md"
+++ "b/docs/\351\227\250\347\246\201\350\247\204\350\214\203.md"
@@ -29,6 +29,7 @@
 | `R-2-CM-SHARE-` | `check-repo.mjs` 的 `shared` 段 | `pnpm check:repo` | 部分落地（SHARE-1/2/4 待落地） |
 | `R-2-CM-DEGRADE-` | 各包 `*.spec.ts` | `pnpm test` | **待落地** |
 | `R-2-CL-SURFACE-` | 各包 `*.spec.ts` + 人工核验 | `pnpm test` | **待落地** |
+| `R-2-CL-CFG-` | `check-repo.mjs` 的配置字段扫描段（待补）＋ 各包 `*.spec.ts` ＋ 人工核验 | `pnpm check:repo`、`pnpm test` | **待落地** |
 | `R-2-CM-DEP-` | `check-repo.mjs` 的 `deps` / `shared` 段 | `pnpm check:repo` | 部分落地（DEP-3 为人工核验） |
 | `R-2-CL-FIGMA-` | 无（人工核验族，作者裁定） | 无命令，按条款内的核对步骤重放 | 人工核验 |
 | 维护层（本档、`规范维护.md`） | 人工核验 + `check-standards.mjs` 的元断言 | `pnpm check:standards` | 已落地（元断言部分） |
```

### 4) 两条门禁实跑

```
$ pnpm check:standards > logs/standards-3-2.log 2>&1; echo RC=$?; tail -n 20 logs/standards-3-2.log
RC=0
$ node scripts/check-standards.mjs
check:standards通过（20 个族登记）
```

```
$ pnpm check:repo > logs/repo-3-2.log 2>&1; echo RC=$?; tail -n 20 logs/repo-3-2.log
RC=0
$ node scripts/check-repo.mjs
check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））
```

两条均 RC=0，未见「未在标准索引登记」一类失败（另一位代理在 `docs/standards/**` 的在途改动未造成报错）。

## 偏差清单

1. 状态格带 markdown 强调记号（`**待落地**`）。这是照相邻 `R-2-CL-SURFACE-` 等「整族待落地」四行的既有形态写，不写记号时字面即「待落地」；若要求表内字面不带记号，改一处即成，本行其余内容不动。
2. 无其它偏差：未碰 `docs/standards/**`、`docs/todo/**`、`scripts/**`、`packages/**`；未 `git add` / `commit` / `push`；既有 19 行归属表内容零改动。

model=deepseek-v4.1-flash
reasoning_effort=high
