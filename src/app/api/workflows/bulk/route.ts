import { NextRequest, NextResponse } from "next/server";
import { updateDb } from "@/lib/store/db";

export async function DELETE(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as
    | { ids?: unknown }
    | null;
  const ids = Array.isArray(body?.ids)
    ? body!.ids.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];

  if (ids.length === 0) {
    return NextResponse.json({ error: "No ids provided" }, { status: 400 });
  }

  const idSet = new Set(ids);
  let deletedWorkflows = 0;
  let deletedLogs = 0;

  await updateDb((db) => {
    const workflows = db.workflows.filter((w) => {
      const del = idSet.has(w.id);
      if (del) deletedWorkflows += 1;
      return !del;
    });
    const actionLogs = db.actionLogs.filter((l) => {
      const del = idSet.has(l.workflowId);
      if (del) deletedLogs += 1;
      return !del;
    });
    return { ...db, workflows, actionLogs };
  });

  return NextResponse.json({ deletedWorkflows, deletedLogs });
}

