type Region = {
  name: string
  count: number
  color: string
  cities: string[]
}

export type RouteSummary = {
  title: string
  detail: string
}

export type TravelCard = {
  routeId?: string
  meta: string
  tag: string
  title: string
  description: string
}

type DomesticCandidate = {
  routeId?: string
  duration: string
  difficulty: number
  freshness: number
  tag: string
  title: string
  places: string
}

type GlobalType = {
  title: string
  accent: string
  description: string
  items: RouteSummary[]
}

export type FootprintPoint = {
  name: string
  region: string
  color: string
  coordinates: [number, number]
  value: [number, number, number]
}

export const regions: Region[] = [
  {
    name: "华北/山东/中原",
    count: 11,
    color: "#dc7916",
    cities: [
      "北京",
      "天津",
      "石家庄/正定",
      "太原",
      "大同",
      "壶口瀑布",
      "山东",
      "洛阳/龙门",
      "开封",
      "西安",
      "潼关",
    ],
  },
  {
    name: "长三角生活圈",
    count: 15,
    color: "#008577",
    cities: [
      "上海",
      "苏州",
      "杭州",
      "南京",
      "无锡/宜兴",
      "常州",
      "连云港",
      "扬州/镇江",
      "嘉兴/乌镇/西塘",
      "湖州/南浔/莫干山",
      "绍兴",
      "宁波",
      "舟山/嵊泗",
      "黄山/宏村西递",
      "合肥/三河",
    ],
  },
  {
    name: "华中/闽粤港澳",
    count: 19,
    color: "#2379c3",
    cities: [
      "武汉",
      "长沙",
      "南昌",
      "赣州",
      "福州",
      "厦门",
      "泉州",
      "潮汕",
      "广州",
      "深圳/香港",
      "珠海",
      "顺德",
      "澳门",
      "海口",
      "琼海",
      "三亚",
      "陵水",
      "文昌",
      "万宁",
    ],
  },
  {
    name: "桂黔鄂渝/三峡",
    count: 12,
    color: "#9061bd",
    cities: [
      "恩施",
      "宜昌/三峡大坝",
      "巫山/奉节",
      "重庆",
      "贵阳/青岩",
      "黄果树",
      "西江千户苗寨",
      "南宁",
      "柳州",
      "桂林",
      "阳朔",
      "北海",
    ],
  },
  {
    name: "西南/滇西",
    count: 9,
    color: "#51873c",
    cities: [
      "成都",
      "乐山",
      "昆明",
      "大理",
      "丽江",
      "腾冲",
      "瑞丽",
      "芒市",
      "西双版纳",
    ],
  },
  {
    name: "西北/青藏/新疆",
    count: 13,
    color: "#db5548",
    cities: [
      "兰州",
      "银川",
      "西宁",
      "祁连",
      "青海湖",
      "茶卡盐湖",
      "敦煌",
      "北疆/阿勒泰",
      "喀什",
      "阿克苏",
      "海西/柴达木",
      "帕米尔/塔县",
      "拉萨",
    ],
  },
  {
    name: "东北/草原火山",
    count: 11,
    color: "#be4e89",
    cities: [
      "哈尔滨",
      "鸡西",
      "沈阳",
      "大连",
      "丹东",
      "鞍山",
      "辽阳",
      "长春",
      "长白山/延边",
      "阿尔山",
      "呼伦贝尔",
    ],
  },
]

const cityCoordinates: Record<string, [number, number]> = {
  北京: [116.4074, 39.9042],
  天津: [117.2000, 39.0842],
  "石家庄/正定": [114.5149, 38.0428],
  太原: [112.5489, 37.8706],
  大同: [113.3001, 40.0768],
  壶口瀑布: [110.45, 36.15],
  山东: [117.0204, 36.6685],
  "洛阳/龙门": [112.4540, 34.6197],
  开封: [114.3076, 34.7971],
  西安: [108.9398, 34.3416],
  潼关: [110.2460, 34.5440],
  上海: [121.4737, 31.2304],
  苏州: [120.5853, 31.2989],
  杭州: [120.1551, 30.2741],
  南京: [118.7969, 32.0603],
  "无锡/宜兴": [119.8233, 31.3406],
  常州: [119.9741, 31.8112],
  连云港: [119.2216, 34.5967],
  "扬州/镇江": [119.4210, 32.3942],
  "嘉兴/乌镇/西塘": [120.7555, 30.7461],
  "湖州/南浔/莫干山": [120.0868, 30.8944],
  绍兴: [120.5821, 29.9971],
  宁波: [121.5503, 29.8746],
  "舟山/嵊泗": [122.2072, 29.9853],
  "黄山/宏村西递": [118.3375, 29.7147],
  "合肥/三河": [117.2272, 31.8206],
  武汉: [114.3054, 30.5931],
  长沙: [112.9388, 28.2282],
  南昌: [115.8582, 28.6829],
  赣州: [114.9350, 25.8311],
  福州: [119.2965, 26.0745],
  厦门: [118.0894, 24.4798],
  泉州: [118.6757, 24.8741],
  潮汕: [116.6819, 23.3541],
  广州: [113.2644, 23.1291],
  "深圳/香港": [114.0579, 22.5431],
  珠海: [113.5767, 22.2707],
  顺德: [113.2939, 22.8052],
  澳门: [113.5439, 22.1987],
  海口: [110.1983, 20.0444],
  琼海: [110.4745, 19.2584],
  三亚: [109.5119, 18.2528],
  陵水: [110.0372, 18.5059],
  文昌: [110.7977, 19.5433],
  万宁: [110.3887, 18.7962],
  恩施: [109.4868, 30.2722],
  "宜昌/三峡大坝": [111.2865, 30.6919],
  "巫山/奉节": [109.8792, 31.0748],
  重庆: [106.5516, 29.5630],
  "贵阳/青岩": [106.6302, 26.6477],
  黄果树: [105.6694, 25.9894],
  西江千户苗寨: [108.1745, 26.4938],
  南宁: [108.3669, 22.8170],
  柳州: [109.4281, 24.3264],
  桂林: [110.2902, 25.2736],
  阳朔: [110.4963, 24.7785],
  北海: [109.1201, 21.4811],
  成都: [104.0665, 30.5723],
  乐山: [103.7654, 29.5521],
  昆明: [102.8329, 24.8801],
  大理: [100.2676, 25.6065],
  丽江: [100.2330, 26.8721],
  腾冲: [98.4976, 25.0205],
  瑞丽: [97.8555, 24.0176],
  芒市: [98.5886, 24.4337],
  西双版纳: [100.7979, 22.0017],
  兰州: [103.8343, 36.0611],
  银川: [106.2309, 38.4872],
  西宁: [101.7782, 36.6171],
  祁连: [100.2532, 38.1771],
  青海湖: [100.2390, 36.8960],
  茶卡盐湖: [99.0780, 36.7890],
  敦煌: [94.6619, 40.1421],
  "北疆/阿勒泰": [88.1396, 47.8484],
  喀什: [75.9898, 39.4704],
  阿克苏: [80.2606, 41.1688],
  "海西/柴达木": [95.3573, 37.8536],
  "帕米尔/塔县": [75.2287, 37.7721],
  拉萨: [91.1172, 29.6469],
  哈尔滨: [126.6424, 45.7567],
  鸡西: [130.9693, 45.2950],
  沈阳: [123.4315, 41.8057],
  大连: [121.6147, 38.9140],
  丹东: [124.3547, 40.0005],
  鞍山: [122.9946, 41.1086],
  辽阳: [123.2369, 41.2672],
  长春: [125.3235, 43.8171],
  "长白山/延边": [128.1990, 42.1500],
  阿尔山: [119.9436, 47.1770],
  呼伦贝尔: [119.7658, 49.2116],
}

export const footprintPoints: FootprintPoint[] = regions.flatMap((region) =>
  region.cities.map((city) => {
    const coordinates = cityCoordinates[city]

    if (!coordinates) {
      throw new Error(`Missing footprint coordinate for ${city}`)
    }

    return {
      name: city,
      region: region.name,
      color: region.color,
      coordinates,
      value: [coordinates[0], coordinates[1], 1],
    }
  }),
)

export const domesticRouteSummaries: RouteSummary[] = [
  { title: "① 大横断雪山走廊", detail: "15-20天 · 成都进 · 大理出" },
  { title: "② 南疆大环", detail: "12-15天 · 乌鲁木齐进 · 喀什出" },
  { title: "③ 大西北佛窟草原", detail: "10-14天 · 西宁进 · 银川出" },
  { title: "④ 大西藏", detail: "18-22天 · 拉萨进出" },
  { title: "⑤ 华中武陵纵线", detail: "8-12天 · 十堰进 · 桂林出" },
  { title: "⑥ 云贵桂南弧", detail: "8-12天 · 南宁进 · 昆明出" },
  { title: "⑦ 华东古村山水弧", detail: "6-9天 · 黄山进 · 温州出" },
  { title: "⑧ 东北两极", detail: "8-12天 · 哈尔滨进出" },
]

export const domesticCandidates: DomesticCandidate[] = [
  {
    duration: "4-5天",
    difficulty: 2,
    freshness: 5,
    tag: "陕北榆林",
    routeId: "yulin-heritage",
    title: "陕北榆林 · 波浪谷+统万城+石峁",
    places: "靖边波浪谷 · 统万城遗址 · 镇北台 · 石峁遗址",
  },
  {
    duration: "7-8天",
    difficulty: 3,
    freshness: 5,
    tag: "独库南疆",
    title: "独库 · 南疆环线",
    places: "库车神秘大峡谷 · 温宿丹霞 · 巴音布鲁克 · 安集海大峡谷",
  },
  {
    duration: "6-8天",
    difficulty: 3,
    freshness: 5,
    tag: "景迈翁丁",
    routeId: "jingmai-wengding",
    title: "滇西南茶寨 · 景迈山+翁丁+西盟",
    places: "景迈山古茶林 · 翁丁佤寨 · 西盟勐梭龙潭 · 孟连宣抚司",
  },
  {
    duration: "5-7天",
    difficulty: 3,
    freshness: 5,
    tag: "莲宝叶则",
    title: "阿坝 · 莲宝叶则+若尔盖",
    places: "莲宝叶则石山湖泊 · 阿坝县寺院 · 若尔盖草原 · 黄河九曲第一湾",
  },
  {
    duration: "7-8天",
    difficulty: 4,
    freshness: 5,
    tag: "川西深线",
    routeId: "western-sichuan",
    title: "甘孜 · 理塘与巴塘",
    places: "理塘古城 · 格聂开放区域 · 巴塘措普沟，留出转场时间",
  },
  {
    duration: "6-7天",
    difficulty: 4,
    freshness: 5,
    tag: "怒江",
    title: "怒江大峡谷 · 异文化",
    places: "丙中洛 · 雾里村 · 秋那桶 · 老姆登-知子罗",
  },
  {
    duration: "7-9天",
    difficulty: 4,
    freshness: 5,
    tag: "藏东南林芝",
    title: "藏东南 · 林芝墨脱山南环线",
    places: "南迦巴瓦 · 雅鲁藏布大峡谷 · 墨脱 · 羊湖+普莫雍措",
  },
  {
    duration: "4-5天",
    difficulty: 4,
    freshness: 5,
    tag: "贡嘎子梅",
    title: "贡嘎 · 子梅垭口日照金山",
    places: "子梅垭口 · 冷嘎措倒影 · 泉华滩 · 上木居观景",
  },
  {
    duration: "5-6天",
    difficulty: 4,
    freshness: 5,
    tag: "梅里雨崩",
    title: "梅里·雨崩 · 滇西北秘境",
    places: "飞来寺日照金山 · 雨崩神瀑 · 明永冰川 · 尼农大峡谷",
  },
  {
    duration: "6-8天",
    difficulty: 4,
    freshness: 5,
    tag: "库拉岗日",
    title: "山南 · 库拉岗日+白马林措",
    places: "库拉岗日雪山 · 白马林措 · 介久措 · 洛扎沟",
  },
  {
    duration: "6-8天",
    difficulty: 4,
    freshness: 5,
    tag: "玉树昂赛",
    title: "玉树 · 昂赛大峡谷+囊谦",
    places: "昂赛大峡谷 · 澜沧江源 · 囊谦寺院 · 三江源国家公园",
  },
  {
    duration: "13-15天",
    difficulty: 5,
    freshness: 5,
    tag: "阿里",
    title: "西藏阿里 · 大北线",
    places: "古格王朝 · 札达土林 · 冈仁波齐转山 · 玛旁雍措 · 班公湖",
  },
  {
    duration: "9-10天",
    difficulty: 5,
    freshness: 5,
    tag: "沙漠戈壁",
    title: "西部沙漠戈壁 · 分段观景",
    places: "巴丹吉林沙漠与大海道雅丹分开规划，仅考虑开放游览区域",
  },
  {
    duration: "4-5天",
    difficulty: 1,
    freshness: 4,
    tag: "山西古建",
    routeId: "shanxi-architecture",
    title: "山西古建 · 黑神话线",
    places: "以佛光寺和南禅寺为主，永乐宫壁画、隰县小西天另列晋南备选",
  },
]

export type DeltaActivity = TravelCard & {
  slot: "晚间" | "半日" | "一日以上"
  indoor: boolean
  reference: { label: string; href: string }
}

export const deltaActivities: DeltaActivity[] = [
  {
    meta: "上海进阶夜间 · 工作日傍晚 1.5-2.5h",
    tag: "工业遗存 / 滨江 / 低预算",
    title: "杨浦滨江工业遗存夜走",
    slot: "晚间", indoor: false,
    description: "从毛麻仓库外看旧厂房，再沿开放步道散步。只走一段滨江，天黑前确认出口和回程站。",
    reference: { label: "杨浦区政府 · 毛麻仓库", href: "https://www.shyp.gov.cn/shypq/myyp/20250307/475622.html" },
  },
  {
    meta: "上海进阶夜间 · 工作日晚场或周末下午",
    tag: "当代戏剧 / 开放日 / 演后谈",
    title: "YOUNG 剧场开放日/当代戏剧支线",
    slot: "晚间", indoor: true,
    description: "先看当周节目单，再选小剧场或演后谈。把晚饭放在剧场附近，开放日须另查公告。",
    reference: { label: "上海市政府 · 剧场往期活动", href: "https://www.shanghai.gov.cn/nw4411/20260113/0f34e2a6f4fb49dda4f73270732b847a.html" },
  },
  {
    meta: "上海进阶夜间 · 工作日晚场 90-150min",
    tag: "当代舞 / 实验剧场 / 演后谈",
    title: "上海国际舞蹈中心实验剧场",
    slot: "晚间", indoor: true,
    description: "优先选实验剧场的一场当代舞，核对演出时长和散场交通。演后谈以当场安排为准。",
    reference: { label: "上海市政府 · 舞蹈中心", href: "https://www.shanghai.gov.cn/nw17239/20251216/e4a474ad6493415bba2e4fdf656e93b5.html" },
  },
  {
    meta: "上海进阶夜间 · 19:00 后或雨后傍晚",
    tag: "建筑细读 / 文学故居 / 小剧场",
    title: "衡复建筑二刷：不挤武康大楼",
    slot: "晚间", indoor: false,
    description: "先看武康路巴金故居外观，沿小马路到安福路。想入馆就改在白天，并核实开放时段。",
    reference: { label: "上海市政府 · 巴金故居", href: "https://www.shanghai.gov.cn/nw4411/20251015/ad7440eec94e43baa4fc849759dffb68.html?siteId=1" },
  },
  {
    meta: "苏州深挖 · 周末下午或夜场",
    tag: "昆曲 / 评弹 / 背街",
    title: "中张家巷：昆曲/评弹不是游客表演",
    slot: "半日", indoor: true,
    description: "从平江路拐入中张家巷，先看昆曲或评弹展陈，再按演出排期选一场书场。不要预设一定有演出。",
    reference: { label: "苏州市侨联 · 戏曲博物馆", href: "https://szql.suzhou.gov.cn/szsql/jsshqwhjljd/202301/4c49c87c776c4de799e9d1bdb24dcbd0.shtml" },
  },
  {
    meta: "苏州深挖 · 工作日晚饭前后或周末半日",
    tag: "古塔 / 背街 / 小吃",
    title: "双塔-定慧寺巷-凤凰街的古城南线",
    slot: "半日", indoor: false,
    description: "从双塔遗址走到定慧寺巷，在凤凰街吃饭。只有两小时就停在这里，不再赶往十全街。",
    reference: { label: "苏州地方志 · 定慧寺巷", href: "https://dfzb.suzhou.gov.cn/dfzb/szdq/202012/69ab70b5cd3b49adb61973b4329d63ed.shtml" },
  },
  {
    meta: "苏州深挖 · 周末半日",
    tag: "唐寅 / 年画 / 手工艺",
    title: "桃花坞唐寅故居文化区 + 年画线",
    slot: "半日", indoor: false,
    description: "以唐寅故居遗址为起点，沿桃花坞找年画与版刻。手作课程需查活动日期，未预约可改逛街巷。",
    reference: { label: "苏州园林局 · 唐寅故居遗址", href: "https://ylj.suzhou.gov.cn/szsylj/ylml/201902/66a60116dfdb420fbbd3e912e6946c90.shtml" },
  },
  {
    meta: "苏州深挖 · 周末上午半日",
    tag: "考古 / 史前文明 / 雨天备选",
    title: "草鞋山考古遗址：史前江南而非园林江南",
    slot: "半日", indoor: true,
    description: "从展陈了解太湖流域的稻作史，再看开放的遗址区。雨天优先室内部分，先确认场馆开放情况。",
    reference: { label: "苏州市水务局 · 草鞋山", href: "https://water.suzhou.gov.cn/slj/szgyyq/202512/8d9d8dc47c0f439a86399a57ec675687.shtml" },
  },
  {
    meta: "长三角周末进阶 · 晴天一日，春秋最佳",
    tag: "骑行 / 海岛 / 日出日落",
    title: "横沙岛骑行：上海边缘感",
    slot: "一日以上", indoor: false,
    description: "先查轮渡和返程末班，再决定骑行距离。沿岛内开放道路选一段田野或堤岸，到折返点就原路返回。",
    reference: { label: "上海市政府 · 横沙岛", href: "https://www.shanghai.gov.cn/lygsh/20230320/f58a3f5baf7e4c189b6da8265e6838c0.html" },
  },
  {
    meta: "长三角周末进阶 · 一日或轻两日",
    tag: "古镇 / 江海口 / 低密度",
    title: "太仓沙溪 + 浏河：不挤周庄乌镇",
    slot: "一日以上", indoor: false,
    description: "上午沿沙溪古镇的老街和河岸散步，下午视交通再去浏河。公共交通不顺时只留沙溪一站。",
    reference: { label: "太仓市政府 · 沙溪古镇", href: "https://www.taicang.gov.cn/taicang/yztc/202002/d3ac52be71b64ceb83bc9cd0d31774fa.shtml" },
  },
  {
    meta: "长三角周末进阶 · 一日",
    tag: "古镇 / 湖区 / 轻骑行",
    title: "昆山千灯/锦溪/淀山湖慢线",
    slot: "一日以上", indoor: false,
    description: "千灯或锦溪二选一，午后再到淀山湖边散步。留出镇与湖之间的接驳时间，天晚就少走一段。",
    reference: { label: "昆山市政府 · 淀山湖镇", href: "https://www.ks.gov.cn/kss/dshz/common_tt.shtml" },
  },
  {
    meta: "长三角周末进阶 · 一日",
    tag: "低山 / 城市山水 / 人文",
    title: "常熟虞山：城墙、书院和山前生活",
    slot: "一日以上", indoor: false,
    description: "从虞山城墙看山城交界，再沿山前街巷慢走。下午选书院或兴福一处，按开放时间调整。",
    reference: { label: "常熟市政府 · 虞山城墙", href: "https://www.changshu.gov.cn/zgcs/clcs/202310/9aaf53bddac44a3dab9953e93405070d.shtml" },
  },
]

export const neighborRouteSummaries: RouteSummary[] = [
  { title: "① 日本深线与韩国山海古都", detail: "8-18天 · 东北亚" },
  { title: "② 蒙古草原戈壁与贝加尔北线", detail: "10-18天 · 草原北亚" },
  { title: "③ 中亚天山丝路大环", detail: "14-24天 · 中亚" },
  { title: "④ 帕米尔与喀喇昆仑观察线", detail: "12-22天 · 高摩擦观察" },
  { title: "⑤ 尼泊尔-不丹喜马拉雅线", detail: "9-20天 · 喜马拉雅" },
  { title: "⑥ 中南半岛北部山河线", detail: "10-20天 · 中南半岛" },
  { title: "⑦ 暹罗-高棉古文明线", detail: "9-16天 · 中南半岛" },
  { title: "⑧ 海岛雨林火山大线", detail: "12-28天 · 海岛雨林" },
]

export const neighborCountries: TravelCard[] = [
  {
    meta: "乌兹别克斯坦 · 8-12天 · P1",
    tag: "中亚",
    routeId: "uzbekistan-silk-road",
    title: "撒马尔罕 · 布哈拉 · 希瓦",
    description: "丝路古城密度极高，交通组织比帕米尔轻，很适合作为中亚第一站。",
  },
  {
    meta: "老挝 · 6-9天 · P1",
    tag: "中南半岛",
    title: "琅勃拉邦 · 南乌江 · 万荣",
    description: "慢节奏、山河、寺庙和河谷，比只去琅勃拉邦更完整。",
  },
  {
    meta: "韩国 · 4-6天 · P1",
    tag: "东北亚",
    routeId: "jeju-olle",
    title: "济州火山岛 · Olle 步道",
    description: "短假能拿到火山地貌、海岸徒步和韩国饮食，执行门槛低。",
  },
  {
    meta: "泰国 · 5-8天 · P1",
    tag: "中南半岛",
    title: "清迈 · 拜县 · 夜丰颂环线",
    description: "短假友好，山路、寺庙、咖啡、温泉和边境风景都容易组合。",
  },
  {
    meta: "越南 · 7-10天 · P1",
    tag: "中南半岛",
    title: "河江环线 · 高平 · 邦约瀑布",
    description: "德天跨国瀑布的对岸版本，再叠加越北喀斯特、盘山公路和少数民族村镇。",
  },
  {
    meta: "哈萨克斯坦 · 6-9天 · P1",
    tag: "中亚",
    title: "阿拉木图 · 科尔赛湖 · 恰伦峡谷",
    description: "从中国西北自然线平滑延伸到天山北麓，湖泊、峡谷、荒漠都强。",
  },
  {
    meta: "马来西亚 · 7-10天 · P1",
    tag: "海岛雨林",
    title: "沙捞越 · 古晋 · 穆鲁洞穴",
    description: "从古晋出发，分段安排雨林、洞穴和当地文化体验，先核对前往穆鲁的交通。",
  },
  {
    meta: "印度尼西亚 · 7-11天 · P1",
    tag: "海岛雨林",
    title: "弗洛勒斯 · 科莫多 · 帕达尔岛",
    description: "以火山岛、海上国家公园和珊瑚海为主，预留一天应对船期调整。",
  },
  {
    meta: "吉尔吉斯斯坦 · 8-12天 · P1",
    tag: "中亚",
    title: "伊塞克湖 · 宋库尔湖 · 塔什拉巴特",
    description: "中亚最适合自然+游牧体验的国家之一，可与哈萨克连线。",
  },
  {
    meta: "印度尼西亚 · 7-10天 · P1",
    tag: "海岛雨林",
    title: "爪哇火山 · 婆罗浮屠 · 伊真布罗莫",
    description: "以婆罗浮屠为文化主线，火山观景取决于当时的开放范围，另备城市行程。",
  },
  {
    meta: "马来西亚 · 6-9天 · P1",
    tag: "海岛雨林",
    title: "沙巴 · 神山 · 仙本那",
    description: "山地雨林和海岛珊瑚能一趟组合，执行成本低于印尼复杂海岛线。",
  },
  {
    meta: "蒙古 · 8-12天 · P1",
    tag: "草原北亚",
    title: "南戈壁 · 火焰崖 · 洪戈尔沙丘",
    description: "国内沙漠戈壁之外的开阔版本，恐龙化石、荒漠、星空和游牧营地都强。",
  },
  {
    meta: "尼泊尔 · 8-14天 · P1",
    tag: "喜马拉雅",
    title: "安娜普尔纳 · 博卡拉 · 徒步线",
    description: "喜马拉雅徒步最成熟入口，强度可从轻徒步到高海拔长线分级。",
  },
  {
    meta: "柬埔寨 · 5-8天 · P2",
    tag: "中南半岛",
    title: "吴哥外圈 · Koh Ker · 柏威夏",
    description: "吴哥不只小圈大圈，外圈遗址能显著提高旅行质量。",
  },
]

export const globalTypes: GlobalType[] = [
  {
    title: "自然地貌 / 公路荒野",
    accent: "#ff8d72",
    description:
      "冰川、峡谷、沙漠、火山、高原、峡湾、高纬荒野和长距离自然公路；城市、古城、海岛度假和动物 safari 不作为核心。",
    items: [
      { title: "冰原大道 + 加拿大落基山公园群", detail: "加拿大 Alberta/BC · 7-10天" },
      { title: "Colorado Plateau 峡谷公路环线", detail: "美国 Arizona/Utah · 8-12天" },
      { title: "Dalton Highway + Brooks Range 北极苔原", detail: "美国 Alaska · 5-8天" },
      { title: "冰岛 Ring Road + Vatnajokull/高地支线", detail: "冰岛 · 8-14天" },
    ],
  },
  {
    title: "雪山徒步 / 高海拔步道",
    accent: "#4fd1c5",
    description:
      "3 天以上，以雪山、冰川、高山垭口、高纬荒野和多日徒步为核心；不含技术攀登和普通低海拔观光步道。",
    items: [
      { title: "Everest Base Camp", detail: "尼泊尔 Khumbu · 12-14天" },
      { title: "Annapurna Circuit", detail: "尼泊尔 Annapurna · 12-18天" },
      { title: "Manaslu Circuit", detail: "尼泊尔 Gorkha · 14-18天" },
      { title: "Kanchenjunga Base Camp", detail: "尼泊尔东部 · 18-24天" },
    ],
  },
  {
    title: "文化遗产 / 古文明",
    accent: "#e8b465",
    description:
      "古文明遗址、考古城市、宗教建筑群和历史老城；不混入自然公路、潜水、safari 或现代城市购物。",
    items: [
      { title: "吉萨-塞加拉-达赫舒尔金字塔群", detail: "埃及/开罗圈 · 3天" },
      { title: "卢克索 / 古底比斯", detail: "埃及/卢克索 · 3-4天" },
      { title: "佩特拉", detail: "约旦/瓦迪穆萨 · 2-3天" },
      { title: "耶路撒冷老城", detail: "以色列/巴勒斯坦地区 · 2-4天" },
    ],
  },
  {
    title: "野生动物 / 生态观察",
    accent: "#7bd88f",
    description:
      "国家公园、保护区、湿地、雨林、safari、观鸟和野生动物观察；排除动物表演、触摸、骑乘和用饵项目。",
    items: [
      { title: "Serengeti + Ngorongoro", detail: "坦桑尼亚 · 6-9天" },
      { title: "Maasai Mara", detail: "肯尼亚 · 4-6天" },
      { title: "Okavango Delta / Moremi", detail: "博茨瓦纳 · 5-8天" },
      { title: "Kruger / Greater Kruger", detail: "南非 · 4-7天" },
    ],
  },
  {
    title: "海岛潜水 / 雨林海岸",
    accent: "#72b7ff",
    description:
      "海岛、珊瑚礁、潜水、浮潜、海洋保护区、红树林和雨林海岸；海洋生物作为潜水生态体验，不按 safari 逻辑归类。",
    items: [
      { title: "Galapagos Islands", detail: "厄瓜多尔 · 8-12天" },
      { title: "Great Barrier Reef + Daintree", detail: "澳大利亚 Queensland · 7-10天" },
      { title: "Raja Ampat", detail: "印尼西南巴布亚 · 8-12天" },
      { title: "Komodo National Park", detail: "印尼弗洛勒斯周边 · 5-8天" },
    ],
  },
  {
    title: "现代城市 / 建筑艺术",
    accent: "#b58bff",
    description:
      "现代/当代城市文化、建筑、设计、艺术馆、音乐现场和餐饮；历史古城和宗教遗产另归文化遗产。",
    items: [
      { title: "东京", detail: "日本/关东 · 5-7天" },
      { title: "首尔", detail: "韩国 · 4-6天" },
      { title: "新加坡", detail: "新加坡 · 3-5天" },
      { title: "香港", detail: "中国香港 · 3-5天" },
    ],
  },
]
