"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { JsonValue, PolicyMatch, RiskLevel, WorkflowStatus, WorkflowType } from "@/lib/types";

const samples = {
  invoice: `Invoice ID: INV-2048
Vendor: Northwind Supplies
Amount: CAD $1,250
PO Number: PO-9182
Department: Operations
Due Date: 2026-05-15
Payment Terms: Net 30

Please process this invoice for office equipment and supplies.`,
  highRiskInvoice: `Invoice ID: INV-3011
Vendor: Blue Harbor Consulting
Amount: CAD $4,800
PO Number:
Department: Finance
Due Date: 2026-05-22
Payment Terms: Net 15

This is a consulting invoice from a new vendor.`,
  onboarding: `New hire: Emily Chen
Role: Product Designer
Department: Product
Manager: Alex Morgan
Start Date: 2026-05-20
Equipment needed: laptop, external monitor
Accounts needed: Google Workspace, Slack, Figma, Notion`,
  customer: `Customer: Acme Corp
Contact: Jordan Lee
Priority: High

The customer is asking about enterprise onboarding, pricing clarification, and implementation timeline. They want a follow-up this week and mentioned they are comparing us with another vendor.

Suggested owner: Sales Ops`,
};

export default function NewWorkflowPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [rawContent, setRawContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [wfId, setWfId] = useState<string | null>(null);
  const [step, setStep] = useState<
    "idle" | "created" | "classified" | "extracted" | "policies" | "finalized" | "error"
  >("idle");
  const [liveWorkflowType, setLiveWorkflowType] = useState<WorkflowType | null>(null);
  const [liveRisk, setLiveRisk] = useState<RiskLevel | null>(null);
  const [liveStatus, setLiveStatus] = useState<WorkflowStatus | null>(null);
  const [liveExtracted, setLiveExtracted] = useState<Record<string, JsonValue> | null>(null);
  const [livePolicyMatches, setLivePolicyMatches] = useState<PolicyMatch[] | null>(null);
  const [liveRecommended, setLiveRecommended] = useState<string | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [debugLastEvent, setDebugLastEvent] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const canSubmit = useMemo(() => {
    if (file) return true;
    return rawContent.trim().length > 0;
  }, [file, rawContent]);

  function resetLive() {
    setWfId(null);
    setStep("idle");
    setLiveWorkflowType(null);
    setLiveRisk(null);
    setLiveStatus(null);
    setLiveExtracted(null);
    setLivePolicyMatches(null);
    setLiveRecommended(null);
    setLiveError(null);
    setDebugLastEvent(null);
  }

  async function runSse(res: Response, toastId: string | number) {
    const reader = res.body?.getReader();
    if (!reader) throw new Error("No response body");
    const decoder = new TextDecoder();
    let buffer = "";

    const flushFrame = (frame: string) => {
      const lines = frame.split("\n").filter(Boolean);
      const eventLine = lines.find((l) => l.startsWith("event:"));
      const dataLine = lines.find((l) => l.startsWith("data:"));
      const event = eventLine?.slice("event:".length).trim() ?? "message";
      const dataRaw = dataLine?.slice("data:".length).trim() ?? "";
      setDebugLastEvent(event);

      let data: unknown = dataRaw;
      try {
        data = dataRaw ? JSON.parse(dataRaw) : null;
      } catch {
        // allow plain text
      }

      if (event === "workflow_created") {
        const id = (data as { id?: string } | null)?.id;
        if (id) setWfId(id);
        setStep("created");
        return;
      }
      if (event === "classified") {
        const d = data as { workflowType?: WorkflowType } | null;
        if (d?.workflowType) setLiveWorkflowType(d.workflowType);
        setStep("classified");
        return;
      }
      if (event === "extracted") {
        const d = data as { extractedData?: Record<string, JsonValue> } | null;
        if (d?.extractedData) setLiveExtracted(d.extractedData);
        setStep("extracted");
        return;
      }
      if (event === "policies_checked") {
        const d = data as
          | {
              riskLevel?: RiskLevel;
              requiresHumanApproval?: boolean;
              recommendedAction?: string;
              policyMatches?: PolicyMatch[];
            }
          | null;
        if (d?.riskLevel) setLiveRisk(d.riskLevel);
        if (typeof d?.recommendedAction === "string") setLiveRecommended(d.recommendedAction);
        if (Array.isArray(d?.policyMatches)) setLivePolicyMatches(d.policyMatches);
        setStep("policies");
        return;
      }
      if (event === "finalized") {
        const d = data as { id?: string; status?: WorkflowStatus } | null;
        if (d?.status) setLiveStatus(d.status);
        setStep("finalized");
        toast.success("Analysis complete", { id: toastId });
        const id = d?.id ?? wfId;
        if (id) router.push(`/workflows/${id}`);
        else router.push("/workflows");
        return;
      }
      if (event === "error") {
        const msg =
          (data as { error?: string } | null)?.error ??
          (typeof data === "string" ? data : "Analysis failed");
        setLiveError(msg);
        setStep("error");
        toast.error(msg, { id: toastId });
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      // Normalize any CR/CRLF to LF so we can reliably split frames.
      // Some environments split chunks between '\\r' and '\\n'.
      buffer = buffer.replace(/\r/g, "\n");
      let idx: number;
      while ((idx = buffer.indexOf("\n\n")) !== -1) {
        const frame = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 2);
        if (frame) flushFrame(frame);
      }
    }
  }

  async function onSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    resetLive();
    setStep("created");
    const t = toast.loading("Analyzing workflow…");
    try {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;

      let res: Response;
      if (file) {
        const form = new FormData();
        form.set("title", title);
        form.set("rawContent", rawContent);
        form.set("file", file);
        res = await fetch("/api/workflows/analyze", {
          method: "POST",
          body: form,
          signal: ac.signal,
        });
      } else {
        res = await fetch("/api/workflows/analyze", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ title, sourceType: "text", rawContent }),
          signal: ac.signal,
        });
      }
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(errText || "Request failed");
      }
      await runSse(res, t);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed", { id: t });
      setLiveError(e instanceof Error ? e.message : "Failed");
      setStep("error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Analyze a workflow
        </h1>
        <p className="max-w-3xl text-sm text-slate-600">
          Ops Copilot will classify the workflow, extract structured data, check policies, and recommend the next action.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>Input</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="text-sm font-medium">Title（可选）</div>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Invoice from Northwind Supplies" />
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium">Paste text</div>
              <Textarea value={rawContent} onChange={(e) => setRawContent(e.target.value)} rows={14} />
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" className="rounded-full" onClick={() => setRawContent(samples.invoice)}>
                  Invoice Review
                </Button>
                <Button type="button" variant="secondary" className="rounded-full" onClick={() => setRawContent(samples.highRiskInvoice)}>
                  High-Risk Invoice
                </Button>
                <Button type="button" variant="secondary" className="rounded-full" onClick={() => setRawContent(samples.onboarding)}>
                  Employee Onboarding
                </Button>
                <Button type="button" variant="secondary" className="rounded-full" onClick={() => setRawContent(samples.customer)}>
                  Customer Handoff
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium">Upload file（PDF/TXT）</div>
              <Input
                type="file"
                accept=".pdf,.txt,.docx,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <div className="text-xs text-muted-foreground">
                有文件则优先解析文件内容；没有 key 也能走 fallback 演示完整流程。
              </div>
            </div>

            <Button disabled={!canSubmit || submitting} onClick={onSubmit} className="w-full">
              {submitting ? "Analyzing…" : "Analyze workflow"}
            </Button>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>What happens next</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span>1) Classify workflow</span>
              <Badge variant={step === "idle" ? "secondary" : step === "created" ? "secondary" : "default"}>
                {step === "idle" ? "AI" : step === "created" ? "Running" : "Done"}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span>2) Extract structured fields</span>
              <Badge variant={step === "classified" ? "secondary" : step === "extracted" || step === "policies" || step === "finalized" ? "default" : "secondary"}>
                {step === "classified" ? "Running" : step === "extracted" || step === "policies" || step === "finalized" ? "Done" : "AI"}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span>3) Match policies & assess risk</span>
              <Badge variant={step === "policies" || step === "finalized" ? "default" : "secondary"}>
                {step === "extracted" ? "Running" : step === "policies" || step === "finalized" ? "Done" : "Policy"}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span>4) Recommend next action</span>
              <Badge variant={step === "finalized" ? "default" : "secondary"}>
                {step === "policies" ? "Running" : step === "finalized" ? "Done" : "AI"}
              </Badge>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Live output
              </div>
              <div className="mt-2 space-y-1 text-sm text-slate-700">
                <div className="text-xs text-slate-500">
                  Debug: step=<span className="font-mono">{step}</span>, lastEvent=
                  <span className="font-mono">{debugLastEvent ?? "—"}</span>
                </div>
                <div>
                  <span className="text-slate-500">Workflow</span>:{" "}
                  <span className="font-mono">{wfId ?? "—"}</span>
                </div>
                <div>
                  <span className="text-slate-500">Type</span>:{" "}
                  {liveWorkflowType ?? "—"}
                </div>
                <div>
                  <span className="text-slate-500">Risk</span>:{" "}
                  {liveRisk ?? "—"}
                </div>
                <div>
                  <span className="text-slate-500">Extracted</span>:{" "}
                  {liveExtracted ? Object.keys(liveExtracted).length : "—"}
                </div>
                <div>
                  <span className="text-slate-500">Policy matches</span>:{" "}
                  {livePolicyMatches ? livePolicyMatches.length : "—"}
                </div>
                <div className="pt-1">
                  <div className="text-slate-500">Recommended</div>
                  <div className="mt-1 line-clamp-3 text-slate-800">
                    {liveRecommended ?? "—"}
                  </div>
                </div>
                {liveStatus && (
                  <div>
                    <span className="text-slate-500">Final status</span>:{" "}
                    <span className="font-medium">{liveStatus}</span>
                  </div>
                )}
                {liveError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-2 text-sm text-red-800">
                    {liveError}
                  </div>
                )}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                Low risk will auto-complete; medium/high risk will require human review and be logged.
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

