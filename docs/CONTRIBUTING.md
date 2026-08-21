# 贡献指南

开发、测试与发布 langsearch-dsh 的流程。面向插件维护者与协作者；插件使用者请看 [README.md](README.md)，深度配置与文件结构见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 开发环境

- Node ≥ 20（在 24.x 验证），pnpm 在全局 PATH 上
- 本地开发用 `file:` 依赖把本仓库挂进一个测试 profile（见下方"本地挂载"）

## 自检与测试

```powershell
node scripts/link-deps.mjs --check   # 依赖链接 + 插件入口可导入 + 浏览器 bundle 可解析
node scripts/smoke-client.mjs        # 无头跑浏览器 bundle（apply/插槽/凭证逻辑）
node scripts/test-patch.mjs          # host 补丁脚本的自包含测试
```

`npm test` = smoke + 补丁测试（CI 同样运行这两项，外加 `npm pack --dry-run` 文件清单与自包含检查）。

## 本地挂载验证

```powershell
dsh --profile <test-profile> add file:<本仓库绝对路径>   # 或 github: spec
dsh --profile <test-profile> --dump-config               # 离线看合成配置树
dsh --profile <test-profile> --port 3999                 # 临时端口起 web 实测
```

注意：pnpm 对 `file:` 依赖按文件硬链接，改源码后要在 profile 目录删掉 `node_modules/langsearch-dsh` 再 `pnpm install` 同步（详见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)）。

## 提交规范

- 提交信息用英文祈使句，一行说清改动（例：`Add tier-based client pacing`）
- 每个逻辑改动一个 commit，不要混入无关变更
- 不要提交任何密钥、令牌或个人路径（CI 有自包含扫描）

## 发布流程

1. **bump 版本**：改 `package.json` 的 `version`（语义化版本：修复 = patch，新功能 = minor，破坏性变更 = major）
2. **记 CHANGELOG**：在 [CHANGELOG.md](CHANGELOG.md) 顶部加一节
3. **发布 npm**（需要发布权限的 npm 令牌）：
   ```powershell
   npm publish --registry "https://registry.npmjs.org"
   ```
4. **GitHub Release**：打 tag `v<version>`（Release workflow 自动跑测试并上传 `npm pack` 产物）；或在网页手动创建 Release 并附上 tarball
5. 提醒：全局升级 DSH 后，装了本插件的用户需要重跑一次 host 补丁（见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)）

## 已知上游问题

- 官方 `@deepseek-ai/dsh` 的 registry manifest（`dsh-headless@0.0.1-rc.1`）声明了不存在的 `@deepseek-ai/dsh-code-runtime-worker` 依赖（npmjs 与镜像均 404）。这是 DSH 侧发布问题：已安装的完整树可正常解析 bundle（走 install anchor），但 `pnpm add @deepseek-ai/dsh-headless` 这类直接安装会 404。跟踪上游修复。
