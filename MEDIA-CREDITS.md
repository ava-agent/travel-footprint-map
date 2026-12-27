# 地图与影像

## 地理来源

- 中国省级边界与城市中心：[DataV.GeoAtlas](https://datav.aliyun.com/portal/school/atlas/atlas_publish)，高德开放平台 2021 年 5 月版，仅供学习交流。显示位置为建议路线或城市的代表点，不用于实时导航、地界确认和推断个人轨迹。
- 中国足迹和路线地形：[Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，源数据包含 NOAA ETOPO1、USGS GMTED2010 与 SRTM，按范围拼接并生成地形晕渲。[地形数据署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。
- 省域纪念图、全球与周边地形、城市代表点：[Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)，裁切或降采样。[GeoNames](https://www.geonames.org/) 城市点位经选取、翻译、取整，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。详见 [80 条位置索引](https://github.com/ava-agent/travel-footprint-map/blob/fieldbook-20261228/MAP-INDEX.md)。
- 长三角地表覆盖：© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium。原始数据为 Zanaga 等，[ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221)，[数据说明](https://esa-worldcover.org/en/data-access) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。按原始概览重配色、降采样、转码；仅供区域示意，不是实时卫星图。

## 实景照片

来自 Wikimedia Commons。随包图像缩小并转为 WebP，显示时可能裁切，每张图片沿用表内许可。地图与路线页、实录中出现的照片适用同一署名。成品包目录为 `dist/places`，源码目录为 `public/places`。

| 本地文件 | 原始作品 | 署名 | 许可 |
| --- | --- | --- | --- |
| north.webp | [金山岭长城](https://commons.wikimedia.org/wiki/File:1_Great_Wall_of_China.jpg) | kevinpoh | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| delta.webp | [乌镇水巷](https://commons.wikimedia.org/wiki/File:20090913_Wuzhen_5129.jpg) | Jakub Hałun | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| south.webp | [三亚海岸](https://commons.wikimedia.org/wiki/File:Beaches_in_Sanya,_Hainan,_China12.jpg) | Huangdan2060 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| karst.webp | [阳朔峰林](https://commons.wikimedia.org/wiki/File:1_pano_cuiping_yangshuo_2016.jpg) | Chensiyuan | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| dali.webp | [大理洱海](https://commons.wikimedia.org/wiki/File:202605_Views_of_Erhai_from_the_Ecological_Corridor_05.jpg) | Jonashtand | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| gobi.webp | [敦煌月牙泉](https://commons.wikimedia.org/wiki/File:China-Crescent-Lake.jpg) | Alex Kwok | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| northeast.webp | [长白山天池](https://commons.wikimedia.org/wiki/File:Baitou_Mountain_Tianchi.jpg) | Bdpmax | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| shanxi-architecture.webp | [佛光寺东大殿](https://commons.wikimedia.org/wiki/File:DSF9140-3_(44229116381).jpg) | marroyo12 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| jingmai-wengding.webp | [景迈山芒景村](https://commons.wikimedia.org/wiki/File:%E6%99%AF%E9%82%81%E5%8F%A4%E8%8C%B6%E5%9C%92%E8%8A%92%E6%99%AF%E6%9D%91%E5%B1%B1%E5%8D%80%E6%97%A5%E8%90%BD.jpg) | Tcchang0825 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| western-sichuan.webp | [理塘草原](https://commons.wikimedia.org/wiki/File:Landscapes_of_near_Litang2.jpg) | Antoine Taveneaux | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| uzbekistan-silk-road.webp | [撒马尔罕雷吉斯坦广场](https://commons.wikimedia.org/wiki/File:Samarcanda,_Regist%C3%A1n_(cropped).jpg) | LBM1948 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| yulin-heritage.webp | [靖边龙洲丹霞](https://commons.wikimedia.org/wiki/File:%E5%A3%AE%E7%BE%8E%E6%A6%86%E6%9E%97%E4%B9%8B-%E9%BE%99%E5%B7%9E%EF%BC%8812%EF%BC%89_-_panoramio.jpg) | 鲍向阳 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| jeju-olle.webp | [济州岛城山日出峰](https://commons.wikimedia.org/wiki/File:Jeju_-_Seongsan_Ilchulbong_2.JPG) | J. Patrick Fischer | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |

## 其他影像

六幅路线意境插画为生成图，不是测绘资料或目的地现场实拍。20 秒短片是本产品使用示例数据的静音交互录制，附简体中文字幕。早期项目宣传图和旧版视频随项目保留，不用作本次实测证据。软件依赖许可见 [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt)。
