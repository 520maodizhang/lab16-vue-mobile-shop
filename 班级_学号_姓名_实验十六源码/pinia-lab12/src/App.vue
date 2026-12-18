<script setup>
/* ============================================================================
 * App.vue —— 页面外壳（猪猪严选）
 * ----------------------------------------------------------------------------
 *  - 顶部品牌头：猪猪 Logo + 店铺名 + 登录/退出入口（退出二次确认）。
 *  - 悬浮搜索框：点击进入商品列表。
 *  - 中间 <RouterView>：渲染各页面（带切换动画）。
 *  - 底部 tabbar：五个入口，emoji 图标 + 角标（购物车件数 / 收藏数）。
 *  逻辑与原来完全一致，仅视觉主题化。
 * ========================================================================== */
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { useUserStore } from './stores/user.js'
import { useCartStore } from './stores/cart.js'
import { useFavoriteStore } from './stores/favorites.js'
import AuthGate from './components/AuthGate.vue'
import { openAuthGate } from './utils/authGate.js'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const cartStore = useCartStore()
const favoriteStore = useFavoriteStore()

const username = computed(() => userStore.username)
const cartCount = computed(() => cartStore.totalCount)
const favoriteCount = computed(() => favoriteStore.count)

const tabs = [
  { name: 'home', to: '/', text: '首页', icon: '🐷' },
  { name: 'products', to: '/products', text: '逛逛', icon: '🎁' },
  { name: 'category', to: '/category', text: '分类', icon: '🗂️' },
  { name: 'cart', to: '/cart', text: '购物车', icon: '🛒' },
  { name: 'profile', to: '/profile', text: '我的', icon: '🐽' }
]

function badgeFor(name) {
  if (name === 'cart' && cartCount.value) return cartCount.value
  if (name === 'profile' && favoriteCount.value) return favoriteCount.value
  return ''
}

function goSearch() {
  router.push('/products')
}
function goLogin() {
  openAuthGate(route.meta.requiresAuth ? route.fullPath : '')
}
function goAccount() {
  if (username.value) router.push('/profile')
  else goLogin()
}

async function handleLogout() {
  try {
    await showConfirmDialog({ title: '退出登录', message: '退出后猪猪会清空购物车并清除登录状态，确定继续吗？' })
  } catch {
    return
  }
  userStore.logout()
  showToast('已退出登录，购物车已清空')
  if (route.meta.requiresAuth) router.replace('/')
}
</script>

<template>
  <div class="shop-page">
    <!-- 品牌头 -->
    <header class="brand-header">
      <div class="brand-top">
        <div class="brand-logo"><img src="/pig-logo.svg" alt="猪猪严选"></div>
        <div class="brand-title">
          <span class="name">猪猪严选</span>
          <span class="slogan">PIGGY PICK · 宝藏小店</span>
        </div>
        <div class="brand-account" @click="username ? handleLogout() : goAccount()">
          <span class="avatar">{{ username ? '🐷' : '🐽' }}</span>
          <span class="nick">{{ username || '登录' }}</span>
        </div>
      </div>
    </header>

    <!-- 悬浮搜索 -->
    <div class="header-search" @click="goSearch">
      <span class="search-emoji">🐷</span>
      <span class="search-text">猪猪好物搜一搜，9.9 包邮带回家</span>
      <button class="search-go">搜索</button>
    </div>

    <RouterView v-slot="{ Component, route: currentRoute }">
      <Transition name="route-fade" mode="out-in">
        <component :is="Component" :key="currentRoute.fullPath" />
      </Transition>
    </RouterView>

    <!-- 未登录访问受限页时弹出的注册/登录面板 -->
    <AuthGate />

    <!-- 固定底部导航 -->
    <van-tabbar
      route fixed placeholder safe-area-inset-bottom
      class="shop-tabbar"
      active-color="#ff3b5c" inactive-color="#a08a90"
    >
      <van-tabbar-item
        v-for="tab in tabs"
        :key="tab.name"
        :to="tab.to"
        :badge="badgeFor(tab.name)"
      >
        <template #icon><span class="tab-emoji">{{ tab.icon }}</span></template>
        {{ tab.text }}
      </van-tabbar-item>
    </van-tabbar>
  </div>
</template>
