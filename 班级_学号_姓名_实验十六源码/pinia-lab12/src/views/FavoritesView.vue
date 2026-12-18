<script setup>
/* 【讲解注释】views/FavoritesView.vue —— 收藏页（个人改进①）
 *  - 列收藏；加入购物车时按 id 回 products 取“当前”数据，避免收藏后价格变化导致加购金额过期。
 *  - 可取消收藏；空状态提示。
 * 对应讲解：PPT 第 3 页“收藏”。 */
import { computed } from 'vue'
import { showToast } from 'vant'
import { useFavoriteStore } from '../stores/favorites.js'
import { useCartStore } from '../stores/cart.js'
import { products } from '../data/products.js'
import PigSticker from '../components/PigSticker.vue'

const favoriteStore = useFavoriteStore()
const cartStore = useCartStore()
const items = computed(() => favoriteStore.items)

// 收藏记录只保存编号与展示信息，加入购物车时取当前商品数据，避免价格过期。
function findProduct(id) {
  return products.find(product => product.id === id)
}

function addToCart(item) {
  const product = findProduct(item.id)
  if (!product) {
    showToast({ message: '该商品已下架，无法加入购物车。', type: 'fail' })
    return
  }
  const success = cartStore.addProduct(product)
  showToast({ message: cartStore.tip, type: success ? 'success' : 'fail' })
}

function removeItem(item) {
  favoriteStore.remove(item.id)
  showToast(favoriteStore.tip)
}
</script>

<template>
  <section class="page-body">
    <van-cell-group inset>
      <van-cell title="我的收藏" :value="`共 ${favoriteStore.count} 件`" />
    </van-cell-group>

    <div v-if="items.length === 0" class="empty-pig">
      <PigSticker type="real3" :size="100" />
      <p>还没有收藏任何商品哦～<br>看到喜欢的就点亮小星星吧 ⭐</p>
      <RouterLink to="/products"><van-button round type="primary" size="small">去挑选商品</van-button></RouterLink>
    </div>

    <ul v-else class="favorite-list">
      <li v-for="item in items" :key="item.id" class="favorite-item">
        <RouterLink :to="{ name: 'product-detail', params: { id: item.id } }" class="favorite-link">
          <van-image :src="item.image" :alt="item.name" fit="cover" width="76" height="76" radius="8" />
          <div class="favorite-body">
            <h3>{{ item.name }}</h3>
            <p>￥{{ item.price.toFixed(2) }}</p>
          </div>
        </RouterLink>
        <div class="favorite-actions">
          <van-button size="mini" type="primary" plain @click="addToCart(item)">加入购物车</van-button>
          <van-button size="mini" plain type="danger" @click="removeItem(item)">取消收藏</van-button>
        </div>
      </li>
    </ul>
    <p class="feedback-tip">{{ favoriteStore.tip || '收藏会保存在本机，刷新后仍可查看。' }}</p>
  </section>
</template>
