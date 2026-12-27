# 旅行足迹

把去过的地方，变成下一站的答案。

[打开旅行足迹](https://personal-workspace.travel-footprint-public.pages.dev/) · [固定版本](https://058e361d.travel-footprint-public.pages.dev/) · [晋北古建](https://personal-workspace.travel-footprint-public.pages.dev/?route=shanxi-architecture) · [长三角地图](https://personal-workspace.travel-footprint-public.pages.dev/?explore=local#evidence) · [全球地图](https://personal-workspace.travel-footprint-public.pages.dev/?explore=gaps#evidence)

![旅行足迹实测首屏](docs/fieldbook/home.png)

[图册使用手册](FIELDBOOK.md) · [20 秒静音实录](https://058e361d.travel-footprint-public.pages.dev/media/fieldbook-tour.mp4) · [浏览器证据](JOURNEY-ACCEPTANCE.md) · [项目交接](HANDOFF.md)

**成品包**：解压后 Windows 双击 [Start-Atlas.cmd](Start-Atlas.cmd)，或运行 `node scripts/open-atlas.mjs` 访问 [本地版](http://127.0.0.1:8798/)。有 Node.js 22 和随包的 `dist` 即可，无需额外依赖。纯源码检出则先运行 `npm ci`、`npm run build`。详见[启动说明](START-HERE.md)、[影像署名](MEDIA-CREDITS.md)和[第三方许可](THIRD-PARTY-NOTICES.txt)。

## 产品能力

[脱敏资料目录](TRAVEL-CATALOG.md) · [每日安排和图片许可](FIELD-GUIDE.md) · [研究与实现](JOURNEY-DESIGN.md) · [产品说明](PRODUCT.md) · [本地 Pages 预览](http://127.0.0.1:8793/)（`npm run dev:pages`）

- 使用真实中国省级 GeoJSON，独立的 90 个示例点与 370 个可选地点。个人档案支持按季度记录、重访、搜索、编辑、删除和导入。
- [DataV.GeoAtlas](https://datav.aliyun.com/portal/school/atlas/atlas_publish) 底图标注 2021 年 5 月版，仅供学习交流。地图显示代表点，不做实时定位。
- 按体验新鲜度、预算、交通摩擦和假期适配动态重排下一站候选。
- 支持“想去 / 以后 / 已去”状态；已去候选自动沉底。
- 真实地形、简图与省域点亮可切换。个人档案有年份筛选、初访与重访回顾；可以下载地点分布图或仅显示省份的纪念图。
- 6 条精选路线可选 17 种时长，带公开来源和站点。提供清单、行程明信片和日历；80 条可收藏资料按档案保存。
- 目的地列表与地图联动，支持重叠条目展开、搜索、雨天筛选、仅看收藏和公开分类分享。参见[定位与授权](MAP-INDEX.md)。
- 离线包仅缓存公开地图、照片与行程所需文件，不缓存 API、个人档案和视频。可单独配置 Ark 在线简报，默认关闭。
- 脱敏 JSON 保留偏好与推荐分，可移除季度；不包含精确坐标、地址、账号、私人备注或原始轨迹。回导个人足迹需要保留季度。
- 换设备可在「切换档案 → 备份与恢复」下载私用备份，并恢复到一个新档案。此文件未加密，含季度、偏好、收藏、状态和清单，不用于公开分享。
- 提供桌面与移动端响应式界面、键盘可操作的证据标签和自动化生产验收。

## 技术架构

- React 18 + TypeScript + Vite
- ECharts 省域和城市足迹；Leaflet 目的地地图；ical.js 全天日历
- Cloudflare Pages + Pages Functions
- 可选 Vercel Ark Relay 和 Ark Agent Plan `ark-code-latest`，本次不启用
- 浏览器版本化 `localStorage`

默认使用本机档案，共用浏览器的人可见。可选的 Supabase Auth + Postgres 账号同步和行级权限迁移已实现，需独立配置。详见 [WORKSPACES.md](WORKSPACES.md)。

## 本地开发

```powershell
npm ci
npm run dev
```

质量门禁：

```powershell
npm run lint
npm run typecheck
npm test
npm run test:isolation
npm run test:accounts
npm run check:deadcode
npm run build
```

浏览器验收（先执行 `npx playwright install chromium firefox webkit`、`npm run build` 并用另一终端启动 `npm start`）：

```powershell
npm run verify:fieldbook
npm run verify:fieldbook -- library editions --browser=chromium --widths=1440,390 --output=output/focused
npm run verify:fieldbook -- artifacts pages production --url=https://058e361d.travel-footprint-public.pages.dev/ --output=output/remote
```

验收时保持文件和构建不变。远端文件比对要求本地 `dist` 与该次部署完全相同，不适用于已有代码变动的开发构建。`pages` 仅对 Pages 环境运行，不调用在线模型。

## 部署

Cloudflare Pages 分支预览（先确认账户和分支名，`npm run deploy` 会覆盖生产站）：

```powershell
npx wrangler whoami
npm run build
npx wrangler pages deploy ./dist --project-name travel-footprint-public --branch atlas-review --commit-dirty=true --env-file .env.cloudflare
```

从 `.env.cloudflare.example` 单独配置未跟踪的 `.env.cloudflare`，不要覆盖已有设置。可选 Ark Relay 仅在获得生产发布授权后运行：

```powershell
Set-Location ark-relay
npx vercel deploy . --prod -y
```

密钥只配置在 Cloudflare 和 Vercel 环境变量中，不应写入仓库。
