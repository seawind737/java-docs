<template>
  <div class="quiz-home-page">
    <!-- 顶部检索与筛选面板 -->
    <section class="intro-card paper-card">
      <div class="intro-top">
        <div class="intro-heading">
          <div class="title-row">
            <h1 class="page-title">题库中心</h1>
            <span class="badge-pill">多视图 · 分类主题</span>
          </div>
          <p class="page-desc">
            选择分类或输入关键词快速定位题库，切换展示形态并进入组卷设置开始练习。
          </p>
        </div>

        <div class="intro-actions">
          <div class="result-count" aria-live="polite">
            共 <strong>{{ filteredMenu.length }}</strong> / {{ quizMenuList.length }} 个题库
          </div>

          <!-- 展现形式切换器 -->
          <div class="view-switcher" role="group" aria-label="切换题库展现形式">
            <button
              v-for="mode in viewModes"
              :key="mode.key"
              type="button"
              :class="['view-btn', { active: viewMode === mode.key }]"
              :title="mode.desc"
              @click="viewMode = mode.key"
            >
              <span class="view-icon" aria-hidden="true">{{ mode.icon }}</span>
              <span>{{ mode.label }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 搜索框 -->
      <div class="search-bar">
        <span class="search-prefix" aria-hidden="true">⌕</span>
        <input
          v-model.trim="searchQuery"
          type="search"
          class="search-input"
          placeholder="搜索题库名称、简介、分类或路径..."
          aria-label="搜索题库"
          @keydown.esc="searchQuery = ''"
        />
        <div class="search-right">
          <span v-if="hasActiveFilter" class="filter-hint" @click="resetFilters">
            重置
          </span>
          <button
            v-if="searchQuery"
            type="button"
            class="clear-btn"
            @click="searchQuery = ''"
          >
            清空
          </button>
        </div>
      </div>

      <!-- 分类筛选胶囊 -->
      <div class="category-bar" role="tablist" aria-label="题库分类筛选">
        <button
          v-for="cat in categories"
          :key="cat.key"
          type="button"
          role="tab"
          :aria-selected="selectedCategory === cat.key"
          :style="getCategoryStyle(cat.key)"
          :class="['cat-pill', { active: selectedCategory === cat.key }]"
          @click="selectedCategory = cat.key"
        >
          <span class="cat-icon" aria-hidden="true">{{ getCategoryTheme(cat.key).icon }}</span>
          <span>{{ cat.label }}</span>
          <span class="cat-count">{{ getCategoryCount(cat.key) }}</span>
        </button>
      </div>
    </section>

    <!-- 视图切换过渡容器 -->
    <Transition name="view-fade" mode="out-in">
      <!-- 有匹配结果时根据视图模式渲染 -->
      <div v-if="filteredMenu.length" :key="`${viewMode}-${selectedCategory}-${searchQuery}`">
        <!-- 1. 标准卡片视图（默认一行三列） -->
        <section v-if="viewMode === 'card'" class="bank-grid-3">
          <router-link
            v-for="item in filteredMenu"
            :key="item.id"
            :to="`/quiz/${item.category}/${item.slug}`"
            :style="getCategoryStyle(item.category)"
            class="bank-card paper-card"
          >
            <div class="bank-meta">
              <span class="cat-badge">
                <span aria-hidden="true">{{ getCategoryTheme(item.category).icon }}</span>
                <span>{{ item.categoryLabel }}</span>
              </span>
              <span class="bank-file" :title="item.path">{{ item.slug }}</span>
            </div>
            <h2 class="bank-title">{{ item.title }}</h2>
            <p class="bank-desc">{{ item.description }}</p>
            <div class="bank-footer">
              <span class="path-preview" :title="item.path">{{ item.path }}</span>
              <span class="go-link">开始组卷 →</span>
            </div>
          </router-link>
        </section>

        <!-- 2. 紧凑清单视图（一行三列高密度条目） -->
        <section v-else-if="viewMode === 'compact'" class="compact-grid-3">
          <router-link
            v-for="(item, idx) in filteredMenu"
            :key="item.id"
            :to="`/quiz/${item.category}/${item.slug}`"
            :style="getCategoryStyle(item.category)"
            class="compact-item paper-card"
          >
            <div class="compact-left">
              <span class="compact-index">{{ String(idx + 1).padStart(2, '0') }}</span>
              <div class="compact-main">
                <div class="compact-top">
                  <h2 class="compact-title">{{ item.title }}</h2>
                  <span class="cat-badge compact-badge">
                    <span aria-hidden="true">{{ getCategoryTheme(item.category).icon }}</span>
                    <span>{{ item.categoryLabel }}</span>
                  </span>
                </div>
                <p class="compact-desc">{{ item.description }}</p>
                <span class="compact-slug" :title="item.path">{{ item.slug }}</span>
              </div>
            </div>
            <span class="compact-arrow" aria-hidden="true">→</span>
          </router-link>
        </section>

        <!-- 3. 明细表格视图 -->
        <section v-else-if="viewMode === 'table'" class="table-card paper-card">
          <div class="table-wrapper">
            <table class="bank-table">
              <thead>
                <tr>
                  <th class="col-index">#</th>
                  <th class="col-title">题库名称</th>
                  <th class="col-cat">分类</th>
                  <th class="col-desc">简介</th>
                  <th class="col-slug">标识 / 路径</th>
                  <th class="col-action">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(item, idx) in filteredMenu"
                  :key="item.id"
                  :style="getCategoryStyle(item.category)"
                  class="table-row"
                >
                  <td class="col-index muted-cell">{{ idx + 1 }}</td>
                  <td class="col-title">
                    <router-link
                      :to="`/quiz/${item.category}/${item.slug}`"
                      class="row-title-link"
                    >
                      {{ item.title }}
                    </router-link>
                  </td>
                  <td class="col-cat">
                    <span class="cat-badge">
                      <span aria-hidden="true">{{ getCategoryTheme(item.category).icon }}</span>
                      <span>{{ item.categoryLabel }}</span>
                    </span>
                  </td>
                  <td class="col-desc">
                    <span class="table-desc">{{ item.description }}</span>
                  </td>
                  <td class="col-slug">
                    <code class="code-tag" :title="item.path">{{ item.slug }}</code>
                  </td>
                  <td class="col-action">
                    <router-link
                      :to="`/quiz/${item.category}/${item.slug}`"
                      class="table-go-btn"
                    >
                      组卷 →
                    </router-link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- 4. 分组目录视图（按分类分组，组内一行三列） -->
        <section v-else-if="viewMode === 'grouped'" class="grouped-sections">
          <div
            v-for="group in groupedMenu"
            :key="group.key"
            :style="getCategoryStyle(group.key)"
            class="group-block paper-card"
          >
            <div class="group-header">
              <div class="group-title-wrap">
                <span class="group-icon" aria-hidden="true">
                  {{ getCategoryTheme(group.key).icon }}
                </span>
                <h2 class="group-title">{{ group.label }}</h2>
                <span class="group-count">{{ group.items.length }} 个题库</span>
              </div>
              <span class="group-key">{{ group.key }}</span>
            </div>

            <div class="bank-grid-3">
              <router-link
                v-for="item in group.items"
                :key="item.id"
                :to="`/quiz/${item.category}/${item.slug}`"
                :style="getCategoryStyle(item.category)"
                class="bank-card sub-card"
              >
                <div class="bank-meta">
                  <span class="cat-badge">
                    <span aria-hidden="true">{{ getCategoryTheme(item.category).icon }}</span>
                    <span>{{ item.categoryLabel }}</span>
                  </span>
                  <span class="bank-file" :title="item.path">{{ item.slug }}</span>
                </div>
                <h3 class="bank-title">{{ item.title }}</h3>
                <p class="bank-desc">{{ item.description }}</p>
                <div class="bank-footer">
                  <span class="path-preview" :title="item.path">{{ item.path }}</span>
                  <span class="go-link">开始组卷 →</span>
                </div>
              </router-link>
            </div>
          </div>
        </section>
      </div>

      <!-- 无匹配空状态 -->
      <section v-else key="empty-state" class="empty-card paper-card">
        <div class="empty-icon" aria-hidden="true">∅</div>
        <p class="empty-text">没有找到匹配的题库，试试调整关键词或切换分类。</p>
        <button type="button" class="reset-btn" @click="resetFilters">
          重置筛选条件
        </button>
      </section>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { quizMenuList, getQuizCategories } from '@/data/quizService'

type ViewMode = 'card' | 'compact' | 'table' | 'grouped'

interface ViewModeOption {
  key: ViewMode
  label: string
  icon: string
  desc: string
}

interface CategoryTheme {
  icon: string
  accent: string
  bg: string
  border: string
}

const VIEW_STORAGE_KEY = 'quiz_home_view_mode_v1'

const DEFAULT_CATEGORY_THEME: CategoryTheme = {
  icon: '📚',
  accent: '#2563eb',
  bg: 'rgba(37, 99, 235, 0.10)',
  border: 'rgba(37, 99, 235, 0.26)'
}

/**
 * 特定分类自定义图标与主题色配置
 * 可按项目实际 category key 增删修改
 */
const CATEGORY_THEME_MAP: Record<string, CategoryTheme> = {
  all: {
    icon: '✦',
    accent: '#2563eb',
    bg: 'rgba(37, 99, 235, 0.10)',
    border: 'rgba(37, 99, 235, 0.28)'
  },
  spring: {
    icon: '🍃',
    accent: '#16a34a',
    bg: 'rgba(22, 163, 74, 0.11)',
    border: 'rgba(22, 163, 74, 0.28)'
  },
  java: {
    icon: '☕',
    accent: '#d97706',
    bg: 'rgba(217, 119, 6, 0.11)',
    border: 'rgba(217, 119, 6, 0.28)'
  },
  vue: {
    icon: '💚',
    accent: '#059669',
    bg: 'rgba(5, 150, 105, 0.11)',
    border: 'rgba(5, 150, 105, 0.28)'
  },
  security: {
    icon: '🛡️',
    accent: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.10)',
    border: 'rgba(220, 38, 38, 0.26)'
  },
  database: {
    icon: '🗄️',
    accent: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.11)',
    border: 'rgba(2, 132, 199, 0.28)'
  },
  network: {
    icon: '🌐',
    accent: '#7c3aed',
    bg: 'rgba(124, 58, 237, 0.11)',
    border: 'rgba(124, 58, 237, 0.28)'
  },
  algorithm: {
    icon: '🧩',
    accent: '#db2777',
    bg: 'rgba(219, 39, 119, 0.11)',
    border: 'rgba(219, 39, 119, 0.28)'
  }
}

function getCategoryTheme(catKey?: string): CategoryTheme {
  if (!catKey) return DEFAULT_CATEGORY_THEME
  return CATEGORY_THEME_MAP[catKey.toLowerCase()] || DEFAULT_CATEGORY_THEME
}

function getCategoryStyle(catKey?: string): Record<string, string> {
  const theme = getCategoryTheme(catKey)
  return {
    '--cat-accent': theme.accent,
    '--cat-bg': theme.bg,
    '--cat-border': theme.border
  }
}

const viewModes: ViewModeOption[] = [
  { key: 'card', label: '卡片', icon: '田', desc: '三列卡片视图，展示完整简介与路径信息' },
  { key: 'compact', label: '紧凑', icon: '☰', desc: '三列紧凑清单，高密度快速浏览' },
  { key: 'table', label: '列表', icon: '▤', desc: '明细表格视图，便于横向对比与快速跳转' },
  { key: 'grouped', label: '分组', icon: '◫', desc: '按分类分组展示，组内三列排版' }
]

const categories = getQuizCategories()
const selectedCategory = ref<string>('all')
const searchQuery = ref<string>('')

const initialMode = (() => {
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY) as ViewMode | null
    if (saved && viewModes.some((m) => m.key === saved)) {
      return saved
    }
  } catch {
    // 忽略存储不可用异常
  }
  return 'card' as ViewMode
})()

const viewMode = ref<ViewMode>(initialMode)

watch(viewMode, (val) => {
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, val)
  } catch {
    // 忽略存储不可用异常
  }
})

const hasActiveFilter = computed(
  () => selectedCategory.value !== 'all' || Boolean(searchQuery.value)
)

const searchFilteredMenu = computed(() => {
  const kw = searchQuery.value.toLowerCase()
  if (!kw) return quizMenuList

  return quizMenuList.filter((item) => {
    const haystack = [
      item.title,
      item.description,
      item.categoryLabel,
      item.category,
      item.slug,
      item.path
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return haystack.includes(kw)
  })
})

const filteredMenu = computed(() => {
  if (selectedCategory.value === 'all') {
    return searchFilteredMenu.value
  }
  return searchFilteredMenu.value.filter(
    (item) => item.category === selectedCategory.value
  )
})

const groupedMenu = computed(() => {
  const source = filteredMenu.value
  const catOrder = categories.filter((c) => c.key !== 'all')

  const buckets = catOrder
    .map((cat) => ({
      key: cat.key,
      label: cat.label,
      items: source.filter((item) => item.category === cat.key)
    }))
    .filter((group) => group.items.length > 0)

  const knownKeys = new Set(catOrder.map((c) => c.key))
  const extraMap = new Map<string, { key: string; label: string; items: typeof source }>()
  for (const item of source) {
    if (!knownKeys.has(item.category)) {
      if (!extraMap.has(item.category)) {
        extraMap.set(item.category, {
          key: item.category,
          label: item.categoryLabel || item.category,
          items: []
        })
      }
      extraMap.get(item.category)!.items.push(item)
    }
  }

  return [...buckets, ...Array.from(extraMap.values())]
})

function getCategoryCount(catKey: string): number {
  if (catKey === 'all') return searchFilteredMenu.value.length
  return searchFilteredMenu.value.filter((item) => item.category === catKey).length
}

function resetFilters() {
  selectedCategory.value = 'all'
  searchQuery.value = ''
}
</script>

<style scoped lang="scss">
.quiz-home-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* 视图切换过渡动画 */
.view-fade-enter-active,
.view-fade-leave-active {
  transition: opacity 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.view-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.view-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* 顶部面板 */
.intro-card {
  padding: 22px 24px;
  border-radius: var(--radius-md, 12px);
}

.intro-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.intro-heading {
  min-width: 240px;
  flex: 1;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}

.page-title {
  font-size: 1.45rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--text-primary);
  margin: 0;
}

.badge-pill {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--accent-color);
  background: var(--tag-bg);
  border: 1px solid color-mix(in srgb, var(--accent-color) 22%, transparent);
  padding: 2px 8px;
  border-radius: 99px;
}

.page-desc {
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.5;
  margin: 0;
}

.intro-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.result-count {
  font-size: 0.84rem;
  color: var(--text-secondary);
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  white-space: nowrap;

  strong {
    color: var(--accent-color);
    font-weight: 700;
  }
}

/* 视图切换分段控件 */
.view-switcher {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  gap: 2px;
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
}

.view-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.8rem;
  font-weight: 500;
  padding: 5px 10px;
  border-radius: calc(var(--radius-sm) - 2px);
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;

  &:hover {
    color: var(--text-primary);
    background: color-mix(in srgb, var(--bg-card) 70%, transparent);
  }

  &.active {
    background: var(--bg-card);
    color: var(--accent-color);
    font-weight: 600;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  }
}

.view-icon {
  font-size: 0.82rem;
  line-height: 1;
}

/* 搜索框 */
.search-bar {
  position: relative;
  display: flex;
  align-items: center;
  margin-bottom: 14px;
}

.search-prefix {
  position: absolute;
  left: 13px;
  color: var(--text-muted);
  font-size: 1rem;
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 40px;
  padding: 0 112px 0 36px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 0.9rem;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;

  &::placeholder {
    color: var(--text-muted);
  }

  &:focus {
    outline: none;
    border-color: var(--accent-color);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-color) 14%, transparent);
  }
}

.search-right {
  position: absolute;
  right: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.filter-hint {
  font-size: 0.76rem;
  color: var(--text-muted);
  padding: 3px 7px;
  border-radius: var(--radius-sm);
  cursor: pointer;

  &:hover {
    color: var(--text-primary);
    background: var(--bg-page);
  }
}

.clear-btn {
  border: none;
  background: var(--tag-bg);
  color: var(--accent-color);
  font-size: 0.78rem;
  font-weight: 600;
  padding: 4px 9px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: opacity 0.16s ease;

  &:hover {
    opacity: 0.88;
  }
}

/* 分类筛选胶囊 */
.category-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cat-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--border-color);
  background: var(--bg-page);
  color: var(--text-secondary);
  font-size: 0.82rem;
  padding: 5px 12px;
  border-radius: 99px;
  cursor: pointer;
  transition: all 0.16s ease;

  .cat-icon {
    font-size: 0.86rem;
    line-height: 1;
  }

  .cat-count {
    font-size: 0.72rem;
    padding: 1px 6px;
    border-radius: 99px;
    background: color-mix(in srgb, var(--text-secondary) 12%, transparent);
    color: var(--text-secondary);
  }

  &:hover {
    border-color: var(--cat-accent, var(--accent-color));
    color: var(--cat-accent, var(--accent-color));
    background: var(--cat-bg, var(--tag-bg));

    .cat-count {
      background: color-mix(in srgb, var(--cat-accent, var(--accent-color)) 16%, transparent);
      color: var(--cat-accent, var(--accent-color));
    }
  }

  &.active {
    background: var(--cat-accent, var(--accent-color));
    border-color: var(--cat-accent, var(--accent-color));
    color: #fff;
    font-weight: 600;
    box-shadow: 0 2px 8px color-mix(in srgb, var(--cat-accent, var(--accent-color)) 28%, transparent);

    .cat-count {
      background: rgba(255, 255, 255, 0.24);
      color: #fff;
    }
  }
}

/* 分类主题徽章 */
.cat-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--cat-accent, var(--accent-color));
  background: var(--cat-bg, var(--tag-bg));
  border: 1px solid var(--cat-border, transparent);
  padding: 2px 8px;
  border-radius: 99px;
  font-size: 0.74rem;
  font-weight: 600;
  flex-shrink: 0;
  white-space: nowrap;
}

.compact-badge {
  padding: 1px 7px;
  font-size: 0.7rem;
}

/* 1. 卡片视图：严格一行三列 */
.bank-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  align-items: stretch;
}

.bank-card {
  position: relative;
  height: 100%;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  text-decoration: none;
  color: inherit;
  border: 1px solid var(--border-color);
  border-top: 3px solid var(--cat-accent, var(--accent-color));
  border-radius: var(--radius-md, 12px);
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.2s ease;

  &:hover {
    transform: translateY(-3px);
    box-shadow: var(--shadow-hover);
    border-color: var(--cat-border, color-mix(in srgb, var(--accent-color) 42%, var(--border-color)));
    border-top-color: var(--cat-accent, var(--accent-color));

    .bank-title {
      color: var(--cat-accent, var(--accent-color));
    }

    .go-link {
      transform: translateX(3px);
    }
  }
}

.sub-card {
  background: var(--bg-page);
}

.bank-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.bank-file {
  color: var(--text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.74rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bank-title {
  font-size: 1.06rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0 0 8px;
  line-height: 1.38;
  transition: color 0.16s ease;
}

.bank-desc {
  color: var(--text-secondary);
  font-size: 0.86rem;
  line-height: 1.52;
  flex: 1;
  margin: 0 0 14px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.bank-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding-top: 11px;
  border-top: 1px dashed var(--border-color);
  font-size: 0.82rem;
}

.path-preview {
  color: var(--text-muted);
  font-size: 0.74rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.go-link {
  color: var(--cat-accent, var(--accent-color));
  font-weight: 600;
  flex-shrink: 0;
  transition: transform 0.16s ease;
}

/* 2. 紧凑视图：严格一行三列 */
.compact-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.compact-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 15px;
  text-decoration: none;
  color: inherit;
  border: 1px solid var(--border-color);
  border-left: 3px solid var(--cat-accent, var(--accent-color));
  border-radius: var(--radius-sm);
  min-width: 0;
  transition: border-color 0.16s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.18s ease;

  &:hover {
    border-color: var(--cat-border, var(--accent-color));
    border-left-color: var(--cat-accent, var(--accent-color));
    transform: translateY(-2px);
    box-shadow: var(--shadow-hover);

    .compact-title,
    .compact-arrow {
      color: var(--cat-accent, var(--accent-color));
    }

    .compact-arrow {
      transform: translateX(3px);
    }
  }
}

.compact-left {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.compact-index {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--cat-accent, var(--text-muted));
  background: var(--cat-bg, var(--bg-page));
  border: 1px solid var(--cat-border, var(--border-color));
  border-radius: 6px;
  padding: 2px 6px;
  margin-top: 2px;
  flex-shrink: 0;
}

.compact-main {
  min-width: 0;
  flex: 1;
}

.compact-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.compact-title {
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.16s ease;
}

.compact-desc {
  font-size: 0.8rem;
  color: var(--text-secondary);
  margin: 0 0 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.compact-slug {
  display: block;
  font-size: 0.72rem;
  color: var(--text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.compact-arrow {
  color: var(--text-muted);
  font-weight: 700;
  flex-shrink: 0;
  transition: color 0.16s ease, transform 0.16s ease;
}

/* 3. 列表视图 */
.table-card {
  padding: 6px;
  border-radius: var(--radius-md, 12px);
  overflow: hidden;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

.bank-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.86rem;

  th {
    padding: 11px 14px;
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--text-secondary);
    background: var(--bg-page);
    border-bottom: 1px solid var(--border-color);
    white-space: nowrap;
  }

  td {
    padding: 12px 14px;
    border-bottom: 1px solid color-mix(in srgb, var(--border-color) 65%, transparent);
    vertical-align: middle;
  }

  tbody tr:last-child td {
    border-bottom: none;
  }
}

.table-row {
  transition: background-color 0.15s ease;

  &:hover {
    background: var(--cat-bg, color-mix(in srgb, var(--accent-color) 4%, var(--bg-page)));

    .row-title-link {
      color: var(--cat-accent, var(--accent-color));
    }
  }
}

.col-index {
  width: 48px;
}

.muted-cell {
  color: var(--text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.78rem;
}

.row-title-link {
  font-weight: 700;
  color: var(--text-primary);
  text-decoration: none;
  transition: color 0.15s ease;
}

.table-desc {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--text-secondary);
  max-width: 340px;
}

.code-tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.76rem;
  color: var(--text-secondary);
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  padding: 2px 7px;
  border-radius: 6px;
}

.table-go-btn {
  display: inline-block;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--cat-accent, var(--accent-color));
  background: var(--cat-bg, var(--tag-bg));
  border: 1px solid var(--cat-border, transparent);
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  text-decoration: none;
  white-space: nowrap;
  transition: opacity 0.15s ease, transform 0.15s ease;

  &:hover {
    opacity: 0.9;
    transform: translateX(2px);
  }
}

/* 4. 分组视图（组内严格一行三列） */
.grouped-sections {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.group-block {
  padding: 18px 20px;
  border-radius: var(--radius-md, 12px);
  border-left: 4px solid var(--cat-accent, var(--accent-color));
}

.group-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border-color);
}

.group-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.group-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: var(--cat-bg, var(--tag-bg));
  border: 1px solid var(--cat-border, transparent);
  font-size: 0.95rem;
}

.group-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}

.group-count {
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--cat-accent, var(--accent-color));
  background: var(--cat-bg, var(--tag-bg));
  border: 1px solid var(--cat-border, transparent);
  padding: 2px 8px;
  border-radius: 99px;
}

.group-key {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.76rem;
  color: var(--text-muted);
}

/* 空状态 */
.empty-card {
  padding: 44px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  border-radius: var(--radius-md, 12px);
}

.empty-icon {
  font-size: 1.6rem;
  color: var(--text-muted);
}

.empty-text {
  color: var(--text-secondary);
  font-size: 0.92rem;
  margin: 0;
}

.reset-btn {
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 0.84rem;
  font-weight: 600;
  padding: 7px 16px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: border-color 0.16s ease, color 0.16s ease;

  &:hover {
    border-color: var(--accent-color);
    color: var(--accent-color);
  }
}

/* 响应式适配：保持桌面三列，中小屏平滑降级 */
@media (max-width: 1024px) {
  .bank-grid-3,
  .compact-grid-3 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .intro-card {
    padding: 16px;
  }

  .bank-grid-3,
  .compact-grid-3 {
    grid-template-columns: minmax(0, 1fr);
  }

  .view-switcher {
    width: 100%;
    justify-content: space-between;

    .view-btn {
      flex: 1;
      justify-content: center;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .view-fade-enter-active,
  .view-fade-leave-active,
  .bank-card,
  .compact-item,
  .view-btn,
  .cat-pill,
  .go-link,
  .compact-arrow,
  .table-go-btn {
    transition: none !important;
  }
}
</style>