console.log('Renderer process started');
import { createApp } from 'vue'

import App from '@/renderer/App.vue';

import "tailwindcss";

const app = createApp(App);

app.mount('#app')

console.log('Renderer process initialized');
