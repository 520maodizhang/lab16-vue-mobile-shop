/* ============================================================================
 * stores/coupons.js —— 优惠券 Store
 * ----------------------------------------------------------------------------
 *  - templates：可领取的券模板（带 claimed 领取态）；mine：我的券包。
 *  - 券数据存在假数据库（按用户隔离），所以这里用 refresh() 按需拉取，不做
 *    pinia 持久化：登录后拉一次，领取/核销后原地更新。
 *  - availableCoupons(originAmount)：结算页按门槛筛出可用券。
 * 对应讲解：领券 → 券包 → 结算抵扣的数据流。
 * ========================================================================== */
import { defineStore } from 'pinia'
import {
  getCouponTemplates, getMyCoupons, claimCoupon as claimRequest, useCoupon as useRequest
} from '../api/coupons.js'

export const useCouponStore = defineStore('coupons', {
  state: () => ({ templates: [], mine: [], tip: '', loading: false }),
  getters: {
    // 可用券（未使用、未过期），按面额从大到小，结算页优先推荐大额。
    availableCoupons: state => (originAmount = 0) => state.mine
      .filter(coupon => coupon.status === 'unused' && coupon.expireAt > Date.now())
      .filter(coupon => originAmount >= coupon.threshold)
      .slice()
      .sort((a, b) => b.amount - a.amount),
    unusedCount: state => state.mine.filter(coupon => coupon.status === 'unused' && coupon.expireAt > Date.now()).length
  },
  actions: {
    // 刷新模板 + 我的券包；游客只拉模板（接口内部按 token 判定 claimed）。
    async refresh(loggedIn) {
      this.loading = true
      try {
        this.templates = await getCouponTemplates()
        this.mine = loggedIn ? await getMyCoupons() : []
      } catch (error) {
        this.tip = error.message || '优惠券加载失败。'
      } finally {
        this.loading = false
      }
    },
    // 领券：失败返回 false 并把原因写进 tip；成功刷新券包与模板领取态。
    async claim(templateId, loggedIn) {
      if (!loggedIn) return false
      this.loading = true
      try {
        await claimRequest(templateId)
        await this.refresh(true)
        this.tip = '领取成功，券已放进你的券包～'
        return true
      } catch (error) {
        this.tip = error.message || '领取失败，请重试。'
        return false
      } finally {
        this.loading = false
      }
    },
    // 核销：下单成功后调用，按券 id 标记 used。
    async use(couponId, orderAmount) {
      try {
        await useRequest(couponId, orderAmount)
        const local = this.mine.find(item => item.id === couponId)
        if (local) { local.status = 'used'; local.usedAt = Date.now() }
        return true
      } catch {
        return false
      }
    },
    clear() {
      this.mine = []
    }
  }
})
