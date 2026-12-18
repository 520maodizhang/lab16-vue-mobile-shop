<script setup>
/* ============================================================================
 * HomeView.vue —— 猪猪严选首页（拼多多式促销布局）
 * ----------------------------------------------------------------------------
 * 结构：公告跑马灯 → 猪猪 Banner 轮播 → 金刚区图标 → 优惠券 → 限时秒杀 → 猜你喜欢。
 * 数据通过现有 API 加载，不改动任何业务逻辑；加购沿用购物车 store。
 * ========================================================================== */
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import PigSticker from '../components/PigSticker.vue'
import { getProducts } from '../api/products.js'
import { useCartStore } from '../stores/cart.js'
import { useUserStore } from '../stores/user.js'
import { useCouponStore } from '../stores/coupons.js'
import { requestCouponLogin } from '../utils/authGate.js'

const router = useRouter()
const cartStore = useCartStore()
const userStore = useUserStore()
const couponStore = useCouponStore()
const products = ref([])
const loaded = ref(false)
const coupons = computed(() => couponStore.templates)
const claimedIds = computed(() => new Set(couponStore.mine.filter(c => c.status === 'unused').map(c => c.templateId)))

// 金刚区：图标用 emoji + 彩色底，点击跳到对应分类或搜索。
const kings = [
  { emoji: '🎧', label: '数码电子', color: '#FFE0E6', to: '/category/digital' },
  { emoji: '🥤', label: '生活好物', color: '#DFF3E8', to: '/category/life' },
  { emoji: '👕', label: '服饰鞋包', color: '#FFEBD6', to: '/category/clothes' },
  { emoji: '☕', label: '食品生鲜', color: '#F0E4F6', to: '/category/food' },
  { emoji: '🎁', label: '9.9 包邮', color: '#FFE9EC', to: '/products' },
  { emoji: '🎟️', label: '领券中心', color: '#FFE0F0', to: '/coupons' },
  { emoji: '❤️', label: '我的收藏', color: '#FFE4EC', to: '/favorites' },
  { emoji: '🛒', label: '购物车', color: '#E4ECFB', to: '/cart' },
  { emoji: '📦', label: '我的订单', color: '#EDE8FB', to: '/orders' },
  { emoji: '🏷️', label: '品牌馆', color: '#FFE0F0', to: '/brands' }
]

const banners = [
  { img: '/banner.svg' },
  { img: '/gallery-service.svg' },
  { img: '/gallery-detail.svg' }
]

// 秒杀倒计时（纯展示，随页面时间跳动）
const secondsLeft = ref(3599)
const countdown = computed(() => {
  const h = String(Math.floor(secondsLeft.value / 3600)).padStart(2, '0')
  const m = String(Math.floor((secondsLeft.value % 3600) / 60)).padStart(2, '0')
  const s = String(secondsLeft.value % 60).padStart(2, '0')
  return [h, m, s]
})
let timer = null

const flashItems = computed(() => products.value.filter(p => p.stock > 0).slice(0, 6))
const recommendItems = computed(() => products.value)

function go(path) {
  router.push(path)
}

function addToCart(product) {
  const success = cartStore.addProduct(product)
  showToast({ message: cartStore.tip, type: success ? 'success' : 'fail' })
}

// 领券：游客先弹注册/登录（登录后自动补领），已登录直接领取。
async function claim(coupon) {
  if (!userStore.isLoggedIn) {
    requestCouponLogin(coupon.id)
    return
  }
  const ok = await couponStore.claim(coupon.id, true)
  showToast({ message: couponStore.tip, type: ok ? 'success' : 'fail' })
}
// 已拼件数：用库存反推一个稳定的展示数字，纯视觉，不影响业务。
function soldCount(product) {
  return 100 + ((product.id * 137) % 900)
}
function progress(product) {
  return Math.min(96, 45 + (soldCount(product) % 52))
}

onMounted(async () => {
  timer = setInterval(() => { secondsLeft.value = secondsLeft.value > 0 ? secondsLeft.value - 1 : 3599 }, 1000)
  couponStore.refresh(userStore.isLoggedIn)
  try {
    const data = await getProducts()
    products.value = data.list
  } catch {
    products.value = []
  } finally {
    loaded.value = true
  }
})
onUnmounted(() => { if (timer) clearInterval(timer) })
</script>

<template>
  <section class="page-body home-page">
    <!-- 公告 -->
    <div class="notice-strip reveal in">
      <span class="notice-label">🐷 猪猪播报</span>
      <span class="notice-text">全场好物 9.9 元起包邮 · 登录下单再领 50 元券</span>
      <span class="notice-emoji">📣</span>
    </div>

    <!-- Banner 轮播 -->
    <div class="home-hero reveal in">
      <div class="hero-banner">
        <van-swipe :autoplay="3500" indicator-color="#ffffff" lazy-render>
          <van-swipe-item v-for="(b, i) in banners" :key="i">
            <img :src="b.img" :alt="`猪猪促销横幅 ${i + 1}`">
          </van-swipe-item>
        </van-swipe>
        <span class="hero-float">✨ 每日上新</span>
      </div>
    </div>

    <!-- 金刚区 -->
    <nav class="kingkong reveal in">
      <div v-for="k in kings" :key="k.label" class="king-item" @click="go(k.to)">
        <div class="king-icon" :style="{ background: k.color }">{{ k.emoji }}</div>
        <span class="king-label">{{ k.label }}</span>
      </div>
    </nav>

    <!-- 优惠券 -->
    <div class="coupon-head reveal in">
      <span class="coupon-head-title">🎟️ 领券中心</span>
      <span class="coupon-head-more" @click="go('/coupons')">我的券包 ›</span>
    </div>
    <div class="coupon-row reveal in">
      <div
        v-for="c in coupons" :key="c.id" class="coupon"
        :class="{ 'coupon-claimed': claimedIds.has(c.id) }"
        @click="claim(c)"
      >
        <div class="amount"><small>¥</small>{{ c.amount }}</div>
        <div class="cond">{{ c.title }}<br>满 {{ c.threshold }} 可用</div>
        <div class="coupon-btn">{{ claimedIds.has(c.id) ? '已领' : '领取' }}</div>
      </div>
    </div>

    <!-- 限时秒杀 -->
    <section class="flash-section reveal in">
      <div class="section-head">
        <span class="title">⚡ 限时<span class="em">秒杀</span></span>
        <span class="flash-count">
          距结束 <b>{{ countdown[0] }}</b><span class="colon">:</span><b>{{ countdown[1] }}</b><span class="colon">:</span><b>{{ countdown[2] }}</b>
        </span>
        <span class="more" @click="go('/products')">更多 ›</span>
      </div>
      <div v-if="flashItems.length" class="flash-scroll">
        <div v-for="p in flashItems" :key="p.id" class="flash-item" @click="go(`/products/${p.id}`)">
          <img :src="p.image" :alt="p.name">
          <p class="fname">{{ p.name }}</p>
          <p class="fprice"><small>¥</small>{{ (p.price * 0.8).toFixed(1) }} <span class="forig">¥{{ p.price }}</span></p>
        </div>
      </div>
      <div v-else class="state-block"><van-loading size="18">猪猪正在备货…</van-loading></div>
    </section>

    <!-- 猜你喜欢 -->
    <div class="recommend-head"><span class="pig">🐷</span><span class="text">猜你喜欢</span><span class="brand-link" @click="go('/brands')">🏷️ 品牌馆 ›</span></div>

    <div v-if="loaded && recommendItems.length" class="product-grid">
      <article v-for="p in recommendItems" :key="p.id" class="product-card" :class="{ 'out-of-stock-card': p.stock === 0 }">
        <div class="card-image" @click="go(`/products/${p.id}`)">
          <img :src="p.image" :alt="p.name" loading="lazy">
          <span v-if="p.tag === '严选' || !p.tag" class="yanxuan-tag">🐷 严选</span>
          <span v-else class="yanxuan-tag tag-alt">✨ {{ p.tag }}</span>
        </div>
        <div class="card-body">
          <h3 class="card-name" @click="go(`/products/${p.id}`)">{{ p.name }}</h3>
          <p class="card-price">
            <span class="cur">¥</span><span class="num">{{ p.price.toFixed(2) }}</span>
            <span v-if="p.originalPrice" class="orig-price">¥{{ p.originalPrice.toFixed(0) }}</span>
          </p>
          <p class="card-meta">
            <span class="brand-chip">{{ p.brand || '猪猪好物' }}</span>
            <span class="shop-name" @click.stop="go('/shop/' + encodeURIComponent(p.seller || '苏宁易购'))">🏪 {{ p.seller || '苏宁易购' }} ›</span>
          </p>
          <p class="card-sold">已拼 <span class="sold-num">{{ soldCount(p) }}</span> 件</p>
          <div class="sold-bar"><div class="fill" :style="{ width: progress(p) + '%' }"></div></div>
          <div class="card-actions">
            <van-button
              class="add-btn" size="mini" type="primary"
              :disabled="p.stock === 0" icon="shopping-cart-o"
              @click="addToCart(p)"
            >{{ p.stock === 0 ? '已抢光' : '加购' }}</van-button>
          </div>
        </div>
      </article>
    </div>
    <div v-else class="state-block"><van-loading size="20" vertical color="#ff3b5c">猪猪正在挑好货…</van-loading></div>

    <!-- 表情包装饰 -->
    <div style="display:flex;justify-content:center;gap:18px;margin:24px 0 4px;align-items:center">
      <PigSticker type="real6" :size="56" />
      <PigSticker type="real2" :size="56" />
      <PigSticker type="real5" :size="56" />
    </div>
    <p class="home-foot-hint">— 猪猪严选 · 一只猪猪开的宝藏小店 🐷 —</p>
  </section>
</template>
