/* ============================================================================
 * 【讲解注释】api/mockServer.js —— 模拟后端（Axios 自定义 adapter）
 * ----------------------------------------------------------------------------
 * 实现 4 类接口：分类 / 商品列表(支持关键词·分类·价格·场景) / 商品详情 / 登录。
 * 讲解要点：
 *  1) mockAdapter 是 Axios 的 adapter 契约，直接返回 {data,status,...}，不联网。
 *  2) 通过 params.simulate 注入三种场景：normal 正常 / empty 空数据 / fail 500，
 *     用来演示“加载中 / 空状态 / 失败重试”三态。
 *  3) 详情编号非数字返回 400、不存在返回 404；登录失败账号返回 401。
 *  4) 价格“最低>最高”这里也再校验一次(返回 400)，与前端校验组成“双层校验”。
 * 对应讲解：PPT 第 5 页“Mock Adapter 假后端”。
 * ========================================================================== */
// 本地模拟服务：以 Axios 自定义 adapter 的形式实现，不发起真实网络请求。
// 支持通过 simulate 参数切换正常、空数据、失败三种接口表现，便于验证异常反馈。
import { categories, products, brands, sellers } from '../data/products.js'
import {
  createUser, verifyUser, getProfile, updateProfile,
  listCouponTemplates, listMyCoupons, claimCoupon, useCoupon
} from '../utils/fakeDb.js'

const DELAY = { normal: 900, empty: 600, fail: 900, slow: 3000 }

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// 构造带 response 的 Axios 风格错误，交由拦截器统一处理。
function createError(status, message) {
  const error = new Error(message)
  error.isAxiosError = true
  error.response = { status, statusText: message, data: { code: status, message }, headers: {}, config: {} }
  return error
}

function createResponse(config, data, status = 200) {
  return { data: { code: 0, message: 'ok', data }, status, statusText: 'OK', headers: {}, config, request: {} }
}

function toNumber(value) {
  if (value === '' || value === null || value === undefined) return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

// 关键词、分类、价格区间共同筛选。
function listProducts(params) {
  const keyword = String(params.keyword || '').trim().toLowerCase()
  const category = String(params.category || '').trim()
  const brand = String(params.brand || '').trim()
  const seller = String(params.seller || '').trim()
  const minPrice = toNumber(params.minPrice)
  const maxPrice = toNumber(params.maxPrice)
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    throw createError(400, '最低价不能高于最高价')
  }
  const list = products.filter(product => {
    const matchCategory = !category || product.category === category
    // 关键词：商品名 / 品牌 / 商家 / 完整标题 均可命中（支持商家检索）
    const haystack = [product.name, product.fullName, product.brand, product.seller, product.category]
      .filter(Boolean).join(' ').toLowerCase()
    const matchKeyword = !keyword || haystack.includes(keyword)
    const matchBrand = !brand || product.brand === brand
    const matchSeller = !seller || product.seller === seller
    const matchMin = minPrice === null || product.price >= minPrice
    const matchMax = maxPrice === null || product.price <= maxPrice
    return matchCategory && matchKeyword && matchBrand && matchSeller && matchMin && matchMax
  })
  return { list, total: list.length, query: { keyword, category, brand, seller, minPrice, maxPrice } }
}

function findProduct(rawId) {
  const id = String(rawId || '')
  if (!/^\d+$/.test(id)) throw createError(400, '商品编号格式不正确')
  const product = products.find(item => item.id === Number(id))
  if (!product) throw createError(404, `未找到编号为 ${id} 的商品`)
  return product
}

function parseBody(data) {
  if (!data) return {}
  if (typeof data === 'string') {
    try { return JSON.parse(data) } catch { return {} }
  }
  return data
}

// 把假数据库抛出的带 status 错误统一包装成 Axios 风格错误。
function fromDatabase(fn) {
  try {
    return fn()
  } catch (error) {
    if (error && error.status) throw createError(error.status, error.message)
    throw error
  }
}

function makeToken(username) {
  return `mock-token-${encodeURIComponent(username)}`
}

// 从请求头 Authorization 还原当前用户名（token 里编码了用户名）。
function currentUsername(config) {
  const raw = String(config.headers?.Authorization || '')
  const token = raw.replace(/^Bearer\s+/i, '')
  if (!token.startsWith('mock-token-')) throw createError(401, '登录已过期，请重新登录。')
  try {
    return decodeURIComponent(token.slice('mock-token-'.length))
  } catch {
    throw createError(401, '登录态无效，请重新登录。')
  }
}

async function login(body) {
  const username = String(body.username || '').trim()
  const password = String(body.password || '')
  if (!username || password.length < 6) throw createError(400, '请输入用户名和至少6位密码。')
  if (username === '失败') throw createError(401, '模拟登录失败，请重试。')
  const profile = fromDatabase(() => verifyUser(username, password))
  return { token: makeToken(profile.username), profile }
}

async function register(body) {
  const profile = fromDatabase(() => createUser({
    username: body.username,
    password: body.password,
    nickname: body.nickname,
    phone: body.phone,
    email: body.email
  }))
  return { token: makeToken(profile.username), profile }
}

// Axios adapter 契约：返回 { data, status, statusText, headers, config, request }。
export async function mockAdapter(config) {
  const method = String(config.method || 'get').toLowerCase()
  const url = String(config.url || '')
  const params = config.params || {}
  const simulate = params.simulate || 'normal'
  await wait(DELAY[simulate] ?? DELAY.normal)

  if (simulate === 'fail') throw createError(500, '模拟接口故障（HTTP 500），请点击重试。')

  if (method === 'get' && url === '/categories') {
    return createResponse(config, { list: categories })
  }

  if (method === 'get' && url === '/brands') {
    return createResponse(config, { list: brands })
  }

  if (method === 'get' && url === '/sellers') {
    return createResponse(config, { list: sellers })
  }

  if (method === 'get' && url === '/products') {
    if (simulate === 'empty') return createResponse(config, { list: [], total: 0 })
    return createResponse(config, listProducts(params))
  }

  const detail = url.match(/^\/products\/([^/]+)$/)
  if (method === 'get' && detail) {
    return createResponse(config, findProduct(detail[1]))
  }

  if (method === 'post' && url === '/login') {
    return createResponse(config, await login(parseBody(config.data)))
  }

  if (method === 'post' && url === '/register') {
    return createResponse(config, await register(parseBody(config.data)))
  }

  if (method === 'get' && url === '/profile') {
    const username = currentUsername(config)
    return createResponse(config, fromDatabase(() => getProfile(username)))
  }

  if (method === 'put' && url === '/profile') {
    const username = currentUsername(config)
    return createResponse(config, fromDatabase(() => updateProfile(username, parseBody(config.data))))
  }

  // 券模板：未登录也能看（带 claimed=false），登录后可看到自己的领取态。
  if (method === 'get' && url === '/coupons/templates') {
    let username = ''
    try { username = currentUsername(config) } catch { /* 游客：claimed 全为 false */ }
    return createResponse(config, listCouponTemplates(username))
  }

  // 我的券包 / 领券 / 核销：都需要登录态。
  if (method === 'get' && url === '/coupons/mine') {
    const username = currentUsername(config)
    return createResponse(config, fromDatabase(() => listMyCoupons(username)))
  }

  if (method === 'post' && url === '/coupons/claim') {
    const username = currentUsername(config)
    return createResponse(config, fromDatabase(() => claimCoupon(username, parseBody(config.data).templateId)))
  }

  if (method === 'post' && url === '/coupons/use') {
    const username = currentUsername(config)
    const body = parseBody(config.data)
    return createResponse(config, fromDatabase(() => useCoupon(username, body.couponId, body.orderAmount)))
  }

  throw createError(404, `模拟服务未配置该接口：${method.toUpperCase()} ${url}`)
}
