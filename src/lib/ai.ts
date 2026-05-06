import OpenAI from "openai";
import { demoPolicies } from "@/lib/mock-data";
import { JsonValue, Policy, Workflow, WorkflowType } from "@/lib/types";
import { z } from "zod";
import type { ChatCompletionCreateParamsNonStreaming } from "openai/resources/chat/completions";
import type { ChatCompletionCreateParamsStreaming } from "openai/resources/chat/completions";

const MODEL_ID = "Qwen/Qwen3-32B";

function getClient() {
  const apiKey = process.env.MODELSCOPE_API_KEY;
  const baseURL =
    process.env.MODELSCOPE_BASE_URL ?? "https://api-inference.modelscope.cn/v1";

  if (!apiKey) {
    throw new Error("MODELSCOPE_API_KEY is not set");
  }

  return new OpenAI({
    apiKey,
    baseURL,
  });
}

type ClassificationResult = {
  workflow_type: WorkflowType;
  confidence: number;
  reason: string;
};

type PolicyCheckResult = {
  risk_level: "low" | "medium" | "high";
  policy_matches: {
    policy: string;
    matched: boolean;
    reason: string;
    severity: "low" | "medium" | "high";
  }[];
  recommended_action: string;
  requires_human_approval: boolean;
};

const ClassificationSchema = z.object({
  workflow_type: z.enum([
    "invoice_review",
    "employee_onboarding",
    "customer_handoff",
    "unknown",
  ]),
  confidence: z.number().min(0).max(1),
  reason: z.string().default(""),
});

const PolicyCheckSchema = z.object({
  risk_level: z.enum(["low", "medium", "high"]),
  policy_matches: z
    .array(
      z.object({
        policy: z.string(),
        matched: z.boolean(),
        reason: z.string(),
        severity: z.enum(["low", "medium", "high"]),
      }),
    )
    .default([]),
  recommended_action: z.string().default(""),
  requires_human_approval: z.boolean(),
});

type DebugResult<T> = { result: T; raw: string };

export async function classifyWorkflowDebug(
  rawContent: string,
): Promise<DebugResult<ClassificationResult>> {
  const client = getClient();
  const extraBody = {
    enable_thinking: false,
  };

    const prompt = `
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
- Prefer choosing one of the 3 known workflow types. Use unknown only if the input is clearly unrelated to all three.
- Confidence must be between 0 and 1.

Examples:
Input: "Invoice INV-2048, Vendor Northwind, Amount CAD $1,250, PO Number PO-9182"
Output: {"workflow_type":"invoice_review","confidence":0.9,"reason":"Invoice details and amount/PO indicate invoice review."}

Input: "New hire Marcus Rivera, Start Date 2026-05-09, accounts needed Slack/Google"
Output: {"workflow_type":"employee_onboarding","confidence":0.9,"reason":"New hire provisioning and start date indicate onboarding."}

Input: "Customer Acme Corp, Priority High, asking about enterprise onboarding and implementation timeline, needs follow-up"
Output: {"workflow_type":"customer_handoff","confidence":0.85,"reason":"Customer request handoff with priority and follow-up."}

Input:
${rawContent}
`.trim();

    const text = await chatTextStream(client, {
      model: MODEL_ID,
      messages: [
        { role: "system", content: "You respond with JSON only." },
        { role: "user", content: prompt },
      ],
      temperature: 0,
      max_tokens: 300,
      extra_body: extraBody,
    });

    const parsed = safeJsonParseUnknown(text);

    if (!parsed) {
      throw new Error("Failed to parse classification JSON");
    }

    const validated = ClassificationSchema.safeParse(parsed);
    if (!validated.success) {
      throw new Error("Invalid classification payload");
    }
    return { result: validated.data satisfies ClassificationResult, raw: text };
}

export async function classifyWorkflow(rawContent: string) {
  const { result } = await classifyWorkflowDebug(rawContent);
  return result;
}

export async function extractStructuredData(
  workflowType: WorkflowType,
  rawContent: string,
): Promise<Record<string, JsonValue>> {
  try {
    const { result } = await extractStructuredDataDebug(workflowType, rawContent);
    return result;
  } catch {
    return {};
  }
}

export async function extractStructuredDataDebug(
  workflowType: WorkflowType,
  rawContent: string,
): Promise<DebugResult<Record<string, JsonValue>>> {
  const client = getClient();
  const extraBody = {
    enable_thinking: false,
  };

    const prompt = `
You are an AI assistant for internal operations teams.

Extract structured data from the input based on the workflow type.

Workflow type:
${workflowType}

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
${rawContent}
`.trim();

    const text = await chatTextStream(client, {
      model: MODEL_ID,
      messages: [
        { role: "system", content: "You respond with JSON only." },
        { role: "user", content: prompt },
      ],
      extra_body: extraBody,
    });

    const parsed = safeJsonParseUnknown(text) as
      | Record<string, JsonValue>
      | null;
    if (!parsed) throw new Error("Failed to parse extraction JSON");
    return { result: parsed, raw: text };
}

export async function checkPolicies(
  workflowType: WorkflowType,
  extractedData: Record<string, JsonValue>,
  policies: Policy[] = demoPolicies,
): Promise<PolicyCheckResult> {
  const { result } = await checkPoliciesDebug(workflowType, extractedData, policies);
  return result;
}

export async function checkPoliciesDebug(
  workflowType: WorkflowType,
  extractedData: Record<string, JsonValue>,
  policies: Policy[] = demoPolicies,
): Promise<DebugResult<PolicyCheckResult>> {
  const client = getClient();
  const extraBody = {
    enable_thinking: false,
  };

  const todayIso = new Date().toISOString().slice(0, 10);

    const prompt = `
You are a policy checker for internal company workflows.

Given the workflow type, extracted data, and company policies, determine the risk level and recommended action.

Today (for any relative-date rules) is:
${todayIso}

Workflow type:
${workflowType}

Extracted data:
${JSON.stringify(extractedData, null, 2)}

Company policies:
${JSON.stringify(
  policies.map((p) => p.ruleText),
  null,
  2,
)}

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
- If a new hire starts within 7 days (based on Today above), mark high risk.
- If a customer request is urgent or enterprise-related, mark medium or high risk.
- Do not invent missing data.

Important:
- Evaluate the provided Company policies, but you may also follow the Rules above if a policy is missing.
- Only include policies in policy_matches when matched=true (policy_matches may be empty if none apply).
`.trim();

    const text = await chatTextStream(client, {
      model: MODEL_ID,
      messages: [
        { role: "system", content: "You respond with JSON only." },
        { role: "user", content: prompt },
      ],
      temperature: 0,
      max_tokens: 600,
      extra_body: extraBody,
    });

    const parsed = safeJsonParseUnknown(text);
    if (!parsed) throw new Error("Failed to parse policy JSON");
    const validated = PolicyCheckSchema.safeParse(parsed);
    if (!validated.success) throw new Error("Invalid policy payload");
    return { result: validated.data satisfies PolicyCheckResult, raw: text };
}

async function chatTextStream(
  client: OpenAI,
  params: Omit<ChatCompletionCreateParamsNonStreaming, "stream"> & {
    extra_body: Record<string, unknown>;
  },
) {
  type ChunkLike = {
    choices?: Array<{
      delta?: { content?: string; reasoning_content?: string };
    }>;
  };

  const timeoutMs = 20000;
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);

  const stream = await client.chat.completions.create({
    ...params,
    stream: true,
    signal: ac.signal,
  } as ChatCompletionCreateParamsStreaming & {
    extra_body: Record<string, unknown>;
  });

  let text = "";
  try {
    for await (const chunk of stream as unknown as AsyncIterable<ChunkLike>) {
      const delta = chunk.choices?.[0]?.delta;
      text += delta?.content ?? delta?.reasoning_content ?? "";
    }
  } finally {
    clearTimeout(t);
  }
  if (!text.trim()) {
    throw new Error("LLM returned empty streamed content");
  }
  return text;
}

export async function generateManagerMessage(workflow: Workflow) {
  try {
    const client = getClient();
    const extraBody = {
      enable_thinking: false,
    };

    const prompt = `
You are helping an operations teammate write a concise approval message for a manager.

Use the workflow data below to generate a professional message.

Workflow:
${JSON.stringify(workflow, null, 2)}

Requirements:
- Keep it concise.
- Include the most important extracted fields.
- Include the reason approval is needed.
- Include the recommended action.
- Do not mention that you are an AI.

Return plain text only.
`.trim();

    const completion = await client.chat.completions.create({
      model: MODEL_ID,
      messages: [{ role: "user", content: prompt }],
      extra_body: extraBody,
    } as ChatCompletionCreateParamsNonStreaming & {
      extra_body: Record<string, unknown>;
    });

    const content = completion.choices[0].message.content;
    if (!content) throw new Error("Empty manager message");
    return content;
  } catch {
    // Fallback text
    const type = workflow.workflowType;
    if (type === "invoice_review") {
      const d = workflow.extractedData ?? {};
      return [
        `Hi, this invoice requires your approval.`,
        ``,
        `Invoice ID: ${d.invoice_id ?? "N/A"}`,
        `Vendor: ${d.vendor_name ?? "N/A"}`,
        `Amount: ${d.amount ?? "N/A"} ${d.currency ?? ""}`.trim(),
        `PO Number: ${d.po_number ?? "N/A"}`,
        ``,
        `Reason for review: ${workflow.recommendedAction || "See details in Ops Copilot."}`,
      ].join("\n");
    }
    return `This workflow requires your review. Please check Ops Copilot for details and recommended actions.`;
  }
}

function safeJsonParseUnknown(raw: string): unknown | null {
  try {
    const trimmed = raw.trim();
    const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    const candidate = fence?.[1]?.trim() ?? trimmed;

    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    const jsonStr =
      start !== -1 && end !== -1 ? candidate.slice(start, end + 1) : candidate;

    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

