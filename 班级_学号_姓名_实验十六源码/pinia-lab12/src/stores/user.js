/* ============================================================================
 * 【讲解注释】stores/user.js —— 用户 / 登录 Store
 * ----------------------------------------------------------------------------
 *  - profile 持久化(vue-shop:user)，isLoggedIn / username 由它派生。
 *  - login() 调 /api/login；用 loginVersion 做并发保护，避免重复点击导致状态错乱。
 *  - 登录成功把 token 写 localStorage 的 vue-shop:token（请求层会自动带上）。
 *  - logout()：清 profile、清空购物车、删除 user/cart/token；收藏与订单作为本机数据保留。
 * 对应讲解：PPT 第 2 页“登录回跳”的登录动作。
 * ========================================================================== */
import { defineStore } from 'pinia'
import { restoreUser } from '../utils/persistValidation.js'
import { useCartStore } from './cart.js'
import { useCouponStore } from './coupons.js'
import {
  login as loginRequest,
  register as registerRequest,
  updateProfile as updateProfileRequest
} from '../api/auth.js'

// 用户 Store：登录改为调用 Axios 接口，保留等待态、失败态与并发保护。
export const useUserStore = defineStore('user', {
  persist: { paths: ['profile'], sanitize: restoreUser },
  state: () => ({ profile: null, loading: false, error: '', loginVersion: 0 }),
  getters: {
    isLoggedIn: state => Boolean(state.profile && state.profile.username),
    username: state => state.profile?.username || ''
  },
  actions: {
    async login(credentials) {
      if (this.loading) return false
      this.loading = true
      this.error = ''
      const version = ++this.loginVersion
      try {
        const { profile, token } = await loginRequest(credentials)
        if (version !== this.loginVersion) return false
        this.profile = profile
        try { localStorage.setItem('vue-shop:token', token) } catch { /* 隐私模式下不可写入时忽略 */ }
        return true
      } catch (error) {
        if (version === this.loginVersion) this.error = error.message || '登录失败。'
        return false
      } finally {
        if (version === this.loginVersion) this.loading = false
      }
    },
    // 注册：写入本地假数据库，成功后与登录一样写入 token 与 profile。
    async register(info) {
      if (this.loading) return false
      this.loading = true
      this.error = ''
      const version = ++this.loginVersion
      try {
        const { profile, token } = await registerRequest(info)
        if (version !== this.loginVersion) return false
        this.profile = profile
        try { localStorage.setItem('vue-shop:token', token) } catch { /* 隐私模式下忽略 */ }
        return true
      } catch (error) {
        if (version === this.loginVersion) this.error = error.message || '注册失败。'
        return false
      } finally {
        if (version === this.loginVersion) this.loading = false
      }
    },
    // 更新资料：成功后用返回值覆盖 profile，持久化插件会自动写回本地。
    async updateProfile(patch) {
      try {
        const profile = await updateProfileRequest(patch)
        this.profile = profile
        this.error = ''
        return true
      } catch (error) {
        this.error = error.message || '资料更新失败。'
        return false
      }
    },
    // 退出：清空用户、购物车与本地存储，收藏作为本机数据保留。
    logout() {
      this.loginVersion += 1
      this.profile = null
      this.loading = false
      this.error = ''
      useCartStore().clearCart()
      useCouponStore().clear()
      try {
        localStorage.removeItem('vue-shop:user')
        localStorage.removeItem('vue-shop:cart')
        localStorage.removeItem('vue-shop:token')
      } catch { /* 存储不可用时忽略 */ }
    }
  }
})
