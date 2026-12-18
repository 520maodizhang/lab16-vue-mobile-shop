<script setup>
/* 分类页：猪猪主题宫格入口，逻辑为子路由切换，保持不变。 */
const categories = [
  { path: '/category/digital', label: '数码电子', emoji: '🎧', color: '#FFE0E6', desc: '耳机 · 音箱' },
  { path: '/category/life', label: '生活好物', emoji: '🥤', color: '#DFF3E8', desc: '水杯 · 台灯' },
  { path: '/category/clothes', label: '服饰鞋包', emoji: '👕', color: '#FFEBD6', desc: 'T恤 · 外套' },
  { path: '/category/food', label: '食品生鲜', emoji: '☕', color: '#F0E4F6', desc: '咖啡 · 零食' }
]
</script>

<template>
  <section class="page-body">
    <div class="notice-strip" style="margin-top:0">
      <span class="notice-label">🐷 分类逛逛</span>
      <span class="notice-text">猪猪把好货分好类啦，点一点就能逛</span>
      <span class="notice-emoji">✨</span>
    </div>

    <div class="category-grid">
      <RouterLink v-for="item in categories" :key="item.path" :to="item.path" class="category-card">
        <span class="cicon">{{ item.emoji }}</span>
        <span>
          <span class="cname">{{ item.label }}</span>
          <span class="ccount" style="display:block">{{ item.desc }}</span>
        </span>
      </RouterLink>
    </div>

    <p class="feedback-tip">分类页通过子路由切换，地址栏中的分类路径与实际商品一致。</p>
    <RouterView />
  </section>
</template>
