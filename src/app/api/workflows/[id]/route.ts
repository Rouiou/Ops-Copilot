import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store/db";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const db = await readDb();
  const workflow = db.workflows.find((w) => w.id === id);
  if (!workflow) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const actionLogs = db.actionLogs.filter((l) => l.workflowId === id);
  return NextResponse.json({ workflow, actionLogs });
}

