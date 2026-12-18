# 社区生鲜配送小程序（鲜邻达）

基于微信小程序的社区生鲜配送系统，涵盖「浏览—加购—下单—支付—配送—收货」完整交易闭环。前端为微信原生小程序，后端使用 Node.js 原生 http 实现（零依赖、开箱即跑）。

## 一、技术栈

- **前端**：微信原生小程序（WXML / WXSS / JS / JSON），无跨端框架
- **后端**：Node.js 原生 `http` 模块（**零第三方依赖**，无需 `npm install`）
- **数据层**：JSON 文件持久化（`server/data/*.json`），附 MySQL 8 建表脚本 `server/mysql_schema.sql` 供切换
- **鉴权**：`crypto` 生成 token，前端存 `wx.setStorageSync('token')`

## 二、目录结构

```
生鲜系统/
├── miniprogram/                 # 微信小程序前端
│   ├── app.js / app.json / app.wxss / project.config.json / sitemap.json
│   ├── config.js                # 后端地址配置
│   ├── apis/                    # 接口封装（request/user/goods/cart/order/address/coupon/admin/favorite/feedback）
│   ├── utils/                   # format / storage / validator
│   ├── components/              # goods-card / empty 公共组件
│   ├── images/
│   │   ├── goods/               # 50 张本地商品图（emoji + 分类渐变，离线可用）
│   │   ├── banner/              # 3 张首页 Banner 图
│   │   ├── tabbar/              # 8 张 TabBar 图标（常态灰 / 选中绿）
│   │   └── default-avatar.png   # 默认头像
│   └── pages/                   # 24 个页面（用户端 16 + 管理端 8，见下表）
├── server/                      # Node.js 后端
│   ├── app.js                   # HTTP 服务入口（路由 + 鉴权）
│   ├── db.js                    # 数据层入口（按 DB_DRIVER 选 JSON / MySQL）
│   ├── db-mysql.js              # MySQL 数据层（可选，需 npm install）
│   ├── handlers.js              # 全部业务逻辑
│   ├── seed-data.js             # 种子数据（50 商品 + 3 优惠券）
│   ├── mysql_schema.sql         # MySQL 建表脚本（Navicat 执行）
│   ├── package.json             # 依赖与脚本
│   ├── scripts/init-mysql.js    # MySQL 一键初始化（建表 + 播种）
│   ├── scripts/sync-goods.js    # 把 seed-data 里新增的商品同步进现有数据（免清库）
│   ├── e2e-test.js              # 用户端接口自测（18 项）
│   ├── e2e-admin.js             # 管理端/收藏/SKU 自测（17 项）
│   ├── e2e-stock.js             # 库存校验自测（10 项）
│   ├── e2e-coupon.js            # 优惠券限量/抢光自测（7 项）
│   ├── e2e-service.js           # 售后/取消原因/反馈/用户 CRUD 自测（18 项）
│   ├── data/                    # 运行时自动生成的 JSON 数据（JSON 模式下使用）
│   └── uploads/                 # 管理端上传的商品图片（首次上传自动创建）
├── 交接与部署指南.md / .docx     # 交接给他人时的完整部署指南（微信开发者工具 / VS Code / Navicat）
└── README.md
```

## 三、页面清单（25 个页面：用户端 17 + 管理端 8）

| 页面 | 路由 | 说明 |
|------|------|------|
| 首页 | `pages/index/index` | 定位、搜索（历史/热搜）、Banner、分类宫格、限时秒杀、推荐、领券 |
| 分类 | `pages/category/category` | 六大分类入口 + 新鲜承诺 |
| 商品列表 | `pages/goods/list` | 分类/搜索、排序、下拉刷新、上拉加载 |
| 商品详情 | `pages/goods/detail` | 规格、数量、加购、立即购买、收藏 |
| 购物车 | `pages/cart/cart` | 全选、增减、滑动删除、结算 |
| 订单确认 | `pages/order/confirm` | 地址、优惠券、配送时间、提交并模拟支付 |
| 订单管理 | `pages/order/list` | 状态 Tab、支付/取消（选原因）/确认/申请售后、进入详情 |
| **订单详情** | `pages/order/detail` | 状态时间线、地址快照、商品明细、金额拆分、取消原因/售后信息、操作按钮 |
| **申请售后** | `pages/order/aftersale` | 售后类型（退款/退货/换货）+ 售后原因 + 问题描述 + 提交 |
| **我的优惠券** | `pages/coupon/list` | 可领取 / 我的券包 双 Tab、券票样式、去使用 |
| **我的收藏** | `pages/favorite/list` | 后端收藏列表、取消收藏、跳转详情 |
| **意见反馈** | `pages/feedback/feedback` | 提交反馈/需求（类型 + 内容）+ 我的反馈记录与客服回复 |
| 个人中心 | `pages/user/profile` | 点击头像/昵称进资料页、资产概览、订单入口、地址、反馈入口、退出 |
| **个人信息编辑** | `pages/user/edit` | 选内置头像 + 改昵称 / 性别 / 生日 / 手机号 |
| 地址列表 | `pages/address/list` | 增删改、设为默认、选择 |
| 地址编辑 | `pages/address/edit` | 表单校验 |
| 登录 / 注册 | `pages/login/login` | 账号名或手机号 + 密码登录；注册（账号名 + 手机号 + 密码） |
| **管理端·登录** | `pages/admin/login` | 管理员账号登录（角色门禁） |
| **管理端·看板** | `pages/admin/index` | 数据看板（用户/商品/订单/成交额 + 状态分布）+ 快捷入口 |
| **管理端·商品** | `pages/admin/goods` | 商品 CRUD（图片上传/内置图库、自定义分类、名称/价格/库存/单位/产地/标签/图标/推荐）+ 真实 SKU |
| **管理端·订单** | `pages/admin/orders` | 订单列表（状态筛选）+ 发货 / 改状态 |
| **管理端·售后** | `pages/admin/aftersales` | 售后列表 + 同意退款 / 驳回（带回复） |
| **管理端·用户** | `pages/admin/users` | 买家用户列表 + 编辑昵称 / 删除 |
| **管理端·优惠券** | `pages/admin/coupons` | 优惠券 CRUD（面额/门槛/总量）+ 删除 |
| **管理端·反馈** | `pages/admin/feedback` | 反馈/需求列表（待处理/已处理）+ 回复用户 |

## 四、启动步骤

### 1. 启动后端（端口 3000）
```bash
cd server
node app.js
# 自动生成 data/ 目录与种子数据，监听 http://localhost:3000
```

### 2. 启动前端
1. 用**微信开发者工具**导入 `miniprogram/` 目录（AppID 可选「测试号」）
2. `miniprogram/config.js` 已按运行环境**自动切换**后端地址，无需每次手动改：
   - 开发者工具/模拟器（`develop`）→ `http://localhost:3000/api`
   - 体验版（`trial`）→ 配置文件中的测试 HTTPS 域名
   - 正式版（`release`）→ 配置文件中的生产 HTTPS 域名
   - 真机调试时，把 `ENVIRONMENTS.develop` 改成电脑**局域网 IP**（如 `http://192.168.x.x:3000/api`）
3. 微信开发者工具 → 详情 → 本地设置 → 勾选「不校验合法域名」
4. 编译预览即可

### 3. 真机演示（扫码打开）
后端需可被手机访问，二选一：
- **内网穿透**：`npx cpolar http 3000` 得到公网地址，填到 `config.js` 的对应环境
- **云服务器**：将 `server/` 部署到 ECS，开放 3000 端口，填入公网 HTTPS 地址
- 微信正式环境强制 HTTPS + 在小程序后台「开发管理 → 服务器域名 → request 合法域名」配置后端域名

## 五、RESTful 接口清单

| Method | Path | 说明 |
|--------|------|------|
| POST | `/user/register` | 注册（账号名 + 手机号 + 密码），返回 token |
| POST | `/user/login` | 登录（账号名或手机号 + 密码） |
| GET/PUT | `/user/profile` | 用户资料 |
| POST | `/user/bindPhone` | 绑定手机号 |
| POST/GET | `/feedback` | 提交反馈/需求 / 我的反馈列表 |
| GET | `/goods/categories` | 分类 |
| GET | `/goods/list` | 商品列表（分类/关键词/排序/分页） |
| GET | `/goods/detail/:id` | 商品详情 |
| GET | `/goods/recommend` | 推荐商品 |
| GET/POST/PUT/DELETE | `/cart/*` | 购物车 CRUD |
| POST | `/order/create` | 下单（事务：扣库存+建单+清购物车） |
| GET | `/order/list` | 订单列表（按状态，含件数与金额拆分） |
| GET | `/order/detail/:no` | 订单详情（地址快照 + 状态时间线 + 金额明细） |
| POST | `/order/pay/:no` | 模拟支付 |
| POST | `/order/cancel/:no` | 取消（带取消原因，恢复库存） |
| POST | `/order/confirm/:no` | 确认收货 |
| POST | `/order/aftersale/:no` | 申请售后（带原因/描述/类型） |
| GET/POST/PUT/DELETE | `/address/*` | 收货地址 CRUD |
| GET/POST | `/coupon/list` `/coupon/claim/:id` | 优惠券领取 |

统一返回：`{ code: 0, message: 'ok', data: {} }`，错误码 `401` 未登录 / `400` 参数错误 / `500` 服务错。

## 六、与课程设计要求的对应关系

- ✅ 主题明确（社区生鲜配送，生活服务类）
- ✅ 首页 + ≥5 功能子页（实际 13 个功能页）
- ✅ 用户系统（账号密码/手机号注册登录、资料编辑、手机号绑定）
- ✅ 核心交易（商品/购物车/订单/支付状态机）
- ✅ 订单闭环（列表 → 详情 → 状态流转，含地址快照与金额拆分）
- ✅ 数据管理（本地缓存 `wx.setStorage` + 后端同步）
- ✅ 交互反馈（showLoading / showToast / showModal）
- ✅ 交互效果：下拉刷新、上拉加载、滑动删除、表单校验、图片懒加载
- ✅ 目录规范（英文命名、按模块划分、apis/utils/components/images）
- ✅ 性能优化（图片懒加载、首屏接口少、骨架结构）
- ✅ **离线可视化**：商品图 / Banner / TabBar 图标 / 默认头像全部本地生成，断网也能完整演示
- ✅ 部署演示（开发者工具一键预览 + 内网穿透扫码）

## 七、本地静态资源说明

项目所有图片均为**本地生成**（Pillow 绘制 + 彩色 emoji 渲染），不依赖任何外网图片服务，断网环境下可完整演示：

| 目录 | 内容 | 生成方式 |
|------|------|----------|
| `images/goods/` | 50 张商品图（400×400） | 分类渐变底 + 柔光斑 + 居中彩色 emoji |
| `images/banner/` | 3 张 Banner（750×300） | 对角渐变 + 装饰圆 + 右侧大 emoji |
| `images/tabbar/` | 8 张 TabBar 图标（81×81） | 矢量图形绘制（房子/宫格/购物车/人像），常态 `#999` / 选中 `#07c160` |
| `images/avatars/` | 8 张可选头像（200×200） | 圆形底色 + 左上高光 + 居中彩色 emoji |
| `images/library/` | 51 张图库素材（200×200） | 各大类通用食材图（榴莲/李子/蟹…），供管理端选图 |
| `images/default-avatar.png` | 默认头像（200×200） | 浅绿圆底 + 人像剪影 |

> 生成脚本（需 `pip install pillow`）：
> - 商品图 `tools/generate-goods-images.py`：在顶部 `ITEMS` 加 `(商品id, emoji, 分类)` 后运行；
> - 头像 `tools/generate-avatars.py`：在顶部 `AVATARS` 加 `(序号, 底色, emoji)` 后运行；
> - 图库素材 `tools/generate-library-images.py`：在顶部 `LIBRARY` 加 `(分类, 名称, emoji)` 后运行，同时自动更新 `miniprogram/utils/image-library.js` 清单。

> 商品图路径由 `server/db.js` 在播种时按 id 自动注入（`/images/goods/goods-N.png`），无需在 `seed-data.js` 中手写。

## 八、接口自测（可选）

无需第三方依赖，使用 Node 内置模块即可对全部接口做端到端验证：

```bash
cd server
node app.js &                 # 先启动后端
node e2e-test.js             # 用户端：注册/账号密码登录/商品/购物车/地址/券/下单/支付/订单/401/400（18 项）
node e2e-admin.js            # 管理端/收藏/SKU 自测（17 项）
node e2e-stock.js            # 库存校验：超库存加购/改量/下单被拒 + 下单扣减 + 取消恢复（10 项）
node e2e-coupon.js           # 优惠券限量：建限量券 → A 领取成功 → B 被拒(已抢光) → 列表标记（7 项）
node e2e-service.js          # 业务闭环：取消原因 / 售后申请+管理端处理 / 反馈需求 / 用户增删改查（18 项）
```

五套脚本共 70 项，全部通过即代表前后端链路可用（脚本每次以唯一账号注册，可重复运行）。

## 九、数据库：默认 JSON / 可选 MySQL

后端**默认用 JSON 文件存储**（`server/data/`，零依赖、开箱即用，首次启动自动播种）。
如需按课程要求改用 **MySQL（Navicat Premium）**，已内置支持，**业务代码无需改动**，只切换数据层：

```bash
cd server
npm install                       # 安装 sync-mysql（同步驱动）
# 先在 Navicat 执行 mysql_schema.sql 建库建表（库名 fresh_community）

# Windows：
set MYSQL_PASSWORD=你的密码
set DB_DRIVER=mysql
node app.js
# macOS/Linux：
# DB_DRIVER=mysql MYSQL_PASSWORD=你的密码 node app.js
```

- 数据层：`server/db.js` 按环境变量 `DB_DRIVER` 自动选择 `db-mysql.js`（MySQL）或内置 JSON 实现。
- 建表脚本：`server/mysql_schema.sql`（10 张表：user/goods/cart/order/order_item/address/coupon/favorite/feedback/token）。
- 一键初始化：`npm run init:mysql`（自动建表 + 播种商品/优惠券/管理员）。
- 连接参数环境变量：`MYSQL_HOST` / `MYSQL_PORT` / `MYSQL_USER` / `MYSQL_PASSWORD` / `MYSQL_DATABASE`。

> **详细图文步骤见《交接与部署指南.md / .docx》**（含微信开发者工具导入、VS Code 启动、Navicat 建库、常见问题 FAQ）。

## 十、管理员端（新增）

社区生鲜配送系统的「运营端」已补全，前后端均带**角色鉴权**：普通用户 token 访问 `/admin/*` 返回 `403`。

### 后端
- 登录：`POST /admin/login`（账号 `admin` / 密码 `admin123`），下发带 `role: 'admin'` 的 token
- 数据看板：`GET /admin/stats`（用户数 / 商品数 / 订单数 / 成交额 GMV / 状态分布）
- 商品管理：`GET/POST/PUT/DELETE /admin/goods`（支持真实 `skus` 数组：规格名 + 单价 + 库存）
- 图片上传：`POST /admin/upload`（base64 → 存 `server/uploads/`），静态访问 `GET /api/uploads/<文件名>`；新增/编辑商品可选「相册上传」或「内置图库」（按蔬菜/水果/肉类等分类分 Tab，附商品名）
- 分类：`GET /goods/categories` 返回 **种子分类 ∪ 商品实际用到的分类**，管理端新增自定义分类后，用户端分类页自动同步
- 订单管理：`GET /admin/orders`（状态筛选）、`POST /admin/order/ship/:no`（发货）、`POST /admin/order/status/:no`（改状态）
- 售后处理：`GET /admin/aftersales`（待处理售后列表）、`POST /admin/aftersale/:no/handle`（`action=approve|reject` + `reply`；同意退款 → 订单转 `refunded` 并恢复库存）
- 用户管理：`GET /admin/users`、`PUT /admin/user/:id`（改昵称等）、`DELETE /admin/user/:id`（不可删管理员）
- 优惠券管理：`GET/POST/PUT/DELETE /admin/coupon`（新增/编辑/删除，返回 `total` 与 `claimed` 计数）
- 反馈/需求：`GET /admin/feedbacks`（按状态筛选）、`POST /admin/feedback/:id/reply`（回复用户）
- 鉴权级别：`false | 'user' | 'admin'`，由 `server/app.js` 路由表第三列声明，`db.js` 维护 `{ userId, role }` 会话

### 前端
- `miniprogram/pages/admin/*`：登录 / 看板 / 商品 / 订单 / 售后 / 用户 / 优惠券 / 反馈 共 8 个页面
- 非管理员进入任一管理页会 `reLaunch` 回登录页（角色门禁）
- 商品管理支持弹层新增/编辑；订单可发货/改状态；售后可同意退款或驳回并回复

## 十一、本次改进说明（相对评审前）

| 能力 | 评审前 | 现在 |
|------|--------|------|
| 管理员端 | ❌ 完全缺失（无后端路由、无前端页面、token 无角色） | ✅ 完整运营端 + 角色鉴权 |
| 收藏 | 📱 仅本地 `utils/favorite`（换设备丢失） | ☁️ 后端 `/favorites` 同步，前端 `apis/favorite` |
| 商品规格 | 🚫 写死 `['默认','约500g','约1kg']` 且同价（假 SKU） | ✅ 后端 `skus` 数组，按规格真实改价，详情页动态渲染 |
| 角色字段 | ❌ token 只映射 `userId` | ✅ `db.js` token 含 `role`，`publicUser` 下发 `role` |
| 多环境配置 | ❌ `config.js` 写死 `http://localhost:3000/api` | ✅ 按 `wx.getAccountInfoSync().miniProgram.envVersion` 自动切换 develop/trial/release 三套地址 |
| 请求层容错 | ❌ 无超时、无重试 | ✅ 10s 超时 + 网络失败自动重试 2 次 + `silent` 静默选项 |
| 库存校验 | ⚠️ 购物车改量/加购不比规格库存，可超卖 | ✅ 按 SKU 规格库存校验（加购/改量/下单），下单扣减 + 取消恢复，规格与商品级同步 |
| 优惠券限量 | ⚠️ 领取不校验总量、`claimed` 从不累加（券可无限领、后台计数恒为 0） | ✅ 领取校验总量并累加 `claimed`，领完置「已抢光」并禁用按钮；管理端支持删除券 |
| 登录方式 | ❌ 仅微信一键登录 | ✅ 改为账号名/手机号 + 密码登录，并支持注册（课程设计要求） |
| 售后 / 取消 | ❌ 售后、取消均无原因 | ✅ 取消需选原因；售后申请页含类型 + 原因 + 描述；详情页展示原因与处理结果 |
| 管理端处理闭环 | ❌ 售后无法处理、用户不能改删、无反馈通道 | ✅ 售后可同意退款/驳回并回复；用户可改删；新增反馈/需求处理（用户提交 → 管理端回复） |

> 未覆盖项（需你后续提供凭据/决策）：真实微信支付（`orderApi.pay` 仍为模拟，需商户号 + APIv3 密钥接入 `wx.requestPayment` 与支付回调）。

## 十二、运行与演示账号

```bash
cd server
node app.js &                 # 启动后端（含 /admin/*、/favorites、/feedback 路由）
node e2e-test.js && node e2e-admin.js && node e2e-stock.js && node e2e-coupon.js && node e2e-service.js
```

- **买家端**：微信开发者工具导入 `miniprogram/`，`config.js` 填本机地址，勾选「不校验合法域名」
  - 首次使用在登录页「注册」一个账号（账号名 + 手机号 + 密码），即可登录下单
- **管理端**：两个入口 →
  1. 「我的」页 → 点 **🛠️ 管理端登录**
  2. 用户登录页底部 → 点 **管理员登录 ›**
  然后输入 `admin / admin123`（登录页已标注演示账号）。管理端登录页也有「切换到买家端 →」可返回。
  - 开发者工具备用方式：工具栏「编译模式 → 添加编译模式」，启动页面填 `pages/admin/login` 直接进入。
- 首次启动会自动创建 `data/` 并播种（含 50 个商品，其中 12 个带真实 SKU；3 张优惠券）
- 想再添加商品：在 `server/seed-data.js` 的 `goods` 数组里加一条（含 `emoji`），并在 `miniprogram/images/goods/` 放同名编号图片，然后 `npm run sync:goods` 同步进现有数据（免清库）
