<script setup>
import { onMounted } from 'vue'
import { RouterView, RouterLink } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import LogSheet from './components/LogSheet.vue'
import { quickLog, toastState, openLog } from './lib/ui'
import { ensureCatalog, useCatalog } from './lib/catalog'

const { meta } = useCatalog()

onMounted(() => {
  ensureCatalog().catch(() => {})
})
</script>

<template>
  <AppHeader />

  <main class="app-main">
    <RouterView />
  </main>

  <footer class="site-foot">
    <div class="container foot-inner">
      <span>烟况 · 每一支都算数</span>
      <span class="dot">·</span>
      <span>记录仅保存在本机浏览器</span>
      <template v-if="meta">
        <span class="dot">·</span>
        <span>图鉴 {{ meta.skuCount }} 款 / {{ meta.brandCount }} 品牌</span>
      </template>
      <span class="spacer"></span>
      <RouterLink to="/settings" class="foot-link">设置与数据</RouterLink>
    </div>
  </footer>

  <LogSheet />

  <Transition name="pop">
    <div v-if="toastState.visible" class="toast" :class="toastState.tone">
      {{ toastState.message }}
    </div>
  </Transition>

  <Transition name="pop">
    <button v-if="!quickLog.open" class="fab" type="button" aria-label="记一支" @click="openLog()">
      <span class="fab-plus">＋</span>
      <span class="fab-text">记一支</span>
    </button>
  </Transition>
</template>

<style scoped>
.app-main {
  flex: 1;
  width: 100%;
}

.site-foot {
  border-top: 1px solid var(--line);
  padding: 22px 0 26px;
}

.foot-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  color: var(--muted);
  font-size: 0.72rem;
}

.foot-inner .dot {
  opacity: 0.5;
}

.spacer {
  flex: 1;
}

.foot-link {
  color: var(--text-2);
}

.foot-link:hover {
  color: var(--amber);
}

.toast {
  position: fixed;
  left: 50%;
  bottom: 30px;
  transform: translateX(-50%);
  z-index: 120;
  padding: 10px 18px;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  background: #241e19;
  color: var(--text);
  font-size: 0.82rem;
  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.5);
}

.toast.success {
  border-color: rgba(146, 176, 124, 0.4);
  color: #d7e6c8;
}

.toast.warn {
  border-color: rgba(232, 112, 95, 0.45);
  color: #f2c2b8;
}

.fab {
  position: fixed;
  right: 26px;
  bottom: 26px;
  z-index: 60;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 48px;
  padding: 0 20px;
  border-radius: 999px;
  background: linear-gradient(135deg, #f0b45c, #e08f38);
  color: #241708;
  font-size: 0.86rem;
  font-weight: 700;
  box-shadow: 0 16px 40px rgba(233, 153, 63, 0.32);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.fab:hover {
  transform: translateY(-2px);
  box-shadow: 0 20px 48px rgba(233, 153, 63, 0.42);
}

.fab-plus {
  font-size: 1.1rem;
  line-height: 1;
}

@media (max-width: 640px) {
  .fab {
    right: 18px;
    bottom: 18px;
    width: 52px;
    padding: 0;
    justify-content: center;
  }

  .fab-text {
    display: none;
  }

  .fab-plus {
    font-size: 1.4rem;
  }

  .site-foot {
    padding-bottom: 84px;
  }

  .spacer {
    display: none;
  }
}
</style>
