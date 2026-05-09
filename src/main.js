import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

import 'bootstrap/dist/css/bootstrap.css'
import 'bootstrap'

import { Notyf } from 'notyf'
import 'notyf/notyf.min.css'

const app = createApp(App)
app.use(router)
app.provide('notyf', new Notyf({ duration: 4000 }))
app.mount('#app')
