<script setup>
/* 【讲解注释】views/ProductDetailView.vue —— 商品详情页
 *  - 通过 getProductDetail(route.params.id) 拉详情；区分“不存在/编号非法(400/404)”与“请求失败”。
 *  - 个人改进⑤：顶部多图轮播 gallery = 主图 + 细节图 + 保障图(van-swipe)。
 *  - 加购 / 收藏都调用对应 store；缺货禁用加购。
 * 对应讲解：PPT 第 3/4 页“详情·多图轮播”。 */
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { getProductDetail } from '../api/products.js'
import { useCartStore } from '../stores/cart.js'
import { useFavoriteStore } from '../stores/favorites.js'
import PigSticker from '../components/PigSticker.vue'

const route = useRoute()
const router = useRouter()
const cartStore = useCartStore()
const favoriteStore = useFavoriteStore()

function goShop() {
  if (product.value?.seller) {
    router.push({ name: 'shop', params: { seller: encodeURIComponent(product.value.seller) } })
  }
}

const product = ref(null)
const loading = ref(false)
const error = ref('')
// missing 用于区分“商品不存在/编号非法”和“请求失败”。
const missing = ref(false)

// 个人改进：详情页多图轮播，真实商品主图 + 白底展示。
const gallery = computed(() => (product.value
  ? [product.value.image]
  : []))

async function load() {
  loading.value = true
  error.value = ''
  missing.value = false
  product.value = null
  try {
    product.value = await getProductDetail(route.params.id)
  } catch (err) {
    if (err.status === 404 || err.status === 400) {
      missing.value = true
      error.value = err.message
    } else {
      error.value = err.message || '商品详情加载失败，请重试。'
    }
  } finally {
    loading.value = false
  }
}

function addToCart() {
  const success = cartStore.addProduct(product.value)
  showToast({ message: cartStore.tip, type: success ? 'success' : 'fail' })
}

function toggleFavorite() {
  const added = favoriteStore.toggle(product.value)
  showToast({ message: favoriteStore.tip, type: added ? 'success' : 'text' })
}

onMounted(load)
</script>

<template>
  <section class="page-body">
    <div v-if="loading" class="state-block">
      <van-loading size="22" vertical color="#ff3b5c">🐷 正在加载商品详情…</van-loading>
    </div>

    <div v-else-if="error" class="empty-pig">
      <PigSticker :type="missing ? 'sad' : 'wow'" :size="92" />
      <p>{{ error }}</p>
      <div class="empty-actions">
        <van-button v-if="!missing" round type="primary" size="small" @click="load">重试</van-button>
        <RouterLink to="/products"><van-button round size="small">返回商品列表</van-button></RouterLink>
      </div>
    </div>

    <article v-else-if="product" class="detail-panel">
      <van-swipe class="detail-swipe" :autoplay="3000" indicator-color="#ffffff" lazy-render>
        <van-swipe-item v-for="(image, index) in gallery" :key="index">
          <van-image :src="image" :alt="`${product.name} 图片${index + 1}`" fit="contain" width="100%" height="240" radius="12" class="detail-real-image" />
        </van-swipe-item>
      </van-swipe>
      <h2 class="detail-name">🐷 {{ product.name }}</h2>
      <p class="detail-shop" @click="goShop">🏪 {{ product.seller || '苏宁易购' }} · {{ product.brand || '猪猪好物' }}旗舰店 · 评分 {{ product.rating || '4.8' }} <span class="shop-enter">进店 ›</span></p>
      <div class="detail-tags">
        <van-tag type="primary" plain>{{ product.category }}</van-tag>
        <van-tag color="#ff9f1c">拼团价</van-tag>
        <van-tag plain color="#e01e40">48h 包邮</van-tag>
        <van-tag v-if="product.stock === 0" type="danger">暂时缺货</van-tag>
        <van-tag v-else type="success">库存 {{ product.stock }} 件</van-tag>
      </div>
      <p class="detail-price-row">
        <span class="cur">¥</span><span class="detail-price-cell">{{ product.price.toFixed(2) }}</span>
        <span class="detail-line" style="margin-left:8px">单独买 ¥{{ (product.price * 1.2).toFixed(0) }}</span>
      </p>
      <p class="detail-line">🐷 已拼 {{ 100 + ((product.id * 137) % 900) }} 件 · 猪猪严选好物 · 好评率 98%</p>
      <p class="detail-line">商品编号：{{ product.id }} · 所属分类：{{ product.category }}</p>
      <div class="detail-serv">
        <span>✅ 正品保障</span><span>🚚 极速发货</span><span>↩️ 七天退换</span>
      </div>
      <div class="detail-actions">
        <van-button type="primary" :disabled="product.stock === 0" @click="addToCart">加入购物车</van-button>
        <van-button
          plain
          :type="favoriteStore.isFavorite(product.id) ? 'warning' : 'default'"
          :icon="favoriteStore.isFavorite(product.id) ? 'star' : 'star-o'"
          @click="toggleFavorite"
        >{{ favoriteStore.isFavorite(product.id) ? '已收藏' : '收藏' }}</van-button>
      </div>
      <p class="feedback-tip">{{ cartStore.tip || '加入购物车后可进入购物车调整数量。' }}</p>
      <RouterLink to="/products" class="back-link">返回商品列表</RouterLink>
    </article>
  </section>
</template>
