/**
 * 动作面共用装配工厂的 TypeScript AST 判定助手。
 *
 * 识别路径取自所在/外层函数形参的路由对象字面量，供动作面计数排除共用助手。
 *
 * @module scripts/base/ast/action-face
 */

import ts from 'typescript'

/**
 * 面根共用装配工厂里，路径取自所在/外层函数形参的路由对象字面量起始偏移集合。
 *
 * 形态②按「对象字面量直接层同时有 path 与 handler」计一条路由定义；共用助手
 * `return { path: spec.path, handler }` 虽满足该形态，但路径不是它自己定义的动作，
 * 不应把助手文件算成动作文件（否则面根助手会被要求进面清单）。只有 `path` 表达式
 * 引用了任一所在/外层函数的形参绑定名时才排除；字面量与模块常量仍按动作定义计数。
 *
 * @param {string} text - 文件全文。
 * @returns {Set<number>} 需跳过的对象字面量 `{` 下标。
 */
export function parameterPathObjectStarts(text) {
  const sourceFile = ts.createSourceFile('action-face.ts', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const starts = new Set()
  const bindingNames = (name, out) => {
    if (ts.isIdentifier(name)) out.add(name.text)
    else if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name)) {
      for (const element of name.elements) {
        if (ts.isBindingElement(element)) bindingNames(element.name, out)
      }
    }
  }
  const enclosingParamNames = (node) => {
    const names = new Set()
    let current = node.parent
    while (current !== undefined) {
      if (
        ts.isFunctionDeclaration(current) ||
        ts.isFunctionExpression(current) ||
        ts.isArrowFunction(current) ||
        ts.isMethodDeclaration(current) ||
        ts.isConstructorDeclaration(current) ||
        ts.isGetAccessorDeclaration(current) ||
        ts.isSetAccessorDeclaration(current)
      ) {
        for (const parameter of current.parameters) bindingNames(parameter.name, names)
      }
      current = current.parent
    }
    return names
  }
  const referencesParam = (expression, names) => {
    let found = false
    const visit = (node) => {
      if (found) return
      if (ts.isIdentifier(node)) {
        if (names.has(node.text)) found = true
        return
      }
      if (ts.isPropertyAccessExpression(node)) {
        visit(node.expression)
        return
      }
      ts.forEachChild(node, visit)
    }
    visit(expression)
    return found
  }
  const propertyName = (name) => {
    if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text
    return ''
  }
  const visit = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      let hasPath = false
      let hasHandler = false
      let pathExpression
      for (const property of node.properties) {
        if (!ts.isPropertyAssignment(property) && !ts.isShorthandPropertyAssignment(property)) continue
        const name = propertyName(property.name)
        if (name === 'path') {
          hasPath = true
          pathExpression = ts.isPropertyAssignment(property) ? property.initializer : property.name
        } else if (name === 'handler') {
          hasHandler = true
        }
      }
      if (hasPath && hasHandler && pathExpression !== undefined) {
        const params = enclosingParamNames(node)
        if (params.size > 0 && referencesParam(pathExpression, params)) {
          starts.add(node.getStart(sourceFile))
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return starts
}
