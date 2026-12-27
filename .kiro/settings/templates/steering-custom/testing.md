# 测试规范

[目的：明确测什么、测试放在哪里、如何组织测试]

## 理念
- 测试行为，而非实现
- 优先快速、可靠的测试；尽量减少脆弱的 mock
- 深度覆盖关键路径；广度优先于追求 100%

## 组织
选项：
- 同置：`component.tsx` + `component.test.tsx`
- 分离：`/src/...` 与 `/tests/...`
选一种作为默认；例外需有理由。

命名：
- 文件：`*.test.*` 或 `*.spec.*`
- 套件：被测对象；用例：预期行为

## 测试类型
- 单元：单个单元，mock 依赖，非常快
- 集成：多个单元协同，仅 mock 外部
- E2E：完整流程，最少 mock，仅用于关键旅程

## 结构（AAA）
```typescript
it('does X when Y', () => {
  // Arrange
  const input = setup();
  // Act
  const result = act(input);
  // Assert
  expect(result).toEqual(expected);
});
```

## Mock 与数据
- mock 外部（API/DB）；绝不 mock 被测系统
- 使用工厂/夹具；测试之间重置状态
- 测试数据保持最小且意图明确

## 覆盖率
- 目标：[整体 %]；关键领域更高
- CI 中强制阈值；例外需评审理由

---
_关注模式与决策。工具相关配置放在别处。_
