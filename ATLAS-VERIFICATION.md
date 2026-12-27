# 旅行足迹 | 真实地图开发与验收

**历史技术附件**：下列数据和截图属于 2026-12-27 的个人工作区版。请从 [HANDOFF](HANDOFF.md) 进入新版，最新地图、行程、离线包与浏览器证据见 [图册版验收](JOURNEY-ACCEPTANCE.md)。范围不含独立微信小程序或线上账号开通。

## 运行入口

| 入口 | 用处 | 前提 |
| --- | --- | --- |
| [本地完整预览](http://127.0.0.1:8793/) | 生产静态包、缓存头、Cloudflare Pages Function | `npm run dev:pages`，仅绑定本机 |
| [前端开发](http://127.0.0.1:5187/) | Vite 热更新 | `npm run dev -- --strictPort`，没有 Pages API |
| [既有公开地址](https://travel-footprint-public.pages.dev/) | 历史线上版本或最近一次已发布版本 | 是否为本次构建需对照资源文件与验收记录 |

在项目根目录用 Node 22.23.1、npm 和 PowerShell。新检出先运行 `npm ci`，再运行 `npx playwright install chromium firefox webkit`。两个本地端口存储相互独立；档案存在浏览器的当前站点，换端口、设备或浏览器不会自动出现。

默认无需任何云密钥。已运行的服务器不需要再次启动。修改页面后 Vite 会热更新；Pages 预览需重建 `dist`，修改重写或响应头后建议重新启动。启动失败先检查 8793 与调试端口 9293 是否被占用，不要终止别人的进程。

## 数据清单

| 数据 | 当前口径 | 落点 |
| --- | --- | --- |
| 真实省级底图 | 35 个 GeoJSON 要素，34 个具名行政区及 1 组未命名几何；保留南部岛屿范围 | [china.json](public/china.json)、[边界与视野测试](src/lib/footprint-map.test.ts) |
| 公开足迹 | 90 个城市或地区代表点，7 个体验区域组，组内数量依次为 11、15、19、12、9、13、11 | [公开目录](src/data/travel-report.ts)、[示例映射](src/data/travel-workbench-demo.ts) |
| 个人足迹 | 370 个可选地点、34 个省级行政区，保存地点 ID 和季度；同地同季度去重，上限 1,000 条 | [城市索引](src/data/cities.json)、[录入校验与导入](src/lib/visits.ts) |
| 探索资料 | 国内 14 张卡和 8 条路线、周边 14 张卡和 8 条路线、全球 6 类 24 条、长三角 12 项 | [目的地探索](src/components/candidate-evidence-library.tsx) |
| 可排序方案 | 6 条精选，含 18 个资料链接，区别于探索页的 80 条展示内容 | [候选](src/data/destinations.ts)、[链接](src/data/travel-sources.ts)、[日程](src/lib/advice-boundary.ts) |

省级边界来自 [DataV.GeoAtlas 选择器](https://datav.aliyun.com/portal/school/atlas/area_selector)，[全国原始 GeoJSON](https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json)。[来源说明](https://datav.aliyun.com/portal/school/atlas/atlas_publish) 标注高德开放平台、2021 年 5 月版、仅供学习交流。不能视为实时区划、街道导航或正式对外发行的授权证明。扩大分发前需另行核对底图授权与使用条件；变更数据时同步更新页面与图片标注。

- 运行时只请求本站 `/china.json`，不请求设备定位、外部地图瓦片或在线地理编码。示例点来自原目录，不能推断用户到访日期或完整轨迹。
- [城市索引构建脚本](scripts/build-city-index.mjs) 支持 `npm run cities:refresh`。仅在维护时运行，取各省公开目录的代表点并保留两位小数。检查新增、删除和改名的 ID 后再迁移，避免既有档案失效。
- [地图组件](src/components/china-footprint-map.tsx) 使用 ECharts Geo 与 Scatter。区域、城市、搜索、拖动与键盘操作联动；底图加载失败时清除失效缓存，可以重试，列表和本地日程继续可用。
- 下载 PNG 在设备上另绘全国底图，保留当前区域的点，不含档案名、到访次数或季度；示例会显示“示例”。图片仍能显示大致地点，分享前检查预览。

## 六条路线与来源

以下均为规划参考，非实时报价和开放承诺。2026-12-27 对表中每个链接执行 HTTPS GET，18/18 返回 200 并核对标题；部分原页面触发访问验证或证书问题，已改用可阅读的替代资料。

| 路线 | 时间 | 取舍 | 公开核查入口 |
| --- | --- | --- | --- |
| 陕北榆林 | 4–5 天 | 靖边看波浪谷，转场神木看石峁；时间宽裕再加统万城。 | [波浪谷地貌](https://www.news.cn/science/2021-10/30/c_1310283041.htm)、[石峁博物馆](https://www.news.cn/2023-11/30/c_1130000460.htm)、[靖边文旅](https://www.news.cn/city/20231130/8212b8025f8d40629b9bfbea0403ff51/c.html) |
| 山西古建 | 4–5 天 | 五台县两座唐构为主，晋南壁画不与晋北硬拼。 | [五台山遗产](https://www.news.cn/politics/20261109/d4af3aa8147f48b7b536bd73f7327214/c.html)、[佛光寺与南禅寺](https://www.jcgov.gov.cn/dtxx/ztzl/2023nzt/2023nszjc/qjszsx_50413/202412/t20241211_2073342.shtml)、[山西古建保护](https://www.dt.gov.cn/dtszf/sxyw/202612/4b026634f69c4d388b86ca9bfac8420f.shtml) |
| 滇西南 | 6–8 天 | 茶林和村寨分开走，沧源转场单留时间。 | [景迈山古茶林](https://www.mct.gov.cn/wlbphone/wlbydd/xxfb/qglb/yn/202309/t20230919_947342.html)、[翁丁佤寨](https://www.news.cn/20240928/35176dfd70dd418ea1e13102b171f126/c.html)、[沧源文旅](https://www.ynxc.gov.cn/html/2024/dianyoumudedi_1227/3018482.html) |
| 川西 | 7–8 天 | 理塘与巴塘分段，仅考虑当地开放区域。 | [巴塘文旅](https://www.batang.gov.cn/batang/c102994/201501/952b90fba68b490e84de53719cfdcc89.shtml)、[理塘格聂](https://www.gzlt.gov.cn/zrhj/article/582403)、[理塘概况](https://www.gzlt.gov.cn/ltgk/article/146825) |
| 济州岛 | 4–6 天 | 选一段偶来步道，核实终点公交后再定住宿。 | [济州火山岛](https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=139780)、[偶来步道 16](https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=78992)、[偶来步道 20](https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=1566935) |
| 乌兹别克斯坦 | 8–12 天 | 先看撒马尔罕、布哈拉，假期充足再加希瓦。 | [撒马尔罕](https://www.news.cn/world/2022-09/12/c_1128996874_3.htm)、[布哈拉](https://www.news.cn/world/20260427/2cc828d81bea4d0e909b1a9f5d8ff5a0/c.html)、[希瓦内城](https://www.news.cn/world/2023-05/12/c_1129610577.htm) |

补充归档：[五台山](https://whc.unesco.org/en/list/1279/)、[景迈山](https://whc.unesco.org/en/list/1665/)、[济州火山岛](https://whc.unesco.org/en/list/1264/)、[撒马尔罕](https://whc.unesco.org/en/list/603/)、[布哈拉](https://whc.unesco.org/en/list/602/)、[希瓦内城](https://whc.unesco.org/en/list/543/)。世界遗产中心站点可能要求浏览器验证，这六项不计入 18 个直接可读来源。出发前另核对交通、场所公告、天气与证件要求。

## 决策和隐私

1. [评分函数](src/lib/travel-workbench.ts) 归一化新鲜度、交通、假期适配、预算、体验价值五项权重。同省明确到访按新鲜度偏好最多减 8 分，示例的宽泛区域组不算个人到访。已去排在末尾，想去与以后同按匹配分排序，不作为硬过滤。全部已去时隐藏首选简报。
2. 路线对比默认跟随前两名，可手选两项；重置只恢复工作台偏好、候选状态、对比与简报，不删除个人足迹。评分是编辑设定与偏好加权，不是实时报价、客观概率或景区评级。
3. 本地档案按 `travel-footprint-local-v1:<id>` 分开，浏览器存储受限时提示临时保存。共用浏览器的人仍可看到本机档案。导入先预览数量，合并有效地点和季度，不恢复偏好或候选状态。示例缺少真实季度，不能当作个人行程导入。
4. 三种导出：JSON 含城市/区域、已记季度、偏好及候选分与状态；PNG 含大致分布；TXT 只含当前路线、日程、核验项及来源。导出不是匿名化保证，不自动发往外站。
5. 默认不开启在线简报。配置 `VITE_ONLINE_ADVICE=true` 后重新构建，Pages 侧还需受保护的 `ARK_RELAY_URL` + `ARK_RELAY_SECRET` 或 `ARK_AGENT_PLAN_API_KEY`。密钥不得写入 Vite、客户端、仓库或截图。
6. 只有主动生成 AI 简报才发送单个未去首选、偏好、聚合数量及补充限制。服务端按候选目录重新取文案，校验敏感字段、同源、请求头和 16,000 字节上限。自由文本检测不能保证识别所有隐私；带补充限制不缓存。限流依赖边缘环境，并非跨节点精确配额。
7. 云端是可选路径，见 [Supabase 迁移](supabase/migrations/20261227150653_travel_workspaces.sql)、[客户端](src/lib/cloud-workspace.ts)。在专用项目应用迁移并验证 RLS 后，只设置 `VITE_SUPABASE_URL` 与 `VITE_SUPABASE_PUBLISHABLE_KEY`。登录限当前页面，主动保存，版本冲突不自动覆盖。禁止使用服务角色密钥。测试使用本机数据库与模拟 HTTP，不代表已创建或验收生产租户。

## 版本与验收

截至 2026-12-27 16:03 UTC，[新版 Cloudflare 分支预览](https://personal-workspace.travel-footprint-public.pages.dev/) 与本地 Pages 使用 `index-DNOCGsz2.js` 和 `index-B37wESHF.css`，已核对主脚本字节及全国底图。原生产站当时仍为 `index-BxzT0DWM.js`。分支别名可变化，复查请运行下方命令。未在此任务中替换原生产站。使用公开示例，不要依赖不同站点共享本机档案。

| 场景 | 实测与范围 |
| --- | --- |
| 独立复现 | 另建空目录，仅放交接源码，以锁文件 `npm ci` 安装 423 个包，类型检查和测试通过；13 个构建产物与工作区逐个 SHA-256 一致。未使用 .env 私有配置。 |
| 工程质量 | `lint`、`typecheck`、`check:deadcode`、构建、`git diff --check` 通过。主项目和 ark-relay 的 npm audit 当次均为 0。安装仍有 ESLint 8 等弃用警告。 |
| 单元与函数测试 | 9 个文件，69 项通过；1 项真实 Ark 调用默认跳过，下方单列。 |
| 地图与下载 | Chromium、Firefox、WebKit × 1440×900、1024×768、768×1024、390×844（DPR 2）、320×700，15 组均通过。检查实际 GeoJSON 和像素、平移缩放、点击与触摸、七组点数、搜索定位与目录滚动、PNG 文件头/尺寸/内容及恢复视野。三个引擎均通过底图损坏与重试。 |
| 决策 | 滑杆、排序变更、手选两条路线及重置、全部已去、资料搜索、键盘切换、JSON 白名单、3 个来源的本地 TXT 下载均通过。 |
| 档案 | 1440、390、768、320 四档：新增、编辑、跨季度重访、刷新、导出再导入、删除、档案切换、存储受限回退；另测 1,000 条合成记录、370 地点、34 省级行政区、长档案名与长地名。 |
| 账号与数据库 | 本机 PGlite 执行迁移，拒绝匿名访问、跨账号读写、伪造所有者、12 种非法文档及旧版本覆盖。真实 Supabase JS + 模拟 HTTP 验证两个账号、两个标签页、失败重试与冲突恢复。未操作真实 Supabase 项目。 |
| 接口与托管 | 本机和分支预览检验主包、响应头、SPA 回退、底图、错误方法 405、非同源 403、非 JSON 415、客户端缺失 400、无服务端密钥 503。分支预览另测桌面、手机主流程及四档个人档案。 |
| 可访问性 | axe-core 自动检查首页、展开对比与全球体验、窄屏、PNG 预览、档案切换、添加足迹六种状态，修复后无检出违规。不等同真实读屏设备认证或实体手机实测。 |
| 在线模式 | 独立构建启用在线开关，Chromium 1440、390 模拟 SSE；验证本地方案无外发、敏感内容拦截、单候选负载、流式返回、结果失效、主动取消。此项不算真实模型调用成功。 |

**线上 AI 限制**：单独执行真实回归时，方舟返回 `400 InvalidSubscription`，严格验证未通过。按[方舟错误码说明](https://docs.volcengine.com/docs/ark/error-codes?lang=zh)检查专属密钥对应的有效订阅。默认使用本地清单，不为通过测试改用其他账户或计费服务。恢复后在已安全配置测试凭据的会话中单独运行 `RUN_ARK_LIVE_TEST=1` 对应的 Vitest 测试，可能消耗额度；需确认最终返回的是非回退简报。

### 复测步骤

先运行 [个人工作区说明](WORKSPACES.md) 的工程检查。另开终端运行 `npm run dev:pages` 后，在项目根目录执行：

```powershell
$env:VERIFY_URL = 'http://127.0.0.1:8793/'
npm run verify:pages
npm run verify:workspace
npm run verify:production
Remove-Item Env:VERIFY_WIDTH -ErrorAction SilentlyContinue
foreach ($engine in 'chromium','firefox','webkit') {
  $env:VERIFY_BROWSER = $engine
  $env:VERIFY_OUTPUT = "output/playwright/release-atlas-$engine"
  npm run verify:atlas
  if ($LASTEXITCODE -ne 0) { throw "浏览器验证失败：$engine" }
}
Remove-Item Env:VERIFY_BROWSER, Env:VERIFY_OUTPUT
```

分支验收把 `VERIFY_URL` 改成上面的分支预览地址再运行；当前 `verify:pages` 默认断言服务器无模型密钥。已专门配置服务端时设 `VERIFY_EXPECT_ARK=1`，该脚本只发无效上下文，期待 400，不会触发模型。只有显式设置 `VERIFY_AI=1` 才会让生产浏览器脚本尝试真实模型。不要在未准备好时执行 `npm run deploy`，它会针对 main 发布。

### 证据索引

本节为历史过程记录，旧的临时输出不随包分发。当前构建的截图、下载样张、浏览器与远端比对结果见[本版验收](JOURNEY-ACCEPTANCE.md)。
- 上述 `output` 为本轮验收文件，未纳入 Git，交接 ZIP 含选定证据；新检出可通过上方脚本重新生成。底图 SHA-256：`99ADFEDED5223848BBE37A0A12F8023E11EE12161C7800521C27DB42FDEAC275`。

### 技术依据

- [阿里云 DataV 数据说明](https://help.aliyun.com/zh/datav/datav-7-0/user-guide/datav-geoatlas-widgets/) · [ECharts 地图组件](https://echarts.apache.org/handbook/en/how-to/component-types/geo/svg-base-map/) · [W3C 拖动替代操作](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
- [Cloudflare Pages 本地运行](https://developers.cloudflare.com/pages/functions/local-development/) · [原生单页回退](https://developers.cloudflare.com/pages/configuration/serving-pages/) · [Rolldown 分包](https://rolldown.rs/reference/OutputOptions.codeSplitting)
