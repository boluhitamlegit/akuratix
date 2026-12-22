import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/akuratix/', // Harus sama persis dengan nama repo GitHub kamu
})