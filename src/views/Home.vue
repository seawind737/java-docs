<template>
  <div class="home-page">
    <!-- 顶部站点介绍纸张卡片 -->
    <section class="intro-card paper-card">
      <img :src="siteConfig.avatar" alt="avatar" class="avatar" />
      <div class="intro-info">
        <h1 class="site-title">{{ siteConfig.title }}</h1>
        <p class="site-subtitle">{{ siteConfig.subtitle }}</p>
        <div class="category-bar">
          <button
            v-for="cat in categories"
            :key="cat"
            :class="['cat-pill', { active: selectedCategory === cat }]"
            @click="selectedCategory = cat"
          >
            {{ cat }}
          </button>
        </div>
      </div>
    </section>

    <!-- 文章列表 -->
    <section class="article-list">
      <article
        v-for="article in filteredArticles"
        :key="article.id"
        class="article-card paper-card"
        @click="handleOpenArticle(article.id)"
      >
        <div class="article-meta">
          <span class="meta-category">{{ article.category }}</span>
          <span class="meta-sep">·</span>
          <time class="meta-date">{{ article.date }}</time>
          <span class="meta-sep">·</span>
          <span class="meta-read">{{ article.readTime }}</span>
        </div>

        <h2 class="article-title">{{ article.title }}</h2>
        <p class="article-summary">{{ article.summary }}</p>

        <div class="article-footer">
          <div class="tag-list">
            <span v-for="tag in article.tags" :key="tag" class="tag-item">
              # {{ tag }}
            </span>
          </div>
          <span class="read-more">阅读全文 →</span>
        </div>
      </article>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { articlesData, siteConfig } from '@/data/articles'

const selectedCategory = ref('全部')

const categories = computed(() => {
  const set = new Set(articlesData.map((item) => item.category))
  return ['全部', ...Array.from(set)]
})

const filteredArticles = computed(() => {
  if (selectedCategory.value === '全部') return articlesData
  return articlesData.filter((item) => item.category === selectedCategory.value)
})

const handleOpenArticle = (id: string) => {
  // 后续可接入路由跳转，例如 router.push(`/post/${id}`)
  console.log('打开文章:', id)
}
</script>

<style scoped lang="scss">
.intro-card {
  padding: 24px 28px;
  display: flex;
  align-items: center;
  gap: 22px;
  margin-bottom: 28px;

  @media (max-width: 600px) {
    flex-direction: column;
    text-align: center;
  }

  .avatar {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    border: 1px solid var(--border-color);
    background: var(--bg-page);
    flex-shrink: 0;
  }

  .site-title {
    font-size: 1.4rem;
    font-weight: 700;
    margin-bottom: 4px;
  }

  .site-subtitle {
    color: var(--text-secondary);
    font-size: 0.94rem;
    margin-bottom: 14px;
  }
}

.category-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  @media (max-width: 600px) {
    justify-content: center;
  }
}

.cat-pill {
  border: 1px solid var(--border-color);
  background: var(--bg-page);
  color: var(--text-secondary);
  font-size: 0.82rem;
  padding: 4px 12px;
  border-radius: 99px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: var(--accent-color);
    color: var(--accent-color);
  }

  &.active {
    background: var(--accent-color);
    border-color: var(--accent-color);
    color: #fff;
    font-weight: 500;
  }
}

.article-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.article-card {
  padding: 24px 28px;
  cursor: pointer;
  position: relative;

  &:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-hover);
    border-color: #d0d7de;

    .article-title {
      color: var(--accent-color);
    }

    .read-more {
      opacity: 1;
      transform: translateX(0);
    }
  }
}

.article-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  color: var(--text-muted);
  margin-bottom: 8px;

  .meta-category {
    color: var(--accent-color);
    font-weight: 600;
  }
}

.article-title {
  font-size: 1.22rem;
  font-weight: 700;
  line-height: 1.4;
  margin-bottom: 10px;
  transition: color 0.2s ease;
}

.article-summary {
  font-size: 0.94rem;
  color: var(--text-secondary);
  margin-bottom: 16px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.article-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px dashed var(--border-color);
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-item {
  font-size: 0.78rem;
  color: var(--text-secondary);
  background: var(--tag-bg);
  padding: 2px 8px;
  border-radius: var(--radius-sm);
}

.read-more {
  font-size: 0.85rem;
  color: var(--accent-color);
  font-weight: 500;
  opacity: 0.75;
  transform: translateX(-4px);
  transition: all 0.2s ease;
}
</style>