<script setup>
/* 【讲解注释】components/ProductList.vue —— 商品网格
 * 用 TransitionGroup 渲染卡片列表并做进入/离开动画，把子组件事件继续向上抛。
 * 对应讲解：列表渲染与动画。 */
import ProductCard from './ProductCard.vue'

defineProps({ products: { type: Array, required: true } })
const emit = defineEmits(['add-to-cart', 'toggle-favorite'])
</script>

<template>
  <TransitionGroup name="product-list" tag="div" class="product-grid">
    <ProductCard
      v-for="product in products"
      :key="product.id"
      :product="product"
      @add-to-cart="item => emit('add-to-cart', item)"
      @toggle-favorite="item => emit('toggle-favorite', item)"
    />
  </TransitionGroup>
</template>
