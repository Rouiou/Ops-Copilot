# Ops Copilot

一个面向运营/业务团队的本地可运行「工作流分析 + 政策匹配 + 审批流转 + 审计留痕」Demo 项目。支持文本/文件输入，使用 LLM（ModelScope OpenAI-compatible）完成分类、结构化字段提取与政策匹配，并在界面中展示风险、建议动作、可审批操作与导出能力。

## 功能概览

- **工作流分析（LLM）**
  - 工作流分类：`invoice_review` / `employee_onboarding` / `customer_handoff`
  - 结构化字段提取：按类型输出标准 JSON
  - 政策匹配与风险评估：输出 `risk_level`、命中政策列表、建议动作、是否需要人工审批
- **低风险自动化**
  - 当 `risk_level=low` 且 `requires_human_approval=false` 时，工作流会自动流转到 `completed` 并记录审计日志（`auto_completed`）。
- **流式“运行中”体验（SSE）**
  - 新建页通过 `POST /api/workflows/analyze` 以 SSE 方式逐步推进：创建 → 分类 → 提取 → 政策 → 完成，并实时填充右侧进度与输出。
- **工作流收件箱**
  - 搜索与筛选（状态 / 类型 / 风险 / Owner / 时间范围）
  - CSV 导出（支持记录导出动作）
  - **批量删除**（同时清理对应审计日志）
- **政策管理**
  - 新增/编辑/启用禁用
  - **批量删除**
- **设置**
  - 时薪、币种、不同 workflowType 默认节省时间等
- **审计日志**
  - 创建、分类、提取、政策检查、审批/拒绝、导出、完成、异常标记等动作留痕

## 技术栈

- Next.js 16（App Router）
- TypeScript
- Tailwind CSS
- shadcn/ui（基础 UI）
- 本地 JSON 数据库存储（`data/db.json`）
- LLM：ModelScope OpenAI-compatible Chat Completions（见 `model.md`）

## 本地运行

### 1) 安装依赖

```bash
npm install
```

### 2) 配置环境变量（LLM）

在 `.env.local` 中配置（不要提交到 git）：

```bash
MODELSCOPE_API_KEY=你的_key
```

项目会读取 `model.md` 中配置的 OpenAI-compatible endpoint 与模型（并强制关闭 thinking 模式：`enable_thinking: false`）。

### 3) 启动开发服务器

```bash
npm run dev
```

打开 `http://localhost:3000`。

## 数据存储与迁移

- 数据存储在本地 `data/db.json`（首次运行会自动创建）。
- 为避免误提交，本仓库已忽略 `data/db.json`。
- `readDb()` 包含轻量迁移逻辑：会把新增的默认 `policies/settings` key 合并进既有 `db.json`，避免旧数据缺字段。

## 关键页面

- `GET /workflows`：工作流收件箱（筛选、导出、批量删除）
- `GET /workflows/new`：新建并分析（SSE 流式进度）
- `GET /workflows/[id]`：工作流详情（字段、政策、建议动作、审批操作、审计日志）
- `GET /policies`：政策管理（新增/编辑/启用禁用/批量删除）
- `GET /settings`：设置
- `GET /dashboard`：仪表盘

## 主要 API

### 工作流

- `GET /api/workflows`：列表（支持 search/status/type/risk/owner/dateFrom/dateTo）
- `POST /api/workflows`：非流式创建并分析（同步返回最终 workflow）
- `POST /api/workflows/analyze`：**SSE 流式创建并分析**（推荐用于 UI “逐步运行中”体验）
- `GET /api/workflows/[id]`：单条详情 + actionLogs
- `POST /api/workflows/[id]/approve|reject|complete|exception`：人工操作（接口幂等处理重复点击）
- `GET /api/workflows/export`：CSV 导出（可记录导出日志）
- `DELETE /api/workflows/bulk`：批量删除 workflows（并清理 actionLogs）

### 政策

- `GET /api/policies`
- `POST /api/policies`
- `PATCH /api/policies/[id]`
- `DELETE /api/policies/bulk`：批量删除 policies

### 设置

- `GET /api/settings`
- `POST /api/settings`：支持局部更新（含 `defaultTimeSavedMinutes` 的深层合并）

### LLM 健康检查

- `GET /api/llm-health`：验证 LLM 连通性与返回内容（用于排障）

## 常见问题（FAQ）

### 1) 新建分析一直转圈/没有结果？

- 请先确认 `.env.local` 里设置了 `MODELSCOPE_API_KEY`，然后重启 dev server。
- 访问 `GET /api/llm-health` 检查是否能拿到 LLM 返回。

### 2) 为什么会出现 hydration mismatch（服务端/客户端文本不一致）？

通常是 `toLocaleString()` 等 locale 相关格式化在 server/client 输出不同。项目已将列表时间渲染改为稳定的 UTC 格式，避免该问题。

### 3) Policy matches 为空？

可能原因包括：分类为 `unknown` 导致相关 policy 为空、或输入缺关键字段。项目已通过 few-shot 提升分类稳定性，并在 policy check prompt 中加入 “Today” 以支持相对日期规则（如入职 7 天内）。

## 目录结构（节选）

- `src/lib/ai.ts`：LLM 调用（streaming + JSON schema 校验 + debug raw）
- `src/lib/store/*`：本地 db 读写与业务逻辑（workflows/policies/settings）
- `src/app/api/**`：Route Handlers（workflows/policies/settings/dashboard/export/llm-health）
- `src/components/**`：UI 组件（表格、筛选、badge、管理页等）

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
