/**
 * 规则负例：`R-CLIENT-REGISTER-PURE`。
 *
 * @module scripts/rule-cases/r-client-register-pure
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/client/components/rule-case/register.ts':
        'setTimeout(() => {}, 1)\nexport const register = () => {}\n',
    },
  },
]
