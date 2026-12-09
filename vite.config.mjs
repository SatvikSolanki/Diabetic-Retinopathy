import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import autoprefixer from 'autoprefixer'

export default defineConfig(() => {
  return {
    base: './',
    build: {
      outDir: 'build',
    },
    css: {
      postcss: {
        plugins: [autoprefixer({})],
      },
    },
    plugins: [react()],
    resolve: {
      alias: [
        {
          find: 'src/',
          replacement: `${path.resolve(import.meta.dirname, 'src')}/`,
        },
      ],
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.scss'],
    },
    server: {
      port: 3000,
      proxy: {
        '/upload': {
          target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:5050',
          changeOrigin: true,
        },
        '/predict': {
          target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:5050',
          changeOrigin: true,
        },
        '/gradcam': {
          target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:5050',
          changeOrigin: true,
        },
        '/history': {
          target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:5050',
          changeOrigin: true,
        },
      },
    },
  }
})
