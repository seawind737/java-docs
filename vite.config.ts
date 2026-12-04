import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

function normalizeBase(rawBase: string): string {
  const trimmed = rawBase.trim()
  if (!trimmed || trimmed === '/') return '/'
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`
}

function resolveBasePath(mode: string): string {
  // 从项目根目录加载 .env / .env.local / .env.[mode] 文件（第三个参数传 '' 表示加载所有前缀变量，不限于 VITE_）
  const env = loadEnv(mode, process.cwd(), '')
  const explicitBase = process.env.BASE_PATH || env.BASE_PATH

  // 1. 优先使用显式指定的 BASE_PATH（环境变量或 .env 文件）
  if (explicitBase) {
    return normalizeBase(explicitBase)
  }

  // 2. 在 GitHub Actions 中自动从 GITHUB_REPOSITORY 提取仓库名
  if (process.env.GITHUB_ACTIONS && process.env.GITHUB_REPOSITORY) {
    const [, repoName] = process.env.GITHUB_REPOSITORY.split('/')
    if (repoName) {
      if (repoName.toLowerCase().endsWith('.github.io')) {
        return '/'
      }
      return `/${repoName}/`
    }
  }

  // 3. 默认根路径
  return '/'
}

export default defineConfig(({ mode }) => ({
  base: resolveBasePath(mode),
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
}))