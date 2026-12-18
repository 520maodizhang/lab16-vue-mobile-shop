/* ============================================================================
 * 【讲解注释】stores/favorites.js —— 收藏 Store（个人改进①）
 * ----------------------------------------------------------------------------
 *  - add() 对已收藏商品直接返回 false 并提示“已在收藏中”——从数据层保证幂等，
 *    所以重复点击收藏不会产生重复记录。
 *  - toggle()：未收藏则 add、已收藏则 remove，实现“收藏 / 已收藏”单按钮切换。
 *  - persist 白名单持久化 items(vue-shop:favorites)，恢复时丢弃已不存在的商品。
 * 对应讲解：PPT 第 3 页“收藏”。
 * ========================================================================== */
import { defineStore } from 'pinia'
import { restoreFavorites } from '../utils/persistValidation.js'

// 个人改进一：商品收藏。收藏项持久化，重复收藏不会产生重复记录。
export const useFavoriteStore = defineStore('favorites', {
  persist: { paths: ['items'], sanitize: restoreFavorites },
  state: () => ({ items: [], tip: '' }),
  getters: {
    count: state => state.items.length,
    isEmpty: state => state.items.length === 0,
    isFavorite: state => id => state.items.some(item => item.id === id)
  },
  actions: {
    add(product) {
      if (!product || !Number.isSafeInteger(product.id)) {
        this.tip = '商品数据无效，无法收藏。'
        return false
      }
      if (this.isFavorite(product.id)) {
        this.tip = `“${product.name}”已在收藏中，未重复添加。`
        return false
      }
      this.items.push({ id: product.id, name: product.name, price: product.price, image: product.image })
      this.tip = `已收藏“${product.name}”。`
      return true
    },
    remove(id) {
      const index = this.items.findIndex(item => item.id === id)
      if (index < 0) {
        this.tip = '该商品不在收藏列表。'
        return false
      }
      this.items.splice(index, 1)
      this.tip = '已取消收藏。'
      return true
    },
    // 收藏按钮统一入口：未收藏则收藏，已收藏则取消。
    toggle(product) {
      return this.isFavorite(product.id) ? this.remove(product.id) : this.add(product)
    }
  }
})
