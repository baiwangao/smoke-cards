<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useCatalog, ensureCatalog } from '@/lib/catalog'

const props = defineProps({
  modelValue: { type: Object, default: null },
  placeholder: { type: String, default: '搜索品牌或品名，如 中华' }
})

const emit = defineEmits(['update:modelValue'])

const { products, loading } = useCatalog()
const root = ref(null)
const query = ref('')
const open = ref(false)
const active = ref(0)

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) {
    return [...products.value].sort((a, b) => b.votes - a.votes).slice(0, 12)
  }
  const matched = []
  for (const product of products.value) {
    if (
      product.name.toLowerCase().includes(q) ||
      product.brand.toLowerCase().includes(q) ||
      (product.nameEn || '').toLowerCase().includes(q)
    ) {
      matched.push(product)
      if (matched.length >= 12) break
    }
  }
  return matched
})

function select(product) {
  emit('update:modelValue', product)
  query.value = ''
  open.value = false
  active.value = 0
}

function clear() {
  emit('update:modelValue', null)
  query.value = ''
  open.value = false
}

function onKeydown(event) {
  if (!open.value) open.value = true
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    active.value = Math.min(results.value.length - 1, active.value + 1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    active.value = Math.max(0, active.value - 1)
  } else if (event.key === 'Enter') {
    if (results.value[active.value]) {
      event.preventDefault()
      select(results.value[active.value])
    }
  } else if (event.key === 'Escape') {
    open.value = false
  }
}

function onDocClick(event) {
  if (root.value && !root.value.contains(event.target)) open.value = false
}

watch(query, () => {
  active.value = 0
  open.value = true
})

onMounted(() => {
  ensureCatalog().catch(() => {})
  document.addEventListener('click', onDocClick)
})

onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>

<template>
  <div ref="root" class="picker">
    <div v-if="modelValue" class="picked">
      <div class="picked-copy">
        <strong>{{ modelValue.name }}</strong>
        <span>
          {{ modelValue.brand }}
          <template v-if="modelValue.price != null"> · ¥{{ modelValue.price }}</template>
          <template v-if="modelValue.tar != null"> · {{ modelValue.tar }}mg</template>
          <template v-if="modelValue.perBox && modelValue.perBox !== 20"> · {{ modelValue.perBox }} 支/包</template>
        </span>
      </div>
      <button type="button" class="change" @click="clear">更换</button>
    </div>

    <template v-else>
      <input
        v-model="query"
        class="field"
        type="search"
        role="combobox"
        aria-autocomplete="list"
        :aria-expanded="open"
        :placeholder="placeholder"
        @focus="open = true"
        @keydown="onKeydown"
      />
      <transition name="pop">
        <div v-if="open" class="results" role="listbox">
          <button
            v-for="(product, index) in results"
            :key="product.id"
            type="button"
            class="result"
            :class="{ active: index === active }"
            role="option"
            @mouseenter="active = index"
            @mousedown.prevent="select(product)"
          >
            <span class="r-name">{{ product.name }}</span>
            <span class="r-meta">
              {{ product.brand }}
              <template v-if="product.price != null"> · ¥{{ product.price }}</template>
              <template v-if="product.tar != null"> · {{ product.tar }}mg</template>
            </span>
          </button>
          <p v-if="!results.length && !loading" class="empty">没有匹配的烟款，可以在下方手动填写名称。</p>
          <p v-if="loading" class="empty">图鉴加载中…</p>
          <p v-else-if="results.length" class="hint">↑↓ 选择 · Enter 确认</p>
        </div>
      </transition>
    </template>
  </div>
</template>

<style scoped>
.picker {
  position: relative;
}

.picked {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid rgba(233, 169, 75, 0.28);
  background: linear-gradient(135deg, rgba(233, 169, 75, 0.12), rgba(233, 169, 75, 0.04));
}

.picked-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.picked-copy strong {
  font-size: 0.96rem;
  font-weight: 650;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.picked-copy span {
  margin-top: 2px;
  color: var(--muted);
  font-size: 0.76rem;
}

.change {
  margin-left: auto;
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--line);
  color: var(--text-2);
  font-size: 0.76rem;
}

.change:hover {
  color: var(--text);
  border-color: var(--line-strong);
}

.results {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: 30;
  max-height: 328px;
  overflow-y: auto;
  padding: 6px;
  border-radius: 14px;
  border: 1px solid var(--line-strong);
  background: #1c1815;
  box-shadow: 0 30px 60px rgba(0, 0, 0, 0.5);
}

.result {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 9px 11px;
  border-radius: 9px;
  text-align: left;
}

.result.active {
  background: rgba(233, 169, 75, 0.13);
}

.r-name {
  font-size: 0.88rem;
  font-weight: 600;
}

.r-meta {
  color: var(--muted);
  font-size: 0.74rem;
}

.empty,
.hint {
  padding: 10px 12px;
  color: var(--muted);
  font-size: 0.76rem;
}

.hint {
  border-top: 1px solid var(--line);
  margin-top: 4px;
  padding-bottom: 4px;
}
</style>
