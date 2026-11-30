import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './shared/styles/tokens.css'
import './shared/styles/base.css'
import App from './App.vue'

createApp(App).use(createPinia()).mount('#app')
