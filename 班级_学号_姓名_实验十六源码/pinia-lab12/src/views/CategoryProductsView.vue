<script setup>
import { onMounted, ref } from 'vue'
import { getProducts } from '../api/products.js'
import { useCartStore } from '../stores/cart.js'
import { showToast } from 'vant'

const props = defineProps({ category: { type: String, required: true } })
const cartStore = useCartStore()

const list = ref([])
const loading = ref(false)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const data = await getProducts({ category: props.category })
    list.value = data.list
  } catch (err) {
    list.value = []
    error.value = err.message || '分类商品加载失败，请重试。'
  } finally {
    loading.value = false
  }
}

function addToCart(product) {
  const success = cartStore.addProduct(product)
  showToast({ message: cartStore.tip, type: success ? 'success' : 'fail' })
}

onMounted(load)
</script>

<template>
  <section class="category-products">
    <h3 class="section-title">{{ category }}商品</h3>
    <div v-if="loading" class="state-block">
      <van-loading size="20" color="#ff3b5c">🐷 正在加载 {{ category }} 商品…</van-loading>
    </div>
    <van-empty v-else-if="error" image="error" :description="error">
      <van-button round type="primary" size="small" @click="load">重新加载</van-button>
    </van-empty>
    <van-empty v-else-if="list.length === 0" image="search" description="该分类暂无商品" />
    <ul v-else class="category-items">
      <li v-for="product in list" :key="product.id">
        <RouterLink :to="{ name: 'product-detail', params: { id: product.id } }" class="category-link">
          {{ product.name }} · ￥{{ product.price.toFixed(2) }}
        </RouterLink>
        <van-button
          size="mini"
          type="primary"
          plain
          :disabled="product.stock === 0"
          @click="addToCart(product)"
        >{{ product.stock === 0 ? '缺货' : '加购' }}</van-button>
      </li>
    </ul>
  </section>
</template>
