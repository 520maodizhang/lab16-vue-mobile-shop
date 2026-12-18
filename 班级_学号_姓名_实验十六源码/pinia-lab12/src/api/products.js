/* 【讲解注释】api/products.js —— 商品/分类接口函数
 * 只负责拼地址、发请求；返回值已在拦截器里解包为业务数据。
 * 对应讲解：请求层把“地址与参数”集中管理，页面不写死接口地址。 */
// 商品相关接口，返回值已在拦截器中解包为业务数据。
import { http } from './http.js'

export function getCategories() {
  return http.get('/categories')
}

export function getBrands() {
  return http.get('/brands')
}

export function getSellers() {
  return http.get('/sellers')
}

export function getProducts({ keyword = '', category = '', brand = '', seller = '', minPrice = '', maxPrice = '', simulate = 'normal' } = {}) {
  return http.get('/products', { params: { keyword, category, brand, seller, minPrice, maxPrice, simulate } })
}

export function getProductDetail(id, { simulate = 'normal' } = {}) {
  return http.get(`/products/${id}`, { params: { simulate } })
}
