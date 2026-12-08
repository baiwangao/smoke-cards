<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import ProductPicker from './ProductPicker.vue'
import { quickLog, closeLog, notify } from '@/lib/ui'
import { addLog } from '@/lib/store'
import { toLocalInput, fromLocalInput } from '@/lib/dates'

const MOODS = ['放松', '提神', '解压', '社交', '习惯', '烦躁']

const product = ref(null)
const manual = ref(false)
const manualName = ref('')
const count = ref(1)
const at = ref(toLocalInput())
const mood = ref('')
const location = ref('')
const note = ref('')
const manualInput = ref(null)

const previewCost = computed(() => {
  if (manual.value || !product.value?.price) return null
  return (product.value.price * count.value) / (product.value.perBox || 20)
})

const previewTar = computed(() => {
  if (manual.value || !product.value?.tar) return null
  return product.value.tar * count.value
})

watch(
  () => quickLog.open,
  (open) => {
    if (open) {
      product.value = quickLog.product || null
      manual.value = false
      manualName.value = ''
      count.value = 1
      at.value = toLocalInput()
      mood.value = ''
      location.value = ''
      note.value = ''
      document.body.style.overflow = 'hidden'
      nextTick(() => manualInput.value?.focus())
    } else {
      document.body.style.overflow = ''
    }
  }
)

function step(delta) {
  count.value = Math.min(200, Math.max(1, count.value + delta))
}

function toggleMood(value) {
  mood.value = mood.value === value ? '' : value
}

function enableManual() {
  manual.value = true
  product.value = null
  nextTick(() => manualInput.value?.focus())
}

function disableManual() {
  manual.value = false
  manualName.value = ''
}

function submit() {
  const name = manual.value ? manualName.value.trim() : product.value?.name
  if (!name) {
    notify('先选一款烟，或手动填写名称', 'warn')
    if (manual.value) manualInput.value?.focus()
    return
  }

  addLog({
    productId: manual.value ? null : product.value?.id,
    name,
    brand: manual.value ? '' : product.value?.brand,
    count: count.value,
    at: fromLocalInput(at.value),
    price: manual.value ? null : product.value?.price,
    perBox: product.value?.perBox || 20,
    tar: manual.value ? null : product.value?.tar,
    nic: manual.value ? null : product.value?.nic,
    mood: mood.value,
    location: location.value.trim(),
    note: note.value.trim()
  })

  closeLog()
  notify(`已记下「${name}」× ${count.value}`, 'success')
}

function onKeydown(event) {
  if (event.key === 'Escape' && quickLog.open) closeLog()
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="quickLog.open" class="backdrop" @click.self="closeLog">
        <Transition name="pop" appear>
          <form class="sheet" @submit.prevent="submit">
            <header class="sheet-head">
              <div>
                <p class="eyebrow">New entry</p>
                <h2>记一支</h2>
              </div>
              <button type="button" class="close" aria-label="关闭" @click="closeLog">✕</button>
            </header>

            <div class="sheet-body">
              <div class="group">
                <label class="label">抽的是哪一款</label>
                <ProductPicker v-if="!manual" v-model="product" />
                <input
                  v-else
                  ref="manualInput"
                  v-model="manualName"
                  class="field"
                  maxlength="60"
                  placeholder="手动填写品牌 / 品名，如：朋友递的烟"
                />
                <button v-if="!manual" type="button" class="text-link" @click="enableManual">
                  不在图鉴里？手动填写
                </button>
                <button v-else type="button" class="text-link" @click="disableManual">从图鉴选择</button>
              </div>

              <div class="row">
                <div class="group">
                  <label class="label">数量</label>
                  <div class="stepper">
                    <button type="button" aria-label="减少" @click="step(-1)">−</button>
                    <input v-model.number="count" type="number" min="1" max="200" inputmode="numeric" />
                    <button type="button" aria-label="增加" @click="step(1)">＋</button>
                    <span class="unit">支</span>
                  </div>
                </div>
                <div class="group">
                  <label class="label">时间</label>
                  <input v-model="at" type="datetime-local" class="field" />
                </div>
              </div>

              <div class="group">
                <label class="label">此刻的心情</label>
                <div class="moods">
                  <button
                    v-for="item in MOODS"
                    :key="item"
                    type="button"
                    class="mood"
                    :class="{ on: mood === item }"
                    @click="toggleMood(item)"
                  >
                    {{ item }}
                  </button>
                </div>
              </div>

              <div class="row">
                <div class="group">
                  <label class="label">地点（可选）</label>
                  <input v-model="location" class="field" maxlength="40" placeholder="阳台 / 公司楼下…" />
                </div>
                <div class="group">
                  <label class="label">备注（可选）</label>
                  <input v-model="note" class="field" maxlength="120" placeholder="想记下的一句话" />
                </div>
              </div>

              <div v-if="product || manual" class="preview">
                <span v-if="previewCost != null">约 ¥{{ previewCost.toFixed(2) }}</span>
                <span v-if="previewTar != null">焦油 {{ previewTar.toFixed(1) }} mg</span>
                <span v-if="manual" class="muted">手动记录不计入花费统计</span>
              </div>
            </div>

            <footer class="sheet-foot">
              <button type="button" class="btn btn-ghost" @click="closeLog">取消</button>
              <button type="submit" class="btn btn-primary">记下这一支</button>
            </footer>
          </form>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(6, 5, 4, 0.7);
  backdrop-filter: blur(8px);
}

.sheet {
  width: min(100%, 540px);
  max-height: min(88vh, 760px);
  display: flex;
  flex-direction: column;
  border-radius: 22px;
  border: 1px solid var(--line-strong);
  background: linear-gradient(170deg, #211b17 0%, #171311 100%);
  box-shadow: 0 40px 90px rgba(0, 0, 0, 0.6);
  overflow: hidden;
}

.sheet-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 22px 24px 14px;
}

.sheet-head h2 {
  margin-top: 4px;
  font-family: var(--font-display);
  font-size: 1.65rem;
  letter-spacing: 0.04em;
}

.close {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid var(--line);
  color: var(--muted);
  font-size: 0.9rem;
  transition: color 0.18s ease, border-color 0.18s ease;
}

.close:hover {
  color: var(--text);
  border-color: var(--line-strong);
}

.sheet-body {
  padding: 6px 24px 18px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.label {
  color: var(--muted);
  font-size: 0.76rem;
  letter-spacing: 0.04em;
}

.text-link {
  align-self: flex-start;
  padding: 0;
  color: var(--amber);
  font-size: 0.76rem;
  opacity: 0.85;
}

.text-link:hover {
  opacity: 1;
  text-decoration: underline;
}

.stepper {
  display: flex;
  align-items: center;
  height: 44px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: rgba(12, 10, 9, 0.6);
  overflow: hidden;
}

.stepper button {
  width: 40px;
  height: 100%;
  color: var(--text-2);
  font-size: 1.05rem;
}

.stepper button:hover {
  background: rgba(255, 245, 232, 0.06);
  color: var(--text);
}

.stepper input {
  width: 100%;
  min-width: 0;
  height: 100%;
  border: 0;
  background: transparent;
  text-align: center;
  font-size: 0.95rem;
  -moz-appearance: textfield;
}

.stepper input::-webkit-outer-spin-button,
.stepper input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.stepper .unit {
  padding-right: 12px;
  color: var(--muted);
  font-size: 0.76rem;
}

.moods {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.mood {
  height: 32px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: rgba(255, 245, 232, 0.03);
  color: var(--text-2);
  font-size: 0.78rem;
  transition: all 0.16s ease;
}

.mood:hover {
  border-color: var(--line-strong);
}

.mood.on {
  border-color: rgba(233, 169, 75, 0.5);
  background: var(--amber-soft);
  color: var(--amber);
}

.preview {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px dashed var(--line-strong);
  color: var(--text-2);
  font-size: 0.78rem;
}

.sheet-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 24px 20px;
  border-top: 1px solid var(--line);
  background: rgba(10, 8, 7, 0.35);
}

@media (max-width: 560px) {
  .backdrop {
    align-items: flex-end;
    padding: 0;
  }

  .sheet {
    max-height: 92vh;
    border-radius: 22px 22px 0 0;
    border-bottom: 0;
  }

  .row {
    grid-template-columns: 1fr;
  }

  .sheet-body {
    padding-bottom: 12px;
  }
}
</style>
