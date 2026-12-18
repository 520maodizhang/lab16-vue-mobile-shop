/* ============================================================================
 * 【讲解注释】utils/searchHistory.js —— 搜索历史（个人改进）
 * ----------------------------------------------------------------------------
 *  - 用 localStorage 存最近关键词(键 vue-shop:search-history)，最多 8 条、去重、最新在前。
 *  - 对外只有 add / get / clear 三个函数，读写细节封装在这里，视图层直接调用。
 * 对应讲解：PPT 第 3 页“搜索历史”。
 * ========================================================================== */
// 搜索历史：把最近搜索的关键词保存在本机 localStorage，最多保留 8 条、去重、最新在前。
const KEY = 'vue-shop:search-history'
const MAX = 8

export function getSearchHistory() {
  try {
    const raw = localStorage.getItem(KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr.filter(item => typeof item === 'string' && item.trim()).slice(0, MAX) : []
  } catch {
    return []
  }
}

export function addSearchHistory(keyword) {
  const kw = String(keyword || '').trim()
  if (!kw) return getSearchHistory()
  const list = [kw, ...getSearchHistory().filter(item => item !== kw)].slice(0, MAX)
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* 存储不可用时忽略 */ }
  return list
}

export function clearSearchHistory() {
  try { localStorage.removeItem(KEY) } catch { /* 存储不可用时忽略 */ }
  return []
}
