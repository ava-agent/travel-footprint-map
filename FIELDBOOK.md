# 旅行足迹 · 地图与行程手册

版本日期：2026 年 12 月 28 日（北京时间）。本手册对应同包内的应用、源码和浏览器证据，历史页面与旧版宣传素材不作为验收依据。

[打开地图](https://personal-workspace.travel-footprint-public.pages.dev/) · [晋北路线](https://personal-workspace.travel-footprint-public.pages.dev/?route=shanxi-architecture) · [丝路三城](https://personal-workspace.travel-footprint-public.pages.dev/?route=uzbekistan-silk-road) · [本机启动](Start-Atlas.cmd) · [20 秒实录](public/media/fieldbook-tour.mp4)

按分类直达地图：[国内深度](https://personal-workspace.travel-footprint-public.pages.dev/?explore=domestic#evidence) · [周边国家](https://personal-workspace.travel-footprint-public.pages.dev/?explore=neighbors#evidence) · [全球体验](https://personal-workspace.travel-footprint-public.pages.dev/?explore=gaps#evidence) · [长三角玩法](https://personal-workspace.travel-footprint-public.pages.dev/?explore=local#evidence)。

## 先试这三件事

1. 点开「点亮」和云南。七个示例点对应七条脱敏记录，不是七次旅行。回到「全部区域」，打开地图右下角的图片按钮，预览省域纪念图。
2. 在「下一站」将假期上限设为 5 天，打开一条「5 天行程」。选择出发日后下载日历，再生成明信片。放大只改变预览，不改变图片；回到日程后保留当前天数和日期。
3. 在同一个人档案里分两个年份记录同一座城市。选中后一年，展开对应的年回顾就能看到重访。点城市回到地图；切换档案时，地图、筛选、收藏与偏好会随之切换。

示例默认展示 90 个代表点，分为 7 个旅行区域组。省域视图按代表点落区，覆盖 32/34 个省级行政区。示例没有日期，不做年度推断。个人档案最多记录 1,000 条城市与季度组合。同一城市、同一季度只有一条记录；最早有记录的季度算初访，其余算重访。这里没有可靠的停留天数、交通方式或里程，产品不推算这些数据。

## 文件与隐私

| 输出 | 包含内容 | 能恢复足迹吗 |
| --- | --- | --- |
| 私用档案备份 | 城市编号、季度、排序偏好、六条候选状态、收藏与出发清单。未加密 | 是，仅恢复为新档案，不覆盖旧档案 |
| 带季度的个人 JSON | 城市、省区、季度、偏好、候选与推荐分 | 是，导入时仅合并有效的城市与季度，跳过重复和无效项 |
| 不含季度的个人 JSON | 合并同城，改按地区排列；仍包含城市、偏好与候选 | 否 |
| 足迹 PNG | 当前地图的地点分布或省域数量，不含账号和到访时间 | 否 |
| 省域纪念图 PNG | 仅点亮省级行政区，不含城市、顺序、季度、次数和档案名 | 否 |
| 行程明信片、复制日程、文本 | 指定路线和天数的建议，不含出发日期或个人足迹 | 否 |
| 日历 ICS | 包含所选出发日及逐日安排，不含坐标、提醒、账号或参会人 | 否 |
| 收藏和出行清单 TXT | 收藏标题、来源或路线建议与勾选进度，供本人阅读 | 否 |

这些输出不是匿名保证。城市组合、稀有地点和季度都有可能透露出行信息。分享之前核对内容。不要把日历发到公共群组。复制公开路线链接只会带路线 ID，打开后由接收者自行选择天数和日期。

不同域名、浏览器和端口之间的本机数据不互通。迁移前先保留原档案：

1. **完整迁移**：原地址打开个人档案，进入「切换档案 → 备份与恢复 → 下载私用备份」。在新设备打开同一版应用，进入「备份与恢复」，选择 `travel-footprint-private.json`。核对预览数量和内容，填写新名称后确认。此备份不带旧档案名、账号标识、精确坐标和出发日。文件未加密，仅供本人保管；新版本遇到不识别的条目会拒绝恢复。
2. **只合并足迹**：旧版没有私用备份入口时，下载保留季度的 `travel-footprint-sanitized.json`，在新地址打开个人档案的「足迹记录 → 导入足迹」。核对新增、跳过和重复数量，再确认合并。这条路径不恢复收藏、清单、候选状态或偏好。
3. **仅分享**：公开分类链接只含四个固定分类之一，公开路线只含路线编号。两种链接都没有搜索词、出发日、档案或个人状态。地点仍可能透露行程，尽量选择省域纪念图。

离线包需要主动下载。此版仅预存 42 个静态资源，不含接口、私用备份、视频或字幕文件。首次就绪后，可以断网打开同一域名下的路线、探索地图和清单。切换版本时关闭旧标签页，回到同一站点检查离线包状态。移除离线包不删除个人档案。

## 研究与筛选

| 研究对象 | 产品落点 | 核验方式 |
| --- | --- | --- |
| [中国旅行足迹地图](https://github.com/jusaka/travel-map) | 同一张地图提供地形、简图和点亮；城市与省份分开计数 | 真实 GeoJSON 地图像素、地名和目录联动 |
| [Dawarich Insights](https://dawarich.app/docs/features/insights/) | 个人档案按年回看；只展示已有季度，保留跨年重访 | 年份选择、初访/重访、季度柱与地图跳转 |
| [Wanderlog](https://wanderlog.com/travel-maps) | 候选筛选直接进入能放进假期的逐日计划 | 6 条路线、17 种时长，短行程不硬塞远端站 |
| [Polarsteps Travel Book](https://support.polarsteps.com/hc/en-us/articles/24005113311634-What-is-a-Travel-Book) | 将地图和行程做成两种分享图片，不上传私人照片 | 同一省份不同城市与年份产生逐字节相同的省域纪念图 |
| [Frontend Design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) 与 [Impeccable](https://github.com/pbakaus/impeccable) | 深松绿与暖黄突出下一站；桌面同屏调权与比较，窄屏保留操作空间 | 检查实际截图、目标尺寸、空结果、焦点和极长内容 |
| [Playwright Interactive](https://github.com/openai/skills/blob/main/skills/.curated/playwright-interactive/agents/openai.yaml) | 用真实点击、下载、断网及像素检查闭环，而非只测返回码 | 自动化结果与失败截图分组保存 |

上述外部项目与技能只作设计研究，未安装第三方技能包或复制其产品代码。更多资料见[地图研究](JOURNEY-DESIGN.md)、[逐日方案及照片许可](FIELD-GUIDE.md)和[资料目录](TRAVEL-CATALOG.md)。

## 数据与实现

- [DataV.GeoAtlas](https://datav.aliyun.com/portal/school/atlas/atlas_publish) 高德开放平台 2021 年 5 月版。仅供学习交流；边界可能滞后，非导航或法定区划依据。公开商业使用前另行核对授权及地图要求。
- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 提供配准高程背景；[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 公共领域栅格用于省域纪念图。打包地形缺失时分别回退简图和纯色省界。实景图、AI 意境插画与测绘底图区分展示。
- 目的地探索使用 [Leaflet 1.9.4](https://leafletjs.com/reference-1.9.4.html#imageoverlay) 和本地栅格。全球与周边用 Natural Earth，长三角用 [ESA WorldCover 2021](https://esa-worldcover.org/en/data-access) 的重配色地表覆盖数据。标记表示区域代表点，聚合数字表示条目数，不代表行政区个数、景点入口或街道导航。详见[80 个条目的坐标和来源](MAP-INDEX.md)。
- 采用 [ical.js](https://github.com/kewisch/ical.js) 和 [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545#section-3.6.1) 的全天事件约定，结束日取次日。仅测试序列化、回读、时区、跨月、闰日和浏览器下载，不等于逐一验证所有原生日历客户端。
- 20 秒无声实录使用本项目 Playwright 脚本和本机 Demo Videos 技能的 Cirro 工具，记录示例页面与真实鼠标事件。WebM 为原渲染版本，MP4 为互操作转码版，另有 [7 段中文字幕](public/media/fieldbook-tour.vtt)。图中实景照片沿用[逐图来源与许可](FIELD-GUIDE.md)。打开播放器后才请求视频；支持原生 WebKit 媒体接口时请求 MP4，其他环境优先使用可拖动的 Blob。播放器的中文字幕位于画面下方。
- 本机档案不是独立账号，也不是加密空间。Supabase 的托管项目、真实用户注册和模型额度不在本次默认构建中；云端集成与迁移详见 [WORKSPACES.md](WORKSPACES.md)。不依赖账号或在线 AI 就能使用地图、筛选、逐日安排和下载。

## 复现

Windows x64 免安装包自带运行时；轻量包另需安装 Node.js 22.23 或兼容更新版本。完整解压后双击 `Start-Atlas.cmd`，默认在 `http://127.0.0.1:8798/` 打开。成品无需 npm 安装；仅使用本机回环地址，不提供云端 API。浏览器档案按来源分开，换端口不会迁移数据。免安装包的制作和测试见 [README](README.md)。

在源码根目录，先按锁文件安装依赖和浏览器。第一终端：

```powershell
npm ci
npx playwright install chromium firefox webkit
npm run build
npm start
```

第二终端：

```powershell
$env:VERIFY_URL = 'http://127.0.0.1:8798/'
$env:VERIFY_DIST = 'dist'
npm run verify:fieldbook
```

默认串行运行质量检查、单测、本地账号/数据库测试、三引擎测试、视频、启动器与文件比对。失败项仍会保留日志，最终以非零状态退出。可指定 `npm run verify:fieldbook -- editions tour`。在 Pages 实例使用 `npm run verify:fieldbook -- artifacts pages production`；它会校验响应头和故意无效的接口请求，不会调用模型。脚本的输出目录默认为 `output/fieldbook-verification`。
