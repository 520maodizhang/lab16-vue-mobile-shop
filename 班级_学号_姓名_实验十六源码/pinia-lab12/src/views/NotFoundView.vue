<script setup>
import PigSticker from '../components/PigSticker.vue'
</script>

<template>
  <section class="page-body">
    <div class="empty-pig">
      <PigSticker type="real1" :size="104" />
      <h2 style="font-family:var(--font-display);color:var(--pig-pink-deep);margin:8px 0 0">404 · 猪猪迷路啦</h2>
      <p>未找到路径：{{ $route.fullPath }}</p>
      <RouterLink to="/"><van-button round type="primary" size="small">🐷 返回首页</van-button></RouterLink>
    </div>
  </section>
</template>
