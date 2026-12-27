# 旅行足迹 · 交付说明

2026-12-28（北京时间） · 源码分支 [fieldbook-20261228](https://github.com/ava-agent/travel-footprint-map/tree/fieldbook-20261228) · [使用手册](FIELDBOOK.md) · [验收材料](JOURNEY-ACCEPTANCE.md)

**直接使用**：[旅行足迹 · 图册版](https://personal-workspace.travel-footprint-public.pages.dev/) · [固定版本](https://058e361d.travel-footprint-public.pages.dev/) · [山西古建](https://personal-workspace.travel-footprint-public.pages.dev/?route=shanxi-architecture) · [济州岛](https://personal-workspace.travel-footprint-public.pages.dev/?route=jeju-olle)。Cloudflare 独立预览分支 `personal-workspace`，不覆盖原生产站。

**拿到压缩包**：优先使用 `Travel-Footprint-Portable-x64.zip`（Windows x64），完整解压，双击 `Start-Atlas.cmd`，无需安装 Node.js。轻量包或源码包需要 Node.js 22，可运行 `node scripts/open-atlas.mjs`。打开 [本地成品](http://127.0.0.1:8798/)，无需 npm 依赖、云密钥或外网。不要双击 dist/index.html。关闭服务按 Ctrl+C。端口冲突时在 PowerShell 设置 `$env:ATLAS_PORT='8808'` 后运行启动脚本。换端口、换预览域名也会切换浏览器存储空间。

### 先体验这五件事

1. **地图**：先看 90 个示例地点和 7 个区域，再切换简图、点亮或候选路线。省域按 34 个具名行政区计算，示例覆盖 32 个。放大看密集点，用列表也能定位。两种足迹 PNG 分别是分布和仅省域纪念图。
2. **规划**：在下一站比较路线，按假期和状态筛选。从站点总览进入按天规划，选天数、看分日安排。可下载日历、清单和明信片。六条精选路线有 17 种时长、119 行逐日安排（含复用），地图虚线仅代表顺序。
3. **周末**：目的地探索可在列表与地图间切换。地形上的数字指聚合条目而不是街道或具体入口。长三角有晚间、半日、一日以上与雨天备选。80 个条目可收藏，分项有交集，不能当成 80 个不同城市。收藏 TXT 不等于个人足迹的可恢复备份。
4. **出发前**：在“数据与隐私”下载离线包，显示“本机已就绪”后断网重开同一地址。清单含 42 项公开文件，离线不提供外链、视频、在线建议和云同步。移除只清本项目离线包，不删个人档案。
5. **换设备**：个人档案进入「切换档案 → 备份与恢复」，下载私用备份，在目标设备预览并恢复为新档案。私用备份不含账号、原档案名和 GPS；未加密，不要公开发送。

### 资料与维护

| 需要什么 | 入口 |
| --- | --- |
| 90 个地点、国内深度、周边国家、全球与长三角 | [全部资料及来源](TRAVEL-CATALOG.md) |
| 六条行程的站点、经纬度、逐日版本、图片署名与许可 | [路线手册](FIELD-GUIDE.md) |
| 目的地地图、投影、地形和 80 条位置记录 | [地图索引](MAP-INDEX.md) |
| 类似项目、Skill 取舍、地图和离线包实现 | [研究与实现](JOURNEY-DESIGN.md) |
| 截图、下载样张、浏览器结果、远端构建核验 | [本版验收](JOURNEY-ACCEPTANCE.md) |
| 本机档案、备份、账号、行级隔离 | [工作区手册](WORKSPACES.md) |
| 技术选型与产品边界 | [产品说明](PRODUCT.md) · [开发入口](README.md) |

### 不要混淆

- 示例来自公开脱敏材料，非当前访问者行程。要记录自己的经历请新建档案。共用电脑上同一浏览器的其他人也能查看本机档案。没有启用持续定位或轨迹上传。
- 合并个人足迹请选择带季度的脱敏 JSON；需要完整迁移时用私用备份。对外分享前看预览，可取消季度并合并同城记录；即使没有精确坐标，地点组合也可能识别个人。公开路线或分类链接只带对应 ID；明信片不含出发日期，日历会写入选定日期。
- 本版默认本地规则排序，不开通线上 AI 或托管账号；此前真实模型订阅错误没有算成测试通过。出发前仍需核对实际交通、开放与预约。边界源为 2021 年 5 月 DataV 学习交流版，地形来自高程资料，均不用于导航。
- 继续维护先从本次 ZIP 或匹配的源码构建，用 [验收步骤](JOURNEY-ACCEPTANCE.md) 复测。历史发布命令可能覆盖生产环境，不能用作本次预览或本地启动命令。

### 维护约定

- 构建使用 [Vite 配置](vite.config.ts)；静态部署产物为 `dist`，边缘函数位于 `functions/api`，单页回退由 Pages 处理。没有打包任何生产密钥。
- 实际模型调用、账号服务、公开商业地图许可和 iOS / Android 真机并非交付范围。演示使用示例数据，影像为实际 UI 录制；地图与实景资料见上表。
- 先核对 [浏览器证据及固定部署](JOURNEY-ACCEPTANCE.md) 再做新发布。日常更新使用具名预览分支。不要将 `npm run deploy` 当作预览命令，它会部署到 main。
- 旧版 7 月交接保留在原始仓库提交 [474b04d](https://github.com/ava-agent/travel-footprint-map/blob/474b04d9867679673ce90882859c3d5ce1370462/HANDOFF.md)；12 月 27 日技术记录见 [ATLAS-VERIFICATION](ATLAS-VERIFICATION.md)。它们不是本次测试结论。
