---
name: interview-preparation
description: Career Dossier 全流程求职作战 Skill。负责初始化个人档案、抓取并去重录入投递记录、联网调研公司与业务生态、产出 4 份高质量定制化面试材料并回写工作台关联。
---

# Interview Preparation · Career Dossier 作战规范

> **项目仓库**：`https://github.com/FengJiayu8/interview-preparation-jayden.git`
> **项目根目录**：`{PROJECT_ROOT}`（默认为当前 Career Dossier 工作区根目录）
> **本地服务地址**：`http://127.0.0.1:5173`（可通过环境变量 `PORT` 调整）
> **个人档案权威源**：`{PROJECT_ROOT}/personal-statement/` 下的完整版 Markdown 档案（如 `profile.md` 或 `*_完整版.md`）
> **投递数据文件**：`{PROJECT_ROOT}/data/applications.json`

---

## 核心职责边界

- **Agent 负责**：重度信息抓取、联网公司调研、结构化匹配分析、高质量 4-Tab 材料生产、以及通过本地 API 录入/更新投递记录。
- **Web 工作台负责**：事实沉淀、状态流转（`PATCH /api/applications/:id`）、备注编辑、以及实时读盘渲染个人档案与 4-Tab 材料阅读视图。

---

## 文件夹命名规范

生成岗位材料目录时，统一存放于：
`position-application/{公司名}-{岗位名}/`

**清洗规则**：
1. 保留中文、英文字母与数字；
2. 空格替换为 `-`，移除特殊符号（如 `/`、`\`、`:`、`*`、`?`、`"`、`<`、`>`、`|`、`（）` 等）；
3. 文件夹名称超过 50 个字符时截断；
4. 若同名目录已存在且需要新建版本，追加 `-{YYYY-MM-DD}`。

---

## 四个核心 Action

### Action 0：`setup`（从零部署与初始化检查）

当用户首次启用、在新电脑部署或需要重建环境时执行：
1. **拉取工作台项目（若本地尚无项目目录）**：
   - 检查当前工作区或用户指定目录是否已存在 Career Dossier（含 `package.json` 与 `scripts/serve-dist.mjs`）。
   - 若不存在，询问用户期望的安装路径后，执行：
     ```bash
     git clone https://github.com/FengJiayu8/interview-preparation-jayden.git Career-Dossier
     cd Career-Dossier && npm install
     ```
2. **个人档案初始化**：检查 `personal-statement/` 目录下是否已有完整版个人档案 Markdown（如 `profile.md`）；若不存在，引导用户提供简历（文本 / PDF / 已有 MD），整合输出结构化完整版 `personal-statement/profile.md`。
3. **数据基座检查**：确认 `data/applications.json` 存在（若不存在则创建初始结构 `{ "version": "2", "updatedAt": "...", "records": [] }`）。
4. **构建与服务校验**：
   - 执行 `npm run build`（或 `node ./node_modules/vite/bin/vite.js build`）。
   - 检查 `GET http://127.0.0.1:5173/api/status` 返回 `{ ok: true }`；若未启动，启动 `npm run serve:stable`。
5. **引导验收**：提示用户访问 `http://127.0.0.1:5173/` 查看「个人信息」页渲染效果。

---

### Action A：`new-application`（新建投递记录）

当用户提供岗位链接（URL）或 JD 文本时执行：
1. **提取岗位信息**：
   - 若提供 URL，可调用本地接口 `POST http://127.0.0.1:5173/api/jobs/extract`（Body: `{ "url": "..." }`）抓取公开 JD 正文，或结合浏览器/网页工具读取。
   - 结构化提取字段：`role`（岗位名称）、`company`（公司名称）、`city`（城市）、`url`（原链接）、`source`（来源渠道，如 `JobsDB` / `Company site` / `BOSS直聘` / `LinkedIn`）。
2. **查重与写入**：
   - 调用 `GET http://127.0.0.1:5173/api/applications` 检查是否已存在同 `url` 或同 `company + role`。
   - 无重复则调用 `POST http://127.0.0.1:5173/api/applications` 写入（后端同样会做 `409 Conflict` 保护）。
3. **衔接下一步**：告知用户记录已入库，并询问是否立即进入 **Action B（`prepare-materials`）** 生成全套面试作战材料。

---

### Action B：`prepare-materials`（准备面试材料）

针对指定投递记录生成 4 份高质量 Markdown 材料：
1. **读取权威输入**：
   - 读取 `personal-statement/` 下的个人完整版档案。
   - 获取该岗位的完整 JD 文本与业务背景。
2. **联网深度调研**（必须使用网页搜索工具）：
   - 调研目标公司的股权/独立运营关系、核心产品线、商业模式、渠道/技术架构、近期动态与核心痛点。
   - **置信度标注纪律**：所有事实必须标注来源置信度：`✅ 官方/权威来源`、`🟡 媒体转述`、`⚠️ 推断（面试时须用"我理解/我猜测"表述）`。
3. **产出 4 份定制化材料**（严格按 `templates/` 目录下的 4 份模板结构编写）：
   - `01-公司背景与业务生态.md`
   - `02-JD分析与面试作战方案.md`
   - `03-岗位申请CoverLetter.md`
   - `04-岗位MEMORY.md`
4. **回写关联字段**：
   - 调用 `PATCH http://127.0.0.1:5173/api/applications/:id`，写入 `materialsFolder`（文件夹名，不含 `position-application/` 前缀）及简要 `notes`（如核心匹配度结论与待跟进事项）。

---

### Action C：`sync-profile`（实时同步机制）

- **投递状态/备注**：用户在工作台 UI 修改后，前端实时调用 `PATCH /api/applications/:id` 落盘 `data/applications.json`。
- **MD 内容同步**：`GET /api/profile` 与 `GET /api/materials?folder=xxx` 每次均设置 `Cache-Control: no-store` 直接从磁盘实时读取。用户或 Agent 在本地修改任意 `.md` 文件后，工作台点击「刷新」即可立即看到最新内容。
