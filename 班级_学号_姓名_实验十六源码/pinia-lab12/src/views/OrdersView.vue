<script setup>
/* 【讲解注释】views/OrdersView.vue —— 我的订单页
 *  - 从 ordersStore 读订单列表，展示订单号/时间/商品/金额/状态/收货信息；空状态可回商品页。
 * 对应讲解：PPT 第 2 页“我的订单”。 */
import { computed } from 'vue'
import { useOrderStore } from '../stores/orders.js'
import PigSticker from '../components/PigSticker.vue'

const orderStore = useOrderStore()
const orders = computed(() => orderStore.orders)

function totalQty(order) {
  return order.items.reduce((sum, item) => sum + item.quantity, 0)
}
</script>

<template>
  <section class="page-body">
    <van-cell-group inset>
      <van-cell title="我的订单" :value="`共 ${orderStore.count} 笔`" />
    </van-cell-group>

    <div v-if="orders.length === 0" class="empty-pig">
      <PigSticker type="real4" :size="104" />
      <p>还没有订单呢～<br>猪猪等着你的第一单哦 🍗</p>
      <RouterLink to="/products"><van-button round type="primary" size="small">去挑选商品</van-button></RouterLink>
    </div>

    <ul v-else class="order-list">
      <li v-for="order in orders" :key="order.id" class="order-card">
        <div class="order-head">
          <span class="order-id">{{ order.id }}</span>
          <van-tag type="primary" plain>{{ order.status }}</van-tag>
        </div>
        <p class="order-time">{{ order.createdAt }}</p>
        <ul class="order-items">
          <li v-for="item in order.items" :key="item.id">
            <span class="order-item-name">{{ item.name }}</span>
            <span class="order-item-price">￥{{ item.price.toFixed(2) }} × {{ item.quantity }}</span>
          </li>
        </ul>
        <p v-if="order.coupon" class="order-coupon">🎟️ {{ order.coupon.title }} 抵扣 ￥{{ order.coupon.amount }}（原价 ￥{{ order.originalAmount.toFixed(2) }}）</p>
        <div class="order-foot">
          <span>共 {{ totalQty(order) }} 件</span>
          <span class="order-amount">合计 ￥{{ order.amount.toFixed(2) }}</span>
        </div>
        <p class="order-receiver">{{ order.receiver.name }} · {{ order.receiver.phone }} · {{ order.receiver.address }}</p>
      </li>
    </ul>
  </section>
</template>
