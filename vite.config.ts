import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type HtmlTagDescriptor, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

function performanceHintsPlugin(): Plugin {
  let apiOrigins: string[] = []

  return {
    name: 'jmi-performance-hints',
    configResolved(config) {
      const env = loadEnv(config.mode, config.root, 'VITE_')
      const candidates = [env.VITE_API_BASE_URL, env.VITE_PREFECT_API_BASE_URL]
      const origins = new Set<string>()

      for (const rawUrl of candidates) {
        const trimmed = rawUrl?.trim()
        if (!trimmed) continue
        try {
          const parsed = new URL(trimmed)
          if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            origins.add(parsed.origin)
          }
        } catch {
          // Ignore invalid URLs at build time; runtime validation reports them.
        }
      }

      apiOrigins = [...origins]
    },
    transformIndexHtml(_html, ctx) {
      const tags: HtmlTagDescriptor[] = []

      for (const origin of apiOrigins) {
        tags.push(
          {
            tag: 'link',
            attrs: { rel: 'dns-prefetch', href: origin },
            injectTo: 'head-prepend',
          },
          {
            tag: 'link',
            attrs: {
              rel: 'preconnect',
              href: origin,
              crossorigin: 'use-credentials',
            },
            injectTo: 'head-prepend',
          },
        )
      }

      if (ctx.bundle) {
        for (const fileName of Object.keys(ctx.bundle)) {
          if (fileName.endsWith('.woff2')) {
            tags.push({
              tag: 'link',
              attrs: {
                rel: 'preload',
                as: 'font',
                type: 'font/woff2',
                href: `/${fileName}`,
                crossorigin: '',
              },
              injectTo: 'head-prepend',
            })
          }
        }
      }

      return tags
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), performanceHintsPlugin()],
})
