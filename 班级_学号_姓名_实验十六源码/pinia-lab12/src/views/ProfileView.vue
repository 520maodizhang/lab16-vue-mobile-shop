<script setup>
import { computed, onMounted } from 'vue'
import { showConfirmDialog, showToast } from 'vant'
import { useRouter } from 'vue-router'
import { useUserStore } from '../stores/user.js'
import { useCartStore } from '../stores/cart.js'
import { useFavoriteStore } from '../stores/favorites.js'
import { useOrderStore } from '../stores/orders.js'
import { useCouponStore } from '../stores/coupons.js'
import { randomPigQuote } from '../utils/pigQuotes.js'

const router = useRouter()
const userStore = useUserStore()
const cartStore = useCartStore()
const favoriteStore = useFavoriteStore()
const orderStore = useOrderStore()
const couponStore = useCouponStore()

const profile = computed(() => userStore.profile)
const username = computed(() => userStore.username)
const memberId = computed(() => `PIG-${String(profile.value?.id || 0).padStart(5, '0')}`)
const quote = randomPigQuote()
const formatDate = value => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('zh-CN')
}
const joinedAt = computed(() => formatDate(profile.value?.createdAt))
const lastLogin = computed(() => formatDate(profile.value?.lastLoginAt))
const cartCount = computed(() => cartStore.totalCount)
const favoriteCount = computed(() => favoriteStore.count)
const orderCount = computed(() => orderStore.count)
const couponCount = computed(() => couponStore.unusedCount)

onMounted(() => couponStore.refresh(userStore.isLoggedIn))

async function handleLogout() {
  try {
    await showConfirmDialog({ title: '退出登录', message: '退出后猪猪会清空购物车并清除登录状态，确定继续吗？' })
  } catch {
    return
  }
  userStore.logout()
  showToast('已退出登录')
  router.replace('/login')
}
</script>

<template>
  <section class="page-body">
    <!-- 用户卡片 -->
    <div class="profile-card">
      <div class="profile-avatar">{{ profile?.avatar || '🐷' }}</div>
      <div class="profile-info">
        <h3>{{ profile?.nickname || '猪猪访客' }}</h3>
        <p>{{ username ? `@${username} · 已登录 ${profile?.loginCount || 0} 次` : '登录解锁更多猪猪好物' }}</p>
      </div>
      <span class="profile-badge">VIP🐷</span>
    </div>

    <!-- 数据概览 -->
    <div class="profile-stats">
      <RouterLink to="/orders" class="pstat"><b>{{ orderCount }}</b><span>我的订单</span></RouterLink>
      <RouterLink to="/favorites" class="pstat"><b>{{ favoriteCount }}</b><span>我的收藏</span></RouterLink>
      <RouterLink to="/coupons" class="pstat"><b>{{ couponCount }}</b><span>可用券</span></RouterLink>
    </div>

    <van-cell-group inset title="🐷 账号资料">
      <van-cell title="昵称" :value="profile?.nickname || '—'" />
      <van-cell title="手机号" :value="profile?.phone || '未填写'" />
      <van-cell title="邮箱" :value="profile?.email || '未填写'" />
      <van-cell title="注册时间" :value="joinedAt" />
      <van-cell title="最近登录" :value="lastLogin" />
      <van-cell title="会员编号" :value="memberId" />
      <van-cell title="编辑资料" value="去修改" icon="edit" is-link to="/profile/edit" />
    </van-cell-group>

    <van-cell-group inset title="🐷 猪猪服务">
      <van-cell title="我的订单" :value="`${orderCount} 笔`" icon="orders-o" is-link to="/orders" />
      <van-cell title="🎟️ 领券中心 / 我的券包" :value="`${couponCount} 张可用`" icon="coupon-o" is-link to="/coupons" />
      <van-cell title="购物车商品数量" :value="`${cartCount} 件`" icon="shopping-cart-o" is-link to="/cart" />
      <van-cell title="收藏商品" :value="`${favoriteCount} 件`" icon="star-o" is-link to="/favorites" />
      <van-cell title="🏷️ 猪猪品牌馆" value="101 个品牌" icon="shop-o" is-link to="/brands" />
    </van-cell-group>

    <div class="form-actions">
      <van-button type="primary" block @click="handleLogout">退出登录</van-button>
    </div>
    <p class="feedback-tip">退出后购物车会清空，收藏和订单会一直为你保留～</p>
    <p class="feedback-tip">🐷 {{ quote }}</p>
  </section>
</template>
