# 社区生鲜配送系统 — 接口契约与数据结构（单源事实）

> 前后端共同依据。后端 Agent 必须严格按此实现；前端代码必须严格按此调用。

## 0. 通用约定
- Base URL（开发）：`http://localhost:3000/api`
- 请求头：`Content-Type: application/json`，登录后带 `Authorization: Bearer <token>`
- 统一返回：
  ```json
  { "code": 0, "message": "ok", "data": {} }
  ```
- 错误码：`0` 成功；`401` 未登录；`403` 无权限；`400` 参数错误；`500` 服务器错误
- 分页参数：`page`（默认1）、`pageSize`（默认10）

## 1. 用户 user
- `POST /user/login`  body:`{code}` → 返回 `{token, userInfo:{id,nickname,avatarUrl,phone}}`
  - 说明：用 `code` 模拟微信 openid（后端随机生成/复用，无需真实 wx.login）。首次自动建用户。
- `GET /user/profile`  (需登录) → `{id,nickname,avatarUrl,phone}`
- `PUT /user/profile`  (需登录) body:`{nickname,avatarUrl,gender,birthday}` → 更新后 userInfo
- `POST /user/bindPhone` (需登录) body:`{phone}` → 绑定手机号

## 2. 商品 goods
- `GET /goods/categories` → 分类数组 `["蔬菜","水果","肉类","蛋奶","水产","粮油"]`
- `GET /goods/list?category=&keyword=&sort=price_asc|price_desc|sales_desc&page=&pageSize=` → `{list:[{id,name,category,price,stock,image,description,isRecommend,sales}],total}`
- `GET /goods/detail/:id` → 商品对象（含 `specs` 示例字段可选）
- `GET /goods/recommend` → 推荐商品数组（isRecommend=1）

## 3. 购物车 cart
- `GET /cart/list` (登录) → `[{id,goodsId,goodsName,image,price,spec,quantity,selected}]`
- `POST /cart/add` (登录) body:`{goodsId,quantity,spec}` → 成功
- `PUT /cart/update` (登录) body:`{id,quantity,selected}` → 成功
- `DELETE /cart/delete/:id` (登录) → 成功
- `POST /cart/checkout` (登录) body:`{ids:[...]}` → 返回待结算项数组（供订单确认页用，也可前端本地组装）

## 4. 订单 order
- `POST /order/create` (登录) body:`{items:[{goodsId,quantity,spec}],addressId,couponId,remark,deliveryTime}` → `{orderNo,totalAmount}`
  - 后端事务：扣库存、建 order + order_item、清购物车对应项、状态 `pending_payment`
- `GET /order/list?status=` (登录) status∈`all|pending_payment|paid|shipped|completed|after_sale` → `[{orderNo,totalAmount,status,items:[{goodsName,image,price,quantity}],createdAt}]`
- `POST /order/pay/:orderNo` (登录) → 状态 `paid`（模拟支付成功）
- `POST /order/cancel/:orderNo` (登录) → 状态 `cancelled`（恢复库存）
- `POST /order/confirm/:orderNo` (登录) → `paid`→`completed`
- `POST /order/aftersale/:orderNo` (登录) → `completed`→`after_sale`

## 5. 地址 address
- `GET /address/list` (登录) → `[{id,receiver,phone,region,detail,isDefault}]`
- `POST /address` (登录) body:`{receiver,phone,region,detail,isDefault}` → 新建
- `PUT /address/:id` (登录) body 同 POST → 更新
- `DELETE /address/:id` (登录) → 删除
- 设默认：当 `isDefault=true` 时，其他地址 `isDefault` 置 0

## 6. 优惠券 coupon
- `GET /coupon/list` (登录) → `[{id,name,amount,threshold,claimed}]`（claimed 表示当前用户是否已领）
- `POST /coupon/claim/:id` (登录) → 每人限领一次

## 7. 数据层要求
- 数据持久化到 `server/data/*.json`（users/goods/carts/orders/order_items/addresses/coupons）
- 订单号生成：`'XS' + Date.now() + 4位随机`
- 提供 `server/mysql_schema.sql` 供切换到 MySQL 参考

## 8. 前端目录
```
miniprogram/
  app.js  app.json  app.wxss  project.config.json  sitemap.json
  pages/  components/  apis/  utils/  images/
```
- apis/request.js：封装 wx.request，自动注入 baseURL（全局 config）与 token，统一解析 `{code,message,data}`，401 跳登录
- 全局配置：miniprogram/config.js 导出 `{ baseUrl: 'http://localhost:3000/api' }`
