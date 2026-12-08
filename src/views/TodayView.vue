<script setup>
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import EmptyState from '@/components/EmptyState.vue'
import PackImage from '@/components/PackImage.vue'
import { logs, sortedLogs, settings, removeLog, repeatLog } from '@/lib/store'
import { openLog, notify } from '@/lib/ui'
import { dateKey, todayKey, addDays, formatFullDate, formatTime } from '@/lib/dates'
import { summarize, costOf, percent } from '@/lib/stats'
import { ensureCatalog, findProduct } from '@/lib/catalog'

const todayLogs = computed(() =>
  sortedLogs.value.filter((log) => dateKey(new Date(log.at)) === todayKey())
)

const today = computed(() => summarize(todayLogs.value))

const yesterdayCount = computed(() =>
  logs.value
    .filter((log) => dateKey(new Date(log.at)) === addDays(todayKey(), -1))
    .reduce((sum, log) => sum + log.count, 0)
)

const limit = computed(() => Math.max(1, Number(settings.value.dailyLimit) || 20))
const pct = computed(() => Math.min(100, percent(today.value.count, limit.value)))
const remaining = computed(() => limit.value - today.value.count)

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 5) return '夜深了'
  if (hour < 11) return '早上好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

const subtitle = computed(() => {
  const diff = today.value.count - yesterdayCount.value
  if (!yesterdayCount.value) return '昨天没有记录，今天想记几支？'
  if (diff === 0) return '和昨天持平，节奏很稳。'
  if (diff < 0) return `比昨天少了 ${Math.abs(diff)} 支。`
  return `比昨天多了 ${diff} 支，慢一点。`
})

const ringStyle = computed(() => ({
  '--p': pct.value,
  '--ring': today.value.count > limit.value ? 'var(--danger)' : 'var(--amber)'
}))

const recent = computed(() => {
  const seen = new Set()
  const list = []
  for (const log of sortedLogs.value) {
    const key = log.productId || log.name
    if (seen.has(key)) continue
    seen.add(key)
    list.push(log)
    if (list.length >= 5) break
  }
  return list
})

function again(log) {
  repeatLog(log)
  notify(`再来一支「${log.name}」`, 'success')
}

function remove(log) {
  removeLog(log.id)
  notify('已删除这条记录')
}

function logFromRecent(log) {
  const product = log.productId ? findProduct(log.productId) : null
  openLog(product)
}

onMounted(() => {
  ensureCatalog().catch(() => {})
})
</script>

<template>
  <div class="page container">
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">{{ formatFullDate(todayKey()) }}</p>
        <h1>{{ greeting }}</h1>
        <p class="hero-sub">{{ subtitle }}</p>
        <div class="hero-actions">
          <button class="btn btn-primary" type="button" @click="openLog()">＋ 记一支</button>
          <RouterLink to="/stats" class="btn">看看趋势</RouterLink>
        </div>
      </div>

      <div class="ring" :style="ringStyle">
        <div class="ring-inner">
          <strong>{{ today.count }}</strong>
          <span>支 · 目标 {{ limit }}</span>
          <em v-if="remaining >= 0">还可 {{ remaining }} 支</em>
          <em v-else class="over">超出 {{ Math.abs(remaining) }} 支</em>
        </div>
      </div>
    </section>

    <section class="metrics">
      <div class="metric">
        <span class="metric-label">今日花费</span>
        <strong>¥{{ today.cost.toFixed(2) }}</strong>
        <span class="metric-hint">按单包价折算</span>
      </div>
      <div class="metric">
        <span class="metric-label">焦油摄入</span>
        <strong>{{ today.tar.toFixed(1) }}<small>mg</small></strong>
        <span class="metric-hint">烟碱 {{ today.nic.toFixed(1) }} mg</span>
      </div>
      <div class="metric">
        <span class="metric-label">今日记录</span>
        <strong>{{ today.entries }}<small>次</small></strong>
        <span class="metric-hint">{{ yesterdayCount }} 支在昨天</span>
      </div>
    </section>

    <section v-if="recent.length" class="quick">
      <div class="section-head">
        <h2>最近抽过</h2>
        <RouterLink to="/catalog" class="section-link">去图鉴挑选</RouterLink>
      </div>
      <div class="quick-row">
        <button
          v-for="log in recent"
          :key="log.id"
          type="button"
          class="quick-item"
          @click="logFromRecent(log)"
        >
          <span class="quick-thumb">
            <PackImage
              :src="log.productId ? findProduct(log.productId)?.cover : ''"
              :name="log.name"
              :brand="log.brand"
              ratio="3 / 4"
              padding="2px"
            />
          </span>
          <span class="quick-copy">
            <strong>{{ log.name }}</strong>
            <small>{{ log.brand || '手动记录' }}</small>
          </span>
        </button>
      </div>
    </section>

    <section class="today">
      <div class="section-head">
        <h2>今日时间线</h2>
        <span class="section-note">{{ todayLogs.length }} 条记录</span>
      </div>

      <EmptyState
        v-if="!todayLogs.length"
        glyph="烟"
        title="今天还没有点火"
        text="记录第一支烟，开始了解自己的节奏。所有数据只留在你的浏览器里。"
      >
        <button class="btn btn-primary" type="button" @click="openLog()">记下第一支</button>
      </EmptyState>

      <div v-else class="timeline">
        <article v-for="log in todayLogs" :key="log.id" class="log-row">
          <div class="log-time">
            <strong>{{ formatTime(log.at) }}</strong>
            <span>{{ costOf(log) ? `¥${costOf(log).toFixed(2)}` : '—' }}</span>
          </div>
          <div class="log-main">
            <div class="log-title">
              <strong>{{ log.name }}</strong>
              <span class="log-count">×{{ log.count }}</span>
            </div>
            <div class="log-meta">
              <span v-if="log.brand">{{ log.brand }}</span>
              <span v-if="log.mood" class="mood">{{ log.mood }}</span>
              <span v-if="log.location">{{ log.location }}</span>
              <span v-if="log.tar != null">{{ log.tar }}mg</span>
            </div>
            <p v-if="log.note" class="log-note">{{ log.note }}</p>
          </div>
          <div class="log-actions">
            <button type="button" title="再来一支" @click="again(log)">＋1</button>
            <button type="button" class="danger" title="删除" @click="remove(log)">删除</button>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) auto;
  gap: 28px;
  align-items: center;
  padding: 34px 36px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  background:
    radial-gradient(38rem 22rem at 88% -30%, rgba(242, 115, 63, 0.28), transparent 58%),
    radial-gradient(30rem 20rem at 4% 120%, rgba(233, 169, 75, 0.12), transparent 62%),
    linear-gradient(150deg, rgba(255, 245, 232, 0.06), rgba(255, 245, 232, 0.015));
  box-shadow: var(--shadow-card);
}

.hero-copy .eyebrow {
  color: var(--amber);
}

.hero h1 {
  margin-top: 10px;
  font-family: var(--font-display);
  font-size: clamp(2.3rem, 5.4vw, 3.6rem);
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1.12;
}

.hero-sub {
  margin-top: 10px;
  color: var(--text-2);
  font-size: 0.9rem;
}

.hero-actions {
  display: flex;
  gap: 10px;
  margin-top: 24px;
}

.ring {
  --p: 0;
  position: relative;
  width: 164px;
  height: 164px;
  border-radius: 50%;
  background: conic-gradient(var(--ring) calc(var(--p) * 1%), rgba(255, 235, 214, 0.09) 0);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.ring::after {
  content: "";
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  border: 1px solid rgba(255, 235, 214, 0.08);
}

.ring-inner {
  width: 132px;
  height: 132px;
  border-radius: 50%;
  background: #171311;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  box-shadow: inset 0 0 0 1px rgba(255, 235, 214, 0.06);
}

.ring-inner strong {
  font-family: var(--font-display);
  font-size: 2.5rem;
  line-height: 1;
}

.ring-inner span {
  color: var(--muted);
  font-size: 0.7rem;
}

.ring-inner em {
  margin-top: 6px;
  font-style: normal;
  font-size: 0.66rem;
  color: var(--amber);
}

.ring-inner em.over {
  color: var(--danger);
}

.metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}

.metric {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 16px 18px;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.025);
}

.metric-label {
  color: var(--muted);
  font-size: 0.72rem;
  letter-spacing: 0.04em;
}

.metric strong {
  font-size: 1.5rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.metric strong small {
  margin-left: 2px;
  color: var(--muted);
  font-size: 0.72rem;
  font-weight: 500;
}

.metric-hint {
  color: var(--muted);
  font-size: 0.7rem;
}

.quick,
.today {
  margin-top: 34px;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.section-head h2 {
  font-family: var(--font-display);
  font-size: 1.15rem;
  letter-spacing: 0.04em;
}

.section-link,
.section-note {
  color: var(--muted);
  font-size: 0.76rem;
}

.section-link:hover {
  color: var(--amber);
}

.quick-row {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 10px;
}

.quick-item {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 12px 9px 9px;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.025);
  text-align: left;
  transition: border-color 0.18s ease, background 0.18s ease, transform 0.18s ease;
}

.quick-item:hover {
  border-color: rgba(233, 169, 75, 0.3);
  background: rgba(233, 169, 75, 0.06);
  transform: translateY(-1px);
}

.quick-thumb {
  width: 34px;
  flex-shrink: 0;
  border-radius: 6px;
  overflow: hidden;
}

.quick-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.quick-copy strong {
  font-size: 0.82rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-copy small {
  color: var(--muted);
  font-size: 0.7rem;
}

.timeline {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
  background: rgba(255, 245, 232, 0.02);
}

.log-row {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  padding: 16px 18px;
  border-bottom: 1px solid var(--line);
  transition: background 0.18s ease;
}

.log-row:last-child {
  border-bottom: 0;
}

.log-row:hover {
  background: rgba(255, 245, 232, 0.025);
}

.log-time {
  width: 62px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  font-variant-numeric: tabular-nums;
}

.log-time strong {
  font-size: 0.92rem;
  font-weight: 650;
}

.log-time span {
  margin-top: 2px;
  color: var(--muted);
  font-size: 0.7rem;
}

.log-main {
  flex: 1;
  min-width: 0;
}

.log-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.log-title strong {
  font-size: 0.95rem;
  font-weight: 650;
}

.log-count {
  color: var(--amber);
  font-size: 0.8rem;
}

.log-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: 4px;
  color: var(--muted);
  font-size: 0.74rem;
}

.log-meta .mood {
  color: var(--sage);
}

.log-note {
  margin-top: 6px;
  color: var(--text-2);
  font-size: 0.8rem;
  line-height: 1.55;
}

.log-actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
  opacity: 0.55;
  transition: opacity 0.18s ease;
}

.log-row:hover .log-actions {
  opacity: 1;
}

.log-actions button {
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  color: var(--text-2);
  font-size: 0.7rem;
}

.log-actions button:hover {
  border-color: var(--line-strong);
  color: var(--text);
}

.log-actions button.danger:hover {
  border-color: rgba(232, 112, 95, 0.4);
  color: var(--danger);
}

@media (max-width: 860px) {
  .hero {
    grid-template-columns: 1fr;
    padding: 26px;
    gap: 22px;
  }

  .ring {
    width: 138px;
    height: 138px;
  }

  .ring-inner {
    width: 110px;
    height: 110px;
  }

  .ring-inner strong {
    font-size: 2.1rem;
  }
}

@media (max-width: 640px) {
  .metrics {
    grid-template-columns: 1fr;
  }

  .log-row {
    gap: 12px;
    padding: 14px;
  }

  .log-time {
    width: 48px;
  }

  .log-actions button {
    padding: 0 8px;
  }
}
</style>
