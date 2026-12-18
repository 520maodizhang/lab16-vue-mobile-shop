<script setup>
/* 【讲解注释】views/CheckoutView.vue —— 结算确认页（个人改进④ + 优惠券抵扣）
 *  - 读购物车“已勾选”商品做清单与应付金额；收货信息做非空校验。
 *  - ★ 优惠券：进入时拉取我的券包，按门槛筛出可用券，选中后抵扣，下单成功后核销。
 *  - 提交 → ordersStore.createOrder(快照，含用券信息) → cartStore.removeSelected()
 *    → 核销券 → 页内切到“下单成功”视图。 */
import { computed, onMounted, reactive, ref } from 'vue'
import { showToast } from 'vant'
import { useCartStore } from '../stores/cart.js'
import { useOrderStore } from '../stores/orders.js'
import { useUserStore } from '../stores/user.js'
import { useCouponStore } from '../stores/coupons.js'
import PigSticker from '../components/PigSticker.vue'

const cartStore = useCartStore()
const orderStore = useOrderStore()
const userStore = useUserStore()
const couponStore = useCouponStore()

const items = computed(() => cartStore.selectedItems)
const amount = computed(() => cartStore.selectedAmount)
const count = computed(() => cartStore.selectedCount)

// 券选择：可用券按门槛筛出，可不选（value 为空表示不使用）。
const showCoupon = ref(false)
const selectedCouponId = ref('')
const availableCoupons = computed(() => couponStore.availableCoupons(amount.value))
const selectedCoupon = computed(() => availableCoupons.value.find(c => c.id === selectedCouponId.value) || null)
const discount = computed(() => selectedCoupon.value ? Math.min(selectedCoupon.value.amount, amount.value) : 0)
const payable = computed(() => Math.max(0, Math.round((amount.value - discount.value) * 100) / 100))

// 下单成功后保存订单快照，用于在页面内切换到「下单成功」视图。
const submitted = reactive({ order: null })
const form = reactive({
  name: userStore.username || '演示用户',
  phone: '13800138000',
  address: '北京市海淀区示例路 1 号'
})

function subtotal(item) {
  return (Math.round(item.price * 100) * item.quantity / 100).toFixed(2)
}

function chooseCoupon(coupon) {
  selectedCouponId.value = coupon.id
  showCoupon.value = false
}

function clearCoupon() {
  selectedCouponId.value = ''
  showCoupon.value = false
}

async function submit() {
  if (items.value.length === 0) {
    showToast('没有可结算的商品。')
    return
  }
  if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
    showToast('请填写完整的收货信息。')
    return
  }
  const coupon = selectedCoupon.value
  const order = orderStore.createOrder({
    items: items.value,
    amount: payable.value,
    originalAmount: amount.value,
    coupon: coupon ? { id: coupon.id, title: coupon.title, amount: coupon.amount } : null,
    receiver: { name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim() }
  })
  if (!order) {
    showToast(orderStore.tip)
    return
  }
  // 先记住订单金额：清空购物车会让 amount 变 0，核销校验要用下单时的金额。
  const paidOriginAmount = amount.value
  cartStore.removeSelected()
  if (coupon) await couponStore.use(coupon.id, paidOriginAmount)
  submitted.order = order
  showToast(orderStore.tip)
}

onMounted(() => couponStore.refresh(userStore.isLoggedIn))
</script>

<template>
  <section class="page-body">
    <!-- 下单成功视图 -->
    <div v-if="submitted.order" class="checkout-success">
      <PigSticker type="real6" :size="92" />
      <h2>下单成功！猪猪开心</h2>
      <p class="order-no">订单号：{{ submitted.order.id }}</p>
      <p class="order-meta">应付 ￥{{ submitted.order.amount.toFixed(2) }} · {{ submitted.order.status }}</p>
      <p v-if="submitted.order.coupon" class="order-coupon-hit">🎟️ 已用券省 ￥{{ submitted.order.coupon.amount }}</p>
      <div class="checkout-success-actions">
        <RouterLink to="/orders"><van-button round type="primary">查看我的订单</van-button></RouterLink>
        <RouterLink to="/products"><van-button round plain>继续购物</van-button></RouterLink>
      </div>
    </div>

    <!-- 没有勾选商品 -->
    <van-empty v-else-if="items.length === 0" image="search" description="没有勾选任何商品，无法结算">
      <RouterLink to="/cart"><van-button round type="primary" size="small">返回购物车</van-button></RouterLink>
    </van-empty>

    <!-- 确认订单 -->
    <template v-else>
      <van-cell-group inset title="收货信息">
        <van-field v-model="form.name" label="收货人" placeholder="请输入收货人" maxlength="20" clearable />
        <van-field v-model="form.phone" label="手机号" type="tel" placeholder="请输入手机号" maxlength="11" clearable />
        <van-field v-model="form.address" label="地址" placeholder="请输入收货地址" maxlength="60" clearable />
      </van-cell-group>

      <van-cell-group inset title="商品清单">
        <van-cell
          v-for="item in items"
          :key="item.id"
          :title="item.name"
          :label="`￥${item.price.toFixed(2)} × ${item.quantity}`"
          :value="`￥${subtotal(item)}`"
        />
      </van-cell-group>

      <!-- 优惠券选择 -->
      <van-cell-group inset title="🎟️ 优惠券">
        <van-cell
          is-link
          :title="selectedCoupon ? selectedCoupon.title : (availableCoupons.length ? `有 ${availableCoupons.length} 张券可用` : '暂无可用券')"
          :value="selectedCoupon ? `-￥${discount.toFixed(2)}` : '不使用'"
          @click="showCoupon = true"
        />
      </van-cell-group>

      <section class="summary-panel summary-panel-3">
        <div class="summary-item"><span class="summary-value">{{ items.length }}</span><span class="summary-label">商品种类</span></div>
        <div class="summary-item"><span class="summary-value">￥{{ amount.toFixed(2) }}</span><span class="summary-label">商品金额</span></div>
        <div class="summary-item"><span class="summary-value coupon-discount">-￥{{ discount.toFixed(2) }}</span><span class="summary-label">券抵扣</span></div>
      </section>
      <p class="payable-line">应付金额 <strong>￥{{ payable.toFixed(2) }}</strong></p>

      <div class="form-actions">
        <van-button type="primary" block @click="submit">提交订单（￥{{ payable.toFixed(2) }}）</van-button>
        <RouterLink to="/cart"><van-button plain block style="margin-top:8px">返回购物车</van-button></RouterLink>
      </div>
    </template>

    <!-- 选券弹层 -->
    <van-popup v-model:show="showCoupon" position="bottom" round class="coupon-picker">
      <div class="picker-head">
        <span>选择优惠券</span>
        <button @click="showCoupon = false">×</button>
      </div>
      <div class="picker-body">
        <div class="picker-coupon" :class="{ picked: !selectedCouponId }" @click="clearCoupon">
          <div class="picker-amount">不使用</div>
          <div class="picker-info">保持原价下单</div>
          <span v-if="!selectedCouponId" class="picker-check">✓</span>
        </div>
        <div
          v-for="c in availableCoupons" :key="c.id" class="picker-coupon"
          :class="{ picked: selectedCouponId === c.id }" @click="chooseCoupon(c)"
        >
          <div class="picker-amount"><small>¥</small>{{ c.amount }}</div>
          <div class="picker-info">{{ c.title }}<br><span>满 {{ c.threshold }} 可用</span></div>
          <span v-if="selectedCouponId === c.id" class="picker-check">✓</span>
        </div>
        <p v-if="!availableCoupons.length" class="picker-empty">当前订单暂无可用券，去领券中心看看～</p>
      </div>
      <div class="picker-foot">
        <RouterLink to="/coupons"><van-button plain size="small" @click="showCoupon = false">去领券</van-button></RouterLink>
        <van-button type="primary" size="small" @click="showCoupon = false">确定</van-button>
      </div>
    </van-popup>
  </section>
</template>
