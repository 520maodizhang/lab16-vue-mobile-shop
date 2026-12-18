<script setup>
/* BrandsView.vue —— 品牌馆：按销量/好评/商品数聚合展示品牌，点击进入品牌商品列表。 */
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getProducts } from '../api/products.js'
import PigSticker from '../components/PigSticker.vue'

const router = useRouter()
const products = ref([])
const loading = ref(true)
const sortBy = ref('sales')
const search = ref('')

const sortOptions = [
  { text: '按热度', value: 'sales' },
  { text: '按好评', value: 'rating' },
  { text: '按商品数', value: 'count' },
  { text: '名称排序', value: 'name' }
]

// 按品牌聚合
const brandList = computed(() => {
  const map = {}
  for (const p of products.value) {
    const name = p.brand || '其他'
    if (!map[name]) map[name] = { name, count: 0, sales: 0, ratingSum: 0, sample: p.image, cats: new Set() }
    const b = map[name]
    b.count++
    b.sales += p.sales || 0
    b.ratingSum += p.rating || 0
    b.cats.add(p.category)
  }
  let list = Object.values(map).map(b => ({
    ...b,
    rating: b.count ? b.ratingSum / b.count : 0,
    catText: [...b.cats].join('·')
  }))
  if (search.value) {
    const q = search.value.trim().toLowerCase()
    list = list.filter(b => b.name.toLowerCase().includes(q))
  }
  if (sortBy.value === 'rating') list.sort((a, b) => b.rating - a.rating)
  else if (sortBy.value === 'count') list.sort((a, b) => b.count - a.count)
  else if (sortBy.value === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'zh'))
  else list.sort((a, b) => b.sales - a.sales)
  return list
})

// 品牌 logo 配色
function brandColor(name) {
  const colors = ['#ff4d6d','#ff8a3d','#7b61ff','#00b8a9','#ff6f91','#3b82f6','#f5a623','#10b981']
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return colors[h % colors.length]
}
function initial(name) {
  const m = name.match(/[A-Za-z]/)
  return (m ? m[0] : name[0] || '猪').toUpperCase()
}
function goBrand(name) {
  router.push({ path: '/products', query: { brand: name } })
}

onMounted(async () => {
  try {
    const data = await getProducts()
    products.value = data.list
  } catch {
    products.value = []
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="page-body brands-page">
    <div class="brands-hero">
      <PigSticker type="cute" :size="52" />
      <div>
        <h2>🏷️ 猪猪品牌馆</h2>
        <p>{{ brandList.length }} 个品牌 · 正品严选</p>
      </div>
    </div>

    <div class="brands-search">
      <van-search v-model="search" shape="round" placeholder="🔍 搜品牌名" background="transparent" />
    </div>

    <div class="brands-sort">
      <van-dropdown-menu active-color="#ff3b5c">
        <van-dropdown-item v-model="sortBy" :options="sortOptions" title="排序" />
      </van-dropdown-menu>
    </div>

    <div v-if="loading" class="state-block">
      <van-loading size="22" vertical color="#ff3b5c">🐷 正在整理品牌…</van-loading>
    </div>
    <div v-else-if="brandList.length" class="brand-grid">
      <div v-for="b in brandList" :key="b.name" class="brand-card" @click="goBrand(b.name)">
        <div class="brand-logo" :style="{ background: brandColor(b.name) }">{{ initial(b.name) }}</div>
        <div class="brand-info">
          <div class="brand-name">{{ b.name }}</div>
          <div class="brand-cat">{{ b.catText }}</div>
          <div class="brand-meta">
            <span>{{ b.count }} 件</span>
            <span class="brand-rating">⭐ {{ b.rating.toFixed(1) }}</span>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="empty-pig">
      <PigSticker type="wow" :size="88" />
      <p>没有找到相关品牌</p>
    </div>
  </section>
</template>
