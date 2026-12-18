<script setup>
/* 【讲解注释】views/CartView.vue —— 购物车页
 *  - 全选复选框用“可写 computed”与 store 双向绑定（修复“界面与状态差一步”的问题）。
 *  - 勾选小计：selectedCount / selectedAmount 实时显示；未选时提示小计 ￥0.00。
 *  - “去结算”→ 跳 /checkout；“删除已选”“清空”都有确认/提示。
 * 对应讲解：PPT 第 3 页“购物车·勾选小计”。 */
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import CartItemRow from '../components/CartItemRow.vue'
import PigSticker from '../components/PigSticker.vue'
import { useCartStore } from '../stores/cart.js'

const router = useRouter()
const cartStore = useCartStore()
const { items, selectedCount, selectedAmount, selectedKindCount, totalCount, totalAmount, tip } = storeToRefs(cartStore)

// 全选复选框与 Store 双向绑定。
const allSelectedModel = computed({
  get: () => cartStore.allSelected,
  set: value => cartStore.setAllSelected(value)
})

// 个人改进二：删除已勾选商品，未勾选时给出提示而不是静默失败。
function removeSelected() {
  const success = cartStore.removeSelected()
  showToast({ message: cartStore.tip, type: success ? 'success' : 'fail' })
}

async function clearAll() {
  try {
    await showConfirmDialog({ title: '清空购物车', message: '将删除购物车全部商品，确定继续吗？' })
  } catch {
    return
  }
  cartStore.clearCart()
  showToast('购物车已清空')
}

// 个人改进④：结算改为进入结算确认页，形成完整下单闭环。
function settle() {
  if (selectedCount.value === 0) {
    showToast('请先勾选要结算的商品。')
    return
  }
  router.push('/checkout')
}
</script>

<template>
  <section class="page-body">
    <div class="cart-toolbar" v-if="items.length">
      <van-checkbox v-model="allSelectedModel" shape="round">全选</van-checkbox>
      <span class="cart-toolbar-text">已选 {{ selectedKindCount }} 种 / {{ selectedCount }} 件</span>
    </div>

    <div v-if="items.length === 0" class="empty-pig">
      <PigSticker type="real2" :size="104" />
      <p>猪猪的购物车空空的，饿肚肚啦～<br>快去挑选好物喂饱它吧！</p>
      <RouterLink to="/products"><van-button round type="primary" size="small">去挑选商品</van-button></RouterLink>
    </div>

    <div v-else class="cart-items">
      <CartItemRow v-for="item in items" :key="item.id" :item="item" />
    </div>

    <section v-if="items.length" class="summary-panel">
      <div class="summary-item"><span class="summary-value">{{ items.length }}</span><span class="summary-label">商品种类</span></div>
      <div class="summary-item"><span class="summary-value">{{ totalCount }}</span><span class="summary-label">全部数量</span></div>
      <div class="summary-item"><span class="summary-value">￥{{ totalAmount.toFixed(2) }}</span><span class="summary-label">全部金额</span></div>
    </section>

    <section v-if="items.length" class="selected-bar">
      <p>已勾选 <strong>{{ selectedCount }}</strong> 件，合计 <strong class="selected-amount">￥{{ selectedAmount.toFixed(2) }}</strong></p>
      <p v-if="selectedCount === 0" class="hint-text">未勾选商品时，小计为 ￥0.00。</p>
    </section>

    <div v-if="items.length" class="cart-actions">
      <van-button type="primary" block icon="shopping-cart-o" @click="settle">🐷 去结算（{{ selectedCount }} 件）</van-button>
      <van-button plain type="danger" block :disabled="selectedCount === 0" @click="removeSelected">删除已选</van-button>
      <van-button plain block @click="clearAll">清空购物车</van-button>
    </div>
    <p class="feedback-tip">{{ tip || '请选择商品加入购物车。' }}</p>
  </section>
</template>
