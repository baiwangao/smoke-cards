import { lastDays, dateKey, weekdayIndex } from './dates'

export function costOf(log) {
  if (!log.price || !log.count) return 0
  return (log.price * log.count) / (log.perBox || 20)
}

export function summarize(list) {
  return list.reduce(
    (acc, log) => {
      acc.entries += 1
      acc.count += log.count
      acc.cost += costOf(log)
      acc.tar += (log.tar || 0) * log.count
      acc.nic += (log.nic || 0) * log.count
      return acc
    },
    { entries: 0, count: 0, cost: 0, tar: 0, nic: 0 }
  )
}

export function logsInDays(list, days, endKey) {
  const keys = new Set(lastDays(days, endKey))
  return list.filter((log) => keys.has(dateKey(new Date(log.at))))
}

export function dailySeries(list, days) {
  const buckets = new Map(
    lastDays(days).map((key) => [key, { key, count: 0, cost: 0, tar: 0 }])
  )
  for (const log of list) {
    const key = dateKey(new Date(log.at))
    const bucket = buckets.get(key)
    if (!bucket) continue
    bucket.count += log.count
    bucket.cost += costOf(log)
    bucket.tar += (log.tar || 0) * log.count
  }
  return [...buckets.values()]
}

export function groupByDay(list) {
  const groups = new Map()
  for (const log of list) {
    const key = dateKey(new Date(log.at))
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(log)
  }
  return [...groups.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([key, items]) => ({
      key,
      items: items.sort((a, b) => new Date(b.at) - new Date(a.at)),
      ...summarize(items)
    }))
}

export function topBrands(list, limit = 6) {
  const map = new Map()
  for (const log of list) {
    const brand = log.brand || '未归类'
    const entry = map.get(brand) || { brand, count: 0, cost: 0 }
    entry.count += log.count
    entry.cost += costOf(log)
    map.set(brand, entry)
  }
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, limit)
}

export function topProducts(list, limit = 6) {
  const map = new Map()
  for (const log of list) {
    const entry = map.get(log.name) || { name: log.name, brand: log.brand, count: 0 }
    entry.count += log.count
    map.set(log.name, entry)
  }
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, limit)
}

export function weekdayStats(list) {
  const buckets = Array.from({ length: 7 }, (_, i) => ({ index: i, count: 0, days: new Set() }))
  for (const log of list) {
    const key = dateKey(new Date(log.at))
    const bucket = buckets[weekdayIndex(key)]
    bucket.count += log.count
    bucket.days.add(key)
  }
  return buckets.map((item) => ({
    index: item.index,
    count: item.count,
    avg: item.days.size ? item.count / item.days.size : 0
  }))
}

export function streakInfo(list) {
  const counts = new Map()
  for (const log of list) {
    const key = dateKey(new Date(log.at))
    counts.set(key, (counts.get(key) || 0) + log.count)
  }

  let current = 0
  const cursor = new Date()
  while (counts.get(dateKey(cursor)) > 0) {
    current += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  const keys = [...counts.keys()].sort()
  let longest = 0
  let run = 0
  let previous = null
  for (const key of keys) {
    if (previous) {
      const gap = Math.round((new Date(`${key}T00:00:00`) - new Date(`${previous}T00:00:00`)) / 86400000)
      run = gap === 1 ? run + 1 : 1
    } else {
      run = 1
    }
    longest = Math.max(longest, run)
    previous = key
  }

  return { current, longest, activeDays: counts.size }
}

export function percent(value, total) {
  return total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0
}

export function money(value) {
  return value >= 1000 ? value.toFixed(0) : value.toFixed(value >= 100 ? 0 : 1)
}
