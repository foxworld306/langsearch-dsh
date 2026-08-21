# Changelog

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/)，版本号遵循语义化版本。

## 0.3.1 (2026-08-20)

纯文档/工程化版本，无功能变化：

- README 重写为最终用户视角（功能 / 安装 / 配置 / 卸载），开发者内容移至 `docs/DEVELOPMENT.md`
- 新增 `docs/CONTRIBUTING.md`（开发与发布流程）与本 Changelog
- 新增 issue / PR 模板

## 0.3.0 (2026-08-19)

首次公开发布（GitHub + npm），支持官方安装命令 `dsh plugin add`（npm / github / tarball 三种方式）。

- 对齐官方插件模板约定：`dsh.bundle` manifest、`cordis.patch.yml` bundle 补丁、`peerDependencies` 版本契约
- 内置 `web_search` 接管：注册搜索 Provider（id: `langsearch`），`web.searchProvider` 指向它
- `langsearch_search` 工具：结果条数 1-10、时间范围 `oneDay`/`oneWeek`/`oneMonth`/`oneYear`/`noLimit`、长文摘要（默认截断 2000 字符）
- 客户端限流：按账户等级（`free`/`tier1`/`tier2`/`tier3`）QPS 排队，缓解上游 429
- Web GUI 设置卡片：API Key（写入 DSH 凭证库）、接口地址、限流等级、超时、摘要上限；除 `toolEnabled` 外保存即热生效
- Host 补丁工件（`patches/`）：GUI 卡片所需的设置白名单单行补丁，幂等收敛脚本 + 自包含测试
- CI：浏览器 bundle 冒烟 + 补丁测试 + `npm pack` 文件清单 + 自包含检查；Release workflow（tag 触发打包上传）

## 更早版本（未完全记录）

- 0.2.x：HTTP 429 限流处理与账户等级选择
- 0.1.x：初始版本（`web_search` provider + `langsearch_search` 工具）
