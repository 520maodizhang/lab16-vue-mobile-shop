<script setup>
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../stores/user.js'
import { resolveLoginTarget } from '../utils/auth.js'
import { accountCount } from '../utils/fakeDb.js'
import { randomPigQuote } from '../utils/pigQuotes.js'
import PigSticker from '../components/PigSticker.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { loading } = storeToRefs(userStore)

const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const nickname = ref('')
const phone = ref('')
const email = ref('')
const localError = ref('')
const accounts = computed(() => accountCount())
const quote = randomPigQuote()

async function handleRegister() {
  localError.value = ''
  const name = username.value.trim()
  if (name.length < 2 || name.length > 30) {
    localError.value = '用户名需为 2~30 位中文、字母、数字、下划线或横线。'
    return
  }
  if (password.value.length < 6 || password.value.length > 20) {
    localError.value = '密码需为 6~20 位。'
    return
  }
  if (password.value !== confirmPassword.value) {
    localError.value = '两次输入的密码不一致，请重新输入。'
    return
  }
  const ok = await userStore.register({
    username: name,
    password: password.value,
    nickname: nickname.value,
    phone: phone.value,
    email: email.value
  })
  if (ok) {
    password.value = ''
    confirmPassword.value = ''
    await router.replace(resolveLoginTarget(router, route.query.redirect))
  } else {
    localError.value = userStore.error
  }
}
</script>

<template>
  <section class="page-body">
    <div class="notice-strip" style="margin-top:0">
      <span class="notice-label">🐷 猪猪提示</span>
      <span class="notice-text">注册后即可下单、收藏，还有猪猪专属惊喜等着你～</span>
      <span class="notice-emoji">🐽</span>
    </div>

    <div class="register-hero">
      <PigSticker type="real6" :size="64" />
      <div>
        <h3>加入猪猪严选</h3>
        <p>已有 {{ accounts }} 位猪友加入，就差你啦～</p>
      </div>
    </div>

    <van-cell-group inset title="注册账号">
      <van-field v-model="username" label="用户名" placeholder="2~30 位，中文/字母/数字" maxlength="30" clearable />
      <van-field v-model="password" label="密码" type="password" placeholder="6~20 位密码" maxlength="20" clearable />
      <van-field v-model="confirmPassword" label="确认密码" type="password" placeholder="再输入一次密码" maxlength="20" clearable />
    </van-cell-group>

    <van-cell-group inset title="补充资料（选填）">
      <van-field v-model="nickname" label="昵称" placeholder="猪猪想怎么称呼你？" maxlength="16" clearable />
      <van-field v-model="phone" label="手机号" type="tel" placeholder="11 位手机号" maxlength="11" clearable />
      <van-field v-model="email" label="邮箱" type="email" placeholder="name@example.com" clearable />
    </van-cell-group>

    <p v-if="localError" class="error-message" role="alert">{{ localError }}</p>

    <div class="form-actions">
      <van-button type="primary" block :loading="loading" loading-text="注册中……" @click="handleRegister">
        注册并登录
      </van-button>
    </div>

    <p class="auth-switch">
      已有账号？
      <RouterLink :to="{ path: '/login', query: route.query.redirect ? { redirect: route.query.redirect } : {} }">
        去登录 ›
      </RouterLink>
    </p>
    <p class="feedback-tip">🐷 {{ quote }}</p>
  </section>
</template>
