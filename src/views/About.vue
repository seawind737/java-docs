<template>
  <div class="about-page">
    <article class="about-sheet paper-card">
      <!-- 顶部个人与站点名片 -->
      <header class="sheet-header">
        <div class="profile-hero">
          <div class="avatar-box" :title="siteConfig.title">
            <img
              v-if="showAvatar"
              :src="siteConfig.avatar"
              :alt="siteConfig.title"
              class="profile-avatar"
              @error="avatarFailed = true"
            />
            <div v-else class="profile-avatar profile-avatar-fallback" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none">
                <rect x="4" y="4" width="56" height="56" rx="28" fill="currentColor" fill-opacity="0.16" />
                <circle cx="32" cy="24" r="9.5" fill="currentColor" />
                <path
                  d="M16 50c3.2-7.5 9-11 16-11s12.8 3.5 16 11"
                  stroke="currentColor"
                  stroke-width="4.2"
                  stroke-linecap="round"
                />
              </svg>
            </div>
          </div>

          <div class="profile-main">
            <div class="title-row">
              <div>
                <h1 class="sheet-title">关于本站 · {{ siteConfig.title }}</h1>
                <p class="subtitle">{{ siteConfig.subtitle || 'Documenting Java Architecture, Engineering & Thoughts' }}</p>
              </div>
              <div class="hero-badges">
                <span class="hero-badge accent">全栈 &amp; 后端开发者</span>
                <span class="hero-badge">FlatPaper 极简风</span>
              </div>
            </div>

            <div class="highlight-strip">
              <div class="highlight-item">
                <span class="highlight-num">Docs + Quiz</span>
                <span class="highlight-label">知识沉淀与刷题双联动</span>
              </div>
              <div class="highlight-item">
                <span class="highlight-num">Markdown</span>
                <span class="highlight-label">本地索引驱动，轻量易维护</span>
              </div>
              <div class="highlight-item">
                <span class="highlight-num">Static Ready</span>
                <span class="highlight-label">支持纯静态与子路径部署</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div class="sheet-body">
        <!-- 个人简介 -->
        <section class="block">
          <div class="section-head">
            <span class="section-icon" aria-hidden="true">👋</span>
            <h2>个人简介 / About Me</h2>
          </div>
          <div class="prose-card">
            <p>
              你好，我是本站作者。日常主要围绕 <strong>Java 后端架构</strong>、<strong>认证授权与中间件实践</strong> 以及 <strong>Vue 3 / TypeScript 全栈交互</strong> 进行开发与记录，喜欢把零散的排坑经验、架构设计思考沉淀成可复用的笔记与小工具。
            </p>
            <p>
              界面延续 <strong>FlatPaper</strong> 扁平纸张风格，克制装饰、突出层级与可读性，希望无论是读长文还是刷题都能保持专注与轻松。
            </p>
          </div>
        </section>

        <!-- 项目介绍 -->
        <section class="block">
          <div class="section-head">
            <span class="section-icon" aria-hidden="true">📚</span>
            <h2>项目介绍 / About This Project</h2>
          </div>
          <div class="project-grid">
            <div class="info-card">
              <h3>技术文档与目录阅读</h3>
              <p>
                通过索引文件管理文章元数据，按分类与标签检索，详情页支持左侧大纲跳转、阅读进度追踪、代码块复制与 Markdown 原文一键复制。
              </p>
            </div>
            <div class="info-card">
              <h3>模块化与部署友好</h3>
              <p>
                前端采用组件化拆分与相对路径资源加载，无需复杂后端即可完成静态托管，兼顾本地开发调试与线上子路径访问体验。
              </p>
            </div>
          </div>
        </section>

        <!-- 兴趣爱好 -->
        <section class="block">
          <div class="section-head">
            <span class="section-icon" aria-hidden="true">🎨</span>
            <h2>兴趣爱好 / Hobbies</h2>
          </div>
          <div class="hobby-grid">
            <div class="hobby-card">
              <span class="hobby-emoji" aria-hidden="true">🧩</span>
              <div class="hobby-content">
                <h3>像素拼豆与手工创作</h3>
                <p>喜欢把图案拆解成网格与色板，享受从配色、摆豆到成型的安静手作过程。</p>
              </div>
            </div>
            <div class="hobby-card">
              <span class="hobby-emoji" aria-hidden="true">🛠️</span>
              <div class="hobby-content">
                <h3>折腾独立小工具</h3>
                <p>热衷写顺手的单页实用工具，把日常格式转换、时间戳处理、JSON 树查看等小需求做精。</p>
              </div>
            </div>
            <div class="hobby-card">
              <span class="hobby-emoji" aria-hidden="true">📖</span>
              <div class="hobby-content">
                <h3>源码拆解与阅读</h3>
                <p>习惯通过看源码与画流程图理清框架机制，在闲暇时阅读技术随笔与跨界文章。</p>
              </div>
            </div>
            <div class="hobby-card">
              <span class="hobby-emoji" aria-hidden="true">☕</span>
              <div class="hobby-content">
                <h3>慢节奏生活与放空</h3>
                <p>代码之外偏爱一杯热饮、散步与听轻音乐，让大脑在高压编码后充分恢复。</p>
              </div>
            </div>
          </div>
        </section>

        <!-- 技术栈 -->
        <section class="block">
          <div class="section-head">
            <span class="section-icon" aria-hidden="true">🛠️</span>
            <h2>技术栈 / Tech Stack</h2>
          </div>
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
                <span>Ant Design Vue</span>
                <span>Tailwind CSS</span>
              </div>
            </div>
          </div>
        </section>

        <!-- 联系方式 -->
        <section class="block">
          <div class="section-head">
            <span class="section-icon" aria-hidden="true">📬</span>
            <h2>联系我 / Contact</h2>
          </div>
          <div class="contact-card">
            <ul class="contact-list">
              <li v-if="siteConfig.github">
                <span class="contact-label">GitHub</span>
                <a :href="siteConfig.github" target="_blank" rel="noreferrer" class="contact-link">
                  {{ siteConfig.github }}
                </a>
              </li>
              <li v-if="siteConfig.email">
                <span class="contact-label">Email</span>
                <div class="email-actions">
                  <a :href="'mailto:' + siteConfig.email" class="contact-link">
                    {{ siteConfig.email }}
                  </a>
                  <button type="button" class="copy-email-btn" @click="copyEmail">
                    {{ emailCopied ? '已复制' : '复制邮箱' }}
                  </button>
                </div>
              </li>
            </ul>
          </div>
        </section>
      </div>
    </article>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { siteConfig } from '@/data/site'

const avatarFailed = ref(false)
const emailCopied = ref(false)

watch(
  () => siteConfig.avatar,
  () => {
    avatarFailed.value = false
  }
)

const showAvatar = computed(() => {
  return Boolean((siteConfig.avatar || '').trim()) && !avatarFailed.value
})

async function copyEmail() {
  if (!siteConfig.email) return
  try {
    await navigator.clipboard.writeText(siteConfig.email)
    emailCopied.value = true
    setTimeout(() => {
      emailCopied.value = false
    }, 1800)
  } catch {
    emailCopied.value = false
  }
}
</script>

<style scoped lang="scss">
.about-page {
  width: 100%;
  max-width: 1120px;
  margin-inline: auto;
}

.about-sheet {
  padding: 36px 40px;
  border-radius: var(--radius-md, 12px);

  @media (max-width: 720px) {
    padding: 24px 18px;
  }
}

/* 顶部名片区 */
.sheet-header {
  padding-bottom: 24px;
  margin-bottom: 28px;
  border-bottom: 1px solid var(--border-color);
}

.profile-hero {
  display: flex;
  align-items: flex-start;
  gap: 22px;

  @media (max-width: 680px) {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
}

.avatar-box {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  padding: 3px;
  flex-shrink: 0;
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent-color) 65%, transparent),
    color-mix(in srgb, var(--accent-color) 18%, transparent)
  );
  box-shadow: 0 8px 18px color-mix(in srgb, var(--accent-color) 14%, transparent);
}

.profile-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  background: var(--bg-card);
}

.profile-avatar-fallback {
  display: grid;
  place-items: center;
  color: var(--accent-color);
  background: var(--bg-card);

  svg {
    width: 100%;
    height: 100%;
  }
}

.profile-main {
  flex: 1;
  min-width: 0;
  width: 100%;
}

.title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 16px;

  @media (max-width: 680px) {
    justify-content: center;
  }
}

.sheet-title {
  font-size: 1.58rem;
  font-weight: 800;
  letter-spacing: -0.015em;
  margin: 0 0 6px;
  color: var(--text-primary);
}

.subtitle {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.92rem;
}

.hero-badges {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.hero-badge {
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
    border-color: color-mix(in srgb, var(--accent-color) 28%, transparent);
  }
}

.highlight-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 760px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.highlight-item {
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm, 8px);
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
}

.highlight-num {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--accent-color);
}

.highlight-label {
  font-size: 0.78rem;
  color: var(--text-secondary);
}

/* 正文区块 */
.sheet-body {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;

  .section-icon {
    font-size: 1.15rem;
    line-height: 1;
  }

  h2 {
    margin: 0;
    font-size: 1.16rem;
    font-weight: 700;
    color: var(--text-primary);
  }
}

.prose-card {
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-left: 3px solid var(--accent-color);
  border-radius: var(--radius-sm, 8px);
  padding: 16px 20px;

  p {
    color: var(--text-secondary);
    margin: 0 0 10px;
    font-size: 0.95rem;
    line-height: 1.72;

    &:last-child {
      margin-bottom: 0;
    }

    strong {
      color: var(--text-primary);
    }
  }
}

/* 项目卡片 */
.project-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;

  @media (max-width: 720px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.info-card {
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md, 12px);
  padding: 16px 18px;
  transition: border-color 0.16s ease, transform 0.16s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--accent-color) 40%, var(--border-color));
    transform: translateY(-1px);
  }

  h3 {
    margin: 0 0 8px;
    font-size: 0.98rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  p {
    margin: 0;
    font-size: 0.88rem;
    line-height: 1.65;
    color: var(--text-secondary);
  }
}

/* 爱好卡片 */
.hobby-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;

  @media (max-width: 720px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.hobby-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md, 12px);
  padding: 15px 16px;
  transition: border-color 0.16s ease, background-color 0.16s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--accent-color) 42%, var(--border-color));
    background: color-mix(in srgb, var(--tag-bg) 35%, var(--bg-page));
  }
}

.hobby-emoji {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 1.1rem;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  flex-shrink: 0;
}

.hobby-content {
  h3 {
    margin: 0 0 4px;
    font-size: 0.94rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  p {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.58;
    color: var(--text-secondary);
  }
}

/* 技术栈分组 */
.skill-groups {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
}

.skill-group {
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md, 12px);
  padding: 15px 16px;

  h3 {
    margin: 0 0 10px;
    font-size: 0.92rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;

    span {
      font-size: 0.8rem;
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      color: var(--text-secondary);
      padding: 3px 9px;
      border-radius: var(--radius-sm, 6px);
      transition: color 0.14s ease, border-color 0.14s ease;

      &:hover {
        color: var(--accent-color);
        border-color: color-mix(in srgb, var(--accent-color) 35%, var(--border-color));
      }
    }
  }
}

/* 联系方式 */
.contact-card {
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md, 12px);
  padding: 16px 20px;
}

.contact-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 0.92rem;
  color: var(--text-secondary);

  li {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
}

.contact-label {
  min-width: 64px;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--accent-color);
  background: var(--tag-bg);
  padding: 3px 10px;
  border-radius: 99px;
  text-align: center;
}

.contact-link {
  color: var(--text-primary);
  font-weight: 600;
  text-decoration: none;
  word-break: break-all;

  &:hover {
    color: var(--accent-color);
    text-decoration: underline;
  }
}

.email-actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.copy-email-btn {
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  color: var(--text-secondary);
  font-size: 0.76rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: var(--radius-sm, 6px);
  cursor: pointer;
  transition: all 0.14s ease;

  &:hover {
    color: var(--accent-color);
    border-color: var(--accent-color);
  }
}
</style>