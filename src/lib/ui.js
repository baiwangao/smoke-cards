import { reactive } from 'vue'

export const quickLog = reactive({
  open: false,
  product: null
})

export function openLog(product = null) {
  quickLog.product = product
  quickLog.open = true
}

export function closeLog() {
  quickLog.open = false
}

export const toastState = reactive({
  message: '',
  tone: 'default',
  visible: false
})

let toastTimer

export function notify(message, tone = 'default') {
  toastState.message = message
  toastState.tone = tone
  toastState.visible = true
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastState.visible = false
  }, 2200)
}
