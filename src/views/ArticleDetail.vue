<template>
  <div class="article-detail-page">
    <!-- 顶部阅读进度条 -->
    <div class="reading-progress-track" aria-hidden="true">
      <div class="reading-progress-fill" :style="{ width: readProgress + '%' }"></div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="paper-card status-card">
      <div class="spinner" aria-hidden="true"></div>
      <p class="status-text">正在加载文章内容...</p>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="errorMsg" class="paper-card status-card">
      <p class="error-text">{{ errorMsg }}</p>
      <router-link to="/" class="back-btn">← 返回首页</router-link>
    </div>

    <!-- 正文与左侧目录 -->
    <template v-else-if="article">
      <div class="top-nav-bar">
        <router-link to="/" class="back-link">← 返回文章首页</router-link>
        <div class="top-actions">
          <button
            v-if="tocItems.length"
            type="button"
            :class="['tool-btn', { active: showTocDrawer }]"
            @click="showTocDrawer = !showTocDrawer"
          >
            {{ showTocDrawer ? '收起目录' : '展开目录' }}
          </button>
          <button type="button" class="tool-btn" @click="copyMarkdown">
            {{ copied ? '✓ 已复制 MD' : '复制原文 MD' }}
          </button>
          <button
            v-if="readProgress > 8"
            type="button"
            class="tool-btn"
            @click="scrollToTop"
          >
            ↑ 顶部
          </button>
        </div>
      </div>

      <div :class="['detail-layout', { 'has-toc': showTocDrawer && tocItems.length }]">
        <!-- 左侧目录 -->
        <aside v-if="showTocDrawer && tocItems.length" class="paper-card toc-card">
          <div class="toc-header">
            <span class="toc-heading">目录大纲</span>
            <span class="toc-count">{{ tocItems.length }}</span>
          </div>
          <nav class="toc-nav" aria-label="文章目录">
            <a
              v-for="item in tocItems"
              :key="item.id"
              :href="'#' + item.id"
              :class="[
                'toc-link',
                'level-' + item.level,
                { active: activeHeadingId === item.id }
              ]"
              :title="item.text"
              @click.prevent="scrollToHeading(item.id)"
            >
              {{ item.text }}
            </a>
          </nav>
        </aside>

        <!-- 右侧主正文 -->
        <article class="paper-card doc-card">
          <header class="doc-header">
            <div class="doc-meta">
              <span class="doc-cat">{{ article.categoryLabel || article.category }}</span>
              <span class="meta-dot">·</span>
              <time>{{ article.date }}</time>
              <span class="meta-dot">·</span>
              <span>{{ article.readTime }}</span>
              <span v-if="article.path" class="doc-path">{{ displayDocPath(article.path) }}</span>
            </div>

            <h1 class="doc-title">{{ article.title }}</h1>
            <p class="doc-summary">{{ article.summary }}</p>

            <div class="doc-tags">
              <span v-for="tag in article.tags" :key="tag" class="doc-tag"># {{ tag }}</span>
            </div>
          </header>

          <div
            ref="markdownBodyRef"
            class="markdown-body"
            @click="handleMarkdownClick"
            v-html="renderedHtml"
          ></div>

          <footer v-if="prevArticle || nextArticle" class="doc-pager">
            <router-link
              v-if="prevArticle"
              :to="'/article/' + prevArticle.category + '/' + prevArticle.slug"
              class="pager-item"
            >
              <span class="pager-dir">← 上一篇</span>
              <span class="pager-title">{{ prevArticle.title }}</span>
            </router-link>
            <span v-else class="pager-placeholder"></span>

            <router-link
              v-if="nextArticle"
              :to="'/article/' + nextArticle.category + '/' + nextArticle.slug"
              class="pager-item next"
            >
              <span class="pager-dir">下一篇 →</span>
              <span class="pager-title">{{ nextArticle.title }}</span>
            </router-link>
          </footer>
        </article>
      </div>
    </template>

    <Transition name="toast-fade">
      <div v-if="toastMsg" class="copy-toast" role="status">{{ toastMsg }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import {
  articlesIndex,
  findArticleByRoute,
  loadArticleMarkdown,
  type ArticleIndexItem
} from '@/data/articleService'

interface TocItem {
  id: string
  text: string
  level: number
}

const route = useRoute()

const loading = ref(true)
const errorMsg = ref('')
const article = ref<ArticleIndexItem | null>(null)
const rawMarkdown = ref('')
const showTocDrawer = ref(true)
const copied = ref(false)
const readProgress = ref(0)
const activeHeadingId = ref('')
const toastMsg = ref('')
const markdownBodyRef = ref<HTMLElement | null>(null)

let toastTimer: ReturnType<typeof setTimeout> | undefined

const categoryParam = computed(() => String(route.params.category || ''))
const slugParam = computed(() => String(route.params.slug || ''))

const currentIndex = computed(() => {
  if (!article.value) return -1
  return articlesIndex.findIndex((a) => a.id === article.value?.id)
})

const prevArticle = computed(() =>
  currentIndex.value > 0 ? articlesIndex[currentIndex.value - 1] : null
)

const nextArticle = computed(() =>
  currentIndex.value >= 0 && currentIndex.value < articlesIndex.length - 1
    ? articlesIndex[currentIndex.value + 1]
    : null
)

function showToast(msg: string) {
  toastMsg.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMsg.value = ''
  }, 1800)
}

function displayDocPath(rawPath: string): string {
  const clean = rawPath.replace(/^\/+/, '')
  return clean.startsWith('src/data/articles/') ? clean : 'src/data/articles/' + clean
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatInline(text: string): string {
  let out = escapeHtml(text)
  out = out.replace(/`([^`]+)`/g, '<code class="md-inline-code">$1</code>')
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  out = out.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  )
  return out
}

function buildCodeBlockHtml(lang: string, lines: string[]): string {
  const safeLang = escapeHtml(lang || 'text')
  const encodedCode = encodeURIComponent(lines.join('\n'))
  return (
    '<div class="md-code-block"><div class="md-code-toolbar"><span class="md-code-lang">' +
    safeLang +
    '</span><button type="button" class="md-copy-btn" data-code="' +
    encodedCode +
    '">复制代码</button></div><pre class="md-pre"><code class="language-' +
    safeLang +
    '">' +
    escapeHtml(lines.join('\n')) +
    '</code></pre></div>'
  )
}

const parsedDoc = computed(() => {
  const md = rawMarkdown.value.replace(/\r\n/g, '\n')
  const lines = md.split('\n')
  const toc: TocItem[] = []
  const htmlParts: string[] = []

  let inCodeBlock = false
  let codeLang = ''
  let codeLines: string[] = []
  let inUl = false
  let inOl = false
  let inBlockquote = false

  function closeLists() {
    if (inUl) {
      htmlParts.push('</ul>')
      inUl = false
    }
    if (inOl) {
      htmlParts.push('</ol>')
      inOl = false
    }
  }

  function closeQuote() {
    if (inBlockquote) {
      htmlParts.push('</blockquote>')
      inBlockquote = false
    }
  }

  lines.forEach((line, idx) => {
    const codeFenceMatch = line.match(/^```([\w-]*)\s*$/)
    if (codeFenceMatch) {
      closeLists()
      closeQuote()
      if (!inCodeBlock) {
        inCodeBlock = true
        codeLang = codeFenceMatch[1] || ''
        codeLines = []
      } else {
        inCodeBlock = false
        htmlParts.push(buildCodeBlockHtml(codeLang, codeLines))
        codeLang = ''
        codeLines = []
      }
      return
    }

    if (inCodeBlock) {
      codeLines.push(line)
      return
    }

    if (!line.trim()) {
      closeLists()
      closeQuote()
      return
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/)
    if (headingMatch) {
      closeLists()
      closeQuote()
      const level = headingMatch[1].length
      const text = headingMatch[2].trim()
      const slugPart = text
        .toLowerCase()
        .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
        .replace(/^-|-$/g, '')
      const id = 'heading-' + idx + '-' + slugPart
      if (level >= 2 && level <= 3) {
        toc.push({ id, text, level })
      }
      htmlParts.push(
        '<h' + level + ' id="' + id + '" class="md-h' + level + '">' + formatInline(text) + '</h' + level + '>'
      )
      return
    }

    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      closeLists()
      closeQuote()
      htmlParts.push('<hr class="md-hr" />')
      return
    }

    const quoteMatch = line.match(/^>\s?(.*)$/)
    if (quoteMatch) {
      closeLists()
      if (!inBlockquote) {
        htmlParts.push('<blockquote class="md-quote">')
        inBlockquote = true
      }
      htmlParts.push('<p>' + formatInline(quoteMatch[1]) + '</p>')
      return
    } else {
      closeQuote()
    }

    const ulMatch = line.match(/^[-*+]\s+(.+)$/)
    if (ulMatch) {
      if (inOl) {
        htmlParts.push('</ol>')
        inOl = false
      }
      if (!inUl) {
        htmlParts.push('<ul class="md-ul">')
        inUl = true
      }
      htmlParts.push('<li>' + formatInline(ulMatch[1]) + '</li>')
      return
    }

    const olMatch = line.match(/^\d+\.\s+(.+)$/)
    if (olMatch) {
      if (inUl) {
        htmlParts.push('</ul>')
        inUl = false
      }
      if (!inOl) {
        htmlParts.push('<ol class="md-ol">')
        inOl = true
      }
      htmlParts.push('<li>' + formatInline(olMatch[1]) + '</li>')
      return
    }

    closeLists()
    htmlParts.push('<p class="md-p">' + formatInline(line) + '</p>')
  })

  if (inCodeBlock && codeLines.length) {
    htmlParts.push(buildCodeBlockHtml(codeLang, codeLines))
  }
  closeLists()
  closeQuote()

  return {
    html: htmlParts.join('\n'),
    toc
  }
})

const renderedHtml = computed(() => parsedDoc.value.html)
const tocItems = computed(() => parsedDoc.value.toc)

function scrollToHeading(id: string) {
  activeHeadingId.value = id
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function copyMarkdown() {
  if (!rawMarkdown.value) return
  try {
    await navigator.clipboard.writeText(rawMarkdown.value)
    copied.value = true
    showToast('已复制 Markdown 原文')
    setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    showToast('复制失败，请手动复制')
  }
}

async function handleMarkdownClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null
  const btn = target?.closest('.md-copy-btn') as HTMLButtonElement | null
  if (!btn) return

  const encoded = btn.getAttribute('data-code') || ''
  const codeText = decodeURIComponent(encoded)
  try {
    await navigator.clipboard.writeText(codeText)
    const prevText = btn.textContent
    btn.textContent = '已复制'
    btn.classList.add('copied')
    showToast('代码已复制到剪贴板')
    setTimeout(() => {
      btn.textContent = prevText || '复制代码'
      btn.classList.remove('copied')
    }, 1500)
  } catch {
    showToast('复制代码失败')
  }
}

function updateScrollMetrics() {
  const docEl = document.documentElement
  const scrollTop = window.scrollY || docEl.scrollTop || 0
  const scrollHeight = docEl.scrollHeight - docEl.clientHeight
  readProgress.value =
    scrollHeight > 0 ? Math.min(100, Math.round((scrollTop / scrollHeight) * 100)) : 0

  for (let i = tocItems.value.length - 1; i >= 0; i--) {
    const item = tocItems.value[i]
    const el = document.getElementById(item.id)
    if (el && el.getBoundingClientRect().top <= 120) {
      activeHeadingId.value = item.id
      return
    }
  }
  if (tocItems.value.length) {
    activeHeadingId.value = tocItems.value[0].id
  }
}

async function loadCurrentArticle() {
  loading.value = true
  errorMsg.value = ''
  rawMarkdown.value = ''
  readProgress.value = 0
  activeHeadingId.value = ''

  const found = findArticleByRoute(categoryParam.value, slugParam.value)
  if (!found) {
    article.value = null
    errorMsg.value = '未在索引中找到文章：' + categoryParam.value + '/' + slugParam.value
    loading.value = false
    return
  }

  article.value = found
  try {
    rawMarkdown.value = await loadArticleMarkdown(found)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '文章加载失败'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  window.addEventListener('scroll', updateScrollMetrics, { passive: true })
  loadCurrentArticle()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScrollMetrics)
  if (toastTimer) clearTimeout(toastTimer)
})

watch([categoryParam, slugParam], loadCurrentArticle)
</script>

<style scoped lang="scss">
.article-detail-page {
  width: 100%;
  max-width: 1380px;
  margin-inline: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.reading-progress-track {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: transparent;
  z-index: 120;
  pointer-events: none;
}

.reading-progress-fill {
  height: 100%;
  background: linear-gradient(
    90deg,
    var(--accent-color),
    color-mix(in srgb, var(--accent-color) 65%, #38bdf8)
  );
  transition: width 0.12s linear;
}

.status-card {
  padding: 44px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  border-radius: var(--radius-md, 12px);
}

.spinner {
  width: 26px;
  height: 26px;
  border: 3px solid var(--tag-bg);
  border-top-color: var(--accent-color);
  border-radius: 50%;
  animation: spin 0.75s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.status-text {
  margin: 0;
  color: var(--text-secondary);
}

.error-text {
  margin: 0;
  color: #cf222e;
  font-weight: 600;
}

.back-btn {
  text-decoration: none;
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--accent-color);
  background: var(--tag-bg);
  padding: 7px 14px;
  border-radius: var(--radius-sm);
}

.top-nav-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.back-link {
  text-decoration: none;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-secondary);
  padding: 5px 10px;
  border-radius: var(--radius-sm);
  transition: color 0.15s ease, background-color 0.15s ease;

  &:hover {
    color: var(--accent-color);
    background: var(--tag-bg);
  }
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.tool-btn {
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 0.8rem;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: var(--accent-color);
    color: var(--accent-color);
  }

  &.active {
    background: var(--tag-bg);
    border-color: color-mix(in srgb, var(--accent-color) 35%, var(--border-color));
    color: var(--accent-color);
  }
}

/* 双栏布局：紧凑左侧目录 + 宽幅右侧正文 */
.detail-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  align-items: start;

  &.has-toc {
    grid-template-columns: 184px minmax(0, 1fr);

    @media (max-width: 1100px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}

/* 左侧目录卡片 */
.toc-card {
  position: sticky;
  top: 20px;
  padding: 12px 10px;
  border-radius: var(--radius-md, 12px);
  max-height: calc(100vh - 44px);
  display: flex;
  flex-direction: column;

  @media (max-width: 1100px) {
    position: static;
    max-height: 220px;
  }
}

.toc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px 8px;
  margin-bottom: 6px;
  border-bottom: 1px solid var(--border-color);
}

.toc-heading {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-primary);
}

.toc-count {
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--accent-color);
  background: var(--tag-bg);
  padding: 1px 6px;
  border-radius: 99px;
}

.toc-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
  padding-right: 2px;
}

.toc-link {
  text-decoration: none;
  font-size: 0.76rem;
  color: var(--text-secondary);
  line-height: 1.4;
  padding: 5px 7px;
  border-radius: 6px;
  border-left: 2px solid transparent;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: all 0.14s ease;

  &.level-3 {
    padding-left: 14px;
    font-size: 0.72rem;
    color: var(--text-muted);
  }

  &:hover {
    color: var(--accent-color);
    background: var(--bg-page);
  }

  &.active {
    color: var(--accent-color);
    background: var(--tag-bg);
    border-left-color: var(--accent-color);
    font-weight: 600;
  }
}

/* 正文卡片：最大化利用右侧空间 */
.doc-card {
  padding: 28px 34px;
  border-radius: var(--radius-md, 12px);
  min-width: 0;

  @media (max-width: 768px) {
    padding: 20px 18px;
  }
}

.doc-header {
  padding-bottom: 18px;
  margin-bottom: 22px;
  border-bottom: 1px solid var(--border-color);
}

.doc-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 0.82rem;
  color: var(--text-muted);
  margin-bottom: 10px;
}

.meta-dot {
  opacity: 0.6;
}

.doc-cat {
  color: var(--accent-color);
  background: var(--tag-bg);
  padding: 2px 9px;
  border-radius: 99px;
  font-weight: 600;
}

.doc-path {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.74rem;
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  padding: 1px 7px;
  border-radius: 6px;
}

.doc-title {
  font-size: 1.66rem;
  font-weight: 800;
  line-height: 1.32;
  letter-spacing: -0.015em;
  margin: 0 0 10px;
}

.doc-summary {
  margin: 0 0 14px;
  color: var(--text-secondary);
  font-size: 0.96rem;
  line-height: 1.62;
}

.doc-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.doc-tag {
  font-size: 0.78rem;
  color: var(--text-secondary);
  background: var(--tag-bg);
  padding: 3px 9px;
  border-radius: var(--radius-sm);
}

/* Markdown 排版样式 */
.markdown-body :deep(.md-h1),
.markdown-body :deep(.md-h2),
.markdown-body :deep(.md-h3),
.markdown-body :deep(.md-h4) {
  margin: 24px 0 12px;
  font-weight: 700;
  line-height: 1.38;
  scroll-margin-top: 22px;
}

.markdown-body :deep(.md-h2) {
  font-size: 1.28rem;
  padding-left: 10px;
  padding-bottom: 6px;
  border-left: 3px solid var(--accent-color);
  border-bottom: 1px solid var(--border-color);
}

.markdown-body :deep(.md-h3) {
  font-size: 1.08rem;
  color: var(--text-primary);
}

.markdown-body :deep(.md-p) {
  margin: 0 0 15px;
  line-height: 1.78;
  color: var(--text-primary);
  font-size: 0.98rem;
}

.markdown-body :deep(.md-ul),
.markdown-body :deep(.md-ol) {
  margin: 0 0 16px;
  padding-left: 24px;
  line-height: 1.75;

  li {
    margin-bottom: 7px;
  }
}

.markdown-body :deep(.md-quote) {
  margin: 0 0 18px;
  padding: 12px 16px;
  border-left: 3px solid var(--accent-color);
  background: var(--bg-page);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  color: var(--text-secondary);

  p {
    margin: 0;
    line-height: 1.65;
  }
}

.markdown-body :deep(.md-inline-code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.86em;
  background: var(--tag-bg);
  color: var(--accent-color);
  padding: 2px 6px;
  border-radius: 5px;
}

.markdown-body :deep(.md-code-block) {
  margin: 0 0 18px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 1px solid #262d37;
  background: #161b22;
}

.markdown-body :deep(.md-code-toolbar) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 12px;
  background: #1f2630;
  border-bottom: 1px solid #2b3340;
}

.markdown-body :deep(.md-code-lang) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.74rem;
  color: #9ba3b0;
  text-transform: lowercase;
}

.markdown-body :deep(.md-copy-btn) {
  border: 1px solid #353f4f;
  background: #262f3d;
  color: #e6edf3;
  font-size: 0.74rem;
  padding: 2px 8px;
  border-radius: 5px;
  cursor: pointer;
  transition: all 0.14s ease;

  &:hover {
    border-color: #60a5fa;
    color: #fff;
  }

  &.copied {
    background: #1a7f37;
    border-color: #1a7f37;
    color: #fff;
  }
}

.markdown-body :deep(.md-pre) {
  margin: 0;
  padding: 14px 16px;
  color: #e6edf3;
  overflow-x: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.85rem;
  line-height: 1.62;
}

.markdown-body :deep(.md-hr) {
  border: none;
  border-top: 1px dashed var(--border-color);
  margin: 24px 0;
}

/* 上一篇 / 下一篇 */
.doc-pager {
  margin-top: 32px;
  padding-top: 18px;
  border-top: 1px solid var(--border-color);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 600px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.pager-item {
  text-decoration: none;
  padding: 13px 16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-page);
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: border-color 0.16s ease, transform 0.16s ease;

  &.next {
    text-align: right;
  }

  &:hover {
    border-color: var(--accent-color);
    transform: translateY(-1px);
  }
}

.pager-dir {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--accent-color);
}

.pager-title {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--text-primary);
}

/* 复制提示 */
.copy-toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--text-primary);
  color: #fff;
  font-size: 0.84rem;
  font-weight: 600;
  padding: 8px 16px;
  border-radius: 99px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.16);
  z-index: 200;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, 6px);
}
</style>