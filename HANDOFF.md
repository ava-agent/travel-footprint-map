# 旅行足迹公开页 Handoff

更新时间：2026-07-14
项目目录：`D:\project\TripMap\travel-footprint-map\travel-footprint-map`

## 当前状态

公开页已完成产品定位重构、真实地图、下一站工作台、Ark Agent Plan 流式 AI 简报、AnyCap 宣传素材、脱敏数据边界图、自动化验收和生产部署。

- 生产地址：<https://travel-footprint-public.pages.dev/>
- 最新 main 部署：<https://eb258de1.travel-footprint-public.pages.dev>
- Cloudflare Pages 项目名：`travel-footprint-public`
- Ark relay 生产地址：<https://travel-footprint-ark-relay.vercel.app>
- Vercel 项目名：`travel-footprint-ark-relay`
- 构建产物目录：`dist`
- 本地部署入口：`npm run deploy`

原用户提供的参考地址是 `https://page-travel-footprint-public-0bh46xau.anycap.cloud`。本次实际发布到 Cloudflare Pages；如需继续使用 AnyCap 域名或自定义域名，需要在对应平台做域名/发布绑定。

## 主要改动

### 产品与信息架构重构（2026-07-14）

- 产品核心价值明确为“把私人足迹安全转化为下一站决策”，而不是只展示旅行记录。
- 主流程收敛为：真实足迹地图 -> 偏好排序 -> 候选比较 -> AI 简报 / 脱敏导出。
- 首屏改为产品名、价值句和当前决策信号；移除静态 KPI 与四段重复候选长页。
- 国内、周边、体验缺口和短途内容合并为可键盘操作的“候选证据库”标签视图。
- 新增 `PRODUCT.md`，记录用户任务、价值、成功指标、隐私边界及 Supabase 多用户迁移路径。
- 当前公开版继续使用浏览器本地状态；需要账号和跨设备同步时采用 Supabase Auth + Postgres + RLS，Cloudflare 保持前端与脱敏函数边界。

### 真实地图

- `public/china.json` 已从 9KB 的矩形占位边界替换为真实中国省级/地区 GeoJSON。
- 当前 `china.json` 约 582KB，包含 35 个 Feature。
- 数据来源：<https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json>
- 旧占位文件备份：`D:\project\_codex_artifacts\travel-footprint-plan-a\china-placeholder-before-plan-a.json`

### 地图组件

- 新增 `src/components/china-footprint-map.tsx`
- 地图使用 ECharts core 直接初始化，不再依赖 `echarts-for-react`
- 通过 `React.lazy` 懒加载地图分包，主页面先渲染，地图模块随后加载
- 支持按区域组聚焦足迹点：
  - 默认：`长三角生活圈`，15 个代表点
  - 全部区域：90 个足迹点
  - 示例聚焦：`西北/青藏/新疆`，13 个代表点

### 页面体验

- `src/components/public-travel-report.tsx` 在价值首屏后依次呈现真实地图、决策工作台、候选证据库与数据边界
- 右侧区域组改为可点击按钮，支持 active 状态和 `aria-pressed`
- `src/globals.css` 优化桌面/移动端布局、地图高度、区域面板和说明文案
- 关键入口与地图文件已设置只读，避免被旧生成器覆盖

### 下一站决策工作台（2026-07-12）

- 在真实地图之后新增“下一站决策工作台”，保留公开报告结构，同时补上可操作的决策能力。
- 三组连续偏好：体验新鲜度、预算收紧程度、可接受交通摩擦；另有短假适配分段控制。
- 6 个示例候选会即时重新计算推荐分和顺序，短假模式与探索模式拥有不同首选。
- 候选状态支持“想去 / 以后 / 已去”；“已去”会自动沉底并从下一站平均分中排除。
- 偏好和候选状态统一使用版本化 `localStorage` v2，兼容迁移旧 v1 状态并对损坏数据做安全归一化。
- 每个候选展示公开参考来源，不引入私人证据或精确行程。
- “下载脱敏 JSON”保留当前偏好、城市/区域、季度、来源类型、候选状态和基于当前偏好的推荐分，移除精确坐标、地址、账号、私人备注和原始轨迹。
- 页面明确标注后续架构：Cloudflare Pages 继续承载静态前端；多用户阶段接入 Supabase Auth、Postgres 与 RLS。
- 新增文件：
  - `src/components/travel-decision-workbench.tsx`
  - `src/data/travel-workbench-demo.ts`
  - `src/data/travel-workbench-demo.test.ts`
- 推荐算法权重改为连续响应用户偏好，并保留 `src/lib/travel-workbench.ts` 的无副作用数据接口，便于后续替换为 Supabase 用户数据。

### Ark Agent Plan AI 决策简报（2026-07-13）

- 工作台新增“Ark AI 决策简报”，可输入不自驾、天数、高海拔等补充限制。
- 确定性算法先完成候选排序，Ark 只接收当前首选候选、偏好数值和足迹聚合计数，生成推荐、理由、路线骨架、主要取舍与出发前核验。
- 模型固定为 `ark-code-latest`，专用 Agent Plan 端点为 `https://ark.cn-beijing.volces.com/api/plan/v3`。
- Cloudflare 到北京 Ark 的直连首包不稳定，因此生产链路为：浏览器 -> Cloudflare Pages Function -> Vercel relay -> Ark Agent Plan。
- Vercel relay 在调用 Ark 前立即写出 SSE 心跳，Cloudflare 再持续向浏览器写入进度事件；模型完成后，Cloudflare 校验结构化 JSON 才发送最终 `result`。
- Agent Plan 专属 API Key 已于最终验收时重新同步至 Vercel Production / Preview；生产 relay 已重新部署并绑定原有别名。
- 结构化提示词使用零温度和精确 JSON 形状；Ark 输出不合格、relay 502、上游超时或不可用时，服务返回基于确定性排序生成的脱敏回退简报，并在 UI 明确标注“稳健回退”，不会伪装成模型成功。
- 最终生产调用实测约 40-56 秒；相同脱敏上下文仍使用 6 小时边缘缓存。
- AI 面板展示分阶段等待状态、模型标识、置信度、四栏简报和实时信息核验声明。
- 浏览器客户端改为逐块读取 SSE，真实消费 `connected` / `generating` 进度，并中止被新请求替代或已卸载组件的请求。
- 新增文件：
  - `functions/api/travel-advice.ts`
  - `src/lib/travel-advice.ts`
  - `src/lib/travel-advice.test.ts`
  - `functions/api/travel-advice.test.ts`
  - `ark-relay/api/travel-advice.ts`
  - `ark-relay/vercel.json`
- 安全边界：请求体 16KB 上限、同源检查、客户端标识、字段白名单、敏感键拒绝、手机号/邮箱/坐标模式拒绝、只发送首选候选、输出结构校验、120 秒 Cloudflare 上游保护和 180 秒 relay 上游保护。
- Cloudflare Secret：`ARK_AGENT_PLAN_API_KEY`（直连回退）、`ARK_RELAY_URL`、`ARK_RELAY_SECRET`。
- Vercel Secret：`ARK_AGENT_PLAN_API_KEY`、`ARK_RELAY_SECRET`。
- Secret 值均只存在于平台环境变量，不在代码、`.env.cloudflare` 或文档中。
- 限流为每个哈希 IP 每小时 8 次；当前使用 Cache API + isolate 内存回退。Cloudflare token 缺少 KV 写权限，创建 KV 返回 `10000 Authentication error`，因此暂未绑定全局 KV。
- 缓存有效期 6 小时。Cache API 具有边缘机房局部性，不保证不同机房立即共享；后续获得 KV 权限后可直接添加 `AI_STATE` 绑定升级为跨机房状态。

### AnyCap 宣传素材与数据边界图（2026-07-13）

- 图像模型：`nano-banana-2`；生成无文字旅行车窗视觉，覆盖山西古建、济州火山海岸与中亚建筑氛围，不包含地图、UI、Logo 或个人信息。
- 视频模型：`seedance-2-fast`；将静态素材生成 8 秒、1280 × 720、24fps 的稳定动态转场，生成过程关闭音频。
- 最终宣传片以当前真实页面录屏和截图为主体，加入真实中国地图区域切换、下一站工作台、AnyCap 转场和数据边界图；成片为 19.21 秒 H.264 MP4，1280 × 720、24fps、`yuv420p`、`faststart`，4,843,099 bytes。
- 首屏新增“播放 20 秒速览”入口，使用原生 `<video>`、静态 poster、`preload="metadata"` 和响应式 Radix Dialog；不会阻塞真实地图首屏。
- 新增“从个人足迹到公开建议”图示，明确浏览器、Cloudflare Pages、受保护 Ark Relay、Ark Agent Plan 的数据流，以及设备内阻断字段和未来 Supabase RLS 边界。
- `index.html` 已补齐 description、Open Graph、Twitter Card、主题色和 favicon；`public/_headers` 为 `/media/*` 设置 7 天缓存。
- 主要产物：
  - `public/media/travel-footprint-promo.mp4`
  - `public/media/travel-footprint-poster.webp`
  - `public/media/travel-journey.webp`
  - `public/media/travel-footprint-icon.png`
  - `src/components/data-boundary-diagram.tsx`
  - `promo/build-promo.ps1`
  - `promo/promo-filter.txt`
- AnyCap 源素材保留在 `promo/source/`；Playwright 真实页面证据保留在 `output/playwright/`。重新生成网页媒体时运行 `promo/build-promo.ps1`。

### 依赖清理

2026-07-14 进一步删除 59 个未引用旧组件/页面/Hook/数据文件，并移除未使用的 Radix 组件包、表单、图表、轮播、主题和 Tailwind 运行栈。仅保留当前产品实际依赖；`npm run check:deadcode` 无未使用源码、依赖或导出。

已移除：

- `leaflet`
- `@types/leaflet`
- `echarts-for-react`

已删除未使用旧组件：

- `src/components/china-map.tsx`
- `src/components/footprint-manager.tsx`
- `src/components/map-debug.tsx`
- `src/components/settings-modal.tsx`
- `src/components/share-modal.tsx`

### 开发体验

- 修复原本不可用的 `npm run lint`
- `npx tsc -b --pretty false` 已可作为 TypeScript 质量门使用，build info 与 node config 输出落在 `node_modules/.tmp`
- Browserslist 数据已通过 `npx update-browserslist-db@latest` 更新，无目标浏览器变化
- 新增：
  - `.eslintrc.cjs`
  - `.eslintignore`
- 新增 dev 依赖：
  - `@typescript-eslint/parser`
  - `@typescript-eslint/eslint-plugin`
  - `eslint-plugin-react-hooks`
- 依赖安全升级：
  - `echarts`：`6.1.0`
  - `vite`：`8.1.3`
  - `@vitejs/plugin-react`：`6.0.3`
  - `npm audit --audit-level=low`：0 vulnerabilities

### 部署配置

新增：

- `wrangler.jsonc`
- `.env.cloudflare`
- `public/_headers`
- `public/_redirects`
- `functions/api/travel-advice.ts`
- `ark-relay/`（Vercel Node relay）

`public/_headers` 提供：

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: geolocation=(), microphone=(), camera=()`
- `/assets/*` 长缓存
- `/china.json` 1 天缓存

`.env.cloudflare` 只包含 Cloudflare Account ID，不包含 API Token。部署仍依赖环境变量 `CLOUDFLARE_API_TOKEN`。

## 常用命令

```powershell
npm install
npm run lint
npm test
npm run check:deadcode
npm run build
npm run deploy
npm run verify:production
npm run capture:promo
powershell -ExecutionPolicy Bypass -File promo\build-promo.ps1
```

本机 Cloudflare 登录验证：

```powershell
npx wrangler whoami
```

Vercel relay 部署：

```powershell
cd ark-relay
npx vercel deploy . --prod -y
```

可选真实 Ark 回归（会消耗一次 Agent Plan 调用）：

```powershell
$env:RUN_ARK_LIVE_TEST = "1"
npx vitest run functions/api/travel-advice.test.ts --reporter=verbose
Remove-Item Env:RUN_ARK_LIVE_TEST
```

生产资源快速检查：

```powershell
Invoke-WebRequest -Uri "https://travel-footprint-public.pages.dev/" -UseBasicParsing
Invoke-RestMethod -Uri "https://travel-footprint-public.pages.dev/china.json"
```

## 验证证据

最近一次本地验证：

- `npm run lint`：通过
- `npx tsc -b --pretty false`：通过
- `npm test`：6 files / 29 tests 通过，1 条真实 Ark 回归默认跳过
- `npm run check:deadcode`：通过，无未使用源码、依赖或导出
- `npm run build`：通过
- `npm audit --audit-level=low`：0 vulnerabilities
- 构建体积：
  - `assets/index-BxzT0DWM.js`：229.08 kB，gzip 79.09 kB
  - `assets/china-footprint-map-tH2c_eKr.js`：474.06 kB，gzip 159.79 kB
  - `assets/index-BMdo0M8-.css`：25.43 kB，gzip 5.59 kB

最近一次部署：

- 命令：`npm run deploy`
- 结果：Cloudflare Pages 部署成功
- 最新 main 部署：<https://eb258de1.travel-footprint-public.pages.dev>
- 生产别名：<https://travel-footprint-public.pages.dev/>
- Vercel relay 生产别名：<https://travel-footprint-ark-relay.vercel.app>
- Vercel relay 本轮固定部署：<https://travel-footprint-ark-relay-5y84hvdxy-kevintens-projects.vercel.app>

线上 HTTP 验证：

- `/` 返回 200，`Content-Type: text/html; charset=utf-8`
- `/` HTML 已引用当前构建资源 `assets/index-BxzT0DWM.js` 与 `assets/index-BMdo0M8-.css`
- `/china.json` 返回 200，`Content-Type: application/json`
- `/china.json` FeatureCount = 35
- `/assets/index-BxzT0DWM.js` 返回 200，`Cache-Control: public, max-age=31536000, immutable`
- `/media/travel-footprint-promo.mp4` 返回 200，`Content-Type: video/mp4`，大小 4,843,099 bytes
- `/media/travel-footprint-poster.webp` 返回 200，`Content-Type: image/webp`
- `/media/travel-journey.webp` 返回 200，`Content-Type: image/webp`
- `/media/*` 已应用 `Cache-Control: public, max-age=604800`
- `X-Content-Type-Options: nosniff` 生效

线上 Playwright 验证：

- 桌面：1440 x 900
- 手机：390 x 844
- `china.json` 状态码 200
- `china.json` FeatureCount = 35
- ECharts canvas 非空
- 默认长三角 15 点正确
- 全部区域 90 点正确
- 西北/青藏/新疆 13 点正确
- 国内深度导航 hash 正确
- 无应用 console error/warning
- 无横向溢出
- 宣传片弹窗、封面、原生播放控件在生产环境正常呈现
- 数据边界图在 390 x 844 视口完整显示，`clientWidth = scrollWidth = 390`
- 线上工作台包含 6 个动态候选、3 个 range 控件和脱敏下载按钮
- 已去候选自动沉底，重置后恢复；导出 JSON 包含当前偏好且分数与页面排序一致
- 候选证据库支持点击和方向键、Home、End 切换
- 短假默认首选为“山西古建 · 黑神话线”；探索偏好首选切换为“滇西南 · 景迈山与翁丁”
- 候选状态从“想去”切换到“以后”后，刷新页面仍保持，摘要计数同步变化
- 脱敏预览不包含精确坐标、示例地址或账号标识
- 桌面工作台无横向溢出；真实地图 canvas 为 788 × 500
- 手机 375px 可用宽度下无横向溢出，工作台内部无溢出元素；真实地图 canvas 为 321 × 360
- 页面未出现旧 UI 文案：`足迹管理`、`导入`、`导出`、`Leaflet`、`OpenStreetMap`
- 应用内浏览器可完成本地 DOM evaluate / 截图 / 交互验证；其 DOM snapshot 能力在当前插件版本报兼容错误，生产回归使用项目 Playwright fallback 完成
- 生产 `/api/travel-advice` 最终返回 `200 text/event-stream`，真实模型为 `ark-code-latest`，本轮非回退结果包含 2 条理由、2 段路线、1 条取舍与 2 条核验。
- 2026-07-14 生产 UI 实测 63.9 秒：页面从“正在连接”进入 SSE `connected` 状态，最终返回非回退 Ark 简报；同轮桌面和手机验收均无 console error 或横向溢出。
- API 唯一脱敏上下文实测 55.7 秒、36 个 SSE 事件；页面真实按钮生成约 40 秒并成功展示中文简报、四个结果区块和实时信息核验声明。
- 服务端新增两条回退回归测试；前端在当前生产 bundle 上验证“稳健回退”时间标识、说明文案和 390px 单列布局，`scrollWidth = clientWidth = 390`。
- AI 请求不包含精确坐标、原始地址、账号、私人备注或原始轨迹；补充限制限制为 240 字，并拒绝明显手机号、邮箱和坐标格式。
- AI 面板桌面端无横向溢出；手机 375px 可用宽度下，面板宽约 351px、输入区约 314px、内部溢出元素为 0，四个简报区块正常单列布局。
- 浏览器应用日志无项目 error/warning；测试过程出现的 Statsig 网络超时来自 Codex 内置浏览器，不属于本页面。
- AnyCap 生成转场抽帧保持古建、海岸和中亚建筑三段结构稳定，没有新增文字、地图或虚构 UI。
- 最终宣传片已通过五段抽帧检查；字幕、真实地图切换、工作台和数据边界图均清晰，视频编码与时长由 `ffprobe` 验证。
- 产品速览弹窗已在 1440 × 900 与 390 × 844 验证；视频 poster、原生控件、关闭按钮均正常，手机端无横向溢出。
- 新增数据边界图在桌面横向四步、手机纵向四步显示；手机端 `scrollWidth = clientWidth = 390`。

截图证据：

- 本轮桌面首屏：`output/playwright/product-top.png`
- 本轮真实地图：`output/playwright/product-map.png`
- 本轮工作台：`output/playwright/product-workbench.png`
- 本轮数据边界图：`output/playwright/product-boundary-element.png`
- 自动化生产桌面验收：`output/verification/production-final/desktop.png`
- 自动化生产手机验收：`output/verification/production-final/mobile.png`
- 本轮桌面速览弹窗：`output/playwright/promo-dialog-desktop.png`
- 本轮手机速览弹窗：`output/playwright/promo-dialog-mobile.png`
- 本轮手机数据边界图：`output/playwright/product-boundary-mobile.png`
- 宣传片五段抽帧：`promo/output/travel-footprint-promo-contact.png`
- 最终 AI 桌面成功态：`output/playwright/final-ai-success.png`
- 最终 AI 手机成功态：`output/playwright/final-ai-mobile.png`
- 最终 AI 手机回退态：`output/playwright/final-ai-fallback-mobile.png`

- 生产桌面回归：`D:\project\_codex_artifacts\travel-footprint-plan-a\online-prod-2026-07-09-desktop.png`
- 生产手机回归：`D:\project\_codex_artifacts\travel-footprint-plan-a\online-prod-2026-07-09-mobile.png`
- 较早地图专项截图仍保留：
  - `D:\project\_codex_artifacts\travel-footprint-plan-a\online-map-desktop.png`
  - `D:\project\_codex_artifacts\travel-footprint-plan-a\online-map-selected-region.png`
  - `D:\project\_codex_artifacts\travel-footprint-plan-a\online-map-mobile.png`

## 重要文件

- `src/components/public-travel-report.tsx`：公开页主体
- `src/components/china-footprint-map.tsx`：真实中国地图渲染与区域聚焦逻辑
- `src/components/travel-decision-workbench.tsx`：推荐排序、候选状态和脱敏导出交互
- `src/components/candidate-evidence-library.tsx`：候选证据标签视图与键盘交互
- `src/components/workbench/`：偏好、AI 简报、候选排序与脱敏导出子组件
- `src/hooks/use-travel-workbench.ts`：工作台派生状态与浏览器持久化
- `src/hooks/use-travel-advice.ts`：AI 请求生命周期、流式进度和过期结果判断
- `src/data/travel-report.ts`：足迹点、区域组、候选目的地数据
- `src/data/travel-workbench-demo.ts`：工作台公开演示数据与默认偏好
- `src/lib/travel-workbench.ts`：推荐评分、状态更新、摘要与脱敏导出逻辑
- `src/lib/travel-advice.ts`：AI 脱敏请求构造、SSE/JSON 客户端解析与结果类型
- `src/lib/workbench-storage.ts`：版本化本地状态、旧数据迁移与输入归一化
- `functions/api/travel-advice.ts`：Cloudflare 输入校验、限流、缓存、relay 调用和结构化输出校验
- `ark-relay/api/travel-advice.ts`：Vercel 亚洲区域 Ark SSE relay
- `src/globals.css`：整页视觉与响应式布局
- `public/china.json`：真实地图 GeoJSON
- `public/_headers`：Cloudflare Pages 静态响应头
- `public/_redirects`：SPA fallback
- `wrangler.jsonc`：Cloudflare Pages 配置
- `.env.cloudflare`：Cloudflare Account ID
- `package.json`：脚本与依赖
- `PRODUCT.md`：产品价值、主流程、指标和 Supabase 多用户架构
- `scripts/verify-production.mjs`：桌面/手机/可选 Ark 生产验收
- `scripts/capture-promo.mjs`：从当前页面刷新宣传片截图

## 注意事项

- `CLOUDFLARE_API_TOKEN` 通过环境变量提供，不要写入仓库或文档。
- `wrangler pages project list` 曾因 token 缺少 membership 查询权限失败；部署通过 `.env.cloudflare` 显式提供 `CLOUDFLARE_ACCOUNT_ID` 后可正常执行。
- `npm audit` 风险已清零；这次包含 ECharts 6 与 Vite 8 主版本升级，继续开发时请保留完整 build/test/browser 回归。
- `wrangler` 已升级并固定为项目开发依赖，当前安装版本为 4.110.0；Pages 部署已验证通过。
- `wrangler.jsonc` 兼容日期已调整为当前本地 runtime 支持的 `2026-04-28`，`wrangler pages dev` 可正常启动。
- Cloudflare API token 当前可部署 Pages 和设置 Pages Secret，但不能创建 KV；若要强化全局限流/缓存，需要补充 Workers KV Edit 权限后创建并绑定 `AI_STATE`。
- Ark Agent Plan 当前首次生成较慢，UI 已提供分阶段状态。若要进一步降时延，应优先换低延迟旅行模型或增加持久 KV 预热，不建议移除 relay 心跳。
- 关键入口/地图文件已设置只读；需要继续编辑时先取消只读属性。
- 当前不是 git 仓库，无法提供 commit/PR 级别的交接记录。
