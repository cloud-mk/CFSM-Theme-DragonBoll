# DragonBoll 动态演示站

用 Cloudflare Pages 从 GitHub 部署。所有节点、价格和汇率均为演示数据，浏览器每 2.5 秒更新一次在线节点。无需配置监控后台、探针、数据库或密钥。

[打开 DragonBoll 在线演示](https://cfsm-theme-dragonboll.pages.dev/)。共 10 个模拟节点，默认 5 台在线、5 台离线，各展示一套完整的五款设备。套餐配置、价格及线路表现仅用于演示。点击设备切换上下线，在「设置 → 主机动画」选择设备，取消全选可查看经典机架。进入详情可体验最长 7 天的历史对比，正式站点超过 24 小时的历史需要登录。

## 第一次部署

1. 登录 [Cloudflare 控制台](https://dash.cloudflare.com/)，选择账户，打开 **Workers & Pages → 创建应用（Create application）**。
2. 在页面底部点击 **Continue to Pages** 或 **Get started**，选择 **Import an existing Git repository**。如果看到要求填写 Wrangler 部署命令的页面，请返回并选 Pages。
3. 选择 **GitHub**。首次连接时登录 GitHub，授权 Cloudflare 访问 `cloud-mk/CFSM-Theme-DragonBoll` 这一个仓库即可。选中仓库，点击 **Begin setup**。
4. 按下表填写，点击 **Save and Deploy**。部署成功后打开 Cloudflare 给出的 `*.pages.dev` 地址。看到“演示数据”，等待几秒，检查 CPU 和网速是否变化。

| 设置项 | 填写内容 |
| --- | --- |
| 项目名称 | 例如 `dragonboll-demo`，重名时换一个 |
| 生产分支（Production branch） | `main` |
| 框架预设（Framework preset） | `None` |
| 根目录（Root directory） | 留空，使用仓库根目录 |
| 构建命令（Build command） | `node preview/build.mjs` |
| 构建输出目录（Build output directory） | `preview/public` |
| 环境变量 | 留空 |

## 只跟随 main 更新

打开这个 Pages 项目的 **Settings → Build → Branch control**。保留生产分支 `main` 的自动部署，将 **Preview branches** 设为 **None** 并保存。这样每次更新 `main` 都会刷新演示站，发布正式主题到 `dist` 时会跳过构建。这里关闭的是其他分支的临时站点，演示站仍然在线。

构建时直接读取仓库里的正式主题，在输出目录里替换数据来源。修改虚构节点只需编辑 [demo.js](demo.js)。若重构正式主题的数据接口，请同步检查 [build.mjs](build.mjs) 中的替换位置。无需提交生成的 `public/` 目录。

[Cloudflare 官方部署指南](https://developers.cloudflare.com/pages/get-started/git-integration/) · [分支设置](https://developers.cloudflare.com/pages/configuration/branch-build-controls/)
