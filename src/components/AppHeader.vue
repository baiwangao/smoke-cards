<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { logs } from '@/lib/store'
import { todayKey, dateKey } from '@/lib/dates'

const todayCount = computed(() =>
  logs.value
    .filter((log) => dateKey(new Date(log.at)) === todayKey())
    .reduce((sum, log) => sum + log.count, 0)
)

const links = [
  { to: '/', label: '今日' },
  { to: '/catalog', label: '图鉴' },
  { to: '/stats', label: '统计' },
  { to: '/history', label: '记录' }
]
</script>

<template>
  <header class="site-header">
    <div class="container bar">
      <RouterLink to="/" class="brand">
        <span class="mark">烟</span>
        <span class="brand-copy">
          <strong>烟况</strong>
          <small>SMOKE DIARY</small>
        </span>
      </RouterLink>

      <nav class="nav" aria-label="主导航">
        <RouterLink v-for="link in links" :key="link.to" :to="link.to" class="nav-link">
          {{ link.label }}
        </RouterLink>
      </nav>

      <div class="header-right">
        <span v-if="todayCount" class="today-pill">今日 {{ todayCount }} 支</span>
        <RouterLink to="/settings" class="icon-btn" aria-label="设置">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7">
            <circle cx="12" cy="12" r="3.2" />
            <path
              d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87L4.2 7.07a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1z"
            />
          </svg>
        </RouterLink>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  height: var(--header-h);
  border-bottom: 1px solid var(--line);
  background: rgba(14, 12, 11, 0.72);
  backdrop-filter: blur(18px) saturate(1.1);
}

.bar {
  height: 100%;
  display: flex;
  align-items: center;
  gap: 22px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.mark {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(135deg, #f0b45c, #e08f38);
  color: #241708;
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 700;
  box-shadow: 0 8px 20px rgba(233, 153, 63, 0.28);
}

.brand-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}

.brand-copy strong {
  font-family: var(--font-display);
  font-size: 1.05rem;
  letter-spacing: 0.08em;
}

.brand-copy small {
  margin-top: 3px;
  color: var(--muted);
  font-size: 0.56rem;
  letter-spacing: 0.22em;
}

.nav {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 10px;
  overflow-x: auto;
  scrollbar-width: none;
}

.nav::-webkit-scrollbar {
  display: none;
}

.nav-link {
  padding: 7px 14px;
  border-radius: 999px;
  color: var(--muted);
  font-size: 0.86rem;
  white-space: nowrap;
  transition: color 0.18s ease, background 0.18s ease;
}

.nav-link:hover {
  color: var(--text);
}

.nav-link.router-link-active {
  color: #241708;
  background: linear-gradient(135deg, rgba(240, 180, 92, 0.95), rgba(224, 143, 56, 0.95));
  font-weight: 650;
}

.header-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 10px;
}

.today-pill {
  padding: 5px 12px;
  border: 1px solid rgba(233, 169, 75, 0.28);
  border-radius: 999px;
  background: var(--amber-soft);
  color: var(--amber);
  font-size: 0.72rem;
  white-space: nowrap;
}

.icon-btn {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid var(--line);
  color: var(--muted);
  transition: color 0.18s ease, border-color 0.18s ease, background 0.18s ease;
}

.icon-btn:hover {
  color: var(--text);
  border-color: var(--line-strong);
  background: rgba(255, 245, 232, 0.05);
}

.icon-btn.router-link-active {
  color: var(--amber);
  border-color: rgba(233, 169, 75, 0.34);
}

@media (max-width: 720px) {
  .bar {
    gap: 10px;
  }

  .brand-copy small {
    display: none;
  }

  .nav {
    margin-left: 0;
    gap: 0;
  }

  .nav-link {
    padding: 6px 10px;
    font-size: 0.8rem;
  }

  .today-pill {
    display: none;
  }
}
</style>
