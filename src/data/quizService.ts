import menuData from './quizzes/menu.json'

export type QuestionType = 'single' | 'multiple' | 'short'

export interface QuizMenuItem {
  id: string
  category: string
  categoryLabel: string
  slug: string
  title: string
  description: string
  path: string
}

export interface QuizQuestion {
  id: number | string
  type: QuestionType
  question: string
  options?: string[]
  answer: number[] | string
  explanation: string
}

export interface QuizBankData {
  id: string
  title: string
  category: string
  questions: QuizQuestion[]
}

export const quizMenuList: QuizMenuItem[] = menuData as QuizMenuItem[]

const quizJsonModules = import.meta.glob<{ default: QuizBankData }>('./quizzes/*/*.json')

export function getQuizCategories(): Array<{ key: string; label: string }> {
  const map = new Map<string, string>()
  map.set('all', '全部')
  for (const item of quizMenuList) {
    if (!map.has(item.category)) {
      map.set(item.category, item.categoryLabel || item.category)
    }
  }
  return Array.from(map.entries()).map(([key, label]) => ({ key, label }))
}

export function findQuizMenuItem(category: string, slug: string): QuizMenuItem | undefined {
  return quizMenuList.find((item) => item.category === category && item.slug === slug)
}

export async function loadQuizBankData(category: string, slug: string): Promise<QuizBankData> {
  const key = `./quizzes/${category}/${slug}.json`
  const loader = quizJsonModules[key]
  if (!loader) {
    throw new Error(`未找到题库数据文件：${key}`)
  }
  const mod = await loader()
  return mod.default
}