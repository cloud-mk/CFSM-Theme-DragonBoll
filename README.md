# DragonBoll

DragonBoll 是 [CF-Server-Monitor](https://github.com/huilang-me/CF-Server-Monitor) 的主题，致敬鸟山明老师的漫画风格，精心设计面板信息的呈现方式。

**[在线预览 ↗](https://cfsm-theme-dragonboll.pages.dev/)** · [v1.2.0 发布说明](https://github.com/cloud-mk/CFSM-Theme-DragonBoll/releases/tag/v1.2.0) · [快速安装](#安装与更新) · [界面预览](#节点总览预览) · [费用显示](#资产概览)

[![浅色节点总览](docs/cover.png)](https://cfsm-theme-dragonboll.pages.dev/)

## 主机动画

在「设置 → 主机动画」里选择喜欢的设备，偏好保存在当前浏览器。

- **全部**　默认按主机添加顺序分配机架、麦金塔电脑、塔式主机、便携机和磁带计算机。
- **自选**　支持主机图示勾选。每台在线主机独立播放，离线时熄灯停转。开启系统的「减少动态效果」后，在线主机保留静态亮屏或亮灯。
- **彩蛋**　取消所有勾选，展示隐藏机架图示。

在[演示站](https://cfsm-theme-dragonboll.pages.dev/)点击卡片右上角的设备，可以模拟上下线。正式站点的状态由探针上报。

## 设计理念

让有价值的信息匹配恰当的呈现方式。

- **CPU状态用数值。** 总览里的 CPU 瞬时值变化频繁，不需要设计进度条抢走显示空间和注意力。只保留核数和百分比，需要看趋势时点节点名进入详情。
- **内存硬盘用进度条。** 把进度条留给内存和磁盘，旁边写清已用与总量。月流量单独占一行，突出已用比例、剩余容量、计费方向和重置日。
- **延迟用波浪线条。** 波浪线显示一段时间内的延迟变化。悬停或轻触查看采样时间和毫秒数。每条曲线独立缩放，比较绝对快慢请读旁边的数字。
- **丢包用形状。** 圆点表示正常，菱形表示有丢包，竖条表示整次丢失。用形状和颜色共同编码，让色弱用户也能辨认。移到任一点查看时间和丢包率，键盘聚焦后可按左右键逐点查看。
- **可精简线路。** 点「收起线路」，用下拉框选电信、联通、移动或其他已启用的探测目标。点「展开线路」恢复并排比较。想默认单线显示，在「设置」里关闭「默认展开所有线路」。

## 节点总览预览

演示站默认展示 10 台，五款设备各有一台在线、一台离线。截图已开启价格便利贴，配置、价格、汇率及监控读数均为示例。点击图片可查看原图。

| 桌面浅色 | 桌面深色 |
| --- | --- |
| [![桌面浅色](docs/desktop-light.png)](docs/desktop-light.png) | [![桌面深色](docs/desktop-dark.png)](docs/desktop-dark.png) |

| 手机竖屏浅色 | 手机竖屏深色 |
| --- | --- |
| <a href="https://raw.githubusercontent.com/cloud-mk/CFSM-Theme-DragonBoll/main/docs/mobile-light.png"><img src="docs/mobile-light.png" width="160" alt="手机浅色，点击查看原图"></a> | <a href="https://raw.githubusercontent.com/cloud-mk/CFSM-Theme-DragonBoll/main/docs/mobile-dark.png"><img src="docs/mobile-dark.png" width="160" alt="手机深色，点击查看原图"></a> |

## 主机详情

点击主机名或「详情」打开监控历史。按可用宽度展开。

- **资源历史**　查看 CPU、内存和负载等指标。页面下方的「主机信息」按实际数据展示处理器型号、架构、内核版本、探针版本和 GPU 等信息。
- **网络与三网**　延迟和丢包率共用时间轴。移动鼠标、触摸或用左右方向键查看同一时刻的样本，点图例可切换线路。
- **磁盘 I/O**　有有效数据时显示读写速度、IOPS、等待时间和繁忙度。

可选 1、6、12、24 小时。登录后还可查看 2、4、7 天。长时间范围使用后端返回的采样点，实际覆盖时段和精度取决于站点保存的历史数据。

[![七天三网延迟、丢包对比和主机信息](docs/detail.png)](docs/detail.png)

## 安装与更新

已有 [CF-Server-Monitor](https://github.com/huilang-me/CF-Server-Monitor) 站点即可使用。无需安装 Node.js，也不用更换探针。

1. 登录 CFSM 管理后台。
2. 在主题商店找到 **DragonBoll**，点「加载版本」，选择对应提交。也可以打开自定义第三方 GitHub 主题输入框，粘贴下面的一整行地址。
3. 先预览，检查节点、资产和线路，确认后保存。回到站点首页刷新。只想试用时，预览后退出即可。

**推荐固定到 v1.2.0 的构建提交**，方便复现与回滚。

```text
https://github.com/cloud-mk/CFSM-Theme-DragonBoll/tree/ddd7bdd5fd414c896d8c5bbde48bde4861cf3dec
```

希望地址始终指向构建分支时，可使用下面的链接。分支内容会变化，实际生效时间受缓存影响。

```text
https://github.com/cloud-mk/CFSM-Theme-DragonBoll/tree/dist
```

固定版不会自动升级。更新时重新加载版本并保存新提交。出现问题时换回原地址，或选择内置主题。上一版 [v1.1.2 的固定地址](https://github.com/cloud-mk/CFSM-Theme-DragonBoll/tree/4abdffc4a960dad7633ade8e00cc79edc2093a19) 也可用于回滚。

## 资产概览

价格默认和备注一起显示。在「设置 → 资产」里勾选「便利贴显示」，价格会移到卡片上方。未填价格不显示便利贴，填 0 显示「免费」。

点顶部金额可看原币明细。统计覆盖当前可见的所有节点，含离线节点，搜索和分组不会改变总额。

| 指标 | 读法 |
| --- | --- |
| 剩余价值 | 按续费价格乘以剩余时间占一个周期的比例，不封顶。已过期为零，未填到期或超过 100 年按一个周期计。月、季、半年按 30、90、180 天，年付按每年 365 天 |
| 月均费用 | 把各主机周期价除以对应月数再相加。例如年付 ¥180 折合每月 ¥15 |
| 年化费用 | 月均乘 12，表示按当前配置续费一年的预算。过期但仍配置价格的节点也计入预算 |

参考 [LuminaPlus 的费用换算](https://github.com/volcano-1025/CFSM-Theme-LuminaPlus/blob/e336b6076f061e808c82c3a0eee23a08a4517983/src/utils/cost.ts)。存在外币费用时，浏览器从 [Frankfurter](https://api.frankfurter.dev/v2/rates?base=USD) 获取美元基准汇率表，缓存一小时。外币金额除以该币种报价，再乘人民币报价。请求不携带节点或价格数据。汇率仅供估算，不含收购溢价、手续费和历史支付记录。

- **金额为空或偏低**　检查后台是否公开价格和到期日。价格隐藏时整栏隐藏，到期隐藏时只显示费用预算。免费节点计零，未填价格、缺少汇率的节点会标注数量并排除。汇率请求失败时优先使用标明的旧缓存。
- **BGP线路**　CFSM 第四个探测目标的默认名称，对应 `ping_bd` 和 `loss_bd`，与服务器的路由协议运行状态无关。后台可改名，关闭的线路会隐藏。没有样本时显示「暂无数据」。
- **字体**　漫画字标使用随主题提供的 Permanent Marker 字体，授权见页面底部「素材授权」。
- **切换明暗**　打开「设置」选择浅色、深色或自动。偏好只保存在当前浏览器。

主题维护者只需将 `index.html` 和 `assets/` 发布到 `dist` 分支。主题商店从该分支读取版本，详见[官方商店规则](https://github.com/huilang-me/CFSM-Theme-Store)。

## 授权协议

本项目的原创代码、样式、插画与动画采用 **[MIT + NO CLAUDE License (`LicenseRef-MITNC-1.0`)](LICENSE)** 协议发布。

- **适用范围与限制**：该协议属于源码可用协议（source-available，非 OSI 认证的开源协议）。除 Anthropic, PBC 及其关联方与旗下 Claude 模型、爬虫及训练/评测管线（禁止用于训练、微调、蒸馏、评估等任何用途）外，其他所有人均可在保留版权与协议声明的前提下自由使用、修改与分发。
- **第三方字体**：`assets/` 中随主题打包的第三方字体（Barlow、Barlow Condensed、IBM Plex Mono、Kalam、Permanent Marker、Tomorrow）仍遵循各自原有的授权协议，不受 MITNC-1.0 排除条款约束。
