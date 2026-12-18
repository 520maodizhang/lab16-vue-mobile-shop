/* ============================================================================
 * 【讲解注释】main.js —— 应用入口
 * ----------------------------------------------------------------------------
 *  - 创建 Vue 应用、Pinia、Router。
 *  - 全局注册用到的 Vant 组件与样式（这里是全量引入，构建体积偏大，属可优化项）。
 *  - ★ pinia.use(persistStore)：注册持久化插件（store 里声明了 persist 才会生效）。
 * 对应讲解：讲“Vant 引入方式 / 持久化插件挂载”指这里。
 * ========================================================================== */
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import {
  Button, Cell, CellGroup, Checkbox, ConfigProvider, Dialog, DropdownItem, DropdownMenu,
  Empty, Field, Icon, Image, Loading, NavBar, NoticeBar, Popup, Search, Stepper, Swipe,
  SwipeCell, SwipeItem, Tab, Tabbar, TabbarItem, Tabs, Tag, Toast
} from 'vant'
import 'vant/lib/index.css'
import './style.css'
import App from './App.vue'
import router from './router/index.js'
import { persistStore } from './stores/persist.js'

// 全局注册本工程用到的 Vant 组件与插件。
const vantComponents = [
  Button, Cell, CellGroup, Checkbox, ConfigProvider, Dialog, DropdownItem, DropdownMenu,
  Empty, Field, Icon, Image, Loading, NavBar, NoticeBar, Popup, Search, Stepper, Swipe,
  SwipeCell, SwipeItem, Tab, Tabbar, TabbarItem, Tabs, Tag, Toast
]

const pinia = createPinia()
pinia.use(persistStore)

const app = createApp(App)
vantComponents.forEach(component => app.use(component))
app.use(pinia).use(router).mount('#app')
