/* 【讲解注释】api/auth.js —— 登录 / 注册 / 资料接口
 * 调用模拟后端的 /login、/register、/profile，由本地假数据库校验账号与密码。
 * 对应讲解：登录、注册动作最终落到这里发请求。 */
import { http } from './http.js'

// 登录：用户名 + 密码，由假数据库校验。
export function login(credentials) {
  return http.post('/login', { username: credentials.username, password: credentials.password })
}

// 注册：写入假数据库，成功后直接返回 token 与 profile（注册即登录）。
export function register(info) {
  return http.post('/register', {
    username: info.username,
    password: info.password,
    nickname: info.nickname,
    phone: info.phone,
    email: info.email
  })
}

// 查询当前登录用户的资料。
export function getProfile() {
  return http.get('/profile')
}

// 更新昵称 / 手机号 / 邮箱 / 头像。
export function updateProfile(patch) {
  return http.put('/profile', patch)
}
