// 种子数据：仅首次启动（data 目录无 goods.json 时）写入
// 字段说明：
//   emoji        生鲜图标（前端主图，离线可用、视觉统一）
//   unit         真实售卖单位
//   origin       产地
//   tag          营销标签（有机/当日达/特价/新品/热销）
//   originalPrice 原价（用于划线价展示）

const categories = ['蔬菜', '水果', '肉类', '蛋奶', '水产', '粮油'];

const goods = [
  // ============ 蔬菜 ============
  { name: '有机小白菜', category: '蔬菜', price: 3.5, originalPrice: 4.5, stock: 200, emoji: '🥬', unit: '份/500g', origin: '山东寿光', tag: '有机', description: '当日采摘，鲜嫩爽口，无农药残留，全程冷链直送社区。', isRecommend: 1, sales: 320,
    skus: [
      { name: '小份/250g', price: 1.9, stock: 200 },
      { name: '标准份/500g', price: 3.5, stock: 200 },
      { name: '家庭装/1kg', price: 6.6, stock: 120 }
    ] },
  { name: '沙瓤西红柿', category: '蔬菜', price: 4.8, originalPrice: 6.0, stock: 180, emoji: '🍅', unit: '份/500g', origin: '云南元谋', tag: '当日达', description: '沙瓤多汁，酸甜适中，凉拌炒菜皆宜。', isRecommend: 1, sales: 256 },
  { name: '翠绿西兰花', category: '蔬菜', price: 5.2, originalPrice: 6.8, stock: 150, emoji: '🥦', unit: '个/约400g', origin: '浙江杭州', tag: '新品', description: '富含维生素C与膳食纤维，营养丰富。', isRecommend: 0, sales: 142 },
  { name: '紫皮长茄子', category: '蔬菜', price: 3.2, originalPrice: 4.0, stock: 220, emoji: '🍆', unit: '份/500g', origin: '山东聊城', tag: '特价', description: '本地大棚种植，皮薄肉嫩，口感软糯。', isRecommend: 0, sales: 98 },
  { name: '黄心土豆', category: '蔬菜', price: 2.8, originalPrice: 3.5, stock: 300, emoji: '🥔', unit: '份/1kg', origin: '内蒙古', tag: '热销', description: '黄心粉糯，淀粉含量高，炖煮不易散。', isRecommend: 0, sales: 410 },
  { name: '霜打嫩菠菜', category: '蔬菜', price: 4.0, originalPrice: 5.0, stock: 160, emoji: '🥬', unit: '份/300g', origin: '河北张家口', tag: '有机', description: '经霜后清甜不涩，适合清炒或做汤。', isRecommend: 0, sales: 76 },

  // ============ 水果 ============
  { name: '红富士苹果', category: '水果', price: 6.5, originalPrice: 8.8, stock: 250, emoji: '🍎', unit: '份/1kg', origin: '陕西洛川', tag: '产地直发', description: '高原昼夜温差大，脆甜多汁，果香浓郁。', isRecommend: 1, sales: 520 },
  { name: '进口香蕉', category: '水果', price: 3.9, originalPrice: 4.8, stock: 280, emoji: '🍌', unit: '份/1kg', origin: '菲律宾', tag: '热销', description: '自然树上熟，软糯香甜，老少皆宜。', isRecommend: 1, sales: 433,
    skus: [
      { name: '份/500g', price: 2.2, stock: 280 },
      { name: '份/1kg', price: 3.9, stock: 280 },
      { name: '串/2kg', price: 7.2, stock: 120 }
    ] },
  { name: '巨峰葡萄', category: '水果', price: 9.9, originalPrice: 13.9, stock: 120, emoji: '🍇', unit: '份/500g', origin: '辽宁盖州', tag: '新品', description: '颗粒饱满紧实，酸甜适口，果粉完整。', isRecommend: 0, sales: 188 },
  { name: '麒麟西瓜', category: '水果', price: 12.8, originalPrice: 16.8, stock: 90, emoji: '🍉', unit: '个/约5斤', origin: '宁夏中卫', tag: '当日达', description: '皮薄瓤红，糖度高，夏日消暑首选。', isRecommend: 1, sales: 210 },
  { name: '海南小台芒', category: '水果', price: 8.8, originalPrice: 11.0, stock: 110, emoji: '🥭', unit: '份/1kg', origin: '海南三亚', tag: '产地直发', description: '果肉细腻无丝，香气浓郁，甜度高。', isRecommend: 0, sales: 156 },
  { name: '樱桃小番茄', category: '水果', price: 7.5, originalPrice: 9.9, stock: 140, emoji: '🍅', unit: '盒/500g', origin: '山东寿光', tag: '有机', description: '一口一个，酸甜爆汁，办公室零食首选。', isRecommend: 0, sales: 134 },

  // ============ 肉类 ============
  { name: '冷鲜猪里脊', category: '肉类', price: 18.8, originalPrice: 22.8, stock: 80, emoji: '🥩', unit: '份/500g', origin: '河南新乡', tag: '当日达', description: '当日分割冷鲜，肉质细嫩，适合炒制。', isRecommend: 1, sales: 176 },
  { name: '黑猪五花肉', category: '肉类', price: 22.5, originalPrice: 26.0, stock: 60, emoji: '🥓', unit: '份/500g', origin: '黑龙江', tag: '热销', description: '肥瘦相间层次分明，红烧扣肉首选。', isRecommend: 0, sales: 121 },
  { name: '散养鸡腿肉', category: '肉类', price: 13.9, originalPrice: 16.9, stock: 100, emoji: '🍗', unit: '份/500g', origin: '山东临沂', tag: '新品', description: '散养土鸡，运动量足，紧实有嚼劲。', isRecommend: 0, sales: 99 },
  { name: '澳洲牛腩块', category: '肉类', price: 39.8, originalPrice: 45.0, stock: 50, emoji: '🥩', unit: '份/500g', origin: '澳大利亚', tag: '有机', description: '草饲牛腩，筋膜适中，炖煮软烂入味。', isRecommend: 1, sales: 88 },
  { name: '羔羊肉卷', category: '肉类', price: 29.9, originalPrice: 35.0, stock: 70, emoji: '🍖', unit: '盒/500g', origin: '内蒙古锡林郭勒', tag: '火锅必备', description: '羔羊后腿肉，无膻味，涮火锅经典。', isRecommend: 0, sales: 64 },
  { name: '潮汕手打肉丸', category: '肉类', price: 15.0, originalPrice: 18.0, stock: 90, emoji: '🍡', unit: '袋/300g', origin: '广东潮汕', tag: '现做', description: '传统手打工艺，弹牙多汁，煮汤极佳。', isRecommend: 0, sales: 53 },

  // ============ 蛋奶 ============
  { name: '散养土鸡蛋', category: '蛋奶', price: 19.9, originalPrice: 24.9, stock: 150, emoji: '🥚', unit: '盒/30枚', origin: '江西赣南', tag: '散养', description: '山林散养土鸡，蛋黄饱满橙红，蛋香浓郁。', isRecommend: 1, sales: 312,
    skus: [
      { name: '盒/15枚', price: 10.9, stock: 150 },
      { name: '盒/30枚', price: 19.9, stock: 150 },
      { name: '箱/60枚', price: 37.8, stock: 60 }
    ] },
  { name: '巴氏鲜牛奶', category: '蛋奶', price: 12.8, originalPrice: 15.0, stock: 130, emoji: '🥛', unit: '瓶/1L', origin: '内蒙古', tag: '低温', description: '低温巴氏杀菌，保留更多活性营养。', isRecommend: 1, sales: 287 },
  { name: '无添加酸奶', category: '蛋奶', price: 14.5, originalPrice: 17.0, stock: 120, emoji: '🍶', unit: '组/4杯', origin: '本地牧场', tag: '无添加', description: '零添加蔗糖，浓稠顺滑，肠道更轻松。', isRecommend: 0, sales: 176 },
  { name: '高邮咸鸭蛋', category: '蛋奶', price: 16.8, originalPrice: 19.9, stock: 100, emoji: '🥚', unit: '盒/6枚', origin: '江苏高邮', tag: '流心', description: '双黄流心起沙，佐粥下饭佳品。', isRecommend: 0, sales: 91 },
  { name: '动物淡味黄油', category: '蛋奶', price: 21.0, originalPrice: 25.0, stock: 80, emoji: '🧈', unit: '块/200g', origin: '新西兰', tag: '烘焙', description: '纯动物奶油提炼，烘焙曲奇首选。', isRecommend: 0, sales: 47 },

  // ============ 水产 ============
  { name: '鲜活基围虾', category: '水产', price: 28.8, originalPrice: 35.0, stock: 60, emoji: '🦐', unit: '份/500g', origin: '广东湛江', tag: '鲜活', description: '现捕现发，虾体透亮，弹嫩鲜甜。', isRecommend: 1, sales: 102 },
  { name: '舟山东海带鱼', category: '水产', price: 19.9, originalPrice: 24.0, stock: 70, emoji: '🐟', unit: '份/500g', origin: '浙江舟山', tag: '深海', description: '东海深海捕捞，肉质紧实，刺少肉厚。', isRecommend: 0, sales: 73 },
  { name: '挪威三文鱼柳', category: '水产', price: 45.0, originalPrice: 52.0, stock: 40, emoji: '🍣', unit: '份/300g', origin: '挪威', tag: '生食级', description: '生食级刺身品质，纹理分明，入口即化。', isRecommend: 1, sales: 58 },
  { name: '吐净沙蛤蜊', category: '水产', price: 9.9, originalPrice: 12.0, stock: 90, emoji: '🦪', unit: '份/500g', origin: '福建霞浦', tag: '吐沙', description: '静养吐沙干净，做汤鲜味浓郁。', isRecommend: 0, sales: 66 },
  { name: '鲜活鲈鱼', category: '水产', price: 26.0, originalPrice: 30.0, stock: 50, emoji: '🐠', unit: '条/约600g', origin: '广东佛山', tag: '现杀', description: '下单后现杀现送，清蒸极致鲜美。', isRecommend: 0, sales: 49 },

  // ============ 粮油 ============
  { name: '五常稻花香米', category: '粮油', price: 39.9, originalPrice: 46.0, stock: 120, emoji: '🍚', unit: '袋/5kg', origin: '黑龙江五常', tag: '东北', description: '正宗稻花香2号，蒸煮软糯清香，冷饭不回生。', isRecommend: 1, sales: 234,
    skus: [
      { name: '袋/1kg', price: 9.9, stock: 120 },
      { name: '袋/5kg', price: 39.9, stock: 120 },
      { name: '袋/10kg', price: 75.0, stock: 50 }
    ] },
  { name: '特级初榨橄榄油', category: '粮油', price: 49.0, originalPrice: 58.0, stock: 80, emoji: '🫒', unit: '瓶/500ml', origin: '西班牙', tag: '冷压', description: '物理冷压第一道榨取，酸度低于0.5%。', isRecommend: 0, sales: 88 },
  { name: '零添加生抽', category: '粮油', price: 8.9, originalPrice: 10.5, stock: 200, emoji: '🧂', unit: '瓶/500ml', origin: '广东佛山', tag: '酿造', description: '传统酿造工艺，零添加防腐剂，鲜味十足。', isRecommend: 0, sales: 145 },
  { name: '鸡蛋手擀挂面', category: '粮油', price: 6.5, originalPrice: 8.0, stock: 180, emoji: '🍜', unit: '袋/1kg', origin: '河北邢台', tag: '劲道', description: '鸡蛋和面，劲道爽滑，久煮不糊汤。', isRecommend: 0, sales: 167 },
  { name: '中筋小麦面粉', category: '粮油', price: 11.8, originalPrice: 14.0, stock: 150, emoji: '🌾', unit: '袋/2kg', origin: '山东德州', tag: '馒头', description: '中筋面粉，包子馒头饺子皆宜。', isRecommend: 0, sales: 92 },
  { name: '沁州黄小米', category: '粮油', price: 13.5, originalPrice: 16.0, stock: 130, emoji: '🌾', unit: '袋/1kg', origin: '山西沁县', tag: '养胃', description: '金黄油润，熬粥米油浓厚，养胃佳品。', isRecommend: 0, sales: 71 },

  // ============ 第二批商品 ============
  { name: '有机胡萝卜', category: '蔬菜', price: 3.2, originalPrice: 4.0, stock: 260, emoji: '🥕', unit: '份/500g', origin: '山东潍坊', tag: '有机', description: '沙地种植，脆甜多汁，生吃炖汤两相宜。', isRecommend: 0, sales: 205 },
  { name: '新鲜香菇', category: '蔬菜', price: 6.8, originalPrice: 8.5, stock: 140, emoji: '🍄', unit: '盒/300g', origin: '福建古田', tag: '新鲜', description: '菌盖厚实，香气浓郁，炖汤提鲜一绝。', isRecommend: 0, sales: 132 },
  { name: '本地黄瓜', category: '蔬菜', price: 3.6, originalPrice: 4.5, stock: 200, emoji: '🥒', unit: '份/500g', origin: '山东寿光', tag: '当日达', description: '顶花带刺，清脆爽口，凉拌解腻。', isRecommend: 0, sales: 168 },
  { name: '阳光玫瑰葡萄', category: '水果', price: 19.9, originalPrice: 25.9, stock: 100, emoji: '🍇', unit: '份/500g', origin: '云南宾川', tag: '特级', description: '玫瑰香气浓郁，果肉脆嫩无籽，糖度高。', isRecommend: 1, sales: 143,
    skus: [
      { name: '份/500g', price: 19.9, stock: 100 },
      { name: '份/1kg', price: 38.0, stock: 60 },
      { name: '礼盒/2kg', price: 76.0, stock: 30 }
    ] },
  { name: '赣南脐橙', category: '水果', price: 7.8, originalPrice: 9.9, stock: 180, emoji: '🍊', unit: '份/1kg', origin: '江西赣州', tag: '产地直发', description: '皮薄肉厚，酸甜多汁，果香浓郁。', isRecommend: 1, sales: 236 },
  { name: '海南贵妃芒', category: '水果', price: 9.9, originalPrice: 12.8, stock: 120, emoji: '🥭', unit: '份/1kg', origin: '海南三亚', tag: '香甜', description: '果皮红润，果肉细腻无丝，甜香四溢。', isRecommend: 0, sales: 118 },
  { name: '冷鲜牛里脊', category: '肉类', price: 42.0, originalPrice: 49.0, stock: 45, emoji: '🥩', unit: '份/500g', origin: '内蒙古', tag: '冷鲜', description: '低脂高蛋白，肉质细嫩，煎牛排小炒皆宜。', isRecommend: 1, sales: 76,
    skus: [
      { name: '份/250g', price: 22.0, stock: 45 },
      { name: '份/500g', price: 42.0, stock: 45 },
      { name: '份/1kg', price: 80.0, stock: 20 }
    ] },
  { name: '农家散养土鸡', category: '肉类', price: 38.0, originalPrice: 45.0, stock: 35, emoji: '🐔', unit: '只/约1.5kg', origin: '河南信阳', tag: '散养', description: '林下散养，肉质紧实，炖汤鲜美。', isRecommend: 0, sales: 58 },
  { name: '精品猪肋排', category: '肉类', price: 32.8, originalPrice: 38.8, stock: 55, emoji: '🍖', unit: '份/500g', origin: '山东临沂', tag: '冷鲜', description: '肋排段均匀，肥瘦相间，红烧糖醋皆宜。', isRecommend: 0, sales: 92 },
  { name: '现磨原味豆浆', category: '蛋奶', price: 6.5, originalPrice: 8.0, stock: 90, emoji: '🥛', unit: '瓶/500ml', origin: '本地工坊', tag: '无添加', description: '当日现磨，无添加蔗糖，豆香浓郁。', isRecommend: 0, sales: 121 },
  { name: '原味芝士片', category: '蛋奶', price: 16.8, originalPrice: 19.9, stock: 85, emoji: '🧀', unit: '盒/10片', origin: '新西兰', tag: '烘焙', description: '浓郁奶香，夹面包做烘焙皆宜。', isRecommend: 0, sales: 64 },
  { name: '鲜活小龙虾', category: '水产', price: 35.0, originalPrice: 42.0, stock: 60, emoji: '🦞', unit: '份/500g', origin: '湖北潜江', tag: '鲜活', description: '现捞鲜活，虾肉紧实弹牙，麻辣蒜香皆宜。', isRecommend: 1, sales: 154,
    skus: [
      { name: '份/500g', price: 35.0, stock: 60 },
      { name: '份/1kg', price: 68.0, stock: 35 },
      { name: '份/1.5kg', price: 98.0, stock: 20 }
    ] },
  { name: '冰鲜东海黄鱼', category: '水产', price: 25.8, originalPrice: 30.0, stock: 55, emoji: '🐟', unit: '条/约500g', origin: '浙江舟山', tag: '冰鲜', description: '东海海捕，蒜瓣肉，清蒸鲜美。', isRecommend: 0, sales: 69 },
  { name: '冰鲜鱿鱼须', category: '水产', price: 18.9, originalPrice: 23.0, stock: 70, emoji: '🦑', unit: '份/500g', origin: '福建东山', tag: '冰鲜', description: '肉质弹嫩，爆炒铁板皆宜。', isRecommend: 0, sales: 57 },
  { name: '现磨纯花生酱', category: '粮油', price: 15.8, originalPrice: 19.0, stock: 75, emoji: '🥜', unit: '瓶/500g', origin: '山东青岛', tag: '现磨', description: '选用大花生现磨，香浓细腻，拌面抹面包皆宜。', isRecommend: 0, sales: 96 },
  { name: '现磨五常玉米面', category: '粮油', price: 9.9, originalPrice: 12.0, stock: 100, emoji: '🌽', unit: '袋/1kg', origin: '黑龙江五常', tag: '粗粮', description: '五常玉米现磨，粗粮细作，熬粥喷香。', isRecommend: 0, sales: 83 }
];

const coupons = [
  { name: '新人无门槛券', amount: 3, threshold: 0, total: 100, claimed: 0 },
  { name: '满30减5', amount: 5, threshold: 30, total: 200, claimed: 0 },
  { name: '满50减10', amount: 10, threshold: 50, total: 200, claimed: 0 }
];

module.exports = { categories, goods, coupons };
