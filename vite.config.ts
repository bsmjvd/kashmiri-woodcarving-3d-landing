import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: ['index.html', 'study.html'],
      output: {
        manualChunks(id) {
          if (id.endsWith('/three.core.js')) return 'three-core'
          if (id.includes('/three/examples/')) return 'models'
          if (id.includes('/node_modules/three/')) return 'three'
        }
      }
    }
  }
})



