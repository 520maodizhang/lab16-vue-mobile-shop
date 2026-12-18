/* ============================================================================
 * 【讲解注释】utils/persistValidation.js —— 持久化数据的“恢复校验”(sanitize)
 * ----------------------------------------------------------------------------
 * 为什么需要：localStorage 里的数据可能被手改、可能是旧版本、商品可能已下架，
 * 直接信任会出 bug，所以恢复时统一清洗一遍：
 *  - restoreUser：用户名必须是非空、<=30 字符的字符串，否则置空。
 *  - restoreCart：丢下架/不存在商品、数量按库存截断、勾选只保留仍存在的商品。
 *  - restoreFavorites：收藏去重、丢弃已不存在的商品。
 *  - restoreOrders：过滤结构不完整的订单、校验商品行字段。
 * 对应讲解：讲“持久化不只是存，还要安全地恢复”指这里。
 * ========================================================================== */
import { products } from '../data/products.js'

// 用户状态恢复：用户名必须合法；其余资料字段逐项校验，避免手改坏数据。
export function restoreUser(saved) {
  const source = saved?.profile
  const username = source?.username
  const valid = typeof username === 'string' && username.trim().length > 0 && username.length <= 30
  if (!valid) return { profile: null }
  const text = (value, fallback = '') => typeof value === 'string' ? value : fallback
  return {
    profile: {
      id: Number.isSafeInteger(source.id) ? source.id : 0,
      username: username.trim(),
      nickname: text(source.nickname, username.trim()).slice(0, 16),
      phone: text(source.phone).slice(0, 11),
      email: text(source.email).slice(0, 60),
      avatar: text(source.avatar, '🐷').slice(0, 4),
      createdAt: text(source.createdAt),
      lastLoginAt: text(source.lastLoginAt),
      loginCount: Number.isSafeInteger(source.loginCount) ? source.loginCount : 0
    }
  }
}

// 购物车恢复：丢弃下架商品，数量按库存截断，勾选状态必须与商品一致。
export function restoreCart(saved) {
  if (!Array.isArray(saved?.items)) return { items: [], selectedIds: [] }
  const items = []
  for (const row of saved.items) {
    if (!row || !Number.isSafeInteger(row.quantity) || row.quantity <= 0) continue
    const product = products.find(product => product.id === row.id)
    if (!product || product.stock <= 0) continue
    const previous = items.find(item => item.id === product.id)
    if (previous) previous.quantity = Math.min(previous.quantity + row.quantity, product.stock)
    else items.push({ ...product, quantity: Math.min(row.quantity, product.stock) })
  }
  const savedSelected = Array.isArray(saved.selectedIds) ? saved.selectedIds : []
  const selectedIds = savedSelected.filter(id => items.some(item => item.id === id))
  return { items, selectedIds }
}

// 收藏恢复：仅保留仍然存在的商品，不重复。
export function restoreFavorites(saved) {
  if (!Array.isArray(saved?.items)) return { items: [] }
  const items = []
  for (const row of saved.items) {
    const product = products.find(product => product.id === row?.id)
    if (!product || items.some(item => item.id === product.id)) continue
    items.push({ id: product.id, name: product.name, price: product.price, image: product.image })
  }
  return { items }
}

// 订单恢复：过滤结构不完整的订单，校验商品行字段，避免损坏数据导致页面报错。
export function restoreOrders(saved) {
  if (!Array.isArray(saved?.orders)) return { orders: [] }
  const orders = []
  for (const order of saved.orders) {
    if (!order || typeof order.id !== 'string' || !Array.isArray(order.items)) continue
    const items = order.items
      .filter(item => item && Number.isSafeInteger(item.id))
      .map(item => ({
        id: item.id,
        name: typeof item.name === 'string' ? item.name : '',
        price: Number.isFinite(item.price) ? item.price : 0,
        quantity: Number.isSafeInteger(item.quantity) && item.quantity > 0 ? item.quantity : 1,
        image: typeof item.image === 'string' ? item.image : ''
      }))
    if (items.length === 0) continue
    orders.push({
      id: order.id,
      createdAt: typeof order.createdAt === 'string' ? order.createdAt : '',
      amount: Number.isFinite(order.amount) ? order.amount : 0,
      originalAmount: Number.isFinite(order.originalAmount) ? order.originalAmount : (Number.isFinite(order.amount) ? order.amount : 0),
      coupon: order.coupon && typeof order.coupon === 'object'
        ? { id: String(order.coupon.id || ''), title: String(order.coupon.title || ''), amount: Number.isFinite(order.coupon.amount) ? order.coupon.amount : 0 }
        : null,
      receiver: order.receiver && typeof order.receiver === 'object' ? { ...order.receiver } : {},
      items,
      status: typeof order.status === 'string' ? order.status : '待发货'
    })
  }
  return { orders }
}
