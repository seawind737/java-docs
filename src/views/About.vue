<template>
  <div class="about-page">
    <article class="about-sheet paper-card">
      <header class="sheet-header">
        <h1>关于本站 / About</h1>
        <p class="subtitle">Documenting Java Architecture, Engineering & Thoughts</p>
      </header>

      <div class="sheet-body">
        <section class="block">
          <h2>👋 你好</h2>
          <p>
            欢迎来到 <strong>{{ siteConfig.title }}</strong>。这是一个专注于 Java 后端开发、底层源码分析以及全栈工程实践的个人知识库与技术博客。
          </p>
          <p>
            本站界面采用 <strong>FlatPaper</strong> 极简扁平纸张风格设计，去掉多余的视觉干扰，让阅读回归文字本身。
          </p>
        </section>

        <section class="block">
          <h2>🛠️ 技术栈 / Tech Stack</h2>
          <div class="skill-groups">
            <div class="skill-group">
              <h3>后端核心</h3>
              <div class="tags">
                <span>Java 17 / 21</span>
                <span>Spring Boot</span>
                <span>Spring Cloud</span>
                <span>Sa-Token</span>
                <span>MyBatis-Plus</span>
              </div>
            </div>
            <div class="skill-group">
              <h3>数据与中间件</h3>
              <div class="tags">
                <span>MySQL</span>
                <span>Redis</span>
                <span>RocketMQ</span>
                <span>Elasticsearch</span>
                <span>Docker</span>
              </div>
            </div>
            <div class="skill-group">
              <h3>前端与工具</h3>
              <div class="tags">
                <span>Vue 3</span>
                <span>TypeScript</span>
                <span>Vite</span>
                <span>Markdown-it</span>
              </div>
            </div>
          </div>
        </section>

        <section class="block">
          <h2>📬 联系我</h2>
          <ul class="contact-list">
            <li>
              <strong>GitHub：</strong>
              <a :href="siteConfig.github" target="_blank" rel="noreferrer">{{ siteConfig.github }}</a>
            </li>
            <li>
              <strong>Email：</strong>
              <a :href="`mailto:${siteConfig.email}`">{{ siteConfig.email }}</a>
            </li>
          </ul>
        </section>
      </div>
    </article>
  </div>
</template>

<script setup lang="ts">
import { siteConfig } from '@/data/articles'
</script>

<style scoped lang="scss">
.about-sheet {
  padding: 36px 40px;

  @media (max-width: 600px) {
    padding: 24px 20px;
  }
}

.sheet-header {
  padding-bottom: 20px;
  margin-bottom: 28px;
  border-bottom: 1px solid var(--border-color);

  h1 {
    font-size: 1.65rem;
    font-weight: 700;
    margin-bottom: 6px;
  }

  .subtitle {
    color: var(--text-muted);
    font-size: 0.92rem;
  }
}

.sheet-body {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.block {
  h2 {
    font-size: 1.18rem;
    font-weight: 700;
    margin-bottom: 12px;
    color: var(--text-primary);
  }

  p {
    color: var(--text-secondary);
    margin-bottom: 10px;
    font-size: 0.96rem;
  }
}

.skill-groups {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 16px;
}

.skill-group {
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 14px 16px;

  h3 {
    font-size: 0.9rem;
    color: var(--text-primary);
    margin-bottom: 10px;
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    span {
      font-size: 0.8rem;
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      color: var(--text-secondary);
      padding: 2px 8px;
      border-radius: var(--radius-sm);
    }
  }
}

.contact-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 0.95rem;
  color: var(--text-secondary);

  a {
    color: var(--accent-color);
    &:hover {
      text-decoration: underline;
    }
  }
}
</style>