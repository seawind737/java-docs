# Java Docs（技术文档与刷题练习平台）

基于 **Vue 3 + TypeScript + Vite + Vue Router + SCSS** 构建的技术文档与交互式刷题应用，支持文章浏览、多分类题库筛选、自定义组卷、即时作答反馈、简答题自评以及 Markdown / PDF 导出。

---

## 目录结构

```text
├── public/                 # 静态公共资源
├── src/
│   ├── assets/             # 静态资源文件
│   ├── components/
│   │   ├── Footer.vue      # 页脚组件
│   │   └── Navbar.vue      # 顶部导航栏（首页 / 题库 / 关于 / GitHub）
│   ├── data/
│   │   ├── quizzes/        # 题库 JSON 数据目录（按分类组织与索引）
│   │   ├── articles.ts     # 文章与站点配置数据
│   │   └── quizService.ts  # 题库菜单查询与 JSON 动态加载服务
│   ├── layouts/
│   │   └── MainLayout.vue  # 主页面布局容器
│   ├── router/
│   │   └── index.ts        # 路由配置（/、/quiz、/quiz/:category/:slug、/about）
│   ├── styles/
│   │   ├── global.scss     # 全局样式与打印（@media print）样式
│   │   └── variables.scss  # 主题色、圆角、阴影与间距变量
│   ├── views/
│   │   ├── About.vue       # 关于页面
│   │   ├── Home.vue        # 首页 / 文档阅览
│   │   ├── QuizHome.vue    # 题库中心（分类筛选与题库入口）
│   │   └── QuizPlay.vue    # 组卷设置、答题练习、结果统计与导出
│   ├── App.vue             # 根组件
│   ├── main.ts             # 应用入口
│   └── style.css           # 基础样式补充
└── README.md
```

---

## 核心功能

* **题库中心（`QuizHomeView.vue`）**
  * 按分类标签筛选题库，展示题库简介与数据路径，点击进入对应组卷与练习页[cite: 4]。
* **灵活组卷设置（`QuizPlayView.vue` - `setup` 阶段）**
  * 支持**随机抽题**与**展示全部题目**，可按题型筛选（全部 / 单选 / 多选 / 简答）及随机生成题量。
  * 支持**逐题模式**与**全页滚动模式**切换，支持**选项随机乱序**与**默认屏蔽答案**。
* **即时作答与自评（`QuizPlayView.vue` - `playing` / `result` 阶段）**
  * 单选题、多选题点击选项即记录并判定，简答题输入非空内容即视为已作答，支持对照参考答案与解析进行“答对了 / 答错了”自评。
  * 逐题模式下支持题号快速跳转、上一题/下一题切换，以及全局显示/屏蔽答案与重设组卷。
  * 结束后生成得分、正确率及各题作答明细统计。
* **分阶段 MD / PDF 导出**
  * **组卷设置阶段**：导出当前题库的**全部题目**（MD 文件下载或打印另存为 PDF）。
  * **答题/结果阶段**：导出**当前组卷设置的题目**，方便针对本次抽题或错题整理复习资料。

---

## 题库数据规范

1. 在 `src/data/quizzes/menu.json` 中注册题库元信息（`id`、`category`、`categoryLabel`、`slug`、`title`、`description`、`path`）[cite: 4]。
2. 在 `src/data/quizzes/<category>/<slug>.json` 中维护题目列表，支持 `single`（单选）、`multiple`（多选）与 `short`（简答）三种题型[cite: 4]。
3. `src/data/quizService.ts` 通过 `import.meta.glob` 按路径动态加载题库 JSON，新增题库后无需修改路由[cite: 4]。

---

## 本地开发与构建

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 生产环境构建
npm run build

# 预览构建产物
npm run preview