/* ============================================================================
 * data/coupons.js —— 优惠券模板（可领取的券种）
 * ----------------------------------------------------------------------------
 * 每张模板一个 id，用户领取后会在「假数据库」里生成一张属于他的券实例。
 * threshold 满减门槛 / amount 面额 / validDays 领取后有效天数。
 * 首页展示的 4 张券与这里一一对应（5/10/20/50，满 29/59/99/199）。
 * ========================================================================== */

export const couponTemplates = [
  { id: 'c5', amount: 5, threshold: 29, title: '猪猪新人券', validDays: 30, color: '#FF6E8A' },
  { id: 'c10', amount: 10, threshold: 59, title: '满减福利券', validDays: 30, color: '#FF9F1C' },
  { id: 'c20', amount: 20, threshold: 99, title: '爆款专享券', validDays: 15, color: '#E01E40' },
  { id: 'c50', amount: 50, threshold: 199, title: '大额神券', validDays: 7, color: '#FF6E8A' }
]

// 供 store / 结算页按 id 取模板。
export function findCouponTemplate(id) {
  return couponTemplates.find(item => item.id === id) || null
}
