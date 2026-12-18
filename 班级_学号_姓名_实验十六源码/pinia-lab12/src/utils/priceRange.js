/* ============================================================================
 * 【讲解注释】utils/priceRange.js —— 价格区间校验（个人改进③）
 * ----------------------------------------------------------------------------
 *  - 空字符串 / null 视为“未填写/不限制”；非数字忽略。
 *  - 两个值都存在且 min>max → 返回“最低价不能高于最高价”，页面据此“只提示、不发请求”。
 *  - 接口层 mockServer 再用同样规则校验一次(返回 400)，形成“双层校验”。
 * 对应讲解：PPT 第 6 页“价格区间：页面 + 接口双层校验”。
 * ========================================================================== */
// 价格区间校验：空条件视为不限制，最低价高于最高价时返回提示文案。
export function validatePriceRange(minPrice, maxPrice) {
  const min = toPrice(minPrice)
  const max = toPrice(maxPrice)
  if (min === null || max === null) return ''
  if (min < 0 || max < 0) return '价格不能为负数。'
  if (min > max) return '最低价不能高于最高价。' // ★ 页面据此“只提示、不发请求”
  return ''
}

export function toPrice(value) {
  if (value === '' || value === null || value === undefined) return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}
