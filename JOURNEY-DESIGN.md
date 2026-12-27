# 旅行足迹 | 产品研究与实现

[交接总览](HANDOFF.md) · [探索资料目录](TRAVEL-CATALOG.md) · [逐日方案与照片许可](FIELD-GUIDE.md)

## 研究如何落地

对照日期：2026-12-27 UTC / 2026-12-28 北京时间。以下是用于比较的公开产品、开源项目和 Skill。没有复制第三方项目代码、导入外部插件包、调用第三方规划模型或把个人资料发给这些服务。

| 研究线索 | 本项目采用的做法 | 刻意保留的边界 |
| --- | --- | --- |
| [AdventureLog](https://adventurelog.app/) 和[开源仓库](https://github.com/seanmorley15/AdventureLog) | 地图可从已去切换到候选，点标记或目录行进入行程 | 已去、候选两种图层不共用计数，未去不写入足迹 |
| [Wanderlog Travel Maps](https://wanderlog.com/travel-maps) | 站点、日期段、查看行程连在一起，比较完可直接看地图 | 连接线仅表达顺序，不假造公路或通勤时间 |
| [Polarsteps 隐私](https://www.polarsteps.com/account-and-trip-privacy) | 从足迹分布、只显示省域的纪念图到不含足迹的路线链接，分别处理 | 无公开账户页，不自动分享，复制链接只带公开路线 ID |
| [Travel Map](https://github.com/reedtang666/travel-map)、[Travel Cards](https://github.com/mayrgo/travel-cards)、[Wanderer](https://github.com/open-wanderer/wanderer) | 图与列表联动；卡片可收藏，支持搜索、导出；可视化的出发清单 | 不上传私人照片或 GPX，不启用 GPS，不将收藏视为已去 |
| [TREK](https://github.com/AjGaht/trek) | 准备离线包，并给每条精选路线单独的清单、日历和可携带文本 | 本机资料和账号接口分开；不缓存 API、个人信息或在线响应 |
| [Mapbox Cartography Skill](https://github.com/mapbox/mapbox-agent-skills/blob/main/skills/mapbox-cartography/SKILL.md) | 淡化底图，优先突出城市和选中状态；相邻标签错开，密集点提供二次选择 | 使用本地真实数据和 ECharts，不使用 Mapbox SDK 和令牌 |
| [Vercel Web Design Guidelines Skill](https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/references/command.md) | 键盘焦点、可访问名称、按下状态、减少动效和窄屏适配 | 自动检查不代替真实读屏用户评估 |
| [Playwright 浏览器测试](https://playwright.dev/docs/browsers) 与本机 Playwright Skill | 多引擎、真实下载、截图与像素验证；断网走独立回环站点 | 浏览器模拟不是物理手机或真实外出实测 |

## 使用场景

1. **新用户**：先看示例 90 个公开地点，7 个体验区域。选择“点亮”查看 34 个省级行政区，示例覆盖 32 个。名称包含多个地点也只计算一个地理代表点。
2. **自己的足迹**：切换档案后，从 370 个地点里选城市、年份、季度。年份过滤只改变当前浏览和相应分布图，候选比较仍基于该档案全部足迹。分布图不附带档案名和季度。
3. **多日旅行**：从候选地图、下一站排序、目的地目录或收藏进入路线。总览看三个代表站，按天规划看 4 至 12 天范围内的适配版本，共 17 种组合。选填日期仅进入日历，关闭弹窗清除日期。
4. **下班或周末**：目的地探索中切换到长三角，按晚间、半日或一日以上筛选。雨天备选是可优先考虑室内环节的策划标签，不是当前天气。节目、交通与开放时间以出发当日公告为准。
5. **离线出发**：在生产构建页“数据与隐私”主动下载离线包，等到“本机已就绪”再断网。在同一浏览器和域名重新打开主页或公开路线链接。离线期间不提供外部资料、云端同步、在线简报和视频。

## 工程入口

| 区域 | 位置 | 维护约束 |
| --- | --- | --- |
| 地图 | [城市与省域](src/components/china-footprint-map.tsx)、[候选地图](src/components/route-atlas.tsx)、[按年统计](src/lib/atlas-layers.ts) | ECharts 以相同投影渲染省界和代表点，区域色与城市支持列表替代操作 |
| 地形 | [构建脚本](scripts/build-terrain.mjs)、[范围](src/data/terrain-extent.ts)、[路线站点](src/data/route-maps.ts) | 总图 3220 × 2080，18°E 至 179°E、24°S 至 80°N；240 张 z5 原始瓦片，仅开发重建时访问；每条路线另有 1000 × 700 高分辨率底图 |
| 实景 | [来源和许可](src/data/gallery.ts)、[授权区](src/components/data-boundary-diagram.tsx) | 7 幅区域图、6 幅路线实景。地区图片仅代表该组中的一个地方。插画与照片分开 |
| 收藏 | [本机状态](src/lib/notebook.ts)、[收藏弹窗](src/components/trip-notebook.tsx)、[资料筛选](src/components/candidate-evidence-library.tsx) | 80 个可收藏条目。每个档案独立键，只接受已知标题和任务编号。删除本机档案同时清除；更名不改变键。标题是当前收藏标识，改名须配套迁移 |
| 路线 | [详情](src/components/route-detail.tsx)、[按天规划](src/components/trip-planner.tsx)、[分日定义](src/data/trip-editions.ts) | 站点图标与日期段双向联动。浏览路线不改变“想去/以后/已去”状态。只勾选了出发清单也不等于完成旅行 |
| 文件 | [日历](src/lib/itinerary-calendar.ts)、[明信片](src/lib/itinerary-postcard.ts)、[省域纪念图](src/lib/province-print.ts)、[清单](src/lib/route-brief.ts) | 日历使用 ical.js 生成全天事件，结束日为次日，不创建通知。文本、PNG、本机 JSON 的可见字段不同 |
| 离线 | [构建配置](vite.config.ts)、[缓存实现](scripts/atlas-worker.js)、[用户控制](src/components/offline-pack.tsx) | Vite 打包后从白名单生成带版本的资源表。使用 [Service Worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers)，仅 HTTPS 或回环地址的生产构建可用 |

## 维护与边界

- 用 Node.js 22.23.1 或兼容的较新版本，先执行 `npm ci`。常规开发直接使用已打包的地图和照片，**无需下载原始高程瓦片**。只在改动范围或配色时执行 `npm run terrain:refresh`，依赖 curl 和 sharp。参数 `-- --overview`、`-- --routes` 可分别重建总图或路线图。缓存目录 `output/dem` 不在发布包中。
- 省域纪念图采用独立地形。若需重建，从 [Natural Earth 1:50m 地形](https://naturalearth.s3.amazonaws.com/50m_raster/HYP_50M_SR.zip) 取得同名 tif 和 tfw 后，执行 `npm run terrain:natural-earth -- 原目录/HYP_50M_SR`。[脚本](scripts/pack-relief.mjs) 会校验文件和地理变换。无需重建即可运行产品。
- 缓存仅含根页面、构建脚本、样式、公开图片、底图。安装失败清理半成品；新版等待先前标签页关闭，激活后清理本项目旧版本。移除离线包不会删档案。浏览器释放站点存储后需重新下载。脚本范围为站点根目录，勿与同源已有的其他根级离线应用共用部署。
- 未启用本地存储时，收藏和任务仅在当前页面生效。授权云端档案时，收藏与清单仅为当前会话，不会同步。收藏下载是供阅读的 TXT，不是个人足迹备份。个人足迹迁移要使用带季度的脱敏 JSON；未包含季度的副本不能回导。
- 默认不使用在线简报，不用账号即可查看和规划。地图 2021 年版是学习交流资料，不对现行边界、实时路况或公开商业发布资质作保证。部署前应检查资料授权与服务范围。
