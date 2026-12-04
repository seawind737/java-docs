<template>
  <div class="quiz-home-page">
    <section class="intro-card paper-card">
      <h1 class="page-title">题库中心</h1>
      <p class="page-desc">选择分类与题库进入组卷设置，支持随机抽题、全量浏览、逐题编号导航与自评。</p>

      <div class="category-bar">
        <button
          v-for="cat in categories"
          :key="cat.key"
          type="button"
          :class="['cat-pill', { active: selectedCategory === cat.key }]"
          @click="selectedCategory = cat.key"
        >
          {{ cat.label }}
        </button>
      </div>
    </section>

    <section class="bank-list">
      <router-link
        v-for="item in filteredMenu"
        :key="item.id"
        :to="`/quiz/${item.category}/${item.slug}`"
        class="bank-card paper-card"
      >
        <div class="bank-meta">
          <span class="bank-cat">{{ item.categoryLabel }}</span>
          <span class="bank-file">{{ item.path }}</span>
        </div>
        <h2 class="bank-title">{{ item.title }}</h2>
        <p class="bank-desc">{{ item.description }}</p>
        <div class="bank-footer">
          <span>进入组卷与答题 →</span>
        </div>
      </router-link>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { quizMenuList, getQuizCategories } from '@/data/quizService'

const categories = getQuizCategories()
const selectedCategory = ref<string>('all')

const filteredMenu = computed(() => {
  if (selectedCategory.value === 'all') return quizMenuList
  return quizMenuList.filter((item) => item.category === selectedCategory.value)
})
</script>

<style scoped lang="scss">
.quiz-home-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.intro-card {
  padding: 24px 28px;
}

.page-title {
  font-size: 1.45rem;
  font-weight: 700;
  margin-bottom: 6px;
}

.page-desc {
  color: var(--text-secondary);
  font-size: 0.94rem;
  margin-bottom: 16px;
}

.category-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cat-pill {
  border: 1px solid var(--border-color);
  background: var(--bg-page);
  color: var(--text-secondary);
  font-size: 0.84rem;
  padding: 5px 14px;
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
    font-weight: 600;
  }
}

.bank-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 16px;
}

.bank-card {
  padding: 22px 24px;
  display: flex;
  flex-direction: column;

  &:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-hover);
    border-color: #d0d7de;

    .bank-title {
      color: var(--accent-color);
    }
  }
}

.bank-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  margin-bottom: 8px;
}

.bank-cat {
  color: var(--accent-color);
  font-weight: 600;
}

.bank-file {
  color: var(--text-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.76rem;
}

.bank-title {
  font-size: 1.15rem;
  font-weight: 700;
  margin-bottom: 8px;
  transition: color 0.2s ease;
}

.bank-desc {
  color: var(--text-secondary);
  font-size: 0.9rem;
  flex: 1;
  margin-bottom: 14px;
}

.bank-footer {
  padding-top: 12px;
  border-top: 1px dashed var(--border-color);
  font-size: 0.86rem;
  color: var(--accent-color);
  font-weight: 600;
}
</style>