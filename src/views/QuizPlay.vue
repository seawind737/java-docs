<template>
  <div class="quiz-play-page">
    <div v-if="loading" class="paper-card state-box">
      <div class="loader-ring" aria-hidden="true"></div>
      <p class="state-title">正在加载题库数据...</p>
    </div>

    <div v-else-if="loadError" class="paper-card state-box">
      <p class="err-text">{{ loadError }}</p>
      <router-link to="/quiz" class="btn-outline">返回题库首页</router-link>
    </div>

    <template v-else-if="bankData">
      <!-- 1. 组卷设置阶段（导出全部题库） -->
      <Transition name="stage-fade" mode="out-in">
        <section v-if="stage === 'setup'" key="setup" class="paper-card panel-card">
          <div class="top-bar-row">
            <div>
              <div class="meta-eyebrow">
                <span class="sub-tag">{{ menuMeta?.categoryLabel || bankData.category }}</span>
                <span class="bank-slug-chip">{{ slugParam }}</span>
              </div>
              <h1 class="page-title">{{ bankData.title }}</h1>
              <p class="page-desc">
                {{ menuMeta?.description || '配置出题方式与题型后开始练习。' }}
              </p>
            </div>
            <router-link to="/quiz" class="btn-outline">← 返回题库列表</router-link>
          </div>

          <div class="stat-badges">
            <span class="stat-pill total">题库总量 · {{ bankData.questions.length }} 题</span>
            <span class="stat-pill">单选 {{ countByType('single') }} 题</span>
            <span class="stat-pill">多选 {{ countByType('multiple') }} 题</span>
            <span class="stat-pill">简答 {{ countByType('short') }} 题</span>
          </div>

          <!-- 快捷组卷预设 -->
          <div class="preset-bar">
            <span class="preset-label">快捷预设：</span>
            <button type="button" class="preset-chip" @click="applyPreset('all-10')">
              全题型 10 题速练
            </button>
            <button type="button" class="preset-chip" @click="applyPreset('objective-20')">
              仅单/多选 20 题
            </button>
            <button type="button" class="preset-chip" @click="applyPreset('short-only')">
              专攻简答题
            </button>
            <button type="button" class="preset-chip" @click="applyPreset('full-bank')">
              顺序刷完全部
            </button>
          </div>

          <div class="setup-grid">
            <div class="field">
              <label for="quizMode">出题模式</label>
              <select id="quizMode" v-model="quizMode" class="control-input" @change="clampCount">
                <option value="random">随机抽题</option>
                <option value="all">全部题目</option>
              </select>
            </div>

            <div class="field">
              <div class="label-row">
                <label for="questionCount">随机题目数量</label>
                <span class="range-hint">可选 1 ~ {{ Math.max(1, poolQuestions.length) }}</span>
              </div>
              <div class="input-with-btn">
                <input
                  id="questionCount"
                  v-model.number="questionCount"
                  type="number"
                  class="control-input"
                  min="1"
                  :max="Math.max(1, poolQuestions.length)"
                  :disabled="quizMode === 'all'"
                  @change="clampCount"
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
              <input
                v-if="quizMode === 'random' && poolQuestions.length > 1"
                v-model.number="questionCount"
                type="range"
                class="count-slider"
                min="1"
                :max="poolQuestions.length"
              />
            </div>

            <div ref="typeDropdownRef" class="field multi-select-field">
              <label for="questionTypeBtn">题目类型</label>
              <button
                id="questionTypeBtn"
                type="button"
                class="multi-select-trigger"
                :aria-expanded="typeDropdownOpen"
                @click="typeDropdownOpen = !typeDropdownOpen"
              >
                <span class="trigger-text">{{ selectedTypesLabel }}</span>
                <span class="trigger-arrow" :class="{ open: typeDropdownOpen }">▾</span>
              </button>

              <Transition name="dropdown-pop">
                <div v-if="typeDropdownOpen" class="multi-select-menu">
                  <div class="menu-actions">
                    <button type="button" class="menu-link-btn" @click="selectAllTypes">
                      全选
                    </button>
                    <button type="button" class="menu-link-btn" @click="selectObjectiveTypes">
                      仅客观题
                    </button>
                  </div>
                  <label
                    v-for="item in TYPE_OPTIONS"
                    :key="item.value"
                    class="multi-select-option"
                  >
                    <input
                      type="checkbox"
                      :checked="selectedTypes.includes(item.value)"
                      @change="toggleQuestionType(item.value)"
                    />
                    <span>{{ item.label }}（{{ countByType(item.value) }} 题）</span>
                  </label>
                </div>
              </Transition>
            </div>

            <div class="field">
              <label for="layoutMode">答题布局</label>
              <select id="layoutMode" v-model="layoutMode" class="control-input">
                <option value="paged">逐题模式</option>
                <option value="scroll">全页滚动模式</option>
              </select>
            </div>

            <label class="check-box" :class="{ checked: shuffleOptions }">
              <input v-model="shuffleOptions" type="checkbox" />
              <div>
                <div class="check-title">选择题选项随机乱序</div>
                <div class="check-sub">打乱 A/B/C/D 顺序，避免死记字母</div>
              </div>
            </label>

            <label class="check-box" :class="{ checked: maskAnswers }">
              <input v-model="maskAnswers" type="checkbox" />
              <div>
                <div class="check-title">默认屏蔽答案</div>
                <div class="check-sub">先独立作答再展开核对，提升记忆效果</div>
              </div>
            </label>
          </div>

          <div class="action-center">
            <button type="button" class="btn-primary btn-lg" @click="beginQuiz(false)">
              开始答题（{{ effectiveStartCount }} 题）
            </button>
            <button type="button" class="btn-outline" @click="exportMarkdown">导出全部 MD</button>
            <button type="button" class="btn-outline" @click="exportPdf">导出全部 PDF</button>
          </div>
        </section>

        <!-- 2. 答题阶段（导出当前组卷题目） -->
        <section v-else-if="stage === 'playing'" key="playing" class="paper-card panel-card">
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
                {{ bankData.title }}
                <span class="progress-badge">
                  第 {{ currentIdx + 1 }} / {{ sessionQuestions.length }} 题
                </span>
              </div>
              <div class="muted-sm">
                已作答 <strong>{{ answeredCount }}</strong> / {{ sessionQuestions.length }} 题 ·
                客观题当前得分：<strong>{{ score }}</strong>
              </div>
            </div>
            <div class="header-right-tools">
              <span v-if="layoutMode === 'paged'" class="shortcut-hint">
                快捷键：←/→ 切题 · 1-6 选项
              </span>
              <router-link to="/quiz" class="muted-link">返回题库列表</router-link>
            </div>
          </div>

          <div class="progress-bar-bg">
            <div class="progress-bar-fg" :style="{ width: `${progressPct}%` }"></div>
          </div>

          <!-- 逐题模式 -->
          <div v-if="layoutMode === 'paged' && activeQ && activeAns" :key="currentIdx" class="q-stage-anim">
            <div class="q-head">
              <span class="q-badge">{{ currentIdx + 1 }}</span>
              <div class="q-title-row">
                <span :class="['q-type-tag', `type-${activeQ.type}`]">
                  {{ typeLabel(activeQ.type) }}
                </span>
                <h2 class="q-title">{{ activeQ.question }}</h2>
              </div>
            </div>

            <p class="muted-sm q-tip">
              {{
                activeQ.type === 'single'
                  ? '单选：点击选项记录作答，点击“显示本题答案”核对正误'
                  : activeQ.type === 'multiple'
                    ? '多选：可勾选多个选项，点击“显示本题答案”核对正误'
                    : '简答：输入非空内容即视为已作答，核对后可自主评分'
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
                  v-if="showAnswerFor(activeAns) && Array.isArray(activeQ.answer) && activeQ.answer.includes(idx)"
                  class="mark-ok"
                >✓</span>
                <span
                  v-else-if="showAnswerFor(activeAns) && activeAns.selected.includes(idx)"
                  class="mark-err"
                >✕</span>
              </button>
            </div>
            <div v-else>
              <textarea
                v-model="activeAns.shortAnswer"
                class="short-box"
                placeholder="在此输入你的作答要点，输入非空内容即视为已作答..."
              ></textarea>
            </div>

            <div class="answer-area">
              <div v-if="!showAnswerFor(activeAns)" class="mask-card">
                <span>答案已屏蔽，完成作答后点击右侧核对答案与解析。</span>
                <button type="button" class="btn-soft" @click="revealQuestionAnswer(activeQ, activeAns)">
                  显示本题答案
                </button>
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
                    你的答案：<strong>{{ activeAns.selected.length ? activeAns.selected.map((i) => LETTERS[i]).join('、') : '未作答' }}</strong>
                  </div>
                  <div class="ans-row">
                    正确答案：<strong>{{ Array.isArray(activeQ.answer) ? activeQ.answer.map((i) => LETTERS[i]).join('、') : '' }}</strong>
                  </div>
                  <div class="ans-exp">解析：{{ activeQ.explanation }}</div>
                </template>
              </div>
            </div>

            <!-- 题号快速跳转 -->
            <div class="num-nav-bar" aria-label="题目跳转">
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
                <div class="q-title-row">
                  <span :class="['q-type-tag', `type-${q.type}`]">{{ typeLabel(q.type) }}</span>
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
                    v-if="showAnswerFor(sessionAnswers[idx]) && Array.isArray(q.answer) && q.answer.includes(oIdx)"
                    class="mark-ok"
                  >✓</span>
                  <span
                    v-else-if="showAnswerFor(sessionAnswers[idx]) && sessionAnswers[idx].selected.includes(oIdx)"
                    class="mark-err"
                  >✕</span>
                </button>
              </div>
              <div v-else>
                <textarea
                  v-model="sessionAnswers[idx].shortAnswer"
                  class="short-box"
                  placeholder="在此输入你的作答要点，输入非空内容即视为已作答..."
                ></textarea>
              </div>

              <div class="answer-area">
                <div v-if="!showAnswerFor(sessionAnswers[idx])" class="mask-card">
                  <span>答案已屏蔽</span>
                  <button
                    type="button"
                    class="btn-soft"
                    @click="revealQuestionAnswer(q, sessionAnswers[idx])"
                  >
                    显示本题答案
                  </button>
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
                      你的答案：<strong>{{ sessionAnswers[idx].selected.length ? sessionAnswers[idx].selected.map((i) => LETTERS[i]).join('、') : '未作答' }}</strong>
                    </div>
                    <div class="ans-row">
                      正确答案：<strong>{{ Array.isArray(q.answer) ? q.answer.map((i) => LETTERS[i]).join('、') : '' }}</strong>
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
        <section v-else key="result" class="result-stack">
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
                <div class="muted-sm">已得分题数</div>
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

            <!-- 结果复盘筛选 -->
            <div class="review-filter-bar">
              <button
                type="button"
                :class="['filter-tab', { active: resultFilter === 'all' }]"
                @click="resultFilter = 'all'"
              >
                全部题目（{{ sessionQuestions.length }}）
              </button>
              <button
                type="button"
                :class="['filter-tab', { active: resultFilter === 'wrongOrPending' }]"
                @click="resultFilter = 'wrongOrPending'"
              >
                错题与待自评（{{ errCount + pendingCount }}）
              </button>
            </div>

            <div class="action-center">
              <button type="button" class="btn-primary" @click="beginQuiz(false)">再练一组</button>
              <button type="button" class="btn-outline" @click="backToSetup">返回组卷设置</button>
              <router-link to="/quiz" class="btn-outline">返回题库首页</router-link>
            </div>
          </div>

          <article
            v-for="entry in displayedResultEntries"
            :key="`sum-${entry.q.id}-${entry.idx}`"
            :class="[
              'paper-card panel-card result-item-card',
              entry.ans.correct === true
                ? 'border-ok'
                : entry.ans.correct === false
                  ? 'border-err'
                  : 'border-warn'
            ]"
          >
            <div class="result-item-head">
              <div class="q-title">{{ entry.idx + 1 }}. [{{ typeLabel(entry.q.type) }}] {{ entry.q.question }}</div>
              <span
                :class="[
                  'status-badge',
                  entry.ans.correct === true
                    ? 'badge-ok'
                    : entry.ans.correct === false
                      ? 'badge-err'
                      : 'badge-warn'
                ]"
              >
                {{
                  entry.ans.correct === true
                    ? '正确'
                    : entry.ans.correct === false
                      ? '错误'
                      : '未作答/待自评'
                }}
              </span>
            </div>

            <template v-if="entry.q.type === 'short'">
              <div class="ans-row">你的答案：</div>
              <div class="ans-pre">{{ entry.ans.shortAnswer.trim() || '未作答' }}</div>
              <div class="ans-row">参考答案：</div>
              <div class="ans-pre">{{ entry.q.answer }}</div>
            </template>
            <template v-else>
              <div class="ans-row">
                你的答案：<strong>{{ entry.ans.selected.length ? entry.ans.selected.map((i) => LETTERS[i]).join('、') : '未作答' }}</strong>
              </div>
              <div class="ans-row">
                正确答案：<strong>{{ Array.isArray(entry.q.answer) ? entry.q.answer.map((i) => LETTERS[i]).join('、') : '' }}</strong>
              </div>
            </template>
            <div class="ans-exp">解析：{{ entry.q.explanation }}</div>
          </article>
        </section>
      </Transition>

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

    <Transition name="toast-pop">
      <div v-if="toast" class="toast" role="status">{{ toast }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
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

const TYPE_OPTIONS: { value: QuestionType; label: string }[] = [
  { value: 'single', label: '单选题' },
  { value: 'multiple', label: '多选题' },
  { value: 'short', label: '简答题' }
]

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
const selectedTypes = ref<QuestionType[]>(['single', 'multiple', 'short'])
const typeDropdownOpen = ref<boolean>(false)
const typeDropdownRef = ref<HTMLElement | null>(null)
const layoutMode = ref<'paged' | 'scroll'>('paged')
const shuffleOptions = ref<boolean>(true)
const maskAnswers = ref<boolean>(true)

// 会话与结果复盘状态
const sessionQuestions = ref<QuizQuestion[]>([])
const sessionAnswers = ref<AnsItem[]>([])
const currentIdx = ref<number>(0)
const allAnswersShown = ref<boolean>(false)
const resultFilter = ref<'all' | 'wrongOrPending'>('all')
const toast = ref<string>('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

function notify(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = ''
  }, 2200)
}

function handleDocumentClick(e: MouseEvent) {
  if (!typeDropdownOpen.value) return
  const target = e.target as Node | null
  if (typeDropdownRef.value && target && !typeDropdownRef.value.contains(target)) {
    typeDropdownOpen.value = false
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (stage.value !== 'playing' || layoutMode.value !== 'paged') return
  const activeTag = (document.activeElement?.tagName || '').toLowerCase()
  const isEditable =
    activeTag === 'input' ||
    activeTag === 'textarea' ||
    activeTag === 'select' ||
    (document.activeElement as HTMLElement | null)?.isContentEditable

  if (isEditable) return

  if (e.key === 'ArrowLeft' && currentIdx.value > 0) {
    e.preventDefault()
    currentIdx.value--
  } else if (e.key === 'ArrowRight' && currentIdx.value < sessionQuestions.value.length - 1) {
    e.preventDefault()
    currentIdx.value++
  } else if (/^[1-6]$/.test(e.key) && activeQ.value && activeQ.value.type !== 'short') {
    const idx = Number(e.key) - 1
    const opts = activeQ.value.options || []
    if (idx < opts.length) {
      e.preventDefault()
      togglePagedOption(idx)
    }
  }
}

async function initBank() {
  loading.value = true
  loadError.value = ''
  stage.value = 'setup'
  resultFilter.value = 'all'
  sessionQuestions.value = []
  sessionAnswers.value = []
  currentIdx.value = 0
  typeDropdownOpen.value = false

  try {
    const data = await loadQuizBankData(categoryParam.value, slugParam.value)
    bankData.value = data
    selectedTypes.value = ['single', 'multiple', 'short']
    questionCount.value = Math.min(10, Math.max(1, data.questions.length))
  } catch (err) {
    loadError.value = err instanceof Error ? err.message : '题库加载失败'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
  window.addEventListener('keydown', handleKeydown)
  initBank()
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
  window.removeEventListener('keydown', handleKeydown)
  if (toastTimer) clearTimeout(toastTimer)
})

watch([categoryParam, slugParam], initBank)

function countByType(t: QuestionType) {
  if (!bankData.value) return 0
  return bankData.value.questions.filter((q) => q.type === t).length
}

const selectedTypesLabel = computed(() => {
  if (selectedTypes.value.length === TYPE_OPTIONS.length) {
    return '全部题型（单选、多选、简答）'
  }
  return TYPE_OPTIONS.filter((item) => selectedTypes.value.includes(item.value))
    .map((item) => item.label)
    .join('、')
})

function toggleQuestionType(t: QuestionType) {
  if (selectedTypes.value.includes(t)) {
    if (selectedTypes.value.length === 1) {
      notify('至少保留一种题目类型')
      return
    }
    selectedTypes.value = selectedTypes.value.filter((item) => item !== t)
  } else {
    selectedTypes.value = [...selectedTypes.value, t]
  }
  clampCount()
}

function selectAllTypes() {
  selectedTypes.value = ['single', 'multiple', 'short']
  clampCount()
}

function selectObjectiveTypes() {
  const objTypes: QuestionType[] = ['single', 'multiple']
  const available = objTypes.filter((t) => countByType(t) > 0)
  if (!available.length) {
    notify('当前题库暂无单选/多选题')
    return
  }
  selectedTypes.value = available
  clampCount()
}

const poolQuestions = computed(() => {
  if (!bankData.value) return []
  const allowed = new Set(selectedTypes.value)
  return bankData.value.questions.filter((q) => allowed.has(q.type))
})

function clampCount() {
  const max = Math.max(1, poolQuestions.value.length)
  if (questionCount.value > max) questionCount.value = max
  if (questionCount.value < 1) questionCount.value = 1
}

const effectiveStartCount = computed(() => {
  if (quizMode.value === 'all') return poolQuestions.value.length
  return Math.min(questionCount.value || 1, poolQuestions.value.length)
})

function applyPreset(preset: 'all-10' | 'objective-20' | 'short-only' | 'full-bank') {
  if (!bankData.value) return
  if (preset === 'all-10') {
    selectedTypes.value = ['single', 'multiple', 'short']
    quizMode.value = 'random'
    questionCount.value = Math.min(10, Math.max(1, poolQuestions.value.length))
  } else if (preset === 'objective-20') {
    const obj = (['single', 'multiple'] as QuestionType[]).filter((t) => countByType(t) > 0)
    selectedTypes.value = obj.length ? obj : ['single', 'multiple', 'short']
    quizMode.value = 'random'
    questionCount.value = Math.min(20, Math.max(1, poolQuestions.value.length))
  } else if (preset === 'short-only') {
    if (countByType('short') === 0) {
      notify('当前题库暂无简答题')
      return
    }
    selectedTypes.value = ['short']
    quizMode.value = 'random'
    questionCount.value = Math.min(10, countByType('short'))
  } else if (preset === 'full-bank') {
    selectedTypes.value = ['single', 'multiple', 'short']
    quizMode.value = 'all'
  }
  clampCount()
  notify('已应用组卷预设')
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
    answer: shuffled
      .map((p, newIdx) => (ans.includes(p.oldIndex) ? newIdx : -1))
      .filter((i) => i >= 0)
      .sort((a, b) => a - b)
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
  typeDropdownOpen.value = false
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
  resultFilter.value = 'all'
  allAnswersShown.value = !maskAnswers.value
  stage.value = 'playing'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function backToSetup() {
  stage.value = 'setup'
}

function finishQuiz() {
  sessionQuestions.value.forEach((q, idx) => {
    const ans = sessionAnswers.value[idx]
    if (!ans) return
    evaluateObjective(q, ans)
    ans.revealed = true
  })
  resultFilter.value = 'all'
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

const score = computed(() =>
  sessionAnswers.value.filter(
    (a, idx) => showAnswerFor(a) && sessionQuestions.value[idx]?.type !== 'short' && a.correct === true
  ).length
)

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
    ans.selected = [...ans.selected, idx].sort((a, b) => a - b)
  }

  if (allAnswersShown.value) {
    evaluateObjective(q, ans)
  } else {
    ans.revealed = false
    ans.correct = null
  }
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

function revealQuestionAnswer(q: QuizQuestion, ans: AnsItem) {
  evaluateObjective(q, ans)
  ans.revealed = true
}

function setSelfAssess(qIdx: number, ok: boolean) {
  const ans = sessionAnswers.value[qIdx]
  if (!ans) return
  ans.correct = ok
}

function showAnswerFor(ans: AnsItem) {
  return allAnswersShown.value || ans.revealed
}

function toggleAllAnswers() {
  allAnswersShown.value = !allAnswersShown.value
  if (allAnswersShown.value) {
    sessionQuestions.value.forEach((q, idx) => {
      const ans = sessionAnswers.value[idx]
      if (ans) evaluateObjective(q, ans)
    })
  } else {
    sessionAnswers.value.forEach((a) => {
      a.revealed = false
    })
  }
}

function pagedOptionClass(q: QuizQuestion, ans: AnsItem, idx: number) {
  const cls = ['opt-item']
  const picked = ans.selected.includes(idx)
  const right = Array.isArray(q.answer) ? q.answer : []
  if (showAnswerFor(ans) && picked) {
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

const displayedResultEntries = computed(() =>
  sessionQuestions.value
    .map((q, idx) => ({ q, idx, ans: sessionAnswers.value[idx] }))
    .filter((entry) => {
      if (!entry.ans) return false
      if (resultFilter.value === 'wrongOrPending') {
        return entry.ans.correct !== true
      }
      return true
    })
)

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
  padding: 26px 30px;
  border-radius: var(--radius-md, 12px);
}

.state-box {
  padding: 44px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.loader-ring {
  width: 28px;
  height: 28px;
  border: 3px solid var(--tag-bg);
  border-top-color: var(--accent-color);
  border-radius: 50%;
  animation: spin 0.75s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.state-title {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.92rem;
}

.err-text {
  color: #cf222e;
  font-weight: 600;
  margin: 0;
}

/* 过渡动画 */
.stage-fade-enter-active,
.stage-fade-leave-active {
  transition: opacity 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.stage-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.stage-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.q-stage-anim {
  animation: qFadeIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes qFadeIn {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.dropdown-pop-enter-active,
.dropdown-pop-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.dropdown-pop-enter-from,
.dropdown-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.toast-pop-enter-active,
.toast-pop-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.toast-pop-enter-from,
.toast-pop-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}

/* 头部与元数据 */
.top-bar-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}

.meta-eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.sub-tag {
  display: inline-block;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--accent-color);
  background: var(--tag-bg);
  padding: 2px 10px;
  border-radius: 99px;
}

.bank-slug-chip {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.74rem;
  color: var(--text-muted);
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  padding: 2px 8px;
  border-radius: 6px;
}

.page-title {
  font-size: 1.48rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  margin: 0 0 6px;
}

.page-desc {
  color: var(--text-secondary);
  font-size: 0.92rem;
  line-height: 1.5;
  margin: 0;
}

.stat-badges {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin: 16px 0 12px;

  .stat-pill {
    font-size: 0.8rem;
    background: var(--bg-page);
    border: 1px solid var(--border-color);
    color: var(--text-secondary);
    padding: 4px 11px;
    border-radius: var(--radius-sm);

    &.total {
      color: var(--accent-color);
      background: var(--tag-bg);
      border-color: color-mix(in srgb, var(--accent-color) 24%, transparent);
      font-weight: 600;
    }
  }
}

/* 快捷组卷预设 */
.preset-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 18px;
  padding: 10px 12px;
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
}

.preset-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.preset-chip {
  border: 1px solid var(--border-color);
  background: var(--bg-card);
  color: var(--text-secondary);
  font-size: 0.78rem;
  font-weight: 500;
  padding: 4px 10px;
  border-radius: 99px;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: var(--accent-color);
    color: var(--accent-color);
    background: var(--tag-bg);
  }
}

/* 组卷表单 */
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
}

.label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.range-hint {
  font-size: 0.76rem;
  color: var(--text-muted);
}

.control-input {
  height: 40px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  padding: 0 12px;
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 0.9rem;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;

  &:focus {
    outline: none;
    border-color: var(--accent-color);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-color) 14%, transparent);
  }

  &:disabled {
    opacity: 0.55;
    background: var(--bg-page);
  }
}

.count-slider {
  width: 100%;
  accent-color: var(--accent-color);
  cursor: pointer;
  margin-top: 2px;
}

.multi-select-field {
  position: relative;
}

.multi-select-trigger {
  height: 40px;
  width: 100%;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  padding: 0 12px;
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 0.88rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.16s ease;

  &:hover,
  &:focus-visible {
    border-color: var(--accent-color);
    outline: none;
  }
}

.trigger-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trigger-arrow {
  flex-shrink: 0;
  font-size: 0.85rem;
  color: var(--text-secondary);
  transition: transform 0.16s ease;

  &.open {
    transform: rotate(180deg);
  }
}

.multi-select-menu {
  position: absolute;
  top: calc(100% + 5px);
  left: 0;
  right: 0;
  z-index: 30;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.1);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.menu-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 2px 6px 6px;
  border-bottom: 1px solid var(--border-color);
  margin-bottom: 4px;
}

.menu-link-btn {
  border: none;
  background: transparent;
  color: var(--accent-color);
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  padding: 2px 4px;

  &:hover {
    text-decoration: underline;
  }
}

.multi-select-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  font-size: 0.88rem;
  font-weight: 500;
  cursor: pointer;

  &:hover {
    background: var(--bg-page);
  }

  input[type='checkbox'] {
    width: 15px;
    height: 15px;
    margin: 0;
    padding: 0;
    accent-color: var(--accent-color);
  }
}

.input-with-btn {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
}

.check-box {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-page);
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;

  &:hover {
    border-color: color-mix(in srgb, var(--accent-color) 45%, var(--border-color));
  }

  &.checked {
    border-color: color-mix(in srgb, var(--accent-color) 38%, var(--border-color));
    background: color-mix(in srgb, var(--accent-color) 4%, var(--bg-page));
  }

  input[type='checkbox'] {
    margin-top: 3px;
    accent-color: var(--accent-color);
    cursor: pointer;
  }
}

.check-title {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-primary);
}

.check-sub {
  font-size: 0.76rem;
  color: var(--text-muted);
  margin-top: 2px;
}

.action-center {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: center;
  margin-top: 24px;
}

.btn-primary,
.btn-soft,
.btn-outline,
.btn-danger,
.btn-danger-solid {
  border-radius: var(--radius-sm);
  padding: 8px 15px;
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  transition: all 0.16s ease;

  &:active:not(:disabled) {
    transform: scale(0.98);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.btn-lg {
  padding: 10px 22px;
  font-size: 0.92rem;
}

.btn-primary {
  background: var(--accent-color);
  color: #fff;
  box-shadow: 0 2px 6px color-mix(in srgb, var(--accent-color) 24%, transparent);

  &:hover:not(:disabled) {
    background: var(--accent-hover);
  }
}

.btn-soft {
  background: var(--tag-bg);
  color: var(--accent-color);
  border-color: color-mix(in srgb, var(--accent-color) 24%, var(--border-color));

  &:hover:not(:disabled) {
    border-color: var(--accent-color);
  }
}

.btn-outline {
  background: var(--bg-card);
  color: var(--text-primary);
  border-color: var(--border-color);

  &:hover:not(:disabled) {
    background: var(--bg-page);
    border-color: color-mix(in srgb, var(--accent-color) 35%, var(--border-color));
  }
}

.btn-danger {
  background: #fff5f5;
  color: #cf222e;
  border-color: #ffc2c2;

  &:hover:not(:disabled) {
    background: #ffe8e8;
  }
}

.btn-danger-solid {
  background: #cf222e;
  color: #fff;
}

/* 答题区 */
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
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-weight: 700;
  margin-bottom: 4px;
}

.progress-badge {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--accent-color);
  background: var(--tag-bg);
  padding: 2px 9px;
  border-radius: 99px;
}

.header-right-tools {
  display: flex;
  align-items: center;
  gap: 12px;
}

.shortcut-hint {
  font-size: 0.75rem;
  color: var(--text-muted);
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  padding: 3px 8px;
  border-radius: 6px;

  @media (max-width: 768px) {
    display: none;
  }
}

.muted-sm {
  font-size: 0.84rem;
  color: var(--text-muted);
}

.muted-link {
  font-size: 0.84rem;
  color: var(--text-secondary);
  text-decoration: none;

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
  height: 8px;
  background: var(--tag-bg);
  border-radius: 99px;
  overflow: hidden;
  margin-bottom: 20px;
}

.progress-bar-fg {
  height: 100%;
  background: linear-gradient(
    90deg,
    var(--accent-color),
    color-mix(in srgb, var(--accent-color) 72%, #38bdf8)
  );
  border-radius: 99px;
  transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1);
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
  font-size: 0.9rem;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.q-title-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  flex: 1;
  min-width: 0;
}

.q-type-tag {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--accent-color);
  background: var(--tag-bg);
  padding: 2px 9px;
  border-radius: 99px;
  line-height: 1.4;

  &.type-multiple {
    color: #7c3aed;
    background: rgba(124, 58, 237, 0.11);
  }

  &.type-short {
    color: #0284c7;
    background: rgba(2, 132, 199, 0.11);
  }
}

.q-title {
  margin: 0;
  font-size: 1.14rem;
  font-weight: 700;
  line-height: 1.48;
  flex: 1;
  min-width: 220px;
}

.q-tip {
  margin: 0 0 14px;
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
  padding: 13px 15px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  color: var(--text-primary);
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.14s ease;

  &:hover {
    border-color: var(--accent-color);
    background: var(--bg-page);
    transform: translateX(2px);
  }

  &.opt-picked {
    border-color: var(--accent-color);
    background: color-mix(in srgb, var(--accent-color) 8%, var(--bg-card));

    .opt-key {
      background: var(--accent-color);
      color: #fff;
    }
  }

  &.opt-ok {
    border-color: #1a7f37;
    background: #dafbe1;

    .opt-key {
      background: #1a7f37;
      color: #fff;
    }
  }

  &.opt-err {
    border-color: #cf222e;
    background: #ffebe9;

    .opt-key {
      background: #cf222e;
      color: #fff;
    }
  }
}

.opt-key {
  width: 25px;
  height: 25px;
  border-radius: 50%;
  background: var(--tag-bg);
  font-size: 0.82rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.opt-val {
  flex: 1;
  font-size: 0.94rem;
  line-height: 1.45;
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
  min-height: 116px;
  padding: 12px 14px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  color: var(--text-primary);
  resize: vertical;
  font-size: 0.94rem;
  line-height: 1.5;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;

  &:focus {
    outline: none;
    border-color: var(--accent-color);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-color) 14%, transparent);
  }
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
  padding: 16px 18px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-page);
  animation: qFadeIn 0.18s ease;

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
  line-height: 1.5;
  margin-bottom: 6px;
}

.ans-exp {
  margin-top: 8px;
  font-size: 0.86rem;
  line-height: 1.5;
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
  transition: all 0.14s ease;

  &:hover {
    border-color: var(--accent-color);
    color: var(--accent-color);
  }

  &.submitted {
    background: var(--tag-bg);
    color: var(--accent-color);
    border-color: color-mix(in srgb, var(--accent-color) 28%, var(--border-color));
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

.scroll-footer-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 12px;
  border-top: 1px solid var(--border-color);
}

/* 结果页 */
.result-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.center-box {
  text-align: center;
}

.score-circle {
  width: 136px;
  height: 136px;
  margin: 18px auto;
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

.review-filter-bar {
  display: inline-flex;
  gap: 6px;
  padding: 4px;
  background: var(--bg-page);
  border: 1px solid var(--border-color);
  border-radius: 99px;
  margin-bottom: 6px;
}

.filter-tab {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.8rem;
  font-weight: 600;
  padding: 5px 14px;
  border-radius: 99px;
  cursor: pointer;
  transition: all 0.15s ease;

  &.active {
    background: var(--accent-color);
    color: #fff;
  }
}

.result-item-card {
  text-align: left;
}

.result-item-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 8px;
}

.status-badge {
  flex-shrink: 0;
  font-size: 0.76rem;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 99px;

  &.badge-ok {
    color: #1a7f37;
    background: #dafbe1;
  }

  &.badge-err {
    color: #cf222e;
    background: #ffebe9;
  }

  &.badge-warn {
    color: #9a6700;
    background: #fff8c5;
  }
}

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
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.16);
  z-index: 200;
}

@media (max-width: 640px) {
  .panel-card {
    padding: 18px 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stage-fade-enter-active,
  .stage-fade-leave-active,
  .q-stage-anim,
  .dropdown-pop-enter-active,
  .dropdown-pop-leave-active,
  .toast-pop-enter-active,
  .toast-pop-leave-active,
  .loader-ring,
  .progress-bar-fg,
  .opt-item,
  .btn-primary,
  .btn-soft,
  .btn-outline {
    animation: none !important;
    transition: none !important;
  }
}
</style>