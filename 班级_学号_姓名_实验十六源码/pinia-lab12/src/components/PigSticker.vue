<script setup>
/* 猪猪表情包贴纸：优先用文章里的真实表情包，其它动作用手绘风格贴纸。 */
import { computed } from 'vue'

const props = defineProps({
  type: { type: String, default: 'cute' },   // happy/cute/wink/love/cool/cheer/wow/sad/real1~real6
  size: { type: [Number, String], default: 64 }
})

// 真实表情包来自用户提供的微信文章（斗斗表情库）。
const realMap = {
  real1: '/stickers/pig_1.jpg',  // 猪军训
  real2: '/stickers/pig_2.jpg',  // 馋嘴猪
  real3: '/stickers/pig_3.jpg',  // 猪看片
  real4: '/stickers/pig_4.png',  // 猪看烧鸡
  real5: '/stickers/pig_5.png',  // 烤火猪
  real6: '/stickers/pig_6.jpg'   // 猪可爱
}
const isReal = computed(() => props.type.startsWith('real'))
const svgMap = {
  happy: 'pig-happy', cute: 'pig-cute', wink: 'pig-wink', love: 'pig-love',
  cool: 'pig-cool', cheer: 'pig-cheer', wow: 'pig-wow', sad: 'pig-sad', logo: 'pig-logo'
}
const src = computed(() => isReal.value
  ? realMap[props.type]
  : `/pig/${svgMap[props.type] || ('pig-' + props.type)}.svg`)
</script>

<template>
  <img
    class="pig-sticker"
    :class="{ 'pig-sticker-real': isReal }"
    :src="src"
    :alt="'猪猪表情 ' + type"
    :style="{ width: typeof size === 'number' ? size + 'px' : size, height: typeof size === 'number' ? size + 'px' : size }"
  >
</template>

<style scoped>
.pig-sticker { display: inline-block; object-fit: contain; }
.pig-sticker-real { border-radius: 14px; }
</style>
