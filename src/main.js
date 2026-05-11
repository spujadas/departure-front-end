import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './assets/main.css'

function getCmdKey() {
  if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) return null
  const isMac = navigator.userAgentData
    ? navigator.userAgentData.platform === 'macOS'
    : /Mac/.test(navigator.platform)
  return isMac ? '⌘K' : 'Ctrl+K'
}

const app = createApp(App)
app.config.globalProperties.$cmdKey = getCmdKey()
app.use(router).mount('#app')
