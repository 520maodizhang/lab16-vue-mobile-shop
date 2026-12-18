<script setup>
/* 【讲解注释】components/CartItemRow.vue —— 购物车单行
 *  - ★ 勾选与数量都用“可写 computed”做双向绑定：get 读 store、set 写 store，
 *    保证界面状态永远以 Pinia 为准（这就是修复“点复选框文字变、图标不变”的关键）。
 * 对应讲解：PPT 第 6 页提到的“双向绑定修复”。 */
import { computed } from 'vue'
import { showToast } from 'vant'
import { useCartStore } from '../stores/cart.js'

const props = defineProps({ item: { type: Object, required: true } })
const cartStore = useCartStore()

// 勾选与数量都用可写计算属性做双向绑定，界面状态始终以 Store 为准。
const checked = computed({
  get: () => cartStore.isSelected(props.item.id),
  set: value => cartStore.setSelected(props.item.id, value)
})
const quantity = computed({
  get: () => props.item.quantity,
  set: value => cartStore.setQuantity(props.item.id, Number(value))
})
const subtotal = computed(() => (Math.round(props.item.price * 100) * props.item.quantity / 100).toFixed(2))

function remove() {
  cartStore.removeProduct(props.item.id)
  showToast(cartStore.tip)
}
</script>

<template>
  <van-swipe-cell>
    <li class="cart-item">
      <van-checkbox v-model="checked" shape="round" :aria-label="`勾选${item.name}`" />
      <van-image :src="item.image" :alt="item.name" fit="cover" width="76" height="76" radius="8" />
      <div class="cart-item-body">
        <h3 class="cart-item-name">{{ item.name }}</h3>
        <p class="cart-item-meta">单价 ￥{{ item.price.toFixed(2) }} · 库存 {{ item.stock }}</p>
        <p class="cart-item-subtotal">小计 ￥{{ subtotal }}</p>
        <van-stepper v-model="quantity" :min="1" :max="item.stock" integer theme="round" button-size="22" />
      </div>
    </li>
    <template #right>
      <van-button square type="danger" text="删除" class="swipe-delete" @click="remove" />
    </template>
  </van-swipe-cell>
</template>
