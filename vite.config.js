import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: '::',
    allowedHosts: ['mibook.yarmu.cn'],
  },
  preview: {
    host: '::',
    allowedHosts: ['mibook.yarmu.cn'],
  },
})
