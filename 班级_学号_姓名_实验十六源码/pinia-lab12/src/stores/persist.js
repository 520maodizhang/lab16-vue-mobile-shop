/* ============================================================================
 * 【讲解注释】stores/persist.js —— Pinia 持久化插件
 * ----------------------------------------------------------------------------
 * 作用：让“声明了 persist 的 store”自动把指定字段写入 localStorage，刷新后恢复。
 * 讲解要点：
 *  1) 只对 options.persist 存在的 store 生效（白名单，不是所有 store 都存）。
 *  2) 存储键 = `vue-shop:${store.$id}`，例如 vue-shop:cart、vue-shop:favorites。
 *  3) 恢复时先 JSON.parse，再交给 sanitize 做“恢复校验”（丢下架商品/截断库存/过滤坏订单）。
 *  4) $subscribe 用 flush:'sync' 同步写回，避免“退出登录删除后又被写回”的时序错乱。
 * 对应讲解：讲“刷新不丢数据”指这里；可打开 DevTools→Application→Local Storage 看键值变化。
 * ========================================================================== */
// 只为明确声明persist的Store启用插件。
export function persistStore({ store, options }) {
  if (!options.persist) return
  const { paths, sanitize } = options.persist
  const key = `vue-shop:${store.$id}` // 存储键：vue-shop:cart / favorites / orders ...
  // 捕获JSON/存储异常，检查对象后按规则恢复合法状态。
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const saved = JSON.parse(raw)
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) store.$patch(sanitize(saved))
    }
  } catch { /* 损坏或不可用的本地存储不阻止页面启动 */ }
  // 只写回声明字段；同步订阅避免退出删除后重新写入。
  store.$subscribe((_mutation, state) => {
    try {
      const saved = {}
      for (const path of paths) saved[path] = state[path]
      localStorage.setItem(key, JSON.stringify(saved))
    } catch { /* 存储满时仍保留内存中的状态 */ }
  }, { detached: true, flush: 'sync' })
}
