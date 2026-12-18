<script setup>
/* 【讲解注释】components/ProductCard.vue —— 商品卡片（拼多多式）
 * 展示真实商品图/品牌/商家/价/已拼件数/库存进度；点图片或名称进详情。
 * 逻辑不变，视觉主题化为猪猪严选促销卡片。 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useFavoriteStore } from '../stores/favorites.js'

const props = defineProps({ product: { type: Object, required: true } })
const emit = defineEmits(['add-to-cart', 'toggle-favorite'])
const router = useRouter()
const favoriteStore = useFavoriteStore()

const isFavorite = computed(() => favoriteStore.isFavorite(props.product.id))
const soldCount = computed(() => props.product.sales || (100 + ((props.product.id * 137) % 900)))
const progress = computed(() => Math.min(96, 45 + (soldCount.value % 52)))
const rating = computed(() => props.product.rating || (4.5 + (props.product.id % 5) / 10))

function goDetail() {
  router.push({ name: 'product-detail', params: { id: props.product.id } })
}
function goShop(event) {
  event.stopPropagation()
  if (!props.product.seller) return
  router.push({ name: 'shop', params: { seller: encodeURIComponent(props.product.seller) } })
}
</script>

<template>
  <article class="product-card" :class="{ 'out-of-stock-card': product.stock === 0 }">
    <div class="card-image" @click="goDetail">
      <img :src="product.image" :alt="product.name" loading="lazy">
      <!-- 严选胶囊：还原截图中的粉色圆角标签 -->
      <span v-if="product.tag === '严选' || !product.tag" class="yanxuan-tag">🐷 严选</span>
      <span v-else class="yanxuan-tag tag-alt">✨ {{ product.tag }}</span>
      <van-tag v-if="product.stock === 0" class="stock-tag" type="danger">暂时缺货</van-tag>
      <van-tag v-else-if="product.stock <= 3" class="stock-tag" type="warning">仅剩 {{ product.stock }} 件</van-tag>
    </div>
    <div class="card-body">
      <h3 class="card-name" @click="goDetail">{{ product.name }}</h3>
      <p class="card-price">
        <span class="cur">¥</span><span class="num">{{ product.price.toFixed(2) }}</span>
        <span v-if="product.originalPrice" class="orig-price">¥{{ product.originalPrice.toFixed(0) }}</span>
      </p>
      <p class="card-meta">
        <span class="brand-chip">{{ product.brand || '猪猪好物' }}</span>
        <span class="shop-name" @click="goShop">🏪 {{ product.seller || '苏宁易购' }} ›</span>
      </p>
      <p class="card-sold">已拼 <span class="sold-num">{{ soldCount }}</span> 件 · 评分 {{ rating }}</p>
      <div class="sold-bar"><div class="fill" :style="{ width: progress + '%' }"></div></div>
      <div class="card-actions">
        <van-button
          class="add-btn" size="mini" type="primary" icon="shopping-cart-o"
          :disabled="product.stock === 0" @click="emit('add-to-cart', product)"
        >{{ product.stock === 0 ? '已抢光' : '加购' }}</van-button>
        <van-button
          class="fav-btn" size="mini" plain
          :type="isFavorite ? 'warning' : 'default'"
          :icon="isFavorite ? 'star' : 'star-o'"
          @click="emit('toggle-favorite', product)"
        />
      </div>
    </div>
  </article>
</template>
