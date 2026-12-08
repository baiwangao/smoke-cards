<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  src: { type: String, default: '' },
  name: { type: String, default: '' },
  brand: { type: String, default: '' },
  ratio: { type: String, default: '3 / 4' },
  padding: { type: String, default: '10px' }
})

const failed = ref(false)
const loaded = ref(false)

watch(
  () => props.src,
  () => {
    failed.value = false
    loaded.value = false
  }
)
</script>

<template>
  <div class="pack" :style="{ aspectRatio: ratio, padding }">
    <div v-if="!src || failed || !loaded" class="fallback" aria-hidden="true">
      <span class="fb-brand">{{ brand || '烟况' }}</span>
      <span class="fb-name">{{ name }}</span>
      <span class="fb-bars"><i></i><i></i><i></i><i></i><i></i><i></i></span>
    </div>
    <img
      v-if="src && !failed"
      :class="{ loaded }"
      :src="src"
      :alt="name"
      loading="lazy"
      decoding="async"
      referrerpolicy="no-referrer"
      @load="loaded = true"
      @error="failed = true"
    />
  </div>
</template>

<style scoped>
.pack {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 12px;
  background:
    radial-gradient(120% 90% at 30% 10%, #fbf7ef 0%, #efe8dc 55%, #e3dacb 100%);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.pack img {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center;
  opacity: 0;
  transition: opacity 0.22s ease;
  filter: drop-shadow(0 14px 24px rgba(30, 20, 8, 0.22));
}

.pack img.loaded {
  opacity: 1;
}

.fallback {
  position: absolute;
  z-index: 0;
  left: 14%;
  top: 7%;
  width: 72%;
  height: 86%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: 12px 9px;
  border-radius: 4px;
  border: 1px solid rgba(36, 23, 8, 0.22);
  background: linear-gradient(180deg, #fbf8f1 0 34%, #d9cfba 34% 36%, #f5f0e5 36% 100%);
  box-shadow: 0 12px 22px rgba(30, 20, 8, 0.2);
  text-align: center;
  color: #2b2419;
}

.fb-brand {
  font-size: 0.63rem;
  letter-spacing: 0.12em;
  color: #6c5c42;
}

.fb-name {
  font-family: var(--font-display);
  font-size: 0.78rem;
  line-height: 1.3;
  font-weight: 700;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.fb-bars {
  display: flex;
  gap: 2px;
  height: 14px;
  align-items: stretch;
  opacity: 0.5;
}

.fb-bars i {
  width: 2px;
  background: #3a3123;
}
</style>
