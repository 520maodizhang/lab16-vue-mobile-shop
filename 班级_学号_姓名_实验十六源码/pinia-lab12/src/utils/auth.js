/* ============================================================================
 * 【讲解注释】utils/auth.js —— 登录态与“安全回跳”校验
 * ----------------------------------------------------------------------------
 *  - isLoggedIn()：封装 userStore.isLoggedIn，给路由守卫用。
 *  - resolveLoginTarget()：登录后回跳的安全校验——只接受以单个"/"开头、不含反斜杠、
 *    且能匹配到“非登录/非404”路由的路径，否则回首页，防止开放重定向跳到非法地址。
 * 对应讲解：PPT 第 2 页“守卫拦截 + 登录后安全回跳”。
 * ========================================================================== */
import { useUserStore } from '../stores/user.js'
export function isLoggedIn() { return useUserStore().isLoggedIn }
export function logout() { useUserStore().logout() }
export function resolveLoginTarget(router, redirect) {
  if (typeof redirect !== 'string' || !redirect.startsWith('/') || redirect.startsWith('//') || redirect.includes('\\')) return '/'
  const target = router.resolve(redirect)
  if (!target.matched.length || target.name === 'login' || target.name === 'not-found') return '/'
  return target.fullPath
}
