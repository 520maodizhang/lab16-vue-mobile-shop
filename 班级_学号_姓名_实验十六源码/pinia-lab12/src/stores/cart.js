/* ============================================================================
 * 【讲解注释】stores/cart.js —— 购物车 Store（含个人改进②：勾选小计）
 * ----------------------------------------------------------------------------
 *  - totalCount / totalAmount：全部数量与金额；金额先按“分”累计再 /100，避免浮点误差。
 *  - selectedIds + isSelected / selectedItems / selectedCount / selectedAmount / allSelected：
 *    个人改进②“勾选小计”，实时计算已选件数与金额。
 *  - addProduct：先校验数据与库存，再决定“合并 / 拒绝 / 新增”，新增或合并都自动加入勾选。
 *  - removeProduct 同步移除勾选；removeSelected 一次删掉已选项并清空勾选集合。
 *  - persist：白名单持久化 items 与 selectedIds，刷新/退出按规则恢复或清空。
 * 对应讲解：PPT 第 3 页“购物车”；讲“勾选小计”指 selectedAmount 那段。
 * ========================================================================== */
import { defineStore } from 'pinia'
import { restoreCart } from '../utils/persistValidation.js'

// 购物车 Store：商品合并、数量边界、金额统计，以及新增的勾选小计。
export const useCartStore = defineStore('cart', {
  persist: { paths: ['items', 'selectedIds'], sanitize: restoreCart },
  state: () => ({ items: [], selectedIds: [], tip: '' }),
  getters: {
    kindCount: state => state.items.length,
    totalCount: state => state.items.reduce((sum, item) => sum + item.quantity, 0),
    totalAmount: state => state.items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100,
    isSelected: state => id => state.selectedIds.includes(id),
    selectedItems: state => state.items.filter(item => state.selectedIds.includes(item.id)),
    selectedKindCount() {
      return this.selectedItems.length
    },
    selectedCount() {
      return this.selectedItems.reduce((sum, item) => sum + item.quantity, 0)
    },
    // 勾选金额同样以“分”为单位累计，避免浮点误差。
    selectedAmount() {
      return this.selectedItems.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0) / 100
    },
    allSelected: state => state.items.length > 0 && state.selectedIds.length === state.items.length
  },
  actions: {
    addProduct(product) {
      if (!product || !Number.isSafeInteger(product.id) || !Number.isSafeInteger(product.stock) || product.stock <= 0 || !Number.isFinite(product.price) || product.price < 0 || typeof product.name !== 'string') {
        this.tip = '商品缺货或数据无效，不能加入购物车。'
        return false
      }
      const item = this.items.find(item => item.id === product.id)
      if (item) {
        item.stock = Math.min(item.stock, product.stock)
        if (item.quantity >= item.stock) { this.tip = '已达到库存上限。'; return false }
        item.quantity += 1
      } else {
        this.items.push({ id: product.id, name: product.name, price: product.price, stock: product.stock, image: product.image, quantity: 1 })
      }
      if (!this.selectedIds.includes(product.id)) this.selectedIds.push(product.id)
      this.tip = `已将“${product.name}”加入购物车。`
      return true
    },
    removeProduct(id) {
      const index = this.items.findIndex(item => item.id === id)
      if (index < 0) return false
      this.items.splice(index, 1)
      this.selectedIds = this.selectedIds.filter(selected => selected !== id)
      this.tip = '商品已删除。'
      return true
    },
    increaseQuantity(id) {
      const item = this.items.find(item => item.id === id)
      if (!item) return false
      if (item.quantity >= item.stock) { this.tip = '已达到库存上限。'; return false }
      item.quantity += 1
      this.tip = '数量已增加。'
      return true
    },
    decreaseQuantity(id) {
      const item = this.items.find(item => item.id === id)
      if (!item) return false
      if (item.quantity <= 1) return this.removeProduct(id)
      item.quantity -= 1
      this.tip = '数量已减少。'
      return true
    },
    // 直接设置数量，供步进器调用；越界时以库存为上限。
    setQuantity(id, quantity) {
      const item = this.items.find(item => item.id === id)
      if (!item || !Number.isFinite(quantity)) return false
      item.quantity = Math.min(Math.max(Math.trunc(quantity), 1), item.stock)
      return true
    },
    setSelected(id, checked) {
      const exists = this.items.some(item => item.id === id)
      if (!exists) return false
      const selected = new Set(this.selectedIds)
      if (checked) selected.add(id)
      else selected.delete(id)
      this.selectedIds = [...selected]
      return true
    },
    // 全选开关同样以布尔值写入，供复选框双向绑定。
    setAllSelected(checked) {
      this.selectedIds = checked ? this.items.map(item => item.id) : []
      this.tip = checked ? '已全选所有商品。' : '已取消全部勾选。'
    },
    toggleSelectAll() {
      this.setAllSelected(!this.allSelected)
    },
    removeSelected() {
      if (this.selectedIds.length === 0) { this.tip = '请先勾选要删除的商品。'; return false }
      const count = this.selectedIds.length
      this.items = this.items.filter(item => !this.selectedIds.includes(item.id))
      this.selectedIds = []
      this.tip = `已删除选中的 ${count} 种商品。`
      return true
    },
    clearCart() {
      this.items = []
      this.selectedIds = []
      this.tip = '购物车已清空。'
    }
  }
})
