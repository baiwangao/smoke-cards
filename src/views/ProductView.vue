<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import PackImage from '@/components/PackImage.vue'
import EmptyState from '@/components/EmptyState.vue'
import { ensureCatalog, findProduct, findBrand, loadDetail, loadReviews, useCatalog } from '@/lib/catalog'
import { openLog, notify } from '@/lib/ui'

const route = useRoute()
const { products } = useCatalog()

const product = ref(null)
const detail = ref(null)
const reviews = ref([])
const activeImage = ref('')
const loading = ref(true)
const notFound = ref(false)
const showEn = ref(false)
const descExpanded = ref(false)

const gallery = computed(() => {
  const list = []
  if (product.value?.cover) list.push(product.value.cover)
  for (const image of detail.value?.images || []) {
    if (!list.includes(image)) list.push(image)
  }
  return list.slice(0, 12)
})

const brand = computed(() => (product.value ? findBrand(product.value.brandId) : null))

const related = computed(() => {
  if (!product.value) return []
  return products.value
    .filter((item) => item.brandId === product.value.brandId && item.id !== product.value.id)
    .sort((a, b) => b.votes - a.votes)
    .slice(0, 6)
})

const ratingValue = computed(() => product.value?.ra ?? product.value?.rating ?? 0)

async function load(id) {
  loading.value = true
  notFound.value = false
  product.value = null
  detail.value = null
  reviews.value = []
  activeImage.value = ''
  showEn.value = false
  descExpanded.value = false

  try {
    await ensureCatalog()
    const found = findProduct(id)
    if (!found) {
      notFound.value = true
      return
    }
    product.value = found
    activeImage.value = found.cover
    const [detailData, reviewData] = await Promise.all([loadDetail(id), loadReviews()])
    detail.value = detailData
    if (!activeImage.value && detailData?.images?.length) activeImage.value = detailData.images[0]
    reviews.value = reviewData?.[String(found.id)] || []
  } finally {
    loading.value = false
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    notify('链接已复制', 'success')
  } catch {
    notify('复制失败，请手动复制地址栏')
  }
}

onMounted(() => load(route.params.id))
watch(
  () => route.params.id,
  (id) => {
    if (id) load(id)
  }
)
</script>

<template>
  <div class="page container">
    <div class="crumb">
      <RouterLink to="/catalog">烟卡图鉴</RouterLink>
      <span>/</span>
      <template v-if="product">
        <RouterLink :to="`/catalog?brand=${encodeURIComponent(product.brand)}`">{{ product.brand }}</RouterLink>
        <span>/</span>
        <span class="current">{{ product.name }}</span>
      </template>
      <span v-else class="current">单品</span>
    </div>

    <div v-if="loading" class="detail-skeleton">
      <div class="sk-stage"></div>
      <div class="sk-info">
        <div class="sk-line w40"></div>
        <div class="sk-line w80 tall"></div>
        <div class="sk-line w60"></div>
        <div class="sk-grid">
          <div v-for="n in 6" :key="n" class="sk-cell"></div>
        </div>
      </div>
    </div>

    <EmptyState
      v-else-if="notFound"
      glyph="无"
      title="没有找到这款烟"
      text="图鉴里没有这个编号，可能链接有误。"
    >
      <RouterLink to="/catalog" class="btn btn-sm">回到图鉴</RouterLink>
    </EmptyState>

    <article v-else-if="product" class="detail">
      <aside class="stage-column">
        <div class="stage">
          <PackImage
            :src="activeImage"
            :name="product.name"
            :brand="product.brand"
            ratio="4 / 5"
            padding="26px"
          />
        </div>
        <div v-if="gallery.length > 1" class="thumbs">
          <button
            v-for="image in gallery"
            :key="image"
            type="button"
            class="thumb"
            :class="{ active: image === activeImage }"
            @click="activeImage = image"
          >
            <PackImage :src="image" :name="product.name" :brand="product.brand" ratio="1 / 1" padding="4px" />
          </button>
        </div>
        <p class="stage-note">图片与参数来自 ciggies.app 公开页面。</p>
      </aside>

      <section class="info">
        <div class="info-top">
          <p class="eyebrow">{{ product.brand }}<template v-if="product.region"> · {{ product.region }}</template></p>
          <h1>{{ product.name }}</h1>
          <p v-if="product.nameEn" class="name-en">{{ product.nameEn }}</p>
          <div class="tag-row">
            <span v-if="product.type" class="chip">{{ product.type }}</span>
            <span v-if="product.len" class="chip">{{ product.len }}mm</span>
            <span v-if="product.perBox" class="chip">{{ product.perBox }} 支/包</span>
            <span v-if="brand?.group" class="chip">{{ brand.group }}</span>
            <span v-if="ratingValue" class="chip chip-amber">★ {{ ratingValue.toFixed(1) }}</span>
            <span v-if="product.votes" class="chip">{{ product.votes.toLocaleString() }} 人评分</span>
          </div>
        </div>

        <div class="price-block">
          <div class="price-main">
            <span class="price-label">参考价 / 包</span>
            <strong>{{ product.price != null ? `¥${product.price.toLocaleString()}` : '暂无报价' }}</strong>
          </div>
          <div v-if="detail?.cartonPrice" class="price-side">
            <span>条价</span>
            <strong>¥{{ detail.cartonPrice.toLocaleString() }}</strong>
          </div>
          <div v-if="detail?.wholesale" class="price-side">
            <span>批发价</span>
            <strong>¥{{ detail.wholesale.toLocaleString() }}</strong>
          </div>
        </div>

        <div class="spec-grid">
          <div>
            <span>焦油量</span>
            <strong>{{ product.tar != null ? `${product.tar} mg` : '—' }}</strong>
          </div>
          <div>
            <span>烟碱量</span>
            <strong>{{ product.nic != null ? `${product.nic} mg` : '—' }}</strong>
          </div>
          <div>
            <span>一氧化碳</span>
            <strong>{{ product.co != null ? `${product.co} mg` : '—' }}</strong>
          </div>
          <div>
            <span>烟长</span>
            <strong>{{ product.len ? `${product.len} mm` : '—' }}</strong>
          </div>
          <div>
            <span>每盒支数</span>
            <strong>{{ product.perBox || '—' }}</strong>
          </div>
          <div>
            <span>每箱条数</span>
            <strong>{{ detail?.boxesPerCarton || '—' }}</strong>
          </div>
        </div>

        <div class="meta-line">
          <span v-if="detail?.maker">生产厂：{{ detail.maker }}</span>
          <span v-if="detail?.boxBarcode">条码：{{ detail.boxBarcode }}</span>
        </div>

        <div v-if="detail?.descCn" class="description">
          <div class="desc-head">
            <h2>产品介绍</h2>
            <button type="button" class="text-btn" @click="showEn = !showEn">
              {{ showEn ? '只看中文' : '查看英文' }}
            </button>
          </div>
          <p class="desc-cn" :class="{ clamped: !descExpanded }">{{ detail.descCn }}</p>
          <button
            v-if="detail.descCn.length > 140"
            type="button"
            class="text-btn"
            @click="descExpanded = !descExpanded"
          >
            {{ descExpanded ? '收起' : '展开全文' }}
          </button>
          <p v-if="showEn && detail.descEn" class="desc-en">{{ detail.descEn }}</p>
        </div>

        <div class="actions">
          <button type="button" class="btn btn-primary" @click="openLog(product)">记录这一支</button>
          <button type="button" class="btn" @click="copyLink">复制链接</button>
          <RouterLink
            v-if="product.brand"
            :to="`/catalog?brand=${encodeURIComponent(product.brand)}`"
            class="btn btn-ghost"
          >
            同品牌 {{ brand?.count || '' }} 款
          </RouterLink>
        </div>
      </section>
    </article>

    <section v-if="product && reviews.length" class="reviews">
      <div class="section-head">
        <h2>社区评论</h2>
        <span class="muted">{{ reviews.length }} 条</span>
      </div>
      <div class="review-list">
        <article v-for="(review, index) in reviews" :key="index" class="review">
          <div class="review-head">
            <span class="review-user">{{ review.user || '匿名用户' }}</span>
            <span class="stars" :aria-label="`${review.rating || 0} 星`">
              <i v-for="n in 5" :key="n" :class="{ on: n <= (review.rating || 0) }">★</i>
            </span>
            <span class="review-date">{{ review.date }}</span>
          </div>
          <p v-if="review.text" class="review-text">{{ review.text }}</p>
          <p v-else class="review-text muted">只打了星，没有写评价。</p>
        </article>
      </div>
    </section>

    <section v-if="product && related.length" class="related">
      <div class="section-head">
        <h2>同品牌其它款</h2>
        <RouterLink :to="`/catalog?brand=${encodeURIComponent(product.brand)}`" class="muted">
          查看全部
        </RouterLink>
      </div>
      <div class="related-grid">
        <RouterLink
          v-for="item in related"
          :key="item.id"
          :to="`/catalog/${item.id}`"
          class="related-card"
        >
          <PackImage :src="item.cover" :name="item.name" :brand="item.brand" ratio="4 / 5" padding="7px" />
          <strong>{{ item.name }}</strong>
          <span>{{ item.price != null ? `¥${item.price}` : '暂无报价' }}</span>
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.crumb {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
  color: var(--muted);
  font-size: 0.76rem;
  overflow: hidden;
  white-space: nowrap;
}

.crumb a:hover {
  color: var(--amber);
}

.crumb .current {
  color: var(--text-2);
  overflow: hidden;
  text-overflow: ellipsis;
}

.detail {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: clamp(26px, 5vw, 56px);
  align-items: start;
}

.stage-column {
  position: sticky;
  top: calc(var(--header-h) + 22px);
}

.stage {
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  background:
    radial-gradient(30rem 24rem at 50% 0%, rgba(255, 245, 232, 0.07), transparent 70%),
    linear-gradient(160deg, rgba(255, 245, 232, 0.04), rgba(255, 245, 232, 0.01));
  box-shadow: var(--shadow-card);
}

.thumbs {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.thumb {
  width: 58px;
  flex-shrink: 0;
  padding: 0;
  border-radius: 9px;
  border: 1px solid transparent;
  opacity: 0.6;
  transition: opacity 0.16s ease, border-color 0.16s ease;
}

.thumb:hover,
.thumb.active {
  opacity: 1;
  border-color: rgba(233, 169, 75, 0.5);
}

.stage-note {
  margin-top: 12px;
  color: var(--muted);
  font-size: 0.68rem;
  text-align: center;
}

.info {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.info-top .eyebrow {
  color: var(--amber);
}

.info-top h1 {
  margin-top: 8px;
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 4.2vw, 3rem);
  line-height: 1.14;
  letter-spacing: 0.02em;
}

.name-en {
  margin-top: 6px;
  color: var(--muted);
  font-size: 0.82rem;
  letter-spacing: 0.04em;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 14px;
}

.price-block {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 24px;
  padding: 16px 18px;
  border-radius: var(--radius);
  border: 1px solid rgba(233, 169, 75, 0.2);
  background: linear-gradient(135deg, rgba(233, 169, 75, 0.1), rgba(233, 169, 75, 0.02));
}

.price-main {
  display: flex;
  flex-direction: column;
}

.price-label {
  color: var(--muted);
  font-size: 0.7rem;
}

.price-main strong {
  font-family: var(--font-display);
  font-size: 1.9rem;
  color: var(--amber);
  line-height: 1.2;
}

.price-side {
  display: flex;
  flex-direction: column;
  padding-left: 18px;
  border-left: 1px solid var(--line);
}

.price-side span {
  color: var(--muted);
  font-size: 0.68rem;
}

.price-side strong {
  font-size: 0.95rem;
  font-weight: 600;
}

.spec-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--line);
  border-left: 1px solid var(--line);
  border-radius: 4px;
  overflow: hidden;
}

.spec-grid div {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 12px 14px;
  border-right: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.02);
}

.spec-grid span {
  color: var(--muted);
  font-size: 0.68rem;
}

.spec-grid strong {
  font-size: 0.92rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.meta-line {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  color: var(--muted);
  font-size: 0.72rem;
}

.description {
  padding-top: 18px;
  border-top: 1px solid var(--line);
}

.desc-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.desc-head h2 {
  font-family: var(--font-display);
  font-size: 1.05rem;
  letter-spacing: 0.04em;
}

.text-btn {
  padding: 0;
  color: var(--amber);
  font-size: 0.74rem;
  opacity: 0.85;
}

.text-btn:hover {
  opacity: 1;
  text-decoration: underline;
}

.desc-cn {
  margin-top: 8px;
  color: var(--text-2);
  font-size: 0.85rem;
  line-height: 1.85;
  white-space: pre-line;
}

.desc-cn.clamped {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.desc-en {
  margin-top: 10px;
  color: var(--muted);
  font-size: 0.78rem;
  line-height: 1.75;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 4px;
}

.reviews,
.related {
  margin-top: 56px;
  padding-top: 28px;
  border-top: 1px solid var(--line);
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.section-head h2 {
  font-family: var(--font-display);
  font-size: 1.2rem;
  letter-spacing: 0.04em;
}

.section-head .muted {
  font-size: 0.76rem;
}

.review-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.review {
  padding: 15px 16px;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.022);
}

.review-head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.review-user {
  font-size: 0.8rem;
  font-weight: 600;
}

.stars {
  display: inline-flex;
  gap: 1px;
  font-style: normal;
}

.stars i {
  color: rgba(255, 235, 214, 0.18);
  font-size: 0.72rem;
}

.stars i.on {
  color: var(--amber);
}

.review-date {
  margin-left: auto;
  color: var(--muted);
  font-size: 0.68rem;
}

.review-text {
  margin-top: 8px;
  color: var(--text-2);
  font-size: 0.8rem;
  line-height: 1.7;
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
  gap: 14px;
}

.related-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: transform 0.18s ease;
}

.related-card:hover {
  transform: translateY(-3px);
}

.related-card strong {
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.related-card span {
  color: var(--muted);
  font-size: 0.72rem;
}

.detail-skeleton {
  display: grid;
  grid-template-columns: 0.95fr 1.05fr;
  gap: 48px;
}

.sk-stage {
  aspect-ratio: 4 / 5;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.04);
  animation: pulse 1.4s ease-in-out infinite;
}

.sk-info {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 12px;
}

.sk-line {
  height: 14px;
  border-radius: 7px;
  background: rgba(255, 245, 232, 0.05);
  animation: pulse 1.4s ease-in-out infinite;
}

.sk-line.w40 {
  width: 40%;
}

.sk-line.w80 {
  width: 80%;
}

.sk-line.w60 {
  width: 60%;
}

.sk-line.tall {
  height: 40px;
}

.sk-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 10px;
}

.sk-cell {
  height: 62px;
  border-radius: 8px;
  background: rgba(255, 245, 232, 0.04);
  animation: pulse 1.4s ease-in-out infinite;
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

@media (max-width: 900px) {
  .detail,
  .detail-skeleton {
    grid-template-columns: 1fr;
  }

  .stage-column {
    position: static;
  }

  .stage {
    max-width: 420px;
    margin: 0 auto;
  }
}

@media (max-width: 560px) {
  .spec-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .actions .btn {
    flex: 1 1 auto;
  }

  .price-block {
    gap: 14px;
  }

  .price-side {
    padding-left: 0;
    border-left: 0;
  }
}
</style>
