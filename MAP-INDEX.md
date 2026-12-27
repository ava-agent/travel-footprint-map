# 旅行足迹 | 目的地地图索引

[返回交接](HANDOFF.md) · [全部体验资料](TRAVEL-CATALOG.md) · [分日方案](FIELD-GUIDE.md)

地图展示策划条目所在的城市、区域或一处集散地，不代表地标入口、可通行路线、活动范围或实际到访。国内和周边的长线以首站或代表站展示；一处可以对应多条线，地图聚合数字是当前筛选条件下的**条目数**。世界范围使用等距圆柱投影，不能据此测量实际地表距离和面积。目的地和足迹是独立集合，不计入点亮和到访统计。

## 资料来源

- 国内代表地来自[现有城市索引](src/data/cities.json)或[精选站点](src/data/route-maps.ts)；[横沙岛公开经纬度](https://en.wikipedia.org/wiki/Hengsha_Island)取到小数点后三位。
- [Natural Earth 1:10m Populated Places](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/) 的城市点和 [1:50m 高程晕渲图](https://www.naturalearthdata.com/downloads/50m-raster-data/)是[公有领域数据](https://www.naturalearthdata.com/about/terms-of-use/)。[GeoNames](https://www.geonames.org/about.html) 的点位依据 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 选取、简化和翻译，表内保留地名记录链接；未整包分发原数据库。
- 全球与周边：从原始 10800 × 5400 HYP_50M_SR 降采样为 4320 × 2160 WebP。国内：沿用 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的地形和 DataV 省域遮罩。
- 长三角：© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium。数据为 Zanaga 等 (2022) [ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221)，分辨率按原始资料计，[数据说明](https://esa-worldcover.org/en/data-access) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。选用 N30E120 单幅 1:8 概览，按地物类型重配色后降采样至 2250 × 2250，非实时卫星影像。蓝色是水体，浅棕色为建设用地，绿色包括农田、植被和林地。只保留区域示意，不做地块判读。
- 展示组件 [LibraryMap](src/components/library-map.tsx) 采用 [Leaflet 1.9.4 EPSG:4326](https://leafletjs.com/reference-1.9.4.html#crs-l-crs-epsg4326)。坐标表为经度、纬度，传入地图时转换为纬度、经度。没有访问未授权公共瓦片服务，没有将关键词、收藏、日期或个人位置发送给地名库。

## 重建和校验

生产包已经带有所有底图。不必联网重建。确实需要更新时，在源码目录执行 `npm ci`，下载 [Natural Earth 原始包](https://naturalearth.s3.amazonaws.com/50m_raster/HYP_50M_SR.zip) 的 HYP_50M_SR.tif、HYP_50M_SR.tfw 和 [ESA N30E120](https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N30E120_Map.tif) 原名文件到 `output/terrain-hyp`。执行 `npm run terrain:library`。脚本会校验原始文件 SHA-256 和尺寸。修改目录条目后同步 [定位表](src/data/library-places.ts)，执行 `npm test`、`npm run build`，启动预览后执行 `npm run verify:library` 与离线测试。


## 国内深度

| 条目 | 代表地 | 经度 | 纬度 | 来源 |
| --- | --- | ---: | ---: | --- |
| ① 大横断雪山走廊 | 成都市 | 104.07 | 30.66 | 城市 510100 |
| ② 南疆大环 | 乌鲁木齐市 | 87.62 | 43.79 | 城市 650100 |
| ③ 大西北佛窟草原 | 西宁市 | 101.78 | 36.62 | 城市 630100 |
| ④ 大西藏 | 拉萨市 | 91.13 | 29.66 | 城市 540100 |
| ⑤ 华中武陵纵线 | 十堰市 | 110.79 | 32.65 | 城市 420300 |
| ⑥ 云贵桂南弧 | 南宁市 | 108.32 | 22.82 | 城市 450100 |
| ⑦ 华东古村山水弧 | 黄山市 | 118.32 | 29.71 | 城市 341000 |
| ⑧ 东北两极 | 哈尔滨市 | 126.64 | 45.76 | 城市 230100 |
| 陕北榆林 · 波浪谷+统万城+石峁 | 榆林市 | 109.74 | 38.29 | 城市 610800 |
| 独库 · 南疆环线 | 巴音郭楞蒙古自治州 | 86.15 | 41.77 | 城市 652800 |
| 滇西南茶寨 · 景迈山+翁丁+西盟 | 普洱市 | 100.97 | 22.78 | 城市 530800 |
| 阿坝 · 莲宝叶则+若尔盖 | 阿坝藏族羌族自治州 | 102.22 | 31.9 | 城市 513200 |
| 甘孜 · 理塘与巴塘 | 理塘 | 100.27 | 29.99 | 精选站点 |
| 怒江大峡谷 · 异文化 | 怒江傈僳族自治州 | 98.85 | 25.85 | 城市 533300 |
| 藏东南 · 林芝墨脱山南环线 | 林芝市 | 94.36 | 29.65 | 城市 540400 |
| 贡嘎 · 子梅垭口日照金山 | 甘孜藏族自治州 | 101.96 | 30.05 | 城市 513300 |
| 梅里·雨崩 · 滇西北秘境 | 迪庆藏族自治州 | 99.71 | 27.83 | 城市 533400 |
| 山南 · 库拉岗日+白马林措 | 山南市 | 91.77 | 29.24 | 城市 540500 |
| 玉树 · 昂赛大峡谷+囊谦 | 玉树藏族自治州 | 97.01 | 33 | 城市 632700 |
| 西藏阿里 · 大北线 | 阿里地区 | 80.11 | 32.5 | 城市 542500 |
| 西部沙漠戈壁 · 分段观景 | 哈密市 | 93.51 | 42.83 | 城市 650500 |
| 山西古建 · 黑神话线 | 太原市 | 112.55 | 37.86 | 城市 140100 |

## 周边国家

| 条目 | 代表地 | 经度 | 纬度 | 来源 |
| --- | --- | ---: | ---: | --- |
| ① 日本深线与韩国山海古都 | 京都 | 135.748 | 35.032 | Natural Earth |
| ② 蒙古草原戈壁与贝加尔北线 | 乌兰巴托 | 106.915 | 47.919 | Natural Earth |
| ③ 中亚天山丝路大环 | 阿拉木图 | 76.913 | 43.327 | Natural Earth |
| ④ 帕米尔与喀喇昆仑观察线 | 霍罗格 | 71.548 | 37.488 | Natural Earth |
| ⑤ 尼泊尔-不丹喜马拉雅线 | 加德满都 | 85.315 | 27.719 | Natural Earth |
| ⑥ 中南半岛北部山河线 | 河内 | 105.848 | 21.035 | Natural Earth |
| ⑦ 暹罗-高棉古文明线 | 暹粒 | 103.85 | 13.367 | Natural Earth |
| ⑧ 海岛雨林火山大线 | 登巴萨 | 115.22 | -8.65 | Natural Earth |
| 撒马尔罕 · 布哈拉 · 希瓦 | 撒马尔罕 | 66.945 | 39.67 | Natural Earth |
| 琅勃拉邦 · 南乌江 · 万荣 | 琅勃拉邦 | 102.153 | 19.893 | [GeoNames 1655559](https://www.geonames.org/1655559/) |
| 济州火山岛 · Olle 步道 | 济州市 | 126.522 | 33.51 | Natural Earth |
| 清迈 · 拜县 · 夜丰颂环线 | 清迈 | 98.98 | 18.8 | Natural Earth |
| 河江环线 · 高平 · 邦约瀑布 | 河江 | 104.983 | 22.834 | Natural Earth |
| 阿拉木图 · 科尔赛湖 · 恰伦峡谷 | 阿拉木图 | 76.913 | 43.327 | Natural Earth |
| 沙捞越 · 古晋 · 穆鲁洞穴 | 古晋 | 110.33 | 1.53 | Natural Earth |
| 弗洛勒斯 · 科莫多 · 帕达尔岛 | 拉布安巴焦 | 119.888 | -8.496 | [GeoNames 1638868](https://www.geonames.org/1638868/) |
| 伊塞克湖 · 宋库尔湖 · 塔什拉巴特 | 比什凯克 | 74.583 | 42.875 | Natural Earth |
| 爪哇火山 · 婆罗浮屠 · 伊真布罗莫 | 日惹 | 110.375 | -7.78 | Natural Earth |
| 沙巴 · 神山 · 仙本那 | 亚庇 | 116.11 | 5.98 | Natural Earth |
| 南戈壁 · 火焰崖 · 洪戈尔沙丘 | 达兰扎德嘎德 | 104.44 | 43.584 | Natural Earth |
| 安娜普尔纳 · 博卡拉 · 徒步线 | 博卡拉 | 83.969 | 28.267 | [GeoNames 1282898](https://www.geonames.org/1282898/) |
| 吴哥外圈 · Koh Ker · 柏威夏 | 暹粒 | 103.85 | 13.367 | Natural Earth |

## 全球体验

| 条目 | 代表地 | 经度 | 纬度 | 来源 |
| --- | --- | ---: | ---: | --- |
| 冰原大道 + 加拿大落基山公园群 | 班夫 | -115.572 | 51.178 | Natural Earth |
| Colorado Plateau 峡谷公路环线 | 摩押 | -109.549 | 38.574 | Natural Earth |
| Dalton Highway + Brooks Range 北极苔原 | 费尔班克斯 | -147.711 | 64.837 | Natural Earth |
| 冰岛 Ring Road + Vatnajokull/高地支线 | 雷克雅未克 | -21.937 | 64.143 | Natural Earth |
| Everest Base Camp | 卢克拉 | 86.731 | 27.687 | [GeoNames 1283113](https://www.geonames.org/1283113/) |
| Annapurna Circuit | 贝西萨哈尔 | 84.378 | 28.231 | [GeoNames 6254842](https://www.geonames.org/6254842/) |
| Manaslu Circuit | 廓尔喀 | 84.62 | 28.002 | [GeoNames 1283378](https://www.geonames.org/1283378/) |
| Kanchenjunga Base Camp | 丰灵 | 87.666 | 27.362 | [GeoNames 8005527](https://www.geonames.org/8005527/) |
| 吉萨-塞加拉-达赫舒尔金字塔群 | 开罗 | 31.248 | 30.052 | Natural Earth |
| 卢克索 / 古底比斯 | 卢克索 | 32.65 | 25.7 | Natural Earth |
| 佩特拉 | 瓦迪穆萨 | 35.479 | 30.321 | [GeoNames 246008](https://www.geonames.org/246008/) |
| 耶路撒冷老城 | 耶路撒冷 | 35.207 | 31.778 | Natural Earth |
| Serengeti + Ngorongoro | 阿鲁沙 | 36.67 | -3.36 | Natural Earth |
| Maasai Mara | 纳罗克 | 35.871 | -1.081 | [GeoNames 184379](https://www.geonames.org/184379/) |
| Okavango Delta / Moremi | 马翁 | 23.42 | -19.99 | Natural Earth |
| Kruger / Greater Kruger | 姆博贝拉 | 30.98 | -25.47 | Natural Earth |
| Galapagos Islands | 圣克鲁斯岛 | -90.35 | -0.533 | Natural Earth |
| Great Barrier Reef + Daintree | 凯恩斯 | 145.763 | -16.888 | Natural Earth |
| Raja Ampat | 索龙 | 131.285 | -0.855 | Natural Earth |
| Komodo National Park | 拉布安巴焦 | 119.888 | -8.496 | [GeoNames 1638868](https://www.geonames.org/1638868/) |
| 东京 | 东京 | 139.749 | 35.687 | Natural Earth |
| 首尔 | 首尔 | 126.998 | 37.568 | Natural Earth |
| 新加坡 | 新加坡 | 103.854 | 1.295 | Natural Earth |
| 香港 | 香港 | 114.183 | 22.307 | Natural Earth |

## 长三角玩法

| 条目 | 代表地 | 经度 | 纬度 | 来源 |
| --- | --- | ---: | ---: | --- |
| 杨浦滨江工业遗存夜走 | 上海市 | 121.47 | 31.23 | 城市 310000 |
| YOUNG 剧场开放日/当代戏剧支线 | 上海市 | 121.47 | 31.23 | 城市 310000 |
| 上海国际舞蹈中心实验剧场 | 上海市 | 121.47 | 31.23 | 城市 310000 |
| 衡复建筑二刷：不挤武康大楼 | 上海市 | 121.47 | 31.23 | 城市 310000 |
| 中张家巷：昆曲/评弹不是游客表演 | 苏州市 | 120.62 | 31.3 | 城市 320500 |
| 双塔-定慧寺巷-凤凰街的古城南线 | 苏州市 | 120.62 | 31.3 | 城市 320500 |
| 桃花坞唐寅故居文化区 + 年画线 | 苏州市 | 120.62 | 31.3 | 城市 320500 |
| 草鞋山考古遗址：史前江南而非园林江南 | 苏州市 | 120.62 | 31.3 | 城市 320500 |
| 横沙岛骑行：上海边缘感 | 横沙岛 | 121.843 | 31.343 | 横沙岛资料 |
| 太仓沙溪 + 浏河：不挤周庄乌镇 | 太仓 | 121.094 | 31.448 | [GeoNames 1793703](https://www.geonames.org/1793703/) |
| 昆山千灯/锦溪/淀山湖慢线 | 昆山 | 120.954 | 31.378 | [GeoNames 1785623](https://www.geonames.org/1785623/) |
| 常熟虞山：城墙、书院和山前生活 | 常熟 | 120.742 | 31.646 | [GeoNames 7283386](https://www.geonames.org/7283386/) |
