export interface SiteMeta {
  title: string;
  subtitle: string;
  avatar: string;
}

export interface ArticleIndexItem {
  id: string;
  title: string;
  category: string;
  categoryLabel?: string;
  slug: string;
  path?: string;
  date: string;
  readTime: string;
  summary: string;
  tags: string[];
}

interface ArticleMenuSchema {
  site?: SiteMeta;
  articles?: ArticleIndexItem[];
}

const DEFAULT_SITE: SiteMeta = {
  title: '技术笔记与随笔',
  subtitle: '沉淀后端架构、JVM 底层、前端工程化与日常开发实践',
  avatar: './avatar.png'
};

// 全部使用相对于 src/data/ 的相对路径，适配 GitHub Pages 子路径部署
const menuModules = import.meta.glob('./articles/menu.json', { eager: true }) as Record<
  string,
  { default?: ArticleMenuSchema } | ArticleMenuSchema
>;

const rawMenu = menuModules['./articles/menu.json'];
const parsedMenu: ArticleMenuSchema =
  rawMenu && 'default' in rawMenu && rawMenu.default
    ? rawMenu.default
    : (rawMenu as ArticleMenuSchema) || {};

export const siteConfig: SiteMeta = {
  title: parsedMenu.site?.title || DEFAULT_SITE.title,
  subtitle: parsedMenu.site?.subtitle || DEFAULT_SITE.subtitle,
  avatar: parsedMenu.site?.avatar || DEFAULT_SITE.avatar
};

export const articlesIndex: ArticleIndexItem[] = Array.isArray(parsedMenu.articles)
  ? parsedMenu.articles.map((item) => ({
      ...item,
      categoryLabel: item.categoryLabel || item.category
    }))
  : [];

const markdownLoaders = import.meta.glob('./articles/**/*.md', {
  query: '?raw',
  import: 'default'
}) as Record<string, () => Promise<string>>;

function normalizeRelativeMdPath(rawPath: string): string {
  const cleaned = rawPath
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.\/+/, '')
    .replace(/^\/+/, '')
    .replace(/^src\/data\/articles\//, '')
    .replace(/^articles\//, '');
  return `./articles/${cleaned}`;
}

export function findArticleById(id: string): ArticleIndexItem | undefined {
  return articlesIndex.find((item) => item.id === id);
}

export function findArticleByRoute(category: string, slug: string): ArticleIndexItem | undefined {
  return articlesIndex.find(
    (item) => item.category === category && item.slug === slug
  );
}

export async function loadArticleMarkdown(article: ArticleIndexItem): Promise<string> {
  const candidates: string[] = [];

  if (article.path) {
    candidates.push(normalizeRelativeMdPath(article.path));
  }

  candidates.push(`./articles/${article.category}/${article.slug}.md`);
  candidates.push(`./articles/${article.slug}.md`);

  for (const key of candidates) {
    const loader = markdownLoaders[key];
    if (typeof loader === 'function') {
      const content = await loader();
      return typeof content === 'string' ? content : String(content ?? '');
    }
  }

  // 若 glob 未命中，再以相对路径尝试 fetch（同样不带前导斜杠）
  for (const relPath of candidates) {
    try {
      const url = new URL(relPath, import.meta.url).href;
      const res = await fetch(url);
      if (res.ok) {
        return await res.text();
      }
    } catch {
      // 继续尝试下一个候选路径
    }
  }

  throw new Error(
    `未找到对应的 Markdown 文档：articles/${article.category}/${article.slug}.md`
  );
}