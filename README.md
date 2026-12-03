# Career Dossier · 个人求职作战台

本项目是一个本地优先（local-first）的个人求职作战台，将 **Agent 深度研究与材料生产** 与 **Web 工作台状态追踪与沉浸式阅读复盘** 结合为完整闭环：
- **总览（Dashboard）**：投递阶段分布、关键指标统计与最近投递动态
- **个人信息（Profile）**：只读实时渲染权威个人档案 [冯嘉裕_产品经理_完整版.md](file:///Users/jayden/Desktop/Antigravity/Career-Dossier/personal-statement/冯嘉裕_产品经理_完整版.md)
- **投递管理（Applications）**：对接本地持久化存储，支持状态流转、备注编辑、筛选搜索以及**全页 4-Tab 材料阅读视图**

---

## 技术栈

- **前端**：React 19 + Vite 8 + Lucide React + `react-markdown` + `remark-gfm` + Oxlint
- **后端**：Node.js 本地服务（`scripts/serve-dist.mjs`），提供静态托管与文件实时读写 API
- **Agent 协作**：全局 Skill `interview-preparation`（`~/.gemini/antigravity/skills/interview-preparation/`）

---

## 本地启动与常用命令

```bash
npm install
npm run build          # 生产构建（输出到 dist/）
npm run serve:stable   # 启动稳定本地服务（默认 http://127.0.0.1:5173/）
npm run dev            # 开发模式
npm run lint           # 代码检查
```

---

## 核心架构与数据流

### 1) 数据基座（本地文件存储）
- **个人权威源**：`personal-statement/冯嘉裕_产品经理_完整版.md`
- **投递记录**：`data/applications.json`（替代旧版浏览器 `localStorage`，统一由 Agent 录入并去重）
- **岗位作战材料**：`position-application/{公司名}-{岗位名}/`
  - `01-公司背景与业务生态.md`
  - `02-JD分析与面试作战方案.md`
  - `03-岗位申请CoverLetter.md`
  - `04-岗位MEMORY.md`

### 2) 后端 API（`scripts/serve-dist.mjs`）
所有读盘与数据接口均设置 `Cache-Control: no-store`，本地修改 MD 文件后工作台点击「刷新」即可实时同步：
- `GET /api/status`：返回服务状态
- `POST /api/jobs/extract`：抓取公开岗位页面 JD（含 Jina Reader fallback）
- `GET /api/applications`：读取 `data/applications.json`
- `POST /api/applications`：新增投递记录（同链接或同 `公司+岗位` 自动 `409 Conflict` 去重）
- `PATCH /api/applications/:id`：更新 `status`、`notes`、`materialsFolder`
- `DELETE /api/applications/:id`：删除指定记录
- `GET /api/profile`：实时读取 `personal-statement/冯嘉裕_产品经理_完整版.md`
- `GET /api/materials?folder=xxx`：安全校验路径后实时读取 `01`~`04` 四个材料文件

### 3) `interview-preparation` Skill 工作流
- **Action 0 (`setup`)**：初始化完整版个人档案、`data/applications.json` 与本地服务检查
- **Action A (`new-application`)**：提取 JD 信息 → 查重 → 写入投递记录
- **Action B (`prepare-materials`)**：联网调研公司背景与业务生态（带置信度标注）→ 生成 4 份高质量 MD → 回写 `materialsFolder` 与 `notes`
- **Action C (`sync-profile`)**：工作台状态/备注实时落盘；个人档案与岗位材料由后端实时读盘同步

---

## 稳定启动方案（macOS LaunchAgent）

- 启动命令：`npm run serve:stable`，直接托管 `dist/` 目录，固定访问地址 `http://127.0.0.1:5173/`。
- 前端代码修改后执行 `npm run build`，后端 `scripts/serve-dist.mjs` 修改后重启服务即可生效。
