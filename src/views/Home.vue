<template>
  <div class="home-page">
    <!-- 顶部站点介绍纸张卡片 -->
    <section class="intro-card paper-card">
      <div class="intro-main">
        <!-- 头像容器：支持图片加载失败自动降级为内置 SVG 头像 -->
        <div class="avatar-wrap" :title="siteConfig.title">
          <img
            v-if="showCustomAvatar"
            :src="siteConfig.avatar"
            :alt="siteConfig.title"
            class="avatar"
            @error="avatarLoadFailed = true"
          />
          <div v-else class="avatar avatar-fallback" aria-hidden="true">
            <svg viewBox="0 0 64 64" class="avatar-svg" fill="none">
              <defs>
                <linearGradient id="avatarGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="currentColor" stop-opacity="0.92" />
                  <stop offset="100%" stop-color="currentColor" stop-opacity="0.58" />
                </linearGradient>
              </defs>
              <rect x="4" y="4" width="56" height="56" rx="28" fill="url(#avatarGrad)" />
              <circle cx="32" cy="25" r="10" fill="#ffffff" fill-opacity="0.95" />
              <path
                d="M15 50.5C18.5 42.5 24.8 39 32 39C39.2 39 45.5 42.5 49 50.5"
                stroke="#ffffff"
                stroke-width="4.5"
                stroke-linecap="round"
                stroke-opacity="0.95"
              />
            </svg>
          </div>
          <span class="avatar-dot" aria-hidden="true"></span>
        </div>

        <div class="intro-info">
          <div class="intro-top-row">
            <div>
              <h1 class="site-title">{{ siteConfig.title }}</h1>
              <p class="site-subtitle">{{ siteConfig.subtitle }}</p>
            </div>
            <div class="intro-stats">
              <span class="stat-pill">共 {{ articlesIndex.length }} 篇</span>
              <span class="stat-pill accent">当前 {{ filteredArticles.length }} 篇</span>
            </div>
          </div>

          <!-- 搜索框 -->
          <div class="search-row">
            <span class="search-ico" aria-hidden="true">⌕</span>
            <input
              v-model.trim="keyword"
              type="search"
              class="search-input"
              placeholder="搜索文章标题、摘要、标签或分类..."
              aria-label="搜索文章"
              @keydown.esc="keyword = ''"
            />
            <button
              v-if="keyword || selectedTag || selectedCategory !== '全部'"
              type="button"
              class="reset-filter-btn"
              @click="resetFilters"
            >
              重置筛选
            </button>
          </div>

          <!-- 分类筛选胶囊 -->
          <div class="category-bar">
            <button
              v-for="cat in categories"
              :key="cat.key"
              type="button"
              :class="['cat-pill', { active: selectedCategory === cat.key }]"
              @click="selectedCategory = cat.key"
            >
              <span>{{ cat.label }}</span>
              <span class="cat-num">{{ cat.count }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 已选标签提示 -->
      <div v-if="selectedTag" class="active-tag-banner">
        <span>当前筛选标签：<strong># {{ selectedTag }}</strong></span>
        <button type="button" class="clear-tag-btn" @click="selectedTag = ''">清除标签</button>
      </div>
    </section>

    <!-- 列表工具栏 -->
    <div class="list-toolbar">
      <div class="toolbar-hint">
        点击任意文章卡片进入详情页，自动加载对应 Markdown 文档
      </div>
      <div class="layout-switch" role="group" aria-label="文章排列方式">
        <button
          type="button"
          :class="['layout-btn', { active: listLayout === 'list' }]"
          @click="listLayout = 'list'"
        >
          单列长文
        </button>
        <button
          type="button"
          :class="['layout-btn', { active: listLayout === 'grid' }]"
          @click="listLayout = 'grid'"
        >
          双列卡片
        </button>
      </div>
    </div>

    <!-- 文章列表 -->
    <Transition name="fade-list" mode="out-in">
      <section
        v-if="filteredArticles.length"
        :key="`${listLayout}-${selectedCategory}-${selectedTag}-${keyword}`"
        :class="['article-list', { 'is-grid': listLayout === 'grid' }]"
      >
        <article
          v-for="article in filteredArticles"
          :key="article.id"
          class="article-card paper-card"
          tabindex="0"
          role="link"
          @click="handleOpenArticle(article)"
          @keydown.enter.prevent="handleOpenArticle(article)"
        >
          <div class="article-meta">
            <span class="meta-category">{{ article.categoryLabel || article.category }}</span>
            <span class="meta-sep">·</span>
            <time class="meta-date">{{ article.date }}</time>
            <span class="meta-sep">·</span>
            <span class="meta-read">{{ article.readTime }}</span>
          </div>

          <h2 class="article-title">{{ article.title }}</h2>
          <p class="article-summary">{{ article.summary }}</p>

          <div class="article-footer">
            <div class="tag-list" @click.stop>
              <button
                v-for="tag in article.tags"
                :key="tag"
                type="button"
                :class="['tag-item', { active: selectedTag === tag }]"
                @click="toggleTag(tag)"
              >
                # {{ tag }}
              </button>
            </div>
            <span class="read-more">阅读全文 →</span>
          </div>
        </article>
      </section>

      <!-- 空状态 -->
      <section v-else key="empty" class="empty-box paper-card">
        <p class="empty-desc">没有找到符合条件的文章，试试调整关键词或重置筛选。</p>
        <button type="button" class="reset-filter-btn solid" @click="resetFilters">
          恢复全部文章
        </button>
      </section>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  articlesIndex,
  siteConfig,
  type ArticleIndexItem
} from '@/data/articleService'

const router = useRouter()

const selectedCategory = ref<string>('全部')
const selectedTag = ref<string>('')
const keyword = ref<string>('')
const listLayout = ref<'list' | 'grid'>('list')
const avatarLoadFailed = ref<boolean>(false)

watch(
  () => siteConfig.avatar,
  () => {
    avatarLoadFailed.value = false
  }
)

const showCustomAvatar = computed(() => {
  const src = (siteConfig.avatar || '').trim()
  return Boolean(src) && !avatarLoadFailed.value
})

const categories = computed(() => {
  const map = new Map<string, { key: string; label: string; count: number }>()
  for (const item of articlesIndex) {
    const key = item.category
    const label = item.categoryLabel || item.category
    const prev = map.get(key)
    if (prev) {
      prev.count += 1
    } else {
      map.set(key, { key, label, count: 1 })
    }
  }
  return [
    { key: '全部', label: '全部', count: articlesIndex.length },
    ...Array.from(map.values())
  ]
})

const filteredArticles = computed(() => {
  const kw = keyword.value.toLowerCase()

  return articlesIndex.filter((item) => {
    const matchCat =
      selectedCategory.value === '全部' || item.category === selectedCategory.value
    if (!matchCat) return false

    const matchTag = !selectedTag.value || item.tags.includes(selectedTag.value)
    if (!matchTag) return false

    if (!kw) return true
    const text = [
      item.title,
      item.summary,
      item.category,
      item.categoryLabel,
      item.slug,
      ...(item.tags || [])
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return text.includes(kw)
  })
})

function toggleTag(tag: string) {
  selectedTag.value = selectedTag.value === tag ? '' : tag
}

function resetFilters() {
  selectedCategory.value = '全部'
  selectedTag.value = ''
  keyword.value = ''
}

function handleOpenArticle(article: ArticleIndexItem) {
  router.push(`/article/${article.category}/${article.slug}`)
}
</script>

<style scoped lang="scss">
.home-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.intro-card {
  padding: 24px 28px;
  border-radius: var(--radius-md, 12px);
}

.intro-main {
  display: flex;
  align-items: flex-start;
  gap: 20px;

  @media (max-width: 640px) {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
}

/* 头像与降级美化 */
.avatar-wrap {
  position: relative;
  width: 76px;
  height: 76px;
  flex-shrink: 0;
  border-radius: 50%;
  padding: 3px;
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent-color) 65%, transparent),
    color-mix(in srgb, var(--accent-color) 18%, transparent)
  );
  box-shadow: 0 6px 16px color-mix(in srgb, var(--accent-color) 14%, transparent);
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px) scale(1.02);
    box-shadow: 0 10px 20px color-mix(in srgb, var(--accent-color) 20%, transparent);
  }
}

.avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  background: var(--bg-card);
}

.avatar-fallback {
  display: grid;
  place-items: center;
  color: var(--accent-color);
  background: var(--bg-card);
}

.avatar-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.avatar-dot {
  position: absolute;
  right: 2px;
  bottom: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #16a34a;
  border: 2.5px solid var(--bg-card);
}

.intro-info {
  flex: 1;
  min-width: 0;
  width: 100%;
}

.intro-top-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.site-title {
  font-size: 1.45rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  margin: 0 0 4px;
}

.site-subtitle {
  color: var(--text-secondary);
  font-size: 0.92rem;
  margin: 0;
}

.intro-stats {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.stat-pill {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-secondary);
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  padding: 4px 10px;
  border-radius: 99px;

  &.accent {
    color: var(--accent-color);
    background: var(--tag-bg);
    border-color: color-mix(in srgb, var(--accent-color) 25%, transparent);
  }
}

.search-row {
  position: relative;
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.search-ico {
  position: absolute;
  left: 12px;
  color: var(--text-muted);
  font-size: 0.98rem;
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 38px;
  padding: 0 92px 0 34px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 0.88rem;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;

  &::placeholder {
    color: var(--text-muted);
  }

  &:focus {
    outline: none;
    border-color: var(--accent-color);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-color) 14%, transparent);
  }
}

.reset-filter-btn {
  position: absolute;
  right: 6px;
  border: none;
  background: var(--tag-bg);
  color: var(--accent-color);
  font-size: 0.76rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  cursor: pointer;

  &.solid {
    position: static;
    padding: 7px 16px;
    border: 1px solid var(--border-color);
  }

  &:hover {
    opacity: 0.88;
  }
}

.category-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  @media (max-width: 640px) {
    justify-content: center;
  }
}

.cat-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--border-color);
  background: var(--bg-page);
  color: var(--text-secondary);
  font-size: 0.82rem;
  padding: 4px 12px;
  border-radius: 99px;
  cursor: pointer;
  transition: all 0.18s ease;

  .cat-num {
    font-size: 0.72rem;
    padding: 1px 6px;
    border-radius: 99px;
    background: color-mix(in srgb, var(--text-secondary) 12%, transparent);
  }

  &:hover {
    border-color: var(--accent-color);
    color: var(--accent-color);
  }

  &.active {
    background: var(--accent-color);
    border-color: var(--accent-color);
    color: #fff;
    font-weight: 600;

    .cat-num {
      background: rgba(255, 255, 255, 0.24);
      color: #fff;
    }
  }
}

.active-tag-banner {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--border-color);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.84rem;
  color: var(--text-secondary);

  strong {
    color: var(--accent-color);
  }
}

.clear-tag-btn {
  border: none;
  background: transparent;
  color: var(--accent-color);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

.list-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.toolbar-hint {
  font-size: 0.82rem;
  color: var(--text-muted);
}

.layout-switch {
  display: inline-flex;
  padding: 3px;
  gap: 2px;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
}

.layout-btn {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.78rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: calc(var(--radius-sm) - 2px);
  cursor: pointer;
  transition: all 0.15s ease;

  &.active {
    background: var(--tag-bg);
    color: var(--accent-color);
  }
}

.article-list {
  display: flex;
  flex-direction: column;
  gap: 16px;

  &.is-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: stretch;

    @media (max-width: 780px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}

.article-card {
  padding: 22px 26px;
  border-radius: var(--radius-md, 12px);
  cursor: pointer;
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.2s ease;

  &:hover,
  &:focus-visible {
    outline: none;
    transform: translateY(-2px);
    box-shadow: var(--shadow-hover);
    border-color: color-mix(in srgb, var(--accent-color) 40%, var(--border-color));

    .article-title {
      color: var(--accent-color);
    }

    .read-more {
      opacity: 1;
      transform: translateX(2px);
    }
  }
}

.article-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 0.82rem;
  color: var(--text-muted);
  margin-bottom: 8px;

  .meta-category {
    color: var(--accent-color);
    background: var(--tag-bg);
    padding: 1px 8px;
    border-radius: 99px;
    font-weight: 600;
  }
}

.article-title {
  font-size: 1.2rem;
  font-weight: 700;
  line-height: 1.42;
  margin: 0 0 8px;
  transition: color 0.18s ease;
}

.article-summary {
  font-size: 0.92rem;
  line-height: 1.56;
  color: var(--text-secondary);
  margin: 0 0 16px;
  flex: 1;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.article-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 12px;
  border-top: 1px dashed var(--border-color);
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-item {
  border: 1px solid transparent;
  font-size: 0.78rem;
  color: var(--text-secondary);
  background: var(--tag-bg);
  padding: 2px 9px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover,
  &.active {
    color: var(--accent-color);
    border-color: color-mix(in srgb, var(--accent-color) 35%, transparent);
  }
}

.read-more {
  font-size: 0.85rem;
  color: var(--accent-color);
  font-weight: 600;
  opacity: 0.82;
  transition: all 0.18s ease;
}

.empty-box {
  padding: 40px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  border-radius: var(--radius-md, 12px);
}

.empty-desc {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.92rem;
}

.fade-list-enter-active,
.fade-list-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.fade-list-enter-from,
.fade-list-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>