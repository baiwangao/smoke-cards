const pad = (n) => String(n).padStart(2, '0')
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function dateKey(value = new Date()) {
  const d = value instanceof Date ? value : new Date(value)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayKey() {
  return dateKey(new Date())
}

export function toLocalInput(date = new Date()) {
  return `${dateKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fromLocalInput(value) {
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString()
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key, delta) {
  const d = parseDateKey(key)
  d.setDate(d.getDate() + delta)
  return dateKey(d)
}

export function lastDays(count, endKey = todayKey()) {
  return Array.from({ length: count }, (_, i) => addDays(endKey, i - count + 1))
}

export function formatTime(value) {
  const d = new Date(value)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatDayLong(key) {
  const d = parseDateKey(key)
  return `${d.getMonth() + 1}月${d.getDate()}日 ${WEEKDAYS[d.getDay()]}`
}

export function formatDayLabel(key, reference = todayKey()) {
  if (key === reference) return '今天'
  if (key === addDays(reference, -1)) return '昨天'
  if (key === addDays(reference, -2)) return '前天'
  return formatDayLong(key)
}

export function formatFullDate(key) {
  const d = parseDateKey(key)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${WEEKDAYS[d.getDay()]}`
}

export function weekdayIndex(key) {
  const day = parseDateKey(key).getDay()
  return day === 0 ? 6 : day - 1
}

export function weekdayName(index) {
  return ['一', '二', '三', '四', '五', '六', '日'][index]
}

export function daysBetween(aKey, bKey) {
  return Math.round((parseDateKey(bKey) - parseDateKey(aKey)) / 86400000)
}
