// 将 seed-data.js 里「data/goods.json 中还没有」的商品补进去（按商品名去重）
// 用途：新增商品后无需清库，直接同步到当前运行数据
// 用法：node scripts/sync-goods.js
const fs = require('fs');
const path = require('path');
const { goods: seedGoods } = require('../seed-data');

const file = path.join(__dirname, '..', 'data', 'goods.json');
if (!fs.existsSync(file)) {
  console.log('未找到 data/goods.json（首次启动后会自动生成），请先运行一次 node app.js');
  process.exit(1);
}

const cur = JSON.parse(fs.readFileSync(file, 'utf8'));
const have = new Set(cur.map((g) => g.name));

// 与 db.js 播种逻辑保持一致：无 skus 的商品自动补两档规格
function buildSkus(g) {
  const base = { name: g.unit || '默认', price: g.price, stock: g.stock };
  const big = {
    name: '大份装',
    price: Number((g.price * 1.5).toFixed(2)),
    stock: Math.max(10, Math.floor(g.stock / 3))
  };
  return [base, big];
}

let nextId = cur.reduce((m, g) => Math.max(m, g.id || 0), 0) + 1;
let added = 0;
seedGoods.forEach((g) => {
  if (have.has(g.name)) return;
  const id = nextId++;
  // 显式 skus 优先（Object.assign 中 g 会覆盖默认 skus）
  cur.push(Object.assign({ id, image: '/images/goods/goods-' + id + '.png', skus: buildSkus(g) }, g));
  added++;
});

fs.writeFileSync(file, JSON.stringify(cur, null, 2), 'utf8');
console.log('新增商品 ' + added + ' 个，当前共 ' + cur.length + ' 个');
