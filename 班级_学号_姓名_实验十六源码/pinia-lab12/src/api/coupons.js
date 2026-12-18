/* 【讲解注释】api/coupons.js —— 优惠券接口
 * 走统一 http（内置假后端）：模板列表游客可读，券包/领券/核销需登录 token。
 * 对应讲解：领券动作最终落到这里发请求，与商品/账号接口同一套请求层。 */
import { http } from './http.js'

// 券模板列表（带当前用户 claimed 领取态）。
export function getCouponTemplates() {
  return http.get('/coupons/templates')
}

// 我的券包。
export function getMyCoupons() {
  return http.get('/coupons/mine')
}

// 领取一张券。
export function claimCoupon(templateId) {
  return http.post('/coupons/claim', { templateId })
}

// 下单时核销一张券。
export function useCoupon(couponId, orderAmount) {
  return http.post('/coupons/use', { couponId, orderAmount })
}
