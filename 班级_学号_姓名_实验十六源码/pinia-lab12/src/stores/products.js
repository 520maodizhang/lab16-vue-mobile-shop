/* ============================================================================
 * 【讲解注释】stores/products.js —— 商品列表 Store
 * ----------------------------------------------------------------------------
 *  - state：list 列表、loading/error/loaded 三态、categories、activeQuery。
 *  - isEmpty：请求结束 & 无错误 & 列表为空 → 空状态。
 *  - ★ requestId 防竞态：每次 load 自增 requestId，响应回来“只有仍是最新的”才写入；
 *    这样快速切关键词/价格时，旧请求晚回来也不会覆盖新结果（配合页面 320ms 防抖）。
 * 对应讲解：PPT 第 6 页“requestId 防竞态”。
 * ========================================================================== */
import { defineStore } from 'pinia'
import { getCategories, getProducts, getBrands, getSellers } from '../api/products.js'

// 商品列表 Store：集中管理请求等待、失败、空数据与结果统计。
export const useProductStore = defineStore('products', {
  state: () => ({
    list: [],
    categories: [],
    brands: [],
    sellers: [],
    loading: false,
    error: '',
    loaded: false,
    activeQuery: null,
    requestId: 0
  }),
  getters: {
    // 空数据：请求已结束、没有错误、结果长度为 0。
    isEmpty: state => state.loaded && !state.loading && !state.error && state.list.length === 0,
    resultCount: state => state.list.length,
    priceTotal: state => state.list.reduce((sum, product) => sum + product.price, 0),
    outOfStockCount: state => state.list.filter(product => product.stock === 0).length
  },
  actions: {
    async loadCategories() {
      if (this.categories.length) return
      try {
        const { list } = await getCategories()
        this.categories = list
      } catch {
        this.categories = []
      }
    },
    async loadFacets() {
      try {
        const [brandsRes, sellersRes] = await Promise.all([getBrands(), getSellers()])
        this.brands = brandsRes.list || []
        this.sellers = sellersRes.list || []
      } catch {
        this.brands = []
        this.sellers = []
      }
    },
    // 用 requestId 丢弃过期响应，避免快速切换筛选时旧结果覆盖新结果。
    async load(filters) {
      const requestId = ++this.requestId // ★ 自增请求号：响应回来若已非最新则丢弃，防竞态
      this.loading = true
      this.error = ''
      this.activeQuery = { ...filters }
      try {
        const data = await getProducts(filters)
        if (requestId !== this.requestId) return false
        this.list = data.list
        this.loaded = true
        return true
      } catch (error) {
        if (requestId !== this.requestId) return false
        this.list = []
        this.loaded = true
        this.error = error.message || '商品加载失败，请重试。'
        return false
      } finally {
        if (requestId === this.requestId) this.loading = false
      }
    }
  }
})
