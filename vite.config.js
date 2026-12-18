import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

function copyChangelogPlugin() {
  let rootDir = process.cwd()
  let outDir = 'dist'

  return {
    name: 'copy-changelog',
    apply: 'build',
    configResolved(config) {
      rootDir = config.root
      outDir = config.build.outDir
    },
    closeBundle() {
      const src = resolve(rootDir, 'CHANGELOG.md')
      if (!existsSync(src)) return
      const destDir = resolve(rootDir, outDir)
      mkdirSync(destDir, { recursive: true })
      copyFileSync(src, resolve(destDir, 'CHANGELOG.md'))
    },
  }
}

export default defineConfig({
  plugins: [copyChangelogPlugin()],
  server: {
    host: '::',
    allowedHosts: ['mibook.yarmu.cn'],
  },
  preview: {
    host: '::',
    allowedHosts: ['mibook.yarmu.cn'],
  },
})
