# Changelog

本项目后续以本文件作为版本记录与改动历史的唯一入口。当前尚未建立正式语义化版本，先使用「Unreleased」记录进行中的变化；待功能边界稳定后再引入 `v0.1.0` 及后续版本。

## [Unreleased]

### 2026-11-27 · Career Dossier × Interview Preparation 重构升级

- **Phase 0（个人档案权威源整合）**：合并 `冯嘉裕_产品经理.md`、`冯嘉裕_产品经理_详细版.md` 与 `resumeSeed`，生成唯一权威档案 `personal-statement/冯嘉裕_产品经理_完整版.md`。
- **Phase 1（后端 API 与文件存储基座）**：
  - 放弃浏览器 `localStorage` 与旧 `applicationSeed` 历史数据，初始化 `data/applications.json`。
  - 在 `scripts/serve-dist.mjs` 新增 `/api/applications`（GET/POST/PATCH/DELETE，含 `409` 去重）、`/api/profile`（实时读盘）、`/api/materials`（安全校验 + 实时读取 4 份 MD）。
- **Phase 2（前端精简与 4-Tab 全页阅读视图）**：
  - 引入 `react-markdown` + `remark-gfm`，新增 `src/components/MarkdownView.jsx`。
  - 删除「岗位发现」与「投递材料」页面，保留「总览」「个人信息（只读 MD 渲染）」「投递管理（对接后端 API + 全页 4-Tab 材料阅读视图）」。
  - 通过 `vite build` 完成生产构建。
- **Phase 3（`interview-preparation` Skill 与闭环验证）**：
  - 在 `~/.gemini/antigravity/skills/interview-preparation/` 创建 `SKILL.md`（Action 0~C 规范）与 4 份标准化模板。
  - 以 `安流 Amflow · 渠道数字化产品经理` 为首个闭环记录，补齐 `03-岗位申请CoverLetter.md` 与 `04-岗位MEMORY.md` 并写入 `data/applications.json`。
- **Phase 4（文档同步）**：更新 `README.md` 与 `CHANGELOG.md`。

### 2026-11-24

- 聚焦工作区：删除与 `career-dossier` 无关的旧面试材料、简历母版、历史记忆和临时投递记录，本工作区仅保留个人求职工作台。
- 新增本文件，用于持续记录版本状态、功能演进、架构决策和后续开发计划。
- 下一步目标：
  - 梳理个人求职工作台的产品与代码结构，确认当前可用能力和待优化点。
  - 逐步将成熟流程沉淀为可复用 skill。
  - 优先保证数据安全、真实履历约束和本地稳定运行。

## 历史基线

以下内容来自项目既有 README 与工作区记忆，仅保留与个人求职工作台相关的信息：

- 2026-09-28：README 已记录当前核心能力，包括个人信息资料库、中英文简历预览、投递管理、状态流转、岗位发现、候选池、JD 导入与 AI 匹配评分、投递材料生成、本机 Ollama / OpenAI-compatible 配置、本地稳定服务方案。
- 2026-09-28：项目技术栈为 React 19、Vite 8、Lucide React、Oxlint；业务数据存储在浏览器 localStorage，本机 Node 服务负责静态托管、JD 抓取和 AI API 代理。
- 2026-09-28：稳定模式推荐使用 `npm run serve:stable`，基于 `dist` 托管生产构建产物；发布最新前端改动后执行 `npm run build` 即可。

### 验证记录

- 2026-11-24：`npm run lint` 通过。
- 2026-11-24：`npm run build` 超过 3 分钟未完成，已中止；现有 `dist/index.html` 仍为 2026-10-02 的构建产物。此项列为后续排查项。

### 2026-11-24 · 服务与本地模型优化

- 修复依赖状态并重新构建，恢复 `http://127.0.0.1:5173/` 访问。
- 确认 5173 无响应的直接原因是自启动服务在启动阶段构建失败后反复退出。
- 确认本地 Ollama 已安装 `qwen3:latest`，并验证其可返回结构化 JSON。
- 优化本地模型生成：
  - 只发送目标语言的候选人资料，减少上下文体积。
  - 已有结构化 JD 分析时，压缩 JD 原文输入。
  - 根据材料类型控制最大输出长度。
  - 默认超时从 3 分钟调整为 10 分钟，可用 `AI_TIMEOUT_MS` 覆盖。
  - 模型默认保持 30 分钟，可用 `AI_KEEP_ALIVE` 覆盖。
  - 超时和格式错误提示改为明确的中文说明。
- 更新 `.env.example` 与 README 的本地模型配置、性能说明和排障建议。
- 验证：`npm run lint` 与 `npm run build` 均通过。

### 2026-11-24 · 切换为 Agent + skill 材料工作流

- 移除工作台内置 AI 材料生成接口和本地模型配置依赖，删除 `.env.local` / `.env.example`。
- 「投递材料」改为 Agent 协作模式：
  - 支持岗位链接抓取或直接粘贴 Agent 提供的岗位信息。
  - 可导出包含候选人资料、岗位信息、岗位分析和材料要求的 Agent 任务包 JSON。
  - 可导入 Agent 返回的 `application-result.json`。
  - 导入后自动保存材料结果，并新增或更新对应投递记录和状态。
- 新增可复用 skill：`career-dossier-materials`，由 Codex Agent 负责生成简历、Cover Letter 和标准结果 JSON。
- 稳定启动脚本不再在启动时执行构建，降低服务反复退出的风险。
- 验证：`npm run lint` 与 `npm run build` 均通过；`/api/status` 返回 `mode: agent-skill`。
