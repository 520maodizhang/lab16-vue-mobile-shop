<script setup>
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../stores/user.js'
import { resolveLoginTarget } from '../utils/auth.js'
import { randomPigQuote } from '../utils/pigQuotes.js'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { loading, error, isLoggedIn } = storeToRefs(userStore)

const username = ref('')
const password = ref('')
const quote = randomPigQuote()

async function handleLogin() {
  if (await userStore.login({ username: username.value, password: password.value })) {
    password.value = ''
    // 登录成功后回到被拦截的目标路径。
    await router.replace(resolveLoginTarget(router, route.query.redirect))
  }
}
</script>

<template>
  <section class="page-body">
    <div class="notice-strip" style="margin-top:0">
      <span class="notice-label">🐷 猪猪提示</span>
      <span class="notice-text">登录后可逛购物车、下订单，猪猪给你包邮～</span>
      <span class="notice-emoji">🔑</span>
    </div>
    <van-cell-group inset title="体验账号">
      <van-cell title="demo" label="密码 123456 · 猪猪老朋友" />
      <van-cell title="piggy" label="密码 piggy123 · 猪猪老朋友" />
    </van-cell-group>

    <van-cell-group inset title="登录">
      <van-field v-model="username" label="用户名" placeholder="请输入虚构用户名" maxlength="30" clearable />
      <van-field v-model="password" label="密码" type="password" placeholder="至少 6 位演示密码" clearable />
    </van-cell-group>

    <div v-if="loading" class="state-block" role="status">
      <van-loading size="20" color="#ff3b5c">🐷 正在登录，请稍候……</van-loading>
    </div>
    <p v-if="error" class="error-message" role="alert">{{ error }}</p>
    <p v-if="isLoggedIn" class="success-message" role="status">登录成功，可继续访问购物车与个人中心。</p>

    <div class="form-actions">
      <van-button type="primary" block :loading="loading" loading-text="登录中……" @click="handleLogin">登录并继续</van-button>
    </div>
    <p class="auth-switch">
      还没有账号？
      <RouterLink :to="{ path: '/register', query: route.query.redirect ? { redirect: route.query.redirect } : {} }">
        免费注册 ›
      </RouterLink>
    </p>
    <p class="feedback-tip">🐷 {{ quote }}</p>
  </section>
</template>
