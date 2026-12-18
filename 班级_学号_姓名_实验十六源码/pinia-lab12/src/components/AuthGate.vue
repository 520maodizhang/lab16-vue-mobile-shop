<script setup>
/* 未登录访问受限页时弹出的注册/登录面板，默认展示注册。 */
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { useUserStore } from '../stores/user.js'
import { useCouponStore } from '../stores/coupons.js'
import { authGate, closeAuthGate } from '../utils/authGate.js'
import { resolveLoginTarget } from '../utils/auth.js'
import { randomPigQuote } from '../utils/pigQuotes.js'
import PigSticker from './PigSticker.vue'

const router = useRouter()
const userStore = useUserStore()
const couponStore = useCouponStore()
const { loading, error } = storeToRefs(userStore)

const mode = ref('register')
const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const nickname = ref('')
const email = ref('')
const localError = ref('')
const quote = randomPigQuote()

function switchMode(next) {
  mode.value = next
  localError.value = ''
  userStore.error = ''
}

async function submit() {
  localError.value = ''
  const name = username.value.trim()
  if (!name) { localError.value = '请输入用户名。'; return }
  if (password.value.length < 6) { localError.value = '密码至少 6 位。'; return }

  let ok = false
  if (mode.value === 'register') {
    if (password.value !== confirmPassword.value) {
      localError.value = '两次输入的密码不一致。'
      return
    }
    ok = await userStore.register({ username: name, password: password.value, nickname: nickname.value, email: email.value })
  } else {
    ok = await userStore.login({ username: name, password: password.value })
  }

  if (!ok) {
    localError.value = error.value || '操作失败，请重试。'
    return
  }

  const target = resolveLoginTarget(router, authGate.redirect)
  const pendingCouponId = authGate.pendingCouponId
  showToast(mode.value === 'register' ? '注册成功，欢迎加入猪猪严选！' : '登录成功，欢迎回来！')
  closeAuthGate()
  username.value = ''
  password.value = ''
  confirmPassword.value = ''
  nickname.value = ''
  email.value = ''
  router.replace(target || '/')
  // 游客点过「领券」：登录成功后自动把那张券补进券包。
  if (pendingCouponId) await couponStore.claim(pendingCouponId, true)
}

function skip() {
  localError.value = ''
  closeAuthGate()
  // 停在受限页或登录/注册页时，回到首页继续逛
  const current = router.currentRoute.value
  if (!current.path || current.meta.requiresAuth || ['/login', '/register'].includes(current.path)) {
    router.replace('/')
  }
}
</script>

<template>
  <div v-if="authGate.open" class="auth-gate-mask" @click.self="skip">
    <div class="auth-gate" role="dialog" aria-modal="true">
      <button class="auth-gate-close" aria-label="关闭" @click="skip">×</button>
      <div class="auth-gate-head">
        <PigSticker type="real6" :size="62" />
        <div>
          <h2>{{ mode === 'register' ? '注册猪猪会员' : '欢迎回来' }}</h2>
          <p>{{ quote }}</p>
        </div>
      </div>

      <div class="auth-gate-tabs">
        <button :class="{ active: mode === 'register' }" @click="switchMode('register')">注册</button>
        <button :class="{ active: mode === 'login' }" @click="switchMode('login')">登录</button>
      </div>

      <div class="auth-gate-fields">
        <input v-model="username" type="text" placeholder="用户名（2~30 位）" maxlength="30">
        <input v-model="password" type="password" placeholder="密码（至少 6 位）" maxlength="20">
        <input v-if="mode === 'register'" v-model="confirmPassword" type="password" placeholder="确认密码" maxlength="20">
        <input v-if="mode === 'register'" v-model="nickname" type="text" placeholder="昵称（选填）" maxlength="16">
        <input v-if="mode === 'register'" v-model="email" type="email" placeholder="邮箱（选填）">
      </div>

      <p v-if="localError" class="auth-gate-error">{{ localError }}</p>

      <button class="auth-gate-submit" :disabled="loading" @click="submit">
        {{ loading ? '请稍候…' : (mode === 'register' ? '注册并进入' : '登录并进入') }}
      </button>
      <button class="auth-gate-skip" @click="skip">先随便逛逛 ›</button>
    </div>
  </div>
</template>
