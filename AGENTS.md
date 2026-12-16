# Bridge 仓库维护规则

本规则适用于 `x1aolone/feishu-codex-bridge`。每次完成已获授权的仓库改动，都要按下面的顺序完成本地交付。

1. 用 `npm version patch --no-git-tag-version` 将版本号递增一位，同步 `package.json` 和 `package-lock.json`。同一批交付的改动只升一次版本。
2. 运行 `npm run typecheck`、`npm test` 和 `npm run build`。通过后检查 Git 差异，只暂存本次相关文件，用中文 Conventional Commit 提交，并推送当前分支到这个 fork 的 `origin`。验证失败或推送需要处理远端冲突时，先解决问题再部署。
3. 从已推送的提交构建并直接本地安装。用 `npm install -g --install-links "$PWD"` 安装构建副本。发布以 fork 的 Git 提交和本机安装版本为准，`npm run release` 是上游项目的 npm 发布入口。
4. 本机若已有 macOS `launchd` 服务，先完成构建与暂存安装，等正在处理的飞书任务结束再切换。备份现有安装、服务配置和本次要修改的机器人配置，沿用当前 Node 路径、`CODEX_BIN` wrapper 和 `~/.feishu-codex-bridge/` 数据目录。
5. 切换后核对 CLI 和实际服务版本、目标机器人的飞书连接以及改动涉及的功能。启动或联调失败时，用备份恢复旧版本和配置。交付时报告版本号、提交号、推送结果和本机验收状态。

仓库只保存通用规则和代码。机器人账号、密钥和本机个性化配置放在本机数据目录。
