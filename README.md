# langsearch-dsh

[LangSearch](https://langsearch.com)（免费 Web 搜索 API）与 [DeepSeek Harness（DSH）](https://deepseek.com/harness/en/) 的集成插件：把 DSH 的网页搜索切换到你的 LangSearch 账号，另附一个可控条数、时间范围的独立搜索工具，以及一张 Web GUI 设置卡片（含限流等级选择）。

## 功能

- **接管内置 `web_search`**：安装后 agent 的网页搜索自动走你的 LangSearch 账号，模型侧无需任何改动。
- **新增 `langsearch_search` 工具**：比内置搜索多两项控制——结果条数（1–10）和时间范围（一天 / 一周 / 一月 / 一年 / 不限），并返回 LangSearch 的长文摘要（每条默认截断到 2000 字符）。
- **Web GUI 设置卡片**：`设置 → 插件 → 插件配置` 中出现 **LangSearch** 卡片，可直接填写 API Key、选择限流等级、调整超时与摘要长度，保存即生效、无需重启（仅"启用/停用工具"开关需重启）。

## 准备工作

| 项目 | 要求 |
| --- | --- |
| Node.js | ≥ 20 |
| pnpm | 需在全局 PATH 上（没有就先 `npm i -g pnpm`） |
| DSH | ≥ 0.1.0-rc.6（`npm i -g @deepseek-ai/dsh` 全局安装） |
| LangSearch API Key | 在 [LangSearch 控制台](https://langsearch.com/dashboard) > API Key Management 获取，免费档即可使用 |

## 安装

三选一，推荐 npm：

```powershell
# 方式一：npm（推荐）
dsh plugin --profile web add langsearch-dsh

# 方式二：GitHub 仓库
dsh plugin --profile web add github:foxworld306/langsearch-dsh

# 方式三：Release tarball
dsh plugin --profile web add .\langsearch-dsh-0.3.0.tgz
```

安装后**重启 `dsh web`** 即可使用。

> **Windows 小提示**
> - 方式二若报 SSL 证书错误（常见于有网络代理/防火长城的环境），先设置环境变量 `GIT_SSL_NO_VERIFY=1` 再运行命令。
> - 方式三的 tarball 路径如果包含空格会导致安装失败，把它放到不含空格的路径（如 `C:\temp\`），或改用方式一 / 二。

## 首次配置：填入 API Key

两种方式任选其一：

1. **设置卡片**（推荐，如果你能看到卡片）：`设置 → 插件 → 插件配置` 找到 **LangSearch** 卡片，填入 API Key 点"保存"，顺手在"限流等级"里选择与你账户对应的等级（Free / Tier 1 / Tier 2 / Tier 3，按账户累计充值划分，见[官方限流页](https://docs.langsearch.com/limits/api-limits)）。
   看不到卡片？它是可选功能，需要一次性[主机补丁](https://github.com/foxworld306/langsearch-dsh/tree/main/patches)（升级 DSH 后要重跑一次），**跳过完全不影响搜索功能**。
2. **环境变量**：设置 `LANGSEARCH_API_KEY` 为你的 Key（系统环境变量，或在启动 DSH 的终端里设置）。

Key 只保存在本机（DSH 凭证库 / 环境变量），除发给 LangSearch 接口鉴权外不会外传；插件没有任何遥测或日志上报。

## 使用

无需额外操作：agent 需要联网搜索时会自动走你的 LangSearch 账号。也可以明确指定新工具，例如：

> 用 langsearch_search 搜一下"DSH 插件"，只看最近一周，给我 5 条带摘要的结果。

遇到 `HTTP 429`（限流）报错：说明你的账户等级配额被临时用满（免费档为 1 次/秒），等几秒重试即可；如果经常触发，请在设置卡片里选择正确的限流等级。

## 卸载

```powershell
dsh plugin --profile web remove langsearch-dsh
```

重启 `dsh web` 后，`web_search` 恢复为 DSH 内置的默认搜索后端。

## 相关链接

- 仓库：https://github.com/foxworld306/langsearch-dsh
- npm：https://www.npmjs.com/package/langsearch-dsh
- LangSearch 文档：https://docs.langsearch.com
- 问题反馈：[Issues](https://github.com/foxworld306/langsearch-dsh/issues)
- 开发者文档：[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)

## 许可

[MIT](LICENSE) © rioshao
