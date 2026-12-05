import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { photoHelper } from './server/photoHelper.js'



// CONFIG

export default defineConfig(({ mode }) => ({
  base: '/starling/',
  plugins: [react(), photoHelper({ key: loadEnv(mode, process.cwd(), '').ASTROMETRY_KEY ?? '' })],
  worker: { format: 'es' },
}))
