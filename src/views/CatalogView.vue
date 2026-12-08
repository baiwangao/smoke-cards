<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import PackImage from '@/components/PackImage.vue'
import EmptyState from '@/components/EmptyState.vue'
import { ensureCatalog, useCatalog } from '@/lib/catalog'

const route = useRoute()
const { products, brands, meta, loading, error } = useCatalog()

const PAGE_SIZE = 48
const visible = ref(PAGE_SIZE)

const filters = reactive({
  q: '',
  brand: '',
  type: '',
  price: '',
  tar: '',
  sort: 'popular'
})

const brandOptions = computed(() =>
  [...brands.value].sort((a, b) => b.count - a.count)
)

const typeOptions = computed(() => {
  const types = meta.value?.types || {}
  return Object.entries(types).sort((a, b) => b[1] - a[1])
})

const priceBuckets = [
  { value: '', label: '全部价格' },
  { value: 'lt10', label: '10 元以下' },
  { value: '10-20', label: '10–20 元' },
  { value: '20-50', label: '20–50 元' },
  { value: '50-100', label: '50–100 元' },
  { value: 'gt100', label: '100 元以上' },
  { value: 'none', label: '未标价' }
]

const tarOptions = [
  { value: '', label: '全部焦油' },
  { value: '6', label: '≤ 6mg' },
  { value: '8', label: '≤ 8mg' },
  { value: '10', label: '≤ 10mg' },
  { value: '12', label: '≤ 12mg' }
]

const sortOptions = [
  { value: 'popular', label: '人气优先' },
  { value: 'rating', label: '评分优先' },
  { value: 'price-asc', label: '价格从低到高' },
  { value: 'price-desc', label: '价格从高到低' },
  { value: 'name', label: '按名称' }
]

function inPriceBucket(product) {
  const price = product.price
  switch (filters.price) {
    case 'lt10':
      return price != null && price < 10
    case '10-20':
      return price != null && price >= 10 && price < 20
    case '20-50':
      return price != null && price >= 20 && price < 50
    case '50-100':
      return price != null && price >= 50 && price < 100
    case 'gt100':
      return price != null && price >= 100
    case 'none':
      return price == null
    default:
      return true
  }
}

const filtered = computed(() => {
  const q = filters.q.trim().toLowerCase()
  const tarLimit = filters.tar ? Number(filters.tar) : null

  const list = products.value.filter((product) => {
    if (filters.brand && product.brand !== filters.brand) return false
    if (filters.type && product.type !== filters.type) return false
    if (tarLimit != null && (product.tar == null || product.tar > tarLimit)) return false
    if (!inPriceBucket(product)) return false
    if (q) {
      const haystack = `${product.name} ${product.brand} ${product.nameEn}`.toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })

  const sorted = [...list]
  switch (filters.sort) {
    case 'rating':
      sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0) || b.votes - a.votes)
      break
    case 'price-asc':
      sorted.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity))
      break
    case 'price-desc':
      sorted.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity))
      break
    case 'name':
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
      break
    default:
      sorted.sort((a, b) => b.votes - a.votes || (b.rating || 0) - (a.rating || 0))
  }
  return sorted
})

const shown = computed(() => filtered.value.slice(0, visible.value))
const hasMore = computed(() => visible.value < filtered.value.length)
const hasFilters = computed(
  () => Boolean(filters.q || filters.brand || filters.type || filters.price || filters.tar)
)

watch(
  filters,
  () => {
    visible.value = PAGE_SIZE
  },
  { deep: true }
)

function reset() {
  filters.q = ''
  filters.brand = ''
  filters.type = ''
  filters.price = ''
  filters.tar = ''
  filters.sort = 'popular'
}

function loadMore() {
  visible.value += PAGE_SIZE
}

onMounted(async () => {
  try {
    await ensureCatalog()
  } catch {
    /* 错误由 error 状态展示 */
  }
  if (route.query.brand) filters.brand = String(route.query.brand)
  if (route.query.q) filters.q = String(route.query.q)
})
</script>

<template>
  <div class="page container">
    <section class="catalog-hero">
      <div class="hero-copy">
        <p class="eyebrow">Ciggies Archive</p>
        <h1>烟卡图鉴</h1>
        <p class="hero-desc">
          收录 {{ meta?.skuCount?.toLocaleString() || '3,293' }} 款卷烟与雪茄，从 ¥{{
            meta?.priceMin ?? '1.5'
          }} 到 ¥{{ meta?.priceMax?.toLocaleString() || '9,500' }}。按焦油、价格、香型筛选，点开看参数、实物图和社区评论。
        </p>
      </div>
      <div class="hero-stats">
        <div>
          <strong>{{ meta?.skuCount?.toLocaleString() || '—' }}</strong>
          <span>款烟</span>
        </div>
        <div>
          <strong>{{ meta?.brandCount || '—' }}</strong>
          <span>个品牌</span>
        </div>
        <div>
          <strong>{{ meta?.reviewCount || '—' }}</strong>
          <span>条评论</span>
        </div>
      </div>
    </section>

    <section class="filters panel">
      <div class="filter-grid">
        <label class="filter search">
          <span class="filter-label">搜索</span>
          <input v-model="filters.q" class="field" type="search" placeholder="品牌 / 品名，如 黄鹤楼、华子" />
        </label>
        <label class="filter">
          <span class="filter-label">品牌</span>
          <select v-model="filters.brand" class="field">
            <option value="">全部品牌</option>
            <option v-for="brand in brandOptions" :key="brand.id" :value="brand.name">
              {{ brand.name }}（{{ brand.count }}）
            </option>
          </select>
        </label>
        <label class="filter">
          <span class="filter-label">类型</span>
          <select v-model="filters.type" class="field">
            <option value="">全部类型</option>
            <option v-for="[type, count] in typeOptions" :key="type" :value="type">
              {{ type }}（{{ count }}）
            </option>
          </select>
        </label>
        <label class="filter">
          <span class="filter-label">价格</span>
          <select v-model="filters.price" class="field">
            <option v-for="bucket in priceBuckets" :key="bucket.value" :value="bucket.value">
              {{ bucket.label }}
            </option>
          </select>
        </label>
        <label class="filter">
          <span class="filter-label">焦油</span>
          <select v-model="filters.tar" class="field">
            <option v-for="option in tarOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </label>
        <label class="filter">
          <span class="filter-label">排序</span>
          <select v-model="filters.sort" class="field">
            <option v-for="option in sortOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </label>
      </div>

      <div class="filter-foot">
        <span class="result-count">
          共 <strong>{{ filtered.length.toLocaleString() }}</strong> 款
          <template v-if="filtered.length > shown.length">· 已显示 {{ shown.length }}</template>
        </span>
        <button v-if="hasFilters" type="button" class="btn btn-sm btn-ghost" @click="reset">
          清除筛选
        </button>
      </div>
    </section>

    <div v-if="loading" class="grid">
      <div v-for="n in 12" :key="n" class="skeleton">
        <div class="sk-img"></div>
        <div class="sk-line"></div>
        <div class="sk-line short"></div>
      </div>
    </div>

    <div v-else-if="error" class="load-error">
      <p>{{ error }}</p>
      <button class="btn btn-sm" type="button" @click="ensureCatalog">重新加载</button>
    </div>

    <template v-else>
      <div v-if="shown.length" class="grid">
        <RouterLink
          v-for="product in shown"
          :key="product.id"
          :to="`/catalog/${product.id}`"
          class="card"
        >
          <div class="card-image">
            <PackImage
              :src="product.cover"
              :name="product.name"
              :brand="product.brand"
              ratio="4 / 5"
              padding="9px"
            />
            <span v-if="product.rating" class="card-rating">★ {{ product.rating.toFixed(1) }}</span>
          </div>
          <div class="card-body">
            <strong class="card-name">{{ product.name }}</strong>
            <p class="card-meta">
              {{ product.brand }}
              <template v-if="product.type"> · {{ product.type }}</template>
            </p>
            <div class="card-foot">
              <span class="price">
                {{ product.price != null ? `¥${product.price}` : '暂无报价' }}
              </span>
              <span v-if="product.tar != null" class="tar">{{ product.tar }}mg</span>
            </div>
          </div>
        </RouterLink>
      </div>

      <EmptyState
        v-else
        glyph="空"
        title="没有符合条件的烟款"
        text="删掉一两个筛选条件，或者换个关键词试试。"
      >
        <button class="btn btn-sm" type="button" @click="reset">清除筛选</button>
      </EmptyState>

      <div v-if="hasMore" class="load-more">
        <button class="btn" type="button" @click="loadMore">
          加载更多（还有 {{ filtered.length - shown.length }} 款）
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.catalog-hero {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding: 30px 34px;
  margin-bottom: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  background:
    radial-gradient(34rem 20rem at 92% -20%, rgba(233, 169, 75, 0.18), transparent 60%),
    linear-gradient(150deg, rgba(255, 245, 232, 0.05), rgba(255, 245, 232, 0.012));
}

.hero-copy {
  max-width: 620px;
}

.hero-copy .eyebrow {
  color: var(--amber);
}

.hero-copy h1 {
  margin-top: 8px;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 4.6vw, 3.2rem);
  letter-spacing: 0.05em;
  line-height: 1.1;
}

.hero-desc {
  margin-top: 10px;
  color: var(--text-2);
  font-size: 0.86rem;
  line-height: 1.75;
}

.hero-stats {
  display: flex;
  gap: 26px;
}

.hero-stats div {
  display: flex;
  flex-direction: column;
}

.hero-stats strong {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-variant-numeric: tabular-nums;
}

.hero-stats span {
  color: var(--muted);
  font-size: 0.7rem;
}

.filters {
  padding: 16px 18px 12px;
  margin-bottom: 22px;
}

.filter-grid {
  display: grid;
  grid-template-columns: minmax(220px, 1.5fr) repeat(5, minmax(120px, 1fr));
  gap: 12px;
}

.filter {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.filter-label {
  color: var(--muted);
  font-size: 0.68rem;
  letter-spacing: 0.06em;
}

.filters .field {
  height: 40px;
  font-size: 0.82rem;
}

.filter-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}

.result-count {
  color: var(--muted);
  font-size: 0.78rem;
}

.result-count strong {
  color: var(--amber);
  font-weight: 650;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 16px;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 10px 13px;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: linear-gradient(170deg, rgba(255, 245, 232, 0.04), rgba(255, 245, 232, 0.012));
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.card:hover {
  transform: translateY(-4px);
  border-color: rgba(233, 169, 75, 0.3);
  box-shadow: 0 22px 44px rgba(0, 0, 0, 0.4);
}

.card-image {
  position: relative;
}

.card-rating {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(20, 16, 13, 0.82);
  color: var(--amber);
  font-size: 0.66rem;
  backdrop-filter: blur(4px);
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 0 3px;
  min-width: 0;
}

.card-name {
  font-size: 0.88rem;
  font-weight: 650;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.45em;
}

.card-meta {
  color: var(--muted);
  font-size: 0.72rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: 5px;
}

.price {
  color: var(--amber);
  font-size: 0.82rem;
  font-weight: 650;
}

.tar {
  color: var(--muted);
  font-size: 0.68rem;
}

.load-more {
  display: flex;
  justify-content: center;
  margin-top: 30px;
}

.load-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 48px;
  color: var(--muted);
  font-size: 0.85rem;
}

.skeleton {
  border-radius: var(--radius);
  border: 1px solid var(--line);
  padding: 10px;
}

.sk-img {
  aspect-ratio: 4 / 5;
  border-radius: 12px;
  background: rgba(255, 245, 232, 0.05);
  animation: pulse 1.4s ease-in-out infinite;
}

.sk-line {
  height: 12px;
  margin-top: 12px;
  border-radius: 6px;
  background: rgba(255, 245, 232, 0.05);
  animation: pulse 1.4s ease-in-out infinite;
}

.sk-line.short {
  width: 55%;
  margin-top: 8px;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}

@media (max-width: 1040px) {
  .filter-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .filter.search {
    grid-column: span 3;
  }
}

@media (max-width: 640px) {
  .catalog-hero {
    padding: 24px;
  }

  .hero-stats {
    gap: 20px;
  }

  .filter-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filter.search {
    grid-column: span 2;
  }

  .grid {
    grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
    gap: 12px;
  }
}
</style>
