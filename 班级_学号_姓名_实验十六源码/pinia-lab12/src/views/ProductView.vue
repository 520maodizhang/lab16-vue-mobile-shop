<script setup>
/* ============================================================================
 * 【讲解注释】views/ProductView.vue —— 商品列表页（逻辑最密集）
 * ----------------------------------------------------------------------------
 *  - filters：关键词/分类/价格区间；watch 变化 → scheduleLoad(320ms 防抖) 再请求。
 *  - 价格校验：最低>最高时只提示、不发请求、保留上次结果。
 *  - ★ 排序 displayList：对返回结果做前端排序(价格升降/库存)，不影响统计。
 *  - 搜索历史：仅在“显式搜索(回车/查询)”时记录，点历史可复用。
 *  - 三态：loading / error(可重试) / isEmpty(空状态可重置)，由 productStore 的 getter 驱动。
 * 对应讲解：PPT 第 3 页“商品列表”。
 * ========================================================================== */
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { showToast } from 'vant'
import ProductList from '../components/ProductList.vue'
import ProductSummary from '../components/ProductSummary.vue'
import { useProductStore } from '../stores/products.js'
import { useCartStore } from '../stores/cart.js'
import { useFavoriteStore } from '../stores/favorites.js'
import { validatePriceRange } from '../utils/priceRange.js'
import { getSearchHistory, addSearchHistory, clearSearchHistory } from '../utils/searchHistory.js'

const route = useRoute()
const productStore = useProductStore()
const cartStore = useCartStore()
const favoriteStore = useFavoriteStore()

const filters = reactive({
  keyword: '',
  category: '全部',
  brand: String(route.query.brand || ''),
  seller: String(route.query.seller || ''),
  minPrice: '',
  maxPrice: ''
})
// 接口场景开关：normal 正常、empty 空数据、fail 请求失败，用于验收异常反馈。
const scenario = ref('normal')
const priceError = ref('')

// 个人改进：商品排序（纯前端对返回结果排序，不影响统计）。
const sortBy = ref('default')
const sortOptions = [
  { text: '默认排序', value: 'default' },
  { text: '价格从低到高', value: 'price-asc' },
  { text: '价格从高到低', value: 'price-desc' },
  { text: '库存从少到多', value: 'stock-asc' }
]
const displayList = computed(() => {
  const list = [...productStore.list]
  if (sortBy.value === 'price-asc') list.sort((a, b) => a.price - b.price)
  else if (sortBy.value === 'price-desc') list.sort((a, b) => b.price - a.price)
  else if (sortBy.value === 'stock-asc') list.sort((a, b) => a.stock - b.stock)
  return list
})

// 个人改进：搜索历史（保存在本机，最多 8 条）。
const searchHistory = ref(getSearchHistory())

const scenarios = [
  { text: '正常', value: 'normal' },
  { text: '空数据', value: 'empty' },
  { text: '请求失败', value: 'fail' }
]
const categoryOptions = computed(() => [
  { text: '全部分类', value: '全部' },
  ...productStore.categories.map(category => ({ text: category, value: category }))
])
const brandOptions = computed(() => [
  { text: '全部品牌', value: '' },
  ...productStore.brands.map(b => ({ text: b, value: b }))
])
const sellerOptions = computed(() => [
  { text: '全部商家', value: '' },
  ...productStore.sellers.map(s => ({ text: s, value: s }))
])

let timer = null
function scheduleLoad() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(load, 320)
}

// 最低价高于最高价时不发请求，只提示并保留上一次结果。
async function load() {
  priceError.value = validatePriceRange(filters.minPrice, filters.maxPrice)
  if (priceError.value) return
  await productStore.load({
    keyword: filters.keyword.trim(),
    category: filters.category === '全部' ? '' : filters.category,
    brand: filters.brand,
    seller: filters.seller,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    simulate: scenario.value
  })
}

// 仅在显式搜索（回车 / 点“查询”）时记录关键词，避免输入过程产生碎片历史。
function recordKeyword() {
  const keyword = filters.keyword.trim()
  if (keyword) searchHistory.value = addSearchHistory(keyword)
}
function handleSearch() {
  recordKeyword()
  load()
}
function handleQuery() {
  recordKeyword()
  load()
}
function applyKeyword(keyword) {
  filters.keyword = keyword
}
function clearHistory() {
  searchHistory.value = clearSearchHistory()
}

function resetFilters() {
  filters.keyword = ''
  filters.category = '全部'
  filters.brand = ''
  filters.seller = ''
  filters.minPrice = ''
  filters.maxPrice = ''
  priceError.value = ''
  scenario.value = 'normal'
  sortBy.value = 'default'
  load()
}

function addToCart(product) {
  const success = cartStore.addProduct(product)
  showToast({ message: cartStore.tip, type: success ? 'success' : 'fail' })
}

function toggleFavorite(product) {
  const added = favoriteStore.toggle(product)
  showToast({ message: favoriteStore.tip, type: added ? 'success' : 'text' })
}

watch(() => [filters.keyword, filters.category, filters.brand, filters.seller, filters.minPrice, filters.maxPrice, scenario.value], scheduleLoad)
onMounted(() => {
  productStore.loadCategories()
  productStore.loadFacets()
  load()
})
</script>

<template>
  <section class="page-body">
    <van-search
      v-model="filters.keyword" shape="round"
      placeholder="🐷 搜商品 / 品牌 / 商家，如 索尼 / 苏宁自营"
      background="transparent" @search="handleSearch"
    />

    <!-- 分类快速筛选 -->
    <div class="filter-bar" style="padding:10px 8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:space-between">
      <span class="filter-label">🐷 逛分类</span>
      <van-tag
        v-for="c in ['全部','数码','生活','服饰','食品']" :key="c"
        round :size="'medium'" :color="filters.category === c ? '#ff3b5c' : undefined"
        :plain="filters.category !== c" class="history-tag"
        @click="filters.category = c"
      >{{ c === '全部' ? '全部好物' : c }}</van-tag>
    </div>

    <!-- 搜索历史：有记录且当前未输入关键词时显示 -->
    <div v-if="searchHistory.length && !filters.keyword" class="search-history">
      <span class="filter-label">最近搜索</span>
      <van-tag
        v-for="keyword in searchHistory"
        :key="keyword"
        round
        size="medium"
        class="history-tag"
        @click="applyKeyword(keyword)"
      >{{ keyword }}</van-tag>
      <van-icon name="delete-o" class="history-clear" @click="clearHistory" />
    </div>

    <section class="filter-bar">
      <van-dropdown-menu active-color="#ff3b5c">
        <van-dropdown-item v-model="filters.category" :options="categoryOptions" title="分类" />
        <van-dropdown-item v-model="filters.brand" :options="brandOptions" title="品牌" />
        <van-dropdown-item v-model="filters.seller" :options="sellerOptions" title="商家" />
        <van-dropdown-item v-model="sortBy" :options="sortOptions" title="排序" />
      </van-dropdown-menu>
      <div class="price-range">
        <span class="filter-label">价格</span>
        <van-field v-model="filters.minPrice" type="number" placeholder="最低价" class="price-field" />
        <span class="price-sep">–</span>
        <van-field v-model="filters.maxPrice" type="number" placeholder="最高价" class="price-field" />
        <van-button size="small" type="primary" class="query-button" @click="handleQuery">查询</van-button>
      </div>
    </section>
    <p v-if="priceError" class="price-error" role="alert">{{ priceError }}</p>

    <section class="scenario-bar">
      <span class="filter-label">接口场景</span>
      <van-button
        v-for="item in scenarios"
        :key="item.value"
        size="mini"
        :type="scenario === item.value ? 'primary' : 'default'"
        :plain="scenario !== item.value"
        @click="scenario = item.value"
      >{{ item.text }}</van-button>
    </section>

    <ProductSummary
      v-if="!productStore.loading"
      :count="productStore.resultCount"
      :price-total="productStore.priceTotal"
      :out-of-stock-count="productStore.outOfStockCount"
    />

    <div v-if="productStore.loading" class="state-block">
      <van-loading size="22" vertical color="#ff3b5c">🐷 猪猪正在搬货…</van-loading>
    </div>
    <van-empty v-else-if="productStore.error" image="error" :description="productStore.error">
      <div class="empty-actions">
        <van-button round type="primary" size="small" @click="load">重新加载</van-button>
        <van-button v-if="scenario === 'fail'" round size="small" @click="scenario = 'normal'; load()">切回正常并重试</van-button>
      </div>
    </van-empty>
    <van-empty v-else-if="productStore.isEmpty" image="search" description="没有符合当前条件的商品">
      <van-button round size="small" @click="resetFilters">重置筛选条件</van-button>
    </van-empty>
    <ProductList
      v-else
      :products="displayList"
      @add-to-cart="addToCart"
      @toggle-favorite="toggleFavorite"
    />
    <p class="feedback-tip">{{ cartStore.tip || '选择商品加入购物车后，可在底部导航进入购物车。' }}</p>
  </section>
</template>
