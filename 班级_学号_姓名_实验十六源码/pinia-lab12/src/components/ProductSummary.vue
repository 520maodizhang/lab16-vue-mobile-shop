<script setup>
/* 【讲解注释】components/ProductSummary.vue —— 统计条
 * 接收 count/priceTotal/outOfStockCount，算出均价，展示筛选结果四项统计。
 * 对应讲解：统计都是“派生数据”，由 props 传入。 */
import { computed } from 'vue'

const props = defineProps({
  count: { type: Number, default: 0 },
  priceTotal: { type: Number, default: 0 },
  outOfStockCount: { type: Number, default: 0 }
})
const averagePrice = computed(() => (props.count ? (props.priceTotal / props.count).toFixed(2) : '0.00'))
</script>

<template>
  <section class="summary-panel">
    <div class="summary-item"><span class="summary-value">{{ count }}</span><span class="summary-label">筛选结果</span></div>
    <div class="summary-item"><span class="summary-value">￥{{ priceTotal.toFixed(2) }}</span><span class="summary-label">价格合计</span></div>
    <div class="summary-item"><span class="summary-value">￥{{ averagePrice }}</span><span class="summary-label">平均价格</span></div>
    <div class="summary-item"><span class="summary-value">{{ outOfStockCount }}</span><span class="summary-label">缺货商品</span></div>
  </section>
</template>
