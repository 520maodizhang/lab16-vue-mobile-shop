<script setup>
/* ShopView.vue —— 店铺主页：展示某商家的店招、评分与全部商品，支持排序。 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import ProductList from '../components/ProductList.vue'
import PigSticker from '../components/PigSticker.vue'
import { getProducts } from '../api/products.js'
import { useCartStore } from '../stores/cart.js'
import { useFavoriteStore } from '../stores/favorites.js'

const route = useRoute()
const router = useRouter()
const cartStore = useCartStore()
const favoriteStore = useFavoriteStore()

const seller = computed(() => decodeURIComponent(String(route.params.seller || '')))
const products = ref([])
const loading = ref(true)
const sortBy = ref('default')

const sortOptions = [
  { text: '综合排序', value: 'default' },
  { text: '销量优先', value: 'sales-desc' },
  { text: '价格从低到高', value: 'price-asc' },
  { text: '价格从高到低', value: 'price-desc' },
  { text: '评分优先', value: 'rating-desc' }
]

const sorted = computed(() => {
  const list = [...products.value]
  if (sortBy.value === 'sales-desc') list.sort((a, b) => (b.sales || 0) - (a.sales || 0))
  else if (sortBy.value === 'price-asc') list.sort((a, b) => a.price - b.price)
  else if (sortBy.value === 'price-desc') list.sort((a, b) => b.price - a.price)
  else if (sortBy.value === 'rating-desc') list.sort((a, b) => (b.rating || 0) - (a.rating || 0))
  return list
})

// 店铺统计
const totalSales = computed(() => products.value.reduce((s, p) => s + (p.sales || 0), 0))
const avgRating = computed(() => {
  if (!products.value.length) return '—'
  return (products.value.reduce((s, p) => s + (p.rating || 0), 0) / products.value.length).toFixed(1)
})
const brandCount = computed(() => new Set(products.value.map(p => p.brand)).size)

// 店招配色：按商家名哈希取一个主题色
const themeColor = computed(() => {
  const colors = ['#ff4d6d', '#ff8a3d', '#7b61ff', '#00b8a9', '#ff6f91', '#f5a623']
  let h = 0
  for (const ch of seller.value) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return colors[h % colors.length]
})

async function load() {
  loading.value = true
  try {
    const data = await getProducts({ seller: seller.value })
    products.value = data.list
  } catch {
    products.value = []
  } finally {
    loading.value = false
  }
}

function addToCart(product) {
  const ok = cartStore.addProduct(product)
  showToast({ message: cartStore.tip, type: ok ? 'success' : 'fail' })
}
function toggleFavorite(product) {
  const ok = favoriteStore.toggle(product)
  showToast({ message: favoriteStore.tip, type: ok ? 'success' : 'text' })
}
function goBack() { router.back() }

watch(seller, load)
onMounted(load)
</script>

<template>
  <section class="page-body shop-page">
    <!-- 店招 -->
    <div class="shop-hero" :style="{ background: `linear-gradient(135deg, ${themeColor}, ${themeColor}cc)` }">
      <button class="shop-back" @click="goBack">‹ 返回</button>
      <div class="shop-avatar">🏪</div>
      <div class="shop-title">{{ seller }}</div>
      <div class="shop-badge">🐷 猪猪严选认证店铺</div>
    </div>

    <!-- 店铺数据 -->
    <div class="shop-stats">
      <div class="stat"><b>{{ products.length }}</b><span>全部商品</span></div>
      <div class="stat"><b>{{ brandCount }}</b><span>经营品牌</span></div>
      <div class="stat"><b>{{ avgRating }}</b><span>店铺评分</span></div>
      <div class="stat"><b>{{ totalSales > 9999 ? (totalSales/10000).toFixed(1) + '万' : totalSales }}</b><span>累计销量</span></div>
    </div>

    <!-- 排序 -->
    <div class="shop-sort">
      <van-dropdown-menu active-color="#ff3b5c">
        <van-dropdown-item v-model="sortBy" :options="sortOptions" title="排序" />
      </van-dropdown-menu>
    </div>

    <div v-if="loading" class="state-block">
      <van-loading size="22" vertical color="#ff3b5c">🐷 正在进店盘点…</van-loading>
    </div>
    <div v-else-if="sorted.length" class="shop-goods-head">
      <span>店内商品 · {{ sorted.length }} 件</span>
    </div>
    <ProductList
      v-if="!loading && sorted.length"
      :products="sorted"
      @add-to-cart="addToCart"
      @toggle-favorite="toggleFavorite"
    />
    <div v-else-if="!loading" class="empty-pig">
      <PigSticker type="sad" :size="88" />
      <p>这家店铺暂时没有商品</p>
    </div>
    <p class="feedback-tip">{{ cartStore.tip || '点商品卡上的店铺名可进入对应店铺。' }}</p>
  </section>
</template>
