import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const sbProxy = {
  '/sb': {
    target: 'https://lhvklncwlcjoftgmolol.supabase.co',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/sb/, ''),
  },
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: sbProxy },
  preview: { proxy: sbProxy },
})
