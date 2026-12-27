# 旅行足迹 · 图册版验收

2026-12-28（北京时间） · [使用手册](FIELDBOOK.md) · [使用地址](https://personal-workspace.travel-footprint-public.pages.dev/) · [固定部署](https://058e361d.travel-footprint-public.pages.dev/)

本版用同一份构建做本地、固定部署和分支地址验收。每次运行记录入口文件摘要，另对可公开读取的静态文件逐一比对。这里的组数是脚本调用数，不是唯一的用例总数。

| 目标 | 结果 | 证据 |
| --- | --- | --- |
| 本机 Node 22.23.1 | 32/32 组通过；16 个测试文件、117 项通过、1 项未启用 | [本地汇总](docs/fieldbook/local.json) · [测试摘录](docs/fieldbook/details.json) |
| 固定部署 | 8/8 组通过；Chromium 桌面与手机主流程、迁移、地图、行程、离线和媒体 | [远端汇总](docs/fieldbook/remote.json) · [50 项逐文件摘要](docs/fieldbook/remote-files.json) |
| 分支地址 | 首次 5/6 组；同一版本再次实测 6/6 组通过 | [首次](docs/fieldbook/alias-first.json) · [复测](docs/fieldbook/alias.json) · [50 项逐文件摘要](docs/fieldbook/alias-files.json) |

入口 SHA-256：`e7795beb1c0c6b5f59c249ecdeacd687e3d817fedfdeedce6a154a2601036af1`。两个远端各对比 50 个公开文件，共 17,285,460 字节（按文件内容计，并非首屏传输量）。Pages 配置文件 `_headers` 不作为用户资源发布，响应头和函数单独验证。分支地址可更新，复核历史版本请用固定部署。

## 看实测截图

| 任务 | 页面实拍 | 检查内容 |
| --- | --- | --- |
| 地图与足迹 | [桌面](docs/fieldbook/home.png) · [手机](docs/fieldbook/mobile.png) · [点亮](docs/fieldbook/lit.png) · [年回顾](docs/fieldbook/recap.png) | 真实底图、七个区域组、搜索定位、首访与重访、年份过滤、缩放与恢复 |
| 选下一站 | [偏好与比较](docs/fieldbook/compare.png) · [站点](docs/fieldbook/route.png) · [逐日计划](docs/fieldbook/planner.png) | 六条路线、18 站，浏览器下载 5/12 天版本、TXT 和日历并回读 |
| 查资料 | [全球](docs/fieldbook/world.png) · [长三角](docs/fieldbook/delta.png) · [收藏](docs/fieldbook/saved.png) | 四分类 22、22、24、12 条；地图与列表联动、聚合、筛选、收藏与分享 |
| 带走记录 | [备份预览](docs/fieldbook/restore.png) · [千条记录](docs/fieldbook/capacity.png) | 在 1200 像素窗口下载，再到全新 320 像素窗口恢复、刷新和重导；只用合成数据 |
| 观看视频 | [手机播放器](docs/fieldbook/film.png) · [20 秒实录](https://058e361d.travel-footprint-public.pages.dev/media/fieldbook-tour.mp4) | 延迟加载、故障重试、字幕、拖动、关闭重开，WebKit 走原生 MP4 |

直接检查下载结果：[省域纪念图](docs/fieldbook/provinces.png)（1120 × 1460） · [山西明信片](docs/fieldbook/shanxi.png) · [丝路明信片](docs/fieldbook/silk-road.png)（宽 1080）。图中不展示原始定位、档案名或行程日期。私用迁移文件含城市和季度，未加密，不适合公开展示。

## 浏览器证据

| 引擎 | 地图与列表 | 站点与资料 | 四类目的地 |
| --- | --- | --- | --- |
| Chromium | [地图](docs/fieldbook/atlas-chromium.json) | [行程与自动扫描](docs/fieldbook/journey-chromium.json) | [聚合与像素](docs/fieldbook/library-chromium.json) |
| Firefox | [地图](docs/fieldbook/atlas-firefox.json) | [行程](docs/fieldbook/journey-firefox.json) | [聚合与像素](docs/fieldbook/library-firefox.json) |
| WebKit | [地图](docs/fieldbook/atlas-webkit.json) | [行程](docs/fieldbook/journey-webkit.json) | [聚合与像素](docs/fieldbook/library-webkit.json) |

- 地图和图册测试各覆盖 1440、1024、768、390、320 像素宽度。主图检查缩放前后像素和底图损坏重试；另外对三引擎测试高程图延迟和不可用，保留缩放、平移和搜索。
- 行程测试各跑 1440、390、320。Chromium 的 1440 和 390 各记录首页、路线地图、行程、长三角筛选和收藏 5 个 axe 扫描结果，10 个状态都无检出违规。此处不代表真机、读屏或全量 WCAG 认证。
- 三引擎检查离线安装、断网打开带参数的行程、日历与 PNG 下载、回到首页、清除与重装。[本版缓存清单](docs/fieldbook/offline.json) 只有 42 个公开文件，不含视频、私用备份、账号或 API。
- 本机 PostgreSQL（PGlite）执行迁移、双账号行级权限、匿名拒绝、所有者校验、12 类无效数据、并发版本冲突及删除级联。真实 Supabase JS 客户端配合模拟 HTTP，不是生产租户联调。
- Pages 验证页面回退、响应头、真实 GeoJSON，以及错误方法 405、非同源 403、非 JSON 415、缺客户端标识 400。无在线配置返回 503 是预期行为，并非推理成功。唯一跳过项为需要凭据和额度的真实 Ark 请求。

## Windows 解压实测

以上 32 组之外，单独验证了轻量包、源码包和免安装包。轻量包与源码包的解压目录各通过 [本机启动测试](scripts/verify-start.mjs)。Windows x64 [打包](scripts/package-portable.ps1)与[实测](scripts/verify-portable.ps1)另走以下路径：

1. 从[官方发布说明](https://nodejs.org/en/blog/release/v22.24.0)核对 Node.js v22.24.0 x64 ZIP 和 node.exe 的 SHA-256。Windows Authenticode 校验为 Valid，签名方为 OpenJS Foundation。仅放入该程序和许可，不打包 npm。
2. 59 个文件全部校验并解压至带中文和空格的目录。测试进程的命令搜索路径不含已安装的 Node.js。使用实际的 Start-Atlas.cmd 冷启动，核对进程路径；二次启动复用相同版本，端口被无关服务占用时拒绝打开。测试禁止自动拉起默认浏览器。
3. Chromium 核对 50 个公开文件、视频播放与跳转、四档个人档案页面、千条记录、浏览器存储受限、离线安装与断网重开、私用文件迁移；均通过。测试环境以本机回环地址为准。未测试 ARM64 或 32 位 Windows。
4. 在隔离目录给打包脚本传入错误的运行时文件、在发布目录放入模拟私用备份文件，两个场景均拒绝生成 ZIP。此测试不使用个人数据。

### 异常记录

分支地址首次运行生产流程时，在等待“已播放超过 0.25 秒并加载 7 段字幕”的联合条件上发生 30 秒超时。未改构建，复测桌面与手机均通过，能读到 20 秒时长并跳到第 18 秒，抽样帧有 4,265 个像素变化。三种浏览器的独立播放测试均通过。不能仅凭首次日志判定是网络、字幕还是播放计时问题。

## 复现

新检出按 [README](README.md) 安装和构建，保持 `npm start` 运行，在另一终端执行：

```powershell
npm run verify:fieldbook -- --output=output/local
npm run verify:fieldbook -- artifacts pages production tour transfer library editions offline --browser=chromium --widths=1440,390 --url=https://058e361d.travel-footprint-public.pages.dev/ --output=output/remote
npm run verify:fieldbook -- production artifacts pages tour --url=https://personal-workspace.travel-footprint-public.pages.dev/ --output=output/alias
```

测试期间不要重建或变更 `dist`。远端比对要求本机产物与被测版本匹配。新版本应替换 URL；更换浏览器来源前先备份个人数据。脚本不启动付费模型，不替开发者配置账号或上线商业地图。
