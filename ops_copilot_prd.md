# PRD：Ops Copilot — AI 内部流程自动化平台

## 1. 产品概述

### 1.1 产品名称

**Ops Copilot**

### 1.2 一句话简介

Ops Copilot 是一个面向公司内部运营团队的 AI 工作流自动化平台，可以将发票审核、员工入职、销售/客服线索整理等重复性内部流程转化为可审批、可追踪、可量化节省时间和成本的自动化工作流。

### 1.3 产品定位

这是一个黑客马拉松 MVP，目标不是构建完整企业级平台，而是在短时间内做出一个清晰、有业务价值、可演示、可扩展的内部工具原型。

重点展示：

- AI 能理解非结构化输入，例如 PDF、邮件文本、表单内容。
- AI 能抽取关键字段并判断应该进入哪个工作流。
- 系统能根据公司 policy 做风险判断。
- 人类可以审批 AI 建议，不是全自动黑箱。
- 系统能量化每次自动化节省的时间和成本。

---

## 2. 背景与问题

### 2.1 目标用户

主要用户：

- Operations Manager
- Finance Ops
- HR Ops
- Sales Ops
- Customer Success Ops
- Startup founder / small business operator

### 2.2 当前痛点

很多公司内部流程依赖人工复制粘贴和跨工具操作，例如：

- 从发票 PDF 中手动复制供应商、金额、日期、PO 编号。
- 对照公司政策判断是否需要经理审批。
- 把审批请求发到 Slack 或 Email。
- 把最终结果手动写进 Google Sheet。
- 给新员工创建 HR、IT、Finance checklist。
- 从客户邮件中总结需求并分派给销售或客服。

这些流程通常存在以下问题：

1. **耗时**：每个小流程可能只花 10–20 分钟，但每天重复几十上百次。
2. **易错**：金额、日期、审批条件、客户信息容易复制错误。
3. **不可追踪**：经理很难知道哪些流程被卡住了。
4. **ROI 不透明**：即使用了自动化工具，也很难知道到底省了多少钱。
5. **AI 难以落地**：很多 AI 工具只能聊天，不能变成可执行、可审批的内部流程。

---

## 3. 产品目标

### 3.1 MVP 目标

在黑客马拉松提交前，完成一个可运行 Web App，支持以下核心能力：

1. 用户可以上传或粘贴一段内部流程请求。
2. AI 自动识别该请求属于哪种工作流。
3. AI 抽取结构化字段。
4. AI 根据 policy 判断风险和推荐动作。
5. 用户可以审批、拒绝、导出或标记异常。
6. 系统记录每次操作，并计算节省时间和节省成本。
7. Dashboard 展示整体自动化收益。

### 3.2 非目标

MVP 不做以下内容：

- 真实企业权限系统。
- 完整 OAuth 集成。
- 完整 Slack / Gmail / Google Sheets 双向同步。
- 复杂多租户 SaaS 计费。
- 真正生产级 OCR。
- 真实财务系统写入。
- 复杂 agent 自主执行高风险操作。

这些可以在 demo 中作为 future roadmap 提及。

---

## 4. 核心价值主张

### 4.1 对员工

- 减少重复性复制粘贴。
- 自动生成结构化结果。
- 不需要记住复杂公司 policy。
- 一键生成审批消息、任务、表格记录。

### 4.2 对经理

- 能看到所有内部流程的状态。
- 能快速审批异常流程。
- 能追踪谁处理了什么、什么时候处理、AI 建议是什么。
- 能看到团队节省了多少时间和成本。

### 4.3 对公司

- 降低运营成本。
- 减少人为错误。
- 提高内部流程透明度。
- 让 AI 从聊天工具变成业务流程基础设施。

---

## 5. Demo 叙事

### 5.1 推荐主 demo 场景

**供应商发票异常审批**

用户上传或粘贴一张供应商发票内容：

- Vendor：Northwind Supplies
- Amount：CAD $1,250
- PO Limit：CAD $1,000
- Due Date：2026-05-15
- Invoice ID：INV-2048

系统自动完成：

1. 判断这是 invoice_review 工作流。
2. 抽取发票字段。
3. 根据 policy 发现 invoice amount 超过 CAD $1,000，需要经理审批。
4. 生成推荐动作：Request manager approval。
5. 标记风险：Over contract / PO limit。
6. 估算节省时间：14 分钟。
7. 用户点击 Approve 或 Send to manager。
8. Dashboard 更新本周节省时间和成本。

### 5.2 Demo 关键台词

> Before Ops Copilot, an ops teammate had to manually read the invoice, check the policy, send an approval message, and update a spreadsheet. That takes around 15 minutes per invoice. With Ops Copilot, the same workflow is structured, policy-checked, human-approved, and logged in under a minute.

---

## 6. 用户角色

### 6.1 Operations User

普通运营人员，可以：

- 创建新 workflow。
- 上传文件或粘贴文本。
- 查看 AI 抽取结果。
- 审批低风险建议。
- 导出结果。
- 查看自己处理的任务。

### 6.2 Manager

经理，可以：

- 查看所有待审批任务。
- 批准或拒绝异常任务。
- 查看 dashboard。
- 查看 action log。
- 修改或查看 policy。

### 6.3 Admin / Demo User

MVP 中可以不做真实权限。默认所有用户都拥有 manager 权限。

---

## 7. 核心功能

## 7.1 Workflow Inbox

### 7.1.1 功能描述

Workflow Inbox 是所有自动化任务的入口，展示当前系统中的内部流程请求。

### 7.1.2 页面元素

列表字段：

- Workflow ID
- Workflow Type
- Title
- Source
- Status
- Risk Level
- Estimated Time Saved
- Created At
- Owner

### 7.1.3 状态枚举

```text
new
processing
needs_review
approved
rejected
exported
completed
```

### 7.1.4 风险等级

```text
low
medium
high
```

### 7.1.5 筛选器

- Workflow Type
- Status
- Risk Level
- Owner
- Date Range

### 7.1.6 排序

默认按 Created At 倒序。

### 7.1.7 验收标准

- 用户可以看到 mock workflow 数据。
- 用户可以按 status 和 workflow type 筛选。
- 点击任一任务可以进入详情页。
- 状态和风险等级以 badge 形式展示。

---

## 7.2 Create Workflow

### 7.2.1 功能描述

用户可以通过上传文件或粘贴文本创建新的自动化流程。

### 7.2.2 输入方式

MVP 支持两种输入：

1. 粘贴文本。
2. 上传文件。

文件支持：

- PDF
- TXT
- DOCX 可选
- 图片 OCR 可选，不作为 MVP 必须项

### 7.2.3 输入字段

- Input Title，可选。
- Input Type：text / file。
- Raw Content。
- Uploaded File。
- Optional Policy Selection。

### 7.2.4 创建后流程

1. 系统创建 workflow record。
2. 状态设为 processing。
3. 调用 AI workflow classifier。
4. 调用 AI extraction。
5. 调用 policy checker。
6. 保存 AI result。
7. 状态更新为 needs_review。

### 7.2.5 验收标准

- 用户可以粘贴一段 invoice 文本并提交。
- 系统能生成一个 workflow。
- 系统能跳转到 workflow detail 页面。
- AI result 区域能显示结构化输出。

---

## 7.3 AI Workflow Classifier

### 7.3.1 功能描述

系统根据输入内容判断它属于哪个内部流程。

### 7.3.2 MVP 支持的工作流类型

```text
invoice_review
employee_onboarding
customer_handoff
unknown
```

### 7.3.3 分类逻辑

AI 根据输入中的关键词、字段和上下文判断：

- invoice、vendor、amount、PO、due date → invoice_review
- new hire、employee、start date、laptop、accounts → employee_onboarding
- customer、lead、account、support request、next step → customer_handoff

### 7.3.4 输出 JSON

```json
{
  "workflow_type": "invoice_review",
  "confidence": 0.94,
  "reason": "The input contains invoice number, vendor name, amount, due date, and PO reference."
}
```

### 7.3.5 验收标准

- 输入发票文本时，workflow_type 应为 invoice_review。
- 输入新员工文本时，workflow_type 应为 employee_onboarding。
- 输入客户邮件时，workflow_type 应为 customer_handoff。
- 置信度低于 0.6 时，标记为 unknown 或 needs_review。

---

## 7.4 AI Data Extractor

### 7.4.1 功能描述

根据 workflow type 抽取结构化字段。

### 7.4.2 Invoice Review 字段

```json
{
  "vendor_name": "Northwind Supplies",
  "invoice_id": "INV-2048",
  "amount": 1250,
  "currency": "CAD",
  "due_date": "2026-05-15",
  "po_number": "PO-9182",
  "department": "Operations",
  "payment_terms": "Net 30"
}
```

### 7.4.3 Employee Onboarding 字段

```json
{
  "employee_name": "Emily Chen",
  "role": "Product Designer",
  "department": "Product",
  "start_date": "2026-05-20",
  "manager": "Alex Morgan",
  "equipment_needed": ["Laptop", "Monitor"],
  "accounts_needed": ["Google Workspace", "Slack", "Figma", "Notion"]
}
```

### 7.4.4 Customer Handoff 字段

```json
{
  "customer_name": "Acme Corp",
  "contact_name": "Jordan Lee",
  "priority": "high",
  "request_summary": "Customer is asking for enterprise onboarding support and pricing clarification.",
  "next_steps": ["Send pricing sheet", "Schedule onboarding call", "Create CRM note"],
  "owner_team": "Sales Ops"
}
```

### 7.4.5 验收标准

- AI 返回合法 JSON。
- 缺失字段应返回 null，而不是编造。
- UI 能渲染不同 workflow type 的结构化字段。

---

## 7.5 Policy Checker

### 7.5.1 功能描述

Policy Checker 根据公司规则判断该 workflow 是否存在风险，并给出建议动作。

### 7.5.2 MVP 内置 Policy

```text
Invoices over CAD $1,000 require manager approval.
Invoices from new vendors require finance review.
Invoices without a PO number should be marked as high risk.
New employees starting within 7 days should be marked urgent.
Enterprise customer requests should be assigned to Sales Ops.
High-priority customer issues should create a follow-up task within 24 hours.
```

### 7.5.3 输出 JSON

```json
{
  "risk_level": "medium",
  "policy_matches": [
    {
      "policy": "Invoices over CAD $1,000 require manager approval.",
      "matched": true,
      "reason": "The invoice amount is CAD $1,250."
    }
  ],
  "recommended_action": "Request manager approval before payment.",
  "requires_human_approval": true
}
```

### 7.5.4 风险判断规则

Invoice Review：

- amount <= 1000 且有 PO → low
- amount > 1000 → medium
- 无 PO 或 new vendor → high

Employee Onboarding：

- start date > 14 days away → low
- start date 7–14 days away → medium
- start date <= 7 days away → high

Customer Handoff：

- normal priority → low
- enterprise 或 high priority → medium
- escalation / urgent / churn risk → high

### 7.5.5 验收标准

- 金额超过 CAD $1,000 的 invoice 被标记为 medium 或 high。
- 无 PO 的 invoice 被标记为 high。
- 高风险 workflow 必须显示 requires_human_approval。
- UI 展示 matched policy 和 reason。

---

## 7.6 Human Approval Layer

### 7.6.1 功能描述

AI 不直接执行高风险操作，而是生成建议，由用户审批。

### 7.6.2 可用操作

在 workflow detail 页面，用户可以点击：

- Approve
- Reject
- Mark as Exception
- Export CSV
- Generate Manager Message
- Complete Workflow

### 7.6.3 状态变化

```text
needs_review -> approved
needs_review -> rejected
needs_review -> completed
approved -> exported
approved -> completed
```

### 7.6.4 Action Log

每次操作都要记录：

- action_type
- actor
- timestamp
- previous_status
- new_status
- notes

### 7.6.5 验收标准

- 用户点击 Approve 后，状态变为 approved。
- 用户点击 Reject 后，状态变为 rejected。
- 每次状态变化都写入 action log。
- Workflow detail 页面展示 action history。

---

## 7.7 Generated Manager Message

### 7.7.1 功能描述

AI 根据 workflow 生成可复制的审批消息。

### 7.7.2 Invoice Message 示例

```text
Hi Alex, this invoice from Northwind Supplies requires your approval.

Invoice ID: INV-2048
Amount: CAD $1,250
PO Number: PO-9182
Due Date: 2026-05-15

Reason for review: The amount exceeds the CAD $1,000 approval threshold.

Recommended action: Please approve or reject payment processing.
```

### 7.7.3 Employee Onboarding Message 示例

```text
New hire onboarding request for Emily Chen has been prepared.

Role: Product Designer
Department: Product
Start Date: 2026-05-20
Manager: Alex Morgan

Recommended tasks:
- Prepare laptop
- Create Google Workspace account
- Add to Slack
- Invite to Figma and Notion
```

### 7.7.4 验收标准

- 用户可以一键生成 manager message。
- 用户可以复制 message。
- Message 应包含关键字段和推荐动作。

---

## 7.8 Export / Integration Mock

### 7.8.1 功能描述

MVP 不需要真实接入 Google Sheets，但应支持导出 CSV 或显示“已同步到 Sheets”的模拟结果。

### 7.8.2 CSV 字段

```text
workflow_id,workflow_type,title,status,risk_level,estimated_time_saved_minutes,estimated_cost_saved,created_at,completed_at
```

### 7.8.3 验收标准

- 用户可以导出 workflow list 为 CSV。
- 用户可以导出单个 workflow 的结构化数据。
- Export 后 action log 记录 export action。

---

## 7.9 Savings Dashboard

### 7.9.1 功能描述

Dashboard 展示自动化带来的时间和成本节省。

### 7.9.2 核心指标

- Total Workflows Processed
- Total Time Saved
- Total Cost Saved
- Average Time Saved Per Workflow
- Error / Risk Flags Detected
- Approval Rate
- Workflows by Type
- Workflows by Status

### 7.9.3 计算公式

```text
estimated_cost_saved = estimated_time_saved_minutes / 60 * hourly_rate
```

默认 hourly_rate：

```text
CAD $35 / hour
```

### 7.9.4 每类 workflow 默认节省时间

```json
{
  "invoice_review": 14,
  "employee_onboarding": 22,
  "customer_handoff": 8
}
```

### 7.9.5 Dashboard 示例数字

```text
Workflows processed this week: 127
Time saved: 31.4 hours
Estimated cost saved: CAD $1,099
Risk flags detected: 9
Average processing time: 1.7 minutes
Manual baseline: 18 minutes
```

### 7.9.6 验收标准

- Dashboard 从 workflow 数据动态计算。
- 用户完成 workflow 后，dashboard 数字更新。
- 至少包含一个柱状图或饼图展示 workflows by type。
- 至少包含一个趋势图或 summary card 展示 savings。

---

## 8. 页面结构

### 8.1 App 路由

```text
/
/dashboard
/workflows
/workflows/new
/workflows/:id
/policies
/settings
```

### 8.2 页面说明

#### `/dashboard`

展示业务价值和 ROI。

组件：

- KPI Cards
- Workflows by Type Chart
- Recent Automations
- Savings Summary
- Risk Flags

#### `/workflows`

Workflow Inbox。

组件：

- Filter bar
- Workflow table
- Status badge
- Risk badge
- Create workflow button

#### `/workflows/new`

创建新 workflow。

组件：

- Text input area
- File upload area
- Policy selector
- Submit button
- Sample data buttons

#### `/workflows/:id`

Workflow detail。

组件：

- Workflow summary
- Extracted fields
- Policy matches
- Recommended action
- Approval buttons
- Generated message
- Action log

#### `/policies`

展示和编辑 policy。

MVP 可以只支持本地编辑，不需要复杂版本管理。

组件：

- Policy list
- Add policy button
- Edit policy modal

#### `/settings`

展示 hourly rate 和默认节省时间配置。

组件：

- Hourly rate input
- Time saved per workflow type
- Demo mode toggle

---

## 9. 数据模型

### 9.1 Workflow

```ts
type Workflow = {
  id: string;
  title: string;
  workflowType: 'invoice_review' | 'employee_onboarding' | 'customer_handoff' | 'unknown';
  sourceType: 'text' | 'file' | 'demo';
  rawContent: string;
  status: 'new' | 'processing' | 'needs_review' | 'approved' | 'rejected' | 'exported' | 'completed';
  riskLevel: 'low' | 'medium' | 'high';
  confidence: number;
  extractedData: Record<string, any>;
  policyMatches: PolicyMatch[];
  recommendedAction: string;
  requiresHumanApproval: boolean;
  estimatedTimeSavedMinutes: number;
  estimatedCostSaved: number;
  owner: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
};
```

### 9.2 Policy

```ts
type Policy = {
  id: string;
  name: string;
  description: string;
  workflowType: 'invoice_review' | 'employee_onboarding' | 'customer_handoff' | 'all';
  ruleText: string;
  severity: 'low' | 'medium' | 'high';
  enabled: boolean;
  createdAt: string;
};
```

### 9.3 PolicyMatch

```ts
type PolicyMatch = {
  policyId: string;
  policyText: string;
  matched: boolean;
  reason: string;
  severity: 'low' | 'medium' | 'high';
};
```

### 9.4 ActionLog

```ts
type ActionLog = {
  id: string;
  workflowId: string;
  actionType: 'created' | 'classified' | 'extracted' | 'policy_checked' | 'approved' | 'rejected' | 'exported' | 'completed' | 'message_generated';
  actor: string;
  previousStatus?: string;
  newStatus?: string;
  notes?: string;
  createdAt: string;
};
```

### 9.5 Settings

```ts
type Settings = {
  hourlyRate: number;
  currency: 'CAD' | 'USD';
  defaultTimeSavedMinutes: {
    invoice_review: number;
    employee_onboarding: number;
    customer_handoff: number;
  };
};
```

---

## 10. API 设计

### 10.1 `GET /api/workflows`

返回 workflow 列表。

Query params：

```text
status
workflowType
riskLevel
search
```

Response：

```json
{
  "workflows": []
}
```

### 10.2 `POST /api/workflows`

创建 workflow 并运行 AI 分析。

Request：

```json
{
  "title": "Invoice from Northwind Supplies",
  "sourceType": "text",
  "rawContent": "Invoice ID: INV-2048..."
}
```

Response：

```json
{
  "workflow": {}
}
```

### 10.3 `GET /api/workflows/:id`

返回单个 workflow 详情。

### 10.4 `POST /api/workflows/:id/approve`

审批 workflow。

### 10.5 `POST /api/workflows/:id/reject`

拒绝 workflow。

Request：

```json
{
  "reason": "Amount does not match purchase order."
}
```

### 10.6 `POST /api/workflows/:id/complete`

完成 workflow。

### 10.7 `POST /api/workflows/:id/generate-message`

生成 manager message。

Response：

```json
{
  "message": "Hi Alex, this invoice requires your approval..."
}
```

### 10.8 `GET /api/dashboard`

返回 dashboard 聚合数据。

Response：

```json
{
  "totalWorkflows": 127,
  "totalTimeSavedHours": 31.4,
  "totalCostSaved": 1099,
  "averageTimeSavedMinutes": 14.8,
  "riskFlagsDetected": 9,
  "approvalRate": 0.82,
  "workflowsByType": [],
  "workflowsByStatus": []
}
```

### 10.9 `GET /api/policies`

返回 policy 列表。

### 10.10 `POST /api/policies`

创建 policy。

---

## 11. AI 提示词设计

## 11.1 Workflow Classification Prompt

```text
You are an internal operations workflow classifier.

Your task is to classify the user's input into exactly one of the following workflow types:

1. invoice_review
2. employee_onboarding
3. customer_handoff
4. unknown

Return only valid JSON with this shape:

{
  "workflow_type": "invoice_review | employee_onboarding | customer_handoff | unknown",
  "confidence": 0.0,
  "reason": "short explanation"
}

Rules:
- Do not invent facts.
- If the input is ambiguous, use unknown.
- Confidence must be between 0 and 1.

Input:
{{raw_content}}
```

## 11.2 Extraction Prompt

```text
You are an AI assistant for internal operations teams.

Extract structured data from the input based on the workflow type.

Workflow type:
{{workflow_type}}

Return only valid JSON.

If workflow_type is invoice_review, use this schema:
{
  "vendor_name": string | null,
  "invoice_id": string | null,
  "amount": number | null,
  "currency": string | null,
  "due_date": string | null,
  "po_number": string | null,
  "department": string | null,
  "payment_terms": string | null
}

If workflow_type is employee_onboarding, use this schema:
{
  "employee_name": string | null,
  "role": string | null,
  "department": string | null,
  "start_date": string | null,
  "manager": string | null,
  "equipment_needed": string[],
  "accounts_needed": string[]
}

If workflow_type is customer_handoff, use this schema:
{
  "customer_name": string | null,
  "contact_name": string | null,
  "priority": "low" | "medium" | "high" | null,
  "request_summary": string | null,
  "next_steps": string[],
  "owner_team": string | null
}

Rules:
- Return null for missing fields.
- Do not fabricate values.
- Dates should use YYYY-MM-DD if possible.
- Amount should be numeric if possible.

Input:
{{raw_content}}
```

## 11.3 Policy Checker Prompt

```text
You are a policy checker for internal company workflows.

Given the workflow type, extracted data, and company policies, determine the risk level and recommended action.

Workflow type:
{{workflow_type}}

Extracted data:
{{extracted_data}}

Company policies:
{{policies}}

Return only valid JSON with this shape:

{
  "risk_level": "low | medium | high",
  "policy_matches": [
    {
      "policy": "policy text",
      "matched": true,
      "reason": "why this policy applies",
      "severity": "low | medium | high"
    }
  ],
  "recommended_action": "clear next step",
  "requires_human_approval": true
}

Rules:
- High-risk workflows must require human approval.
- If an invoice amount is over CAD $1,000, require manager approval.
- If an invoice has no PO number, mark high risk.
- If a new hire starts within 7 days, mark high risk.
- If a customer request is urgent or enterprise-related, mark medium or high risk.
- Do not invent missing data.
```

## 11.4 Manager Message Prompt

```text
You are helping an operations teammate write a concise approval message for a manager.

Use the workflow data below to generate a professional message.

Workflow:
{{workflow}}

Requirements:
- Keep it concise.
- Include the most important extracted fields.
- Include the reason approval is needed.
- Include the recommended action.
- Do not mention that you are an AI.

Return plain text only.
```

---

## 12. Mock 数据

### 12.1 Invoice Demo Input

```text
Invoice ID: INV-2048
Vendor: Northwind Supplies
Amount: CAD $1,250
PO Number: PO-9182
Department: Operations
Due Date: 2026-05-15
Payment Terms: Net 30

Please process this invoice for office equipment and supplies.
```

### 12.2 High Risk Invoice Demo Input

```text
Invoice ID: INV-3011
Vendor: Blue Harbor Consulting
Amount: CAD $4,800
PO Number:
Department: Finance
Due Date: 2026-05-22
Payment Terms: Net 15

This is a consulting invoice from a new vendor.
```

### 12.3 Employee Onboarding Demo Input

```text
New hire: Emily Chen
Role: Product Designer
Department: Product
Manager: Alex Morgan
Start Date: 2026-05-20
Equipment needed: laptop, external monitor
Accounts needed: Google Workspace, Slack, Figma, Notion
```

### 12.4 Urgent Employee Onboarding Demo Input

```text
New hire: Marcus Rivera
Role: Customer Success Manager
Department: Customer Success
Manager: Priya Shah
Start Date: 2026-05-09
Equipment needed: laptop, headset
Accounts needed: Google Workspace, Slack, HubSpot, Notion
```

### 12.5 Customer Handoff Demo Input

```text
Customer: Acme Corp
Contact: Jordan Lee
Priority: High

The customer is asking about enterprise onboarding, pricing clarification, and implementation timeline. They want a follow-up this week and mentioned they are comparing us with another vendor.

Suggested owner: Sales Ops
```

---

## 13. UI / UX 要求

### 13.1 视觉风格

- 干净、现代、企业内部工具风格。
- 使用 card layout。
- 使用 badge 表示状态和风险。
- Dashboard 要突出 ROI。
- 颜色建议：
  - Low risk：绿色
  - Medium risk：黄色或橙色
  - High risk：红色
  - Completed：蓝色或绿色

### 13.2 组件建议

- Sidebar navigation
- KPI card
- Data table
- Status badge
- Risk badge
- Detail panel
- JSON viewer / structured field viewer
- Action buttons
- Toast notification
- Modal dialog
- Chart component

### 13.3 交互要求

- 点击 sample input 可以自动填充 demo 数据。
- 创建 workflow 后显示 loading 状态。
- AI 分析完成后自动跳转 detail。
- Approve / Reject 后显示 toast。
- Generate Message 后显示可复制文本框。
- Export CSV 后下载文件或显示成功状态。

---

## 14. 技术实现建议

### 14.1 推荐栈

优先推荐：

```text
Next.js
TypeScript
Tailwind CSS
shadcn/ui
Supabase or SQLite
OpenAI API / Claude API
Recharts
```

### 14.2 简化版架构

```text
Frontend Pages
  ↓
Next.js API Routes
  ↓
AI Service
  ↓
Database / Local JSON Store
  ↓
Dashboard Aggregation
```

### 14.3 本地开发优先方案

为了黑客马拉松速度，可以先用：

- Local JSON file 或 SQLite 存 workflow。
- Mock auth。
- Mock integrations。
- 真实 AI API。

### 14.4 文件解析

MVP 优先级：

1. 粘贴文本，必须支持。
2. TXT 文件，必须支持。
3. PDF 文件，可选，但最好支持。
4. 图片 OCR，不建议做，除非时间充裕。

---

## 15. 开发里程碑

### Milestone 1：静态 UI 和 mock 数据

目标：让产品看起来完整。

任务：

- 创建 Next.js 项目。
- 创建 sidebar layout。
- 创建 dashboard 页面。
- 创建 workflow list 页面。
- 加入 mock workflows。
- 加入基础图表。

完成标准：

- 不接 AI 也能完整点击浏览。

### Milestone 2：Workflow 创建与详情页

任务：

- 创建 `/workflows/new`。
- 支持文本输入。
- 创建 workflow record。
- 创建 detail 页面。
- 展示 extractedData、policyMatches、actionLog。

完成标准：

- 可以从输入创建 workflow 并进入详情页。

### Milestone 3：接入 AI

任务：

- 实现 classifier。
- 实现 extractor。
- 实现 policy checker。
- 处理 JSON parsing。
- 处理 AI error fallback。

完成标准：

- 输入 demo 文本后，系统能自动生成完整 workflow analysis。

### Milestone 4：审批与 dashboard 动态计算

任务：

- Approve / Reject / Complete。
- Action log。
- Dashboard 聚合。
- Savings calculation。

完成标准：

- 状态变化能反映到 dashboard。

### Milestone 5：Demo polish

任务：

- Sample input buttons。
- Better loading states。
- Better empty states。
- CSV export。
- Generated manager message。
- README。
- Demo video script。

完成标准：

- 2–3 分钟视频可以流畅演示。

---

## 16. 验收测试清单

### 16.1 Invoice Review

输入：

```text
Invoice ID: INV-2048
Vendor: Northwind Supplies
Amount: CAD $1,250
PO Number: PO-9182
Due Date: 2026-05-15
```

期望：

- workflow_type = invoice_review
- amount = 1250
- risk_level = medium
- recommended_action 包含 manager approval
- estimated_time_saved_minutes = 14

### 16.2 High Risk Invoice

输入：

```text
Invoice ID: INV-3011
Vendor: Blue Harbor Consulting
Amount: CAD $4,800
PO Number:
This is a new vendor.
```

期望：

- workflow_type = invoice_review
- risk_level = high
- requires_human_approval = true
- policy_matches 包含 no PO 或 new vendor

### 16.3 Employee Onboarding

输入：

```text
New hire: Emily Chen
Role: Product Designer
Start Date: 2026-05-20
Accounts needed: Google Workspace, Slack, Figma, Notion
```

期望：

- workflow_type = employee_onboarding
- employee_name = Emily Chen
- accounts_needed 包含 Slack 和 Figma
- recommended_action 包含 onboarding checklist
- estimated_time_saved_minutes = 22

### 16.4 Customer Handoff

输入：

```text
Customer: Acme Corp
Priority: High
They are asking for enterprise onboarding and pricing clarification.
```

期望：

- workflow_type = customer_handoff
- customer_name = Acme Corp
- priority = high
- risk_level = medium 或 high
- owner_team = Sales Ops

### 16.5 Dashboard

完成多个 workflow 后：

- totalWorkflows 正确增加。
- totalTimeSavedHours 正确计算。
- totalCostSaved 正确计算。
- charts 能展示 workflows by type。

---

## 17. Edge Cases

### 17.1 AI 返回无效 JSON

处理方式：

- 尝试修复 JSON。
- 如果失败，状态设为 needs_review。
- 显示错误提示。
- 保存 raw AI response 供 debug。

### 17.2 输入内容太少

处理方式：

- workflow_type = unknown。
- confidence 低。
- 提示用户补充信息。

### 17.3 缺少关键字段

处理方式：

- 缺失字段显示为 Missing。
- 如果缺少 invoice amount 或 PO number，风险提高。

### 17.4 用户拒绝 workflow

处理方式：

- 状态变为 rejected。
- 要求或允许填写 rejection reason。
- 写入 action log。
- Dashboard 中仍可计入 processed，但不计入 completed。

---

## 18. 安全与信任

### 18.1 Human-in-the-loop

所有 medium / high risk workflow 都必须经过人工确认。

### 18.2 Audit Log

系统必须记录：

- AI 做了什么判断。
- 哪条 policy 被触发。
- 谁批准或拒绝。
- 什么时候状态改变。

### 18.3 AI 透明度

UI 应展示：

- Classification confidence。
- Policy match reason。
- Recommended action。

不要只给用户一个黑箱结果。

---

## 19. 成功指标

### 19.1 Hackathon Demo 指标

- 2–3 分钟内完整讲清楚问题、方案、demo、ROI。
- 至少演示一个 workflow 从输入到完成。
- Dashboard 有明确 savings 数字。
- UI 稳定，不崩溃。
- README 能说明如何运行。

### 19.2 产品指标

- Average time saved per workflow。
- Number of workflows processed。
- Cost saved。
- Approval rate。
- Risk flags detected。
- Processing time reduction。

---

## 20. README 要求

README 至少包含：

```text
Project name
Short description
Problem
Solution
Features
Tech stack
How to run locally
Environment variables
Demo workflows
Business impact
Future roadmap
```

### 20.1 示例 README 开头

```text
# Ops Copilot

Ops Copilot is an AI-powered internal workflow automation platform that helps operations teams turn repetitive tasks into approved, auditable, cost-saving workflows.

It supports invoice review, employee onboarding, and customer handoff workflows. Each workflow is classified, structured, policy-checked, and routed through a human approval layer before completion.
```

---

## 21. Demo 视频脚本

### 0:00–0:20 问题

> Internal teams spend hours every week manually processing invoices, onboarding tasks, and customer handoffs. These workflows are repetitive, error-prone, and hard to measure.

### 0:20–0:45 产品介绍

> Ops Copilot turns these repetitive operations into AI-assisted workflows with policy checks, human approval, and measurable savings.

### 0:45–1:40 Live Demo

演示：

1. 打开 Workflow Inbox。
2. 点击 New Workflow。
3. 粘贴 invoice demo。
4. 提交。
5. 展示 AI 抽取字段。
6. 展示 policy match。
7. 生成 manager message。
8. 点击 Approve。
9. 点击 Complete。

### 1:40–2:20 Business Impact

> The dashboard shows how many workflows were processed, how much time was saved, and the estimated cost savings. In our simulation, 127 workflows save over 31 hours of work, or about CAD $1,099 per week.

### 2:20–2:50 技术架构

> Under the hood, we use a workflow classifier, structured extraction, policy checking, and an audit log. The system is designed to connect with tools like Slack, Gmail, Google Sheets, and HR systems.

### 2:50–3:00 结尾

> Ops Copilot helps teams move from AI chat to AI-powered internal operations.

---

## 22. Future Roadmap

### 22.1 真实集成

- Slack approval buttons
- Gmail ingestion
- Google Sheets sync
- Jira / Linear task creation
- Notion / Airtable database sync

### 22.2 企业功能

- Role-based access control
- Policy versioning
- Approval chains
- Multi-step workflows
- SOC2-style audit exports

### 22.3 更高级 AI

- Workflow builder from natural language
- Auto-generated workflow templates
- Smart anomaly detection
- Continuous process improvement recommendations

---

## 23. AI 实现指令摘要

可以把下面这段直接发给 coding agent：

```text
Build a Next.js TypeScript web app called Ops Copilot.

It is an AI-powered internal workflow automation MVP for a hackathon.

Core pages:
- /dashboard
- /workflows
- /workflows/new
- /workflows/[id]
- /policies
- /settings

Core workflows:
- invoice_review
- employee_onboarding
- customer_handoff

Core features:
1. Workflow Inbox with filters and status/risk badges.
2. Create Workflow page where users paste text or upload a file.
3. AI classification into workflow type.
4. AI structured extraction into JSON.
5. Policy checker that returns risk level, policy matches, recommended action, and whether human approval is required.
6. Workflow detail page showing extracted fields, policy matches, recommended action, approval buttons, generated manager message, and action log.
7. Dashboard showing total workflows, time saved, cost saved, risk flags, approval rate, and workflow charts.
8. CSV export.
9. Mock demo data and sample input buttons.

Use:
- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Recharts
- Local JSON store or SQLite for MVP
- OpenAI or compatible LLM API for classification/extraction/policy checking

Prioritize a polished demo over production completeness.
```

---

## 24. 最小可交付版本定义

如果时间很紧，只需要完成以下内容就可以提交：

1. Dashboard with mock + dynamic savings。
2. Workflow Inbox。
3. New Workflow with text input。
4. AI analysis for invoice_review。
5. Workflow Detail with approval buttons。
6. Generated manager message。
7. Action log。
8. README 和 demo video。

最小版本可以只完美演示 invoice_review 一个流程。employee_onboarding 和 customer_handoff 可以用 mock 数据展示。

---

## 25. 冠军版本定义

如果时间充足，冠军版本应包含：

1. 三个工作流都能真实 AI 分析。
2. Policy 页面可编辑规则。
3. Dashboard 动态计算 ROI。
4. CSV export 可用。
5. UI 非常干净。
6. Demo 数据有真实业务感。
7. README 和视频都强调 business impact。
8. 每一步都有 audit trail。

核心判断：

> 评委看完后应该相信这个工具下周一就能被一个 20 人 startup 的 ops 团队用起来。

