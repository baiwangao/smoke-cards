<script setup>
defineProps({
  glyph: { type: String, default: '烟' },
  title: { type: String, default: '还没有记录' },
  text: { type: String, default: '' }
})
</script>

<template>
  <div class="empty">
    <span class="glyph" aria-hidden="true">{{ glyph }}</span>
    <h3>{{ title }}</h3>
    <p v-if="text">{{ text }}</p>
    <div class="actions">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 52px 22px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
  background: rgba(255, 245, 232, 0.015);
}

.glyph {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid rgba(233, 169, 75, 0.26);
  background: var(--amber-soft);
  color: var(--amber);
  font-family: var(--font-display);
  font-size: 1.3rem;
  margin-bottom: 16px;
}

h3 {
  font-family: var(--font-display);
  font-size: 1.15rem;
  letter-spacing: 0.04em;
}

p {
  margin-top: 7px;
  max-width: 32ch;
  color: var(--muted);
  font-size: 0.83rem;
  line-height: 1.65;
}

.actions {
  margin-top: 18px;
  display: flex;
  gap: 10px;
}

.actions:empty {
  display: none;
}
</style>
