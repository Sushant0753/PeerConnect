import { fileURLToPath } from 'node:url'
import { defineConfig, searchForWorkspaceRoot } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server:{
    fs: {
      allow: [searchForWorkspaceRoot("."), fileURLToPath(new URL("../images", import.meta.url))],
    },
    proxy: {
      'socket.io/' : 'http://localhost:8000',
    },
  },
})
