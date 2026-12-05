import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: MainLayout,
    children: [
      {
        path: '',
        name: 'Home',
        component: () => import('@/views/Home.vue'),
        meta: { title: '首页 - Java Docs' }
      },
      {
        path: '/article/:category/:slug',
        name: 'ArticleDetail',
        component: () => import('@/views/ArticleDetail.vue'),
        meta: {
          title: '文章详情'
        }
      },
      {
        path: 'quiz',
        name: 'QuizIndex',
        component: () => import('@/views/QuizHome.vue'),
        meta: { title: '题库 - Java Docs' }
      },
      {
        path: 'quiz/:category/:slug',
        name: 'QuizSession',
        component: () => import('@/views/QuizPlay.vue'),
        meta: { title: '答题练习 - Java Docs' }
      },
      {
        path: 'about',
        name: 'About',
        component: () => import('@/views/About.vue'),
        meta: { title: '关于 - Java Docs' }
      }
    ]
  }
]

const router = createRouter({
  // 关键：与 vite.config.ts 的 base 保持一致
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

router.beforeEach((to) => {
  if (to.meta?.title) {
    document.title = to.meta.title as string
  }
})

export default router