import cities from "@/data/cities.json"

type Location = {
  name: string
  lon: number
  lat: number
  source: number | "city" | "natural-earth" | "hengsha" | "route"
}

function city(id: string): Location {
  const location = cities.find(row => row[0] === id)
  if (!location) throw new Error("Unknown city: " + id)
  return { name: String(location[1]).replace(/市$/, ""), lon: Number(location[3]), lat: Number(location[4]), source: "city" }
}

// Numeric sources are GeoNames IDs. All positions are regional anchors, not venue entrances.
function anchor(name: string, lon: number, lat: number, source: Location["source"] = "natural-earth"): Location {
  return { name, lon, lat, source }
}

export const libraryPlaces: Record<string, Location> = {
  "① 大横断雪山走廊": city("510100"),
  "② 南疆大环": city("650100"),
  "③ 大西北佛窟草原": city("630100"),
  "④ 大西藏": city("540100"),
  "⑤ 华中武陵纵线": city("420300"),
  "⑥ 云贵桂南弧": city("450100"),
  "⑦ 华东古村山水弧": city("341000"),
  "⑧ 东北两极": city("230100"),
  "陕北榆林 · 波浪谷+统万城+石峁": city("610800"),
  "独库 · 南疆环线": city("652800"),
  "滇西南茶寨 · 景迈山+翁丁+西盟": city("530800"),
  "阿坝 · 莲宝叶则+若尔盖": city("513200"),
  "甘孜 · 理塘与巴塘": anchor("理塘", 100.27, 29.99, "route"),
  "怒江大峡谷 · 异文化": city("533300"),
  "藏东南 · 林芝墨脱山南环线": city("540400"),
  "贡嘎 · 子梅垭口日照金山": city("513300"),
  "梅里·雨崩 · 滇西北秘境": city("533400"),
  "山南 · 库拉岗日+白马林措": city("540500"),
  "玉树 · 昂赛大峡谷+囊谦": city("632700"),
  "西藏阿里 · 大北线": city("542500"),
  "西部沙漠戈壁 · 分段观景": city("650500"),
  "山西古建 · 黑神话线": city("140100"),
  "① 日本深线与韩国山海古都": anchor("京都", 135.748, 35.032),
  "② 蒙古草原戈壁与贝加尔北线": anchor("乌兰巴托", 106.915, 47.919),
  "③ 中亚天山丝路大环": anchor("阿拉木图", 76.913, 43.327),
  "④ 帕米尔与喀喇昆仑观察线": anchor("霍罗格", 71.548, 37.488),
  "⑤ 尼泊尔-不丹喜马拉雅线": anchor("加德满都", 85.315, 27.719),
  "⑥ 中南半岛北部山河线": anchor("河内", 105.848, 21.035),
  "⑦ 暹罗-高棉古文明线": anchor("暹粒", 103.85, 13.367),
  "⑧ 海岛雨林火山大线": anchor("登巴萨", 115.22, -8.65),
  "撒马尔罕 · 布哈拉 · 希瓦": anchor("撒马尔罕", 66.945, 39.67),
  "琅勃拉邦 · 南乌江 · 万荣": anchor("琅勃拉邦", 102.153, 19.893, 1655559),
  "济州火山岛 · Olle 步道": anchor("济州市", 126.522, 33.51),
  "清迈 · 拜县 · 夜丰颂环线": anchor("清迈", 98.98, 18.8),
  "河江环线 · 高平 · 邦约瀑布": anchor("河江", 104.983, 22.834),
  "阿拉木图 · 科尔赛湖 · 恰伦峡谷": anchor("阿拉木图", 76.913, 43.327),
  "沙捞越 · 古晋 · 穆鲁洞穴": anchor("古晋", 110.33, 1.53),
  "弗洛勒斯 · 科莫多 · 帕达尔岛": anchor("拉布安巴焦", 119.888, -8.496, 1638868),
  "伊塞克湖 · 宋库尔湖 · 塔什拉巴特": anchor("比什凯克", 74.583, 42.875),
  "爪哇火山 · 婆罗浮屠 · 伊真布罗莫": anchor("日惹", 110.375, -7.78),
  "沙巴 · 神山 · 仙本那": anchor("亚庇", 116.11, 5.98),
  "南戈壁 · 火焰崖 · 洪戈尔沙丘": anchor("达兰扎德嘎德", 104.44, 43.584),
  "安娜普尔纳 · 博卡拉 · 徒步线": anchor("博卡拉", 83.969, 28.267, 1282898),
  "吴哥外圈 · Koh Ker · 柏威夏": anchor("暹粒", 103.85, 13.367),
  "冰原大道 + 加拿大落基山公园群": anchor("班夫", -115.572, 51.178),
  "Colorado Plateau 峡谷公路环线": anchor("摩押", -109.549, 38.574),
  "Dalton Highway + Brooks Range 北极苔原": anchor("费尔班克斯", -147.711, 64.837),
  "冰岛 Ring Road + Vatnajokull/高地支线": anchor("雷克雅未克", -21.937, 64.143),
  "Everest Base Camp": anchor("卢克拉", 86.731, 27.687, 1283113),
  "Annapurna Circuit": anchor("贝西萨哈尔", 84.378, 28.231, 6254842),
  "Manaslu Circuit": anchor("廓尔喀", 84.62, 28.002, 1283378),
  "Kanchenjunga Base Camp": anchor("丰灵", 87.666, 27.362, 8005527),
  "吉萨-塞加拉-达赫舒尔金字塔群": anchor("开罗", 31.248, 30.052),
  "卢克索 / 古底比斯": anchor("卢克索", 32.65, 25.7),
  "佩特拉": anchor("瓦迪穆萨", 35.479, 30.321, 246008),
  "耶路撒冷老城": anchor("耶路撒冷", 35.207, 31.778),
  "Serengeti + Ngorongoro": anchor("阿鲁沙", 36.67, -3.36),
  "Maasai Mara": anchor("纳罗克", 35.871, -1.081, 184379),
  "Okavango Delta / Moremi": anchor("马翁", 23.42, -19.99),
  "Kruger / Greater Kruger": anchor("姆博贝拉", 30.98, -25.47),
  "Galapagos Islands": anchor("圣克鲁斯岛", -90.35, -0.533),
  "Great Barrier Reef + Daintree": anchor("凯恩斯", 145.763, -16.888),
  "Raja Ampat": anchor("索龙", 131.285, -0.855),
  "Komodo National Park": anchor("拉布安巴焦", 119.888, -8.496, 1638868),
  "东京": anchor("东京", 139.749, 35.687),
  "首尔": anchor("首尔", 126.998, 37.568),
  "新加坡": anchor("新加坡", 103.854, 1.295),
  "香港": anchor("香港", 114.183, 22.307),
  "杨浦滨江工业遗存夜走": city("310000"),
  "YOUNG 剧场开放日/当代戏剧支线": city("310000"),
  "上海国际舞蹈中心实验剧场": city("310000"),
  "衡复建筑二刷：不挤武康大楼": city("310000"),
  "中张家巷：昆曲/评弹不是游客表演": city("320500"),
  "双塔-定慧寺巷-凤凰街的古城南线": city("320500"),
  "桃花坞唐寅故居文化区 + 年画线": city("320500"),
  "草鞋山考古遗址：史前江南而非园林江南": city("320500"),
  "横沙岛骑行：上海边缘感": anchor("横沙岛", 121.843, 31.343, "hengsha"),
  "太仓沙溪 + 浏河：不挤周庄乌镇": anchor("太仓", 121.094, 31.448, 1793703),
  "昆山千灯/锦溪/淀山湖慢线": anchor("昆山", 120.954, 31.378, 1785623),
  "常熟虞山：城墙、书院和山前生活": anchor("常熟", 120.742, 31.646, 7283386),
}
