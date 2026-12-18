/* 登录/注册弹窗的全局开关：路由守卫拦截受限页时打开它，而不是跳走登录页。
 * pendingCouponId：游客点「领券」时暂存券模板 id，登录成功后自动补领。 */
import { reactive } from 'vue'

export const authGate = reactive({ open: false, redirect: '', pendingCouponId: '' })

export function openAuthGate(redirect = '') {
  authGate.redirect = redirect
  authGate.open = true
}

export function closeAuthGate() {
  authGate.open = false
  authGate.redirect = ''
  authGate.pendingCouponId = ''
}

// 游客领券：记住想领的券并弹窗，登录后由 AuthGate 补领。
export function requestCouponLogin(templateId) {
  authGate.pendingCouponId = templateId
  authGate.redirect = ''
  authGate.open = true
}
