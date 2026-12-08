<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: { type: Array, default: () => [] },
  height: { type: Number, default: 150 },
  unit: { type: String, default: '支' }
})

const max = computed(() => Math.max(1, ...props.data.map((item) => item.count)))
const labelStep = computed(() => Math.max(1, Math.ceil(props.data.length / 7)))

function label(key) {
  if (!key) return ''
  const [, month, day] = key.split('-')
  return `${Number(month)}/${Number(day)}`
}
</script>

<template>
  <div class="chart">
    <div class="plot" :style="{ height: `${height}px` }">
      <div v-for="item in data" :key="item.key" class="col">
        <div class="bar-wrap">
          <div
            class="bar"
            :class="{ zero: !item.count }"
            :style="{ height: item.count ? `${(item.count / max) * 100}%` : '2px' }"
          >
            <span class="tip">{{ label(item.key) }} · {{ item.count }} {{ unit }}</span>
          </div>
        </div>
      </div>
    </div>
    <div class="ticks">
      <span
        v-for="(item, index) in data"
        :key="item.key"
        :class="{ hide: index % labelStep !== 0 && index !== data.length - 1 }"
      >
        {{ label(item.key) }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.chart {
  width: 100%;
}

.plot {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  padding-top: 18px;
  border-bottom: 1px solid var(--line);
}

.col {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: flex-end;
  min-width: 0;
}

.bar-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.bar {
  position: relative;
  width: 100%;
  max-width: 26px;
  border-radius: 4px 4px 2px 2px;
  background: linear-gradient(180deg, #f0b45c, #cf7f33);
  transition: background 0.16s ease, filter 0.16s ease;
  min-height: 2px;
}

.bar.zero {
  background: rgba(255, 235, 214, 0.12);
  border-radius: 2px;
}

.bar:hover {
  background: linear-gradient(180deg, #ffd28a, #efa04a);
  filter: brightness(1.05);
}

.tip {
  position: absolute;
  bottom: calc(100% + 7px);
  left: 50%;
  transform: translateX(-50%) translateY(4px);
  padding: 4px 8px;
  border-radius: 7px;
  border: 1px solid var(--line-strong);
  background: #241e19;
  color: var(--text);
  font-size: 0.68rem;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.16s ease, transform 0.16s ease;
  z-index: 5;
}

.bar:hover .tip {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

.ticks {
  display: flex;
  gap: 3px;
  margin-top: 8px;
}

.ticks span {
  flex: 1;
  min-width: 0;
  text-align: center;
  color: var(--muted);
  font-size: 0.64rem;
  white-space: nowrap;
  overflow: hidden;
}

.ticks span.hide {
  opacity: 0;
}
</style>
