# 旅行足迹

把去过的地方，变成下一站的答案。

[在线体验](https://travel-footprint-public.pages.dev/) · [产品与架构说明](PRODUCT.md) · [部署交接](HANDOFF.md)

![旅行足迹产品预览](public/media/travel-footprint-poster.webp)

## 产品能力

- 使用真实中国省级 GeoJSON 展示 90 个城市/区域级脱敏足迹点。
- 按体验新鲜度、预算、交通摩擦和假期适配动态重排下一站候选。
- 支持“想去 / 以后 / 已去”状态；已去候选自动沉底。
- 通过 Ark Agent Plan 生成结构化旅行决策简报，并展示真实 SSE 进度。
- 导出包含当前偏好和推荐分的脱敏 JSON，不包含精确坐标、地址、账号、私人备注或原始轨迹。
- 提供桌面与移动端响应式界面、键盘可操作的证据标签和自动化生产验收。

## 技术架构

- React 18 + TypeScript + Vite
- ECharts 真实地图
- Cloudflare Pages + Pages Functions
- Vercel Ark Relay
- Ark Agent Plan `ark-code-latest`
- 浏览器版本化 `localStorage`

当前公开版保持本地优先。需要账号与跨设备同步时，推荐引入 Supabase Auth、Postgres 和 RLS；AI 仍只接收服务端重新聚合后的最小脱敏摘要。

## 本地开发

```powershell
npm ci
npm run dev
```

质量门禁：

```powershell
npm run lint
npx tsc -b --pretty false
npm test
npm run check:deadcode
npm run build
```

生产验收：

```powershell
npm run verify:production
```

## 部署

Cloudflare Pages：

```powershell
Copy-Item .env.cloudflare.example .env.cloudflare
npm run deploy
```

Ark Relay：

```powershell
Set-Location ark-relay
npx vercel deploy . --prod -y
```

密钥只配置在 Cloudflare 和 Vercel 环境变量中，不应写入仓库。
