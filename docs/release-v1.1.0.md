# DragonBoll v1.1.0 · 把注意力留给真正需要看的地方

以漫画分镜致敬鸟山明老师。总览用数字显示 CPU，用进度条突出内存、磁盘和月流量。沿波浪线读延迟，按点阵形状辨认丢包，也能收起线路专看一条。

- 恢复 WILD 原稿的 Permanent Marker 字标，改用同源字体文件。
- 新增人民币资产概览、月均和年化费用，显示汇率及未计入项。
- 隐藏关闭的 BGP 等探测目标，保留已启用的自定义线路。

[查看桌面和手机的深浅色预览](https://github.com/cloud-mk/CFSM-Theme-DragonBoll#节点总览预览)

## 安装与更新

已有 [CF-Server-Monitor](https://github.com/huilang-me/CF-Server-Monitor) 站点即可使用。无需安装 Node.js，也不用更换探针。

1. 登录 CFSM 管理后台，先记下正在使用的主题地址，方便恢复。
2. 在主题商店找到 **DragonBoll**，点「加载版本」，选择对应提交。也可以打开自定义第三方 GitHub 主题输入框，粘贴下面的一整行地址。
3. 先预览，检查节点、资产和线路，确认后保存。回到站点首页刷新。只想试用时，预览后退出即可。

**推荐固定到 v1.1.0 的构建提交**，方便复现与回滚。

```text
https://github.com/cloud-mk/CFSM-Theme-DragonBoll/tree/3379ce58fd20f0e132b8a5cabb70fea1b22744db
```

希望地址始终指向构建分支时，可使用下面的链接。分支内容会变化，实际生效时间受缓存影响。

```text
https://github.com/cloud-mk/CFSM-Theme-DragonBoll/tree/dist
```

固定版不会自动升级。更新时重新加载版本并保存新提交。出现问题时换回原地址，或选择内置主题。上一版 [v1.0.0 的固定地址](https://github.com/cloud-mk/CFSM-Theme-DragonBoll/tree/fd3a7e4261a7f2cc630adf7ada1c22b360c61bb2) 也可用于回滚。
