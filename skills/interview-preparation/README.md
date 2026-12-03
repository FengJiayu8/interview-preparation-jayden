# interview-preparation

> **Career Dossier** 全流程求职作战 Skill（通用开源版）。支持个人档案初始化、JD 抓取与去重入库、联网公司背景调研、4 份定制化面试材料生成，以及与本地 Web 工作台的实时双向同步。

---

## 目录结构

```text
interview-preparation/
├── README.md                              # 本说明文档
├── SKILL.md                               # Skill 核心指令规范（Action 0 ~ Action C）
└── templates/                             # 4 份标准化面试材料模板
    ├── 01-公司背景与业务生态.md
    ├── 02-JD分析与面试作战方案.md
    ├── 03-岗位申请CoverLetter.md
    └── 04-岗位MEMORY.md
```

---

## 安装与在其他 Agent 中调用

将整个 `interview-preparation/` 文件夹复制或软链接到对应 Agent 的全局 Skills 目录即可：

- **Antigravity**：`~/.gemini/antigravity/skills/interview-preparation/`
- **Claude Code**：`~/.claude/skills/interview-preparation/`
- **Cursor / Codex / 其他支持 SKILL.md 的 Agent**：放入对应工作区或全局 `.skills/` / `skills/` 目录

### 示例（软链接方式，macOS / Linux）

```bash
# Antigravity
ln -s "$(pwd)/skills/interview-preparation" ~/.gemini/antigravity/skills/interview-preparation

# Claude Code
ln -s "$(pwd)/skills/interview-preparation" ~/.claude/skills/interview-preparation
```

---

## 首次使用

1. 启动 Career Dossier 本地工作台（默认 `http://127.0.0.1:5173`）。
2. 在任意已安装本 Skill 的 Agent 对话中发送：
   - **初始化档案**：`帮我初始化 interview-preparation 环境并整理个人简历`（触发 `Action 0: setup`）
   - **新建投递并准备材料**：直接发送目标岗位的 **招聘链接** 或 **JD 文本**（触发 `Action A` → `Action B`）
