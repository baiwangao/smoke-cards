import { ref, computed, watch } from 'vue'

const LOGS_KEY = 'smoke.logs.v1'
const SETTINGS_KEY = 'smoke.settings.v1'

const DEFAULT_SETTINGS = {
  dailyLimit: 20,
  currency: '¥'
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function uid() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

function normalizeLog(item) {
  if (!item || typeof item !== 'object') return null
  const name = typeof item.name === 'string' ? item.name.trim() : ''
  if (!name) return null
  const at = item.at && !Number.isNaN(new Date(item.at).getTime()) ? item.at : new Date().toISOString()
  const count = Math.min(200, Math.max(1, Math.round(Number(item.count) || 1)))
  const price = Number(item.price)
  const perBox = Number(item.perBox)
  return {
    id: typeof item.id === 'string' && item.id ? item.id : uid(),
    productId: Number.isFinite(Number(item.productId)) ? Number(item.productId) : null,
    name,
    brand: typeof item.brand === 'string' ? item.brand : '',
    count,
    at,
    price: Number.isFinite(price) && price >= 0 ? price : null,
    perBox: Number.isFinite(perBox) && perBox > 0 ? perBox : 20,
    tar: Number.isFinite(Number(item.tar)) ? Number(item.tar) : null,
    nic: Number.isFinite(Number(item.nic)) ? Number(item.nic) : null,
    mood: typeof item.mood === 'string' ? item.mood : '',
    location: typeof item.location === 'string' ? item.location : '',
    note: typeof item.note === 'string' ? item.note : '',
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString()
  }
}

function normalizeLogs(value) {
  if (!Array.isArray(value)) return []
  return value
    .map(normalizeLog)
    .filter(Boolean)
    .sort((a, b) => new Date(b.at) - new Date(a.at))
}

export const logs = ref(normalizeLogs(readJSON(LOGS_KEY, [])))

export const settings = ref({
  ...DEFAULT_SETTINGS,
  ...(readJSON(SETTINGS_KEY, {}) || {})
})

watch(
  logs,
  (value) => {
    try {
      localStorage.setItem(LOGS_KEY, JSON.stringify(value))
    } catch {
      /* 存储空间不足时静默失败 */
    }
  },
  { deep: true }
)

watch(
  settings,
  (value) => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(value))
    } catch {
      /* ignore */
    }
  },
  { deep: true }
)

export const sortedLogs = computed(() =>
  [...logs.value].sort((a, b) => new Date(b.at) - new Date(a.at))
)

export function addLog(payload) {
  const normalized = normalizeLog({
    ...payload,
    id: uid(),
    createdAt: new Date().toISOString()
  })
  if (!normalized) return null
  logs.value.unshift(normalized)
  return normalized
}

export function removeLog(id) {
  logs.value = logs.value.filter((item) => item.id !== id)
}

export function repeatLog(log) {
  return addLog({
    productId: log.productId,
    name: log.name,
    brand: log.brand,
    count: log.count,
    price: log.price,
    perBox: log.perBox,
    tar: log.tar,
    nic: log.nic,
    mood: log.mood,
    location: log.location,
    note: log.note,
    at: new Date().toISOString()
  })
}

export function clearLogs() {
  logs.value = []
}

export function exportPayload() {
  return {
    version: 1,
    app: 'smoke-tracker',
    exportedAt: new Date().toISOString(),
    settings: settings.value,
    logs: sortedLogs.value
  }
}

export function importPayload(payload) {
  const incoming = Array.isArray(payload) ? payload : payload?.logs
  const normalized = normalizeLogs(incoming)
  if (!normalized.length) return 0

  const existing = new Set(logs.value.map((item) => item.id))
  const fresh = normalized.filter((item) => !existing.has(item.id))
  logs.value = [...fresh, ...logs.value].sort((a, b) => new Date(b.at) - new Date(a.at))

  if (payload?.settings && typeof payload.settings === 'object') {
    settings.value = { ...settings.value, ...payload.settings }
  }
  return fresh.length
}

export function exportCSV() {
  const rows = [
    ['日期时间', '品牌', '品名', '数量(支)', '单包价', '估算花费', '焦油(mg)', '烟碱(mg)', '心情', '地点', '备注']
  ]
  for (const log of sortedLogs.value) {
    const cost = log.price ? (log.price * log.count) / (log.perBox || 20) : ''
    rows.push([
      new Date(log.at).toLocaleString('zh-CN', { hour12: false }),
      log.brand || '',
      log.name,
      log.count,
      log.price ?? '',
      cost === '' ? '' : Number(cost.toFixed(2)),
      log.tar ?? '',
      log.nic ?? '',
      log.mood || '',
      log.location || '',
      log.note || ''
    ])
  }
  return (
    '\uFEFF' +
    rows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\r\n')
  )
}
