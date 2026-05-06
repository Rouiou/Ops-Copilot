import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store/db";
import { createActionLog, statusTransitionAllowed, updateWorkflow } from "@/lib/store/workflows";

function csvEscape(value: unknown) {
  const s = String(value ?? "");
  if (/[,"\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
  return s;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") ?? "list";
  const id = searchParams.get("id");
  const log = searchParams.get("log") === "1";

  const db = await readDb();

  if (scope === "single" && id) {
    const wf = db.workflows.find((w) => w.id === id);
    if (!wf) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // PRD: Export should write action log, and approved -> exported transition.
    if (log) {
      if (statusTransitionAllowed(wf.status, "exported")) {
        await updateWorkflow(
          wf.id,
          { status: "exported" },
          wf.owner,
          {
            actionType: "exported",
            previousStatus: wf.status,
            newStatus: "exported",
          },
        );
      } else {
        await createActionLog({
          workflowId: wf.id,
          actionType: "exported",
          actor: wf.owner,
          notes: `Exported CSV while status=${wf.status}`,
        });
      }
    }

    const rows: string[] = [];
    rows.push(["key", "value"].map(csvEscape).join(","));
    for (const [k, v] of Object.entries(wf.extractedData ?? {})) {
      rows.push([k, typeof v === "string" ? v : JSON.stringify(v)].map(csvEscape).join(","));
    }
    return new NextResponse(rows.join("\n"), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="workflow-${wf.id}.csv"`,
      },
    });
  }

  const header = [
    "workflow_id",
    "workflow_type",
    "title",
    "status",
    "risk_level",
    "estimated_time_saved_minutes",
    "estimated_cost_saved",
    "created_at",
    "completed_at",
  ];

  const lines: string[] = [header.join(",")];
  for (const w of db.workflows) {
    lines.push(
      [
        w.id,
        w.workflowType,
        w.title,
        w.status,
        w.riskLevel,
        w.estimatedTimeSavedMinutes,
        Math.round((w.estimatedCostSaved ?? 0) * 100) / 100,
        w.createdAt,
        w.completedAt ?? "",
      ]
        .map(csvEscape)
        .join(","),
    );
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="workflows.csv"`,
    },
  });
}

