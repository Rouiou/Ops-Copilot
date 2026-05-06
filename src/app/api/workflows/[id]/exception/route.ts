import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/store/db";
import { createActionLog } from "@/lib/store/workflows";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const { notes } = (await req.json().catch(() => ({}))) as { notes?: string };

  const db = await readDb();
  const wf = db.workflows.find((w) => w.id === id);
  if (!wf) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await createActionLog({
    workflowId: id,
    actionType: "exception_marked",
    actor: wf.owner,
    notes,
  });

  return NextResponse.json({ ok: true });
}

