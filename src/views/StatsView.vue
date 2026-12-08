<script setup>
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import BarChart from '@/components/BarChart.vue'
import EmptyState from '@/components/EmptyState.vue'
import { logs, settings } from '@/lib/store'
import { openLog } from '@/lib/ui'
import {
  dailySeries,
  logsInDays,
  summarize,
  topBrands,
  topProducts,
  weekdayStats,
  streakInfo,
  percent
} from '@/lib/stats'
import { weekdayName } from '@/lib/dates'

const range = ref(30)
const ranges = [
  { value: 7, label: '7 天' },
  { value: 30, label: '30 天' },
  { value: 90, label: '90 天' }
]

const rangeLogs = computed(() => logsInDays(logs.value, range.value))
const summary = computed(() => summarize(rangeLogs.value))
const series = computed(() => dailySeries(rangeLogs.value, range.value))
const brandsTop = computed(() => topBrands(rangeLogs.value, 6))
const productsTop = computed(() => topProducts(rangeLogs.value, 5))
const weekdays = computed(() => weekdayStats(rangeLogs.value))
const streak = computed(() => streakInfo(logs.value))
const limit = computed(() => Math.max(1, Number(settings.value.dailyLimit) || 20))

const avgDaily = computed(() => summary.value.count / range.value)
const weekMax = computed(() => Math.max(1, ...weekdays.value.map((item) => item.count)))
const brandMax = computed(() => Math.max(1, ...brandsTop.value.map((item) => item.count)))

const activeDays = computed(
  () => new Set(rangeLogs.value.map((log) => new Date(log.at).toDateString())).size
)
const smokeFreeDays = computed(() => range.value - activeDays.value)
const overLimitDays = computed(() => series.value.filter((day) => day.count > limit.value).length)

function barWidth(value, max) {
  return `${Math.max(value ? 4 : 0, percent(value, max))}%`
}
</script>

<template>
  <div class="page container">
    <div class="page-head">
      <div>
        <p class="eyebrow">Insights</p>
        <h1 class="page-title">烟况统计</h1>
        <p class="page-sub">看看最近的节奏：抽了多少、花了多少、什么时候最容易点烟。</p>
      </div>
      <div class="range-tabs">
        <button
          v-for="item in ranges"
          :key="item.value"
          type="button"
          class="range-tab"
          :class="{ active: range === item.value }"
          @click="range = item.value"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <section class="kpis">
      <div class="kpi">
        <span class="kpi-label">总支数</span>
        <strong>{{ summary.count }}<small>支</small></strong>
        <span class="kpi-hint">{{ activeDays }} 天有记录</span>
      </div>
      <div class="kpi">
        <span class="kpi-label">日均</span>
        <strong>{{ avgDaily.toFixed(1) }}<small>支</small></strong>
        <span class="kpi-hint">目标 {{ limit }} 支 / 天</span>
      </div>
      <div class="kpi">
        <span class="kpi-label">估算花费</span>
        <strong>¥{{ summary.cost.toFixed(0) }}<small></small></strong>
        <span class="kpi-hint">按单包价折算</span>
      </div>
      <div class="kpi">
        <span class="kpi-label">焦油摄入</span>
        <strong>{{ (summary.tar / 1000).toFixed(1) }}<small>g</small></strong>
        <span class="kpi-hint">烟碱 {{ summary.nic.toFixed(1) }} mg</span>
      </div>
    </section>

    <EmptyState
      v-if="!summary.count"
      glyph="图"
      title="这段时间还没有记录"
      text="换一个时间范围，或者先记下一支，统计图就会长出来。"
    >
      <button class="btn btn-primary" type="button" @click="openLog()">记一支</button>
      <RouterLink to="/history" class="btn">查看全部记录</RouterLink>
    </EmptyState>

    <template v-else>
      <section class="block chart-block">
        <div class="block-head">
          <h2>每日支数</h2>
          <span class="muted">最近 {{ range }} 天 · 日均 {{ avgDaily.toFixed(1) }} 支</span>
        </div>
        <BarChart :data="series" :height="168" />
        <div class="chart-foot">
          <span>有记录 {{ activeDays }} 天</span>
          <span>无烟 {{ smokeFreeDays }} 天</span>
          <span>超出目标 {{ overLimitDays }} 天</span>
        </div>
      </section>

      <div class="two-col">
        <section class="block">
          <div class="block-head">
            <h2>星期分布</h2>
            <span class="muted">哪几天抽得最多</span>
          </div>
          <div class="week-list">
            <div v-for="day in weekdays" :key="day.index" class="week-row">
              <span class="week-label">周{{ weekdayName(day.index) }}</span>
              <div class="week-track">
                <div class="week-bar" :style="{ width: barWidth(day.count, weekMax) }"></div>
              </div>
              <span class="week-value">{{ day.count }}<small>支</small></span>
            </div>
          </div>
        </section>

        <section class="block">
          <div class="block-head">
            <h2>连续与目标</h2>
            <span class="muted">按自然日计算</span>
          </div>
          <div class="mini-stats">
            <div class="mini">
              <strong>{{ streak.current }}</strong>
              <span>当前连续记录天数</span>
            </div>
            <div class="mini">
              <strong>{{ streak.longest }}</strong>
              <span>最长连续记录</span>
            </div>
            <div class="mini">
              <strong>{{ streak.activeDays }}</strong>
              <span>累计有记录天数</span>
            </div>
            <div class="mini">
              <strong>{{ smokeFreeDays }}</strong>
              <span>本周期无烟天数</span>
            </div>
          </div>
          <p class="mini-note">
            {{ overLimitDays ? `有 ${overLimitDays} 天超过每日 ${limit} 支的目标。` : `这 ${range} 天都没有超过每日 ${limit} 支的目标。` }}
          </p>
        </section>
      </div>

      <div class="two-col">
        <section class="block">
          <div class="block-head">
            <h2>常抽品牌</h2>
            <span class="muted">按支数</span>
          </div>
          <div v-if="brandsTop.length" class="rank-list">
            <div v-for="(brand, index) in brandsTop" :key="brand.brand" class="rank-row">
              <span class="rank-no">{{ String(index + 1).padStart(2, '0') }}</span>
              <span class="rank-name">{{ brand.brand }}</span>
              <div class="rank-track">
                <div class="rank-bar" :style="{ width: barWidth(brand.count, brandMax) }"></div>
              </div>
              <span class="rank-value">{{ brand.count }}</span>
              <span class="rank-cost">¥{{ brand.cost.toFixed(0) }}</span>
            </div>
          </div>
          <p v-else class="muted small">还没有品牌数据。</p>
        </section>

        <section class="block">
          <div class="block-head">
            <h2>抽得最多的款</h2>
            <span class="muted">Top 5</span>
          </div>
          <div v-if="productsTop.length" class="product-list">
            <RouterLink
              v-for="(item, index) in productsTop"
              :key="item.name"
              :to="`/history?q=${encodeURIComponent(item.name)}`"
              class="product-row"
            >
              <span class="rank-no">{{ String(index + 1).padStart(2, '0') }}</span>
              <span class="product-copy">
                <strong>{{ item.name }}</strong>
                <small>{{ item.brand || '手动记录' }}</small>
              </span>
              <span class="product-count">{{ item.count }} 支</span>
            </RouterLink>
          </div>
          <p v-else class="muted small">还没有单品数据。</p>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.range-tabs {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.03);
}

.range-tab {
  height: 32px;
  padding: 0 15px;
  border-radius: 999px;
  color: var(--muted);
  font-size: 0.78rem;
  transition: all 0.16s ease;
}

.range-tab.active {
  background: rgba(233, 169, 75, 0.16);
  color: var(--amber);
}

.kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 22px;
}

.kpi {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 17px 18px;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: linear-gradient(165deg, rgba(255, 245, 232, 0.045), rgba(255, 245, 232, 0.012));
}

.kpi-label {
  color: var(--muted);
  font-size: 0.72rem;
}

.kpi strong {
  font-family: var(--font-display);
  font-size: 1.85rem;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}

.kpi strong small {
  margin-left: 3px;
  color: var(--muted);
  font-family: var(--font-body);
  font-size: 0.7rem;
  font-weight: 500;
}

.kpi-hint {
  color: var(--muted);
  font-size: 0.68rem;
}

.block {
  padding: 20px 22px;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.022);
}

.chart-block {
  margin-bottom: 12px;
}

.block-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.block-head h2 {
  font-family: var(--font-display);
  font-size: 1.1rem;
  letter-spacing: 0.04em;
}

.block-head .muted {
  font-size: 0.72rem;
}

.chart-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 14px;
  color: var(--muted);
  font-size: 0.72rem;
}

.two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 12px;
}

.week-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.week-row {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) 48px;
  align-items: center;
  gap: 10px;
}

.week-label {
  color: var(--text-2);
  font-size: 0.76rem;
}

.week-track {
  height: 9px;
  border-radius: 999px;
  background: rgba(255, 235, 214, 0.07);
  overflow: hidden;
}

.week-bar {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #cf7f33, #f0b45c);
  transition: width 0.4s ease;
}

.week-value {
  text-align: right;
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
}

.week-value small {
  margin-left: 2px;
  color: var(--muted);
  font-size: 0.62rem;
}

.mini-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.mini {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.02);
}

.mini strong {
  font-family: var(--font-display);
  font-size: 1.5rem;
  line-height: 1.2;
}

.mini span {
  color: var(--muted);
  font-size: 0.68rem;
}

.mini-note {
  margin-top: 12px;
  color: var(--muted);
  font-size: 0.74rem;
  line-height: 1.6;
}

.rank-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.rank-row {
  display: grid;
  grid-template-columns: 24px 70px minmax(0, 1fr) 34px 44px;
  align-items: center;
  gap: 9px;
}

.rank-no {
  color: var(--muted);
  font-size: 0.66rem;
  font-variant-numeric: tabular-nums;
}

.rank-name {
  font-size: 0.8rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rank-track {
  height: 8px;
  border-radius: 999px;
  background: rgba(255, 235, 214, 0.07);
  overflow: hidden;
}

.rank-bar {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(242, 115, 63, 0.7), rgba(233, 169, 75, 0.9));
  transition: width 0.4s ease;
}

.rank-value {
  text-align: right;
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
}

.rank-cost {
  color: var(--muted);
  font-size: 0.68rem;
  text-align: right;
}

.product-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.product-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 6px;
  border-bottom: 1px solid var(--line);
  border-radius: 6px;
  transition: background 0.16s ease;
}

.product-row:last-child {
  border-bottom: 0;
}

.product-row:hover {
  background: rgba(255, 245, 232, 0.03);
}

.product-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

.product-copy strong {
  font-size: 0.82rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-copy small {
  color: var(--muted);
  font-size: 0.68rem;
}

.product-count {
  color: var(--amber);
  font-size: 0.76rem;
  white-space: nowrap;
}

.small {
  font-size: 0.78rem;
}

@media (max-width: 900px) {
  .kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .two-col {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 520px) {
  .kpis {
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .kpi {
    padding: 14px;
  }

  .kpi strong {
    font-size: 1.5rem;
  }

  .rank-row {
    grid-template-columns: 20px 58px minmax(0, 1fr) 28px 36px;
    gap: 7px;
  }
}
</style>
