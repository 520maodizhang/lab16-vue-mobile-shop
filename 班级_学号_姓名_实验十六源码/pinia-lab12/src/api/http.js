/* ============================================================================
 * 【讲解注释】api/http.js —— 统一请求层（Axios 实例 + 拦截器）
 * ----------------------------------------------------------------------------
 * 这一层负责“请求怎么发、响应怎么收、出错怎么提示”，页面不用关心这些细节。
 * 讲解要点：
 *  1) 用 axios.create 建实例：baseURL=/api、超时 8 秒。
 *  2) ★ 挂了自定义 adapter = mockAdapter —— 等于内置一个“假后端”，
 *     请求由本地代码直接返回、不发真实网络请求，所以断网也能完整演示。
 *  3) 请求拦截器：从 localStorage 读 token，自动塞进 Authorization 头。
 *  4) 响应拦截器：把 {code,message,data} 解包；code!=0 或网络异常时统一转成
 *     带中文提示的 Error，页面只负责显示 message。
 * 对应讲解：PPT 第 5 页“Axios 请求层”；讲“断网也能跑”就指这里。
 * ========================================================================== */
// Axios 请求模块：统一 baseURL、超时、请求头、响应解包与错误文案。
import axios from 'axios'
import { mockAdapter } from './mockServer.js'

export const http = axios.create({
  baseURL: '/api',
  timeout: 8000,
  adapter: mockAdapter, // ★ 自定义 adapter = 假后端：请求不联网，断网也能跑
  headers: { 'Content-Type': 'application/json' }
})

http.interceptors.request.use(config => {
  let token = ''
  try { token = localStorage.getItem('vue-shop:token') || '' } catch { token = '' }
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
}, error => Promise.reject(error))

http.interceptors.response.use(response => {
  const body = response.data
  if (!body || typeof body.code !== 'number') {
    return Promise.reject(new Error('接口返回格式异常'))
  }
  if (body.code !== 0) {
    return Promise.reject(Object.assign(new Error(body.message || '请求失败'), { status: body.code }))
  }
  return body.data
}, error => {
  const status = error.response?.status
  const message = error.response?.data?.message
    || (error.code === 'ECONNABORTED' ? '请求超时，请稍后重试。' : '网络异常，请检查连接后重试。')
  return Promise.reject(Object.assign(new Error(message), { status }))
})
