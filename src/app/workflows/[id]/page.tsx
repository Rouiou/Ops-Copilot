import Link from "next/link";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/store/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { RiskBadge } from "@/components/risk-badge";
import { StatusBadge } from "@/components/status-badge";
import { ConfidenceBadge } from "@/components/confidence-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { workflowTypeLabel } from "@/lib/workflow-ui";
import { GeneratedMessageBox } from "@/components/generated-message-box";
import { JsonValue } from "@/lib/types";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

async function toAbsoluteUrl(path: string) {
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) throw new Error("Missing Host header");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${proto}://${host}${p}`;
}

async function post(path: string, body?: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Request failed");
  }
  return (await res.json().catch(() => null)) as unknown;
}

async function postInternal(path: string, body?: unknown) {
  return await post(await toAbsoluteUrl(path), body);
}

async function tryPostInternal(path: string, body: unknown, workflowId: string) {
  try {
    await postInternal(path, body);
  } catch {
    // Avoid crashing the whole page for repeated clicks or stale UI states.
  } finally {
    revalidatePath(`/workflows/${workflowId}`);
    revalidatePath("/workflows");
    revalidatePath("/dashboard");
  }
}

function FieldTable({ data }: { data: Record<string, JsonValue> }) {
  const entries = Object.entries(data ?? {});
  if (entries.length === 0) {
    return <div className="text-sm text-muted-foreground">No extracted fields.</div>;
  }
  return (
    <div className="overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Field</TableHead>
            <TableHead>Value</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map(([k, v]) => (
            <TableRow key={k}>
              <TableCell className="font-mono text-xs">{k}</TableCell>
              <TableCell className="text-sm">
                {typeof v === "string"
                  ? v
                  : v == null
                    ? "null"
                    : JSON.stringify(v)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default async function WorkflowDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = await readDb();
  const workflow = db.workflows.find((w) => w.id === id);
  if (!workflow) return notFound();
  const logs = db.actionLogs.filter((l) => l.workflowId === id);

  // Server component actions via route handlers (keeps DB logic centralized)
  async function approve() {
    "use server";
    await tryPostInternal(`/api/workflows/${id}/approve`, undefined, id);
  }
  async function complete() {
    "use server";
    await tryPostInternal(`/api/workflows/${id}/complete`, undefined, id);
  }
  async function reject(formData: FormData) {
    "use server";
    const reason = String(formData.get("reason") ?? "");
    await tryPostInternal(`/api/workflows/${id}/reject`, { reason }, id);
  }
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs text-muted-foreground">
            <Link href="/workflows" className="underline underline-offset-2">
              Workflows
            </Link>{" "}
            / <span className="font-mono">{workflow.id}</span>
          </div>
          <h1 className="text-2xl font-semibold">{workflow.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={workflow.status} />
            <RiskBadge risk={workflow.riskLevel} />
            <ConfidenceBadge confidence={workflow.confidence ?? 0} />
            <span className="text-sm text-slate-600">
              {workflowTypeLabel(workflow.workflowType)}
            </span>
          </div>
          {workflow.classificationReason && (
            <div className="mt-2 text-sm text-slate-600">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Classification reason
              </span>
              <div className="mt-1">{workflow.classificationReason}</div>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            className="text-sm underline underline-offset-2 text-slate-500 hover:text-slate-900"
            href={`/api/workflows/export?scope=single&id=${workflow.id}&log=1`}
          >
            Export extracted CSV
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 rounded-2xl border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>Extracted fields</CardTitle>
          </CardHeader>
          <CardContent>
            {workflow.aiDebug?.error && (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                LLM analysis failed: {workflow.aiDebug.error}
                <div className="mt-1 text-xs text-red-700">
                  请先设置 <span className="font-mono">MODELSCOPE_API_KEY</span>，再重新创建 workflow。
                  你也可以访问 <span className="font-mono">/api/llm-health</span> 检查连通性。
                </div>
              </div>
            )}
            <FieldTable data={workflow.extractedData ?? {}} />
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>Recommendation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm">
              <div className="text-xs text-muted-foreground">Recommended action</div>
              <div className="mt-1">{workflow.recommendedAction || "—"}</div>
            </div>
            <Separator />
            <div className="text-sm">
              <div className="text-xs text-muted-foreground">Time saved</div>
              <div className="mt-1">{workflow.estimatedTimeSavedMinutes} min</div>
            </div>
            <div className="text-sm">
              <div className="text-xs text-muted-foreground">Cost saved</div>
              <div className="mt-1">
                {db.settings.currency}{" "}
                {Math.round((workflow.estimatedCostSaved ?? 0) * 100) / 100}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>Policy matches</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {workflow.policyMatches?.length ? (
              workflow.policyMatches.map((m, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-3">
                  <div className="text-sm font-medium">{m.policyText}</div>
                  <div className="mt-1 text-sm text-muted-foreground">{m.reason}</div>
                </div>
              ))
            ) : (
              <div className="text-sm text-muted-foreground">No policy matches.</div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle>Human approval</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <form action={approve}>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={workflow.status !== "needs_review"}
                >
                  Approve
                </Button>
              </form>
              <form action={complete}>
                <Button
                  type="submit"
                  className="w-full"
                  variant="secondary"
                  disabled={workflow.status === "rejected" || workflow.status === "completed"}
                >
                  Complete
                </Button>
              </form>
              <form action={reject} className="space-y-2">
                <input
                  name="reason"
                  placeholder="Reject reason (optional)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <Button
                  type="submit"
                  className="w-full"
                  variant="destructive"
                  disabled={workflow.status !== "needs_review"}
                >
                  Reject
                </Button>
              </form>

              <form
                action={async (formData: FormData) => {
                  "use server";
                  const notes = String(formData.get("notes") ?? "");
                  await tryPostInternal(
                    `/api/workflows/${id}/exception`,
                    { notes },
                    id,
                  );
                }}
                className="space-y-2"
              >
                <input
                  name="notes"
                  placeholder="Mark as exception (optional notes)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <Button type="submit" className="w-full" variant="outline">
                  Mark as Exception
                </Button>
              </form>
            </CardContent>
          </Card>

          <GeneratedMessageBox workflowId={workflow.id} />
        </div>
      </div>

      <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle>Action log</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(l.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-sm">{l.actionType}</TableCell>
                    <TableCell className="text-sm">{l.actor}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {l.notes || "—"}
                    </TableCell>
                  </TableRow>
                ))}
                {!logs.length && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-10">
                      No actions yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

