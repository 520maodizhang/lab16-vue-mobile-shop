/* ============================================================================
 * 【讲解注释】router/index.js —— 路由表与登录守卫
 * ----------------------------------------------------------------------------
 *  - 动态路由 /products/:id、分类子路由 /category/*、通配兜底 404。
 *  - 购物车 / 结算 / 订单 / 个人中心用 meta.requiresAuth 标记为“受限页”。
 *  - ★ 全局前置守卫 beforeEach：访问受限页且未登录 → 跳 /login 并把原目标存进 redirect，
 *    登录成功后由登录页读 redirect 回跳（配合 utils/auth.resolveLoginTarget 做安全校验）。
 * 对应讲解：PPT 第 2 页“未登录被拦截 → 登录回跳”；讲路由就指这个文件。
 * ========================================================================== */
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import ProductView from '../views/ProductView.vue'
import ProductDetailView from '../views/ProductDetailView.vue'
import CartView from '../views/CartView.vue'
import CheckoutView from '../views/CheckoutView.vue'
import OrdersView from '../views/OrdersView.vue'
import FavoritesView from '../views/FavoritesView.vue'
import CategoryView from '../views/CategoryView.vue'
import CategoryProductsView from '../views/CategoryProductsView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import ProfileView from '../views/ProfileView.vue'
import EditProfileView from '../views/EditProfileView.vue'
import NotFoundView from '../views/NotFoundView.vue'
import ShopView from '../views/ShopView.vue'
import BrandsView from '../views/BrandsView.vue'
import CouponsView from '../views/CouponsView.vue'
import { isLoggedIn } from '../utils/auth.js'
import { openAuthGate } from '../utils/authGate.js'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/products', name: 'products', component: ProductView },
    { path: '/products/:id', name: 'product-detail', component: ProductDetailView },
    { path: '/brands', name: 'brands', component: BrandsView },
    { path: '/shop/:seller', name: 'shop', component: ShopView },
    // 领券中心游客可浏览领取；真正领券动作会弹登录，故这里不设 requiresAuth。
    { path: '/coupons', name: 'coupons', component: CouponsView },
    { path: '/cart', name: 'cart', component: CartView, meta: { requiresAuth: true } },
    // 个人改进④：结算确认页与订单页，均需登录。
    { path: '/checkout', name: 'checkout', component: CheckoutView, meta: { requiresAuth: true } },
    { path: '/orders', name: 'orders', component: OrdersView, meta: { requiresAuth: true } },
    // 个人改进一：收藏保存在本机，未登录也可查看。
    { path: '/favorites', name: 'favorites', component: FavoritesView },
    { path: '/profile', name: 'profile', component: ProfileView, meta: { requiresAuth: true } },
    { path: '/profile/edit', name: 'profile-edit', component: EditProfileView, meta: { requiresAuth: true } },
    { path: '/login', name: 'login', component: LoginView },
    { path: '/register', name: 'register', component: RegisterView },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
    {
      path: '/category',
      component: CategoryView,
      children: [
        { path: '', redirect: '/category/digital' },
        { path: 'digital', name: 'category-digital', component: CategoryProductsView, props: { category: '数码' } },
        { path: 'life', name: 'category-life', component: CategoryProductsView, props: { category: '生活' } },
        { path: 'clothes', name: 'category-clothes', component: CategoryProductsView, props: { category: '服饰' } },
        { path: 'food', name: 'category-food', component: CategoryProductsView, props: { category: '食品' } }
      ]
    }
  ]
})

// 全局前置守卫：受限页面未登录时弹出注册/登录面板（不跳走当前页面）。
// 先记录原目标，注册/登录成功后由 AuthGate 自动回跳。
router.beforeEach((to, from) => {
  if (to.meta.requiresAuth && !isLoggedIn()) {
    openAuthGate(to.fullPath)
    // 首次直达受限页时，底层先落到首页，避免出现空白页；面板仍浮在上方。
    if (from.name === undefined && to.path !== '/') return '/'
    return false
  }
  return true
})

export default router
