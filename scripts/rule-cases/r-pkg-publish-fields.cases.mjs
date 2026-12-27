/**
 * 规则负例：`R-PKG-PUBLISH-FIELDS`。
 *
 * @module scripts/rule-cases/r-pkg-publish-fields
 */

export default [
  {
    files: {
      'packages/dsh-rule-case/package.json': '{"name":"@heavenzhen999/dsh-rule-case"}\n',
    },
  },
  {
    files: {
      'packages/dsh-rule-case/package.json': `{
  "name": "@heavenzhen999/dsh-rule-case",
  "private": true,
  "type": "module",
  "main": "lib/index.js",
  "types": "lib/types/index.d.ts",
  "exports": {
    ".": { "types": "./lib/types/index.d.ts", "default": "./lib/index.js" },
    "./locale/*.json": "./locale/*.json",
    "./package.json": "./package.json"
  },
  "description": "规则用例",
  "license": "MIT",
  "repository": {
    "url": "git+https://github.com/heavenzhen999/dsh-plugins.git",
    "directory": "packages/dsh-rule-case"
  },
  "homepage": "https://example.com/dsh-rule-case",
  "keywords": ["dsh"],
  "publishConfig": {
    "access": "public",
    "registry": "https://registry.npmjs.org/"
  },
  "dsh": {
    "manifestVersion": 1,
    "bundle": { "patch": "./cordis.patch.yml" }
  }
}
`,
    },
  },
]
