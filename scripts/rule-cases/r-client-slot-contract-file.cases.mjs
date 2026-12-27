/**
 * 规则负例：`R-CLIENT-SLOT-CONTRACT-FILE`。
 *
 * @module scripts/rule-cases/r-client-slot-contract-file
 */

export default [
  {
    files: {
      'packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts':
        "declare module '@deepseek-ai/dsh-client-ui-slots' {}\n",
    },
  },
]
