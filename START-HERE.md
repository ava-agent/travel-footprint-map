# 旅行足迹

[打开在线版](https://personal-workspace.travel-footprint-public.pages.dev/) · [本次固定版本](https://058e361d.travel-footprint-public.pages.dev/) · [晋北路线](https://personal-workspace.travel-footprint-public.pages.dev/?route=shanxi-architecture) · [长三角地图](https://personal-workspace.travel-footprint-public.pages.dev/?explore=local#evidence) · [全球体验](https://personal-workspace.travel-footprint-public.pages.dev/?explore=gaps#evidence)

## 运行成品

下列步骤适合轻量包和含构建的源码包。Windows x64 免安装包解压后直接双击 `Start-Atlas.cmd`，运行时已包含在内，详见随包的 `START-HERE.txt`。

1. 将整个压缩包解压到同一个文件夹。需要 [Node.js 22](https://nodejs.org/) 或兼容更新版本，不需要安装 npm 依赖。
2. Windows 双击 [Start-Atlas.cmd](Start-Atlas.cmd)。也可以在解压目录运行 `node scripts/open-atlas.mjs`。
3. 打开 [本机旅行足迹](http://127.0.0.1:8798/)。如果提示端口被占用，请先检查这个地址是否已运行旅行足迹。本机服务只监听回环地址。不要直接打开 dist/index.html。
4. 退出时在启动窗口按 Ctrl+C。需要切换端口时，可在 PowerShell 里设置 `$env:ATLAS_PORT='8808'`，再执行启动命令。

## 开始记录

首页的 90 个地点是公开示例。点「添加足迹」，保存城市和季度后即进入自己的地图；取消不会切换档案。用「切换档案」创建另一份本机档案。示例和个人记录各自保存。

「下一站」可按假期、想去、以后和已去筛选。打开「查看行程 → 按天规划」，选择天数并下载明信片，或选择出发日下载日历。明信片没有个人数据，日历含日期。站点之间的线不是交通路线，出发前请自行核对实际开放和通行条件。

「目的地探索」有 80 条资料。地图上的数字是聚合的条目数，地点是城市或区域代表点。长三角底图是 2021 年地表覆盖的区域示意，不是实时街景。公开分类链接只带分类，公开路线链接只带路线编号。

## 保管个人数据

- 本机数据按浏览器、域名和端口分开。共用浏览器的人可以看到本机档案。换设备、清除网站数据或更换预览地址前，请先备份。
- 完整迁移：在个人档案进入「切换档案 → 备份与恢复」，下载 `travel-footprint-private.json`。在新设备选择它，检查数量，输入新名称并确认。不会覆盖旧档案。文件未加密，包含到访季度、城市编号、偏好、候选状态、收藏和出发清单，切勿公开发送。
- 只合并足迹：进入「足迹记录 → 导入足迹」，选择保留季度的 `travel-footprint-sanitized.json`。不带季度的版本不能导回，分享时仍可能暴露地点组合。
- 出发前在「数据与隐私」下载离线包。就绪后断网仍可在同一地址查看地图与行程。视频与外部资料不在浏览器离线包中，Windows 成品本身包含视频。本机模式无需账号或在线 AI。

## 许可与来源

中国行政区图层来自 [DataV.GeoAtlas](https://datav.aliyun.com/portal/school/atlas/atlas_publish) 高德开放平台 2021 年 5 月版，仅供学习交流，不作导航、法定边界或商业授权凭证。完整照片署名和地形来源见 [地图与影像](MEDIA-CREDITS.md)，软件依赖见 [第三方许可](THIRD-PARTY-NOTICES.txt)。[开发资料及验收记录](https://github.com/ava-agent/travel-footprint-map/tree/fieldbook-20261228)。
