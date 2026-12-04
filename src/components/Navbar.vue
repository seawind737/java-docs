<template>
  <header class="navbar">
    <div class="container navbar-inner">
      <router-link to="/" class="brand">
        <span class="brand-dot"></span>
        <span class="brand-text">{{ siteConfig.title }}</span>
      </router-link>

      <nav class="nav-links">
        <router-link to="/" class="nav-item" exact-active-class="active">首页</router-link>
        <router-link to="/quiz" class="nav-item" active-class="active">题库</router-link>
        <router-link to="/about" class="nav-item" active-class="active">关于</router-link>
        <a :href="siteConfig.github" target="_blank" rel="noreferrer" class="nav-item">
          GitHub ↗
        </a>
      </nav>
    </div>
  </header>
</template>

<script setup lang="ts">
import { siteConfig } from '@/data/articles'
</script>

<style scoped lang="scss">
.navbar {
  background-color: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 100;
}

.navbar-inner {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  font-size: 1.15rem;
  letter-spacing: -0.02em;
  color: var(--text-primary);

  .brand-dot {
    width: 10px;
    height: 10px;
    border-radius: 3px;
    background-color: var(--accent-color);
  }
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 24px;
}

.nav-item {
  font-size: 0.92rem;
  color: var(--text-secondary);
  font-weight: 500;
  padding: 4px 0;
  position: relative;

  &:hover,
  &.active {
    color: var(--text-primary);
  }

  &.active::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 0;
    right: 0;
    height: 2px;
    background-color: var(--accent-color);
    border-radius: 2px;
  }
}
</style>