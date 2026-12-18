<script setup>
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { useUserStore } from '../stores/user.js'

const router = useRouter()
const userStore = useUserStore()
const { profile, error } = storeToRefs(userStore)

const nickname = ref(profile.value?.nickname || '')
const phone = ref(profile.value?.phone || '')
const email = ref(profile.value?.email || '')
const avatar = ref(profile.value?.avatar || '🐷')
const saving = ref(false)
const avatars = ['🐷', '🐽', '🐖', '🐗', '🐻', '🐼']

async function handleSave() {
  if (saving.value) return
  saving.value = true
  const ok = await userStore.updateProfile({
    nickname: nickname.value,
    phone: phone.value,
    email: email.value,
    avatar: avatar.value
  })
  saving.value = false
  if (ok) {
    showToast('资料已保存到猪猪小金库')
    router.replace('/profile')
  } else {
    showToast(error.value || '保存失败')
  }
}
</script>

<template>
  <section class="page-body">
    <div class="notice-strip" style="margin-top:0">
      <span class="notice-label">🐷 猪猪提示</span>
      <span class="notice-text">改完点保存，猪猪帮你记牢～</span>
      <span class="notice-emoji">📝</span>
    </div>

    <van-cell-group inset title="选择头像">
      <div class="avatar-picker">
        <button
          v-for="item in avatars" :key="item" type="button"
          class="avatar-option" :class="{ active: avatar === item }"
          @click="avatar = item"
        >{{ item }}</button>
      </div>
    </van-cell-group>

    <van-cell-group inset title="资料">
      <van-field v-model="nickname" label="昵称" placeholder="1~16 个字符" maxlength="16" clearable />
      <van-field v-model="phone" label="手机号" type="tel" placeholder="11 位手机号" maxlength="11" clearable />
      <van-field v-model="email" label="邮箱" type="email" placeholder="name@example.com" clearable />
    </van-cell-group>

    <p v-if="error" class="error-message" role="alert">{{ error }}</p>

    <div class="form-actions">
      <van-button type="primary" block :loading="saving" loading-text="保存中……" @click="handleSave">
        保存资料
      </van-button>
      <van-button block @click="router.replace('/profile')">取消</van-button>
    </div>
  </section>
</template>
