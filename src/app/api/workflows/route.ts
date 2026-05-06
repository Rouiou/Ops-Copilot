import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store/db";
import {
  createWorkflowRecord,
  updateWorkflow,
  computeEstimatedCostSaved,
  defaultTimeSavedMinutesForType,
} from "@/lib/store/workflows";
import {
  classifyWorkflowDebug,
  extractStructuredDataDebug,
  checkPoliciesDebug,
} from "@/lib/ai";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { JsonValue, WorkflowType } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const workflowType = searchParams.get("workflowType");
  const riskLevel = searchParams.get("riskLevel");
  const owner = searchParams.get("owner");
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const search = searchParams.get("search")?.toLowerCase();

  const db = await readDb();
  let workflows = db.workflows;

  if (status) {
    workflows = workflows.filter((w) => w.status === status);
  }
  if (workflowType) {
    workflows = workflows.filter((w) => w.workflowType === workflowType);
  }
  if (riskLevel) {
    workflows = workflows.filter((w) => w.riskLevel === riskLevel);
  }
  if (owner) {
    workflows = workflows.filter((w) => w.owner === owner);
  }
  if (dateFrom) {
    const fromMs = new Date(dateFrom).getTime();
    if (!Number.isNaN(fromMs)) {
      workflows = workflows.filter((w) => new Date(w.createdAt).getTime() >= fromMs);
    }
  }
  if (dateTo) {
    const toMs = new Date(dateTo).getTime();
    if (!Number.isNaN(toMs)) {
      workflows = workflows.filter((w) => new Date(w.createdAt).getTime() <= toMs);
    }
  }
  if (search) {
    workflows = workflows.filter(
      (w) =>
        w.title.toLowerCase().includes(search) ||
        w.rawContent.toLowerCase().includes(search),
    );
  }

  workflows = workflows.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return NextResponse.json({ workflows });
}

async function readRawContentFromRequest(req: NextRequest) {
  const contentType = req.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const title = String(form.get("title") ?? "").trim();
    const owner = String(form.get("owner") ?? "").trim();
    const file = form.get("file");
    const rawText = String(form.get("rawContent") ?? "");

    if (file && typeof file !== "string") {
      const f = file as File;
      const bytes = Buffer.from(await f.arrayBuffer());
      const name = (f.name ?? "").toLowerCase();

      if (name.endsWith(".pdf") || f.type === "application/pdf") {
        const parser = new PDFParse({ data: bytes });
        const parsed = await parser.getText();
        return {
          title: title || f.name || "New workflow",
          owner: owner || undefined,
          sourceType: "file" as const,
          rawContent: parsed.text || "",
        };
      }

      if (name.endsWith(".txt") || f.type.startsWith("text/")) {
        return {
          title: title || f.name || "New workflow",
          owner: owner || undefined,
          sourceType: "file" as const,
          rawContent: bytes.toString("utf8"),
        };
      }

      if (name.endsWith(".docx")) {
        const result = await mammoth.extractRawText({ buffer: bytes });
        return {
          title: title || f.name || "New workflow",
          owner: owner || undefined,
          sourceType: "file" as const,
          rawContent: result.value || "",
        };
      }

      // Unsupported file: fall back to any raw text input
    }

    return {
      title: title || "New workflow",
      owner: owner || undefined,
      sourceType: "text" as const,
      rawContent: rawText,
    };
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.rawContent !== "string") return null;
  return {
    title:
      typeof body.title === "string" && body.title.trim().length > 0
        ? body.title
        : "New workflow",
    owner: typeof body.owner === "string" ? body.owner : undefined,
    sourceType: body.sourceType === "file" ? ("file" as const) : ("text" as const),
    rawContent: body.rawContent,
  };
}

export async function POST(req: NextRequest) {
  const parsed = await readRawContentFromRequest(req);
  if (!parsed || typeof parsed.rawContent !== "string") {
    return NextResponse.json(
      { error: "Invalid payload" },
      { status: 400 },
    );
  }

  const title = parsed.title;

  const baseWorkflow = await createWorkflowRecord({
    title,
    sourceType: parsed.sourceType,
    rawContent: parsed.rawContent,
    owner: parsed.owner,
  });

  try {
    const dbForSettings = await readDb();
    // 1. classify
    const classificationDebug = await classifyWorkflowDebug(baseWorkflow.rawContent);
    const classification = classificationDebug.result;

    // 2. extract
    const extractionDebug = await extractStructuredDataDebug(
      classification.workflow_type,
      baseWorkflow.rawContent,
    );
    const extracted = normalizeExtractedData(
      classification.workflow_type,
      extractionDebug.result,
    );

    // 3. policy check
    const relevantPolicies = dbForSettings.policies.filter(
      (p) =>
        p.enabled &&
        (p.workflowType === "all" ||
          p.workflowType === classification.workflow_type),
    );
    const policyDebug = await checkPoliciesDebug(
      classification.workflow_type,
      extracted,
      relevantPolicies,
    );
    const policyResult = policyDebug.result;

    const defaults = dbForSettings.settings.defaultTimeSavedMinutes;
    const timeSavedMinutes =
      classification.workflow_type === "invoice_review"
        ? defaults.invoice_review
        : classification.workflow_type === "employee_onboarding"
          ? defaults.employee_onboarding
          : classification.workflow_type === "customer_handoff"
            ? defaults.customer_handoff
            : defaultTimeSavedMinutesForType(classification.workflow_type);
    const estimatedCostSaved = computeEstimatedCostSaved(
      timeSavedMinutes,
      dbForSettings.settings.hourlyRate,
    );

    const shouldAutoComplete =
      policyResult.risk_level === "low" && !policyResult.requires_human_approval;
    const finalStatus = shouldAutoComplete ? "completed" : "needs_review";

    const updated = await updateWorkflow(
      baseWorkflow.id,
      {
        workflowType: classification.workflow_type,
        confidence: classification.confidence,
        classificationReason: classification.reason,
        extractedData: extracted,
        policyMatches: policyResult.policy_matches.map((p, idx) => ({
          policyId: `inline-${idx}`,
          policyText: p.policy,
          matched: p.matched,
          reason: p.reason,
          severity: p.severity,
        })),
        riskLevel: policyResult.risk_level,
        recommendedAction: policyResult.recommended_action,
        requiresHumanApproval: policyResult.requires_human_approval,
        estimatedTimeSavedMinutes: timeSavedMinutes,
        estimatedCostSaved,
        aiDebug: {
          classificationRaw: classificationDebug.raw,
          extractionRaw: extractionDebug.raw,
          policyRaw: policyDebug.raw,
        },
        status: finalStatus,
        completedAt: shouldAutoComplete ? new Date().toISOString() : undefined,
      },
      baseWorkflow.owner,
      {
        actionType: shouldAutoComplete ? "auto_completed" : "policy_checked",
        previousStatus: baseWorkflow.status,
        newStatus: finalStatus,
        notes: shouldAutoComplete
          ? "Auto-completed (low risk; no human approval required)."
          : undefined,
      },
    );

    return NextResponse.json({ workflow: updated });
  } catch (error) {
    console.error("Error during workflow analysis", error);
    const updated = await updateWorkflow(
      baseWorkflow.id,
      {
        status: "needs_review",
        aiDebug: {
          error: error instanceof Error ? error.message : "AI analysis failed",
        },
      },
      baseWorkflow.owner,
      {
        actionType: "classified",
        previousStatus: baseWorkflow.status,
        newStatus: "needs_review",
        notes: "AI analysis failed, requires manual review.",
      },
    );

    return NextResponse.json(
      {
        workflow: updated,
        warning: "AI analysis failed, workflow requires manual review.",
      },
      { status: 200 },
    );
  }
}

function normalizeExtractedData(
  workflowType: WorkflowType,
  extracted: Record<string, JsonValue>,
): Record<string, JsonValue> {
  if (workflowType !== "invoice_review") return extracted;
  const next: Record<string, JsonValue> = { ...extracted };

  const amt = next.amount;
  if (typeof amt === "string") {
    const num = Number(amt.replace(/[^0-9.]/g, ""));
    if (!Number.isNaN(num)) next.amount = num;
    if (!next.currency) {
      const m = amt.match(/\b(CAD|USD)\b/i);
      if (m) next.currency = m[1].toUpperCase();
    }
  }

  if (typeof next.po_number === "string" && next.po_number.trim() === "") {
    next.po_number = null;
  }

  return next;
}

