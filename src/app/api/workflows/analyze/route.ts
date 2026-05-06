import { NextRequest } from "next/server";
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
    }

    return {
      title: title || "New workflow",
      owner: owner || undefined,
      sourceType: "text" as const,
      rawContent: rawText,
    };
  }

  const body = (await req.json().catch(() => null)) as
    | {
        title?: unknown;
        owner?: unknown;
        sourceType?: unknown;
        rawContent?: unknown;
      }
    | null;

  const title = String(body?.title ?? "").trim();
  const owner = String(body?.owner ?? "").trim();
  const rawContent = String(body?.rawContent ?? "");
  const sourceType =
    body?.sourceType === "file" || body?.sourceType === "demo"
      ? (body.sourceType as "file" | "demo")
      : ("text" as const);

  return {
    title: title || "New workflow",
    owner: owner || undefined,
    sourceType,
    rawContent,
  };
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
  }
  if (typeof next.amount === "number" && next.currency == null) {
    next.currency = "CAD";
  }

  const po = next.po_number;
  if (typeof po === "string") {
    const cleaned = po.trim();
    next.po_number = cleaned ? cleaned : null;
  }
  return next;
}

function sseEncode(event: string, data: unknown) {
  const payload = typeof data === "string" ? data : JSON.stringify(data);
  return `event: ${event}\ndata: ${payload}\n\n`;
}

export async function POST(req: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(sseEncode(event, data)));
      };

      try {
        const parsed = await readRawContentFromRequest(req);
        if (!parsed.rawContent.trim()) {
          send("error", { error: "rawContent is empty" });
          controller.close();
          return;
        }

        // 0) create workflow (processing)
        const baseWorkflow = await createWorkflowRecord({
          title: parsed.title,
          sourceType: parsed.sourceType,
          rawContent: parsed.rawContent,
          owner: parsed.owner,
        });
        send("workflow_created", { id: baseWorkflow.id });

        const dbForSettings = await readDb();
        const defaults = dbForSettings.settings.defaultTimeSavedMinutes;

        // 1) classify
        const classificationDebug = await classifyWorkflowDebug(
          baseWorkflow.rawContent,
        );
        const classification = classificationDebug.result;
        const aiDebug: {
          classificationRaw?: string;
          extractionRaw?: string;
          policyRaw?: string;
          error?: string;
        } = { classificationRaw: classificationDebug.raw };

        await updateWorkflow(
          baseWorkflow.id,
          {
            workflowType: classification.workflow_type,
            confidence: classification.confidence,
            classificationReason: classification.reason,
            aiDebug,
          },
          baseWorkflow.owner,
          { actionType: "classified", previousStatus: "processing", newStatus: "processing" },
        );
        send("classified", {
          workflowType: classification.workflow_type,
          confidence: classification.confidence,
          reason: classification.reason,
        });

        // 2) extract
        const extractionDebug = await extractStructuredDataDebug(
          classification.workflow_type,
          baseWorkflow.rawContent,
        );
        aiDebug.extractionRaw = extractionDebug.raw;
        const extracted = normalizeExtractedData(
          classification.workflow_type,
          extractionDebug.result,
        );

        await updateWorkflow(
          baseWorkflow.id,
          { extractedData: extracted, aiDebug },
          baseWorkflow.owner,
          { actionType: "extracted", previousStatus: "processing", newStatus: "processing" },
        );
        send("extracted", { extractedData: extracted });

        // 3) policy check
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
        aiDebug.policyRaw = policyDebug.raw;
        const policyResult = policyDebug.result;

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
            status: finalStatus,
            completedAt: shouldAutoComplete ? new Date().toISOString() : undefined,
            aiDebug,
          },
          baseWorkflow.owner,
          {
            actionType: shouldAutoComplete ? "auto_completed" : "policy_checked",
            previousStatus: "processing",
            newStatus: finalStatus,
            notes: shouldAutoComplete
              ? "Auto-completed (low risk; no human approval required)."
              : undefined,
          },
        );

        send("policies_checked", {
          riskLevel: updated.riskLevel,
          requiresHumanApproval: updated.requiresHumanApproval,
          recommendedAction: updated.recommendedAction,
          policyMatches: updated.policyMatches,
        });
        send("finalized", { id: updated.id, status: updated.status });
        controller.close();
      } catch (e: unknown) {
        try {
          const msg = e instanceof Error ? e.message : "AI analysis failed";
          controller.enqueue(encoder.encode(sseEncode("error", { error: msg })));
        } finally {
          controller.close();
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}

