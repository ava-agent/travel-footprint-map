# 个人足迹与账号接入

## 默认可用

首次打开是 90 个公开示例点。点击「添加足迹」并保存后会转到默认本机档案，取消则留在示例。也可以通过「切换档案」新建独立档案。最多 12 份本机档案，每份 1,000 条足迹。同城同季度只记一次，不同季度保留为多条记录，地图只画一个点。没有设备定位、门牌地址或轨迹采集。

- 「足迹记录」支持编辑、删除和导入。导入只接受本站脱敏 JSON 中能匹配目录的城市与季度，合并前预览去重结果，不导入档案名、偏好、路线状态和任意附加字段。文件限制 1 MB。
- 「下载脱敏 JSON」默认包含到访地点、季度、偏好和路线状态，适合自己保管。取消「包含到访季度」后合并同城重访并改按地区排序，此副本不能导回。PNG 分布图仍展示地点，省域纪念图只展示点亮区域。
- 收藏、清单勾选和足迹分开存储。本机按档案保存，云端档案仅在会话内保留收藏与勾选；删除本机档案会一并移除。收藏 TXT 包含公开资料和选择结果，不是足迹备份。复制路线链接只携带路线编号，日历文件则包含手选日期。
- 在「数据与隐私」主动下载离线包。浏览器离线缓存只含公开静态资源，移除它不会删除足迹或收藏。外部资料、在线服务和视频仍需要网络。
- 本机记录按浏览器和来源隔离，localhost、预览域、生产域互不共享。换浏览器、清除数据、隐私窗口退出都可能导致本机记录不可用。
- 「切换档案 → 备份与恢复」可以下载当前个人档案的 `travel-footprint-private.json`。这个**未加密**的私用备份包括城市编号和季度、排序偏好、候选状态、收藏和清单。没有档案名、用户凭据、精确坐标、行程日期或诊断日志。示例档案不提供下载，但允许恢复本机档案。不向云端账号写入备份。
- 恢复仅接受不超过 1 MB 且与当前目录兼容的私用备份。预览后指定新名称，不会覆盖原档案，档案数达到 12 时禁止新建。待写入的两个数据项成功后才发布档案索引。存储空间不足或其他标签页更改索引时会中止并清理新项；这不是跨标签页事务。换机后确认内容完整，再决定是否清理旧设备。
- 本机档案不是鉴权。不要在不可信的共用浏览器里记录行程。数据采用 [Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)，同源页面通过 [storage 事件](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event)更新。多标签页写入前对比上次内容；这不是数据库事务。
- 示例偏好沿用 v2 并兼容 v1。个人档案索引使用 `travel-footprint-profiles-v1`，档案使用 `travel-footprint-local-v1:<id>`，选择项使用 `travel-footprint-view-v1`。存储不可用时明确提示仅本页有效。

## 地图与排序

[DataV.GeoAtlas](https://datav.aliyun.com/portal/school/atlas/atlas_publish) 来自高德开放平台，来源页标注 2021 年 5 月版、仅供学习交流。`public/china.json` 是现有全国 GeoJSON，`src/data/cities.json` 是按省提取并四舍五入到小数点后两位的城市或区域中心点目录，覆盖 34 个省级行政区的 370 个可选地点，不等同于最新行政区划或完整区县目录。公开商业推广前需另行确认地图授权与适用要求。

管理员可用 `npm run cities:refresh` 通过 curl 更新目录。普通构建、搜索与记录均不访问地图供应商。刷新前备份旧文件，检查代码变更；已有用户档案引用六位地点编号，不能直接移除仍在使用的编号。

基础推荐分为新鲜度、通达性、假期适配、预算和体验价值五项的归一化加权平均。个人足迹覆盖同一省份时，国内路线减去 `round(新鲜度偏好 × 0.08)`，最多 8 分，跨季度重复不叠加。示例分区不能证明去过具体省份，不套用此扣分。已去路线单独沉底。六条路线都是规划样例，未查询实时票价或开放状态。来源见 [公开资料目录](src/data/travel-sources.ts)。

## Supabase 账号

不配置云服务时不会显示登录入口。准备**独立**项目，不要在其他应用现有数据库上试跑，也不要给前端管理密钥。

1. 在项目的 SQL Editor 或正式迁移流程中，执行一次 [travel_workspaces 迁移](supabase/migrations/20261227150653_travel_workspaces.sql)。检查 `public.travel_workspaces` 已开放给 Data API，表开启 RLS，anon 没有表权限。SQL 使用 `auth.uid()` 和明确的列权限。参见 [Supabase API 防护](https://supabase.com/docs/guides/api/securing-your-api) 和 [行级权限](https://supabase.com/docs/guides/database/postgres/row-level-security)。
2. 在 Auth 中启用[邮箱密码](https://supabase.com/docs/guides/auth/passwords)，配置站点地址、允许的确认邮件跳转地址及邮件服务。启用邮箱确认时，用户先确认邮件，再回到原页面登录。
3. 参照 [.env.example](.env.example) 配置 `.env.local`：`VITE_SUPABASE_URL=https://<project-ref>.supabase.co`，`VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`。只支持托管项目标准域名和 [publishable key](https://supabase.com/docs/guides/api/api-keys)。禁止将 secret、service_role、数据库口令或 Ark 密钥放入任何 `VITE_*` 变量。
4. 重启 Vite 或重新构建。Wrangler 直接上传的是已构建产物，变量需在**构建**时提供。未登录保留本机数据；登录后读自己的云端档案，当前页主动「保存到云端」才写入。迁移自己的本机记录时，在云端档案执行一次导入再保存。
5. 选择两名测试用户，验证 A 保存、退出、B 空白、A 重新登录仍可读；再用两个页面登录 A，先后保存，旧页面应提示冲突。若要保留未保存的本地编辑，冲突时先下载再重新载入。

每用户一行，外键删除级联。云端仅保留版本、地点编号与季度、四项偏好和六个候选状态。首次保存只 INSERT，后续只更新本人当前 revision 对应的行；每次更新由数据库生成新 UUID 版本。用户登录会话仅保留在当前页面，不写本地档案，刷新需重新登录。登出仅结束当前会话。未提供自助注销整个 Auth 账号或重设密码流程。

## 简报模式

默认 `VITE_ONLINE_ADVICE=false`，六条路线均在本机形成分日建议和 TXT 清单。启用在线简报前应先确认[方舟订阅和专属密钥](https://docs.volcengine.com/docs/ark/iam-api-key-best-practices?lang=en)有效。Pages Functions 服务端使用 `ARK_RELAY_URL` 与 `ARK_RELAY_SECRET`，或直接配置 `ARK_AGENT_PLAN_API_KEY`。不向客户端下发这些变量。只有在线环境配置 `VITE_ONLINE_ADVICE=true` 并重新构建后，页面才显示 AI 输入框。

函数只接受一个首选，按内置目录重新确定路线字段。带补充问题的请求跳过共享简报缓存。文本检查不能识别所有敏感信息，不要填写联系方式、证件或地址。客户端开关不是服务端权限控制；彻底停用需移除对应环境服务端密钥。没有有效订阅时不要将规则回退算作模型成功。

## 复现验证

Node.js 22.23.1、npm 11.6.0，PowerShell：

```powershell
npm ci
npx playwright install chromium firefox webkit
npm run lint
npm run typecheck
npm run check:deadcode
npm test
npm run test:isolation
npm run test:accounts
npm audit
npm audit --prefix ark-relay
npm run build
npm run preview -- --host 127.0.0.1 --port 5177 --strictPort
```

另一终端运行：

```powershell
$env:VERIFY_URL = 'http://127.0.0.1:5177/'
npm run verify:workspace
npm run verify:production
npm run verify:atlas
$env:VERIFY_WIDTH = '1440,390'
$env:VERIFY_BROWSER = 'firefox'
npm run verify:atlas
$env:VERIFY_BROWSER = 'webkit'
npm run verify:atlas
```

- `test:isolation` 在 [PGlite](https://pglite.dev/docs/) 的内存 PostgreSQL 上执行真实迁移，模拟 Supabase 的鉴权角色与 auth.uid()。测试数据库随进程退出销毁。
- `test:accounts` 构建独立测试站，Playwright 拦截测试域名的 Auth 和 REST 请求，实际 SQL 在同一套本机 PostgreSQL 测试夹具中执行。它不发邮件、不访问真实项目，不证明托管服务配置正确。
- `verify:workspace` 走真实浏览器交互和下载，`verify:atlas` 测画布像素、导图、标签、对比、下载、底图损坏重试。在线模式下后者模拟 SSE。`verify:production` 不设 `VERIFY_URL` 时会访问生产站。生成真实模型请求须单独启用，可能计费。
- `npm run dev:pages` 是带 Functions 的本地入口。默认不含任何线上密钥。无密钥 POST 返回 503，错误方法 405，跨域来源 403。
