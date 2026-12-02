/* 千亿分之一 —— 游戏逻辑 */
(function () {
  'use strict';

  const TOTAL = 100000000000;
  const TIERS = ['N', 'R', 'SR', 'SSR', 'UR'];
  const TIER_NAME = { N: '常见', R: '稀有', SR: '超稀有', SSR: '极稀有', UR: '至臻' };
  const TIER_WEIGHT = { N: 86, R: 11, SR: 2.4, SSR: 0.55, UR: 0.05 };

  /* ---------------- 工具 ---------------- */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = n => String(n).padStart(12, '0');
  const num = n => Math.round(n).toLocaleString('en-US');
  const comma = s => String(s).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
  function weighted(r, arr) {
    let sum = 0;
    for (const it of arr) sum += it[1];
    let u = r() * sum;
    for (const it of arr) { u -= it[1]; if (u < 0) return it[0]; }
    return arr[arr.length - 1][0];
  }
  function makeRng(id, salt) {
    let a = id % 4294967296 >>> 0;
    let b = Math.floor(id / 4294967296) >>> 0;
    let s = (a ^ Math.imul(b + 1, 0x9E3779B1) ^ Math.imul(salt, 0x85EBCA6B)) >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(r, arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function normCdf(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.3989423 * Math.exp(-z * z / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }
  const yearLabel = y => y < 0 ? '公元前' + (1 - y) + '年' : y + '年';
  const serial = id => comma(pad(id));

  /* ---------------- 数据 ---------------- */
  const CULTURES = {
    china: {
      label: '中国', region: '东亚', ground: 'grass',
      places: ['黄河下游', '渭水河谷', '长江三角洲', '汾河谷地', '淮北平原', '川西坝子', '岭南丘陵', '闽南山地', '洞庭湖畔', '太行山麓', '燕山南麓', '汉水之滨'],
      states: [[-2070, -1600, '夏'], [-1600, -1046, '商'], [-1046, -256, '周'], [-221, -206, '秦'], [-206, 220, '汉'], [220, 280, '三国'], [280, 420, '晋'], [420, 589, '南北朝'], [581, 618, '隋'], [618, 907, '唐'], [907, 960, '五代'], [960, 1279, '宋'], [1271, 1368, '元'], [1368, 1644, '明'], [1644, 1912, '清'], [1912, 1949, '民国'], [1949, 2026, '共和国']],
      biomes: ['farm', 'farm', 'river', 'mountain', 'farm', 'town'],
      surnames: '王/李/张/刘/陈/杨/赵/黄/周/吴/徐/孙/胡/朱/高/林/何/郭/马/罗/梁/宋/郑/谢/韩/唐/冯/于/董/萧/程/曹/袁/邓/许/傅/沈/曾/彭/吕/苏/卢/蒋/蔡/贾/丁/魏/薛/叶/阎/余/潘/杜/戴/夏/钟/汪/田/任/姜/范/方/石/姚/谭/廖/邹/熊/金/陆/郝/孔/白/崔/康/毛/邱/秦/江/史/顾/侯/邵/孟/龙/万/段/雷/钱/汤/尹/黎/易/常/武/乔/贺/赖/龚/文'.split('/'),
      male: {
        ancient: '稷/信/广/安/平/固/成/武/文/山/石/季/旦/光/宗/寿/康/宁/启/益/敖/申'.split('/'),
        mid: '元/甫/之/卿/远/明/清/和/敬/德/修/言/简/素/怀/朗/深/逸/谦/衡/瑜/瑾'.split('/'),
        late: '福/贵/春/发/旺/有/财/顺/安/庆/德/瑞/祥/禄/喜/来/宝/全/增/盛/泰/和'.split('/'),
        modern: '伟/强/军/磊/涛/峰/杰/鹏/宇/浩/晨/博/文/轩/昊/然/嘉/明/子涵/浩然/一鸣/思远'.split('/')
      },
      female: {
        ancient: '姬/姜/姝/芷/若/菁/荑/静/媛/娥/英/华/妫/嬴/娈/媚/婉/琬'.split('/'),
        mid: '娘/娥/婉/柔/淑/贞/静/娴/秀/兰/惠/芳/珍/珠/玉/环/翠/黛/琴/书'.split('/'),
        late: '秀/英/兰/芳/桂/香/玉/珍/凤/霞/云/梅/春/桃/莲/珠/琴/娥/巧/娣'.split('/'),
        modern: '敏/静/丽/娜/婷/雪/琳/颖/倩/悦/欣/怡/涵/萱/妍/琪/瑶/佳/蕾/薇/子涵/雨桐/若溪'.split('/')
      },
      jobs: ['农夫', '农妇', '织工', '陶工', '木匠', '石匠', '货郎', '船工', '塾师', '郎中', '账房', '差役', '士兵', '僧侣', '厨子', '绣娘', '说书人', '镖师', '更夫', '稳婆']
    },
    japan: {
      label: '日本', region: '东亚', ground: 'grass',
      places: ['京都盆地', '关东平原', '近江湖畔', '出云山地', '濑户内海', '奥州平原', '纪伊山地', '越后平原'],
      states: [[-300, 250, '弥生'], [250, 538, '古坟'], [538, 710, '飞鸟'], [710, 794, '奈良'], [794, 1185, '平安'], [1185, 1333, '镰仓'], [1333, 1573, '室町'], [1573, 1603, '安土桃山'], [1603, 1868, '江户'], [1868, 1912, '明治'], [1912, 1926, '大正'], [1926, 1989, '昭和'], [1989, 2019, '平成'], [2019, 2026, '令和']],
      biomes: ['farm', 'mountain', 'coast', 'farm', 'town'],
      surnames: '佐藤/铃木/高桥/田中/伊藤/渡边/山本/中村/小林/加藤/吉田/山田/佐佐木/山口/松本/井上/木村/清水/山崎/森'.split('/'),
      male: '健太/大地/翔太/悠人/拓海/莲/大和/阳向/凑/悠真/直树/和也/修/浩二/诚/慎一'.split('/'),
      female: '樱/美咲/结衣/阳菜/葵/凛/咲良/千夏/美羽/优子/花子/春香/爱/真由/千代'.split('/'),
      jobs: ['农夫', '渔民', '织工', '陶工', '木匠', '船夫', '商人', '僧侣', '武士', '画师', '花匠', '厨子', '教师', '医师']
    },
    korea: {
      label: '朝鲜半岛', region: '东亚', ground: 'grass',
      places: ['汉江平原', '洛东江畔', '太白山地', '黄海沿岸', '开城盆地', '济州岛'],
      states: [[-2333, -108, '古朝鲜'], [-108, 313, '三国'], [313, 668, '三国时代'], [668, 918, '统一新罗'], [918, 1392, '高丽'], [1392, 1897, '朝鲜'], [1897, 1910, '大韩帝国'], [1910, 1945, '日据时期'], [1945, 2026, '现代']],
      biomes: ['farm', 'mountain', 'coast', 'farm'],
      surnames: '金/李/朴/崔/郑/姜/赵/尹/张/林/韩/吴/申/徐/权/黄'.split('/'),
      male: '敏俊/贤宇/志勋/秀贤/正浩/成民/东健/永洙/在贤/俊浩/相宇'.split('/'),
      female: '智恩/秀妍/美娜/恩静/孝珠/允儿/智秀/敏智/贤淑'.split('/'),
      jobs: ['农夫', '渔民', '织工', '陶工', '木匠', '商人', '僧侣', '士兵', '医师', '教师', '船夫', '厨子']
    },
    southasia: {
      label: '南亚', region: '南亚', ground: 'dry',
      places: ['恒河平原', '印度河畔', '德干高原', '孟加拉三角洲', '旁遮普平原', '科罗曼德海岸', '克什米尔山谷'],
      states: [[-2600, -1900, '印度河流域'], [-1500, -600, '吠陀时代'], [-600, -321, '列国时代'], [-321, -185, '孔雀王朝'], [320, 550, '笈多王朝'], [550, 1206, '拉其普特诸国'], [1206, 1526, '德里苏丹国'], [1526, 1857, '莫卧儿帝国'], [1857, 1947, '英属印度'], [1947, 2026, '当代']],
      biomes: ['farm', 'farm', 'jungle', 'coast', 'town'],
      surnames: '辛格/库马尔/夏尔马/帕特尔/拉奥/德维/普拉萨德/奈尔/乔普拉/班纳吉'.split('/'),
      male: '阿尔琼/拉维/苏尼尔/维克拉姆/阿尼尔/拉姆/克里希纳/阿米尔/桑杰/迪内什'.split('/'),
      female: '米拉/拉克希米/萨维特里/安妮塔/普里亚/卡维塔/苏妮塔/拉迪卡'.split('/'),
      jobs: ['农夫', '织工', '陶工', '商人', '祭司', '挑夫', '船夫', '士兵', '医师', '教师', '牧人', '香料商']
    },
    islamic: {
      label: '西亚与北非', region: '西亚', ground: 'sand',
      places: ['巴格达', '大马士革', '尼罗河三角洲', '伊斯法罕', '撒马尔罕', '科尔多瓦', '麦加', '巴士拉', '布哈拉', '安纳托利亚高原'],
      states: [[-3500, -2000, '苏美尔'], [-2000, -539, '巴比伦与亚述'], [-539, -330, '波斯帝国'], [-330, 641, '希腊化与罗马'], [641, 1258, '阿拔斯王朝'], [1258, 1501, '马穆鲁克与帖木儿'], [1501, 1922, '奥斯曼帝国'], [1922, 2026, '当代']],
      biomes: ['desert', 'desert', 'town', 'coast', 'farm'],
      surnames: ['本·哈立德', '本·萨利姆', '本·优素福', '本·阿里', '本·奥马尔', '本·伊斯梅尔', '本·塔里克'],
      male: '穆罕默德/阿里/哈桑/侯赛因/易卜拉欣/优素福/奥马尔/哈立德/萨利姆/阿卜杜拉/伊斯梅尔/塔里克'.split('/'),
      female: '法蒂玛/阿伊莎/玛丽亚姆/莱拉/萨菲娅/努尔/哈迪卡/扎伊纳布'.split('/'),
      jobs: ['农夫', '牧人', '商人', '抄写员', '天文学家', '医师', '陶工', '织工', '船夫', '士兵', '香料商', '向导', '学者']
    },
    europe: {
      label: '欧洲', region: '欧洲', ground: 'grass',
      places: ['莱茵河谷', '波河平原', '普罗旺斯', '不列颠南部', '伊比利亚高原', '多瑙河畔', '斯堪的纳维亚', '巴尔干山地', '阿尔卑斯山麓'],
      states: [[-800, -146, '古典希腊'], [-146, 476, '罗马帝国'], [476, 1450, '中世纪'], [1450, 1750, '文艺复兴'], [1750, 1914, '工业时代'], [1914, 2026, '当代']],
      biomes: ['farm', 'forest', 'coast', 'town', 'mountain'],
      surnames: '米勒/施密特/罗西/杜邦/伊万诺夫/加西亚/史密斯/布朗/约翰逊/贝克/科恩/莫罗/穆勒/诺瓦克/安德森'.split('/'),
      male: '约翰/威廉/托马斯/詹姆斯/乔治/亨利/彼得/保罗/卡尔/路易/弗朗索瓦/朱塞佩/伊万/迭戈/汉斯/安德烈'.split('/'),
      female: '玛丽/安娜/伊丽莎白/凯瑟琳/玛格丽特/索菲亚/艾琳娜/克拉拉/罗莎/娜塔莎/阿黛尔/莉娜'.split('/'),
      jobs: ['佃农', '铁匠', '织工', '木匠', '石匠', '水手', '商人', '修士', '抄写员', '医师', '教师', '士兵', '矿工', '船员', '钟表匠']
    },
    africa: {
      label: '撒哈拉以南非洲', region: '非洲', ground: 'dry',
      places: ['尼日尔河湾', '东非高原', '刚果河畔', '好望角', '维多利亚湖畔', '塞内加尔海岸', '赞比西河谷'],
      states: [[-3000, -500, '铁器时代'], [-500, 1500, '诸王国时代'], [1500, 1900, '大西洋贸易时代'], [1900, 1960, '殖民地时期'], [1960, 2026, '当代']],
      biomes: ['savanna', 'savanna', 'jungle', 'coast', 'town'],
      surnames: '门萨/奥科罗/恩科西/迪亚洛/阿德巴约/姆贝基/卡马拉/奥塞'.split('/'),
      male: '科菲/夸梅/奇迪/姆巴/塔比/塞拉/奥卢/贾巴里/卡里姆'.split('/'),
      female: '阿玛/恩戈齐/法图/齐娜/娜拉/萨拉/阿伊/姆旺加'.split('/'),
      jobs: ['农夫', '牧人', '铁匠', '织工', '陶工', '猎人', '商人', '鼓手', '医师', '教师', '矿工', '船夫']
    },
    americas: {
      label: '美洲', region: '美洲', ground: 'jungle',
      places: ['尤卡坦半岛', '安第斯山谷', '亚马逊河畔', '墨西哥高原', '大平原', '太平洋沿岸', '的的喀喀湖畔'],
      states: [[-12000, -2000, '狩猎采集时代'], [-2000, 250, '奥尔梅克与查文'], [250, 900, '玛雅与特奥蒂瓦坎'], [900, 1521, '阿兹特克与印加'], [1521, 1821, '殖民时期'], [1821, 2026, '当代']],
      biomes: ['jungle', 'mountain', 'coast', 'desert', 'savanna'],
      surnames: ['羽', '石', '水', '鹰', '豹', '玉米', '雨', '山', '火', '星'],
      male: '图帕克/库西/伊查/阿塔/卡帕克/奇马尔/瓦斯卡/亚亚/科纳/帕查'.split('/'),
      female: '玛玛/奥克略/伊玛/苏玛/科拉/亚娜/奇亚/萨米'.split('/'),
      jobs: ['农夫', '猎人', '渔民', '织工', '陶工', '祭司', '石匠', '搬运工', '医师', '教师', '矿工', '牧人']
    },
    seasia: {
      label: '东南亚', region: '东南亚', ground: 'jungle',
      places: ['湄公河三角洲', '爪哇岛', '苏门答腊海岸', '伊洛瓦底江畔', '吕宋岛', '婆罗洲雨林', '湄南河平原'],
      states: [[-2000, 500, '青铜与早期王国'], [500, 1400, '室利佛逝与吴哥'], [1400, 1900, '贸易王国'], [1900, 2026, '当代']],
      biomes: ['jungle', 'coast', 'farm', 'jungle', 'town'],
      surnames: '苏托/维查/陈/黄/吴/李/阿里/山/丹'.split('/'),
      male: '阿贡/苏里/拉玛/努尔/迪/巴育/宋/坎/维拉'.split('/'),
      female: '玛雅/黛维/西蒂/兰/娜/苏/金/帕'.split('/'),
      jobs: ['农夫', '渔民', '船夫', '织工', '商人', '采胶人', '陶工', '僧侣', '教师', '厨子', '矿工']
    },
    steppe: {
      label: '欧亚草原', region: '草原', ground: 'steppe',
      places: ['斡难河畔', '阿尔泰山麓', '色楞格河谷', '准噶尔盆地', '伏尔加河下游', '杭爱山下'],
      states: [[-1000, 1206, '草原诸部'], [1206, 1368, '蒙古帝国'], [1368, 1700, '后蒙古诸汗国'], [1700, 2026, '当代']],
      biomes: ['steppe', 'steppe', 'mountain', 'desert'],
      surnames: '乞颜/乃蛮/克烈/弘吉剌/札答兰/汪古'.split('/'),
      male: '巴图/铁木/阿尔斯兰/忽兰/也速/帖木/阿古/哈拉/蒙哥/博尔'.split('/'),
      female: '孛儿/阿勒/忽兰/塔娜/其其格/萨仁/乌云'.split('/'),
      jobs: ['牧人', '猎手', '骑手', '萨满', '铁匠', '商队向导', '士兵', '牧马人']
    },
    egypt: {
      label: '埃及', region: '尼罗河', ground: 'sand',
      places: ['孟菲斯', '底比斯', '尼罗河三角洲', '阿拜多斯', '吉萨高原', '阿斯旺', '法尤姆绿洲'],
      states: [[-6000, -3100, '前王朝'], [-3100, -2686, '早王朝'], [-2686, -2181, '古王国'], [-2181, -1550, '中王国'], [-1550, -1069, '新王国'], [-1069, -332, '后期王朝'], [-332, 641, '托勒密与罗马'], [641, 1517, '阿拉伯时期'], [1517, 1805, '奥斯曼埃及'], [1805, 1952, '阿里王朝'], [1952, 2026, '当代埃及']],
      biomes: ['desert', 'desert', 'river', 'farm', 'town'],
      surnames: ['阿蒙霍特普', '拉美西斯', '塞提', '图特摩斯', '纳赫特', '帕内布', '霍伦海布', '卡穆'],
      male: '伊姆霍特普/卡穆/塞努/阿赫摩斯/门图/霍鲁/塞贝/涅斐尔/帕塔/乌纳斯'.split('/'),
      female: '奈菲尔塔利/哈特谢普苏特/梅里特/伊西丝/娜芙蒂蒂/塔维/赫努特/塞提娅'.split('/'),
      jobs: ['农夫', '船夫', '祭司', '抄写员', '石匠', '陶工', '织工', '牧人', '商人', '医师', '监工', '养蜂人']
    },
    thai: {
      label: '泰国', region: '东南亚', ground: 'jungle',
      places: ['湄南河平原', '大城', '素可泰', '清迈山谷', '普吉海岸', '呵叻高原', '吞武里'],
      states: [[500, 1200, '孟人与高棉'], [1200, 1351, '素可泰'], [1351, 1767, '大城王朝'], [1767, 1782, '吞武里'], [1782, 1932, '曼谷王朝'], [1932, 2026, '当代泰国']],
      biomes: ['farm', 'river', 'coast', 'jungle', 'town'],
      surnames: ['颂巴', '猜亚', '汶米', '纳龙', '西里', '帕他那', '瓦塔纳', '素旺'],
      male: '颂萨/巴颂/尼提/阿南/差猜/威拉/坤/披集/塔纳'.split('/'),
      female: '玛莉/素帕/娜丽/屏/茶妮/婉/帕维娜/甘拉雅'.split('/'),
      jobs: ['农夫', '渔民', '船夫', '织工', '商人', '僧侣', '厨子', '教师', '医师', '舞者', '雕刻师', '采胶人']
    }
  };

  const PRE_SYL_A = '灰/白/青/红/黑/石/风/雨/溪/羽/砂/火/鹿/鹰/狼/熊/谷/叶/花/星/霜/雾/岩/河/林/海/云/雷/雪/土'.split('/');
  const PRE_SYL_B = '羽/溪/石/谷/叶/风/火/山/川/月/日/角/爪/皮/牙/尾/鬃/蹄/巢/歌/影/痕/根/枝/果/骨/纹/步/声/光'.split('/');

  const JOBS = {
    pre: [['采集者', 3], ['猎人', 3], ['渔夫', 2], ['制陶人', 1.2], ['织工', 1.2], ['石器匠', 1], ['巫祝', 0.5], ['编篮人', 1], ['火塘看守', 0.6], ['捕鸟人', 0.8]],
    anc: [['农夫', 6], ['农妇', 5], ['牧人', 2], ['织工', 2], ['陶工', 1.4], ['木匠', 1.2], ['石匠', 1], ['渔夫', 1.5], ['船夫', 1], ['商贩', 1], ['抄写员', 0.5], ['士兵', 1], ['祭司', 0.4], ['厨子', 0.7], ['园丁', 0.6], ['医师', 0.4]],
    med: [['农夫', 5], ['农妇', 5], ['织工', 2], ['陶工', 1.2], ['木匠', 1.2], ['石匠', 1], ['货郎', 1], ['船夫', 1], ['书生', 0.8], ['账房', 0.5], ['郎中', 0.5], ['塾师', 0.5], ['士兵', 1], ['僧侣', 0.6], ['厨子', 0.8], ['绣娘', 1], ['说书人', 0.4], ['稳婆', 0.3]],
    ear: [['农夫', 5], ['农妇', 4], ['织工', 2], ['铁匠', 0.9], ['木匠', 1], ['水手', 1], ['商人', 1], ['抄写员', 0.6], ['印刷工', 0.4], ['医师', 0.5], ['教师', 0.4], ['士兵', 1], ['钟表匠', 0.2], ['厨子', 0.7], ['园丁', 0.5]],
    ind: [['工人', 4], ['矿工', 2], ['纺织工', 2], ['农民', 4], ['店员', 1.5], ['教师', 0.8], ['护士', 0.6], ['医生', 0.4], ['记者', 0.3], ['会计', 0.4], ['工程师', 0.3], ['警察', 0.4], ['厨师', 0.8], ['铁路工人', 1], ['船员', 0.7]],
    mod: [['程序员', 1.4], ['教师', 1.2], ['护士', 1.2], ['医生', 0.6], ['司机', 1.2], ['快递员', 0.8], ['销售', 1.2], ['会计', 0.8], ['律师', 0.4], ['记者', 0.3], ['厨师', 1], ['工程师', 0.7], ['农民', 1.4], ['设计师', 0.5], ['音乐人', 0.3], ['公务员', 0.5], ['摄影师', 0.3]]
  };

  const TALENTS = [
    ['耐力', '保持长时间活动、在疲劳下继续工作的天赋。', 'N'],
    ['手眼协调', '让双手精确跟随眼睛所见位置的天赋。', 'N'],
    ['方向感', '感知方位并记住路线的天赋。', 'N'],
    ['水性', '在水里保持平衡、呼吸与前进的天赋。', 'N'],
    ['园艺', '照料植物、判断土壤与光照的天赋。', 'N'],
    ['厨艺', '把食材、火候与调味组合得当的天赋。', 'N'],
    ['缝纫', '让布料与皮革精确拼合的天赋。', 'N'],
    ['木工', '量取尺寸并做出稳定木构件的天赋。', 'N'],
    ['记忆人脸', '多年后再见仍能认出对方的天赋。', 'N'],
    ['动物亲和', '让动物迅速放下戒备的天赋。', 'N'],
    ['节奏感', '感知节拍并稳定复现的天赋。', 'N'],
    ['色彩辨别', '分辨相近颜色与色温的天赋。', 'N'],
    ['味觉', '对食物中细微味道特别敏感的天赋。', 'N'],
    ['嗅觉', '在混合气味中分辨细差的天赋。', 'N'],
    ['听觉定位', '凭声音判断来源与距离的天赋。', 'N'],
    ['夜视', '在微弱光线下仍能看清的天赋。', 'N'],
    ['专注力', '长时间投入同一件事并抵御干扰的天赋。', 'R'],
    ['空间想象', '在脑中旋转物体、想象结构的天赋。', 'R'],
    ['语言习得', '迅速分辨发音、掌握词汇与语法的天赋。', 'R'],
    ['共情', '从语气与神情中察觉情绪的天赋。', 'R'],
    ['说服力', '让别人愿意相信并跟随的天赋。', 'R'],
    ['平衡感', '在窄处、斜坡与晃动中稳住身体的天赋。', 'R'],
    ['爆发力', '在极短时间内发出力量的天赋。', 'R'],
    ['机械直觉', '听声音就能判断机器哪里不对的天赋。', 'R'],
    ['草药辨识', '在野外辨认可用植物的天赋。', 'R'],
    ['绘画', '用线条、色彩与明暗组织画面的天赋。', 'R'],
    ['音准', '准确分辨并复现音高的天赋。', 'R'],
    ['讲故事', '组织叙事节奏、让听众跟上情节的天赋。', 'R'],
    ['游泳', '在开阔水域长时间前进的天赋。', 'R'],
    ['追踪', '从痕迹判断去向与时间的天赋。', 'R'],
    ['过目不忘', '看过一遍就能记住细节的天赋。', 'SR'],
    ['心算', '不借助工具完成复杂计算的天赋。', 'SR'],
    ['逻辑推演', '从前提一步步推到结论的天赋。', 'SR'],
    ['领导力', '在混乱中让别人愿意听你的天赋。', 'SR'],
    ['谈判', '在冲突中找到双方都能接受方案的天赋。', 'SR'],
    ['雕刻', '从材料中看出形体并把它解放出来的天赋。', 'SR'],
    ['医术', '从症状推断病因并下手准确的天赋。', 'SR'],
    ['作曲', '组织旋律、和声与结构的直觉。', 'SR'],
    ['舞蹈', '让身体准确表达节奏与情绪的天赋。', 'SR'],
    ['骑术', '与坐骑配合、在高速中保持控制的天赋。', 'SR'],
    ['绝对音感', '听见任何声音都能说出音高的天赋。', 'SSR'],
    ['数学直觉', '直接看见数量关系与证明路径的天赋。', 'SSR'],
    ['外交手腕', '在多方利益之间周旋而不失分寸的天赋。', 'SSR'],
    ['战场直觉', '在混乱中判断胜负手的天赋。', 'SSR'],
    ['语言天才', '半年学会一门语言的天赋。', 'SSR'],
    ['商业嗅觉', '在别人看见风险时看见需求的天赋。', 'SSR'],
    ['时代之眼', '比同代人更早看见事物走向的天赋。', 'UR'],
    ['不世之才', '在一个领域里重新定义可能性的天赋。', 'UR']
  ].map(([name, desc, tier]) => ({ name, desc, tier }));

  const ATTR_KEYS = ['体质', '智力', '幸福', '名气', '相貌', '运气'];
  const RADAR_POS = [[50, 4], [93, 28], [93, 72], [50, 96], [7, 72], [7, 28]];

  const FAMOUS_RAW = [
    ['孔子', -551, -479, 'china', '曲阜', '思想家', '创立儒家学派，其言行被弟子编为《论语》，影响东亚两千余年。', 'UR'],
    ['秦始皇', -259, -210, 'china', '咸阳', '君主', '灭六国，统一文字与度量衡，建立中国第一个中央集权帝国。', 'UR'],
    ['司马迁', -145, -86, 'china', '龙门', '史学家', '受宫刑而著《史记》，开创纪传体通史。', 'SSR'],
    ['蔡伦', 63, 121, 'china', '桂阳', '造纸匠', '改进造纸术，使纸张廉价易得，改变了知识的传播方式。', 'SSR'],
    ['张衡', 78, 139, 'china', '南阳', '天文学家', '造浑天仪与地动仪，写下《灵宪》。', 'SSR'],
    ['华佗', 145, 208, 'china', '沛国', '医师', '精于外科与麻醉，创五禽戏。', 'SSR'],
    ['李白', 701, 762, 'china', '碎叶', '诗人', '留下近千首诗，把汉语的想象力推到极致。', 'UR'],
    ['杜甫', 712, 770, 'china', '巩县', '诗人', '以诗记录安史之乱中的民间疾苦，被后世称为诗圣。', 'SSR'],
    ['武则天', 624, 705, 'china', '长安', '君主', '中国历史上唯一的女皇帝，在位期间完善科举制度。', 'SSR'],
    ['成吉思汗', 1162, 1227, 'steppe', '斡难河畔', '君主', '统一蒙古诸部，建立横跨欧亚的帝国。', 'UR'],
    ['郑和', 1371, 1433, 'china', '云南', '航海家', '率船队七下西洋，最远抵达非洲东岸。', 'SSR'],
    ['李时珍', 1518, 1593, 'china', '蕲州', '医师', '历时二十七年编成《本草纲目》。', 'SSR'],
    ['曹雪芹', 1715, 1763, 'china', '江宁', '作家', '写尽一个家族的衰败，留下未完成的《红楼梦》。', 'UR'],
    ['徐霞客', 1587, 1641, 'china', '江阴', '旅行家', '三十年行走山川，写成《徐霞客游记》。', 'SSR'],
    ['鲁迅', 1881, 1936, 'china', '绍兴', '作家', '以小说与杂文解剖国民性，成为现代中文写作的起点之一。', 'UR'],
    ['梅兰芳', 1894, 1961, 'china', '北京', '京剧演员', '把京剧旦角艺术推向新高度，并让京剧走向世界。', 'SSR'],
    ['苏格拉底', -470, -399, 'europe', '雅典', '哲学家', '以不断追问的方式迫使雅典人审视自己的生活，最终被判饮鸩。', 'UR'],
    ['柏拉图', -427, -347, 'europe', '雅典', '哲学家', '创办学园，以对话录讨论正义、知识与理想国。', 'SSR'],
    ['亚里士多德', -384, -322, 'europe', '斯塔基拉', '哲学家', '系统研究逻辑、生物、伦理与政治，影响西方学术两千年。', 'UR'],
    ['亚历山大大帝', -356, -323, 'europe', '佩拉', '统帅', '十三年间从希腊打到印度河，建立横跨三洲的帝国。', 'SSR'],
    ['尤利乌斯·凯撒', -100, -44, 'europe', '罗马', '统帅', '征服高卢，终结罗马共和国，留下历法与《高卢战记》。', 'UR'],
    ['阿基米德', -287, -212, 'europe', '叙拉古', '数学家', '发现浮力原理与杠杆原理，用数学解决力学问题。', 'SSR'],
    ['列奥纳多·达·芬奇', 1452, 1519, 'europe', '芬奇镇', '画家', '在绘画、解剖、机械与工程之间自由穿梭，留下《蒙娜丽莎》。', 'UR'],
    ['米开朗基罗', 1475, 1564, 'europe', '卡普雷塞', '雕塑家', '雕出《大卫》，为西斯廷礼拜堂绘制穹顶。', 'SSR'],
    ['莎士比亚', 1564, 1616, 'europe', '斯特拉特福', '剧作家', '写下三十余部戏剧，塑造了现代英语的情感词汇。', 'UR'],
    ['伽利略', 1564, 1642, 'europe', '比萨', '物理学家', '用望远镜观测天空，以实验挑战亚里士多德物理学。', 'SSR'],
    ['牛顿', 1643, 1727, 'europe', '伍尔索普', '物理学家', '建立经典力学与万有引力定律，写下《自然哲学的数学原理》。', 'UR'],
    ['莫扎特', 1756, 1791, 'europe', '萨尔茨堡', '作曲家', '六岁巡演，三十五岁早逝，留下六百余部作品。', 'SSR'],
    ['贝多芬', 1770, 1827, 'europe', '波恩', '作曲家', '失聪后仍写出第九交响曲，把音乐推向意志的领域。', 'SSR'],
    ['拿破仑', 1769, 1821, 'europe', '阿雅克肖', '统帅', '从炮兵军官成为法国皇帝，重绘欧洲地图。', 'SSR'],
    ['达尔文', 1809, 1882, 'europe', '什鲁斯伯里', '生物学家', '乘小猎犬号环球航行，提出自然选择学说。', 'UR'],
    ['林肯', 1809, 1865, 'americas', '肯塔基', '政治家', '领导联邦赢得内战，颁布《解放奴隶宣言》。', 'SSR'],
    ['居里夫人', 1867, 1934, 'europe', '华沙', '物理学家', '发现镭与钋，两获诺贝尔奖，开创放射性研究。', 'UR'],
    ['甘地', 1869, 1948, 'southasia', '波尔班达尔', '政治家', '以非暴力不合作运动推动印度独立。', 'SSR'],
    ['爱因斯坦', 1879, 1955, 'europe', '乌尔姆', '物理学家', '提出相对论，重新定义时间、空间与引力。', 'UR'],
    ['图灵', 1912, 1954, 'europe', '伦敦', '数学家', '提出图灵机与图灵测试，在二战中破译恩尼格玛密码。', 'SSR'],
    ['曼德拉', 1918, 2013, 'africa', '姆韦佐', '政治家', '被囚二十七年，出狱后推动南非废除种族隔离。', 'SSR'],
    ['阿姆斯特朗', 1930, 2012, 'americas', '俄亥俄', '宇航员', '第一个踏上月球的人。', 'SSR'],
    ['毕加索', 1881, 1973, 'europe', '马拉加', '画家', '以立体主义拆解形体，重写现代绘画的观看方式。', 'SSR'],
    ['梵高', 1853, 1890, 'europe', '津德尔特', '画家', '十年间画出八百余幅油画，生前几乎无人问津。', 'SSR'],
    ['紫式部', 973, 1014, 'japan', '京都', '作家', '写下《源氏物语》，被认为是世界上最早的长篇小说。', 'SSR'],
    ['世宗大王', 1397, 1450, 'korea', '汉城', '君主', '创制训民正音，让朝鲜语有了自己的文字。', 'SSR'],
    ['花拉子米', 780, 850, 'islamic', '花剌子模', '数学家', '系统整理代数方法，"算法"一词源于他的名字。', 'SSR'],
    ['伊本·西那', 980, 1037, 'islamic', '布哈拉', '医师', '写成《医典》，在欧亚被用作医学教科书数百年。', 'SSR'],
    ['阿克巴', 1542, 1605, 'southasia', '阿格拉', '君主', '统治莫卧儿帝国，推行宗教宽容与行政改革。', 'SSR'],
    ['松尾芭蕉', 1644, 1694, 'japan', '伊贺', '诗人', '把俳句推至艺术高度，写下《奥之细道》。', 'SSR'],
    ['伦勃朗', 1606, 1669, 'europe', '莱顿', '画家', '以光影刻画人的内心，留下大量自画像。', 'SSR'],
    ['玛丽·安宁', 1799, 1847, 'europe', '莱姆里吉斯', '化石采集者', '在侏罗纪海岸发现鱼龙与蛇颈龙化石，推动古生物学。', 'SSR'],
    ['特斯拉', 1856, 1943, 'europe', '斯米良', '发明家', '推动交流电系统，留下数百项专利。', 'SSR'],
    ['海伦·凯勒', 1880, 1968, 'americas', '塔斯坎比亚', '作家', '失明失聪后学会读写，成为作家与演说家。', 'SSR']
  ];

  const FAMOUS = FAMOUS_RAW.map((row, i) => ({
    id: 100000000001 + i,
    name: row[0], birth: row[1], death: row[2], culture: row[3], place: row[4],
    job: row[5], deed: row[6], tier: row[7]
  }));
  const FAMOUS_BY_ID = new Map(FAMOUS.map(f => [f.id, f]));
  const FAMOUS_FEMALE = new Set(['武则天', '紫式部', '居里夫人', '海伦·凯勒', '玛丽·安宁']);

  /* ---------------- 名字 ---------------- */
  function preName(r) { return pick(r, PRE_SYL_A) + pick(r, PRE_SYL_B); }
  function styleOf(year) { return year < -200 ? 'ancient' : year < 1000 ? 'mid' : year < 1900 ? 'late' : 'modern'; }
  function givenName(r, pool, modern) {
    if (modern && r() < 0.45) return pick(r, pool);
    const a = pick(r, pool);
    if (r() < 0.35) return a + pick(r, pool);
    return a;
  }
  function makeName(C, gender, year, r) {
    if (year < -8000) return preName(r);
    switch (C.key) {
      case 'china': {
        const st = styleOf(year);
        const pool = C[gender === 'f' ? 'female' : 'male'][st];
        return pick(r, C.surnames) + givenName(r, pool, st === 'modern');
      }
      case 'japan': return pick(r, C.surnames) + givenName(r, C[gender === 'f' ? 'female' : 'male'], year > 1900);
      case 'korea': return pick(r, C.surnames) + givenName(r, C[gender === 'f' ? 'female' : 'male'], year > 1900);
      case 'islamic': {
        const g = pick(r, C[gender === 'f' ? 'female' : 'male']);
        let fam = pick(r, C.surnames);
        if (gender === 'f') fam = fam.replace('本·', '宾特·');
        return g + '·' + fam;
      }
      case 'americas': return pick(r, C[gender === 'f' ? 'female' : 'male']) + '·' + pick(r, C.surnames);
      case 'steppe': return pick(r, C[gender === 'f' ? 'female' : 'male']) + '·' + pick(r, C.surnames);
      case 'egypt': return pick(r, C[gender === 'f' ? 'female' : 'male']) + '·' + pick(r, C.surnames);
      case 'thai': return pick(r, C[gender === 'f' ? 'female' : 'male']) + pick(r, C.surnames);
      default: {
        const g = pick(r, C[gender === 'f' ? 'female' : 'male']);
        return g + '·' + pick(r, C.surnames);
      }
    }
  }

  /* ---------------- 年份 / 地域 ---------------- */
  const ERA_BUCKETS = [[-190000, -8000, 20], [-8000, -500, 16], [-500, 500, 14], [500, 1500, 17], [1500, 1800, 12], [1800, 1950, 12], [1950, 2026, 9]];
  const CULTURE_WEIGHTS = {
    pre: [['africa', 22], ['europe', 18], ['china', 16], ['southasia', 14], ['islamic', 7], ['seasia', 7], ['americas', 8], ['steppe', 4], ['japan', 3], ['korea', 2]],
    anc: [['china', 24], ['southasia', 18], ['islamic', 16], ['europe', 12], ['africa', 9], ['seasia', 6], ['americas', 4], ['egypt', 7], ['steppe', 2], ['japan', 1], ['korea', 1]],
    med: [['china', 23], ['southasia', 19], ['europe', 18], ['islamic', 14], ['africa', 9], ['seasia', 6], ['americas', 4], ['egypt', 3], ['steppe', 2], ['japan', 1], ['korea', 1]],
    ear: [['china', 27], ['southasia', 19], ['europe', 19], ['islamic', 11], ['africa', 9], ['seasia', 5], ['thai', 3], ['americas', 3], ['egypt', 1], ['steppe', 1], ['japan', 1], ['korea', 1]],
    ind: [['china', 27], ['southasia', 19], ['europe', 19], ['islamic', 10], ['africa', 9], ['seasia', 6], ['thai', 4], ['americas', 3], ['steppe', 1], ['japan', 1], ['korea', 1]],
    mod: [['china', 24], ['southasia', 21], ['islamic', 13], ['europe', 12], ['africa', 11], ['seasia', 7], ['thai', 4], ['americas', 3], ['japan', 2], ['korea', 2], ['steppe', 1]]
  };
  const eraOf = y => y < -8000 ? 'pre' : y < 500 ? 'anc' : y < 1500 ? 'med' : y < 1800 ? 'ear' : y < 1950 ? 'ind' : 'mod';
  const ERA_LABEL = { pre: '史前', anc: '上古', med: '古典', ear: '近代', ind: '工业时代', mod: '当代' };

  function pickYear(r) {
    let u = r() * 100, acc = 0;
    for (const [a, b, w] of ERA_BUCKETS) {
      acc += w;
      if (u < acc) return Math.round(a + (b - a) * Math.pow(r(), 1.18));
    }
    return 1980;
  }
  function stateOf(C, year) {
    if (year < -8000) return year < -50000 ? '旧石器时代' : '新石器时代';
    const st = C.states || [];
    if (!st.length) return ERA_LABEL[eraOf(year)];
    if (year < st[0][0]) return year < -3000 ? '新石器时代' : '青铜时代';
    for (let i = st.length - 1; i >= 0; i--) {
      if (year >= st[i][0]) return st[i][2];
    }
    return st[0][2];
  }
  function pickBiome(C, era, r) {
    if (era === 'mod') return r() < 0.68 ? 'city' : pick(r, C.biomes);
    if (era === 'ind') return r() < 0.42 ? 'industrial' : pick(r, C.biomes);
    return pick(r, C.biomes);
  }
  const GROUND_OF = { farm: 'grass', river: 'grass', mountain: 'grass', forest: 'grass', coast: 'sand', desert: 'sand', town: 'rock', city: 'city', industrial: 'asphalt', steppe: 'steppe', savanna: 'dry', jungle: 'jungle', snow: 'snow' };

  /* ---------------- 寿命 ---------------- */
  function lifespanMonths(r, era) {
    let y;
    const u = r();
    if (era === 'pre' || era === 'anc' || era === 'med') {
      if (u < 0.13) y = r() * 5;
      else if (u < 0.26) y = 5 + r() * 10;
      else if (u < 0.38) y = 15 + r() * 12;
      else y = 28 + Math.pow(r(), 0.85) * 46;
    } else if (era === 'ear' || era === 'ind') {
      if (u < 0.09) y = r() * 5;
      else if (u < 0.18) y = 5 + r() * 10;
      else y = 22 + Math.pow(r(), 0.8) * 62;
    } else {
      if (u < 0.012) y = r() * 1;
      else if (u < 0.024) y = 1 + r() * 14;
      else y = 30 + Math.pow(r(), 0.72) * 62;
    }
    return Math.max(1, Math.round(y * 12 + r() * 11));
  }
  function lifePct(months) {
    if (!months || months <= 0) return 0;
    const z = (Math.log(months) - Math.log(660)) / 0.58;
    return clamp(normCdf(z) * 100, 0.05, 99.95);
  }

  /* ---------------- 属性 / 天赋 ---------------- */
  function tierOfId(id) {
    const r = makeRng(id, 0x7A11);
    const u = r() * 100;
    if (u < TIER_WEIGHT.N) return 'N';
    if (u < TIER_WEIGHT.N + TIER_WEIGHT.R) return 'R';
    if (u < TIER_WEIGHT.N + TIER_WEIGHT.R + TIER_WEIGHT.SR) return 'SR';
    if (u < TIER_WEIGHT.N + TIER_WEIGHT.R + TIER_WEIGHT.SR + TIER_WEIGHT.SSR) return 'SSR';
    return 'UR';
  }
  const tierRank = t => ['N', 'R', 'SR', 'SSR', 'UR'].indexOf(t);
  const rankTier = rank => rank <= 1e3 ? 'UR' : rank <= 1e5 ? 'SSR' : rank <= 1e7 ? 'SR' : rank <= 1e9 ? 'R' : 'N';

  function makeAttrs(r, tier) {
    const ranks = [];
    for (let i = 0; i < 6; i++) ranks.push(1 + Math.floor(r() * TOTAL));
    const ti = tierRank(tier);
    if (ti > 0) {
      const lo = Math.pow(10, 11 - ti * 2);
      const n = [0, 1, 1, 2, 3][ti];
      const order = shuffle(r, [0, 1, 2, 3, 4, 5]);
      for (let k = 0; k < n; k++) {
        ranks[order[k]] = Math.max(1, Math.floor(lo * Math.pow(10, -2 * r())));
      }
      for (let i = 0; i < 6; i++) if (ranks[i] < lo) ranks[i] = lo + Math.floor(r() * (TOTAL - lo));
    }
    return ranks.map((rank, i) => {
      const pct = clamp((TOTAL - rank) / TOTAL * 100, 0.01, 99.99);
      return { key: ATTR_KEYS[i], rank, pct, tier: rankTier(rank) };
    });
  }

  function rollTalents(r, tier) {
    const ti = tierRank(tier);
    const count = ti === 0 ? (r() < 0.45 ? 0 : r() < 0.8 ? 1 : 2)
      : ti === 1 ? 1 + (r() < 0.5 ? 1 : 0)
        : ti === 2 ? 2 + (r() < 0.5 ? 1 : 0)
          : ti === 3 ? 3 + (r() < 0.5 ? 1 : 0) : 4;
    const out = [];
    const used = new Set();
    for (let i = 0; i < count; i++) {
      let t;
      let guard = 0;
      do {
        const tl = weighted(r, [['N', 52], ['R', 30], ['SR', 13], ['SSR', 4.2], ['UR', 0.8]]);
        t = TALENTS.filter(x => x.tier === tl && !used.has(x.name));
        guard++;
      } while (!t.length && guard < 20);
      if (!t.length) break;
      const picked = pick(r, t);
      used.add(picked.name);
      out.push(picked);
    }
    return out;
  }

  /* ---------------- 故事 ---------------- */
  const FAMILY = {
    poor: ['家里没有自己的地，父母替人做工，一年到头剩不下什么。', '一家人挤在两间土屋里，冬天靠烧秸秆取暖。', '父母都是佃户，收成分完租子，剩下的只够吃到春天。'],
    mid: ['父亲在镇上做些小买卖，家里勉强供得起几张嘴。', '家里有几亩薄田，年景好时能吃饱，荒年就得挖野菜。', '母亲替人缝补，父亲在作坊里帮工，日子过得紧。'],
    rich: ['家里是当地的小地主，院墙很高，门口有一对石狮子。', '祖上做过官，家里还留着几箱旧书和一块匾。'],
    modern: ['父母都在城里上班，他/她在一个不大不小的公寓里长大。', '家在城郊，楼下是一条总在堵车的路。', '父母开了一间小店，他/她从小在柜台后面写作业。']
  };
  const WORK = {
    farm: '从能走路起就跟着下地，一生按节气播种、除草、收割，直到腰再也弯不下去。',
    weave: '十几岁学会纺线，此后大半生在织机前度过，眼睛很早就花了。',
    craft: '跟着师父学了三年手艺，靠一双手养活一家人。',
    trade: '挑着货担走村串乡，记得住每个村子的集市日子。',
    soldier: '二十岁那年被征入伍，此后十年辗转于边关与营地之间。',
    scholar: '读了几年书，在镇上替人写信、记账、拟契，字写得比谁都端正。',
    heal: '背着药箱走村看病，收的钱常常不够药本。',
    teach: '在村小教书，一个人带三个年级，粉笔灰落满袖口。',
    office: '在城里上班，每天挤同一班地铁，周末补觉，年假总是不够用。',
    service: '做过几份工，换过几座城市，最后在一家小店里安定下来。',
    sea: '跟着船走了半辈子，见过很多港口，却记不清哪一个是家。',
    faith: '在庙里度过大半生，替人祈福，也替人守夜。',
    cook: '在灶台前站了三十年，能凭气味判断火候。',
    herd: '赶着牲畜逐水草而居，一年要搬十几次家。',
    mine: '在矿井下工作了半辈子，肺里积着洗不掉的尘。',
    art: '靠手艺糊口，日子清苦，但从不肯改行。',
    hunt: '熟悉每一道山脊和兽径，能凭风判断猎物的方向。'
  };
  const EVENTS = [
    '有一年大旱，庄稼几乎绝收，全家靠野菜和树皮撑到秋天。',
    '战乱波及家乡，他/她带着家人往山里躲了两个月。',
    '一场疫病带走了邻村半数的人，他家侥幸躲过。',
    '第一个孩子出生那年，他/她把家里最好的一间屋子让了出来。',
    '三十岁那年，他/她第一次走出县城，看见了比河更宽的水。',
    '有人欠了他/她一笔钱，从此再没露面。',
    '他/她救过一个落水的孩子，这件事从没对家里人提起。',
    '晚年搬去和最小的孩子同住，离开了住了一辈子的地方。',
    '他/她一辈子没进过城，最远只走到三十里外的集市。',
    '一场大水冲走了房子，全家在堤上住了半个月。',
    '他/她在同一个路口等过一个人很多年，后来不再等了。',
    '中年时生过一场大病，病好后戒掉了唯一的嗜好。'
  ];
  const EVENTS_MOD = [
    '他/她换过四份工作，搬过三次家，手机里存着很多再没拨过的号码。',
    '退休那年，他/她终于去了年轻时想去的那座城市。',
    '他/她在一间公司待了十七年，最后离开时只带走一只马克杯。',
    '孩子出生后，他/她把烟戒了，也开始学着做饭。'
  ];
  const WISHES = [
    '希望明年风调雨顺，一家人不再挨饿。',
    '希望孩子能识字，不必再像自己一样靠天吃饭。',
    '希望能攒够钱，把漏雨的屋顶修好。',
    '希望有一天能去看看海。',
    '希望这场仗打完，弟弟能平安回来。',
    '希望有人记得他/她的名字。',
    '希望下一辈子，能生在一个不必逃荒的年头。',
    '希望家里人丁平安，别再走在自己前头。'
  ];
  const WISHES_MOD = [
    '希望退休以后，能在一个有院子的地方种点菜。',
    '希望孩子长大后，能选一份自己喜欢的工作。',
    '希望能再和旧朋友见一面，把没说完的话说完。'
  ];

  function jobCategory(job) {
    if (/农|耕|田|牧人|牧马/.test(job)) return 'farm';
    if (/织|绣|纺|裁/.test(job)) return 'weave';
    if (/木匠|石匠|陶工|铁匠|银匠|匠|制造/.test(job)) return 'craft';
    if (/商|贩|货郎|账房|会计|销售|香料/.test(job)) return 'trade';
    if (/兵|武士|军官|骑手|镖师/.test(job)) return 'soldier';
    if (/书|史|教师|塾师|学者|抄写|记者|程序|工程|设计|公务|律师/.test(job)) return 'scholar';
    if (/医|药|护士/.test(job)) return 'heal';
    if (/教师/.test(job)) return 'teach';
    if (/船|渔|水手|航海/.test(job)) return 'sea';
    if (/僧|祭司|修士|巫祝|萨满/.test(job)) return 'faith';
    if (/厨|屠/.test(job)) return 'cook';
    if (/矿/.test(job)) return 'mine';
    if (/画|戏|乐|舞|说书|曲/.test(job)) return 'art';
    if (/猎/.test(job)) return 'hunt';
    if (/司机|快递|售货|店员|服务员|工人|程序员|职员/.test(job)) return 'service';
    return 'craft';
  }

  function makeStory(p) {
    const r = makeRng(p.id, 0x570B1);
    const era = eraOf(p.birth);
    const cls = r() < 0.55 ? 'poor' : r() < 0.85 ? 'mid' : 'rich';
    const fam = era === 'mod' ? pick(r, FAMILY.modern) : pick(r, FAMILY[cls]);
    const lines = [];
    lines.push(fam);
    if (p.months >= 12 * 16) {
      lines.push(WORK[jobCategory(p.job)] || WORK.craft);
    }
    if (p.months >= 12 * 16) {
      const ev = era === 'mod' && r() < 0.55 ? pick(r, EVENTS_MOD) : pick(r, EVENTS);
      lines.push(ev);
    }
    const years = p.months / 12;
    if (years < 1) {
      lines.push('出生后第' + Math.max(1, Math.round(p.months)) + '个月便夭折，葬在村外的坡地上，没有留下名字。');
    } else if (years < 18) {
      const kidCause = era === 'mod' ? '一场急病' : pick(r, ['一场热病', '一场疫病', '一次意外', '饥荒']);
      lines.push('在' + Math.floor(years) + '岁那年死于' + kidCause + '，没能长大成人。');
    } else if (years > 68) {
      lines.push('活到' + Math.floor(years) + '岁，在一个平常的清晨没有再醒来。');
    } else {
      const causes = era === 'mod' ? ['一场急病', '一次意外', '久病不愈'] : ['一场热病', '连年的饥荒', '一场战乱', '一次意外', '积劳成疾'];
      lines.push('在' + Math.floor(years) + '岁那年死于' + pick(r, causes) + '。');
    }
    p.wish = era === 'mod' && r() < 0.6 ? pick(r, WISHES_MOD) : pick(r, WISHES);
    const g = p.gender === 'f' ? '她' : '他';
    return lines.map(line => line.replace(/他\/她/g, g));
  }

  /* ---------------- 生成人物 ---------------- */
  const cache = new Map();

  function buildPerson(id) {
    const fam = FAMOUS_BY_ID.get(id);
    if (fam) return buildFamous(fam);

    const rYear = makeRng(id, 11), rCul = makeRng(id, 12), rName = makeRng(id, 13),
      rLife = makeRng(id, 14), rAttr = makeRng(id, 15), rTal = makeRng(id, 16),
      rScene = makeRng(id, 17), rMisc = makeRng(id, 18);

    const tier = tierOfId(id);
    const year = pickYear(rYear);
    const era = eraOf(year);
    const cultureKey = era === 'pre' ? weighted(rCul, CULTURE_WEIGHTS.pre) : weighted(rCul, CULTURE_WEIGHTS[era]);
    const C = Object.assign({ key: cultureKey }, CULTURES[cultureKey]);
    const gender = rMisc() < 0.5 ? 'f' : 'm';
    const name = makeName(C, gender, year, rName);
    const place = pick(rCul, C.places);
    const state = stateOf(C, year);
    const months = lifespanMonths(rLife, era);
    const maxDraw = Math.max(0, Math.min(months, (2026 - year) * 12));
    const drawMonths = Math.floor(rMisc() * (maxDraw + 1));
    const tierRoll = tier;
    const attrs = makeAttrs(rAttr, tierRoll);
    let talents = era === 'pre' ? rollTalents(rTal, tier).slice(0, 2) : rollTalents(rTal, tier);
    let finalTier = tier;
    for (const t of talents) if (tierRank(t.tier) > tierRank(finalTier)) finalTier = t.tier;
    let job;
    if (era === 'mod') job = weighted(rMisc, JOBS.mod);
    else if (era === 'ind') job = weighted(rMisc, JOBS.ind);
    else if (era === 'pre') job = weighted(rMisc, JOBS.pre);
    else {
      let pool = (C.jobs || []).slice();
      if (gender === 'f') pool = pool.filter(j => !/武士|士兵|镖师|更夫|僧侣/.test(j));
      else pool = pool.filter(j => !/农妇|织女|绣娘|稳婆/.test(j));
      job = pick(rMisc, pool.length ? pool : C.jobs);
    }
    const biome = pickBiome(C, era, rScene);
    const time = weighted(rScene, [['dawn', 18], ['day', 44], ['dusk', 28], ['night', 10]]);
    const lp = lifePct(months);
    const avg = attrs.reduce((s, a) => s + a.pct, 0) / 6;
    const max = Math.max.apply(null, attrs.map(a => a.pct));
    const score = Math.round(clamp(max * 0.4 + avg * 0.25 + lp * 0.35, 1, 100));

    const p = {
      id, serial: serial(id), famous: false, name, gender,
      genderLabel: gender === 'f' ? '女' : '男',
      birth: year, death: year + Math.floor(months / 12),
      months, drawMonths, ageYears: Math.floor(drawMonths / 12),
      remainMonths: months - drawMonths,
      country: C.label, place, state, era, culture: cultureKey, year,
      job, attrs, talents, tier: finalTier, score, lifePct: lp,
      biome, time, ground: GROUND_OF[biome] || 'grass',
      stage: stageOf(drawMonths / 12)
    };
    p.story = makeStory(p);
    return p;
  }

  function buildFamous(f) {
    const r = makeRng(f.id, 21);
    const months = Math.max(12, (f.death - f.birth) * 12);
    const drawMonths = Math.floor(r() * (months + 1));
    const C = Object.assign({ key: f.culture }, CULTURES[f.culture]);
    const base = tierRank(f.tier) === 4 ? 'UR' : 'SSR';
    const attrs = makeAttrs(makeRng(f.id, 22), base);
    // 名气固定拔高，智力/体质略加成
    const attrs2 = attrs.map(a => {
      if (a.key === '名气') {
        const rank = Math.max(1, Math.floor(1 + r() * 40));
        return { key: a.key, rank, pct: clamp((TOTAL - rank) / TOTAL * 100, 99.9, 99.99), tier: 'UR' };
      }
      return a;
    });
    const talents = shuffle(makeRng(f.id, 23), TALENTS.filter(t => t.tier === 'SSR' || t.tier === 'SR')).slice(0, 2 + (base === 'UR' ? 1 : 0));
    const biome = f.birth < 1850 ? 'town' : 'city';
    const fg = FAMOUS_FEMALE.has(f.name) ? 'f' : 'm';
    const p = {
      id: f.id, serial: serial(f.id), famous: true, name: f.name, gender: fg,
      genderLabel: fg === 'f' ? '女' : '男', birth: f.birth, death: f.death, months,
      drawMonths, ageYears: Math.floor(drawMonths / 12), remainMonths: months - drawMonths,
      country: C.label, place: f.place, state: stateOf(C, f.birth), era: eraOf(f.birth), year: f.birth,
      culture: f.culture, job: f.job, attrs: attrs2, talents, tier: base,
      score: base === 'UR' ? 97 + Math.round(r() * 2) : 92 + Math.round(r() * 4),
      lifePct: lifePct(months), biome, time: weighted(r, [['dawn', 14], ['day', 48], ['dusk', 28], ['night', 10]]),
      ground: GROUND_OF[biome] || 'grass', stage: stageOf(drawMonths / 12), deed: f.deed
    };
    p.story = [f.deed, '生于' + yearLabel(f.birth) + '，卒于' + yearLabel(f.death) + '，享年' + Math.floor(months / 12) + '岁。',
      '他/她的名字留在了' + f.job + '的记载里；同代人的大多数，没有留下名字。'];
    p.wish = '希望自己做过的事，能比自己的寿命更长久一些。';
    p.story = p.story.map(line => line.replace(/他\/她/g, p.gender === 'f' ? '她' : '他'));
    return p;
  }

  function stageOf(age) {
    if (age < 1) return '婴儿';
    if (age < 3) return '幼童';
    if (age < 7) return '孩童';
    if (age < 15) return '少年';
    if (age < 25) return '青年';
    if (age < 40) return '壮年';
    if (age < 60) return '中年';
    return '老年';
  }

  /* 相遇那一刻的身份：还没长大的人，不该挂着成年人的职业 */
  function meetRole(p) {
    const y = p.drawMonths / 12, mod = p.era === 'mod';
    if (y < 1) return { label: '相遇时', text: '尚在襁褓，还没有名字' };
    if (y < 3) return { label: '相遇时', text: '幼童 · 由家人照看' };
    if (y < 7) return { label: '相遇时', text: mod ? '学龄前 · 由家人照看' : '孩童 · 跟在父母身边' };
    if (y < 12) return { label: '相遇时', text: mod ? '小学生' : '孩童 · 已经开始帮家里做活' };
    if (y < 15) return { label: '相遇时', text: mod ? '中学生' : '少年 · 跟着大人学手艺' };
    if (y < 18) return { label: '相遇时', text: mod ? '高中生' : '青年 · 已能独当一面' };
    if (y < 22 && mod) return { label: '相遇时', text: '刚入社会，还在找自己的路' };
    return { label: '身份', text: p.job };
  }

  function person(id) {
    if (!cache.has(id)) cache.set(id, buildPerson(id));
    return cache.get(id);
  }

  /* ---------------- 状态 ---------------- */
  const SAVE_KEY = 'billion_v1';
  const defaultState = () => ({
    coins: 1200, tickets: 3, ticketsAt: Date.now(), level: 1, xp: 0,
    draws: 0, collection: [], claimed: {}, firstAt: Date.now(), lastKind: 'basic', giftDay: '', packDraws: {}
  });
  let S = defaultState();

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        if (o && Array.isArray(o.collection)) S = Object.assign(defaultState(), o);
      }
    } catch (e) { /* 忽略 */ }
  }
  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 忽略 */ }
    }, 120);
  }

  function addCoins(n) { S.coins = Math.max(0, S.coins + n); }
  function entryOf(id) { return S.collection.find(c => c.id === id); }

  function addCard(p) {
    const e = entryOf(p.id);
    if (e) { e.n = (e.n || 1) + 1; e.ts = Date.now(); }
    else S.collection.unshift({ id: p.id, ts: Date.now(), fav: false, n: 1 });
    S.draws++;
    const xpMap = { N: 5, R: 18, SR: 70, SSR: 300, UR: 1200 };
    S.xp += xpMap[p.tier] || 5;
    let leveled = 0;
    while (S.xp >= xpNeed(S.level)) {
      S.xp -= xpNeed(S.level);
      S.level++;
      leveled++;
      addCoins(150 + S.level * 50);
      S.tickets = Math.min(5, S.tickets + 1);
    }
    if (e) addCoins({ N: 10, R: 40, SR: 150, SSR: 600, UR: 2000 }[p.tier] || 10);
    if (leveled) setTimeout(() => toast('升到 Lv.' + S.level + '，获得金币与一张免费券'), 700);
    save();
    return e;
  }
  const xpNeed = lv => Math.round(70 + (lv - 1) * 55);

  /* ---------------- 抽卡 ---------------- */
  // 主题包：拒绝采样，直到抽到符合条件的人。编号仍是全局唯一的，同一个人不会因包而改变。
  function byFilter(fn, tries) {
    for (let i = 0; i < tries; i++) {
      const p = person(randomId());
      if (fn(p)) return p;
    }
    return person(randomId());
  }
  const pickFamous = () => person(FAMOUS[Math.floor(Math.random() * FAMOUS.length)].id);

  const PACKS = {
    basic: {
      name: '基础包', short: '基础', theme: 'base', price: 100,
      desc: '从人海里随手捞一个，偶尔会碰到史册留名的人。',
      note: 'N 86% · R 11% · SR 2.4% · SSR 0.55% · UR 0.05%',
      draw: () => Math.random() < 0.009 ? pickFamous() : person(randomId())
    },
    egypt: {
      name: '尼罗河包', short: '埃及', theme: 'egypt', price: 400,
      desc: '只遇到尼罗河谷的人：农夫、祭司、抄写员与修金字塔的工匠。',
      note: '限定地域 · 埃及',
      draw: () => byFilter(p => p.culture === 'egypt', 500)
    },
    siam: {
      name: '暹罗包', short: '暹罗', theme: 'siam', price: 400,
      desc: '湄南河平原上的人：船夫、僧侣、舞者与稻农。',
      note: '限定地域 · 泰国',
      draw: () => byFilter(p => p.culture === 'thai', 500)
    },
    music: {
      name: '乐声包', short: '乐声', theme: 'music', price: 600,
      desc: '以技艺与声音为生的人：乐师、歌手、画师、说书人与舞者。',
      note: '限定职业 · 稀有',
      draw: () => byFilter(p => /乐|歌|琴|鼓|曲|舞|唱|画|雕刻|说书|绣/.test(p.job), 800)
    },
    ancient: {
      name: '远古包', short: '远古', theme: 'ancient', price: 800,
      desc: '一万两千年前的人：狩猎、采集、在洞穴里留下手印。',
      note: '限定年代 · 旧石器',
      draw: () => byFilter(p => p.birth < -8000, 80)
    },
    dynasty: {
      name: '王朝包', short: '王朝', theme: 'dynasty', price: 3000,
      desc: '必定遇到一位被史册记住的人，时代与身份随机。',
      note: '必得历史人物 · 可能重复',
      draw: pickFamous
    }
  };
  const PACK_ORDER = ['basic', 'egypt', 'siam', 'music', 'ancient', 'dynasty'];

  function randomId() {
    const buf = new Uint32Array(2);
    crypto.getRandomValues(buf);
    const v = (buf[0] & 0x1fffff) * 4294967296 + buf[1];
    return 1 + (v % TOTAL);
  }

  function draw(kind) {
    const pk = PACKS[kind] || PACKS.basic;
    return pk.draw();
  }

  function payFor(kind) {
    if (kind === 'basic') {
      if (S.tickets > 0) { S.tickets--; if (S.tickets === 4) S.ticketsAt = Date.now(); save(); return true; }
    }
    const pk = PACKS[kind] || PACKS.basic;
    if (S.coins >= pk.price) { addCoins(-pk.price); save(); return true; }
    return false;
  }
  function costLabel(kind) {
    if (kind === 'basic' && S.tickets > 0) return '免费券';
    return (PACKS[kind] || PACKS.basic).price + ' 金币';
  }

  /* ---------------- 卡面 ---------------- */
  function radarHTML(p) {
    const cx = 120, cy = 88, R = 54;
    const pt = (i, v) => {
      const a = (-90 + i * 60) * Math.PI / 180;
      return [cx + Math.cos(a) * v, cy + Math.sin(a) * v * 0.96];
    };
    let grid = '';
    for (let k = 1; k <= 4; k++) {
      const rr = R * k / 4;
      const pts = [0, 1, 2, 3, 4, 5].map(i => pt(i, rr).map(n => n.toFixed(2)).join(',')).join(' ');
      grid += `<polygon class="radar-grid${k === 4 ? ' limit' : ''}" points="${pts}"/>`;
    }
    let axes = '';
    for (let i = 0; i < 6; i++) {
      const [x, y] = pt(i, R);
      axes += `<line class="radar-axis" x1="${cx}" y1="${cy}" x2="${x.toFixed(2)}" y2="${y.toFixed(2)}"/>`;
    }
    const shapePts = p.attrs.map((a, i) => pt(i, 6 + (R - 6) * clamp(a.pct, 0, 100) / 100).map(n => n.toFixed(2)).join(',')).join(' ');
    let dots = '', labels = '';
    p.attrs.forEach((a, i) => {
      const [x, y] = pt(i, 6 + (R - 6) * clamp(a.pct, 0, 100) / 100);
      dots += `<circle class="radar-dot ${a.tier}" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="2.2"/>`;
      const [lx, ly] = RADAR_POS[i];
      const val = a.pct >= 99.9 ? '99.9+' : (Math.round(a.pct * 10) / 10).toString();
      labels += `<button class="radar-label ${a.tier.toLowerCase()}" data-attr="${i}" style="left:${lx}%;top:${ly}%"><span>${a.key}</span><b>${val}</b></button>`;
    });
    return `<div class="radar"><svg viewBox="0 0 240 170" aria-hidden="true">${grid}${axes}<polygon class="radar-shape" points="${shapePts}"/>${dots}</svg>${labels}</div>`;
  }

  function tagsHTML(p, max) {
    if (!p.talents.length) return '<div class="no-tags">没有特别出众的天赋</div>';
    const list = p.talents.slice(0, max || 3).map(t => `<button class="tag ${t.tier}" data-talent="${esc(t.name)}"><i>${t.tier}</i>${esc(t.name)}</button>`).join('');
    const more = p.talents.length > (max || 3) ? `<button class="tag more" data-more="1">更多 ${p.talents.length - (max || 3)}</button>` : '';
    return list + more;
  }

  function cardHTML(p) {
    const fmtAge = m => m < 12 ? Math.max(1, m) + '个月' : Math.floor(m / 12) + '岁' + (m % 12 ? (m % 12) + '个月' : '');
    const drawAge = fmtAge(p.drawMonths);
    const span = fmtAge(p.months);
    const remain = p.remainMonths < 12 ? p.remainMonths + '个月' : Math.floor(p.remainMonths / 12) + '年' + (p.remainMonths % 12 ? (p.remainMonths % 12) + '个月' : '');
    const pct = clamp(p.drawMonths / p.months * 100, 0, 100);
    const origin2 = p.famous
      ? `卒于 ${yearLabel(p.death)} · ${p.genderLabel || '—'} · ${Math.floor(p.months / 12)}岁`
      : `相遇于 ${drawAge} · ${p.genderLabel} · ${p.stage}`;
    return `<article class="card tier-${p.tier}" data-card="${p.id}">
      <div class="card-art"><canvas data-art="${p.id}" aria-hidden="true"></canvas><span class="card-serial"><b>NO.</b>${p.serial}</span></div>
      <div class="card-record">
        <div class="name-row">
          <span class="name-grade ${p.tier}">${p.tier}</span>
          <h2 class="person-name">${esc(p.name)}</h2>
          <span class="card-score">${p.score}<small>人生评分</small></span>
        </div>
        <p class="origin">生于 ${yearLabel(p.birth)} · ${esc(p.country)} · ${esc(p.state)}<br>${origin2}</p>
        <dl class="life">
          <div><dt>相遇年龄</dt><dd>${p.drawMonths < 12 ? '<strong>' + Math.max(1, p.drawMonths) + '</strong>个月' : '<strong>' + Math.floor(p.drawMonths / 12) + '</strong>岁' + (p.drawMonths % 12 ? '<small style="font-size:10px;font-weight:600;color:var(--muted)">' + (p.drawMonths % 12) + '个月</small>' : '')}</dd></div>
          <div><dt>余年</dt><dd>${p.remainMonths < 12 ? '<strong>' + p.remainMonths + '</strong>个月' : '<strong>' + Math.floor(p.remainMonths / 12) + '</strong>年' + (p.remainMonths % 12 ? '<small style="font-size:10px;font-weight:600;color:var(--muted)">' + (p.remainMonths % 12) + '个月</small>' : '')}</dd></div>
          <div><dt>寿命</dt><dd>${span}</dd></div>
        </dl>
        <div class="life-line"><i style="width:${pct.toFixed(1)}%"></i></div>
        <div class="attributes">${radarHTML(p)}</div>
        <div class="tags-head">天赋</div>
        <div class="tag-row">${tagsHTML(p, 3)}</div>
        <div class="card-foot"><span>${p.famous ? '史册留名' : '千亿分之一'}</span><span>编号 <b>${p.serial}</b></span></div>
      </div>
    </article>`;
  }

  function paintArts(root) {
    $$('canvas[data-art]', root).forEach(cv => {
      const p = person(Number(cv.dataset.art));
      try { window.drawScene(cv, p); } catch (e) { console.warn(e); }
    });
  }

  /* ---------------- 视图 ---------------- */
  const views = { home: $('#homeView'), binder: $('#binderView'), achv: $('#achvView'), market: $('#marketView') };
  let current = 'home';

  function go(name) {
    current = name;
    Object.keys(views).forEach(k => { views[k].hidden = k !== name; });
    $$('#dock button').forEach(b => b.classList.toggle('on', b.dataset.view === name));
    $('#main').scrollTop = 0;
    if (name === 'binder') renderBinder();
    if (name === 'achv') renderAchv();
    if (name === 'market') renderMarket();
    renderHome();
  }

  let currentPack = 'basic';

  function renderHome() {
    $('#coinNum').textContent = num(S.coins);
    $('#lvNum').textContent = S.level;
    $('#openedCount').textContent = '已开启 ' + S.draws + ' 包';

    // 等级奖励 10 格：亮度表示本轮 10 级已走过几级
    const track = $('#lvTrack');
    if (track.childElementCount !== 10) {
      track.innerHTML = '';
      const cols = ['#ff6b6b', '#ff9f4a', '#ffd166', '#b7e06a', '#5fd6a0', '#4ecbd6', '#5b9bff', '#9b7bff', '#e07bff', '#ff7bb0'];
      for (let i = 0; i < 10; i++) {
        const el = document.createElement('i');
        el.style.setProperty('--c', cols[i]);
        track.appendChild(el);
      }
    }
    const done = S.level % 10 === 0 ? 10 : S.level % 10;
    Array.prototype.forEach.call(track.children, (el, i) => {
      el.classList.toggle('on', i < done);
      el.classList.toggle('now', i === done - 1);
    });

    // 卡包
    paintPack();
    const pk = PACKS[currentPack];
    const free = currentPack === 'basic' && S.tickets > 0;
    $('#packHint').textContent = free
      ? '点击拆开 · 用一张免费券（' + S.tickets + ' 张）'
      : '点击拆开 · ' + num(pk.price) + ' 金币';
    $('#packCount').textContent = free ? '免费' : num(pk.price);

    renderRail();
    renderRecent();
    updateTicketTimer();
    updateBadges();
  }

  let packDrawn = '';
  function paintPack(force) {
    const cv = $('#packArt');
    if (!cv) return;
    if (!force && packDrawn === currentPack) return;
    try { window.drawPack(cv, PACKS[currentPack].theme); packDrawn = currentPack; } catch (e) { console.warn(e); }
  }

  function renderRail() {
    const rail = $('#rail');
    if (!rail.dataset.built) {
      rail.innerHTML = PACK_ORDER.map(k => {
        const pk = PACKS[k];
        return `<button class="rail-item" data-pack="${k}">
          <canvas data-railart="${k}" width="126" height="176"></canvas>
          <span class="rn">×1</span>
          <span class="rc">${pk.short}</span>
        </button>`;
      }).join('');
      rail.dataset.built = '1';
      $$('canvas[data-railart]', rail).forEach(cv => {
        try { window.drawPack(cv, PACKS[cv.dataset.railart].theme, 110); } catch (e) { }
      });
    }
    $$('.rail-item', rail).forEach(b => {
      b.classList.toggle('on', b.dataset.pack === currentPack);
      const n = (S.packDraws || {})[b.dataset.pack] || 0;
      const rn = b.querySelector('.rn');
      rn.textContent = '×' + n;
      rn.hidden = n === 0;
    });
  }

  function selectPack(k) {
    if (!PACKS[k]) return;
    currentPack = k;
    renderHome();
  }

  function renderRecent() {
    const el = $('#recent');
    if (!S.collection.length) { el.hidden = true; return; }
    const e = S.collection[0];
    const p = person(e.id);
    el.hidden = false;
    $('#recentName').textContent = p.name;
    const t = $('#recentTier');
    t.textContent = p.tier;
    t.className = 'recent-tier chip ' + p.tier;
    $('#recentArt').dataset.art = p.id;
    try { window.drawScene($('#recentArt'), p); } catch (err) { }
    el.dataset.id = p.id;
  }

  function updateTicketTimer() {
    const el = $('#ticketTimer');
    if (!el) return;
    if (S.tickets >= 5) { el.textContent = '已满'; return; }
    const next = S.ticketsAt + 180000;
    const left = Math.max(0, next - Date.now());
    if (left <= 0) { el.textContent = '可领取'; return; }
    const m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000);
    el.textContent = m + ':' + String(s).padStart(2, '0');
  }

  function tick() {
    if (S.tickets < 5 && Date.now() >= S.ticketsAt + 180000) {
      const gain = Math.min(5 - S.tickets, Math.floor((Date.now() - S.ticketsAt) / 180000));
      if (gain > 0) {
        S.tickets += gain;
        S.ticketsAt = S.ticketsAt + gain * 180000;
        save(); renderHome();
      }
    }
    updateTicketTimer();
  }

  function updateBadges() {
    const n = achievements().filter(a => a.done && !S.claimed[a.id]).length;
    const dot = $('#achvDot');
    if (dot) { dot.hidden = n === 0; dot.textContent = n; }
  }

  /* ---------------- 开包 ---------------- */
  let opening = false;

  function requestPack(kind) {
    if (opening) return;
    if (!payFor(kind)) {
      toast('金币不够了，去市场看看');
      $('#resultView').hidden = true;
      $('#detailView').hidden = true;
      go('market');
      return;
    }
    opening = true;
    S.lastKind = kind;
    currentPack = kind;
    S.packDraws = S.packDraws || {};
    S.packDraws[kind] = (S.packDraws[kind] || 0) + 1;
    $('#resultView').hidden = true;
    if (current !== 'home') go('home');
    renderHome();
    const pack = $('#packBtn');
    pack.classList.remove('shake');
    void pack.offsetWidth;
    pack.classList.add('shake');
    setTimeout(() => {
      burst(window.innerWidth / 2, window.innerHeight * 0.45, kind === 'dynasty' ? 'gold' : 'blue', 26);
    }, 380);
    setTimeout(() => {
      pack.classList.remove('shake');
      const p = draw(kind);
      const e = addCard(p);
      showResult(p, e);
      opening = false;
    }, 1000);
  }

  function showResult(p, entry) {
    $('#resultView').hidden = false;
    const times = entry ? (entry.n || 1) : 1;
    $('#resultTitle').textContent = times > 1 ? '再次相遇' : (p.famous ? '史册留名' : '初次相遇');
    $('#cardSlot').innerHTML = cardHTML(p);
    paintArts($('#resultView'));
    const note = $('#handNote');
    if (times > 1) {
      note.hidden = false;
      note.innerHTML = '<b>重逢</b>这是第 ' + times + ' 次遇见 ' + esc(p.name) + '。相同编号，永远是同一个人。';
    } else note.hidden = true;
    const aura = $('#stageAura');
    aura.className = 'stage-aura on' + (p.tier === 'N' ? '' : ' ' + p.tier.toLowerCase());
    updateFavBtn(p);
    updateAgain();
    $('#resultScroll').scrollTop = 0;
    if (p.tier === 'SSR') { burst(window.innerWidth / 2, window.innerHeight * 0.42, 'gold', 50); }
    if (p.tier === 'UR') {
      for (let i = 0; i < 3; i++) setTimeout(() => burst(window.innerWidth / 2 + (Math.random() - .5) * 160, window.innerHeight * 0.4, 'rainbow', 40), i * 220);
      const sp = $('#urSplash');
      sp.hidden = false;
      sp.querySelector('b').style.animation = 'none';
      void sp.offsetWidth;
      sp.querySelector('b').style.animation = '';
      setTimeout(() => { sp.hidden = true; }, 1400);
    }
    renderHome();
  }

  function updateFavBtn(p) {
    const e = entryOf(p.id);
    const on = !!(e && e.fav);
    ['#favBtn', '#detailFav'].forEach(sel => {
      const b = $(sel);
      if (b) { b.classList.toggle('on', on); b.dataset.id = p.id; }
    });
  }
  function updateAgain() {
    $('#againText').textContent = '再拆一包';
    $('#againCost').textContent = costLabel(currentPack);
    $('#againBtn').disabled = false;
  }

  /* ---------------- 图鉴 ---------------- */
  let binderMode = 'all', binderTier = 'ALL', binderPage = 0;
  const PER_PAGE = 24;

  function renderBinder() {
    const list = S.collection.filter(c => (binderMode === 'fav' ? c.fav : true) && (binderTier === 'ALL' || person(c.id).tier === binderTier));
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    if (binderPage >= pages) binderPage = pages - 1;
    if (binderPage < 0) binderPage = 0;
    const view = list.slice(binderPage * PER_PAGE, binderPage * PER_PAGE + PER_PAGE);
    $('#binderSub').textContent = S.collection.length + ' 种人生 · ' + S.collection.filter(c => c.fav).length + ' 次收藏';
    $('#binderEmpty').hidden = list.length > 0;
    const grid = $('#binderGrid');
    grid.innerHTML = view.map(c => {
      const p = person(c.id);
      const age = p.drawMonths < 12 ? Math.max(1, p.drawMonths) + '个月' : Math.floor(p.drawMonths / 12) + '岁';
      return `<button class="bcard tier-${p.tier}" data-open="${p.id}">
        <div class="bart"><canvas data-art="${p.id}"></canvas><span class="bserial">NO. ${p.serial}</span></div>
        ${c.fav ? '<svg class="faved" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-9.6A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 7.5 3.2C19.5 15.4 12 20 12 20z" fill="currentColor"/></svg>' : ''}
        <div class="bmeta"><div class="bname">${esc(p.name)}</div>
          <div class="bline"><span>${p.country} · ${age}</span><span class="bdot"><i class="chip ${p.tier}">${p.tier}</i>${p.score}</span></div>
        </div>
      </button>`;
    }).join('');
    paintArts(grid);
    $$('#binderSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === binderMode));
    $$('#tierFilter button').forEach(b => b.classList.toggle('on', b.dataset.tier === binderTier));
    $('#binderPager').hidden = pages <= 1;
    $('#pageNum').textContent = (binderPage + 1) + ' / ' + pages;
    $('#pagePrev').disabled = binderPage === 0;
    $('#pageNext').disabled = binderPage >= pages - 1;
    updateBadges();
  }

  /* ---------------- 成就 ---------------- */
  const ACHV = [
    { id: 'first', name: '第一次相遇', desc: '拆开第一个卡包', goal: 1, type: 'draw', reward: 100, icon: '✦' },
    { id: 'hundred', name: '百次回眸', desc: '累计遇见 100 个人', goal: 100, type: 'draw', reward: 400, icon: '◈' },
    { id: 'thousand', name: '千人之缘', desc: '累计遇见 1,000 个人', goal: 1000, type: 'draw', reward: 1800, icon: '❖' },
    { id: 'r', name: '一抹蓝', desc: '遇见一个 R 稀有的人生', goal: 1, type: 'tier', tier: 'R', reward: 200, icon: 'R' },
    { id: 'sr', name: '紫气东来', desc: '遇见一个 SR 人生', goal: 1, type: 'tier', tier: 'SR', reward: 600, icon: 'SR' },
    { id: 'ssr', name: '金辉满堂', desc: '遇见一个 SSR 人生', goal: 1, type: 'tier', tier: 'SSR', reward: 2000, icon: 'SSR' },
    { id: 'ur', name: '亿里挑一', desc: '遇见一个 UR 人生', goal: 1, type: 'tier', tier: 'UR', reward: 8000, icon: 'UR' },
    { id: 'famous', name: '史册留名', desc: '遇见一位历史人物', goal: 1, type: 'famous', reward: 1000, icon: '史' },
    { id: 'unique50', name: '藏家', desc: '图鉴收录 50 种人生', goal: 50, type: 'unique', reward: 800, icon: '▤' },
    { id: 'unique200', name: '大藏家', desc: '图鉴收录 200 种人生', goal: 200, type: 'unique', reward: 3000, icon: '▥' },
    { id: 'eras', name: '遍历时代', desc: '收集 6 个不同时代的人', goal: 6, type: 'eras', reward: 1200, icon: '⌛' },
    { id: 'level10', name: '十级档案员', desc: '达到 Lv.10', goal: 10, type: 'level', reward: 2500, icon: '✧' }
  ];
  function achvValue(a) {
    switch (a.type) {
      case 'draw': return S.draws;
      case 'tier': return S.collection.some(c => person(c.id).tier === a.tier) ? 1 : 0;
      case 'famous': return S.collection.some(c => person(c.id).famous) ? 1 : 0;
      case 'unique': return S.collection.length;
      case 'eras': return new Set(S.collection.map(c => person(c.id).era)).size;
      case 'level': return S.level;
      default: return 0;
    }
  }
  function achievements() {
    return ACHV.map(a => {
      const v = achvValue(a);
      return Object.assign({}, a, { value: v, done: v >= a.goal });
    });
  }
  function renderAchv() {
    const list = achievements();
    $('#achvSub').textContent = list.filter(a => S.claimed[a.id]).length + ' / ' + list.length + ' 已领取';
    $('#achvList').innerHTML = list.map(a => {
      const can = a.done && !S.claimed[a.id];
      const prog = clamp(a.value / a.goal * 100, 0, 100);
      return `<div class="achv ${a.done ? 'done' : 'locked'}">
        <div class="amedal">${a.icon}</div>
        <div class="amain">
          <div class="atitle">${a.name}</div>
          <div class="adesc">${a.desc}${a.type === 'draw' || a.type === 'unique' || a.type === 'level' ? ' · ' + Math.min(a.value, a.goal) + '/' + a.goal : ''}</div>
          ${a.done ? '' : `<div class="aprog"><i style="width:${prog}%"></i></div>`}
        </div>
        <button class="btn-sm" data-claim="${a.id}" ${can ? '' : 'disabled'}>${S.claimed[a.id] ? '已领取' : can ? '领取 +' + a.reward : '未达成'}</button>
      </div>`;
    }).join('');
    updateBadges();
  }

  /* ---------------- 市场 ---------------- */
  function renderMarket() {
    const freeLeft = Math.max(0, S.ticketsAt + 180000 - Date.now());
    const mins = Math.floor(freeLeft / 60000), secs = Math.floor(freeLeft % 60000 / 1000);
    $('#freeSub').textContent = S.tickets >= 5 ? '免费券已满 5 / 5' : (freeLeft <= 0 ? '有一张免费券可以领取' : '下一张 ' + mins + ':' + String(secs).padStart(2, '0') + ' · 现有 ' + S.tickets + ' / 5');
    $('#freeBtn').disabled = S.tickets >= 5 || freeLeft > 0;
    $('#freeBtn').textContent = S.tickets >= 5 ? '已满' : freeLeft <= 0 ? '领取' : '等待中';
    const offers = PACK_ORDER.map(k => PACKS[k]);
    $('#marketGrid').innerHTML = offers.map(pk => {
      const k = PACK_ORDER.find(x => PACKS[x] === pk);
      const can = S.coins >= pk.price;
      return `<div class="offer">
        <div class="oart"><canvas data-packart="${k}" aria-hidden="true"></canvas></div>
        <div class="omain">
          <div class="otitle">${pk.name}</div>
          <div class="odesc">${pk.desc}</div>
          <div class="odesc" style="margin-top:5px;color:var(--faint);font-size:9.5px">${pk.note}</div>
        </div>
        <button class="buy" data-buy="${k}" ${can ? '' : 'disabled'}>${num(pk.price)}<small>金币</small></button>
      </div>`;
    }).join('');
    $$('canvas[data-packart]').forEach(cv => {
      try { window.drawPack(cv, PACKS[cv.dataset.packart].theme, 100); } catch (e) { }
    });
    renderHome();
  }

  /* ---------------- 档案 ---------------- */
  function detailHTML(p) {
    const e = entryOf(p.id);
    const role = meetRole(p);
    const rankRows = p.attrs.map(a => {
      const pct = a.pct;
      const val = pct >= 99.9 ? '99.9+' : (Math.round(pct * 10) / 10);
      return `<div class="rank-row"><span>${a.key}</span><b>${val}</b>
        <div class="rbar"><i style="width:${clamp(pct, 1, 100)}%"></i></div>
        <em>第 ${num(a.rank)} 名</em></div>`;
    }).join('');
    const talentRows = p.talents.map(t => `<div class="talent"><i class="chip ${t.tier}">${t.tier}</i><div><b>${esc(t.name)}</b><p>${esc(t.desc)}</p></div></div>`).join('') ||
      '<p style="font-family:var(--sans);font-size:11px;color:var(--faint);text-indent:0">没有记录到特别出众的天赋。</p>';
    const story = p.story.map(s => `<p>${esc(s)}</p>`).join('');
    return `<div class="detail-cardwrap">${cardHTML(p)}</div>
      <div class="sect"><h3>生平</h3>${story}</div>
      <div class="wish"><b>一生所愿</b>${esc(p.wish)}</div>
      <div class="sect"><h3>六维排名 / 共 1000 亿人</h3><div class="rank-list">${rankRows}</div></div>
      <div class="sect"><h3>天赋</h3><div class="talent-list">${talentRows}</div></div>
      <div class="sect"><h3>档案</h3>
        <div class="meta-grid">
          <div>编号<b>NO. ${p.serial}</b></div>
          <div>${role.label}<b>${esc(role.text)}</b></div>
          <div>出生地<b>${esc(p.country)} · ${esc(p.place)}</b></div>
          <div>时代<b>${esc(p.state)}</b></div>
          <div>相遇次数<b>${e ? e.n || 1 : 1} 次</b></div>
          <div>首次相遇<b>${e ? new Date(e.ts).toLocaleDateString('zh-CN') : '刚刚'}</b></div>
        </div>
      </div>
      <div class="sect"><h3>稀有度</h3><p style="text-indent:0">在 100,000,000,000 个编号中，这个编号对应的人生属于 <b>${p.tier}</b>（${TIER_NAME[p.tier]}）。编号是固定的，所以无论何时再遇见，都是同一个人。</p></div>`;
  }

  function openDetail(p) {
    $('#detailView').hidden = false;
    $('#detailScroll').innerHTML = detailHTML(p);
    paintArts($('#detailView'));
    updateFavBtn(p);
    $('#detailScroll').scrollTop = 0;
  }

  /* ---------------- 特效 ---------------- */
  const fx = $('#fx');
  let fxCtx = fx.getContext('2d'), fxCv = [], fxRun = false;
  function burst(x, y, kind, n) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    fx.width = window.innerWidth * dpr; fx.height = window.innerHeight * dpr;
    fx.style.width = window.innerWidth + 'px'; fx.style.height = window.innerHeight + 'px';
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pal = kind === 'gold' ? ['#ffd978', '#ffe9b8', '#d9a53a', '#fff6dd']
      : kind === 'rainbow' ? ['#ff9ad5', '#ffd37a', '#8fe3b0', '#8fb6ff', '#c79cff']
        : ['#a9c8ff', '#dbe8ff', '#6f9fe8', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1.4 + Math.random() * 5.2;
      fxCv.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.6,
        life: 1, decay: 0.012 + Math.random() * 0.018,
        size: 1 + Math.random() * 2.4, c: pal[Math.floor(Math.random() * pal.length)]
      });
    }
    if (!fxRun) { fxRun = true; requestAnimationFrame(loopFx); }
  }
  function loopFx() {
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = fxCv.length - 1; i >= 0; i--) {
      const p = fxCv[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.075; p.vx *= 0.99; p.life -= p.decay;
      if (p.life <= 0) { fxCv.splice(i, 1); continue; }
      fxCtx.globalAlpha = Math.max(0, p.life);
      fxCtx.fillStyle = p.c;
      fxCtx.fillRect(p.x, p.y, p.size, p.size);
    }
    fxCtx.globalAlpha = 1;
    if (fxCv.length) requestAnimationFrame(loopFx);
    else { fxRun = false; fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('on'), 2000);
  }

  /* ---------------- 事件 ---------------- */
  $('#packBtn').addEventListener('click', () => requestPack(currentPack));
  $('#againBtn').addEventListener('click', () => requestPack(currentPack));
  $('#rail').addEventListener('click', e => {
    const b = e.target.closest('[data-pack]');
    if (b) selectPack(b.dataset.pack);
  });
  $('#resultBack').addEventListener('click', () => { $('#resultView').hidden = true; });
  $('#openDetail').addEventListener('click', () => {
    const id = Number($('#cardSlot .card').dataset.card);
    openDetail(person(id));
  });
  $('#detailBack').addEventListener('click', () => { $('#detailView').hidden = true; });
  $('#favBtn').addEventListener('click', e => {
    const id = Number($('#cardSlot .card').dataset.card);
    toggleFav(id, e.currentTarget);
  });
  $('#detailFav').addEventListener('click', e => {
    const id = Number($('#detailScroll .card').dataset.card);
    toggleFav(id, e.currentTarget);
  });
  function toggleFav(id, btn) {
    const e = entryOf(id);
    if (!e) return;
    e.fav = !e.fav;
    save();
    btn.classList.toggle('on', e.fav);
    toast(e.fav ? '已加入收藏' : '已取消收藏');
    if (current === 'binder') renderBinder();
  }

  $('#dock').addEventListener('click', e => {
    const b = e.target.closest('button[data-view]');
    if (b) go(b.dataset.view);
  });

  $('#binderSeg').addEventListener('click', e => {
    const b = e.target.closest('button[data-mode]');
    if (!b) return;
    binderMode = b.dataset.mode;
    binderPage = 0;
    renderBinder();
  });
  $('#tierFilter').addEventListener('click', e => {
    const b = e.target.closest('button[data-tier]');
    if (!b) return;
    binderTier = b.dataset.tier;
    binderPage = 0;
    renderBinder();
  });
  $('#binderGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-open]');
    if (b) openDetail(person(Number(b.dataset.open)));
  });
  $('#pagePrev').addEventListener('click', () => { binderPage--; renderBinder(); });
  $('#pageNext').addEventListener('click', () => { binderPage++; renderBinder(); });
  $('#achvList').addEventListener('click', e => {
    const b = e.target.closest('[data-claim]');
    if (!b) return;
    const a = achievements().find(x => x.id === b.dataset.claim);
    if (!a || !a.done || S.claimed[a.id]) return;
    S.claimed[a.id] = true;
    addCoins(a.reward);
    save();
    toast('领取成功 · +' + a.reward + ' 金币');
    renderAchv(); renderHome();
  });
  $('#marketGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-buy]');
    if (!b) return;
    requestPack(b.dataset.buy, true);
  });
  $('#cardSlot').addEventListener('click', e => {
    if (e.target.closest('button')) return;
    const card = e.target.closest('.card');
    if (card) openDetail(person(Number(card.dataset.card)));
  });
  $('#recent').addEventListener('click', () => {
    const id = Number($('#recent').dataset.id);
    if (id) openDetail(person(id));
  });
  $('#freeBtn').addEventListener('click', () => {
    if (S.tickets < 5 && Date.now() >= S.ticketsAt + 180000) {
      S.tickets++;
      S.ticketsAt = Date.now();
      save(); renderMarket(); renderHome();
      toast('领到一张免费券');
    }
  });

  // 卡面交互：点属性 / 天赋
  document.addEventListener('click', e => {
    const attr = e.target.closest('.radar-label');
    if (attr) {
      const card = attr.closest('.card');
      const p = person(Number(card.dataset.card));
      const a = p.attrs[Number(attr.dataset.attr)];
      dialog('「' + a.key + '」', `<div class="rank-panel"><strong>第 ${num(a.rank)} 名</strong> / 100,000,000,000 人</div>
        <p>超过了 ${a.pct >= 99.9 ? '99.9%+' : (Math.round(a.pct * 10) / 10) + '%'} 的人类。</p>
        <p style="color:var(--faint)">在千亿人中，这项天赋排在第 ${num(a.rank)} 位。</p>`);
      return;
    }
    const tag = e.target.closest('.tag[data-talent]');
    if (tag) {
      const card = tag.closest('.card');
      const p = person(Number(card.dataset.card));
      const t = p.talents.find(x => x.name === tag.dataset.talent);
      if (t) dialog(t.name, `<p>${esc(t.desc)}</p><p style="color:var(--faint)">天赋等级：${t.tier} · ${TIER_NAME[t.tier]}</p>`);
      return;
    }
    const more = e.target.closest('.tag[data-more]');
    if (more) {
      const card = more.closest('.card');
      const p = person(Number(card.dataset.card));
      openDetail(p);
    }
  });

  function dialog(title, body) {
    $('#dialogTitle').textContent = title;
    $('#dialogBody').innerHTML = body;
    const d = $('#dialog');
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  $('#dialogClose').addEventListener('click', () => $('#dialog').close());

  $('#aboutBtn').addEventListener('click', () => {
    dialog('关于这份档案', `<p><b>1 in 100 Billion</b> 是一份关于 100,000,000,000 个曾在这世上活过的人的档案。</p>
      <p>每次拆包，都会从编号 1 到 1000 亿之间取出一个编号，并据此生成一个人的一生：出生、时代、相貌、天赋与寿命。编号是确定的，所以同一个人永远会被同样地生成。</p>
      <p>人物、名字与场景均为程序生成，并非真实档案；历史人物部分为简化呈现。</p>
      <p style="color:var(--faint)">本作是对同名网页游戏的致敬与本地复刻。</p>`);
  });

  $('#giftBtn').addEventListener('click', () => {
    const ready = S.tickets < 5 && Date.now() >= S.ticketsAt + 180000;
    const day = new Date().toDateString();
    const got = S.giftDay === day;
    dialog('礼物', `<p>每 3 分钟恢复一张免费券，最多存 5 张。当前：<b>${S.tickets} / 5</b>${ready ? ' · 已有一张可领取' : ''}</p>
      <p>每天第一次打开礼物盒，可以领 <b>200 金币</b> 与 <b>1 张免费券</b>。</p>
      <p style="margin-top:12px"><button class="btn-sm" data-gift="1" ${got ? 'disabled' : ''}>${got ? '今天已领取' : '领取今日礼物'}</button></p>
      <p style="color:var(--faint)">免费券只能用于基础包，其余主题包需要金币。</p>`);
  });
  $('#dialogBody').addEventListener('click', e => {
    const b = e.target.closest('[data-gift]');
    if (!b || b.disabled) return;
    const day = new Date().toDateString();
    if (S.giftDay === day) return;
    S.giftDay = day;
    addCoins(200);
    S.tickets = Math.min(5, S.tickets + 1);
    save();
    b.disabled = true;
    b.textContent = '今天已领取';
    toast('领到 200 金币与 1 张免费券');
    renderHome();
  });

  $('#lvBadge').addEventListener('click', () => {
    dialog('等级与奖励', `<p>每拆一包都会累积经验，抽到的人越稀有，经验越多。</p>
      <p>升级时自动发放金币与一张免费券；顶部那 10 格就是本轮 10 级的进度。</p>
      <p>当前：<b>Lv.${S.level}</b> · ${S.xp} / ${xpNeed(S.level)} 经验</p>`);
  });

  // 图鉴筛选按钮
  $('#tierFilter').innerHTML = ['ALL'].concat(TIERS).map(t =>
    `<button data-tier="${t}" class="${t === 'ALL' ? 'on' : ''}">${t === 'ALL' ? '全部稀有度' : t}</button>`).join('');

  // 键盘（桌面端）
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('#dialog').open) {
        if (!$('#detailView').hidden) $('#detailView').hidden = true;
        else if (!$('#resultView').hidden) $('#resultView').hidden = true;
      }
    }
    if (e.key === ' ' && current === 'home' && $('#resultView').hidden && $('#detailView').hidden) {
      e.preventDefault(); requestPack(currentPack);
    }
  });

  // 滑动关闭结果
  (function swipe() {
    const el = $('#resultScroll');
    let x0 = 0, y0 = 0, t0 = 0;
    el.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
    }, { passive: true });
    el.addEventListener('touchend', e => {
      const t = e.changedTouches[0];
      const dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > 110 && Math.abs(dx) > Math.abs(dy) * 1.6 && el.scrollTop < 40) {
        $('#resultView').hidden = true;
      }
    }, { passive: true });
  })();

  // Android 返回键钩子
  window.__back = function () {
    if ($('#dialog').open) { $('#dialog').close(); return 'handled'; }
    if (!$('#detailView').hidden) { $('#detailView').hidden = true; return 'handled'; }
    if (!$('#resultView').hidden) { $('#resultView').hidden = true; return 'handled'; }
    if (current !== 'home') { go('home'); return 'handled'; }
    return 'exit';
  };

  /* ---------------- 启动 ---------------- */
  load();
  renderHome();
  renderMarket();
  setInterval(tick, 1000);

  // 首次进入给一点引导
  if (S.draws === 0) {
    setTimeout(() => {
      if (S.draws === 0) $('#packHint').textContent = '点击卡包，遇见第一个人';
    }, 900);
  }
})();
