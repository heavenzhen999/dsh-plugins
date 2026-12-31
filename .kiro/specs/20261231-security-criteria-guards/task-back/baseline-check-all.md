RC=0；失败清单：无
- 命令：`pnpm install --frozen-lockfile` → RC=0
- 命令：`pnpm check:all` → 15 项全部通过（lint、fmt:check、check:repo、check:pkg、check:code、check:docs、check:test、check:host、check:client、check:config、check:gov、check:rule-cases、typecheck、test、build）
- 状态：实现改动前基线，工作区已有内容不影响门禁

退出码：0
