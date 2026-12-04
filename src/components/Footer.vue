<template>
  <footer class="footer">
    <div class="container footer-inner">
      <p>© {{ new Date().getFullYear() }} {{ siteConfig.title }} · Built with Vue 3 & FlatPaper Style</p>
      <p class="sub">Keep coding, keep writing.</p>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { siteConfig } from '@/data/articles'
</script>

<style scoped lang="scss">
.footer {
  margin-top: 64px;
  padding: 28px 0;
  border-top: 1px solid var(--border-color);
  color: var(--text-muted);
  font-size: 0.85rem;
}

.footer-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
</style>