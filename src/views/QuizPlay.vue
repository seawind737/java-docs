<template>
  <div class="quiz-play-page">
    <div v-if="loading" class="paper-card state-box">正在加载题库数据...</div>
    <div v-else-if="loadError" class="paper-card state-box">
      <p class="err-text">{{ loadError }}</p>
      <router-link to="/quiz" class="btn-outline">返回题库首页</router-link>
    </div>

    <template v-else-if="bankData">
      <!-- 1. 组卷设置阶段（导出全部题库） -->
      <section v-if="stage === 'setup'" class="paper-card panel-card">
        <div class="top-bar-row">
          <div>
            <span class="sub-tag">{{ menuMeta?.categoryLabel || bankData.category }}</span>
            <h1 class="page-title">{{ bankData.title }}</h1>
            <p class="page-desc">{{ menuMeta?.description || '配置出题方式与题型后开始练习。' }}</p>
          </div>
          <router-link to="/quiz" class="btn-outline">← 返回题库列表</router-link>
        </div>

        <div class="stat-badges">
          <span>共 {{ bankData.questions.length }} 题</span>
          <span>单选 {{ countByType('single') }} 题</span>
          <span>多选 {{ countByType('multiple') }} 题</span>
          <span>简答 {{ countByType('short') }} 题</span>
        </div>

        <div class="setup-grid">
          <div class="field">
            <label for="quizMode">出题模式</label>
            <select id="quizMode" v-model="quizMode" @change="clampCount">
              <option value="random">随机抽题</option>
              <option value="all">全部题目</option>
            </select>
          </div>

          <div class="field">
            <label for="questionCount">随机题目数量</label>
            <div class="input-with-btn">
              <input
                id="questionCount"
                v-model.number="questionCount"
                type="number"
                min="1"
                :max="Math.max(1, poolQuestions.length)"
                :disabled="quizMode === 'all'"
              />
              <button
                type="button"
                class="btn-soft"
                :disabled="quizMode === 'all' || poolQuestions.length === 0"
                @click="randomCount"
              >
                随机题量
              </button>
            </div>
          </div>

          <div class="field">
            <label for="questionType">题目类型</label>
            <select id="questionType" v-model="questionType" @change="clampCount">
              <option value="all">全部题型</option>
              <option value="single">仅单选题</option>
              <option value="multiple">仅多选题</option>
              <option value="short">仅简答题</option>
            </select>
          </div>

          <div class="field">
            <label for="layoutMode">答题布局</label>
            <select id="layoutMode" v-model="layoutMode">
              <option value="paged">逐题模式</option>
              <option value="scroll">全页滚动模式</option>
            </select>
          </div>

          <label class="check-box">
            <input v-model="shuffleOptions" type="checkbox" />
            <span>选择题选项随机乱序</span>
          </label>

          <label class="check-box">
            <input v-model="maskAnswers" type="checkbox" />
            <span>默认屏蔽答案</span>
          </label>
        </div>

        <div class="action-center">
          <button type="button" class="btn-primary" @click="beginQuiz(false)">
            开始答题
          </button>
          <!-- <button type="button" class="btn-soft" @click="beginQuiz(true)">展示全部题目</button> -->
          <button type="button" class="btn-outline" @click="exportMarkdown">导出全部 MD</button>
          <button type="button" class="btn-outline" @click="exportPdf">导出全部 PDF</button>
        </div>
      </section>

      <!-- 2. 答题阶段（导出当前组卷题目） -->
      <section v-else-if="stage === 'playing'" class="paper-card panel-card">
        <div class="quiz-top-toolbar">
          <div class="btn-group">
            <button type="button" class="btn-soft" @click="toggleAllAnswers">
              {{ allAnswersShown ? '屏蔽全部答案' : '显示全部答案' }}
            </button>
            <button type="button" class="btn-outline" @click="backToSetup">重设组卷</button>
          </div>
          <div class="btn-group">
            <button type="button" class="btn-outline" @click="exportMarkdown">导出组卷 MD</button>
            <button type="button" class="btn-outline" @click="exportPdf">导出组卷 PDF</button>
          </div>
        </div>

        <div class="quiz-header">
          <div>
            <div class="progress-title">
              {{ bankData.title }} · 第 {{ currentIdx + 1 }} / {{ sessionQuestions.length }} 题
            </div>
            <div class="muted-sm">
              已作答 {{ answeredCount }} / {{ sessionQuestions.length }} 题 · 客观题当前得分：{{ score }}
            </div>
          </div>
          <router-link to="/quiz" class="muted-link">返回题库列表</router-link>
        </div>

        <div class="progress-bar-bg">
          <div class="progress-bar-fg" :style="{ width: `${progressPct}%` }"></div>
        </div>

        <!-- 逐题模式 -->
        <div v-if="layoutMode === 'paged' && activeQ && activeAns">
          <div class="q-head">
            <span class="q-badge">{{ currentIdx + 1 }}</span>
            <div class="q-title-row">
              <span class="q-type-tag">{{ typeLabel(activeQ.type) }}</span>
              <h2 class="q-title">{{ activeQ.question }}</h2>
            </div>
          </div>

          <p class="muted-sm q-tip">
            {{
              activeQ.type === 'single'
                ? '单选：点击选项即自动记录'
                : activeQ.type === 'multiple'
                  ? '多选：点击选项切换选中状态'
                  : '简答：输入非空内容即视为已作答'
            }}
          </p>

          <div v-if="activeQ.type !== 'short'" class="option-stack">
            <button
              v-for="(opt, idx) in activeQ.options || []"
              :key="idx"
              type="button"
              :class="pagedOptionClass(activeQ, activeAns, idx)"
              @click="togglePagedOption(idx)"
            >
              <span class="opt-key">{{ LETTERS[idx] }}</span>
              <span class="opt-val">{{ opt }}</span>
              <span
                v-if="showAnswerFor(activeQ, activeAns) && Array.isArray(activeQ.answer) && activeQ.answer.includes(idx)"
                class="mark-ok"
              >✓</span>
              <span
                v-else-if="showAnswerFor(activeQ, activeAns) && activeAns.selected.includes(idx)"
                class="mark-err"
              >✕</span>
            </button>
          </div>
          <div v-else>
            <textarea
              v-model="activeAns.shortAnswer"
              class="short-box"
              placeholder="输入内容不为空即视为已作答..."
            ></textarea>
          </div>

          <div class="answer-area">
            <div v-if="!showAnswerFor(activeQ, activeAns)" class="mask-card">
              <span>答案已屏蔽，作答后或点击右侧查看解析。</span>
              <button type="button" class="btn-soft" @click="activeAns.revealed = true">显示本题答案</button>
            </div>
            <div v-else :class="answerCardClass(activeQ, activeAns)">
              <div class="ans-head">{{ answerCardTitle(activeQ, activeAns) }}</div>
              <template v-if="activeQ.type === 'short'">
                <div class="ans-row">你的答案：</div>
                <div class="ans-pre">{{ activeAns.shortAnswer.trim() || '未作答' }}</div>
                <div class="ans-row">参考答案：</div>
                <div class="ans-pre">{{ activeQ.answer }}</div>
                <div class="ans-exp">解析：{{ activeQ.explanation }}</div>
                <div v-if="isAnswered(activeQ, activeAns)" class="self-row">
                  <span class="muted-sm">自评结果：</span>
                  <button
                    type="button"
                    :class="activeAns.correct === true ? 'btn-primary' : 'btn-soft'"
                    @click="setSelfAssess(currentIdx, true)"
                  >答对了</button>
                  <button
                    type="button"
                    :class="activeAns.correct === false ? 'btn-danger-solid' : 'btn-danger'"
                    @click="setSelfAssess(currentIdx, false)"
                  >答错了</button>
                </div>
              </template>
              <template v-else>
                <div class="ans-row">
                  你的答案：{{ activeAns.selected.length ? activeAns.selected.map((i) => LETTERS[i]).join('、') : '未作答' }}
                </div>
                <div class="ans-row">
                  正确答案：{{ Array.isArray(activeQ.answer) ? activeQ.answer.map((i) => LETTERS[i]).join('、') : '' }}
                </div>
                <div class="ans-exp">解析：{{ activeQ.explanation }}</div>
              </template>
            </div>
          </div>

          <!-- 题号快速跳转 -->
          <div class="num-nav-bar">
            <button
              v-for="(q, i) in sessionQuestions"
              :key="i"
              type="button"
              :class="['num-chip', { active: i === currentIdx, submitted: isAnswered(q, sessionAnswers[i]) }]"
              @click="currentIdx = i"
            >
              {{ i + 1 }}
            </button>
          </div>

          <div class="q-footer">
            <button
              type="button"
              class="btn-outline"
              :disabled="currentIdx === 0"
              @click="currentIdx--"
            >
              ← 上一题
            </button>
            <div class="btn-group">
              <button
                v-if="currentIdx < sessionQuestions.length - 1"
                type="button"
                class="btn-primary"
                @click="currentIdx++"
              >
                下一题 →
              </button>
              <button
                v-else
                type="button"
                class="btn-primary"
                @click="finishQuiz"
              >
                完成并查看结果
              </button>
            </div>
          </div>
        </div>

        <!-- 全页滚动模式 -->
        <div v-else class="scroll-mode-list">
          <article v-for="(q, idx) in sessionQuestions" :key="`${q.id}-${idx}`" class="scroll-card">
            <div class="q-head">
              <span class="q-badge">{{ idx + 1 }}</span>
              <div>
                <span class="q-type-tag">{{ typeLabel(q.type) }}</span>
                <h2 class="q-title">{{ q.question }}</h2>
              </div>
            </div>

            <div v-if="q.type !== 'short'" class="option-stack">
              <button
                v-for="(opt, oIdx) in q.options || []"
                :key="oIdx"
                type="button"
                :class="pagedOptionClass(q, sessionAnswers[idx], oIdx)"
                @click="toggleScrollOption(idx, oIdx)"
              >
                <span class="opt-key">{{ LETTERS[oIdx] }}</span>
                <span class="opt-val">{{ opt }}</span>
                <span
                  v-if="showAnswerFor(q, sessionAnswers[idx]) && Array.isArray(q.answer) && q.answer.includes(oIdx)"
                  class="mark-ok"
                >✓</span>
                <span
                  v-else-if="showAnswerFor(q, sessionAnswers[idx]) && sessionAnswers[idx].selected.includes(oIdx)"
                  class="mark-err"
                >✕</span>
              </button>
            </div>
            <div v-else>
              <textarea
                v-model="sessionAnswers[idx].shortAnswer"
                class="short-box"
                placeholder="输入内容不为空即视为已作答..."
              ></textarea>
            </div>

            <div class="answer-area">
              <div v-if="!showAnswerFor(q, sessionAnswers[idx])" class="mask-card">
                <span>答案已屏蔽</span>
                <button type="button" class="btn-soft" @click="sessionAnswers[idx].revealed = true">显示本题答案</button>
              </div>
              <div v-else :class="answerCardClass(q, sessionAnswers[idx])">
                <div class="ans-head">{{ answerCardTitle(q, sessionAnswers[idx]) }}</div>
                <template v-if="q.type === 'short'">
                  <div class="ans-row">你的答案：</div>
                  <div class="ans-pre">{{ sessionAnswers[idx].shortAnswer.trim() || '未作答' }}</div>
                  <div class="ans-row">参考答案：</div>
                  <div class="ans-pre">{{ q.answer }}</div>
                  <div class="ans-exp">解析：{{ q.explanation }}</div>
                  <div v-if="isAnswered(q, sessionAnswers[idx])" class="self-row">
                    <span class="muted-sm">自评结果：</span>
                    <button
                      type="button"
                      :class="sessionAnswers[idx].correct === true ? 'btn-primary' : 'btn-soft'"
                      @click="setSelfAssess(idx, true)"
                    >答对了</button>
                    <button
                      type="button"
                      :class="sessionAnswers[idx].correct === false ? 'btn-danger-solid' : 'btn-danger'"
                      @click="setSelfAssess(idx, false)"
                    >答错了</button>
                  </div>
                </template>
                <template v-else>
                  <div class="ans-row">
                    你的答案：{{ sessionAnswers[idx].selected.length ? sessionAnswers[idx].selected.map((i) => LETTERS[i]).join('、') : '未作答' }}
                  </div>
                  <div class="ans-row">
                    正确答案：{{ Array.isArray(q.answer) ? q.answer.map((i) => LETTERS[i]).join('、') : '' }}
                  </div>
                  <div class="ans-exp">解析：{{ q.explanation }}</div>
                </template>
              </div>
            </div>
          </article>

          <div class="scroll-footer-bar">
            <span class="muted-sm">已作答 {{ answeredCount }} / {{ sessionQuestions.length }} 题</span>
            <button type="button" class="btn-primary" @click="finishQuiz">完成并查看结果</button>
          </div>
        </div>
      </section>

      <!-- 3. 结果页（导出当前组卷题目） -->
      <section v-else class="result-stack">
        <div class="paper-card panel-card center-box">
          <div class="quiz-top-toolbar">
            <button type="button" class="btn-outline" @click="backToSetup">重设组卷</button>
            <div class="btn-group">
              <button type="button" class="btn-outline" @click="exportMarkdown">导出组卷 MD</button>
              <button type="button" class="btn-outline" @click="exportPdf">导出组卷 PDF</button>
            </div>
          </div>

          <h1 class="page-title">答题结果 · {{ bankData.title }}</h1>
          <div class="score-circle" :style="{ '--pct': accuracyPct }">
            <div class="score-inner">
              <div class="score-big">{{ okCount }}/{{ sessionQuestions.length }}</div>
              <div class="muted-sm">客观题得分</div>
            </div>
          </div>

          <div class="stats-4">
            <div class="stat-cell">
              <div class="val-ok">{{ okCount }}</div>
              <div class="muted-sm">答对</div>
            </div>
            <div class="stat-cell">
              <div class="val-err">{{ errCount }}</div>
              <div class="muted-sm">答错</div>
            </div>
            <div class="stat-cell">
              <div class="val-warn">{{ pendingCount }}</div>
              <div class="muted-sm">未作答/待自评</div>
            </div>
            <div class="stat-cell">
              <div class="val-accent">{{ accuracyPct }}%</div>
              <div class="muted-sm">正确率</div>
            </div>
          </div>

          <div class="action-center">
            <button type="button" class="btn-primary" @click="beginQuiz(false)">再练一组</button>
            <button type="button" class="btn-outline" @click="backToSetup">返回组卷设置</button>
            <router-link to="/quiz" class="btn-outline">返回题库首页</router-link>
          </div>
        </div>

        <article
          v-for="(q, idx) in sessionQuestions"
          :key="`sum-${q.id}-${idx}`"
          :class="[
            'paper-card panel-card',
            sessionAnswers[idx].correct === true
              ? 'border-ok'
              : sessionAnswers[idx].correct === false
                ? 'border-err'
                : 'border-warn'
          ]"
        >
          <div class="q-title">{{ idx + 1 }}. [{{ typeLabel(q.type) }}] {{ q.question }}</div>
          <template v-if="q.type === 'short'">
            <div class="ans-row">你的答案：</div>
            <div class="ans-pre">{{ sessionAnswers[idx].shortAnswer.trim() || '未作答' }}</div>
            <div class="ans-row">参考答案：</div>
            <div class="ans-pre">{{ q.answer }}</div>
          </template>
          <template v-else>
            <div class="ans-row">
              你的答案：<strong>{{ sessionAnswers[idx].selected.length ? sessionAnswers[idx].selected.map((i) => LETTERS[i]).join('、') : '未作答' }}</strong>
            </div>
            <div class="ans-row">
              正确答案：<strong>{{ Array.isArray(q.answer) ? q.answer.map((i) => LETTERS[i]).join('、') : '' }}</strong>
            </div>
          </template>
          <div class="ans-exp">解析：{{ q.explanation }}</div>
        </article>
      </section>

      <!-- 打印专用全量/组卷视图 -->
      <section class="quiz-print-sheet">
        <h1 class="print-doc-title">{{ bankData.title }}（{{ exportScopeLabel }}）</h1>
        <div class="print-doc-meta">
          共 {{ exportTargetQuestions.length }} 题 · 导出时间：{{ new Date().toLocaleString('zh-CN') }}
        </div>
        <div
          v-for="(q, idx) in exportTargetQuestions"
          :key="`print-${q.id}-${idx}`"
          class="print-q-block"
        >
          <div class="print-q-title">{{ idx + 1 }}. [{{ typeLabel(q.type) }}] {{ q.question }}</div>
          <ul v-if="Array.isArray(q.options) && q.options.length" class="print-q-opts">
            <li v-for="(opt, oIdx) in q.options" :key="oIdx">
              {{ LETTERS[oIdx] }}. {{ opt }}
            </li>
          </ul>
          <div class="print-q-ans">
            参考答案：{{ Array.isArray(q.answer) ? q.answer.map((i) => LETTERS[i]).join('、') : q.answer }}
          </div>
          <div class="print-q-exp">解析：{{ q.explanation }}</div>
        </div>
      </section>
    </template>

    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import {
  findQuizMenuItem,
  loadQuizBankData,
  type QuizBankData,
  type QuizQuestion,
  type QuestionType
} from '@/data/quizService'

interface AnsItem {
  selected: number[]
  shortAnswer: string
  correct: boolean | null
  revealed: boolean
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
const route = useRoute()

const loading = ref(true)
const loadError = ref('')
const bankData = ref<QuizBankData | null>(null)
const stage = ref<'setup' | 'playing' | 'result'>('setup')

const categoryParam = computed(() => String(route.params.category || ''))
const slugParam = computed(() => String(route.params.slug || ''))
const menuMeta = computed(() => findQuizMenuItem(categoryParam.value, slugParam.value))

// 组卷设置
const quizMode = ref<'random' | 'all'>('random')
const questionCount = ref<number>(10)
const questionType = ref<'all' | QuestionType>('all')
const layoutMode = ref<'paged' | 'scroll'>('paged')
const shuffleOptions = ref<boolean>(true)
const maskAnswers = ref<boolean>(true)

// 会话状态
const sessionQuestions = ref<QuizQuestion[]>([])
const sessionAnswers = ref<AnsItem[]>([])
const currentIdx = ref<number>(0)
const allAnswersShown = ref<boolean>(false)
const toast = ref<string>('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

function notify(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = ''
  }, 2200)
}

async function initBank() {
  loading.value = true
  loadError.value = ''
  stage.value = 'setup'
  sessionQuestions.value = []
  sessionAnswers.value = []
  currentIdx.value = 0

  try {
    const data = await loadQuizBankData(categoryParam.value, slugParam.value)
    bankData.value = data
    questionCount.value = Math.min(10, Math.max(1, data.questions.length))
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : '题库加载失败'
  } finally {
    loading.value = false
  }
}

onMounted(initBank)
watch([categoryParam, slugParam], initBank)

function countByType(t: QuestionType) {
  if (!bankData.value) return 0
  return bankData.value.questions.filter((q) => q.type === t).length
}

const poolQuestions = computed(() => {
  if (!bankData.value) return []
  if (questionType.value === 'all') return bankData.value.questions
  return bankData.value.questions.filter((q) => q.type === questionType.value)
})

function clampCount() {
  const max = Math.max(1, poolQuestions.value.length)
  if (questionCount.value > max) questionCount.value = max
  if (questionCount.value < 1) questionCount.value = 1
}

function randomCount() {
  const max = poolQuestions.value.length
  if (!max) return
  questionCount.value = Math.floor(Math.random() * max) + 1
  notify(`已随机设置为 ${questionCount.value} 题`)
}

function shuffleList<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function shuffleOpts(q: QuizQuestion): QuizQuestion {
  if (q.type === 'short' || !Array.isArray(q.options) || !Array.isArray(q.answer)) {
    return { ...q, options: q.options ? [...q.options] : [] }
  }
  const pairs = q.options.map((text, oldIndex) => ({ text, oldIndex }))
  const shuffled = shuffleList(pairs)
  const ans = q.answer
  return {
    ...q,
    options: shuffled.map((p) => p.text),
    answer: shuffled.map((p, newIdx) => (ans.includes(p.oldIndex) ? newIdx : -1)).filter((i) => i >= 0)
  }
}

function arraysSame(a: number[], b: number[]) {
  if (a.length !== b.length) return false
  const sa = [...a].sort((x, y) => x - y)
  const sb = [...b].sort((x, y) => x - y)
  return sa.every((v, i) => v === sb[i])
}

function evaluateObjective(q: QuizQuestion, ans: AnsItem) {
  if (q.type === 'short') return
  if (!ans.selected.length) {
    ans.correct = null
    return
  }
  const right = Array.isArray(q.answer) ? q.answer : []
  ans.correct = arraysSame(ans.selected, right)
}

function isAnswered(q: QuizQuestion, ans?: AnsItem) {
  if (!ans) return false
  if (q.type === 'short') return Boolean(ans.shortAnswer.trim())
  return ans.selected.length > 0
}

function beginQuiz(forceAll = false) {
  const pool = poolQuestions.value
  if (!pool.length) {
    notify('当前题型下没有题目')
    return
  }
  if (forceAll) quizMode.value = 'all'

  const picked =
    quizMode.value === 'all'
      ? [...pool]
      : shuffleList(pool).slice(0, Math.min(questionCount.value, pool.length))

  sessionQuestions.value = shuffleOptions.value
    ? picked.map(shuffleOpts)
    : picked.map((q) => ({ ...q, options: q.options ? [...q.options] : [] }))

  sessionAnswers.value = sessionQuestions.value.map(() => ({
    selected: [],
    shortAnswer: '',
    correct: null,
    revealed: false
  }))

  currentIdx.value = 0
  allAnswersShown.value = !maskAnswers.value
  stage.value = 'playing'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function backToSetup() {
  stage.value = 'setup'
}

function finishQuiz() {
  stage.value = 'result'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const activeQ = computed(() => sessionQuestions.value[currentIdx.value])
const activeAns = computed(() => sessionAnswers.value[currentIdx.value])

const answeredCount = computed(() =>
  sessionQuestions.value.filter((q, idx) => isAnswered(q, sessionAnswers.value[idx])).length
)

const progressPct = computed(() => {
  const total = sessionQuestions.value.length
  if (!total) return 0
  return (answeredCount.value / total) * 100
})

const score = computed(() => sessionAnswers.value.filter((a) => a.correct === true).length)

function typeLabel(t: QuestionType) {
  if (t === 'single') return '单选题'
  if (t === 'multiple') return '多选题'
  return '简答题'
}

function applyOptionToggle(q: QuizQuestion, ans: AnsItem, idx: number) {
  if (q.type === 'single') {
    ans.selected = ans.selected.includes(idx) ? [] : [idx]
  } else if (ans.selected.includes(idx)) {
    ans.selected = ans.selected.filter((i) => i !== idx)
  } else {
    ans.selected = [...ans.selected, idx]
  }
  evaluateObjective(q, ans)
}

function togglePagedOption(idx: number) {
  if (!activeQ.value || !activeAns.value) return
  applyOptionToggle(activeQ.value, activeAns.value, idx)
}

function toggleScrollOption(qIdx: number, oIdx: number) {
  const q = sessionQuestions.value[qIdx]
  const ans = sessionAnswers.value[qIdx]
  if (!q || !ans) return
  applyOptionToggle(q, ans, oIdx)
}

function setSelfAssess(qIdx: number, ok: boolean) {
  const ans = sessionAnswers.value[qIdx]
  if (!ans) return
  ans.correct = ok
}

function showAnswerFor(q: QuizQuestion, ans: AnsItem) {
  return allAnswersShown.value || ans.revealed || isAnswered(q, ans)
}

function toggleAllAnswers() {
  allAnswersShown.value = !allAnswersShown.value
  if (!allAnswersShown.value) {
    sessionAnswers.value.forEach((a) => {
      a.revealed = false
    })
  }
}

function pagedOptionClass(q: QuizQuestion, ans: AnsItem, idx: number) {
  const cls = ['opt-item']
  const picked = ans.selected.includes(idx)
  const right = Array.isArray(q.answer) ? q.answer : []
  if (showAnswerFor(q, ans) && picked) {
    cls.push(right.includes(idx) ? 'opt-ok' : 'opt-err')
  } else if (picked) {
    cls.push('opt-picked')
  }
  return cls
}

function answerCardClass(q: QuizQuestion, ans: AnsItem) {
  const cls = ['ans-card']
  if (q.type === 'short') {
    if (ans.correct === true) cls.push('ans-ok')
    else if (ans.correct === false) cls.push('ans-err')
    else if (isAnswered(q, ans)) cls.push('ans-warn')
  } else if (ans.selected.length) {
    cls.push(ans.correct ? 'ans-ok' : 'ans-err')
  }
  return cls
}

function answerCardTitle(q: QuizQuestion, ans: AnsItem) {
  if (q.type === 'short') {
    if (ans.correct === true) return '自评正确'
    if (ans.correct === false) return '自评错误'
    return '参考答案与解析'
  }
  if (!ans.selected.length) return '参考答案与解析'
  return ans.correct ? '回答正确' : '回答错误'
}

const okCount = computed(() => sessionAnswers.value.filter((a) => a.correct === true).length)
const errCount = computed(() => sessionAnswers.value.filter((a) => a.correct === false).length)
const pendingCount = computed(() => sessionAnswers.value.filter((a) => a.correct === null).length)
const accuracyPct = computed(() => {
  const t = sessionQuestions.value.length
  return t ? Math.round((okCount.value / t) * 100) : 0
})

const isSetupStage = computed(() => stage.value === 'setup')

const exportTargetQuestions = computed<QuizQuestion[]>(() => {
  if (!bankData.value) return []
  if (isSetupStage.value) {
    return bankData.value.questions
  }
  return sessionQuestions.value.length ? sessionQuestions.value : bankData.value.questions
})

const exportScopeLabel = computed(() => {
  return isSetupStage.value ? '全部题库' : '当前组卷'
})

function exportMarkdown() {
  if (!bankData.value) return
  const list = exportTargetQuestions.value
  const scopeText = exportScopeLabel.value
  const lines = [
    `# ${bankData.value.title}（${scopeText} · 共 ${list.length} 题）`,
    '',
    `> 导出时间：${new Date().toLocaleString('zh-CN')}`,
    ''
  ]

  list.forEach((q, idx) => {
    lines.push(`## ${idx + 1}. [${typeLabel(q.type)}] ${q.question}`, '')
    if (Array.isArray(q.options) && q.options.length) {
      q.options.forEach((opt, oIdx) => lines.push(`- ${LETTERS[oIdx]}. ${opt}`))
      lines.push('')
    }
    const ansText = Array.isArray(q.answer) ? q.answer.map((i) => LETTERS[i]).join('、') : q.answer
    lines.push(`**参考答案：** ${ansText}`, '', `**解析：** ${q.explanation}`, '')
  })

  const fileSuffix = isSetupStage.value ? '全部题库' : '组卷题目'
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${slugParam.value || bankData.value.id}_${fileSuffix}_${new Date().toISOString().slice(0, 10)}.md`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  notify(`已导出${scopeText}（${list.length} 题）Markdown`)
}

function exportPdf() {
  if (!bankData.value) return
  notify(`准备导出${exportScopeLabel.value}（${exportTargetQuestions.value.length} 题），请在打印窗口选择“另存为 PDF”`)
  setTimeout(() => window.print(), 150)
}
</script>

<style scoped lang="scss">
.quiz-play-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.panel-card {
  padding: 24px 28px;
}

.state-box {
  padding: 36px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.err-text {
  color: #cf222e;
  font-weight: 600;
}

.top-bar-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}

.sub-tag {
  display: inline-block;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--accent-color);
  background: var(--tag-bg);
  padding: 2px 10px;
  border-radius: 99px;
  margin-bottom: 8px;
}

.page-title {
  font-size: 1.45rem;
  font-weight: 700;
  margin-bottom: 6px;
}

.page-desc {
  color: var(--text-secondary);
  font-size: 0.92rem;
}

.stat-badges {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin: 16px 0 20px;

  span {
    font-size: 0.8rem;
    background: var(--bg-page);
    border: 1px solid var(--border-color);
    color: var(--text-secondary);
    padding: 3px 10px;
    border-radius: var(--radius-sm);
  }
}

.setup-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;

  label {
    font-size: 0.88rem;
    font-weight: 600;
  }

  select,
  input {
    height: 40px;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm);
    padding: 0 12px;
    background: var(--bg-card);
    color: var(--text-primary);
  }
}

.input-with-btn {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
}

.check-box {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-page);
  font-size: 0.88rem;
  cursor: pointer;
}

.action-center {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
  margin-top: 22px;
}

.btn-primary,
.btn-soft,
.btn-outline,
.btn-danger,
.btn-danger-solid {
  border-radius: var(--radius-sm);
  padding: 7px 14px;
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.18s ease;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.btn-primary {
  background: var(--accent-color);
  color: #fff;

  &:hover:not(:disabled) {
    background: var(--accent-hover);
  }
}

.btn-soft {
  background: var(--tag-bg);
  color: var(--accent-color);
  border-color: #d0d7de;
}

.btn-outline {
  background: var(--bg-card);
  color: var(--text-primary);
  border-color: var(--border-color);

  &:hover:not(:disabled) {
    background: var(--bg-page);
  }
}

.btn-danger {
  background: #fff5f5;
  color: #cf222e;
  border-color: #ffc2c2;
}

.btn-danger-solid {
  background: #cf222e;
  color: #fff;
}

.quiz-top-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding-bottom: 14px;
  margin-bottom: 14px;
  border-bottom: 1px solid var(--border-color);
}

.quiz-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.progress-title {
  font-weight: 700;
}

.muted-sm {
  font-size: 0.84rem;
  color: var(--text-muted);
}

.muted-link {
  font-size: 0.84rem;
  color: var(--text-secondary);

  &:hover {
    color: var(--accent-color);
  }
}

.btn-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.progress-bar-bg {
  height: 7px;
  background: var(--tag-bg);
  border-radius: 99px;
  overflow: hidden;
  margin-bottom: 20px;
}

.progress-bar-fg {
  height: 100%;
  background: var(--accent-color);
  transition: width 0.25s ease;
}

.q-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 8px;
}

.q-badge {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-sm);
  background: var(--accent-color);
  color: #fff;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.q-title-row {
  display: flex;
  align-items: baseline; // 题型标签与题目首行文字基线对齐
  gap: 8px;
  flex: 1;
  min-width: 0; // 避免长文本撑破 Flex 容器
}

.q-type-tag {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0; // 关键：禁止标签被长标题压缩换行
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--accent-color);
  background: var(--tag-bg);
  padding: 2px 8px;
  border-radius: 99px;
  line-height: 1.4;
}

.q-title {
  margin: 0;
  font-size: 1.14rem;
  font-weight: 700;
  line-height: 1.45;
  flex: 1;
  min-width: 0;
}

.q-tip {
  margin-bottom: 14px;
}

.option-stack {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.opt-item {
  width: 100%;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  cursor: pointer;

  &:hover {
    border-color: var(--accent-color);
    background: var(--bg-page);
  }

  &.opt-picked {
    border-color: var(--accent-color);
    background: #f0f6ff;
  }

  &.opt-ok {
    border-color: #1a7f37;
    background: #dafbe1;
  }

  &.opt-err {
    border-color: #cf222e;
    background: #ffebe9;
  }
}

.opt-key {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--tag-bg);
  font-size: 0.82rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.opt-val {
  flex: 1;
  font-size: 0.94rem;
}

.mark-ok {
  color: #1a7f37;
  font-weight: 700;
}

.mark-err {
  color: #cf222e;
  font-weight: 700;
}

.short-box {
  width: 100%;
  min-height: 110px;
  padding: 12px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  resize: vertical;
  font-size: 0.94rem;
}

.answer-area {
  margin-top: 16px;
}

.mask-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 14px 16px;
  border: 1px dashed var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-page);
  color: var(--text-secondary);
  font-size: 0.88rem;
}

.ans-card {
  padding: 16px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-page);

  &.ans-ok {
    border-color: #82e0a0;
    background: #f2fbf4;
  }

  &.ans-err {
    border-color: #ff9fa3;
    background: #fff6f6;
  }

  &.ans-warn {
    border-color: #eac54f;
    background: #fffcf0;
  }
}

.ans-head {
  font-weight: 700;
  margin-bottom: 6px;
}

.ans-row {
  font-size: 0.9rem;
  margin: 4px 0;
}

.ans-pre {
  white-space: pre-wrap;
  font-size: 0.9rem;
  margin-bottom: 6px;
}

.ans-exp {
  margin-top: 8px;
  font-size: 0.86rem;
  color: var(--text-secondary);
}

.self-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--border-color);
}

.num-nav-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px dashed var(--border-color);
}

.num-chip {
  min-width: 32px;
  height: 32px;
  padding: 0 8px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  color: var(--text-secondary);
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;

  &.submitted {
    background: var(--tag-bg);
    color: var(--text-primary);
  }

  &.active {
    background: var(--accent-color);
    border-color: var(--accent-color);
    color: #fff;
  }
}

.q-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  flex-wrap: wrap;
}

.scroll-mode-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.scroll-card {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  background: var(--bg-card);
}

.scroll-card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
}

.scroll-footer-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}

.result-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.center-box {
  text-align: center;
}

.score-circle {
  width: 132px;
  height: 132px;
  margin: 16px auto;
  border-radius: 50%;
  display: grid;
  place-items: center;
  position: relative;
  background: conic-gradient(var(--accent-color) calc(var(--pct) * 1%), var(--tag-bg) 0);

  &::before {
    content: '';
    position: absolute;
    inset: 10px;
    border-radius: 50%;
    background: var(--bg-card);
  }
}

.score-inner {
  position: relative;
  z-index: 1;
}

.score-big {
  font-size: 1.75rem;
  font-weight: 800;
  color: var(--accent-color);
  line-height: 1.1;
}

.stats-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin: 18px 0;

  @media (max-width: 640px) {
    grid-template-columns: repeat(2, 1fr);
  }
}

.stat-cell {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  padding: 14px 10px;
  background: var(--bg-page);
}

.val-ok { font-size: 1.35rem; font-weight: 800; color: #1a7f37; }
.val-err { font-size: 1.35rem; font-weight: 800; color: #cf222e; }
.val-warn { font-size: 1.35rem; font-weight: 800; color: #9a6700; }
.val-accent { font-size: 1.35rem; font-weight: 800; color: var(--accent-color); }

.border-ok { border-left: 4px solid #1a7f37; }
.border-err { border-left: 4px solid #cf222e; }
.border-warn { border-left: 4px solid #9a6700; }

.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--text-primary);
  color: #fff;
  padding: 9px 18px;
  border-radius: 99px;
  font-size: 0.86rem;
  z-index: 200;
}
</style>