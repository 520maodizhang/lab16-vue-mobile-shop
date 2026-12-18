/* ============================================================================
 * utils/fakeDb.js —— 本地「假数据库」
 * ----------------------------------------------------------------------------
 * 没有真实后端，用 localStorage 模拟一张 users 表：
 *   - 数据键：vue-shop:database（可以在 DevTools → Application → Local Storage 看到）
 *   - 密码不明文存储，存一层演示用哈希（pig1$salt$hash），刷新后仍然能校验
 *   - 提供注册（唯一性校验）、登录校验、资料查询/更新、账号统计等能力
 * 注意：这是教学演示用的「假」数据库，哈希不是真正的加密，不要用于真实账号。
 * ========================================================================== */

import { couponTemplates, findCouponTemplate } from '../data/coupons.js'

const DB_KEY = 'vue-shop:database'
const DB_VERSION = 1

// 券实例：领取后写入用户对象，结算时核销。状态 unused -> used。
function makeCoupon(template) {
  const claimedAt = Date.now()
  const expireAt = claimedAt + template.validDays * 24 * 60 * 60 * 1000
  return {
    id: `${template.id}-${claimedAt}`,
    templateId: template.id,
    amount: template.amount,
    threshold: template.threshold,
    title: template.title,
    claimedAt,
    expireAt,
    status: 'unused',
    usedAt: 0
  }
}

// 演示用不可逆哈希：混淆 + 两轮相乘，输出 16 位十六进制，看起来像真的哈希值。
export function hashPassword(password) {
  const text = String(password || '')
  let h1 = 0xdeadbeef ^ text.length
  let h2 = 0x41c6ce57 ^ text.length
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ code, 2654435761)
    h2 = Math.imul(h2 ^ code, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  const digest = (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')
  return `pig1$piggy${digest}`
}

// 带 status 的错误，由 mockServer 统一包装成 Axios 风格错误。
function dbError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function nowISO() {
  return new Date().toISOString()
}

// 初始数据：内置两个可登录的演示账号。
function seedDatabase() {
  const createdAt = '2026-01-01T00:00:00.000Z'
  return {
    version: DB_VERSION,
    nextId: 3,
    users: [
      {
        id: 1,
        username: 'demo',
        passwordHash: hashPassword('123456'),
        nickname: '猪猪老朋友',
        phone: '13800138000',
        email: 'demo@pig.shop',
        avatar: '🐷',
        createdAt,
        lastLoginAt: '',
        loginCount: 0,
        coupons: []
      },
      {
        id: 2,
        username: 'piggy',
        passwordHash: hashPassword('piggy123'),
        nickname: '猪小美',
        phone: '',
        email: 'piggy@pig.shop',
        avatar: '🐽',
        createdAt,
        lastLoginAt: '',
        loginCount: 0,
        coupons: []
      }
    ]
  }
}

// 兼容老库：老账号没有 coupons 字段时补一个空数组（不重置已有数据）。
function ensureCoupons(db) {
  let changed = false
  for (const user of db.users) {
    if (!Array.isArray(user.coupons)) { user.coupons = []; changed = true }
  }
  if (changed) writeDatabase(db)
}

function writeDatabase(db) {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)) } catch { /* 隐私模式忽略 */ }
}

// 读取整库；结构损坏或版本不符时重建种子数据。
export function readDatabase() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.version === DB_VERSION && Array.isArray(parsed.users)) {
        ensureCoupons(parsed)
        return parsed
      }
    }
  } catch { /* 读取失败按新库处理 */ }
  const db = seedDatabase()
  writeDatabase(db)
  return db
}

// 对外可见的 profile：永远不返回密码哈希。
function toProfile(user) {
  return {
    id: user.id,
    username: user.username,
    nickname: user.nickname || user.username,
    phone: user.phone || '',
    email: user.email || '',
    avatar: user.avatar || '🐷',
    createdAt: user.createdAt || '',
    lastLoginAt: user.lastLoginAt || '',
    loginCount: Number.isSafeInteger(user.loginCount) ? user.loginCount : 0
  }
}

// 用户名大小写不敏感查找。
function findUser(db, username) {
  const name = String(username || '').trim().toLowerCase()
  return db.users.find(user => user.username.toLowerCase() === name)
}

// 注册：字段校验 + 唯一性校验，写入用户表。
export function createUser({ username, password, nickname, phone, email } = {}) {
  const name = String(username || '').trim()
  const pass = String(password || '')
  if (!/^[\u4e00-\u9fa5a-zA-Z0-9_-]{2,30}$/.test(name)) {
    throw dbError(400, '用户名需为 2~30 位中文、字母、数字、下划线或横线。')
  }
  if (pass.length < 6 || pass.length > 20) {
    throw dbError(400, '密码需为 6~20 位。')
  }
  const nick = String(nickname || '').trim()
  if (nick.length > 16) throw dbError(400, '昵称不能超过 16 个字符。')
  const phoneText = String(phone || '').trim()
  if (phoneText && !/^1\d{10}$/.test(phoneText)) throw dbError(400, '手机号需为 11 位数字。')
  const emailText = String(email || '').trim()
  if (emailText && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailText)) {
    throw dbError(400, '邮箱格式不正确。')
  }

  const db = readDatabase()
  if (findUser(db, name)) throw dbError(409, '该用户名已被注册，换一个试试～')

  const user = {
    id: db.nextId,
    username: name,
    passwordHash: hashPassword(pass),
    nickname: nick || name,
    phone: phoneText,
    email: emailText,
    avatar: '🐷',
    createdAt: nowISO(),
    lastLoginAt: '',
    loginCount: 0,
    coupons: []
  }
  db.users.push(user)
  db.nextId += 1
  writeDatabase(db)
  return toProfile(user)
}

// 登录校验：用户名不存在或密码错误都返回 401，成功则更新登录统计。
export function verifyUser(username, password) {
  const db = readDatabase()
  const user = findUser(db, username)
  if (!user) throw dbError(401, '账号不存在，请先注册～')
  if (user.passwordHash !== hashPassword(password)) throw dbError(401, '密码不正确，请重新输入。')
  user.lastLoginAt = nowISO()
  user.loginCount = (Number.isSafeInteger(user.loginCount) ? user.loginCount : 0) + 1
  writeDatabase(db)
  return toProfile(user)
}

// 按用户名查询资料（用于 /profile 接口）。
export function getProfile(username) {
  const user = findUser(readDatabase(), username)
  if (!user) throw dbError(401, '登录已失效，请重新登录。')
  return toProfile(user)
}

// 更新资料：只接受白名单字段，忽略 attempt 改密码/用户名。
export function updateProfile(username, patch = {}) {
  const db = readDatabase()
  const user = findUser(db, username)
  if (!user) throw dbError(401, '登录已失效，请重新登录。')

  if (patch.nickname !== undefined) {
    const nick = String(patch.nickname || '').trim()
    if (nick.length === 0 || nick.length > 16) throw dbError(400, '昵称需为 1~16 个字符。')
    user.nickname = nick
  }
  if (patch.phone !== undefined) {
    const phoneText = String(patch.phone || '').trim()
    if (phoneText && !/^1\d{10}$/.test(phoneText)) throw dbError(400, '手机号需为 11 位数字。')
    user.phone = phoneText
  }
  if (patch.email !== undefined) {
    const emailText = String(patch.email || '').trim()
    if (emailText && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailText)) {
      throw dbError(400, '邮箱格式不正确。')
    }
    user.email = emailText
  }
  if (patch.avatar !== undefined && typeof patch.avatar === 'string') {
    user.avatar = patch.avatar.slice(0, 4) || '🐷'
  }
  writeDatabase(db)
  return toProfile(user)
}

// 账号总数，给个人中心显示「本地库规模」。
export function accountCount() {
  return readDatabase().users.length
}

/* ------------------------------- 优惠券 ------------------------------- */

// 模板列表 + 当前用户是否已领，供首页/券中心渲染领取态。
export function listCouponTemplates(username) {
  const user = username ? findUser(readDatabase(), username) : null
  const owned = new Set(user ? (user.coupons || []).map(coupon => coupon.templateId) : [])
  return couponTemplates.map(template => ({ ...template, claimed: owned.has(template.id) }))
}

// 我的券包：按领取时间倒序；顺手把已过期但未核销的券标记为 expired。
export function listMyCoupons(username) {
  const db = readDatabase()
  const user = findUser(db, username)
  if (!user) throw dbError(401, '登录已失效，请重新登录。')
  const now = Date.now()
  for (const coupon of user.coupons) {
    if (coupon.status === 'unused' && coupon.expireAt < now) coupon.status = 'expired'
  }
  writeDatabase(db)
  return [...user.coupons].sort((a, b) => b.claimedAt - a.claimedAt)
}

// 领券：每种券每人限领一张，重复领取直接返回已有券并带提示。
export function claimCoupon(username, templateId) {
  const template = findCouponTemplate(templateId)
  if (!template) throw dbError(404, '券不存在或已下架。')
  const db = readDatabase()
  const user = findUser(db, username)
  if (!user) throw dbError(401, '登录已失效，请重新登录。')
  const existing = user.coupons.find(coupon => coupon.templateId === templateId)
  if (existing) {
    const coupon = { ...existing, repeated: true }
    return coupon
  }
  const coupon = makeCoupon(template)
  user.coupons.push(coupon)
  writeDatabase(db)
  return { ...coupon }
}

// 核销：结算下单时把券标记为 used；校验归属、状态与门槛。
export function useCoupon(username, couponId, orderAmount) {
  const db = readDatabase()
  const user = findUser(db, username)
  if (!user) throw dbError(401, '登录已失效，请重新登录。')
  const coupon = user.coupons.find(item => item.id === couponId)
  if (!coupon) throw dbError(404, '优惠券不存在。')
  if (coupon.status !== 'unused') throw dbError(409, '这张券已使用或已过期。')
  if (coupon.expireAt < Date.now()) {
    coupon.status = 'expired'
    writeDatabase(db)
    throw dbError(409, '这张券已过期。')
  }
  if (Number(orderAmount) < coupon.threshold) {
    throw dbError(400, `订单满 ${coupon.threshold} 元才能使用该券。`)
  }
  coupon.status = 'used'
  coupon.usedAt = Date.now()
  writeDatabase(db)
  return { ...coupon }
}
