<script setup>
/* ============================================================================
 * CouponsView.vue —— 领券中心 + 我的券包
 *  - 上半：平台可领的券模板，点击领取（游客弹注册/登录，登录后自动补领）。
 *  - 下半：我的券包，分「可用 / 已使用 / 已过期」三栏，可用券可一键去逛。
 * 数据来自 couponStore（假数据库按用户隔离）。
 * ========================================================================== */
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { useUserStore } from '../stores/user.js'
import { useCouponStore } from '../stores/coupons.js'
import { requestCouponLogin } from '../utils/authGate.js'
import PigSticker from '../components/PigSticker.vue'

const router = useRouter()
const userStore = useUserStore()
const couponStore = useCouponStore()
const active = ref(0)

const templates = computed(() => couponStore.templates)
const mine = computed(() => couponStore.mine)
const now = Date.now()
const usable = computed(() => mine.value.filter(c => c.status === 'unused' && c.expireAt > now))
const used = computed(() => mine.value.filter(c => c.status === 'used'))
const expired = computed(() => mine.value.filter(c => c.status === 'expired' || (c.status === 'unused' && c.expireAt <= now)))

const listByTab = computed(() => [usable.value, used.value, expired.value][active.value] || [])
const claimedTemplateIds = computed(() => new Set(usable.value.map(c => c.templateId)))

function formatDate(ts) {
  if (!ts) return '—'
  const d = new Date(ts)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('zh-CN')
}

async function claim(template) {
  if (!userStore.isLoggedIn) { requestCouponLogin(template.id); return }
  const ok = await couponStore.claim(template.id, true)
  showToast({ message: couponStore.tip, type: ok ? 'success' : 'fail' })
}

function goShop() {
  router.push('/products')
}

onMounted(() => couponStore.refresh(userStore.isLoggedIn))
</script>

<template>
  <section class="page-body coupons-page">
    <div class="coupon-page-head reveal in">
      <PigSticker type="real2" :size="44" />
      <div>
        <h2>领券中心</h2>
        <p>先领券再下单，猪猪帮你省钱 🐷</p>
      </div>
    </div>

    <!-- 可领取的券模板 -->
    <div class="section-title reveal in"><span class="bar"></span>可领好券</div>
    <div class="coupon-claim-grid reveal in">
      <div
        v-for="t in templates" :key="t.id" class="claim-card"
        :class="{ 'claim-card-done': claimedTemplateIds.has(t.id) }"
        @click="claim(t)"
      >
        <div class="claim-amount"><small>¥</small>{{ t.amount }}</div>
        <div class="claim-info">
          <strong>{{ t.title }}</strong>
          <span>满 {{ t.threshold }} 元可用 · {{ t.validDays }} 天有效</span>
        </div>
        <div class="claim-btn">{{ claimedTemplateIds.has(t.id) ? '已领取' : '领取' }}</div>
      </div>
      <div v-if="!templates.length" class="state-block"><van-loading size="18">猪猪正在备券…</van-loading></div>
    </div>

    <!-- 我的券包 -->
    <div class="section-title reveal in"><span class="bar"></span>我的券包</div>
    <van-tabs v-model:active="active" line-width="28" class="coupon-tabs reveal in">
      <van-tab title="可用" />
      <van-tab title="已使用" />
      <van-tab title="已过期" />
    </van-tabs>

    <div v-if="listByTab.length" class="wallet-list">
      <div v-for="c in listByTab" :key="c.id" class="wallet-card" :class="{ 'wallet-dim': c.status !== 'unused' }">
        <div class="wallet-left">
          <div class="wallet-amount"><small>¥</small>{{ c.amount }}</div>
          <div class="wallet-cond">满 {{ c.threshold }} 可用</div>
        </div>
        <div class="wallet-mid">
          <strong>{{ c.title }}</strong>
          <span v-if="c.status === 'used'">使用于 {{ formatDate(c.usedAt) }}</span>
          <span v-else-if="c.status === 'expired'">已于 {{ formatDate(c.expireAt) }} 过期</span>
          <span v-else>有效期至 {{ formatDate(c.expireAt) }}</span>
        </div>
        <van-button
          v-if="active === 0" class="wallet-go" size="mini" round type="primary"
          @click="goShop"
        >去使用</van-button>
        <span v-else class="wallet-status">{{ c.status === 'used' ? '已使用' : '已过期' }}</span>
      </div>
    </div>
    <div v-else class="empty-pig wallet-empty">
      <PigSticker type="real4" :size="90" />
      <p>{{ active === 0 ? '券包空空的，快去上面领几张吧～' : (active === 1 ? '还没有用过的券。' : '没有过期的券，真棒！') }}</p>
    </div>
  </section>
</template>
