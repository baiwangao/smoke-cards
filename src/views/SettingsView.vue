<script setup>
import { ref, computed } from 'vue'
import { logs, settings, clearLogs, exportPayload, exportCSV, importPayload } from '@/lib/store'
import { notify } from '@/lib/ui'
import { useCatalog } from '@/lib/catalog'
import { summarize } from '@/lib/stats'
import { dateKey } from '@/lib/dates'

const { meta } = useCatalog()
const fileInput = ref(null)

const summary = computed(() => summarize(logs.value))
const activeDays = computed(
  () => new Set(logs.value.map((log) => dateKey(new Date(log.at)))).size
)
const todayCount = computed(() => {
  const today = dateKey(new Date())
  return logs.value
    .filter((log) => dateKey(new Date(log.at)) === today)
    .reduce((sum, log) => sum + log.count, 0)
})

const limit = computed({
  get: () => Number(settings.value.dailyLimit) || 20,
  set: (value) => {
    const parsed = Math.round(Number(value) || 0)
    settings.value.dailyLimit = Math.min(200, Math.max(1, parsed || 1))
  }
})

function download(filename, content, type) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function exportJSON() {
  if (!logs.value.length) {
    notify('还没有记录可以导出', 'warn')
    return
  }
  download(
    `smoke-diary-${dateKey(new Date())}.json`,
    JSON.stringify(exportPayload(), null, 2),
    'application/json'
  )
  notify('JSON 备份已开始下载', 'success')
}

function exportCsv() {
  if (!logs.value.length) {
    notify('还没有记录可以导出', 'warn')
    return
  }
  download(`smoke-diary-${dateKey(new Date())}.csv`, exportCSV(), 'text/csv;charset=utf-8')
  notify('CSV 已开始下载', 'success')
}

async function onImport(event) {
  const file = event.target.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    const payload = JSON.parse(text)
    const added = importPayload(payload)
    notify(added ? `已导入 ${added} 条记录` : '没有需要导入的新记录', added ? 'success' : 'default')
  } catch {
    notify('文件解析失败，请选择本应用导出的 JSON 备份', 'warn')
  } finally {
    event.target.value = ''
  }
}

function askImport() {
  fileInput.value?.click()
}

function clearAll() {
  if (!logs.value.length) {
    notify('当前没有记录', 'warn')
    return
  }
  const ok = window.confirm(`确定清空全部 ${logs.value.length} 条记录吗？此操作不可撤销，建议先导出备份。`)
  if (!ok) return
  clearLogs()
  notify('已清空全部记录')
}
</script>

<template>
  <div class="page container settings">
    <div class="page-head">
      <div>
        <p class="eyebrow">Preferences</p>
        <h1 class="page-title">设置与数据</h1>
        <p class="page-sub">所有记录只保存在当前浏览器的 localStorage 里，不会上传到任何服务器。</p>
      </div>
    </div>

    <section class="card">
      <div class="card-head">
        <h2>每日目标</h2>
        <span class="muted">用来算今日进度和超标天数</span>
      </div>
      <div class="limit-row">
        <label class="limit-field">
          <span>每天最多</span>
          <input v-model.number="limit" type="number" min="1" max="200" inputmode="numeric" class="field" />
        </label>
        <span class="limit-unit">支</span>
        <span class="muted limit-note">
          按你现在的目标，今天还有
          {{ Math.max(0, limit - todayCount) }} 支额度。
        </span>
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <h2>数据概览</h2>
        <span class="muted">本地存储</span>
      </div>
      <div class="stat-row">
        <div class="stat">
          <strong>{{ logs.length }}</strong>
          <span>条记录</span>
        </div>
        <div class="stat">
          <strong>{{ summary.count }}</strong>
          <span>累计支数</span>
        </div>
        <div class="stat">
          <strong>¥{{ summary.cost.toFixed(0) }}</strong>
          <span>估算花费</span>
        </div>
        <div class="stat">
          <strong>{{ activeDays }}</strong>
          <span>有记录天数</span>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <h2>备份与迁移</h2>
        <span class="muted">JSON 可重新导入，CSV 方便用表格查看</span>
      </div>
      <div class="actions">
        <button type="button" class="btn" @click="exportJSON">导出 JSON 备份</button>
        <button type="button" class="btn" @click="exportCsv">导出 CSV</button>
        <button type="button" class="btn" @click="askImport">导入 JSON</button>
        <input
          ref="fileInput"
          type="file"
          accept=".json,application/json"
          class="hidden-input"
          @change="onImport"
        />
      </div>
    </section>

    <section class="card danger-card">
      <div class="card-head">
        <h2>清空记录</h2>
        <span class="muted">不可撤销</span>
      </div>
      <p class="danger-text">
        会删除本机浏览器里保存的全部{{ logs.length }} 条吸烟记录，图鉴数据不受影响。
      </p>
      <button type="button" class="btn btn-danger" @click="clearAll">清空全部记录</button>
    </section>

    <section class="card about">
      <div class="card-head">
        <h2>关于烟况</h2>
        <span class="muted">Smoke Diary</span>
      </div>
      <p>
        图鉴数据来自 <strong>ciggies.app</strong> 公开页面（{{ meta?.skuCount || 3293 }} 款烟 /
        {{ meta?.brandCount || 219 }} 个品牌 / {{ meta?.reviewCount || 809 }} 条社区评论），
        仅用于个人查阅与记录，图片和文字版权归原站及原作者。
      </p>
      <p class="about-note">
        记录保存在 localStorage，清理浏览器数据会一并清除，请定期导出备份。本工具不提供任何医疗建议。
      </p>
    </section>
  </div>
</template>

<style scoped>
.settings {
  max-width: 900px;
}

.card {
  padding: 22px 24px;
  margin-bottom: 14px;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.022);
}

.card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.card-head h2 {
  font-family: var(--font-display);
  font-size: 1.08rem;
  letter-spacing: 0.04em;
}

.card-head .muted {
  font-size: 0.72rem;
}

.limit-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.limit-field {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--muted);
  font-size: 0.8rem;
}

.limit-field .field {
  width: 90px;
  text-align: center;
  font-size: 1rem;
  font-weight: 600;
}

.limit-unit {
  color: var(--muted);
  font-size: 0.8rem;
}

.limit-note {
  font-size: 0.76rem;
}

.stat-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 13px 15px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.02);
}

.stat strong {
  font-family: var(--font-display);
  font-size: 1.4rem;
  font-variant-numeric: tabular-nums;
}

.stat span {
  color: var(--muted);
  font-size: 0.68rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.hidden-input {
  display: none;
}

.danger-card {
  border-color: rgba(232, 112, 95, 0.22);
  background: rgba(232, 112, 95, 0.035);
}

.danger-text {
  margin-bottom: 14px;
  color: var(--text-2);
  font-size: 0.8rem;
  line-height: 1.65;
}

.about p {
  color: var(--text-2);
  font-size: 0.8rem;
  line-height: 1.8;
}

.about strong {
  color: var(--amber);
  font-weight: 600;
}

.about-note {
  margin-top: 10px;
  color: var(--muted) !important;
  font-size: 0.74rem !important;
}

@media (max-width: 640px) {
  .settings {
    padding-top: 24px;
  }

  .stat-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .card {
    padding: 18px;
  }
}
</style>
