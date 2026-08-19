# Patches

按官方插件模板约定：`patches/` 是项目根目录下的"仅修正"目录，不承载产品代码。它承载两类补丁：依赖补丁（针对 registry 包精确版本的 pnpm patch）与 DSH host 补丁（针对 DSH host 的自包含 diff）。本插件没有依赖补丁，只有一个 host 补丁。

## langsearch-settings-namespace（host 补丁）

**改什么**：在已安装 `@deepseek-ai/dsh-host-apiproxy` 包的 `WEB_SETTINGS_NAMESPACES` 数组（Web 设置页允许下发的设置命名空间白名单）中追加一个 `langsearch` 条目，共两个文件：

- `lib/index.js` — 运行时白名单；
- `lib/types/api-proxy.js` — 常量镜像。

**为什么需要**：白名单硬编码在 host 包里，树外插件无法通过声明扩展它——两处 host 文件注释都明确写着把它移到 `settings.register()` 自暴露属于 "deferred work"。没有这个补丁，插件的 `langsearch` 设置命名空间在设置页得到 `settings-not-exposed`，设置卡片（含限流等级选择）不会渲染。`cordis.patch.yml` 只能声明插件行、不能修改 host 源码，所以这个变更以 host 补丁形式携带。

**基线**：`@deepseek-ai/dsh@0.1.0-rc.6`（已安装包布局）。补丁是单行插入，只要 host 保留该数组结构即通常仍适用；若 marker 漂移或白名单消失，脚本会 fail loud 而不是猜测。

**应用**（作用于已安装的 dsh，不是源码 checkout）：

```sh
node patches/apply-settings-namespace.mjs            # 应用（幂等；首次改动保留 .bak-langsearch 备份）
node patches/apply-settings-namespace.mjs --check    # 只校验，未达规范形态时退出码 2
```

非默认安装位置时，把 `DSH_INSTALL_DIR` 指向 `@deepseek-ai/dsh` 包目录。应用后需重启 `dsh web` 生效。**每次全局升级 dsh 之后都要重跑一次。** 脚本是总收敛的：未补丁的树会插入条目，旧版脚本打出的非规范形态（条目粘在前一行、多一个空行）会被规范化，已规范的树原样跳过。

**diff 工件**：`langsearch-settings-namespace.patch` 是针对基线快照的自包含 unified diff，已验证可正向应用（`git apply -p1` 作用于基线副本，结果与规范形态逐字节一致，仅换行符除外——Windows `core.autocrlf` 会把 LF 转成 CRLF，对 Node 解析无影响）。它用于审阅与复核；规范应用路径是上面的脚本。`host-patch.config.json` 记录 name / baseline / out / 逐文件 seam（精确 old→new）。

**回滚**：每个目标文件在首次改动时保留 `.bak-langsearch` 备份：

```powershell
Move-Item node_modules\@deepseek-ai\dsh-host-apiproxy\lib\index.js.bak-langsearch node_modules\@deepseek-ai\dsh-host-apiproxy\lib\index.js
```

源码 checkout 场景也可以用 `git apply -R patches/langsearch-settings-namespace.patch` 反向应用。

**何时移除**：host 把白名单迁移为 `settings.register()` 自暴露、允许列表退役时，删除本目录及根 README 中对应小节。

**发布边界**：host 补丁是仓库级工件（面向 host 维护者与进阶用户），**不属于发布的 npm 包**（`package.json` 的 `files` 不含本目录），也从不声明在任何 `pnpm-workspace.yaml` 中。
