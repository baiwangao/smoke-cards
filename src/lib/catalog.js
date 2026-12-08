import { shallowRef, computed } from 'vue'

const products = shallowRef([])
const brands = shallowRef([])
const meta = shallowRef(null)
const loading = shallowRef(false)
const error = shallowRef(null)

let catalogPromise = null

function dataUrl(name) {
  return new URL(`data/${name}`, document.baseURI).href
}

async function getJSON(name) {
  const res = await fetch(dataUrl(name))
  if (!res.ok) throw new Error(`数据加载失败：${name}（${res.status}）`)
  return res.json()
}

export function ensureCatalog() {
  if (products.value.length) return Promise.resolve()
  if (catalogPromise) return catalogPromise

  loading.value = true
  error.value = null
  catalogPromise = Promise.all([getJSON('catalog.json'), getJSON('brands.json'), getJSON('meta.json')])
    .then(([catalog, brandList, metaData]) => {
      products.value = catalog
      brands.value = brandList
      meta.value = metaData
    })
    .catch((err) => {
      error.value = err instanceof Error ? err.message : '图鉴数据加载失败'
      catalogPromise = null
      throw err
    })
    .finally(() => {
      loading.value = false
    })

  return catalogPromise
}

const productMap = computed(() => new Map(products.value.map((item) => [item.id, item])))
const brandMap = computed(() => new Map(brands.value.map((item) => [item.id, item])))

export function findProduct(id) {
  return productMap.value.get(Number(id)) || null
}

export function findBrand(id) {
  return brandMap.value.get(Number(id)) || null
}

export function useCatalog() {
  return { products, brands, meta, loading, error }
}

const detailCache = new Map()

export function loadDetail(id) {
  const skuId = Number(id)
  if (detailCache.has(skuId)) return detailCache.get(skuId)
  const promise = getJSON(`details/${skuId}.json`).catch(() => null)
  detailCache.set(skuId, promise)
  return promise
}

let reviewsPromise = null

export function loadReviews() {
  if (!reviewsPromise) {
    reviewsPromise = getJSON('reviews.json').catch(() => ({}))
  }
  return reviewsPromise
}
