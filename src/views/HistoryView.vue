<script setup>
import { ref, computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import EmptyState from '@/components/EmptyState.vue'
import { sortedLogs, removeLog, repeatLog } from '@/lib/store'
import { notify, openLog } from '@/lib/ui'
import { formatDayLabel, formatFullDate, formatTime } from '@/lib/dates'
import { logsInDays, groupByDay, summarize, costOf } from '@/lib/stats'

const route = useRoute()
const range = ref(30)
const q = ref(route.query.q ? String(route.query.q) : '')

const ranges = [
  { value: 7, label: '7 天' },
  { value: 30, label: '30 天' },
  { value: 90, label: '90 天' },
  { value: 0, label: '全部' }
]

const scoped = computed(() => {
  let list = sortedLogs.value
  if (range.value) list = logsInDays(list, range.value)
  const needle = q.value.trim().toLowerCase()
  if (needle) {
    list = list.filter((log) =>
      `${log.name} ${log.brand} ${log.note}`.toLowerCase().includes(needle)
    )
  }
  return list
})

const groups = computed(() => groupByDay(scoped.value))
const summary = computed(() => summarize(scoped.value))

function again(log) {
  repeatLog(log)
  notify(`再来一支「${log.name}」`, 'success')
}

function remove(log) {
  removeLog(log.id)
  notify('已删除这条记录')
}

function clearSearch() {
  q.value = ''
}
</script>

<template>
  <div class="page container">
    <div class="page-head">
      <div>
        <p class="eyebrow">Journal</p>
        <h1 class="page-title">吸烟记录</h1>
        <p class="page-sub">
          {{ summary.entries }} 条记录 · {{ summary.count }} 支 · 约 ¥{{ summary.cost.toFixed(2) }}
        </p>
      </div>
      <div class="head-actions">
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
    </div>

    <div class="toolbar">
      <div class="search-wrap">
        <input v-model="q" class="field" type="search" placeholder="搜索品名、品牌或备注" />
        <button v-if="q" type="button" class="clear" @click="clearSearch">清除</button>
      </div>
      <RouterLink to="/stats" class="btn btn-sm btn-ghost">查看统计</RouterLink>
    </div>

    <EmptyState
      v-if="!scoped.length"
      glyph="记"
      title="没有符合条件的记录"
      text="换个时间范围或关键词；也可以现在记一支。"
    >
      <button class="btn btn-primary" type="button" @click="openLog()">记一支</button>
      <RouterLink to="/catalog" class="btn">去图鉴</RouterLink>
    </EmptyState>

    <div v-else class="groups">
      <section v-for="group in groups" :key="group.key" class="day-group">
        <header class="day-head">
          <div class="day-copy">
            <strong>{{ formatDayLabel(group.key) }}</strong>
            <span>{{ formatFullDate(group.key) }}</span>
          </div>
          <div class="day-sum">
            <span>{{ group.count }} 支</span>
            <span v-if="group.cost">¥{{ group.cost.toFixed(2) }}</span>
          </div>
        </header>

        <div class="rows">
          <article v-for="log in group.items" :key="log.id" class="row">
            <span class="row-time">{{ formatTime(log.at) }}</span>
            <div class="row-main">
              <div class="row-title">
                <strong>{{ log.name }}</strong>
                <span class="row-count">×{{ log.count }}</span>
              </div>
              <div class="row-meta">
                <span v-if="log.brand">{{ log.brand }}</span>
                <span v-if="log.mood" class="mood">{{ log.mood }}</span>
                <span v-if="log.location">{{ log.location }}</span>
                <span v-if="costOf(log)">≈ ¥{{ costOf(log).toFixed(2) }}</span>
              </div>
              <p v-if="log.note" class="row-note">{{ log.note }}</p>
            </div>
            <div class="row-actions">
              <button type="button" title="再来一支" @click="again(log)">＋1</button>
              <button type="button" class="danger" title="删除" @click="remove(log)">删除</button>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.head-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.range-tabs {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.03);
}

.range-tab {
  height: 32px;
  padding: 0 14px;
  border-radius: 999px;
  color: var(--muted);
  font-size: 0.78rem;
  transition: all 0.16s ease;
}

.range-tab.active {
  background: rgba(233, 169, 75, 0.16);
  color: var(--amber);
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 22px;
}

.search-wrap {
  position: relative;
  flex: 1;
  max-width: 360px;
}

.search-wrap .field {
  padding-right: 64px;
}

.clear {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--muted);
  font-size: 0.72rem;
}

.clear:hover {
  color: var(--text);
}

.groups {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.day-group {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
  background: rgba(255, 245, 232, 0.018);
}

.day-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 18px;
  border-bottom: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.025);
}

.day-copy {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.day-copy strong {
  font-family: var(--font-display);
  font-size: 0.98rem;
  letter-spacing: 0.04em;
}

.day-copy span {
  color: var(--muted);
  font-size: 0.7rem;
}

.day-sum {
  display: flex;
  gap: 12px;
  color: var(--muted);
  font-size: 0.74rem;
}

.day-sum span:first-child {
  color: var(--amber);
}

.row {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--line);
  transition: background 0.16s ease;
}

.row:last-child {
  border-bottom: 0;
}

.row:hover {
  background: rgba(255, 245, 232, 0.025);
}

.row-time {
  width: 46px;
  flex-shrink: 0;
  color: var(--text-2);
  font-size: 0.82rem;
  font-variant-numeric: tabular-nums;
}

.row-main {
  flex: 1;
  min-width: 0;
}

.row-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.row-title strong {
  font-size: 0.9rem;
  font-weight: 650;
}

.row-count {
  color: var(--amber);
  font-size: 0.76rem;
}

.row-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: 3px;
  color: var(--muted);
  font-size: 0.72rem;
}

.row-meta .mood {
  color: var(--sage);
}

.row-note {
  margin-top: 5px;
  color: var(--text-2);
  font-size: 0.78rem;
  line-height: 1.55;
}

.row-actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
  opacity: 0.55;
  transition: opacity 0.16s ease;
}

.row:hover .row-actions {
  opacity: 1;
}

.row-actions button {
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  color: var(--text-2);
  font-size: 0.7rem;
}

.row-actions button:hover {
  border-color: var(--line-strong);
  color: var(--text);
}

.row-actions button.danger:hover {
  border-color: rgba(232, 112, 95, 0.4);
  color: var(--danger);
}

@media (max-width: 640px) {
  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .search-wrap {
    max-width: none;
  }

  .day-copy span {
    display: none;
  }

  .row {
    gap: 10px;
    padding: 13px 14px;
  }

  .row-actions button {
    padding: 0 8px;
  }
}
</style>
