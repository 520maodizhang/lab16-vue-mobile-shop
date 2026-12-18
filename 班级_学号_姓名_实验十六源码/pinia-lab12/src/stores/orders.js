/* ============================================================================
 * 【讲解注释】stores/orders.js —— 订单 Store（个人改进④：结算与订单）
 * ----------------------------------------------------------------------------
 *  - createOrder()：用“购物车已勾选商品快照 + 金额 + 收货信息”生成订单
 *    (订单号 NO+时间戳)，插到列表最前；校验商品合法，空购物车不建单。
 *  - persist 持久化 orders(vue-shop:orders)，恢复时过滤结构不完整的订单。
 * 对应讲解：PPT 第 2 页“结算下单 → 我的订单”，讲“完整闭环”指这里。
 * ========================================================================== */
import { defineStore } from 'pinia'
import { restoreOrders } from '../utils/persistValidation.js'

// 订单 Store：保存本机订单，配合结算页形成「浏览→加购→结算→下单」完整闭环。
export const useOrderStore = defineStore('orders', {
  persist: { paths: ['orders'], sanitize: restoreOrders },
  state: () => ({ orders: [], tip: '' }),
  getters: {
    count: state => state.orders.length,
    isEmpty: state => state.orders.length === 0,
    latest: state => state.orders[0] || null
  },
  actions: {
    // 用购物车已勾选商品快照创建订单；返回订单对象，便于结算页展示下单结果。
    createOrder({ items, amount, originalAmount, coupon, receiver }) {
      if (!Array.isArray(items) || items.length === 0) {
        this.tip = '没有可结算的商品。'
        return null
      }
      const order = {
        id: `NO${Date.now()}`,
        createdAt: new Date().toLocaleString('zh-CN'),
        amount: Number(amount) || 0,
        originalAmount: Number(originalAmount) || Number(amount) || 0,
        coupon: coupon && typeof coupon === 'object'
          ? { id: coupon.id, title: coupon.title, amount: Number(coupon.amount) || 0 }
          : null,
        receiver: { ...receiver },
        items: items.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image
        })),
        status: '待发货'
      }
      this.orders.unshift(order)
      this.tip = `订单 ${order.id} 已提交。`
      return order
    }
  }
})
