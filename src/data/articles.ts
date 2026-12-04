export interface ArticleItem {
  id: string
  title: string
  summary: string
  date: string
  category: string
  tags: string[]
  readTime: string
}

export const siteConfig = {
  title: 'Java Docs',
  subtitle: '记录 Java 后端架构、源码剖析与工程化实践',
  author: 'Developer',
  avatar: 'https://api.dicebear.com/9.x/notionists/svg?seed=JavaDocs',
  bio: '专注于 Spring Boot 生态、分布式系统与高并发架构设计。保持好奇，持续输出。',
  github: 'https://github.com',
  email: 'dev@example.com'
}

export const articlesData: ArticleItem[] = [
  {
    id: 'spring-boot-auto-config',
    title: '深入理解 Spring Boot 自动装配机制与 Starter 设计规范',
    summary: '从 @SpringBootApplication 注解切入，剖析 AutoConfigurationImportSelector 加载流程，并手把手编写一个企业级自定义 Starter。',
    date: '2026-11-28',
    category: 'Spring 生态',
    tags: ['Spring Boot', '源码分析', '架构设计'],
    readTime: '8 min'
  },
  {
    id: 'sa-token-multi-realm',
    title: '基于 Sa-Token 构建多端统一认证与权限拦截体系',
    summary: '探讨如何在同一个单体或微服务项目中优雅隔离 Admin 后台与 App 端登录态，兼顾 Session 与 JWT 双模式切换。',
    date: '2026-11-15',
    category: '安全架构',
    tags: ['Sa-Token', '权限控制', 'JWT'],
    readTime: '6 min'
  },
  {
    id: 'jvm-g1-tuning',
    title: 'JDK 21 环境下 G1 垃圾收集器调优实战与 GC 日志分析',
    summary: '结合线上高吞吐微服务案例，详解 Region 大小划分、Mixed GC 触发时机以及停顿时间目标（MaxGCPauseMillis）的权衡。',
    date: '2026-10-30',
    category: 'JVM 原理',
    tags: ['JVM', '性能调优', 'G1'],
    readTime: '12 min'
  },
  {
    id: 'mysql-mvcc-undo-log',
    title: 'InnoDB 存储引擎 MVCC 实现原理与 ReadView 可见性算法',
    summary: '通过事务版本号、隐藏字段与 Undo Log 版本链，彻底厘清 RC 与 RR 隔离级别下快照读与当前读的底层差异。',
    date: '2026-10-12',
    category: '数据库',
    tags: ['MySQL', 'InnoDB', '事务'],
    readTime: '10 min'
  }
]