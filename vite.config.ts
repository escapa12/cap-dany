import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
export default defineConfig({ base: './', plugins: [preact()], define: { __BUILD__: JSON.stringify(Date.now().toString(36)) } });
